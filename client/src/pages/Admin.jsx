import React, { useState, useEffect, useCallback } from 'react';
import {
  getAdminStats, getAdminUsers, updateAdminUser, deleteAdminUser,
  getAdminCharities, createCharity, updateCharity, deleteCharity,
  getAdminDraws, simulateDraw, runDraw, publishDraw, verifyWinner,
} from '../api/api';
import { useAuth } from '../App';

const TABS = [
  { id: 'overview', label: 'Overview', icon: '◈' },
  { id: 'users', label: 'Users', icon: '👥' },
  { id: 'draws', label: 'Draws', icon: '🎰' },
  { id: 'charities', label: 'Charities', icon: '💚' },
  { id: 'winners', label: 'Winners', icon: '🏆' },
];

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function Admin() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [draws, setDraws] = useState([]);
  const [charities, setCharities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const [charityForm, setCharityForm] = useState({ name: '', description: '', category: 'General', featured: false });
  const [editingCharity, setEditingCharity] = useState(null);
  const [drawConfig, setDrawConfig] = useState({ drawType: 'random', month: new Date().getMonth() + 1, year: new Date().getFullYear() });
  const [userSearch, setUserSearch] = useState('');

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3500); };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, uRes, dRes, cRes] = await Promise.all([
        getAdminStats(), getAdminUsers(), getAdminDraws(), getAdminCharities(),
      ]);
      setStats(sRes.data); setUsers(uRes.data); setDraws(dRes.data); setCharities(cRes.data);
    } catch { showToast('Failed to load data', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── USER ACTIONS ──
  const handleToggleStatus = async (u) => {
    try {
      const newStatus = u.subscriptionStatus === 'active' ? 'inactive' : 'active';
      await updateAdminUser(u._id, { subscriptionStatus: newStatus });
      showToast(`${u.name} marked as ${newStatus}`);
      loadAll();
    } catch { showToast('Update failed', 'error'); }
  };

  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Delete ${name}? This removes all their data.`)) return;
    try { await deleteAdminUser(id); showToast('User deleted'); loadAll(); }
    catch { showToast('Delete failed', 'error'); }
  };

  // ── CHARITY ACTIONS ──
  const handleSaveCharity = async () => {
    try {
      if (editingCharity) { await updateCharity(editingCharity._id, charityForm); showToast('Charity updated'); }
      else { await createCharity(charityForm); showToast('Charity created'); }
      setCharityForm({ name: '', description: '', category: 'General', featured: false });
      setEditingCharity(null); loadAll();
    } catch { showToast('Save failed', 'error'); }
  };

  const handleDeleteCharity = async (id) => {
    if (!window.confirm('Delete this charity?')) return;
    try { await deleteCharity(id); showToast('Deleted'); loadAll(); }
    catch { showToast('Delete failed', 'error'); }
  };

  const startEditCharity = (c) => {
    setEditingCharity(c);
    setCharityForm({ name: c.name, description: c.description, category: c.category, featured: c.featured });
  };

  // ── DRAW ACTIONS ──
  const handleSimulate = async () => {
    try {
      const { data } = await simulateDraw(drawConfig);
      setSimulation(data); showToast('Simulation complete');
    } catch { showToast('Simulation failed', 'error'); }
  };

  const handleRunDraw = async () => {
    if (!window.confirm('Run the official draw? This cannot be undone.')) return;
    try { await runDraw(drawConfig); showToast('Draw created!'); loadAll(); }
    catch { showToast('Draw failed', 'error'); }
  };

  const handlePublish = async (id) => {
    try { await publishDraw(id); showToast('Draw published'); loadAll(); }
    catch { showToast('Failed', 'error'); }
  };

  // ── WINNER ACTIONS ──
  const handleVerify = async (drawId, userId, verified) => {
    try { await verifyWinner(drawId, userId, { verified }); showToast(verified ? 'Verified' : 'Rejected'); loadAll(); }
    catch { showToast('Failed', 'error'); }
  };

  const handleMarkPaid = async (drawId, userId) => {
    try { await verifyWinner(drawId, userId, { paymentStatus: 'paid' }); showToast('Marked as paid'); loadAll(); }
    catch { showToast('Failed', 'error'); }
  };

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  const allWinners = draws.flatMap(d =>
    (d.winners || []).map(w => ({ ...w, draw: d }))
  );

  return (
    <div className="page" style={{ background: 'var(--bg)' }}>
      <div className="container" style={{ paddingTop: 32, paddingBottom: 60 }}>

        {/* Header */}
        <div style={{ marginBottom: 32, animation: 'fadeUp 0.5s both' }}>
          <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Admin Panel</p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300 }}>Control Centre</h2>
            <span className="badge badge-red" style={{ fontSize: 11 }}>⚡ Admin</span>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 32, overflowX: 'auto', borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: '10px 18px', borderRadius: '8px 8px 0 0', border: 'none', cursor: 'pointer',
              background: tab === t.id ? 'var(--bg-2)' : 'transparent',
              color: tab === t.id ? 'var(--text)' : 'var(--text-3)',
              fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap',
              borderBottom: tab === t.id ? '2px solid var(--red)' : '2px solid transparent',
              display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.2s',
            }}>
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>

        {loading && <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} /></div>}

        {!loading && (
          <>
            {/* ── OVERVIEW ── */}
            {tab === 'overview' && stats && (
              <div style={{ animation: 'fadeIn 0.3s both' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32 }}>
                  {[
                    { label: 'Total Users', value: stats.totalUsers, color: 'var(--text)' },
                    { label: 'Active Subscribers', value: stats.activeSubscribers, color: 'var(--green)' },
                    { label: 'Prize Pool', value: `£${(stats.totalPrizePool / 100).toFixed(2)}`, color: 'var(--gold)' },
                    { label: 'Charity Raised', value: `£${(stats.totalCharity / 100).toFixed(2)}`, color: 'var(--gold)' },
                    { label: 'Charities', value: stats.totalCharities, color: 'var(--text)' },
                    { label: 'Draws Run', value: stats.totalDraws, color: 'var(--text)' },
                  ].map((s, i) => (
                    <div key={i} className="stat-card" style={{ animation: `fadeUp 0.4s ${i * 0.07}s both` }}>
                      <p className="stat-label">{s.label}</p>
                      <p className="stat-value" style={{ color: s.color, fontSize: '1.8rem' }}>{s.value}</p>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  <div className="card">
                    <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Recent Users</p>
                    {users.slice(0, 5).map((u, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                        <div>
                          <p style={{ fontSize: 13, fontWeight: 500 }}>{u.name}</p>
                          <p style={{ fontSize: 11, color: 'var(--text-3)' }}>{u.email}</p>
                        </div>
                        <span className={`badge ${u.subscriptionStatus === 'active' ? 'badge-active' : 'badge-inactive'}`} style={{ fontSize: 10 }}>
                          {u.subscriptionStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="card">
                    <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Recent Draws</p>
                    {draws.slice(0, 5).map((d, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
                        <p style={{ fontSize: 13 }}>{MONTHS[d.month - 1]} {d.year}</p>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{d.drawnNumbers?.slice(0,3).join(', ')}…</span>
                          <span className={`badge ${d.published ? 'badge-active' : 'badge-inactive'}`} style={{ fontSize: 10 }}>
                            {d.published ? 'Live' : 'Draft'}
                          </span>
                        </div>
                      </div>
                    ))}
                    {draws.length === 0 && <p style={{ color: 'var(--text-3)', fontSize: 13 }}>No draws yet.</p>}
                  </div>
                </div>
              </div>
            )}

            {/* ── USERS ── */}
            {tab === 'users' && (
              <div style={{ animation: 'fadeIn 0.3s both' }}>
                <div style={{ marginBottom: 20 }}>
                  <input type="text" placeholder="Search by name or email…" value={userSearch}
                    onChange={e => setUserSearch(e.target.value)} style={{ maxWidth: 360 }} />
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th><th>Email</th><th>Plan</th><th>Status</th><th>Charity %</th><th>Won</th><th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map(u => (
                        <tr key={u._id}>
                          <td style={{ fontWeight: 500 }}>{u.name}</td>
                          <td style={{ color: 'var(--text-2)', fontSize: 13 }}>{u.email}</td>
                          <td style={{ textTransform: 'capitalize', fontSize: 13, color: 'var(--text-2)' }}>{u.subscriptionPlan || '—'}</td>
                          <td>
                            <span className={`badge ${u.subscriptionStatus === 'active' ? 'badge-active' : 'badge-inactive'}`} style={{ fontSize: 10 }}>
                              {u.subscriptionStatus}
                            </span>
                          </td>
                          <td style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{u.charityPercentage}%</td>
                          <td style={{ color: 'var(--green)', fontFamily: 'var(--font-display)' }}>£{((u.totalWon || 0) / 100).toFixed(2)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button className="btn btn-outline btn-sm"
                                onClick={() => handleToggleStatus(u)} style={{ fontSize: 11 }}>
                                {u.subscriptionStatus === 'active' ? 'Deactivate' : 'Activate'}
                              </button>
                              <button className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteUser(u._id, u.name)} style={{ fontSize: 11 }}>✕</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredUsers.length === 0 && (
                        <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-3)', padding: 32 }}>No users found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── DRAWS ── */}
            {tab === 'draws' && (
              <div style={{ animation: 'fadeIn 0.3s both' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 32 }}>
                  {/* Config */}
                  <div className="card">
                    <p style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 20 }}>Draw Configuration</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div className="input-group">
                        <label>Draw Type</label>
                        <select value={drawConfig.drawType} onChange={e => setDrawConfig({ ...drawConfig, drawType: e.target.value })}>
                          <option value="random">Random (Lottery)</option>
                          <option value="algorithmic">Algorithmic (Weighted)</option>
                        </select>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="input-group">
                          <label>Month</label>
                          <select value={drawConfig.month} onChange={e => setDrawConfig({ ...drawConfig, month: parseInt(e.target.value) })}>
                            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                          </select>
                        </div>
                        <div className="input-group">
                          <label>Year</label>
                          <input type="number" value={drawConfig.year} min="2024" max="2030"
                            onChange={e => setDrawConfig({ ...drawConfig, year: parseInt(e.target.value) })} />
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                        <button className="btn btn-outline btn-sm" onClick={handleSimulate}>Simulate</button>
                        <button className="btn btn-primary btn-sm" onClick={handleRunDraw}>Run Official Draw</button>
                      </div>
                    </div>
                  </div>

                  {/* Simulation Result */}
                  <div className="card">
                    <p style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 20 }}>Simulation Preview</p>
                    {simulation ? (
                      <div>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
                          {simulation.numbers?.map((n, i) => (
                            <span key={i} className="num-ball num-ball-gold" style={{ width: 40, height: 40, fontSize: '1rem' }}>{n}</span>
                          ))}
                        </div>
                        <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 10 }}>
                          Potential winners: <strong style={{ color: 'var(--text)' }}>{simulation.preview?.length || 0}</strong>
                        </p>
                        {simulation.preview?.slice(0, 4).map((p, i) => (
                          <div key={i} style={{ fontSize: 12, padding: '6px 0', borderBottom: '1px solid var(--border)', color: 'var(--text-2)' }}>
                            {p.user.name} — <span style={{ color: 'var(--green)' }}>{p.matchCount} match</span>
                            <span style={{ color: 'var(--text-3)', marginLeft: 8 }}>{p.matched.join(', ')}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-3)', fontSize: 13 }}>
                        Run a simulation to preview results before publishing
                      </div>
                    )}
                  </div>
                </div>

                {/* Draws List */}
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Period</th><th>Numbers</th><th>Type</th><th>Winners</th><th>Pool</th><th>Status</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {draws.map(d => (
                        <tr key={d._id}>
                          <td style={{ fontWeight: 500 }}>{MONTHS[d.month - 1]} {d.year}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {d.drawnNumbers?.map((n, i) => (
                                <span key={i} className="num-ball num-ball-dim" style={{ width: 28, height: 28, fontSize: '0.8rem' }}>{n}</span>
                              ))}
                            </div>
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'capitalize' }}>{d.drawType}</td>
                          <td style={{ color: d.winners?.length ? 'var(--gold)' : 'var(--text-3)', fontSize: 13 }}>{d.winners?.length || 0}</td>
                          <td style={{ fontFamily: 'var(--font-display)', color: 'var(--green)', fontSize: '1rem' }}>£{((d.totalPrizePool || 0) / 100).toFixed(2)}</td>
                          <td>
                            <span className={`badge ${d.published ? 'badge-active' : 'badge-inactive'}`} style={{ fontSize: 10 }}>
                              {d.published ? 'Published' : 'Draft'}
                            </span>
                          </td>
                          <td>
                            {!d.published && (
                              <button className="btn btn-primary btn-sm" onClick={() => handlePublish(d._id)} style={{ fontSize: 11 }}>Publish</button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {draws.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-3)', padding: 32 }}>No draws yet</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── CHARITIES ── */}
            {tab === 'charities' && (
              <div style={{ animation: 'fadeIn 0.3s both' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 24 }}>
                  {/* Form */}
                  <div className="card" style={{ alignSelf: 'start' }}>
                    <p style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 20 }}>
                      {editingCharity ? 'Edit Charity' : 'Add Charity'}
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div className="input-group">
                        <label>Charity Name</label>
                        <input type="text" placeholder="e.g. Children First" value={charityForm.name}
                          onChange={e => setCharityForm({ ...charityForm, name: e.target.value })} />
                      </div>
                      <div className="input-group">
                        <label>Description</label>
                        <textarea placeholder="Brief description…" value={charityForm.description}
                          onChange={e => setCharityForm({ ...charityForm, description: e.target.value })}
                          rows={3} style={{ resize: 'vertical' }} />
                      </div>
                      <div className="input-group">
                        <label>Category</label>
                        <select value={charityForm.category} onChange={e => setCharityForm({ ...charityForm, category: e.target.value })}>
                          {['General', 'Youth', 'Environment', 'Mental Health', 'Healthcare', 'Education', 'Animals', 'Poverty'].map(c => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, color: 'var(--text-2)' }}>
                        <input type="checkbox" checked={charityForm.featured}
                          onChange={e => setCharityForm({ ...charityForm, featured: e.target.checked })}
                          style={{ width: 'auto', accentColor: 'var(--gold)' }} />
                        Featured on homepage
                      </label>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button className="btn btn-primary btn-sm" onClick={handleSaveCharity}>
                          {editingCharity ? 'Update' : 'Add Charity'}
                        </button>
                        {editingCharity && (
                          <button className="btn btn-outline btn-sm" onClick={() => { setEditingCharity(null); setCharityForm({ name: '', description: '', category: 'General', featured: false }); }}>
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Charity List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {charities.map((c, i) => (
                      <div key={c._id} style={{
                        background: 'var(--bg-2)', border: '1px solid var(--border)',
                        borderRadius: 14, padding: '16px 20px',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                        animation: `fadeUp 0.3s ${i * 0.06}s both`,
                      }}>
                        <div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                            <p style={{ fontWeight: 500 }}>{c.name}</p>
                            {c.featured && <span className="badge badge-gold" style={{ fontSize: 9 }}>Featured</span>}
                          </div>
                          <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 4 }}>{c.category}</p>
                          <p style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5 }}>{c.description?.slice(0, 80)}{c.description?.length > 80 ? '…' : ''}</p>
                          <p style={{ fontSize: 11, color: 'var(--green)', marginTop: 6 }}>
                            Raised: £{((c.totalReceived || 0) / 100).toLocaleString()}
                          </p>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexShrink: 0, marginLeft: 12 }}>
                          <button className="btn btn-outline btn-sm" onClick={() => startEditCharity(c)} style={{ fontSize: 11 }}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteCharity(c._id)} style={{ fontSize: 11 }}>✕</button>
                        </div>
                      </div>
                    ))}
                    {charities.length === 0 && (
                      <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-3)', fontSize: 13 }}>
                        No charities yet — add your first one!
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ── WINNERS ── */}
            {tab === 'winners' && (
              <div style={{ animation: 'fadeIn 0.3s both' }}>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Draw</th><th>User</th><th>Match</th><th>Numbers</th><th>Prize</th><th>Verified</th><th>Payment</th><th>Proof</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {allWinners.map((w, i) => (
                        <tr key={`${w.draw._id}-${i}`}>
                          <td style={{ fontWeight: 500, fontSize: 13 }}>{MONTHS[w.draw.month - 1]} {w.draw.year}</td>
                          <td>
                            <p style={{ fontSize: 13, fontWeight: 500 }}>{w.user?.name || 'Unknown'}</p>
                            <p style={{ fontSize: 11, color: 'var(--text-3)' }}>{w.user?.email}</p>
                          </td>
                          <td style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{w.matchType}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {w.matchedNumbers?.map((n, j) => (
                                <span key={j} className="num-ball num-ball-green" style={{ width: 28, height: 28, fontSize: '0.8rem' }}>{n}</span>
                              ))}
                            </div>
                          </td>
                          <td style={{ fontFamily: 'var(--font-display)', color: 'var(--text)' }}>£{((w.prizeAmount || 0) / 100).toFixed(2)}</td>
                          <td>
                            <span className={`badge ${w.verified ? 'badge-active' : 'badge-inactive'}`} style={{ fontSize: 10 }}>
                              {w.verified ? '✓ Yes' : '○ No'}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${w.paymentStatus === 'paid' ? 'badge-active' : 'badge-gold'}`} style={{ fontSize: 10 }}>
                              {w.paymentStatus}
                            </span>
                          </td>
                          <td>
                            {w.proofUrl ? (
                              <a href={w.proofUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: 'var(--green)' }}>View</a>
                            ) : <span style={{ fontSize: 12, color: 'var(--text-3)' }}>None</span>}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                              {/* Verify/Reject — always shown when not yet verified (admin can verify with or without proof) */}
                              {!w.verified && (
                                <>
                                  <button
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleVerify(w.draw._id, w.user?._id, true)}
                                    style={{ fontSize: 10, padding: '4px 10px' }}
                                    title={w.proofUrl ? 'Proof submitted — click to verify' : 'No proof yet — verify manually'}
                                  >
                                    ✓ Verify
                                  </button>
                                  <button
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleVerify(w.draw._id, w.user?._id, false)}
                                    style={{ fontSize: 10, padding: '4px 10px' }}
                                  >
                                    ✕ Reject
                                  </button>
                                </>
                              )}
                              {/* Mark Paid — only after verified */}
                              {w.verified && w.paymentStatus === 'pending' && (
                                <button
                                  className="btn btn-gold btn-sm"
                                  onClick={() => handleMarkPaid(w.draw._id, w.user?._id)}
                                  style={{ fontSize: 10, padding: '4px 10px' }}
                                >
                                  £ Mark Paid
                                </button>
                              )}
                              {/* All done */}
                              {w.verified && w.paymentStatus === 'paid' && (
                                <span className="badge badge-active" style={{ fontSize: 10 }}>✓ Complete</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {allWinners.length === 0 && (
                        <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-3)', padding: 40 }}>No winners yet</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.msg}
        </div>
      )}
    </div>
  );
}