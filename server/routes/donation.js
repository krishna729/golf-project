const express = require('express');
const router = express.Router();
const Stripe = require('stripe');
const { protect } = require('./auth');
const Charity = require('../models/Charity');
const { sendDonationReceipt } = require('../utils/emailService');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * PRD §08 — Independent donation option (not tied to gameplay or subscription).
 * Uses Stripe Checkout in 'payment' mode for a one-time charge.
 */

// POST /api/donations/create-session
// Body: { charityId, amount } — amount in pence/cents (e.g. 500 = £5.00)
router.post('/create-session', protect, async (req, res) => {
  try {
    const { charityId, amount } = req.body;

    if (!amount || amount < 100) {
      return res.status(400).json({ message: 'Minimum donation is £1.00 (100 pence)' });
    }

    const charity = charityId ? await Charity.findById(charityId) : null;
    const charityName = charity?.name || 'GolfGives Charity Fund';

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment', // one-time, not a subscription
      line_items: [
        {
          price_data: {
            currency: 'gbp',
            unit_amount: amount,
            product_data: {
              name: `Donation to ${charityName}`,
              description: 'One-time charitable donation via GolfGives',
            },
          },
          quantity: 1,
        },
      ],
      customer_email: req.user.email,
      metadata: {
        userId: req.user._id.toString(),
        charityId: charityId || '',
        charityName,
        type: 'donation',
      },
      success_url: `${process.env.CLIENT_URL}/dashboard?donation=success&charity=${encodeURIComponent(charityName)}&charityId=${charityId || ''}`,
      cancel_url: `${process.env.CLIENT_URL}/dashboard?donation=cancelled`,
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error('Donation checkout error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/donations/webhook
// Re-uses the Stripe webhook — handles donation.checkout.session.completed
// NOTE: This is called from payment.js webhook handler — see payment.js
// This module exposes a handler function for use there.
const handleDonationWebhook = async (session) => {
  const { userId, charityId, charityName, amount } = {
    userId: session.metadata?.userId,
    charityId: session.metadata?.charityId,
    charityName: session.metadata?.charityName,
    amount: session.amount_total,
  };

  if (!userId) return;

  try {
    // Update charity total received
    if (charityId) {
      await Charity.findByIdAndUpdate(charityId, {
        $inc: { totalReceived: amount },
      });
    }

    // Auto-link charity to user's profile if they don't have one set
    if (charityId && userId) {
      const User = require('../models/User');
      await User.findOneAndUpdate(
        { _id: userId, charity: null }, // only set if not already chosen
        { charity: charityId }
      );
    }

    // Send receipt email
    const User = require('../models/User');
    const user = await User.findById(userId);
    if (user) {
      await sendDonationReceipt(user, amount, charityName || 'GolfGives Fund');
    }

    console.log(`Donation processed: £${(amount / 100).toFixed(2)} from user ${userId} → ${charityName}`);
  } catch (err) {
    console.error('Donation webhook handler error:', err.message);
  }
};

module.exports = router;
module.exports.handleDonationWebhook = handleDonationWebhook;