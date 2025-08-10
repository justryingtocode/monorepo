const sequelize = require('./database');
const User = require('../models/User');

const initializeDatabase = async () => {
  try {
    // Sync all models with database
    await sequelize.sync({ force: false }); // Use force: true to recreate tables
    
    console.log('✅ Database synchronized successfully');

    // Check if admin user exists
    const adminExists = await User.findOne({
      where: { email: 'admin@example.com' }
    });

    if (!adminExists) {
      // Create default admin user
      await User.create({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'admin123',
        role: 'admin',
        status: 'active'
      });
      
      console.log('✅ Default admin user created');
      console.log('📧 Email: admin@example.com');
      console.log('🔑 Password: admin123');
    } else {
      console.log('ℹ️  Admin user already exists');
    }

    // Create some sample users
    const sampleUsers = [
      {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'user',
        status: 'active'
      },
      {
        name: 'Jane Smith',
        email: 'jane@example.com',
        password: 'password123',
        role: 'moderator',
        status: 'active'
      },
      {
        name: 'Bob Johnson',
        email: 'bob@example.com',
        password: 'password123',
        role: 'user',
        status: 'inactive'
      }
    ];

    for (const userData of sampleUsers) {
      const userExists = await User.findOne({
        where: { email: userData.email }
      });

      if (!userExists) {
        await User.create(userData);
        console.log(`✅ Sample user created: ${userData.email}`);
      }
    }

    console.log('🎉 Database initialization completed');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
};

module.exports = initializeDatabase;
