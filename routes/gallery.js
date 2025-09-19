const express = require('express');
const { body, validationResult } = require('express-validator');
const { dbHelpers } = require('../config/supabase');

const router = express.Router();

// GET /api/gallery - Get gallery items
router.get('/', async (req, res) => {
  try {
    const { category, featured, limit = 50, offset = 0 } = req.query;
    
    let filters = {};
    if (category && category !== 'all') filters.category = category;
    if (featured === 'true') filters.is_featured = true;
    
    const { data: items, error } = await dbHelpers.find(
      'gallery_items',
      filters,
      'id, title, description, category, image_path, image_alt, is_featured, display_order, created_at',
      { column: 'display_order', ascending: true },
      parseInt(limit)
    );

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch gallery items'
      });
    }

    // Get total count for pagination
    const { count } = await dbHelpers.count('gallery_items', filters);

    res.json({
      success: true,
      items: items || [],
      pagination: {
        total: count || 0,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Gallery fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch gallery items'
    });
  }
});

// GET /api/gallery/categories - Get available categories
router.get('/categories', async (req, res) => {
  try {
    const { data: items, error } = await dbHelpers.getAll(
      'gallery_items',
      'category, COUNT(*) as count',
      null
    );

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch categories'
      });
    }

    // For now, just return unique categories (Supabase doesn't support GROUP BY easily in our helper)
    const categories = items ? [...new Set(items.map(item => item.category))] : [];

    res.json({
      success: true,
      categories: categories.map(cat => ({ category: cat, count: 1 }))
    });
  } catch (error) {
    console.error('Categories fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories'
    });
  }
});

// POST /api/gallery - Create gallery item (admin only)
router.post('/', [
  body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Title is required'),
  body('category').isIn(['portrait', 'wedding', 'prewedding', 'commercial', 'event']).withMessage('Invalid category'),
  body('image_path').notEmpty().withMessage('Image path is required'),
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

    const { title, description, category, image_path, image_alt, is_featured = false, display_order = 0 } = req.body;

    const { data, error } = await dbHelpers.insert('gallery_items', {
      title,
      description,
      category,
      image_path,
      image_alt,
      is_featured,
      display_order
    });

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create gallery item'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Gallery item created successfully',
      item: data[0]
    });
  } catch (error) {
    console.error('Gallery creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create gallery item'
    });
  }
});

// DELETE /api/gallery/:id - Delete gallery item (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await dbHelpers.delete('gallery_items', id);

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete gallery item'
      });
    }

    res.json({
      success: true,
      message: 'Gallery item deleted successfully'
    });
  } catch (error) {
    console.error('Gallery delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete gallery item'
    });
  }
});

module.exports = router;