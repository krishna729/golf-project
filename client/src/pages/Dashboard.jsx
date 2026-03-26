import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { useSearchParams } from 'react-router-dom';
import { getProfile, getMySubscription, getParticipation, createCheckoutSession, createDonationSession, cancelSubscription, updateProfile } from '../api/api';
import ScoreForm from '../components/ScoreForm';
import DrawResult from '../components/DrawResult';

const TABS = [
  { id: 'overview', label: 'Overview', icon: '◈' },
  { id: 'scores', label: 'My Scores', icon: '⛳' },
  { id: 'draws', label: 'Draw Results', icon: '🎰' },
  { id: 'charity', label: 'Charity', icon: '💚' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export default function Dashboard() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [profile, setProfile] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [participation, setParticipation] = useState(null);
  const [donating, setDonating] = useState(false);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState(null);
  const [settingsForm, setSettingsForm] = useState({ charityPercentage: user?.charityPercentage || 10 });

  useEffect(() => { loadData(); }, []);

  // Handle Stripe success/cancel redirect back to dashboard
  useEffect(() => {
    const payment = searchParams.get('payment');
    const plan = searchParams.get('plan');
    const donation = searchParams.get('donation');
    const charityName = searchParams.get('charity');

    if (payment === 'success') {
      const planLabel = plan ? plan.charAt(0).toUpperCase() + plan.slice(1) : '';
      showToast(`🎉 ${planLabel} subscription activated! Welcome aboard.`);
      setSearchParams({});
      // Brief delay — Stripe webhook may need a moment to activate the subscription
      setTimeout(() => loadData(), 2000);
    } else if (payment === 'cancelled') {
      showToast('Payment cancelled — no charge was made.', 'error');
      setSearchParams({});
    } else if (donation === 'success') {
      const charityId = searchParams.get('charityId');
      const msg = charityName
        ? `💚 Donation to ${charityName} successful! Thank you.`
        : '💚 Donation successful! Thank you.';
      showToast(msg);
      setSearchParams({});
      setActiveTab('charity'); // switch to charity tab
      // Auto-link charity to user profile if not already set
      if (charityId) {
        updateProfile({ charityId }).catch(() => {});
      }
      setTimeout(() => loadData(), 1500);
    }
  }, []); // eslint-disable-line

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, sRes, partRes] = await Promise.all([getProfile(), getMySubscription(), getParticipation().catch(() => ({ data: null }))]);
      setProfile(pRes.data);
      setSubscription(sRes.data);
      if (partRes.data) setParticipation(partRes.data);
      setSettingsForm({ charityPercentage: pRes.data.charityPercentage });
      updateUser(pRes.data);
    } catch {
      showToast('Failed to load profile', 'error');
    } finally { setLoading(false); }
  };

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Stripe Checkout — redirects to Stripe-hosted checkout page
  const handleSubscribe = async (plan) => {
    setSubscribing(true);
    try {
      const { url } = await createCheckoutSession(plan);
      window.location.href = url; // Full redirect to Stripe
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to start checkout. Please try again.', 'error');
      setSubscribing(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel your subscription? You will lose access at the end of the current period.')) return;
    setCancelling(true);
    try {
      await cancelSubscription();
      showToast('Subscription cancelled successfully.');
      loadData();
    } catch { showToast('Failed to cancel. Please try again.', 'error'); }
    finally { setCancelling(false); }
  };

  const handleDonate = async (charityId, amount) => {
    setDonating(true);
    try {
      const { data } = await createDonationSession(charityId, amount);
      window.location.href = data.url;
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to start donation', 'error');
      setDonating(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      const { data } = await updateProfile({ charityPercentage: settingsForm.charityPercentage });
      updateUser(data);
      showToast('Settings saved');
    } catch { showToast('Save failed', 'error'); }
  };

  const isActive = profile?.subscriptionStatus === 'active';
  const expiry = profile?.subscriptionExpiry
    ? new Date(profile.subscriptionExpiry).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : null;

  if (loading) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ width: 40, height: 40, margin: '0 auto 16px', borderWidth: 3 }} />
        <p style={{ color: 'var(--text-3)', fontSize: 14 }}>Loading your dashboard…</p>
      </div>
    </div>
  );

  return (
    <div className="page" style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      <div className="container" style={{ paddingTop: 32, paddingBottom: 60 }}>

        {/* Header */}
        <div style={{ marginBottom: 36, animation: 'fadeUp 0.5s both' }}>
          <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Dashboard</p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300 }}>
              Good to see you, <em style={{ color: 'var(--green)', fontStyle: 'italic' }}>{profile?.name?.split(' ')[0]}.</em>
            </h2>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span className={`badge ${isActive ? 'badge-active' : 'badge-inactive'}`}>
                {isActive ? '● Active Member' : '○ Inactive'}
              </span>
              {expiry && isActive && <span style={{ fontSize: 12, color: 'var(--text-3)' }}>Renews {expiry}</span>}
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 32, overflowX: 'auto', paddingBottom: 0, borderBottom: '1px solid var(--border)' }}>
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding: '10px 18px', borderRadius: '8px 8px 0 0', border: 'none', cursor: 'pointer',
              background: activeTab === tab.id ? 'var(--bg-2)' : 'transparent',
              color: activeTab === tab.id ? 'var(--text)' : 'var(--text-3)',
              fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 500,
              transition: 'all 0.2s', whiteSpace: 'nowrap',
              borderBottom: activeTab === tab.id ? '2px solid var(--green)' : '2px solid transparent',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <span style={{ fontSize: 14 }}>{tab.icon}</span>{tab.label}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW ── */}
        {activeTab === 'overview' && (
          <div style={{ animation: 'fadeIn 0.3s both' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
              {[
                { label: 'Subscription', value: isActive ? profile.subscriptionPlan : 'None', sub: isActive ? `Expires ${expiry}` : 'Subscribe to enter draws', accent: isActive ? 'green' : 'dim' },
                { label: 'Scores Logged', value: `${scores.length}/5`, sub: 'Stableford entries', accent: 'gold' },
                { label: 'Draws Entered', value: participation?.drawsEntered ?? '—', sub: participation?.nextDrawDate ? `Next: ${new Date(participation.nextDrawDate).toLocaleDateString('en-GB',{day:'2-digit',month:'short'})}` : 'Monthly cadence', accent: 'dim' },
                { label: 'Total Winnings', value: `£${((profile?.totalWon || 0) / 100).toFixed(2)}`, sub: 'All time', accent: 'gold' },
                { label: 'Charity Give', value: `${profile?.charityPercentage || 10}%`, sub: profile?.charity?.name || 'No charity selected', accent: 'green' },
              ].map((s, i) => (
                <div key={i} className="stat-card" style={{ animation: `fadeUp 0.4s ${i * 0.08}s both` }}>
                  <p className="stat-label">{s.label}</p>
                  <p className="stat-value" style={{ color: s.accent === 'gold' ? 'var(--gold)' : s.accent === 'green' ? 'var(--green)' : 'var(--text-2)', fontSize: '1.6rem' }}>{s.value}</p>
                  <p className="stat-sub">{s.sub}</p>
                </div>
              ))}
            </div>

            {/* Subscription CTA if inactive */}
            {!isActive && (
              <div style={{
                background: 'linear-gradient(135deg, var(--surface), rgba(61,220,132,0.05))',
                border: '1px solid rgba(61,220,132,0.2)',
                borderRadius: 16, padding: '28px', marginBottom: 32,
                animation: 'fadeUp 0.5s 0.3s both',
              }}>
                <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 8 }}>Start your membership</h3>
                <p style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 8 }}>Subscribe to log scores, enter monthly draws, and support your chosen charity.</p>
                <p style={{ color: 'var(--text-3)', fontSize: 12, marginBottom: 20 }}>
                  🔒 Secure payment via Stripe — cancel anytime.
                </p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" onClick={() => handleSubscribe('monthly')} disabled={subscribing}>
                    {subscribing ? <span className="spinner" style={{ width: 16, height: 16 }} /> : null}
                    Monthly — £19.99
                  </button>
                  <button className="btn btn-gold" onClick={() => handleSubscribe('yearly')} disabled={subscribing}>
                    {subscribing ? null : null}
                    Yearly — £199.99
                    <span style={{ fontSize: 11, marginLeft: 6, opacity: 0.8 }}>Save 17%</span>
                  </button>
                </div>
              </div>
            )}

            {/* Active sub details */}
            {isActive && subscription && (
              <div className="card" style={{ marginBottom: 32, animation: 'fadeUp 0.5s 0.2s both' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Active Subscription</p>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: 4, textTransform: 'capitalize' }}>{subscription.plan} Plan</p>
                    <p style={{ color: 'var(--text-2)', fontSize: 13 }}>Renews: {expiry}</p>
                    <div style={{ marginTop: 12, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                      <div>
                        <p style={{ fontSize: 11, color: 'var(--text-3)' }}>Charity Contribution</p>
                        <p style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                          £{(subscription.charityContribution / 100).toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p style={{ fontSize: 11, color: 'var(--text-3)' }}>Prize Pool</p>
                        <p style={{ color: 'var(--green)', fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                          £{(subscription.prizePoolContribution / 100).toFixed(2)}
                        </p>
                      </div>
                      {subscription.stripeSubscriptionId && (
                        <div>
                          <p style={{ fontSize: 11, color: 'var(--text-3)' }}>Stripe ID</p>
                          <p style={{ color: 'var(--text-3)', fontSize: 11, fontFamily: 'monospace' }}>
                            {subscription.stripeSubscriptionId.slice(0, 20)}…
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  <button className="btn btn-danger btn-sm" onClick={handleCancel} disabled={cancelling}>
                    {cancelling ? 'Cancelling…' : 'Cancel Plan'}
                  </button>
                </div>
              </div>
            )}

            {/* Quick actions */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              {[
                { label: 'Log a Score', desc: 'Add your latest Stableford round', action: () => setActiveTab('scores'), btn: 'Enter Score', btnClass: 'btn-primary' },
                { label: 'View Draw Results', desc: 'Check if your numbers matched', action: () => setActiveTab('draws'), btn: 'View Draws', btnClass: 'btn-outline' },
                { label: 'Your Charity', desc: profile?.charity?.name || 'No charity selected yet', action: () => setActiveTab('charity'), btn: 'Manage', btnClass: 'btn-outline' },
              ].map((q, i) => (
                <div key={i} style={{
                  background: 'var(--bg-2)', border: '1px solid var(--border)',
                  borderRadius: 14, padding: '20px', animation: `fadeUp 0.4s ${0.3 + i * 0.1}s both`,
                }}>
                  <p style={{ fontWeight: 500, marginBottom: 4, fontSize: 14 }}>{q.label}</p>
                  <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 16, lineHeight: 1.5 }}>{q.desc}</p>
                  <button className={`btn ${q.btnClass} btn-sm`} onClick={q.action}>{q.btn}</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── SCORES ── */}
        {activeTab === 'scores' && (
          <div style={{ animation: 'fadeIn 0.3s both', maxWidth: 640 }}>
            <div style={{ marginBottom: 28 }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 6 }}>Golf Score Entry</h3>
              <p style={{ color: 'var(--text-2)', fontSize: 14 }}>
                Log your Stableford scores (1–45). Your 5 most recent scores are used for monthly draws.
              </p>
            </div>
            {isActive ? (
              <div className="card"><ScoreForm onScoresChange={setScores} /></div>
            ) : (
              <div className="card" style={{ textAlign: 'center', padding: '48px 32px' }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>⛳</div>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 8 }}>Subscription required</p>
                <p style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 20 }}>Activate a plan to start logging scores and entering monthly draws.</p>
                <button className="btn btn-primary" onClick={() => setActiveTab('overview')}>View Plans →</button>
              </div>
            )}
          </div>
        )}

        {/* ── DRAWS ── */}
        {activeTab === 'draws' && (
          <div style={{ animation: 'fadeIn 0.3s both', maxWidth: 680 }}>
            <div style={{ marginBottom: 28 }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 6 }}>Draw Results</h3>
              <p style={{ color: 'var(--text-2)', fontSize: 14 }}>Monthly draws are run on the last day of each month.</p>
            </div>
            <div className="card"><DrawResult /></div>
          </div>
        )}

        {/* ── CHARITY ── */}
        {activeTab === 'charity' && (
          <div style={{ animation: 'fadeIn 0.3s both', maxWidth: 580 }}>
            <div style={{ marginBottom: 28 }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 6 }}>Your Charity</h3>
              <p style={{ color: 'var(--text-2)', fontSize: 14 }}>A portion of every subscription goes to the cause you believe in.</p>
            </div>
            {profile?.charity ? (
              <div className="card card-gold" style={{ marginBottom: 20 }}>
                <p style={{ fontSize: 11, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>Your Chosen Charity</p>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: 6 }}>{profile.charity.name}</p>
                <p style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 16 }}>{profile.charity.description}</p>
                <div style={{ display: 'flex', gap: 20 }}>
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-3)' }}>Your contribution</p>
                    <p style={{ fontFamily: 'var(--font-display)', color: 'var(--gold)', fontSize: '1.3rem' }}>{profile.charityPercentage}%</p>
                  </div>
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-3)' }}>Total raised</p>
                    <p style={{ fontFamily: 'var(--font-display)', color: 'var(--green)', fontSize: '1.3rem' }}>
                      £{((profile.charity.totalReceived || 0) / 100).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="card" style={{ textAlign: 'center', padding: '40px', marginBottom: 20 }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>💚</div>
                <p style={{ fontFamily: 'var(--font-display)', marginBottom: 8 }}>No charity selected</p>
                <p style={{ color: 'var(--text-3)', fontSize: 13 }}>Choose a charity from Settings to start contributing.</p>
              </div>
            )}
            {/* One-time donation shortcut */}
            {profile?.charity && (
              <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg, var(--bg-2), rgba(212,175,55,0.04))', border: '1px solid var(--border-gold)' }}>
                <p style={{ fontSize: 11, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>One-Time Donation</p>
                <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 16, lineHeight: 1.6 }}>
                  Make an independent donation to {profile.charity.name} — not tied to your subscription.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  {[500, 1000, 2500, 5000].map(amt => (
                    <button key={amt} className="btn btn-gold btn-sm" onClick={() => handleDonate(profile.charity._id, amt)} disabled={donating} style={{ fontSize: 12 }}>
                      £{(amt / 100).toFixed(2)}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-3)' }}>🔒 Secure via Stripe · Receipt emailed automatically</p>
              </div>
            )}

            <div className="card">
              <p style={{ fontSize: 13, fontWeight: 500, marginBottom: 16 }}>Your contribution rate</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: 13, color: 'var(--text-2)' }}>10% (minimum)</span>
                <span style={{ fontFamily: 'var(--font-display)', color: 'var(--gold)', fontSize: '1.2rem' }}>{settingsForm.charityPercentage}%</span>
                <span style={{ fontSize: 13, color: 'var(--text-2)' }}>50%</span>
              </div>
              <input type="range" min="10" max="50" value={settingsForm.charityPercentage}
                onChange={e => setSettingsForm({ ...settingsForm, charityPercentage: parseInt(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--gold)', marginBottom: 16 }} />
              <button className="btn btn-gold btn-sm" onClick={handleSaveSettings}>Save</button>
            </div>
          </div>
        )}

        {/* ── SETTINGS ── */}
        {activeTab === 'settings' && (
          <div style={{ animation: 'fadeIn 0.3s both', maxWidth: 500 }}>
            <div style={{ marginBottom: 28 }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 6 }}>Account Settings</h3>
              <p style={{ color: 'var(--text-2)', fontSize: 14 }}>Manage your profile and preferences.</p>
            </div>
            <div className="card" style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>Account Info</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { label: 'Name', value: profile?.name },
                  { label: 'Email', value: profile?.email },
                  { label: 'Login Method', value: profile?.googleId ? 'Google OAuth' : 'Email & Password' },
                  { label: 'Role', value: profile?.role },
                  { label: 'Member Since', value: profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—' },
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-3)' }}>{row.label}</span>
                    <span style={{ fontSize: 13, color: 'var(--text)' }}>{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>Charity Contribution</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: 13, color: 'var(--text-2)' }}>Rate</span>
                <span style={{ fontFamily: 'var(--font-display)', color: 'var(--gold)', fontSize: '1.2rem' }}>{settingsForm.charityPercentage}%</span>
              </div>
              <input type="range" min="10" max="50" value={settingsForm.charityPercentage}
                onChange={e => setSettingsForm({ ...settingsForm, charityPercentage: parseInt(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--gold)', marginBottom: 16 }} />
              <button className="btn btn-gold btn-sm" onClick={handleSaveSettings}>Save Changes</button>
            </div>
          </div>
        )}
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