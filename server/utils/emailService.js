const nodemailer = require('nodemailer');

// ── Transport ──────────────────────────────────────────────────────────────────
// Uses Gmail by default. For production swap to SendGrid/Mailgun by changing
// the transport config and keeping the send* functions identical.
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // use a Gmail App Password, not your account password
  },
});

const FROM = process.env.EMAIL_FROM || `GolfGives <${process.env.EMAIL_USER}>`;

// ── Shared layout wrapper ──────────────────────────────────────────────────────
const layout = (body) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <style>
    body { margin:0; padding:0; background:#080e0a; font-family: 'Helvetica Neue', Arial, sans-serif; }
    .wrap { max-width:560px; margin:0 auto; padding:40px 24px; }
    .logo { font-size:22px; font-weight:300; color:#e8f0ea; letter-spacing:0.02em; margin-bottom:32px; }
    .logo span { color:#3ddc84; }
    .card { background:#0f1a12; border:1px solid rgba(255,255,255,0.07); border-radius:16px; padding:32px; }
    h1 { color:#e8f0ea; font-size:22px; font-weight:300; margin:0 0 12px; }
    p  { color:#8fa895; font-size:15px; line-height:1.7; margin:0 0 16px; }
    .num { display:inline-block; background:rgba(212,175,55,0.15); color:#d4af37; border:1px solid rgba(212,175,55,0.3);
           border-radius:50%; width:36px; height:36px; line-height:36px; text-align:center;
           font-size:15px; font-weight:600; margin:0 4px; }
    .btn { display:inline-block; background:linear-gradient(135deg,#2a9e5e,#3ddc84); color:#080e0a;
           padding:13px 28px; border-radius:10px; text-decoration:none; font-size:14px; font-weight:600;
           letter-spacing:0.04em; text-transform:uppercase; margin-top:8px; }
    .prize { font-size:28px; color:#d4af37; font-weight:300; margin:8px 0; }
    .divider { border:none; border-top:1px solid rgba(255,255,255,0.07); margin:24px 0; }
    .footer { color:#5a7060; font-size:12px; text-align:center; margin-top:32px; }
    .green { color:#3ddc84; }
    .gold  { color:#d4af37; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="logo">⛳ Golf<span>Gives</span></div>
    <div class="card">${body}</div>
    <div class="footer">© ${new Date().getFullYear()} GolfGives · You're receiving this because you have an account with us.</div>
  </div>
</body>
</html>`;

// ── Safe send helper ───────────────────────────────────────────────────────────
const send = async (to, subject, html) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('[emailService] EMAIL_USER / EMAIL_PASS not set — skipping email:', subject);
    return;
  }
  try {
    await transporter.sendMail({ from: FROM, to, subject, html });
    console.log(`[emailService] Sent "${subject}" → ${to}`);
  } catch (err) {
    console.error(`[emailService] Failed to send "${subject}" → ${to}:`, err.message);
    // Never throw — email failure should never crash the main request
  }
};

// ── 1. Welcome email ───────────────────────────────────────────────────────────
const sendWelcomeEmail = (user) =>
  send(
    user.email,
    '🏌️ Welcome to GolfGives!',
    layout(`
      <h1>Welcome, ${user.name.split(' ')[0]}!</h1>
      <p>You've joined a community of golfers who play with purpose. Every round you log enters you into our monthly draw — and a portion of your subscription goes straight to the charity you believe in.</p>
      <hr class="divider"/>
      <p><strong class="green">Your next steps:</strong></p>
      <p>1 · Log your first 5 Stableford scores (1–45 range)<br/>
         2 · Choose or confirm your charity<br/>
         3 · Wait for the monthly draw results</p>
      <a href="${process.env.CLIENT_URL}/dashboard" class="btn">Go to Dashboard →</a>
    `)
  );

// ── 2. Subscription confirmed ──────────────────────────────────────────────────
const sendSubscriptionConfirmed = (user, plan, expiry) =>
  send(
    user.email,
    '✅ Subscription Activated — GolfGives',
    layout(`
      <h1>Subscription confirmed!</h1>
      <p>Your <strong class="green">${plan}</strong> subscription is now active. You're in the draw and your charity contributions have started.</p>
      <hr class="divider"/>
      <p style="margin:0">Plan: <span class="green">${plan.charAt(0).toUpperCase() + plan.slice(1)}</span></p>
      <p style="margin:4px 0">Renews: <span class="gold">${new Date(expiry).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })}</span></p>
      <hr class="divider"/>
      <a href="${process.env.CLIENT_URL}/dashboard" class="btn">View Dashboard →</a>
    `)
  );

// ── 3. Draw results notification ───────────────────────────────────────────────
const sendDrawResults = (user, draw) =>
  send(
    user.email,
    `🎰 ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][draw.month - 1]} ${draw.year} Draw Results are Live!`,
    layout(`
      <h1>Draw results are in!</h1>
      <p>The ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][draw.month - 1]} ${draw.year} monthly draw has been published. The winning numbers were:</p>
      <div style="margin:20px 0">
        ${draw.drawnNumbers.map(n => `<span class="num">${n}</span>`).join('')}
      </div>
      <p>Log in to see if your scores matched and check your results.</p>
      <a href="${process.env.CLIENT_URL}/dashboard" class="btn">Check My Results →</a>
    `)
  );

// ── 4. Winner alert ────────────────────────────────────────────────────────────
const sendWinnerAlert = (user, winnerData, draw) =>
  send(
    user.email,
    '🏆 Congratulations — You Won!',
    layout(`
      <h1>You're a winner! 🎉</h1>
      <p>Your scores matched the ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][draw.month - 1]} ${draw.year} draw!</p>
      <p class="prize">£${(winnerData.prizeAmount / 100).toFixed(2)}</p>
      <p><strong class="gold">${winnerData.matchType}</strong> — your matched numbers:</p>
      <div style="margin:12px 0">
        ${winnerData.matchedNumbers.map(n => `<span class="num">${n}</span>`).join('')}
      </div>
      <hr class="divider"/>
      <p>To claim your prize, please upload a screenshot of your scores from the golf platform as verification.</p>
      <a href="${process.env.CLIENT_URL}/dashboard" class="btn">Upload Proof & Claim →</a>
    `)
  );

// ── 5. Payout confirmed ────────────────────────────────────────────────────────
const sendPayoutConfirmed = (user, amount) =>
  send(
    user.email,
    '💸 Your Prize Payout Has Been Processed — GolfGives',
    layout(`
      <h1>Payout confirmed!</h1>
      <p>Your prize of <strong class="gold">£${(amount / 100).toFixed(2)}</strong> has been marked as paid by the admin team. The funds are on their way.</p>
      <p>Thanks for being part of GolfGives — and for giving back through every round you play.</p>
      <a href="${process.env.CLIENT_URL}/dashboard" class="btn">View My Winnings →</a>
    `)
  );

// ── 6. Donation receipt ────────────────────────────────────────────────────────
const sendDonationReceipt = (user, amount, charityName) =>
  send(
    user.email,
    '💚 Donation Received — GolfGives',
    layout(`
      <h1>Thank you for donating!</h1>
      <p>Your one-time donation of <strong class="gold">£${(amount / 100).toFixed(2)}</strong> to <strong class="green">${charityName}</strong> has been received.</p>
      <p>Your generosity makes a real difference. Every contribution goes directly to the cause.</p>
      <a href="${process.env.CLIENT_URL}/charities" class="btn">Explore Charities →</a>
    `)
  );

module.exports = {
  sendWelcomeEmail,
  sendSubscriptionConfirmed,
  sendDrawResults,
  sendWinnerAlert,
  sendPayoutConfirmed,
  sendDonationReceipt,
};