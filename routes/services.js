const express = require('express');
const { body, validationResult } = require('express-validator');
const { dbHelpers } = require('../config/supabase');

const router = express.Router();

// GET /api/services - Get all services
router.get('/', async (req, res) => {
  try {
    const { active_only = 'true' } = req.query;
    
    const filters = active_only === 'true' ? { is_active: true } : {};
    
    const { data: services, error } = await dbHelpers.find(
      'services',
      filters,
      'id, name, description, icon, price_starting, features, is_active, display_order, created_at',
      { column: 'display_order', ascending: true }
    );

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch services'
      });
    }

    res.json({
      success: true,
      services: services || []
    });
  } catch (error) {
    console.error('Services fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch services'
    });
  }
});

// GET /api/services/:id - Get single service
router.get('/:id', (req, res) => {
  const { id } = req.params;
  
  const db = new sqlite3.Database(dbPath);
  
  db.get(
    `SELECT id, name, description, icon, price_starting, features, is_active,
            display_order, datetime(created_at, 'localtime') as created_at,
            datetime(updated_at, 'localtime') as updated_at
     FROM services 
     WHERE id = ?`,
    [id],
    (err, row) => {
      if (err) {
        console.error('Database error:', err.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to fetch service'
        });
      }

      if (!row) {
        return res.status(404).json({
          success: false,
          message: 'Service not found'
        });
      }

      const service = {
        ...row,
        features: row.features ? JSON.parse(row.features) : [],
        is_active: row.is_active === 1
      };

      res.json({
        success: true,
        service: service
      });
    }
  );

  db.close();
});

// POST /api/services - Create new service (admin only)
router.post('/', [
  body('name').trim().isLength({ min: 1, max: 200 }).withMessage('Service name is required and must be under 200 characters'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description must be under 1000 characters'),
  body('icon').optional().isLength({ max: 10 }).withMessage('Icon must be under 10 characters'),
  body('price_starting').optional().isFloat({ min: 0 }).withMessage('Starting price must be a positive number'),
  body('features').optional().isArray().withMessage('Features must be an array'),
  body('is_active').optional().isBoolean().withMessage('Active status must be true or false'),
  body('display_order').optional().isInt({ min: 0 }).withMessage('Display order must be a positive integer')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { name, description, icon, price_starting, features = [], is_active = true, display_order = 0 } = req.body;

  const db = new sqlite3.Database(dbPath);
  
  db.run(
    `INSERT INTO services (name, description, icon, price_starting, features, is_active, display_order) 
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [name, description, icon, price_starting, JSON.stringify(features), is_active ? 1 : 0, display_order],
    function(err) {
      if (err) {
        console.error('Database error:', err.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to create service'
        });
      }

      res.status(201).json({
        success: true,
        message: 'Service created successfully',
        id: this.lastID
      });
    }
  );

  db.close();
});

// PUT /api/services/:id - Update service (admin only)
router.put('/:id', [
  body('name').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Service name must be under 200 characters'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description must be under 1000 characters'),
  body('icon').optional().isLength({ max: 10 }).withMessage('Icon must be under 10 characters'),
  body('price_starting').optional().isFloat({ min: 0 }).withMessage('Starting price must be a positive number'),
  body('features').optional().isArray().withMessage('Features must be an array'),
  body('is_active').optional().isBoolean().withMessage('Active status must be true or false'),
  body('display_order').optional().isInt({ min: 0 }).withMessage('Display order must be a positive integer')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { id } = req.params;
  const updates = req.body;
  
  // Build dynamic update query
  const updateFields = [];
  const params = [];
  
  Object.keys(updates).forEach(key => {
    if (updates[key] !== undefined) {
      updateFields.push(`${key} = ?`);
      if (key === 'features') {
        params.push(JSON.stringify(updates[key]));
      } else if (key === 'is_active') {
        params.push(updates[key] ? 1 : 0);
      } else {
        params.push(updates[key]);
      }
    }
  });

  if (updateFields.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No fields to update'
    });
  }

  updateFields.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  const db = new sqlite3.Database(dbPath);
  
  db.run(
    `UPDATE services SET ${updateFields.join(', ')} WHERE id = ?`,
    params,
    function(err) {
      if (err) {
        console.error('Database error:', err.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to update service'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Service not found'
        });
      }

      res.json({
        success: true,
        message: 'Service updated successfully'
      });
    }
  );

  db.close();
});

// DELETE /api/services/:id - Delete service (admin only)
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  const db = new sqlite3.Database(dbPath);
  
  // Check if service has bookings first
  db.get(
    'SELECT COUNT(*) as booking_count FROM bookings WHERE service_id = ?',
    [id],
    (err, result) => {
      if (err) {
        console.error('Database error:', err.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to check service bookings'
        });
      }

      if (result.booking_count > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete service with existing bookings. Deactivate instead.'
        });
      }

      // Delete the service
      db.run(
        'DELETE FROM services WHERE id = ?',
        [id],
        function(deleteErr) {
          if (deleteErr) {
            console.error('Database error:', deleteErr.message);
            return res.status(500).json({
              success: false,
              message: 'Failed to delete service'
            });
          }

          if (this.changes === 0) {
            return res.status(404).json({
              success: false,
              message: 'Service not found'
            });
          }

          res.json({
            success: true,
            message: 'Service deleted successfully'
          });
        }
      );
    }
  );

  db.close();
});

// POST /api/services/:id/toggle - Toggle service active status (admin only)
router.post('/:id/toggle', (req, res) => {
  const { id } = req.params;

  const db = new sqlite3.Database(dbPath);
  
  // First get current active status
  db.get(
    'SELECT is_active FROM services WHERE id = ?',
    [id],
    (err, row) => {
      if (err) {
        console.error('Database error:', err.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to fetch service'
        });
      }

      if (!row) {
        return res.status(404).json({
          success: false,
          message: 'Service not found'
        });
      }

      const newActiveStatus = row.is_active ? 0 : 1;

      // Update active status
      db.run(
        'UPDATE services SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newActiveStatus, id],
        function(updateErr) {
          if (updateErr) {
            console.error('Database error:', updateErr.message);
            return res.status(500).json({
              success: false,
              message: 'Failed to update service status'
            });
          }

          res.json({
            success: true,
            message: `Service ${newActiveStatus ? 'activated' : 'deactivated'} successfully`,
            is_active: newActiveStatus === 1
          });
        }
      );
    }
  );

  db.close();
});

module.exports = router;