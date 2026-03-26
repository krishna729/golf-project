import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [location]);

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
      height: 70,
      background: scrolled ? 'rgba(8,14,10,0.95)' : 'transparent',
      backdropFilter: scrolled ? 'blur(20px)' : 'none',
      borderBottom: scrolled ? '1px solid rgba(255,255,255,0.06)' : 'none',
      transition: 'all 0.3s ease',
    }}>
      <div className="container" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', color: 'var(--text)', fontWeight: 500 }}>
            GolfGives
          </span>
        </Link>

        {/* Desktop Nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="hide-mobile">
          {!user && (
            <>
              <NavLink to="/" label="Home" />
              <NavLink to="/charities" label="Charities" />
              <NavLink to="/login" label="Login" />
              <Link to="/register" className="btn btn-primary btn-sm" style={{ marginLeft: 8 }}>
                Subscribe
              </Link>
            </>
          )}
          {user && user.role !== 'admin' && (
            <>
              <NavLink to="/dashboard" label="Dashboard" />
              <NavLink to="/charities" label="Charities" />
              <span style={{ fontSize: 13, color: 'var(--text-2)', padding: '0 8px' }}>
                {user.subscriptionStatus === 'active'
                  ? <span className="badge badge-active">● Active</span>
                  : <span className="badge badge-inactive">Inactive</span>}
              </span>
              <button onClick={handleLogout} className="btn btn-outline btn-sm">Sign Out</button>
            </>
          )}
          {user?.role === 'admin' && (
            <>
              <NavLink to="/admin" label="Admin Panel" />
              <button onClick={handleLogout} className="btn btn-outline btn-sm">Sign Out</button>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8, display: 'none' }}
          className="show-mobile"
          aria-label="Toggle menu"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 22, height: 2, background: 'var(--text)',
                borderRadius: 2, transition: 'all 0.3s',
                transform: menuOpen ? (i === 1 ? 'scaleX(0)' : i === 0 ? 'rotate(45deg) translateY(7px)' : 'rotate(-45deg) translateY(-7px)') : 'none',
              }} />
            ))}
          </div>
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div style={{
          position: 'absolute', top: 70, left: 0, right: 0,
          background: 'rgba(8,14,10,0.98)', backdropFilter: 'blur(20px)',
          borderBottom: '1px solid var(--border)', padding: '20px 24px',
          display: 'flex', flexDirection: 'column', gap: 12,
          animation: 'fadeIn 0.2s ease',
        }}>
          {!user && (
            <>
              <Link to="/" style={{ color: 'var(--text)', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>Home</Link>
              <Link to="/charities" style={{ color: 'var(--text)', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>Charities</Link>
              <Link to="/login" style={{ color: 'var(--text)', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>Login</Link>
              <Link to="/register" className="btn btn-primary" style={{ marginTop: 8 }}>Subscribe Now</Link>
            </>
          )}
          {user && user.role !== 'admin' && (
            <>
              <Link to="/dashboard" style={{ color: 'var(--text)', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>Dashboard</Link>
              <button onClick={handleLogout} className="btn btn-outline" style={{ width: '100%' }}>Sign Out</button>
            </>
          )}
          {user?.role === 'admin' && (
            <>
              <Link to="/admin" style={{ color: 'var(--text)', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>Admin Panel</Link>
              <button onClick={handleLogout} className="btn btn-outline" style={{ width: '100%' }}>Sign Out</button>
            </>
          )}
        </div>
      )}
    </nav>
  );
}

function NavLink({ to, label }) {
  const location = useLocation();
  const active = location.pathname === to;
  return (
    <Link to={to} style={{
      color: active ? 'var(--green)' : 'var(--text-2)',
      fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 500,
      padding: '8px 14px', borderRadius: 8, transition: 'all 0.2s',
      background: active ? 'rgba(61,220,132,0.08)' : 'transparent',
      letterSpacing: '0.02em',
    }}>{label}</Link>
  );
}