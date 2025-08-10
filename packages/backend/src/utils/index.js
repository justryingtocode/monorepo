const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { JWT_CONFIG, VALIDATION_RULES } = require('../constants');

// Password utilities
const passwordUtils = {
  /**
   * Hash a password
   * @param {string} password - Plain text password
   * @returns {Promise<string>} Hashed password
   */
  hash: async (password) => {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  },

  /**
   * Compare a password with a hash
   * @param {string} password - Plain text password
   * @param {string} hash - Hashed password
   * @returns {Promise<boolean>} True if passwords match
   */
  compare: async (password, hash) => {
    return await bcrypt.compare(password, hash);
  },

  /**
   * Validate password strength
   * @param {string} password - Password to validate
   * @returns {Object} Validation result
   */
  validate: (password) => {
    const errors = [];

    if (password.length < VALIDATION_RULES.PASSWORD.MIN_LENGTH) {
      errors.push(`Password must be at least ${VALIDATION_RULES.PASSWORD.MIN_LENGTH} characters long`);
    }

    if (VALIDATION_RULES.PASSWORD.REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (VALIDATION_RULES.PASSWORD.REQUIRE_LOWERCASE && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (VALIDATION_RULES.PASSWORD.REQUIRE_NUMBERS && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (VALIDATION_RULES.PASSWORD.REQUIRE_SPECIAL_CHARS && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },
};

// JWT utilities
const jwtUtils = {
  /**
   * Generate JWT token
   * @param {Object} payload - Token payload
   * @returns {string} JWT token
   */
  generate: (payload) => {
    return jwt.sign(payload, JWT_CONFIG.SECRET, {
      expiresIn: JWT_CONFIG.EXPIRES_IN,
    });
  },

  /**
   * Generate refresh token
   * @param {Object} payload - Token payload
   * @returns {string} Refresh token
   */
  generateRefresh: (payload) => {
    return jwt.sign(payload, JWT_CONFIG.REFRESH_SECRET, {
      expiresIn: JWT_CONFIG.REFRESH_EXPIRES_IN,
    });
  },

  /**
   * Verify JWT token
   * @param {string} token - JWT token
   * @returns {Object} Decoded payload
   */
  verify: (token) => {
    try {
      return jwt.verify(token, JWT_CONFIG.SECRET);
    } catch (error) {
      throw new Error('Invalid token');
    }
  },

  /**
   * Verify refresh token
   * @param {string} token - Refresh token
   * @returns {Object} Decoded payload
   */
  verifyRefresh: (token) => {
    try {
      return jwt.verify(token, JWT_CONFIG.REFRESH_SECRET);
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  },
};

// Validation utilities
const validationUtils = {
  /**
   * Validate email format
   * @param {string} email - Email to validate
   * @returns {boolean} True if valid email
   */
  isValidEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Sanitize input string
   * @param {string} input - Input to sanitize
   * @returns {string} Sanitized string
   */
  sanitize: (input) => {
    if (typeof input !== 'string') return input;
    return input.trim().replace(/[<>]/g, '');
  },

  /**
   * Validate UUID format
   * @param {string} uuid - UUID to validate
   * @returns {boolean} True if valid UUID
   */
  isValidUUID: (uuid) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  },
};

// Response utilities
const responseUtils = {
  /**
   * Create success response
   * @param {Object} res - Express response object
   * @param {number} statusCode - HTTP status code
   * @param {string} message - Success message
   * @param {*} data - Response data
   */
  success: (res, statusCode = 200, message = 'Success', data = null) => {
    const response = {
      success: true,
      message,
    };

    if (data !== null) {
      response.data = data;
    }

    return res.status(statusCode).json(response);
  },

  /**
   * Create error response
   * @param {Object} res - Express response object
   * @param {number} statusCode - HTTP status code
   * @param {string} message - Error message
   * @param {*} errors - Error details
   */
  error: (res, statusCode = 500, message = 'Internal server error', errors = null) => {
    const response = {
      success: false,
      message,
    };

    if (errors !== null) {
      response.errors = errors;
    }

    return res.status(statusCode).json(response);
  },

  /**
   * Create paginated response
   * @param {Object} res - Express response object
   * @param {Array} data - Data array
   * @param {number} page - Current page
   * @param {number} limit - Items per page
   * @param {number} total - Total items
   */
  paginated: (res, data, page, limit, total) => {
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return res.status(200).json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  },
};

// Database utilities
const dbUtils = {
  /**
   * Generate UUID
   * @returns {string} UUID
   */
  generateId: () => uuidv4(),

  /**
   * Create timestamp
   * @returns {string} ISO timestamp
   */
  createTimestamp: () => new Date().toISOString(),

  /**
   * Format database error
   * @param {Error} error - Database error
   * @returns {Object} Formatted error
   */
  formatError: (error) => {
    if (error.code === 'SQLITE_CONSTRAINT') {
      return {
        type: 'constraint',
        message: 'Data constraint violation',
        field: error.message.includes('UNIQUE') ? 'unique' : 'foreign_key',
      };
    }

    return {
      type: 'database',
      message: 'Database error occurred',
    };
  },
};

// Async handler wrapper
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Error handler
const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  if (err.name === 'ValidationError') {
    return responseUtils.error(res, 400, 'Validation failed', err.errors);
  }

  if (err.name === 'UnauthorizedError') {
    return responseUtils.error(res, 401, 'Unauthorized access');
  }

  return responseUtils.error(res, 500, 'Internal server error');
};

module.exports = {
  passwordUtils,
  jwtUtils,
  validationUtils,
  responseUtils,
  dbUtils,
  asyncHandler,
  errorHandler,
};
