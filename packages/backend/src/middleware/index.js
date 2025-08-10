const { validationResult } = require('express-validator');
const { jwtUtils, responseUtils, validationUtils } = require('../utils');
const { ERROR_MESSAGES, HTTP_STATUS } = require('../constants');

// Authentication middleware
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return responseUtils.error(res, HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.UNAUTHORIZED);
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const decoded = jwtUtils.verify(token);
    
    req.user = decoded;
    next();
  } catch (error) {
    return responseUtils.error(res, HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.INVALID_TOKEN);
  }
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return responseUtils.error(res, HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.UNAUTHORIZED);
    }

    if (!roles.includes(req.user.role)) {
      return responseUtils.error(res, HTTP_STATUS.FORBIDDEN, ERROR_MESSAGES.FORBIDDEN);
    }

    next();
  };
};

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.path,
      message: error.msg,
      value: error.value
    }));
    
    return responseUtils.error(
      res, 
      HTTP_STATUS.UNPROCESSABLE_ENTITY, 
      ERROR_MESSAGES.VALIDATION_ERROR, 
      errorMessages
    );
  }
  
  next();
};

// Rate limiting middleware
const rateLimit = require('express-rate-limit');

const createRateLimiter = (windowMs, max, message = 'Too many requests') => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message,
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// Logging middleware
const logger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  
  next();
};

// Error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, 'Validation failed', err.errors);
  }

  if (err.name === 'UnauthorizedError') {
    return responseUtils.error(res, HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.UNAUTHORIZED);
  }

  if (err.code === 'SQLITE_CONSTRAINT') {
    return responseUtils.error(res, HTTP_STATUS.CONFLICT, 'Data constraint violation');
  }

  // Default error
  return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
};

// CORS middleware
const cors = require('cors');
const { CORS_CONFIG } = require('../constants');

const corsMiddleware = cors(CORS_CONFIG);

// Security middleware
const helmet = require('helmet');

// Request sanitization middleware
const sanitizeRequest = (req, res, next) => {
  // Sanitize body
  if (req.body) {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = validationUtils.sanitize(req.body[key]);
      }
    });
  }

  // Sanitize query parameters
  if (req.query) {
    Object.keys(req.query).forEach(key => {
      if (typeof req.query[key] === 'string') {
        req.query[key] = validationUtils.sanitize(req.query[key]);
      }
    });
  }

  next();
};

// Activity logging middleware
const logActivity = (action) => {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log activity after response is sent
      if (req.user && res.statusCode < 400) {
        const database = require('../database');
        const { dbUtils } = require('../utils');
        
        database.run(
          `INSERT INTO user_activity (id, user_id, action, details, ip_address, user_agent) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            dbUtils.generateId(),
            req.user.id,
            action,
            JSON.stringify({ method: req.method, url: req.originalUrl }),
            req.ip,
            req.get('User-Agent')
          ]
        ).catch(console.error);
      }
      
      originalSend.call(this, data);
    };
    
    next();
  };
};

// Maintenance mode middleware
const maintenanceMode = async (req, res, next) => {
  try {
    const database = require('../database');
    const setting = await database.get(
      'SELECT value FROM settings WHERE key = ?', 
      ['maintenance_mode']
    );
    
    if (setting && setting.value === 'true' && req.path !== '/api/health') {
      return responseUtils.error(
        res, 
        HTTP_STATUS.SERVICE_UNAVAILABLE, 
        'Service temporarily unavailable for maintenance'
      );
    }
    
    next();
  } catch (error) {
    next();
  }
};

// Request ID middleware
const requestId = (req, res, next) => {
  req.id = require('uuid').v4();
  res.setHeader('X-Request-ID', req.id);
  next();
};

module.exports = {
  authenticate,
  authorize,
  validate,
  createRateLimiter,
  logger,
  errorHandler,
  corsMiddleware,
  helmet,
  sanitizeRequest,
  logActivity,
  maintenanceMode,
  requestId,
};
