const express = require('express');
const { authenticate, authorize, logActivity } = require('../middleware');
const { responseUtils } = require('../utils');
const { HTTP_STATUS } = require('../constants');
const database = require('../database');

const router = express.Router();

// Get dashboard statistics
router.get('/stats', 
  authenticate, 
  authorize('admin'), 
  logActivity('view_dashboard_stats'),
  async (req, res) => {
    try {
      // Get total users count
      const totalUsersResult = await database.get('SELECT COUNT(*) as total FROM users');
      const totalUsers = totalUsersResult.total;

      // Get active users count
      const activeUsersResult = await database.get('SELECT COUNT(*) as total FROM users WHERE is_active = 1');
      const activeUsers = activeUsersResult.total;

      // Get users by role
      const usersByRole = await database.all(`
        SELECT role, COUNT(*) as count 
        FROM users 
        GROUP BY role
      `);

      // Get recent user registrations (last 7 days)
      const recentRegistrationsResult = await database.get(`
        SELECT COUNT(*) as total 
        FROM users 
        WHERE created_at >= datetime('now', '-7 days')
      `);
      const recentRegistrations = recentRegistrationsResult.total;

      // Get user activity in last 24 hours
      const recentActivityResult = await database.get(`
        SELECT COUNT(*) as total 
        FROM user_activity 
        WHERE created_at >= datetime('now', '-1 day')
      `);
      const recentActivity = recentActivityResult.total;

      // Calculate growth rate (comparing last 7 days to previous 7 days)
      const lastWeekResult = await database.get(`
        SELECT COUNT(*) as total 
        FROM users 
        WHERE created_at >= datetime('now', '-7 days') 
        AND created_at < datetime('now', '-14 days')
      `);
      const lastWeek = lastWeekResult.total;
      const growthRate = lastWeek > 0 ? ((recentRegistrations - lastWeek) / lastWeek * 100).toFixed(1) : 0;

      const stats = {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        usersByRole: usersByRole.reduce((acc, item) => {
          acc[item.role] = item.count;
          return acc;
        }, {}),
        recentRegistrations,
        recentActivity,
        growthRate: parseFloat(growthRate),
        activeRate: totalUsers > 0 ? ((activeUsers / totalUsers) * 100).toFixed(1) : 0,
      };

      return responseUtils.success(res, HTTP_STATUS.OK, 'Dashboard statistics retrieved successfully', stats);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to fetch dashboard statistics');
    }
  }
);

// Get recent activity
router.get('/activity', 
  authenticate, 
  authorize('admin'), 
  logActivity('view_dashboard_activity'),
  async (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const offset = parseInt(req.query.offset) || 0;

      const activities = await database.all(`
        SELECT 
          ua.id,
          ua.action,
          ua.details,
          ua.ip_address,
          ua.user_agent,
          ua.created_at,
          u.name as user_name,
          u.email as user_email
        FROM user_activity ua
        LEFT JOIN users u ON ua.user_id = u.id
        ORDER BY ua.created_at DESC
        LIMIT ? OFFSET ?
      `, [limit, offset]);

      // Parse details JSON
      const formattedActivities = activities.map(activity => ({
        ...activity,
        details: activity.details ? JSON.parse(activity.details) : null,
      }));

      return responseUtils.success(res, HTTP_STATUS.OK, 'Recent activity retrieved successfully', formattedActivities);
    } catch (error) {
      console.error('Error fetching recent activity:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to fetch recent activity');
    }
  }
);

// Get user growth chart data
router.get('/user-growth', 
  authenticate, 
  authorize('admin'), 
  logActivity('view_user_growth'),
  async (req, res) => {
    try {
      const days = parseInt(req.query.days) || 30;

      const growthData = await database.all(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as new_users
        FROM users 
        WHERE created_at >= datetime('now', '-${days} days')
        GROUP BY DATE(created_at)
        ORDER BY date ASC
      `);

      // Fill in missing dates with 0
      const filledData = [];
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      for (let i = 0; i < days; i++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(currentDate.getDate() + i);
        const dateStr = currentDate.toISOString().split('T')[0];
        
        const existingData = growthData.find(item => item.date === dateStr);
        filledData.push({
          date: dateStr,
          new_users: existingData ? existingData.new_users : 0,
        });
      }

      return responseUtils.success(res, HTTP_STATUS.OK, 'User growth data retrieved successfully', filledData);
    } catch (error) {
      console.error('Error fetching user growth data:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to fetch user growth data');
    }
  }
);

// Get top performing users (by activity)
router.get('/top-users', 
  authenticate, 
  authorize('admin'), 
  logActivity('view_top_users'),
  async (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const days = parseInt(req.query.days) || 30;

      const topUsers = await database.all(`
        SELECT 
          u.id,
          u.name,
          u.email,
          u.role,
          COUNT(ua.id) as activity_count
        FROM users u
        LEFT JOIN user_activity ua ON u.id = ua.user_id 
          AND ua.created_at >= datetime('now', '-${days} days')
        GROUP BY u.id, u.name, u.email, u.role
        ORDER BY activity_count DESC
        LIMIT ?
      `, [limit]);

      return responseUtils.success(res, HTTP_STATUS.OK, 'Top users retrieved successfully', topUsers);
    } catch (error) {
      console.error('Error fetching top users:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to fetch top users');
    }
  }
);

// Get system health information
router.get('/health', 
  authenticate, 
  authorize('admin'), 
  async (req, res) => {
    try {
      // Check database connection
      const dbHealth = await database.get('SELECT 1 as health');
      const dbStatus = dbHealth ? 'healthy' : 'unhealthy';

      // Get system information
      const systemInfo = {
        database: dbStatus,
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        nodeVersion: process.version,
        platform: process.platform,
        timestamp: new Date().toISOString(),
      };

      return responseUtils.success(res, HTTP_STATUS.OK, 'System health check completed', systemInfo);
    } catch (error) {
      console.error('Error checking system health:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to check system health');
    }
  }
);

// Get settings overview
router.get('/settings', 
  authenticate, 
  authorize('admin'), 
  logActivity('view_settings'),
  async (req, res) => {
    try {
      const settings = await database.all('SELECT key, value, description FROM settings ORDER BY key');

      const settingsObject = settings.reduce((acc, setting) => {
        acc[setting.key] = {
          value: setting.value,
          description: setting.description,
        };
        return acc;
      }, {});

      return responseUtils.success(res, HTTP_STATUS.OK, 'Settings retrieved successfully', settingsObject);
    } catch (error) {
      console.error('Error fetching settings:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to fetch settings');
    }
  }
);

// Update setting
router.put('/settings/:key', 
  authenticate, 
  authorize('admin'), 
  logActivity('update_setting'),
  async (req, res) => {
    try {
      const { key } = req.params;
      const { value } = req.body;

      if (!value) {
        return responseUtils.error(res, HTTP_STATUS.BAD_REQUEST, 'Value is required');
      }

      // Check if setting exists
      const existingSetting = await database.get('SELECT id FROM settings WHERE key = ?', [key]);
      if (!existingSetting) {
        return responseUtils.error(res, HTTP_STATUS.NOT_FOUND, 'Setting not found');
      }

      // Update setting
      await database.run(
        'UPDATE settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ?',
        [value, key]
      );

      return responseUtils.success(res, HTTP_STATUS.OK, 'Setting updated successfully', { key, value });
    } catch (error) {
      console.error('Error updating setting:', error);
      return responseUtils.error(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to update setting');
    }
  }
);

module.exports = router;
