import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// Simple animated counter
function Counter({ target, prefix = '', suffix = '', duration = 2000 }) {
  const [val, setVal] = useState(0);
  const ref = useRef(null);
  const started = useRef(false);

  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true;
        const start = Date.now();
        const tick = () => {
          const elapsed = Date.now() - start;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setVal(Math.floor(eased * target));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.5 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [target, duration]);

  return <span ref={ref}>{prefix}{val.toLocaleString()}{suffix}</span>;
}

const CHARITIES = [
  { name: 'Children First', category: 'Youth', icon: '🌱', raised: '£12,400' },
  { name: 'Ocean Care', category: 'Environment', icon: '🌊', raised: '£8,900' },
  { name: 'Minds United', category: 'Mental Health', icon: '💚', raised: '£15,200' },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Subscribe', desc: 'Choose a monthly or yearly plan. A portion of every payment goes directly to your chosen charity.' },
  { step: '02', title: 'Enter Scores', desc: 'Log your last 5 Stableford scores. Each score becomes your draw number — golf and giving combined.' },
  { step: '03', title: 'Win & Give', desc: 'Every month a draw selects winning numbers. Match 3, 4 or 5 to claim your share of the prize pool.' },
];

export default function Home() {
  const [visible, setVisible] = useState({});
  const sectionRefs = useRef({});

  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) setVisible(v => ({ ...v, [e.target.id]: true }));
      });
    }, { threshold: 0.1 });
    Object.values(sectionRefs.current).forEach(el => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const sectionRef = (id) => (el) => { sectionRefs.current[id] = el; if (el) el.id = id; };

  return (
    <div className="page" style={{ overflowX: 'hidden' }}>

      {/* ─── HERO ─────────────────────────────────────────────────────────── */}
      <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Background */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 0,
          background: 'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(61,220,132,0.07) 0%, transparent 70%)',
        }} />
        <div style={{
          position: 'absolute', top: '20%', right: '-10%', width: 600, height: 600,
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(212,175,55,0.04) 0%, transparent 70%)',
          zIndex: 0,
        }} />
        {/* Grid pattern */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 0,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }} />

        <div className="container" style={{ position: 'relative', zIndex: 1, paddingTop: 80, paddingBottom: 80 }}>
          <div style={{ maxWidth: 760 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 24, animation: 'fadeUp 0.6s both' }}>
              <span className="dot-gold" />
              <span style={{ fontSize: 12, color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 500 }}>
                Golf · Give · Win
              </span>
            </div>

            <h1 style={{
              fontFamily: 'var(--font-display)', fontWeight: 300, marginBottom: 24,
              animation: 'fadeUp 0.7s 0.1s both', letterSpacing: '-0.01em',
              lineHeight: 1.1,
            }}>
              Play with purpose.<br />
              <em style={{ color: 'var(--green)', fontStyle: 'italic' }}>Win for charity.</em>
            </h1>

            <p style={{
              fontSize: 18, color: 'var(--text-2)', lineHeight: 1.7,
              maxWidth: 540, marginBottom: 40, fontWeight: 300,
              animation: 'fadeUp 0.7s 0.2s both',
            }}>
              GolfGives turns your Stableford score into a lottery number. Subscribe, log your rounds, and win monthly prizes — while every subscription funds the charity you believe in.
            </p>

            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', animation: 'fadeUp 0.7s 0.3s both' }}>
              <Link to="/register" className="btn btn-primary" style={{ fontSize: 15, padding: '14px 32px' }}>
                Start Giving Today ↗
              </Link>
              <a href="#how-it-works" className="btn btn-outline" style={{ fontSize: 15, padding: '14px 32px' }}>
                How It Works
              </a>
            </div>

            {/* Trust bar */}
            <div style={{
              display: 'flex', gap: 32, marginTop: 60, flexWrap: 'wrap',
              animation: 'fadeUp 0.7s 0.4s both',
            }}>
              {[
                { label: 'Active Members', val: 1240 },
                { label: 'Raised for Charity', val: 48600, prefix: '£' },
                { label: 'Monthly Draws', val: 18 },
              ].map((item, i) => (
                <div key={i}>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', color: 'var(--text)', lineHeight: 1 }}>
                    <Counter target={item.val} prefix={item.prefix || ''} />
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4, letterSpacing: '0.05em' }}>{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div style={{
          position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
          animation: 'shimmer 2s infinite',
        }}>
          <div style={{ width: 1, height: 40, background: 'linear-gradient(transparent, var(--text-3))' }} />
          <span style={{ fontSize: 10, color: 'var(--text-3)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Scroll</span>
        </div>
      </section>

      {/* ─── HOW IT WORKS ──────────────────────────────────────────────── */}
      <section className="section" id="how-it-works" ref={sectionRef('how')}>
        <div className="container">
          <div style={{ maxWidth: 480, marginBottom: 60 }}>
            <p style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 12 }}>The Process</p>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300 }}>
              Three steps to play,<br />give, and win.
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 2 }}>
            {HOW_IT_WORKS.map((item, i) => (
              <div key={i} style={{
                padding: '40px 36px',
                background: i === 1 ? 'var(--bg-2)' : 'transparent',
                border: '1px solid var(--border)',
                borderRadius: i === 0 ? '20px 0 0 20px' : i === 2 ? '0 20px 20px 0' : 0,
                opacity: visible['how'] ? 1 : 0,
                transform: visible['how'] ? 'translateY(0)' : 'translateY(30px)',
                transition: `opacity 0.6s ${i * 0.15}s, transform 0.6s ${i * 0.15}s`,
              }}>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: '3rem', color: 'var(--border)', fontWeight: 300, lineHeight: 1, marginBottom: 20 }}>{item.step}</p>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: 12, fontWeight: 400 }}>{item.title}</h3>
                <p style={{ color: 'var(--text-2)', fontSize: 14, lineHeight: 1.7 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CHARITY IMPACT ──────────────────────────────────────────────── */}
      <section className="section" style={{ background: 'var(--bg-2)' }} ref={sectionRef('charity')}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
            <div style={{
              opacity: visible['charity'] ? 1 : 0,
              transform: visible['charity'] ? 'translateX(0)' : 'translateX(-30px)',
              transition: 'all 0.7s',
            }}>
              <p style={{ fontSize: 11, color: 'var(--green)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 12 }}>Charitable Impact</p>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, marginBottom: 20 }}>
                Every subscription<br />
                <em style={{ color: 'var(--gold)' }}>funds something real.</em>
              </h2>
              <p style={{ color: 'var(--text-2)', lineHeight: 1.8, marginBottom: 32, fontWeight: 300 }}>
                At least 10% of every subscription goes directly to the charity you choose. You can increase this percentage at any time — and even make independent donations separate from your gameplay.
              </p>
              <div style={{ display: 'flex', gap: 24, marginBottom: 32, flexWrap: 'wrap' }}>
                {[['10%', 'Minimum contribution'], ['100%', 'Your choice of charity'], ['£0', 'Admin fees on charity']].map(([v, l], i) => (
                  <div key={i}>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', color: 'var(--gold)' }}>{v}</p>
                    <p style={{ fontSize: 12, color: 'var(--text-3)' }}>{l}</p>
                  </div>
                ))}
              </div>
              <Link to="/register" className="btn btn-gold" style={{ fontSize: 14 }}>Choose Your Charity →</Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {CHARITIES.map((c, i) => (
                <div key={i} style={{
                  padding: '20px 24px',
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  opacity: visible['charity'] ? 1 : 0,
                  transform: visible['charity'] ? 'translateX(0)' : 'translateX(30px)',
                  transition: `all 0.6s ${i * 0.12}s`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                      {c.icon}
                    </div>
                    <div>
                      <p style={{ fontWeight: 500, marginBottom: 2 }}>{c.name}</p>
                      <p style={{ fontSize: 12, color: 'var(--text-3)' }}>{c.category}</p>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontFamily: 'var(--font-display)', color: 'var(--green)', fontSize: '1.1rem' }}>{c.raised}</p>
                    <p style={{ fontSize: 11, color: 'var(--text-3)' }}>raised</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── PRIZE DRAW ──────────────────────────────────────────────────── */}
      <section className="section" ref={sectionRef('prize')}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 600, margin: '0 auto', marginBottom: 56 }}>
            <p style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 12 }}>Monthly Draw</p>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300 }}>Your scores become<br />your lottery numbers.</h2>
          </div>

          {/* Draw visual */}
          <div style={{
            display: 'flex', justifyContent: 'center', gap: 14, marginBottom: 48, flexWrap: 'wrap',
            opacity: visible['prize'] ? 1 : 0,
            transition: 'opacity 0.8s',
          }}>
            {[32, 18, 41, 7, 25].map((n, i) => (
              <div key={i} className="num-ball num-ball-gold" style={{
                width: 64, height: 64, fontSize: '1.4rem',
                opacity: visible['prize'] ? 1 : 0,
                transform: visible['prize'] ? 'scale(1)' : 'scale(0.5)',
                transition: `all 0.5s ${i * 0.1}s`,
              }}>{n}</div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
            {[
              { match: '5 Numbers', pool: '40% of pool', note: 'Jackpot rolls over', icon: '🏆', bold: true },
              { match: '4 Numbers', pool: '35% of pool', note: 'Split among winners', icon: '🥈', bold: false },
              { match: '3 Numbers', pool: '25% of pool', note: 'Split among winners', icon: '🥉', bold: false },
            ].map((t, i) => (
              <div key={i} style={{
                padding: '28px 24px', textAlign: 'center',
                background: t.bold ? 'linear-gradient(135deg, rgba(212,175,55,0.1), rgba(212,175,55,0.03))' : 'var(--bg-2)',
                border: `1px solid ${t.bold ? 'var(--border-gold)' : 'var(--border)'}`,
                borderRadius: 16,
                opacity: visible['prize'] ? 1 : 0,
                transform: visible['prize'] ? 'translateY(0)' : 'translateY(20px)',
                transition: `all 0.5s ${i * 0.1}s`,
              }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>{t.icon}</div>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: 6 }}>{t.match}</p>
                <p style={{ fontFamily: 'var(--font-display)', color: 'var(--gold)', fontSize: '1.5rem', marginBottom: 8 }}>{t.pool}</p>
                <p style={{ fontSize: 12, color: 'var(--text-3)' }}>{t.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PRICING ──────────────────────────────────────────────────────── */}
      <section className="section" style={{ background: 'var(--bg-2)' }} ref={sectionRef('pricing')}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <p style={{ fontSize: 11, color: 'var(--green)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 12 }}>Membership</p>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300 }}>Simple, transparent pricing.</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, maxWidth: 700, margin: '0 auto' }}>
            {[
              { plan: 'Monthly', price: '£19.99', period: '/month', features: ['5-score rolling entry', 'Monthly draw entry', 'Charity contribution (min 10%)', 'Winner dashboard'], highlight: false },
              { plan: 'Yearly', price: '£199.99', period: '/year', badge: 'Save 17%', features: ['Everything in Monthly', 'Priority draw entry', 'Annual charity summary', 'Bonus draw entries'], highlight: true },
            ].map((p, i) => (
              <div key={i} style={{
                padding: '36px 32px',
                background: p.highlight ? 'linear-gradient(135deg, var(--surface-2), rgba(61,220,132,0.05))' : 'var(--surface)',
                border: `1px solid ${p.highlight ? 'rgba(61,220,132,0.3)' : 'var(--border)'}`,
                borderRadius: 20, position: 'relative',
                opacity: visible['pricing'] ? 1 : 0,
                transform: visible['pricing'] ? 'translateY(0)' : 'translateY(24px)',
                transition: `all 0.6s ${i * 0.15}s`,
              }}>
                {p.badge && (
                  <span style={{
                    position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
                    background: 'var(--green)', color: 'var(--bg)', padding: '4px 16px',
                    borderRadius: 100, fontSize: 11, fontWeight: 600, letterSpacing: '0.05em',
                    whiteSpace: 'nowrap',
                  }}>{p.badge}</span>
                )}
                <p style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>{p.plan}</p>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: '3rem', lineHeight: 1, marginBottom: 4 }}>{p.price}</p>
                <p style={{ color: 'var(--text-3)', fontSize: 13, marginBottom: 28 }}>{p.period}</p>
                <ul style={{ listStyle: 'none', marginBottom: 32 }}>
                  {p.features.map((f, j) => (
                    <li key={j} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 14, color: 'var(--text-2)' }}>
                      <span style={{ color: 'var(--green)', fontSize: 12 }}>✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link to="/register" className={`btn ${p.highlight ? 'btn-primary' : 'btn-outline'}`} style={{ width: '100%', justifyContent: 'center' }}>
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA BANNER ──────────────────────────────────────────────────── */}
      <section style={{ padding: '100px 0', position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse 70% 80% at 50% 50%, rgba(61,220,132,0.06) 0%, transparent 70%)',
        }} />
        <div className="container" style={{ textAlign: 'center', position: 'relative' }}>
          <div className="divider-gold" style={{ width: 80, margin: '0 auto 40px', height: 1 }} />
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: 'clamp(2rem, 5vw, 3.5rem)', marginBottom: 20 }}>
            Ready to play with<br /><em style={{ color: 'var(--green)' }}>purpose?</em>
          </h2>
          <p style={{ color: 'var(--text-2)', marginBottom: 40, maxWidth: 480, margin: '0 auto 40px', lineHeight: 1.7 }}>
            Join thousands of golfers using their game to make a difference. Subscribe today and your first draw entry is immediate.
          </p>
          <Link to="/register" className="btn btn-gold" style={{ fontSize: 16, padding: '16px 40px' }}>
            Subscribe & Make a Difference ↗
          </Link>
        </div>
      </section>

      {/* ─── FOOTER ──────────────────────────────────────────────────────── */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '40px 0', background: 'var(--bg-2)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 20 }}>⛳</span>
            <span style={{ fontFamily: 'var(--font-display)', color: 'var(--text-2)' }}>GolfGives</span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-3)' }}>
            © {new Date().getFullYear()} GolfGives. Built for golfers who give.
          </p>
          <div style={{ display: 'flex', gap: 20 }}>
            <Link to="/login" style={{ fontSize: 12, color: 'var(--text-3)' }}>Login</Link>
            <Link to="/register" style={{ fontSize: 12, color: 'var(--text-3)' }}>Subscribe</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}