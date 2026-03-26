import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
});

// Attach JWT to every request
API.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem('golfUser') || 'null');
  if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
  return config;
});

// Auto-logout on 401
API.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('golfUser');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const registerUser = (data) => API.post('/auth/register', data);
export const loginUser = (data) => API.post('/auth/login', data);
export const getProfile = () => API.get('/auth/profile');
export const updateProfile = (data) => API.put('/auth/profile', data);
export const getGoogleAuthURL = () =>
  `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/auth/google`;

// ── Scores ────────────────────────────────────────────────────────────────────
export const getScores = () => API.get('/scores');
export const addScore = (data) => API.post('/scores', data);
export const editScore = (id, data) => API.put(`/scores/${id}`, data);
export const deleteScore = (id) => API.delete(`/scores/${id}`);

// ── Draws ─────────────────────────────────────────────────────────────────────
export const getLatestDraw = () => API.get('/draws/latest');
export const getMyResults = () => API.get('/draws/my-results');
export const getParticipation = () => API.get('/draws/participation');
export const uploadProof = (drawId, proofUrl) => API.post(`/draws/upload-proof/${drawId}`, { proofUrl });

// ── Subscriptions ─────────────────────────────────────────────────────────────
export const getMySubscription = () => API.get('/subscriptions/my');
export const createSubscription = (plan) => API.post('/subscriptions/create', { plan });
export const cancelSubscription = () => API.post('/subscriptions/cancel');

// ── Stripe Payment (Checkout redirect) ───────────────────────────────────────
export const createCheckoutSession = async (plan) => {
  const { data } = await API.post('/payment/create-checkout-session', { plan });
  return data; // { url, sessionId }
};

// ── Charities (public — no auth needed) ──────────────────────────────────────
export const getCharities = (params) => API.get('/charities', { params });
export const getCharityCategories = () => API.get('/charities/categories');
export const getFeaturedCharities = () => API.get('/charities/featured');
export const getCharityById = (id) => API.get(`/charities/${id}`);

// ── Donations ─────────────────────────────────────────────────────────────────
export const createDonationSession = (charityId, amount, charityName) =>
  API.post('/donations/create-session', { charityId, amount, charityName });

// ── Admin ─────────────────────────────────────────────────────────────────────
export const getAdminStats = () => API.get('/admin/stats');
export const getAdminUsers = () => API.get('/admin/users');
export const updateAdminUser = (id, data) => API.put(`/admin/users/${id}`, data);
export const deleteAdminUser = (id) => API.delete(`/admin/users/${id}`);
export const getUserScores = (id) => API.get(`/admin/users/${id}/scores`);
export const updateScore = (id, data) => API.put(`/admin/scores/${id}`, data);
export const getAdminCharities = () => API.get('/admin/charities');
export const createCharity = (data) => API.post('/admin/charities', data);
export const updateCharity = (id, data) => API.put(`/admin/charities/${id}`, data);
export const deleteCharity = (id) => API.delete(`/admin/charities/${id}`);
export const simulateDraw = (data) => API.post('/admin/draws/simulate', data);
export const runDraw = (data) => API.post('/admin/draws/run', data);
export const publishDraw = (id) => API.post(`/admin/draws/${id}/publish`);
export const getAdminDraws = () => API.get('/admin/draws');
export const verifyWinner = (drawId, userId, data) =>
  API.put(`/admin/draws/${drawId}/winners/${userId}/verify`, data);

export default API;