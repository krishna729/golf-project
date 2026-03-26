const express = require('express');
const router = express.Router();
const Score = require('../models/Score');
const { protect } = require('./auth');

// GET /api/scores - get my scores (latest 5, newest first)
router.get('/', protect, async (req, res) => {
  try {
    const scores = await Score.find({ user: req.user._id })
      .sort({ date: -1 })
      .limit(5);
    res.json(scores);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/scores - add a score (rolling 5)
router.post('/', protect, async (req, res) => {
  try {
    if (req.user.subscriptionStatus !== 'active')
      return res.status(403).json({ message: 'Active subscription required to enter scores' });

    const { value, date } = req.body;
    if (!value || value < 1 || value > 45)
      return res.status(400).json({ message: 'Score must be between 1 and 45' });
    if (!date)
      return res.status(400).json({ message: 'Date is required' });

    const count = await Score.countDocuments({ user: req.user._id });
    if (count >= 5) {
      // Remove the oldest score
      const oldest = await Score.findOne({ user: req.user._id }).sort({ date: 1 });
      await oldest.deleteOne();
    }

    const score = await Score.create({ user: req.user._id, value, date });
    res.status(201).json(score);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/scores/:id - edit a score
router.put('/:id', protect, async (req, res) => {
  try {
    const score = await Score.findOne({ _id: req.params.id, user: req.user._id });
    if (!score) return res.status(404).json({ message: 'Score not found' });
    const { value, date } = req.body;
    if (value) { if (value < 1 || value > 45) return res.status(400).json({ message: 'Score must be between 1 and 45' }); score.value = value; }
    if (date) score.date = date;
    await score.save();
    res.json(score);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/scores/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const score = await Score.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!score) return res.status(404).json({ message: 'Score not found' });
    res.json({ message: 'Score removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;