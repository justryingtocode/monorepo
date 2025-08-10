# Monorepo Setup Guide

This guide will help you set up and run the monorepo with React frontend and Node.js backend.

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   # Backend
   cp packages/backend/env.example packages/backend/.env
   
   # Frontend
   cp packages/frontend/env.example packages/frontend/.env
   ```

3. **Start development servers:**
   ```bash
   npm run dev
   ```

   This will start both frontend (http://localhost:3000) and backend (http://localhost:5000) concurrently.

## Default Credentials

The system creates a default admin user on first run:

- **Email:** admin@example.com
- **Password:** admin123

⚠️ **Important:** Change these credentials in production!

## Project Structure

```
monorepo/
├── packages/
│   ├── frontend/          # React application
│   │   ├── src/
│   │   │   ├── components/  # Reusable UI components
│   │   │   ├── pages/       # Page components
│   │   │   ├── constants/   # Configuration constants
│   │   │   ├── types/       # TypeScript type definitions
│   │   │   └── utils/       # Utility functions
│   │   └── public/          # Static assets
│   └── backend/           # Node.js Express API
│       ├── src/
│       │   ├── routes/     # API route handlers
│       │   ├── middleware/ # Express middleware
│       │   ├── database/   # Database setup and queries
│       │   ├── constants/  # Configuration constants
│       │   └── utils/      # Utility functions
│       └── database.sqlite # SQLite database (created on first run)
├── package.json           # Root workspace configuration
└── README.md             # Project documentation
```

## Available Scripts

### Root Level
- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build all packages
- `npm run test` - Run tests across all packages
- `npm run lint` - Run linting across all packages
- `npm run clean` - Clean all node_modules and build artifacts

### Frontend Only
- `npm run dev:frontend` - Start React development server
- `npm run build:frontend` - Build React application
- `npm run test:frontend` - Run React tests

### Backend Only
- `npm run dev:backend` - Start Node.js development server
- `npm run build:backend` - Build Node.js application
- `npm run test:backend` - Run Node.js tests

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/me` - Update current user profile
- `PUT /api/auth/change-password` - Change password

### Users (Admin Only)
- `GET /api/users` - Get all users with pagination
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `PATCH /api/users/:id/toggle-status` - Toggle user status

### Dashboard (Admin Only)
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/activity` - Get recent activity
- `GET /api/dashboard/user-growth` - Get user growth data
- `GET /api/dashboard/top-users` - Get top performing users
- `GET /api/dashboard/health` - Get system health
- `GET /api/dashboard/settings` - Get settings
- `PUT /api/dashboard/settings/:key` - Update setting

## Features

### Frontend
- ✅ Modern React 18+ with TypeScript
- ✅ Responsive admin layout with sidebar navigation
- ✅ Tailwind CSS for styling
- ✅ Lucide React icons
- ✅ React Router for navigation
- ✅ Axios for API communication
- ✅ Form validation and error handling
- ✅ Responsive design for mobile and desktop
- ✅ Dark/light theme support (ready for implementation)

### Backend
- ✅ Express.js with latest features
- ✅ SQLite database with automatic setup
- ✅ JWT authentication with refresh tokens
- ✅ Role-based authorization
- ✅ Input validation and sanitization
- ✅ Rate limiting and security headers
- ✅ Comprehensive error handling
- ✅ Activity logging
- ✅ API documentation endpoint
- ✅ Health check endpoint
- ✅ Graceful shutdown handling

## Best Practices Implemented

### Code Organization
- ✅ Constants files for configuration
- ✅ Organized imports and exports
- ✅ TypeScript for type safety
- ✅ Modular component structure
- ✅ Reusable utility functions
- ✅ Consistent naming conventions

### Security
- ✅ Password hashing with bcrypt
- ✅ JWT token authentication
- ✅ Input validation and sanitization
- ✅ CORS configuration
- ✅ Security headers with Helmet
- ✅ Rate limiting
- ✅ SQL injection prevention

### Performance
- ✅ Gzip compression
- ✅ Efficient database queries
- ✅ Pagination for large datasets
- ✅ Optimized React components
- ✅ Lazy loading ready

### Development Experience
- ✅ Hot reloading for both frontend and backend
- ✅ Comprehensive logging
- ✅ Error handling and debugging
- ✅ Environment configuration
- ✅ Development and production builds

## Environment Variables

### Backend (.env)
```env
PORT=5000
HOST=localhost
NODE_ENV=development
DATABASE_URL=./database.sqlite
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h
JWT_REFRESH_SECRET=your-super-secret-refresh-key
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:5000
REACT_APP_NAME=Admin Dashboard
REACT_APP_VERSION=1.0.0
REACT_APP_ENABLE_ANALYTICS=false
REACT_APP_ENABLE_DEBUG_MODE=true
```

## Database Schema

The application automatically creates the following tables:

- **users** - User accounts and profiles
- **sessions** - JWT refresh token storage
- **user_activity** - User action logging
- **settings** - Application configuration

## Troubleshooting

### Common Issues

1. **Port already in use:**
   - Change the PORT in backend .env file
   - Kill existing processes using the port

2. **Database connection issues:**
   - Ensure write permissions in the backend directory
   - Delete database.sqlite and restart to recreate

3. **CORS errors:**
   - Verify CORS_ORIGIN in backend .env matches frontend URL
   - Check that both servers are running

4. **Build errors:**
   - Clear node_modules and reinstall: `npm run clean && npm install`
   - Check Node.js version compatibility

### Development Tips

- Use the API documentation endpoint: http://localhost:5000/api/docs
- Check the health endpoint: http://localhost:5000/health
- Monitor server logs for debugging
- Use browser dev tools for frontend debugging

## Production Deployment

1. Set NODE_ENV=production
2. Use strong JWT secrets
3. Configure proper CORS origins
4. Set up a production database (PostgreSQL/MySQL recommended)
5. Use environment-specific configuration
6. Set up proper logging and monitoring
7. Configure SSL/TLS certificates
8. Set up backup and recovery procedures

## Contributing

1. Follow the existing code structure
2. Use TypeScript for new frontend code
3. Add proper error handling
4. Include input validation
5. Write tests for new features
6. Update documentation as needed

## License

This project is open source and available under the MIT License.
