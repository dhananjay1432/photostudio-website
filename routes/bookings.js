const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const { body, validationResult } = require('express-validator');
const nodemailer = require('nodemailer');

const router = express.Router();
const dbPath = process.env.DB_PATH || './database/photostudio.db';

// Email transporter configuration
const createEmailTransporter = () => {
  if (process.env.EMAIL_HOST) {
    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT || 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }
  return null;
};

// Booking validation rules
const bookingValidation = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email address'),
  body('phone').optional().isMobilePhone().withMessage('Please provide a valid phone number'),
  body('service_id').isInt({ min: 1 }).withMessage('Please select a valid service'),
  body('preferred_date').isISO8601().withMessage('Please provide a valid date'),
  body('preferred_time').optional().matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Please provide a valid time in HH:MM format'),
  body('location').optional().isLength({ max: 200 }).withMessage('Location must be under 200 characters'),
  body('special_requests').optional().isLength({ max: 1000 }).withMessage('Special requests must be under 1000 characters')
];

// POST /api/bookings - Create new booking
router.post('/', bookingValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, email, phone, service_id, preferred_date, preferred_time, location, special_requests } = req.body;

    const db = new sqlite3.Database(dbPath);
    
    // First, get service details
    db.get(
      'SELECT name as service_name, price_starting FROM services WHERE id = ? AND is_active = 1',
      [service_id],
      (err, service) => {
        if (err) {
          console.error('Database error:', err.message);
          return res.status(500).json({
            success: false,
            message: 'Failed to validate service'
          });
        }

        if (!service) {
          return res.status(400).json({
            success: false,
            message: 'Selected service is not available'
          });
        }

        // Create the booking
        db.run(
          `INSERT INTO bookings (name, email, phone, service_id, preferred_date, preferred_time, 
                                location, special_requests, status, total_amount) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [name, email, phone, service_id, preferred_date, preferred_time, location, special_requests, 'pending', service.price_starting],
          function(insertErr) {
            if (insertErr) {
              console.error('Database error:', insertErr.message);
              return res.status(500).json({
                success: false,
                message: 'Failed to create booking'
              });
            }

            const bookingId = this.lastID;

            // Send email notifications
            const transporter = createEmailTransporter();
            if (transporter) {
              // Email to admin
              const adminEmailOptions = {
                from: process.env.EMAIL_FROM,
                to: process.env.ADMIN_EMAIL || 'admin@photostudio.com',
                subject: `New Booking Request - ${service.service_name}`,
                html: `
                  <h2>New Booking Request</h2>
                  <p><strong>Booking ID:</strong> ${bookingId}</p>
                  <p><strong>Name:</strong> ${name}</p>
                  <p><strong>Email:</strong> ${email}</p>
                  <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
                  <p><strong>Service:</strong> ${service.service_name}</p>
                  <p><strong>Preferred Date:</strong> ${preferred_date}</p>
                  <p><strong>Preferred Time:</strong> ${preferred_time || 'Not specified'}</p>
                  <p><strong>Location:</strong> ${location || 'Not specified'}</p>
                  <p><strong>Special Requests:</strong></p>
                  <p>${special_requests || 'None'}</p>
                  <p><strong>Estimated Amount:</strong> $${service.price_starting}</p>
                  <p><strong>Status:</strong> Pending</p>
                  <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
                `
              };

              // Confirmation email to customer
              const customerEmailOptions = {
                from: process.env.EMAIL_FROM,
                to: email,
                subject: 'Booking Request Confirmed - Studio Pro',
                html: `
                  <h2>Booking Request Confirmed</h2>
                  <p>Dear ${name},</p>
                  <p>Thank you for your booking request! We have received the following details:</p>
                  <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Booking ID:</strong> ${bookingId}</p>
                    <p><strong>Service:</strong> ${service.service_name}</p>
                    <p><strong>Preferred Date:</strong> ${preferred_date}</p>
                    <p><strong>Preferred Time:</strong> ${preferred_time || 'Not specified'}</p>
                    <p><strong>Location:</strong> ${location || 'Not specified'}</p>
                    <p><strong>Estimated Starting Price:</strong> $${service.price_starting}</p>
                  </div>
                  <p>Our team will review your request and contact you within 24 hours to confirm availability and discuss details.</p>
                  <p>If you have any questions, please don't hesitate to contact us.</p>
                  <p>Best regards,<br>Studio Pro Team</p>
                `
              };

              // Send emails (don't wait for completion)
              transporter.sendMail(adminEmailOptions).catch(emailErr => 
                console.error('Failed to send admin booking email:', emailErr.message)
              );
              
              transporter.sendMail(customerEmailOptions).catch(emailErr => 
                console.error('Failed to send customer booking email:', emailErr.message)
              );
            }

            res.status(201).json({
              success: true,
              message: 'Booking request submitted successfully! We\'ll contact you soon.',
              bookingId: bookingId
            });
          }
        );
      }
    );

    db.close();

  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while processing your booking request'
    });
  }
});

// GET /api/bookings - Get all bookings (admin only)
router.get('/', (req, res) => {
  const { status, limit = 50, offset = 0 } = req.query;
  
  let query = `
    SELECT b.id, b.name, b.email, b.phone, b.preferred_date, b.preferred_time,
           b.location, b.special_requests, b.status, b.total_amount,
           s.name as service_name, s.icon as service_icon,
           datetime(b.created_at, 'localtime') as created_at
    FROM bookings b
    LEFT JOIN services s ON b.service_id = s.id
    WHERE 1=1
  `;
  
  const params = [];
  
  if (status) {
    query += ' AND b.status = ?';
    params.push(status);
  }
  
  query += ' ORDER BY b.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  const db = new sqlite3.Database(dbPath);
  
  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Database error:', err.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch bookings'
      });
    }

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM bookings WHERE 1=1';
    const countParams = [];
    
    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }

    db.get(countQuery, countParams, (countErr, countResult) => {
      if (countErr) {
        console.error('Count query error:', countErr.message);
      }

      res.json({
        success: true,
        bookings: rows,
        pagination: {
          total: countResult ? countResult.total : rows.length,
          limit: parseInt(limit),
          offset: parseInt(offset)
        }
      });
    });
  });

  db.close();
});

// GET /api/bookings/:id - Get single booking (admin only)
router.get('/:id', (req, res) => {
  const { id } = req.params;
  
  const db = new sqlite3.Database(dbPath);
  
  db.get(
    `SELECT b.*, s.name as service_name, s.icon as service_icon, s.price_starting,
            datetime(b.created_at, 'localtime') as created_at,
            datetime(b.updated_at, 'localtime') as updated_at
     FROM bookings b
     LEFT JOIN services s ON b.service_id = s.id
     WHERE b.id = ?`,
    [id],
    (err, row) => {
      if (err) {
        console.error('Database error:', err.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to fetch booking'
        });
      }

      if (!row) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      res.json({
        success: true,
        booking: row
      });
    }
  );

  db.close();
});

// PUT /api/bookings/:id/status - Update booking status (admin only)
router.put('/:id/status', [
  body('status').isIn(['pending', 'confirmed', 'in-progress', 'completed', 'cancelled']).withMessage('Invalid status')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { id } = req.params;
  const { status } = req.body;

  const db = new sqlite3.Database(dbPath);
  
  db.run(
    `UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [status, id],
    function(err) {
      if (err) {
        console.error('Database error:', err.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to update booking status'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      res.json({
        success: true,
        message: 'Booking status updated successfully'
      });
    }
  );

  db.close();
});

