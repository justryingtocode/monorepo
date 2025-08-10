# Monorepo

A modern monorepo setup with React frontend and Node.js backend.

## Structure

```
monorepo/
├── packages/
│   ├── frontend/     # React application with admin layout
│   └── backend/      # Node.js Express API
├── package.json      # Root workspace configuration
└── README.md         # This file
```

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- MySQL >= 8.0 (or MySQL Workbench)

## Getting Started

1. **Set up MySQL database:**
   ```bash
   # Option 1: Using MySQL Workbench
   # - Open MySQL Workbench
   # - Connect to your MySQL server
   # - Run the SQL script: packages/backend/setup-database.sql
   
   # Option 2: Using command line
   mysql -u root -p < packages/backend/setup-database.sql
   ```

2. **Set up environment variables:**
   ```bash
   # Copy environment files
   cp packages/backend/env.example packages/backend/.env
   cp packages/frontend/env.example packages/frontend/.env
   
   # Edit packages/backend/.env with your MySQL credentials:
   # DB_HOST=localhost
   # DB_PORT=3306
   # DB_NAME=admin_panel
   # DB_USER=root
   # DB_PASSWORD=your_mysql_password
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Start development servers:**
   ```bash
   npm run dev
   ```

   This will start both frontend and backend servers concurrently.

3. **Individual workspace commands:**
   ```bash
   # Frontend only
   npm run dev:frontend
   
   # Backend only
   npm run dev:backend
   ```

## Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build all packages
- `npm run test` - Run tests across all packages
- `npm run lint` - Run linting across all packages
- `npm run clean` - Clean all node_modules and build artifacts

## Frontend

The frontend is a React application with:
- Modern React 18+ with hooks
- Admin layout with sidebar navigation
- Responsive design
- Best practices with constants and organized imports

**Access:** http://localhost:3000

## Backend

The backend is a Node.js Express API with:
- RESTful API endpoints
- MySQL database integration with Sequelize ORM
- JWT authentication and authorization
- Middleware for validation and security
- Organized route structure

**Access:** http://localhost:5000

## Development

### Adding new packages

1. Create a new directory in `packages/`
2. Initialize with `npm init`
3. Add to workspace configuration if needed

### Best Practices

- Use constants files for configuration
- Organize imports properly
- Follow consistent naming conventions
- Use TypeScript for better type safety
- Implement proper error handling
- Add comprehensive documentation
