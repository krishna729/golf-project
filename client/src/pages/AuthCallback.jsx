import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../App';
import { getProfile } from '../api/api';

/**
 * Route: /auth/callback
 *
 * After Google OAuth, the backend redirects here with:
 *   /auth/callback?token=<jwt>
 *
 * This page:
 *  1. Reads the token from the URL
 *  2. Stores it temporarily so getProfile() can use it
 *  3. Fetches full user profile
 *  4. Saves to AuthContext + localStorage
 *  5. Redirects to /dashboard
 */
export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState('Completing sign-in…');

  useEffect(() => {
    const token = searchParams.get('token');
    const error = searchParams.get('error');

    if (error) {
      setStatus('Sign-in failed. Redirecting…');
      setTimeout(() => navigate('/login?error=google_failed'), 1500);
      return;
    }

    if (!token) {
      setStatus('No token received. Redirecting…');
      setTimeout(() => navigate('/login'), 1500);
      return;
    }

    // Temporarily store token so the axios interceptor picks it up for getProfile()
    const tempUser = { token };
    localStorage.setItem('golfUser', JSON.stringify(tempUser));

    getProfile()
      .then(({ data }) => {
        const fullUser = { ...data, token };
        login(fullUser);
        navigate(data.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
      })
      .catch(() => {
        localStorage.removeItem('golfUser');
        setStatus('Could not load profile. Redirecting…');
        setTimeout(() => navigate('/login'), 1500);
      });
  }, []);

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)',
      flexDirection: 'column', gap: 20,
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: '50%',
        border: '3px solid var(--border)',
        borderTopColor: 'var(--green)',
        animation: 'spin 0.8s linear infinite',
      }} />
      <p style={{ color: 'var(--text-2)', fontSize: 15 }}>{status}</p>
    </div>
  );
}