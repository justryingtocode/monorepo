const express = require('express');
const { body } = require('express-validator');
const { 
  authenticate, 
  authorize, 
  validate, 
  logActivity,
  createRateLimiter 
} = require('../middleware');
const { responseUtils, passwordUtils, validationUtils, dbUtils } = require('../utils');
const { ERROR_MESSAGES, SUCCESS_MESSAGES, HTTP_STATUS, PAGINATION } = require('../constants');
const database = require('../database');

const router = express.Router();

// Rate limiting for user routes
const userRateLimiter = createRateLimiter(15 * 60 * 1000, 100, 'Too many user requests');

// Validation rules
const userValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long'),
  body('role')
    .optional()
    .isIn(['admin', 'user', 'moderator'])
    .withMessage('Role must be admin, user, or moderator'),
];

const updateUserValidation = [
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
  body('role')
    .optional()
    .isIn(['admin', 'user', 'moderator'])
    .withMessage('Role must be admin, user, or moderator'),
];

// Get all users with pagination
router.get('/', 
  authenticate, 
  authorize('admin'), 
  userRateLimiter,
  logActivity('view_users'),
  async (req, res) => {
    try {
      const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
      const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
      const offset = (page - 1) * limit;
      const search = req.query.search || '';

      let whereClause = '';
      let params = [];

      if (search) {
        whereClause = 'WHERE name LIKE ? OR email LIKE ?';
        params = [`%${search}%`, `%${search}%`];
      }

      // Get total count
      const countResult = await database.get(
        `SELECT COUNT(*) as total FROM users ${whereClause}`,
        params
      );
      const total = countResult.total;

      // Get users
      const users = await database.all(
        `SELECT id, name, email, role, avatar, is_active, created_at, updated_at 
         FROM users ${whereClause}
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      // Remove password from response
      const sanitizedUsers = users.map(user => ({
        ...user,
        is_active: Boolean(user.is_active)
      }));

      return responseUtils.paginated(res, sanitizedUsers, page, limit, total);
    } catch (error) {
      console.error('Error fetching users:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

// Get user by ID
router.get('/:id', 
  authenticate, 
  authorize('admin'), 
  userRateLimiter,
  logActivity('view_user'),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!validationUtils.isValidUUID(id)) {
        return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, 'Invalid user ID');
      }

      const user = await database.get(
        `SELECT id, name, email, role, avatar, is_active, created_at, updated_at 
         FROM users WHERE id = ?`,
        [id]
      );

      if (!user) {
        return responseUtils.error(res, HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.USER_NOT_FOUND);
      }

      return responseUtils.success(res, HTTP_STATUS.OK, 'User retrieved successfully', {
        ...user,
        is_active: Boolean(user.is_active)
      });
    } catch (error) {
      console.error('Error fetching user:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

// Create new user
router.post('/', 
  authenticate, 
  authorize('admin'), 
  userRateLimiter,
  userValidation,
  validate,
  logActivity('create_user'),
  async (req, res) => {
    try {
      const { name, email, password, role = 'user' } = req.body;

      // Check if email already exists
      const existingUser = await database.get('SELECT id FROM users WHERE email = ?', [email]);
      if (existingUser) {
        return responseUtils.error(res, HTTP_STATUS.CONFLICT, ERROR_MESSAGES.EMAIL_EXISTS);
      }

      // Validate password strength
      const passwordValidation = passwordUtils.validate(password);
      if (!passwordValidation.isValid) {
        return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, ERROR_MESSAGES.WEAK_PASSWORD, passwordValidation.errors);
      }

      // Hash password
      const hashedPassword = await passwordUtils.hash(password);

      // Create user
      const userId = dbUtils.generateId();
      await database.run(
        `INSERT INTO users (id, name, email, password, role) 
         VALUES (?, ?, ?, ?, ?)`,
        [userId, name, email, hashedPassword, role]
      );

      // Get created user (without password)
      const newUser = await database.get(
        `SELECT id, name, email, role, avatar, is_active, created_at, updated_at 
         FROM users WHERE id = ?`,
        [userId]
      );

      return responseUtils.success(res, HTTP_STATUS.CREATED, SUCCESS_MESSAGES.USER_CREATED, {
        ...newUser,
        is_active: Boolean(newUser.is_active)
      });
    } catch (error) {
      console.error('Error creating user:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

// Update user
router.put('/:id', 
  authenticate, 
  authorize('admin'), 
  userRateLimiter,
  updateUserValidation,
  validate,
  logActivity('update_user'),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { name, email, role } = req.body;

      if (!validationUtils.isValidUUID(id)) {
        return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, 'Invalid user ID');
      }

      // Check if user exists
      const existingUser = await database.get('SELECT id FROM users WHERE id = ?', [id]);
      if (!existingUser) {
        return responseUtils.error(res, HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.USER_NOT_FOUND);
      }

      // Check if email is being changed and if it already exists
      if (email) {
        const emailExists = await database.get(
          'SELECT id FROM users WHERE email = ? AND id != ?', 
          [email, id]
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
        params.push(email);
      }
      if (role) {
        updates.push('role = ?');
        params.push(role);
      }

      if (updates.length === 0) {
        return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, 'No fields to update');
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(id);

      await database.run(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        params
      );

      // Get updated user
      const updatedUser = await database.get(
        `SELECT id, name, email, role, avatar, is_active, created_at, updated_at 
         FROM users WHERE id = ?`,
        [id]
      );

      return responseUtils.success(res, HTTP_STATUS.OK, SUCCESS_MESSAGES.USER_UPDATED, {
        ...updatedUser,
        is_active: Boolean(updatedUser.is_active)
      });
    } catch (error) {
      console.error('Error updating user:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

// Delete user
router.delete('/:id', 
  authenticate, 
  authorize('admin'), 
  userRateLimiter,
  logActivity('delete_user'),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!validationUtils.isValidUUID(id)) {
        return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, 'Invalid user ID');
      }

      // Check if user exists
      const existingUser = await database.get('SELECT id FROM users WHERE id = ?', [id]);
      if (!existingUser) {
        return responseUtils.error(res, HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.USER_NOT_FOUND);
      }

      // Delete user
      await database.run('DELETE FROM users WHERE id = ?', [id]);

      return responseUtils.success(res, HTTP_STATUS.OK, SUCCESS_MESSAGES.USER_DELETED);
    } catch (error) {
      console.error('Error deleting user:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

// Toggle user active status
router.patch('/:id/toggle-status', 
  authenticate, 
  authorize('admin'), 
  userRateLimiter,
  logActivity('toggle_user_status'),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!validationUtils.isValidUUID(id)) {
        return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, 'Invalid user ID');
      }

      // Check if user exists
      const existingUser = await database.get('SELECT id, is_active FROM users WHERE id = ?', [id]);
      if (!existingUser) {
        return responseUtils.error(res, HTTP_STATUS.NOT_FOUND, ERROR_MESSAGES.USER_NOT_FOUND);
      }

      // Toggle status
      const newStatus = existingUser.is_active ? 0 : 1;
      await database.run(
        'UPDATE users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newStatus, id]
      );

      return responseUtils.success(res, HTTP_STATUS.OK, 'User status updated successfully', {
        is_active: Boolean(newStatus)
      });
    } catch (error) {
      console.error('Error toggling user status:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
    }
  }
);

module.exports = router;
