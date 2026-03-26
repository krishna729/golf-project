# ⛳ GolfGives – Charity Subscription Platform

A full-stack web application where users can subscribe monthly/yearly, contribute to charity, and participate in prize draws based on their golf activity.

---

## 🚀 Features

* 🔐 User Authentication (JWT + Google OAuth)
* 💳 Subscription System (Stripe Integration)
* 🎯 Monthly & Yearly Plans
* ❤️ Charity Contribution Tracking
* 🏆 Prize Pool System
* 📊 User Dashboard (scores, draws, subscription status)
* 📧 Email Notifications (subscription confirmation)
* 🌐 Fully Deployed (Frontend + Backend)

---

## 🛠️ Tech Stack

### Frontend

* React.js
* React Router
* Axios

### Backend

* Node.js
* Express.js
* MongoDB + Mongoose

### Integrations

* Stripe (Payments & Webhooks)
* Google OAuth (Login)
* Render (Backend Deployment)
* Vercel (Frontend Deployment)

---

## 📁 Project Structure

```
golf-project/
│
├── client/        # React frontend
├── server/        # Node.js backend
│   ├── routes/
│   ├── controllers/
│   ├── models/
│   └── utils/
│
└── README.md
```

---

## ⚙️ Environment Variables

### Backend (.env)

```
PORT=5000
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_secret_key

STRIPE_SECRET_KEY=your_stripe_secret
STRIPE_WEBHOOK_SECRET=your_webhook_secret

CLIENT_URL=https://your-frontend-url

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_secret
```

---

### Frontend (.env)

```
REACT_APP_API_URL=https://your-backend-url
```

---

## 💳 Stripe Setup

1. Create products & pricing (monthly/yearly)
2. Add webhook endpoint:

```
https://your-backend-url/api/payment/webhook
```

3. Listen to event:

```
checkout.session.completed
```

4. Add webhook secret in backend `.env`

---

## 🔐 Google OAuth Setup

1. Go to Google Cloud Console
2. Create OAuth Client ID
3. Add Authorized Redirect URI:

```
https://your-backend-url/api/auth/google/callback
```

---

## ▶️ Run Locally

### Backend

```
cd server
npm install
npm run dev
```

### Frontend

```
cd client
npm install
npm start
```

---

## 🌍 Deployment

* Frontend: Vercel
* Backend: Render
* Database: MongoDB Atlas

---

## 🧪 Test Payments (Stripe)

Use test card:

```
4242 4242 4242 4242
Any future date | Any CVC
```

---

## 📌 Key Functional Flow

1. User logs in / signs up
2. Chooses subscription plan
3. Stripe Checkout opens
4. Payment success → webhook triggered
5. Backend activates subscription
6. Dashboard shows ACTIVE status

---

## 🐞 Known Issues (Handled)

* CORS issues fixed for production
* Google OAuth redirect mismatch resolved
* Stripe webhook integration configured for live backend

---

## 👨‍💻 Author

**Krishna Bera**

---

## ⭐ Future Improvements

* Admin panel for managing charities
* Leaderboard system
* Real-time draw results
* Mobile responsiveness improvements

---
