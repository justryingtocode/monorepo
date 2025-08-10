require('dotenv').config();
const express = require('express');
const compression = require('compression');
const morgan = require('morgan');

// Import configurations and utilities
const { SERVER_CONFIG, API_CONFIG } = require('./constants');
const { errorHandler } = require('./utils');
const {
  corsMiddleware,
  helmet,
  sanitizeRequest,
  maintenanceMode,
  requestId,
  logger,
} = require('./middleware');

// Import database
const database = require('./database');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const dashboardRoutes = require('./routes/dashboard');

// Create Express app
const app = express();

// Trust proxy for proper IP detection
app.set('trust proxy', 1);

// Middleware
app.use(compression()); // Enable gzip compression
app.use(helmet()); // Security headers
app.use(corsMiddleware); // CORS
app.use(morgan('combined')); // HTTP request logging
app.use(requestId); // Add request ID
app.use(logger); // Custom logging
app.use(maintenanceMode); // Maintenance mode check
app.use(sanitizeRequest); // Sanitize request data

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint (no authentication required)
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: SERVER_CONFIG.NODE_ENV,
  });
});

// API routes
app.use(`${API_CONFIG.PREFIX}/auth`, authRoutes);
app.use(`${API_CONFIG.PREFIX}/users`, userRoutes);
app.use(`${API_CONFIG.PREFIX}/dashboard`, dashboardRoutes);

// API documentation endpoint
app.get(`${API_CONFIG.PREFIX}/docs`, (req, res) => {
  res.json({
    success: true,
    message: 'API Documentation',
    version: API_CONFIG.VERSION,
    endpoints: {
      auth: {
        'POST /login': 'User login',
        'POST /register': 'User registration',
        'POST /refresh': 'Refresh access token',
        'POST /logout': 'User logout',
        'GET /me': 'Get current user profile',
        'PUT /me': 'Update current user profile',
        'PUT /change-password': 'Change password',
      },
      users: {
        'GET /': 'Get all users (admin only)',
        'GET /:id': 'Get user by ID (admin only)',
        'POST /': 'Create new user (admin only)',
        'PUT /:id': 'Update user (admin only)',
        'DELETE /:id': 'Delete user (admin only)',
        'PATCH /:id/toggle-status': 'Toggle user status (admin only)',
      },
      dashboard: {
        'GET /stats': 'Get dashboard statistics (admin only)',
        'GET /activity': 'Get recent activity (admin only)',
        'GET /user-growth': 'Get user growth data (admin only)',
        'GET /top-users': 'Get top performing users (admin only)',
        'GET /health': 'Get system health (admin only)',
        'GET /settings': 'Get settings (admin only)',
        'PUT /settings/:key': 'Update setting (admin only)',
      },
    },
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await database.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await database.close();
  process.exit(0);
});

// Unhandled promise rejection handler
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Uncaught exception handler
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start server
const startServer = async () => {
  try {
    // Initialize database
    await database.init();
    console.log('✅ Database initialized successfully');

    // Start Express server
    const server = app.listen(SERVER_CONFIG.PORT, SERVER_CONFIG.HOST, () => {
      console.log(`🚀 Server running on http://${SERVER_CONFIG.HOST}:${SERVER_CONFIG.PORT}`);
      console.log(`📊 Environment: ${SERVER_CONFIG.NODE_ENV}`);
      console.log(`🔗 API Base URL: http://${SERVER_CONFIG.HOST}:${SERVER_CONFIG.PORT}${API_CONFIG.PREFIX}`);
      console.log(`📚 API Docs: http://${SERVER_CONFIG.HOST}:${SERVER_CONFIG.PORT}${API_CONFIG.PREFIX}/docs`);
      console.log(`❤️  Health Check: http://${SERVER_CONFIG.HOST}:${SERVER_CONFIG.PORT}/health`);
    });

    // Handle server errors
    server.on('error', (error) => {
      if (error.syscall !== 'listen') {
        throw error;
      }

      const bind = typeof SERVER_CONFIG.PORT === 'string' ? 'Pipe ' + SERVER_CONFIG.PORT : 'Port ' + SERVER_CONFIG.PORT;

      switch (error.code) {
        case 'EACCES':
          console.error(`${bind} requires elevated privileges`);
          process.exit(1);
          break;
        case 'EADDRINUSE':
          console.error(`${bind} is already in use`);
          process.exit(1);
          break;
        default:
          throw error;
      }
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer();
