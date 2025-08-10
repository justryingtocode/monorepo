const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

class Database {
  constructor() {
    this.db = null;
  }

  async init() {
    return new Promise((resolve, reject) => {
      const dbPath = path.join(__dirname, '../../database.sqlite');
      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('Error opening database:', err);
          reject(err);
        } else {
          console.log('Connected to SQLite database');
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  async createTables() {
    const tables = [
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        status TEXT DEFAULT 'active',
        avatar TEXT,
        last_login DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        refresh_token TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,
      `CREATE TABLE IF NOT EXISTS user_activity (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        action TEXT NOT NULL,
        details TEXT,
        ip_address TEXT,
        user_agent TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,
      `CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        description TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    ];

    for (const table of tables) {
      await this.run(table);
    }

    // Insert default admin user if not exists
    await this.insertDefaultData();
  }

  async insertDefaultData() {
    try {
      // Check if admin user exists
      const admin = await this.get('SELECT id FROM users WHERE email = ?', ['admin@example.com']);
      
      if (!admin) {
        const hashedPassword = await bcrypt.hash('admin123', 12);
        await this.run(
          `INSERT INTO users (id, name, email, password, role, status) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          ['admin-001', 'Admin User', 'admin@example.com', hashedPassword, 'admin', 'active']
        );
        console.log('✅ Default admin user created');
        console.log('📧 Email: admin@example.com');
        console.log('🔑 Password: admin123');
      }

      // Insert sample users
      const sampleUsers = [
        {
          id: 'user-001',
          name: 'John Doe',
          email: 'john@example.com',
          password: await bcrypt.hash('password123', 12),
          role: 'user',
          status: 'active'
        },
        {
          id: 'user-002',
          name: 'Jane Smith',
          email: 'jane@example.com',
          password: await bcrypt.hash('password123', 12),
          role: 'moderator',
          status: 'active'
        },
        {
          id: 'user-003',
          name: 'Bob Johnson',
          email: 'bob@example.com',
          password: await bcrypt.hash('password123', 12),
          role: 'user',
          status: 'inactive'
        }
      ];

      for (const user of sampleUsers) {
        const exists = await this.get('SELECT id FROM users WHERE email = ?', [user.email]);
        if (!exists) {
          await this.run(
            `INSERT INTO users (id, name, email, password, role, status) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [user.id, user.name, user.email, user.password, user.role, user.status]
          );
          console.log(`✅ Sample user created: ${user.email}`);
        }
      }

      // Insert default settings
      const defaultSettings = [
        ['app_name', 'Admin Panel', 'Application name'],
        ['app_version', '1.0.0', 'Application version'],
        ['maintenance_mode', 'false', 'Maintenance mode status']
      ];

      for (const [key, value, description] of defaultSettings) {
        await this.run(
          'INSERT OR IGNORE INTO settings (key, value, description) VALUES (?, ?, ?)',
          [key, value, description]
        );
      }

    } catch (error) {
      console.error('Error inserting default data:', error);
    }
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  close() {
    return new Promise((resolve) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            console.error('Error closing database:', err);
          } else {
            console.log('Database connection closed');
          }
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

module.exports = new Database();
