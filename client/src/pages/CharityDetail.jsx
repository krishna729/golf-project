import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getCharityById, createDonationSession } from '../api/api';
import { useAuth } from '../App';

export default function CharityDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [charity, setCharity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [donating, setDonating] = useState(false);
  const [donationAmount, setDonationAmount] = useState(500); // pence — £5.00
  const [customAmount, setCustomAmount] = useState('');
  const [toast, setToast] = useState(null);

  const PRESET_AMOUNTS = [500, 1000, 2500, 5000]; // pence

  useEffect(() => {
    getCharityById(id)
      .then(r => setCharity(r.data))
      .catch(() => navigate('/charities'))
      .finally(() => setLoading(false));
  }, [id]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleDonate = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const amount = customAmount ? Math.round(parseFloat(customAmount) * 100) : donationAmount;
    if (!amount || amount < 100) return showToast('Minimum donation is £1.00', 'error');
    setDonating(true);
    try {
      const { data } = await createDonationSession(id, amount);
      window.location.href = data.url;
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to start donation', 'error');
      setDonating(false);
    }
  };

  const CATEGORY_ICONS = {
    Youth: '👶', Environment: '🌿', 'Mental Health': '🧠', Healthcare: '❤️',
    Education: '📚', Animals: '🐾', Poverty: '🏡', General: '💚',
  };

  if (loading) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
    </div>
  );

  if (!charity) return null;

  return (
    <div className="page" style={{ background: 'var(--bg)' }}>
      {/* Back nav */}
      <div style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-2)' }}>
        <div className="container" style={{ padding: '16px 24px' }}>
          <Link to="/charities" style={{ fontSize: 13, color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 6 }}>
            ← Back to charities
          </Link>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 32, alignItems: 'start' }}>

          {/* ── LEFT: Charity info ── */}
          <div style={{ animation: 'fadeUp 0.5s both' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20, marginBottom: 28 }}>
              <div style={{
                width: 72, height: 72, borderRadius: 18, background: 'var(--surface-2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, flexShrink: 0,
              }}>
                {CATEGORY_ICONS[charity.category] || '💚'}
              </div>
              <div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
                  <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: 'clamp(1.6rem,4vw,2.2rem)', margin: 0 }}>
                    {charity.name}
                  </h1>
                  {charity.featured && <span className="badge badge-gold">⭐ Featured</span>}
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 10 }}>{charity.category}</p>
                <div style={{ display: 'flex', gap: 24 }}>
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Raised</p>
                    <p style={{ fontFamily: 'var(--font-display)', color: 'var(--green)', fontSize: '1.3rem' }}>
                      £{((charity.totalReceived || 0) / 100).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="card" style={{ marginBottom: 24 }}>
              <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>About</p>
              <p style={{ color: 'var(--text-2)', lineHeight: 1.8, fontSize: 15 }}>{charity.description}</p>
            </div>

            {/* Upcoming Events */}
            {charity.events && charity.events.length > 0 && (
              <div className="card" style={{ marginBottom: 24 }}>
                <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>
                  Upcoming Events
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {charity.events.map((ev, i) => (
                    <div key={i} style={{
                      padding: '16px', background: 'var(--surface)', borderRadius: 12,
                      border: '1px solid var(--border)',
                      animation: `fadeUp 0.4s ${i * 0.08}s both`,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                        <p style={{ fontWeight: 500, fontSize: 14, marginBottom: 4 }}>{ev.title}</p>
                        {ev.date && (
                          <span className="badge badge-gold" style={{ fontSize: 10 }}>
                            {new Date(ev.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        )}
                      </div>
                      {ev.location && <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 4 }}>📍 {ev.location}</p>}
                      {ev.description && <p style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6 }}>{ev.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* How GolfGives supports this charity */}
            <div style={{
              background: 'rgba(61,220,132,0.04)', border: '1px solid rgba(61,220,132,0.15)',
              borderRadius: 14, padding: '20px 24px',
            }}>
              <p style={{ fontSize: 13, color: 'var(--green)', fontWeight: 500, marginBottom: 8 }}>💚 How GolfGives supports this charity</p>
              <p style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.7 }}>
                A minimum of 10% of every active subscriber's monthly/yearly plan goes directly to their chosen charity.
                Subscribers can increase this percentage at any time from their dashboard.
                You can also make a one-time donation below — no subscription required.
              </p>
            </div>
          </div>

          {/* ── RIGHT: Donation card (sticky) ── */}
          <div style={{ position: 'sticky', top: 90, animation: 'fadeUp 0.5s 0.15s both' }}>
            <div style={{
              background: 'var(--bg-2)', border: '1px solid var(--border-gold)',
              borderRadius: 20, padding: '28px',
              background: 'linear-gradient(135deg, var(--bg-2), rgba(212,175,55,0.04))',
            }}>
              <p style={{ fontSize: 11, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 16 }}>
                Make a Donation
              </p>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 6 }}>
                {charity.name}
              </p>
              <p style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 24, lineHeight: 1.5 }}>
                One-time donation — secure via Stripe. No subscription needed.
              </p>

              {/* Preset amounts */}
              <p style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 10 }}>Select amount</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
                {PRESET_AMOUNTS.map(amt => (
                  <button key={amt} onClick={() => { setDonationAmount(amt); setCustomAmount(''); }} style={{
                    padding: '12px', borderRadius: 10, cursor: 'pointer',
                    background: donationAmount === amt && !customAmount ? 'rgba(212,175,55,0.15)' : 'var(--surface)',
                    border: `1px solid ${donationAmount === amt && !customAmount ? 'rgba(212,175,55,0.4)' : 'var(--border)'}`,
                    color: donationAmount === amt && !customAmount ? 'var(--gold)' : 'var(--text-2)',
                    fontFamily: 'var(--font-display)', fontSize: '1.1rem',
                    transition: 'all 0.2s',
                  }}>
                    £{(amt / 100).toFixed(2)}
                  </button>
                ))}
              </div>

              {/* Custom amount */}
              <div className="input-group" style={{ marginBottom: 20 }}>
                <label>Custom amount (£)</label>
                <input
                  type="number"
                  placeholder="e.g. 20.00"
                  min="1"
                  step="0.01"
                  value={customAmount}
                  onChange={e => { setCustomAmount(e.target.value); setDonationAmount(0); }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <p style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 6 }}>Donating</p>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', color: 'var(--gold)' }}>
                  £{customAmount ? parseFloat(customAmount || 0).toFixed(2) : (donationAmount / 100).toFixed(2)}
                </p>
              </div>

              <button
                className="btn btn-gold"
                onClick={handleDonate}
                disabled={donating}
                style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: 14 }}
              >
                {donating
                  ? <span className="spinner" style={{ width: 18, height: 18 }} />
                  : (user ? 'Donate Now →' : 'Login to Donate →')}
              </button>

              <p style={{ fontSize: 11, color: 'var(--text-3)', textAlign: 'center', marginTop: 12 }}>
                🔒 Secure payment via Stripe
              </p>

              <div className="divider" style={{ margin: '20px 0' }} />

              {/* Subscribe CTA */}
              <p style={{ fontSize: 13, color: 'var(--text-2)', textAlign: 'center', lineHeight: 1.6, marginBottom: 14 }}>
                Want to support this charity every month? Subscribe to GolfGives and choose {charity.name} as your cause.
              </p>
              <Link to="/register" className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', fontSize: 13 }}>
                Subscribe & Give Monthly
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.msg}
        </div>
      )}
    </div>
  );
}