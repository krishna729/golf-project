const mongoose = require('mongoose');

const winnerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  matchType: { type: String, enum: ['5-match', '4-match', '3-match'] },
  matchedNumbers: [Number],
  prizeAmount: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
  proofUrl: { type: String, default: '' },
  verified: { type: Boolean, default: false },
});

const drawSchema = new mongoose.Schema({
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  drawnNumbers: { type: [Number], default: [] },
  drawType: { type: String, enum: ['random', 'algorithmic'], default: 'random' },
  published: { type: Boolean, default: false },
  jackpotRolledOver: { type: Boolean, default: false },
  jackpotAmount: { type: Number, default: 0 },
  totalPrizePool: { type: Number, default: 0 },
  winners: [winnerSchema],
  simulated: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Draw', drawSchema);