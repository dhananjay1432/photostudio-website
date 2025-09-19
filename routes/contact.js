const express = require('express');
const { body, validationResult } = require('express-validator');
const nodemailer = require('nodemailer');
const { dbHelpers } = require('../config/supabase');

const router = express.Router();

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

// Validation rules for contact form
const contactValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  body('service')
    .notEmpty()
    .withMessage('Please select a service'),
  body('message')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Message cannot exceed 1000 characters')
];

// POST /api/contact - Submit contact form
router.post('/', contactValidation, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, email, phone, service, message } = req.body;

    try {
      // Insert into database
      const { data, error } = await dbHelpers.insert('contacts', {
        name,
        email, 
        phone,
        service,
        message,
        status: 'new'
      });

      if (error) {
        console.error('Database error:', error);
        return res.status(500).json({
          success: false,
          message: 'Failed to save contact information'
        });
      }

      const contactId = data[0].id;

        // Send email notification (if configured)
        const transporter = createEmailTransporter();
        if (transporter) {
          // Email to admin
          const adminEmailOptions = {
            from: process.env.EMAIL_FROM,
            to: process.env.ADMIN_EMAIL || 'admin@photostudio.com',
            subject: `New Contact Form Submission - ${service}`,
            html: `
              <h2>New Contact Form Submission</h2>
              <p><strong>Name:</strong> ${name}</p>
              <p><strong>Email:</strong> ${email}</p>
              <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
              <p><strong>Service:</strong> ${service}</p>
              <p><strong>Message:</strong></p>
              <p>${message || 'No message provided'}</p>
              <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
              <hr>
              <p>Contact ID: ${contactId}</p>
            `
          };

          // Confirmation email to customer
          const customerEmailOptions = {
            from: process.env.EMAIL_FROM,
            to: email,
            subject: 'Thank you for contacting Studio Pro',
            html: `
              <h2>Thank you for your inquiry!</h2>
              <p>Dear ${name},</p>
              <p>We have received your inquiry about our <strong>${service}</strong> service.</p>
              <p>Our team will review your request and get back to you within 24 hours.</p>
              <p>Here's a copy of your submission:</p>
              <blockquote>
                <p><strong>Service:</strong> ${service}</p>
                <p><strong>Message:</strong> ${message || 'No message provided'}</p>
              </blockquote>
              <p>Best regards,<br>Studio Pro Team</p>
            `
          };

          // Send emails (don't wait for completion)
          transporter.sendMail(adminEmailOptions).catch(err => 
            console.error('Failed to send admin email:', err.message)
          );
          
          transporter.sendMail(customerEmailOptions).catch(err => 
            console.error('Failed to send customer email:', err.message)
          );
        }

      res.json({
        success: true,
        message: 'Thank you for your message! We\'ll get back to you soon.',
        contactId: contactId
      });
    } catch (insertError) {
      console.error('Contact form database error:', insertError);
      return res.status(500).json({
        success: false,
        message: 'Failed to save contact information'
      });
    }

  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while processing your request'
    });
  }
});

// GET /api/contact - Get all contacts (admin only)
router.get('/', async (req, res) => {
  try {
    const { data: contacts, error } = await dbHelpers.getAll('contacts', 
      'id, name, email, phone, service, message, status, created_at',
      { column: 'created_at', ascending: false }
    );

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch contacts'
      });
    }

    res.json({
      success: true,
      contacts: contacts || []
    });
  } catch (error) {
    console.error('Contact fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contacts'
    });
  }
});

// PUT /api/contact/:id/status - Update contact status (admin only)
router.put('/:id/status', [
  body('status').isIn(['new', 'pending', 'completed', 'cancelled'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const { status } = req.body;

    const { data, error } = await dbHelpers.update('contacts', id, { status });

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to update contact status'
      });
    }

    if (!data || data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }

    res.json({
      success: true,
      message: 'Contact status updated successfully'
    });
  } catch (error) {
    console.error('Contact status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update contact status'
    });
  }
});

// DELETE /api/contact/:id - Delete contact (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await dbHelpers.delete('contacts', id);

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete contact'
      });
    }

    res.json({
      success: true,
      message: 'Contact deleted successfully'
    });
  } catch (error) {
    console.error('Contact delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete contact'
    });
  }
});

module.exports = router;