const dotenv = require('dotenv');
dotenv.config(); // ← MUST be first — loads env vars before any other module reads them

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const passport = require('./config/passport');
const connectDB = require('./config/db');

connectDB();

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: [
    "http://localhost:3000",
    "https://golf-project-gcyj.vercel.app"
  ],
  credentials: true
}));

// ── Stripe webhook needs raw body — must come BEFORE express.json() ──────────
app.use('/api/payment/webhook', express.raw({ type: 'application/json' }));

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json());

// ── Session (required by Passport for OAuth flow only) ───────────────────────
app.use(session({
  secret: process.env.JWT_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }, // set true in production with HTTPS
}));

// ── Passport ──────────────────────────────────────────────────────────────────
app.use(passport.initialize());
app.use(passport.session());

// ── Public routes (no auth required) ─────────────────────────────────────────
app.use('/api/charities', require('./routes/charity'));    // PRD §08 — public directory

// ── Authenticated routes ──────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/scores', require('./routes/score'));         // checkSubscription applied inside route
app.use('/api/draws', require('./routes/draw'));
app.use('/api/subscriptions', require('./routes/subscription'));
app.use('/api/donations', require('./routes/donation'));   // PRD §08 — independent donations
app.use('/api/admin', require('./routes/admin'));
app.use('/api/payment', require('./routes/payment'));

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));