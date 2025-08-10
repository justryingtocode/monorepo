const express = require('express');
const { body } = require('express-validator');
const { 
  authenticate, 
  validate, 
  createRateLimiter,
  logActivity 
} = require('../middleware');
const { responseUtils, passwordUtils, jwtUtils } = require('../utils');
const { ERROR_MESSAGES, SUCCESS_MESSAGES, HTTP_STATUS } = require('../constants');
const database = require('../database');

const router = express.Router();

// Rate limiting for auth routes
const authRateLimiter = createRateLimiter(15 * 60 * 1000, 5, 'Too many authentication attempts');

// Validation rules
const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Password confirmation does not match password');
      }
      return true;
    }),
];

// Login route
router.post('/login', 
  authRateLimiter,
  loginValidation,
  validate,
  logActivity('login'),
  async (req, res) => {
    try {
      const { email, password } = req.body;

      // Find user by email
      const user = await database.get(
        'SELECT id, name, email, password, role, status FROM users WHERE email = ?',
        [email.toLowerCase()]
      );

      if (!user) {
        return responseUtils.error(res, HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.INVALID_CREDENTIALS);
      }

      // Check if user is active
      if (user.status !== 'active') {
        return responseUtils.error(res, HTTP_STATUS.UNAUTHORIZED, 'Account is deactivated');
      }

      // Verify password
      const isPasswordValid = await passwordUtils.compare(password, user.password);
      if (!isPasswordValid) {
        return responseUtils.error(res, HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.INVALID_CREDENTIALS);
      }

      // Update last login
      await database.run(
        'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
        [user.id]
      );

      // Generate tokens
      const tokenPayload = {
        id: user.id,
        email: user.email,
        role: user.role,
      };

      const accessToken = jwtUtils.generate(tokenPayload);
      const refreshToken = jwtUtils.generateRefresh(tokenPayload);

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;

      return responseUtils.success(res, HTTP_STATUS.OK, SUCCESS_MESSAGES.LOGIN_SUCCESS, {
        user: userWithoutPassword,
        token: accessToken,
        refreshToken: refreshToken,
      });
    } catch (error) {
      console.error('Login error:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

// Register route
router.post('/register', 
  authRateLimiter,
  registerValidation,
  validate,
  logActivity('register'),
  async (req, res) => {
    try {
      const { name, email, password } = req.body;

      // Check if email already exists
      const existingUser = await database.get('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
      if (existingUser) {
        return responseUtils.error(res, HTTP_STATUS.CONFLICT, ERROR_MESSAGES.EMAIL_EXISTS);
      }

      // Hash password
      const hashedPassword = await passwordUtils.hash(password);

      // Create user
      const userId = require('uuid').v4();
      await database.run(
        `INSERT INTO users (id, name, email, password, role, status) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, name, email.toLowerCase(), hashedPassword, 'user', 'active']
      );

      // Get created user (without password)
      const newUser = await database.get(
        `SELECT id, name, email, role, status, created_at, updated_at 
         FROM users WHERE id = ?`,
        [userId]
      );

      return responseUtils.success(res, HTTP_STATUS.CREATED, SUCCESS_MESSAGES.USER_CREATED, newUser);
    } catch (error) {
      console.error('Registration error:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

// Get current user profile
router.get('/me', 
  authenticate,
  async (req, res) => {
    try {
      const user = await database.get(
        `SELECT id, name, email, role, status, avatar, created_at, updated_at 
         FROM users WHERE id = ?`,
        [req.user.id]
      );

      if (!user) {
        return responseUtils.error(res, HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.USER_NOT_FOUND);
      }

      return responseUtils.success(res, HTTP_STATUS.OK, 'Profile retrieved successfully', user);
    } catch (error) {
      console.error('Get profile error:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

// Update current user profile
router.put('/me', 
  authenticate,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Name must be between 2 and 50 characters'),
    body('email')
      .optional()
      .isEmail()
      .normalizeEmail()
      .withMessage('Must be a valid email address'),
  ],
  validate,
  logActivity('update_profile'),
  async (req, res) => {
    try {
      const { name, email } = req.body;

      // Check if email is being changed and if it already exists
      if (email) {
        const emailExists = await database.get(
          'SELECT id FROM users WHERE email = ? AND id != ?', 
          [email.toLowerCase(), req.user.id]
        );
        if (emailExists) {
          return responseUtils.error(res, HTTP_STATUS.CONFLICT, ERROR_MESSAGES.EMAIL_EXISTS);
        }
      }

      // Build update query
      const updates = [];
      const params = [];

      if (name) {
        updates.push('name = ?');
        params.push(name);
      }
      if (email) {
        updates.push('email = ?');
        params.push(email.toLowerCase());
      }

      if (updates.length === 0) {
        return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, 'No fields to update');
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(req.user.id);

      await database.run(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        params
      );

      // Get updated user
      const updatedUser = await database.get(
        `SELECT id, name, email, role, status, avatar, created_at, updated_at 
         FROM users WHERE id = ?`,
        [req.user.id]
      );

      return responseUtils.success(res, HTTP_STATUS.OK, 'Profile updated successfully', updatedUser);
    } catch (error) {
      console.error('Update profile error:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

// Change password
router.put('/change-password', 
  authenticate,
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long'),
    body('confirmPassword')
      .custom((value, { req }) => {
        if (value !== req.body.newPassword) {
          throw new Error('Password confirmation does not match new password');
        }
        return true;
      }),
  ],
  validate,
  logActivity('change_password'),
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;

      // Get current user with password
      const user = await database.get(
        'SELECT password FROM users WHERE id = ?',
        [req.user.id]
      );

      if (!user) {
        return responseUtils.error(res, HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.USER_NOT_FOUND);
      }

      // Verify current password
      const isCurrentPasswordValid = await passwordUtils.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, 'Current password is incorrect');
      }

      // Hash new password
      const hashedNewPassword = await passwordUtils.hash(newPassword);

      // Update password
      await database.run(
        'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [hashedNewPassword, req.user.id]
      );

      return responseUtils.success(res, HTTP_STATUS.OK, SUCCESS_MESSAGES.PASSWORD_UPDATED);
    } catch (error) {
      console.error('Change password error:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

module.exports = router;
