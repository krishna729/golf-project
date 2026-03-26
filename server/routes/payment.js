const express = require('express');
const router = express.Router();
const Stripe = require('stripe');
const { protect } = require('./auth');
const { sendSubscriptionConfirmed } = require('../utils/emailService');
const { handleDonationWebhook } = require('./donation');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PRICE_IDS = {
  monthly: 'price_1TEnwz0nUvKIcc4OHMpW6ajf',
  yearly: 'price_1TEnyj0nUvKIcc4OiTVaYnc3',
};

// ── POST /api/payment/create-checkout-session ─────────────────────────────────
router.post('/create-checkout-session', protect, async (req, res) => {
  try {
    const { plan } = req.body;
    if (!PRICE_IDS[plan]) return res.status(400).json({ message: 'Invalid plan.' });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [{ price: PRICE_IDS[plan], quantity: 1 }],
      customer_email: req.user.email,
      metadata: { userId: req.user._id.toString(), plan },
      success_url: `${process.env.CLIENT_URL}/dashboard?payment=success&plan=${plan}`,
      cancel_url: `${process.env.CLIENT_URL}/dashboard?payment=cancelled`,
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error('Stripe error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/payment/webhook ─────────────────────────────────────────────────
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = process.env.STRIPE_WEBHOOK_SECRET
      ? stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET)
      : JSON.parse(req.body.toString());
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const { userId, plan, type } = session.metadata || {};

    // ── One-time donation ──
    if (type === 'donation') {
      await handleDonationWebhook(session);
      return res.json({ received: true });
    }

    // ── Subscription activated ──
    if (userId && plan) {
      try {
        const User = require('../models/User');
        const Subscription = require('../models/Subsciption');

        const durationDays = plan === 'yearly' ? 365 : 30;
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + durationDays);

        const amount = plan === 'yearly' ? 19999 : 1999;
        const user = await User.findById(userId);
        const charityPct = user?.charityPercentage || 10;
        const charityContribution = Math.round(amount * (charityPct / 100));

        await Subscription.create({
          user: userId,
          plan,
          amount,
          charityContribution,
          prizePoolContribution: amount - charityContribution,
          endDate,
          status: 'active',
          stripeSubscriptionId: session.subscription || '',
          stripeCustomerId: session.customer || '',
        });

        await User.findByIdAndUpdate(userId, {
          subscriptionStatus: 'active',
          subscriptionPlan: plan,
          subscriptionExpiry: endDate,
        });

        // PRD §13 — subscription confirmed email
        if (user) sendSubscriptionConfirmed(user, plan, endDate);

        console.log(`Subscription activated: ${userId} — ${plan}`);
      } catch (err) {
        console.error('Webhook DB error:', err.message);
      }
    }
  }

  res.json({ received: true });
});

module.exports = router;