const express = require('express');
const router = express.Router();
const Charity = require('../models/Charity');

/**
 * PRD §08 — Public Charity Directory
 * No authentication required — visible to public visitors.
 */

// GET /api/charities
// Query params: search (string), category (string), featured (bool)
router.get('/', async (req, res) => {
  try {
    const { search, category, featured } = req.query;
    const filter = {};

    // Text search across name and description
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    const charities = await Charity.find(filter).sort({ featured: -1, name: 1 });
    res.json(charities);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/charities/categories — distinct category list for filter UI
router.get('/categories', async (req, res) => {
  try {
    const categories = await Charity.distinct('category');
    res.json(['All', ...categories.sort()]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/charities/featured — spotlight charities for homepage
router.get('/featured', async (req, res) => {
  try {
    const charities = await Charity.find({ featured: true }).limit(3);
    res.json(charities);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/charities/:id — individual charity profile
router.get('/:id', async (req, res) => {
  try {
    const charity = await Charity.findById(req.params.id);
    if (!charity) return res.status(404).json({ message: 'Charity not found' });
    res.json(charity);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;