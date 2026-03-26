const mongoose = require('mongoose');

const charitySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  image: { type: String, default: '' },
  category: { type: String, default: 'General' },
  featured: { type: Boolean, default: false },
  events: [{ title: String, date: Date, location: String, description: String }],
  totalReceived: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Charity', charitySchema);