// PUT /api/bookings/:id - Update booking details (admin only)
router.put('/:id', [
  body('total_amount').optional().isFloat({ min: 0 }).withMessage('Total amount must be a positive number'),
  body('preferred_date').optional().isISO8601().withMessage('Please provide a valid date'),
  body('preferred_time').optional().matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Please provide a valid time'),
  body('location').optional().isLength({ max: 200 }).withMessage('Location must be under 200 characters')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { id } = req.params;
  const updates = req.body;
  
  // Build dynamic update query
  const updateFields = [];
  const params = [];
  
  Object.keys(updates).forEach(key => {
    if (updates[key] !== undefined && ['total_amount', 'preferred_date', 'preferred_time', 'location'].includes(key)) {
      updateFields.push(`${key} = ?`);
      params.push(updates[key]);
    }
  });

  if (updateFields.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No valid fields to update'
    });
  }

  updateFields.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  const db = new sqlite3.Database(dbPath);
  
  db.run(
    `UPDATE bookings SET ${updateFields.join(', ')} WHERE id = ?`,
    params,
    function(err) {
      if (err) {
        console.error('Database error:', err.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to update booking'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      res.json({
        success: true,
        message: 'Booking updated successfully'
      });
    }
  );

  db.close();
});

// DELETE /api/bookings/:id - Delete booking (admin only)
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  const db = new sqlite3.Database(dbPath);
  
  db.run(
    'DELETE FROM bookings WHERE id = ?',
    [id],
    function(err) {
      if (err) {
        console.error('Database error:', err.message);
        return res.status(500).json({
          success: false,
          message: 'Failed to delete booking'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      res.json({
        success: true,
        message: 'Booking deleted successfully'
      });
    }
  );

  db.close();
});

module.exports = router;