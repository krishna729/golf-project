import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../App';
import { loginUser, registerUser, getGoogleAuthURL } from '../api/api';
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL;

export default function Login({ mode = 'login' }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isRegister = mode === 'register';

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name: '', email: '', password: '', plan: 'monthly', charityId: '', charityPercentage: 10 });
  const [charities, setCharities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Show error from Google OAuth failure redirect
  useEffect(() => {
    const oauthError = searchParams.get('error');
    if (oauthError === 'google_failed') setError('Google sign-in failed. Please try again.');
    if (oauthError === 'token_failed') setError('Authentication error. Please try again.');
  }, [searchParams]);

  useEffect(() => {
    if (isRegister) {
      axios.get(`${API_BASE}/admin/charities`).then(r => setCharities(r.data)).catch(() => {});
    }
  }, [isRegister]);

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleLogin = async () => {
    setError(''); setLoading(true);
    try {
      const { data } = await loginUser({ email: form.email, password: form.password });
      login(data);
      navigate(data.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally { setLoading(false); }
  };

  const handleGoogleLogin = () => {
    // Full page redirect to backend Google OAuth endpoint
    window.location.href = getGoogleAuthURL();
  };

  const handleRegisterStep1 = () => {
    setError('');
    if (!form.name.trim()) return setError('Name is required');
    if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) return setError('Enter a valid email');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    setStep(2);
  };

  const handleRegisterComplete = async () => {
    setError(''); setLoading(true);
    try {
      const { data } = await registerUser(form);
      login(data);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally { setLoading(false); }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') {
      if (!isRegister) handleLogin();
      else if (step === 1) handleRegisterStep1();
      else handleRegisterComplete();
    }
  };

  return (
    <div className="page" style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: '100vh', padding: '24px',
      background: 'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(61,220,132,0.05) 0%, transparent 70%)',
    }}>
      <div style={{ width: '100%', maxWidth: 480, animation: 'fadeUp 0.5s both' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none', marginBottom: 32 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'linear-gradient(135deg, #2a9e5e, #3ddc84)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
            }}>⛳</div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: 'var(--text)' }}>GolfGives</span>
          </Link>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, marginBottom: 8 }}>
            {isRegister ? (step === 1 ? 'Create your account' : 'Choose your plan') : 'Welcome back'}
          </h2>
          <p style={{ color: 'var(--text-3)', fontSize: 14 }}>
            {isRegister
              ? (step === 1 ? 'Join thousands of golfers making a difference' : 'Select your subscription and charity')
              : 'Sign in to access your dashboard'}
          </p>
        </div>

        {/* Step indicator (register only) */}
        {isRegister && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 32 }}>
            {[1, 2].map(s => (
              <div key={s} style={{
                flex: 1, height: 3, borderRadius: 2,
                background: step >= s ? 'var(--green)' : 'var(--border)',
                transition: 'background 0.3s',
              }} />
            ))}
          </div>
        )}

        {/* Card */}
        <div style={{
          background: 'var(--bg-2)', border: '1px solid var(--border)',
          borderRadius: 20, padding: '36px',
        }}>

          {/* ── STEP 1 or Login form ── */}
          {(!isRegister || step === 1) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

              {/* Google OAuth Button */}
              <button
                onClick={handleGoogleLogin}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
                  padding: '13px 20px', borderRadius: 10, cursor: 'pointer',
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  color: 'var(--text)', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 500,
                  transition: 'all 0.2s', width: '100%',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                {/* Google SVG icon */}
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </button>

              {/* Divider */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                <span style={{ fontSize: 12, color: 'var(--text-3)', letterSpacing: '0.05em' }}>or</span>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              </div>

              {isRegister && (
                <div className="input-group">
                  <label>Full Name</label>
                  <input type="text" placeholder="Your full name" value={form.name}
                    onChange={e => update('name', e.target.value)} onKeyDown={handleKey} autoFocus />
                </div>
              )}
              <div className="input-group">
                <label>Email Address</label>
                <input type="email" placeholder="you@example.com" value={form.email}
                  onChange={e => update('email', e.target.value)} onKeyDown={handleKey} autoFocus={!isRegister} />
              </div>
              <div className="input-group">
                <label>Password</label>
                <div style={{ position: 'relative' }}>
                  <input type={showPass ? 'text' : 'password'} placeholder="••••••••" value={form.password}
                    onChange={e => update('password', e.target.value)} onKeyDown={handleKey}
                    style={{ paddingRight: 44 }} />
                  <button onClick={() => setShowPass(!showPass)} style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 16,
                  }}>{showPass ? '🙈' : '👁'}</button>
                </div>
              </div>

              {error && (
                <p style={{ color: 'var(--red)', fontSize: 13, padding: '10px 14px', background: 'rgba(224,85,85,0.08)', borderRadius: 8, border: '1px solid rgba(224,85,85,0.2)' }}>
                  ⚠ {error}
                </p>
              )}

              <button
                className="btn btn-primary"
                onClick={isRegister ? handleRegisterStep1 : handleLogin}
                disabled={loading}
                style={{ width: '100%', justifyContent: 'center', padding: '14px' }}
              >
                {loading ? <span className="spinner" style={{ width: 18, height: 18 }} /> : (isRegister ? 'Continue →' : 'Sign In')}
              </button>
            </div>
          )}

          {/* ── STEP 2: Plan + Charity (register only) ── */}
          {isRegister && step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 12 }}>
                  Subscription Plan
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {[
                    { id: 'monthly', label: 'Monthly', price: '£19.99/mo' },
                    { id: 'yearly', label: 'Yearly', price: '£199.99/yr', badge: 'Save 17%' },
                  ].map(p => (
                    <button key={p.id} onClick={() => update('plan', p.id)} style={{
                      padding: '16px', borderRadius: 12, cursor: 'pointer', textAlign: 'left',
                      background: form.plan === p.id ? 'rgba(61,220,132,0.1)' : 'var(--surface)',
                      border: `1px solid ${form.plan === p.id ? 'rgba(61,220,132,0.4)' : 'var(--border)'}`,
                      transition: 'all 0.2s', position: 'relative',
                    }}>
                      {p.badge && (
                        <span style={{
                          position: 'absolute', top: -8, right: 10,
                          background: 'var(--gold)', color: 'var(--bg)',
                          fontSize: 10, padding: '2px 8px', borderRadius: 100, fontWeight: 600,
                        }}>{p.badge}</span>
                      )}
                      <p style={{ fontWeight: 500, marginBottom: 4, fontSize: 14, color: form.plan === p.id ? 'var(--green)' : 'var(--text)' }}>{p.label}</p>
                      <p style={{ fontSize: 13, color: 'var(--text-3)' }}>{p.price}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="input-group">
                <label>Choose Your Charity</label>
                <select value={form.charityId} onChange={e => update('charityId', e.target.value)}>
                  <option value="">-- Select a charity (optional) --</option>
                  {charities.map(c => (
                    <option key={c._id} value={c._id}>{c.name} — {c.category}</option>
                  ))}
                </select>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <label style={{ fontSize: 12, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Charity Contribution
                  </label>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: 'var(--gold)' }}>
                    {form.charityPercentage}%
                  </span>
                </div>
                <input type="range" min="10" max="50" value={form.charityPercentage}
                  onChange={e => update('charityPercentage', parseInt(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--gold)' }} />
                <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 6 }}>
                  Minimum 10% · Increase anytime from your dashboard
                </p>
              </div>

              {error && (
                <p style={{ color: 'var(--red)', fontSize: 13, padding: '10px 14px', background: 'rgba(224,85,85,0.08)', borderRadius: 8, border: '1px solid rgba(224,85,85,0.2)' }}>
                  ⚠ {error}
                </p>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-outline" onClick={() => { setStep(1); setError(''); }} style={{ flex: '0 0 auto' }}>
                  ← Back
                </button>
                <button className="btn btn-primary" onClick={handleRegisterComplete} disabled={loading} style={{ flex: 1, justifyContent: 'center' }}>
                  {loading ? <span className="spinner" style={{ width: 18, height: 18 }} /> : 'Complete Registration'}
                </button>
              </div>
            </div>
          )}
        </div>

        <p style={{ textAlign: 'center', marginTop: 24, fontSize: 14, color: 'var(--text-3)' }}>
          {isRegister
            ? <>Already a member? <Link to="/login" style={{ color: 'var(--green)' }}>Sign in</Link></>
            : <>Don't have an account? <Link to="/register" style={{ color: 'var(--green)' }}>Subscribe now</Link></>}
        </p>
      </div>
    </div>
  );
}