const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { supabase, dbHelpers } = require('../config/supabase');

const router = express.Router();

// JWT middleware for authentication
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired token'
      });
    }
    req.user = user;
    next();
  });
};

// POST /api/admin/login - Admin login
router.post('/login', [
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 1 }).withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    try {
      // Find user by email
      const { data: users, error } = await dbHelpers.find('admin_users', { email, is_active: true });
      
      if (error || !users || users.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      const user = users[0];
      const validPassword = await bcrypt.compare(password, user.password_hash);
      
      if (!validPassword) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      // Update last login
      await dbHelpers.update('admin_users', user.id, {
        last_login: new Date().toISOString()
      });

      // Generate JWT token
      const token = jwt.sign(
        { 
          userId: user.id, 
          email: user.email, 
          role: user.role 
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        success: true,
        message: 'Login successful',
        token: token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        }
      });

    } catch (compareError) {
      console.error('Password comparison error:', compareError);
      res.status(500).json({
        success: false,
        message: 'Login failed'
      });
    }

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

// GET /api/admin/me - Get current admin user info
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const { data: user, error } = await dbHelpers.getById('admin_users', req.user.userId, 
      'id, email, name, role, created_at, last_login');
    
    if (error || !user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: user
    });
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user info'
    });
  }
});

// GET /api/admin/dashboard - Get dashboard statistics
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const stats = {};

    // Get contact count
    const { count: totalContacts } = await dbHelpers.count('contacts');
    stats.totalContacts = totalContacts || 0;

    // Get new contacts count (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const { count: newContacts } = await dbHelpers.count('contacts', {
      created_at: { gte: weekAgo.toISOString() }
    });
    stats.newContacts = newContacts || 0;

    // Get bookings count
    const { count: totalBookings } = await dbHelpers.count('bookings');
    stats.totalBookings = totalBookings || 0;

    // Get pending bookings count
    const { count: pendingBookings } = await dbHelpers.count('bookings', { status: 'pending' });
    stats.pendingBookings = pendingBookings || 0;

    // Get gallery items count
    const { count: galleryItems } = await dbHelpers.count('gallery_items');
    stats.galleryItems = galleryItems || 0;

    res.json({
      success: true,
      stats: stats
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load dashboard statistics'
    });
  }
});

// GET /api/admin/recent-activity - Get recent activity
router.get('/recent-activity', authenticateToken, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const activities = [];

    // Get recent contacts
    const { data: contacts } = await dbHelpers.find('contacts', {}, 
      'name, email, service, created_at', 
      { column: 'created_at', ascending: false }, 
      parseInt(limit)
    );

    if (contacts) {
      contacts.forEach(contact => {
        activities.push({
          type: 'contact',
          message: `New contact from ${contact.name} for ${contact.service}`,
          email: contact.email,
          created_at: contact.created_at
        });
      });
    }

    // Get recent bookings with service names
    const { data: bookings } = await supabase
      .from('bookings')
      .select(`
        name, 
        email, 
        created_at,
        services!inner(name)
      `)
      .order('created_at', { ascending: false })
      .limit(parseInt(limit));

    if (bookings && !bookings.error) {
      bookings.forEach(booking => {
        activities.push({
          type: 'booking',
          message: `New booking from ${booking.name} for ${booking.services?.name || 'Unknown service'}`,
          email: booking.email,
          created_at: booking.created_at
        });
      });
    }

    // Sort activities by date
    activities.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    res.json({
      success: true,
      activities: activities.slice(0, parseInt(limit))
    });
  } catch (error) {
    console.error('Recent activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load recent activity'
    });
  }
});

// POST /api/admin/change-password - Change admin password
router.post('/change-password', [
  authenticateToken,
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;
    const userId = req.user.userId;

    try {
      // Get current user
      const { data: user, error } = await dbHelpers.getById('admin_users', userId, 'password_hash');
      
      if (error || !user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Verify current password
      const validPassword = await bcrypt.compare(currentPassword, user.password_hash);
      
      if (!validPassword) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, 10);

      // Update password
      await dbHelpers.update('admin_users', userId, {
        password_hash: newPasswordHash
      });

      res.json({
        success: true,
        message: 'Password updated successfully'
      });
    } catch (bcryptError) {
      console.error('Password change error:', bcryptError);
      res.status(500).json({
        success: false,
        message: 'Failed to update password'
      });
    }

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update password'
    });
  }
});

// POST /api/admin/logout - Logout (client-side token removal)
router.post('/logout', authenticateToken, (req, res) => {
  // Note: With JWT, logout is typically handled client-side by removing the token
  // For additional security, you could implement a token blacklist
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

module.exports = router;