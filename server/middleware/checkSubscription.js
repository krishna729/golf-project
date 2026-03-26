const User = require('../models/User');

/**
 * PRD §04 — Real-time subscription status check on every authenticated request.
 * Must run AFTER the `protect` middleware (req.user must already exist).
 *
 * Checks if the subscription expiry date has passed and auto-marks the user
 * as `lapsed` in the database, then blocks the request with 403.
 */
const checkSubscription = async (req, res, next) => {
  try {
    const user = req.user;

    // Admins bypass subscription checks
    if (user.role === 'admin') return next();

    // If already inactive/lapsed, block immediately
    if (user.subscriptionStatus !== 'active') {
      return res.status(403).json({
        message: 'An active subscription is required to access this feature.',
        subscriptionStatus: user.subscriptionStatus,
      });
    }

    // Check if the active subscription has actually expired
    if (user.subscriptionExpiry && new Date(user.subscriptionExpiry) < new Date()) {
      // Auto-mark as lapsed in the DB
      await User.findByIdAndUpdate(user._id, { subscriptionStatus: 'lapsed' });
      return res.status(403).json({
        message: 'Your subscription has expired. Please renew to continue.',
        subscriptionStatus: 'lapsed',
      });
    }

    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = checkSubscription;