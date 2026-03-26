import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getCharities, getCharityCategories, getFeaturedCharities } from '../api/api';

export default function Charities() {
  const [charities, setCharities] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState(['All']);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    const init = async () => {
      try {
        const [catRes, featRes] = await Promise.all([
          getCharityCategories(),
          getFeaturedCharities(),
        ]);
        setCategories(catRes.data);
        setFeatured(featRes.data);
      } catch { }
    };
    init();
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = {};
        if (search) params.search = search;
        if (activeCategory !== 'All') params.category = activeCategory;
        const { data } = await getCharities(params);
        setCharities(data);
      } catch { }
      finally { setLoading(false); }
    };
    load();
  }, [search, activeCategory]);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const CATEGORY_ICONS = {
    Youth: '👶', Environment: '🌿', 'Mental Health': '🧠', Healthcare: '❤️',
    Education: '📚', Animals: '🐾', Poverty: '🏡', General: '💚',
  };

  return (
    <div className="page" style={{ background: 'var(--bg)' }}>
      {/* Hero */}
      <div style={{
        background: 'linear-gradient(135deg, var(--bg-2), rgba(61,220,132,0.04))',
        borderBottom: '1px solid var(--border)',
        padding: '60px 0 40px',
      }}>
        <div className="container">
          <p style={{ fontSize: 11, color: 'var(--green)', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 10 }}>
            Charitable Giving
          </p>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: 'clamp(2rem,5vw,3rem)', marginBottom: 12 }}>
            Causes that matter.
          </h1>
          <p style={{ color: 'var(--text-2)', fontSize: 16, maxWidth: 480, lineHeight: 1.7, marginBottom: 28 }}>
            Every GolfGives subscription contributes to one of these charities. Browse, discover, and choose the cause closest to your heart.
          </p>
          {/* Search */}
          <div style={{ position: 'relative', maxWidth: 420 }}>
            <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', fontSize: 16 }}>🔍</span>
            <input
              type="text"
              placeholder="Search charities…"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              style={{ paddingLeft: 42 }}
            />
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>

        {/* Featured spotlight */}
        {featured.length > 0 && !search && activeCategory === 'All' && (
          <div style={{ marginBottom: 48 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <span className="dot-gold" />
              <p style={{ fontSize: 11, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 500 }}>
                Featured Charities
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
              {featured.map((c, i) => (
                <Link key={c._id} to={`/charities/${c._id}`} style={{ textDecoration: 'none' }}>
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(212,175,55,0.08), rgba(212,175,55,0.02))',
                    border: '1px solid var(--border-gold)',
                    borderRadius: 18, padding: '28px 24px',
                    transition: 'all 0.25s', cursor: 'pointer',
                    animation: `fadeUp 0.5s ${i * 0.1}s both`,
                  }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-3px)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                      <div style={{ fontSize: 28 }}>{CATEGORY_ICONS[c.category] || '💚'}</div>
                      <span className="badge badge-gold" style={{ fontSize: 10 }}>⭐ Featured</span>
                    </div>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: 6, color: 'var(--text)' }}>{c.name}</p>
                    <p style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6, marginBottom: 14 }}>
                      {c.description?.slice(0, 90)}{c.description?.length > 90 ? '…' : ''}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{c.category}</span>
                      <span style={{ fontFamily: 'var(--font-display)', color: 'var(--green)', fontSize: '1rem' }}>
                        £{((c.totalReceived || 0) / 100).toLocaleString()} raised
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Category filters */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 28, flexWrap: 'wrap' }}>
          {categories.map(cat => (
            <button key={cat} onClick={() => setActiveCategory(cat)} style={{
              padding: '8px 18px', borderRadius: 100, border: 'none', cursor: 'pointer',
              background: activeCategory === cat ? 'var(--green)' : 'var(--surface)',
              color: activeCategory === cat ? 'var(--bg)' : 'var(--text-2)',
              fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 500,
              transition: 'all 0.2s',
            }}>
              {CATEGORY_ICONS[cat] && cat !== 'All' ? `${CATEGORY_ICONS[cat]} ` : ''}{cat}
            </button>
          ))}
        </div>

        {/* Results header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <p style={{ fontSize: 13, color: 'var(--text-3)' }}>
            {loading ? 'Loading…' : `${charities.length} charit${charities.length !== 1 ? 'ies' : 'y'} found`}
          </p>
          {(search || activeCategory !== 'All') && (
            <button
              onClick={() => { setSearchInput(''); setSearch(''); setActiveCategory('All'); }}
              className="btn btn-outline btn-sm"
              style={{ fontSize: 12 }}
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Charity grid */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <div className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} />
          </div>
        ) : charities.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 8 }}>No charities found</p>
            <p style={{ color: 'var(--text-3)', fontSize: 14 }}>Try a different search term or category.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
            {charities.map((c, i) => (
              <Link key={c._id} to={`/charities/${c._id}`} style={{ textDecoration: 'none' }}>
                <div style={{
                  background: 'var(--bg-2)', border: '1px solid var(--border)',
                  borderRadius: 16, padding: '24px',
                  transition: 'all 0.25s', cursor: 'pointer', height: '100%',
                  animation: `fadeUp 0.4s ${i * 0.04}s both`,
                  display: 'flex', flexDirection: 'column',
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(61,220,132,0.25)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div style={{
                      width: 48, height: 48, borderRadius: 12, background: 'var(--surface)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
                    }}>
                      {CATEGORY_ICONS[c.category] || '💚'}
                    </div>
                    {c.featured && <span className="badge badge-gold" style={{ fontSize: 9 }}>Featured</span>}
                  </div>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: 6, color: 'var(--text)' }}>{c.name}</p>
                  <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 10 }}>{c.category}</p>
                  <p style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6, flex: 1, marginBottom: 16 }}>
                    {c.description?.slice(0, 100)}{c.description?.length > 100 ? '…' : ''}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                    <span style={{ fontFamily: 'var(--font-display)', color: 'var(--green)', fontSize: '1rem' }}>
                      £{((c.totalReceived || 0) / 100).toLocaleString()}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--green)' }}>
                      View profile →
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}