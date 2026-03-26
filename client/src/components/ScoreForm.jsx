import React, { useState, useEffect } from 'react';
import { getScores, addScore, editScore, deleteScore } from '../api/api';

export default function ScoreForm({ onScoresChange }) {
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ value: '', date: new Date().toISOString().split('T')[0] });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => { fetchScores(); }, []);

  const fetchScores = async () => {
    try {
      setLoading(true);
      const { data } = await getScores();
      setScores(data);
      onScoresChange?.(data);
    } catch { setError('Failed to load scores'); }
    finally { setLoading(false); }
  };

  const showSuccess = (msg) => {
    setSuccess(msg); setTimeout(() => setSuccess(''), 3000);
  };

  const handleSubmit = async () => {
    setError('');
    if (!form.value || form.value < 1 || form.value > 45)
      return setError('Score must be between 1 and 45');
    if (!form.date) return setError('Please select a date');
    setSubmitting(true);
    try {
      if (editingId) {
        await editScore(editingId, form);
        showSuccess('Score updated');
        setEditingId(null);
      } else {
        await addScore(form);
        showSuccess(scores.length >= 5 ? 'Score added — oldest replaced' : 'Score added');
      }
      setForm({ value: '', date: new Date().toISOString().split('T')[0] });
      fetchScores();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save score');
    } finally { setSubmitting(false); }
  };

  const handleEdit = (score) => {
    setEditingId(score._id);
    setForm({ value: score.value, date: score.date?.split('T')[0] || '' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this score?')) return;
    try {
      await deleteScore(id);
      showSuccess('Score removed');
      fetchScores();
    } catch { setError('Failed to delete score'); }
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm({ value: '', date: new Date().toISOString().split('T')[0] });
    setError('');
  };

  return (
    <div>
      {/* Score Slots Visual */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 28, flexWrap: 'wrap' }}>
        {Array.from({ length: 5 }, (_, i) => {
          const s = scores[i];
          return (
            <div key={i} style={{
              flex: '1 0 80px', minWidth: 72, height: 88,
              background: s ? 'linear-gradient(135deg, var(--surface), var(--surface-2))' : 'var(--surface)',
              border: s ? '1px solid rgba(61,220,132,0.2)' : '1px dashed var(--border)',
              borderRadius: 12, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 4,
              transition: 'all 0.3s', cursor: s ? 'pointer' : 'default',
              animation: s ? `fadeUp 0.4s ${i * 0.08}s both` : 'none',
            }}
              onClick={() => s && handleEdit(s)}
            >
              {s ? (
                <>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', color: 'var(--green)', lineHeight: 1 }}>{s.value}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-3)', letterSpacing: '0.05em' }}>
                    {new Date(s.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                  </span>
                </>
              ) : (
                <span style={{ fontSize: 22, color: 'var(--border)', fontWeight: 300 }}>+</span>
              )}
            </div>
          );
        })}
      </div>

      <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 20 }}>
        {scores.length}/5 scores · {scores.length >= 5 ? 'Adding a new score will replace the oldest' : `${5 - scores.length} slot${5 - scores.length !== 1 ? 's' : ''} remaining`}
      </p>

      {/* Form */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
        <div className="input-group">
          <label>Stableford Score (1–45)</label>
          <input
            type="number" min="1" max="45"
            placeholder="e.g. 32"
            value={form.value}
            onChange={e => setForm({ ...form, value: e.target.value })}
          />
        </div>
        <div className="input-group">
          <label>Date Played</label>
          <input
            type="date" value={form.date}
            max={new Date().toISOString().split('T')[0]}
            onChange={e => setForm({ ...form, date: e.target.value })}
          />
        </div>
      </div>

      {error && <p style={{ color: 'var(--red)', fontSize: 13, marginBottom: 12 }}>⚠ {error}</p>}
      {success && <p style={{ color: 'var(--green)', fontSize: 13, marginBottom: 12 }}>✓ {success}</p>}

      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn btn-primary btn-sm" onClick={handleSubmit} disabled={submitting}>
          {submitting ? <span className="spinner" style={{ width: 16, height: 16 }} /> : null}
          {editingId ? 'Update Score' : 'Add Score'}
        </button>
        {editingId && (
          <button className="btn btn-outline btn-sm" onClick={handleCancel}>Cancel</button>
        )}
      </div>

      {/* Score List */}
      {!loading && scores.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div className="divider" />
          <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>Recent Scores</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {scores.map((s, i) => (
              <div key={s._id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 14px', background: 'var(--surface)',
                borderRadius: 10, border: '1px solid var(--border)',
                animation: `fadeUp 0.3s ${i * 0.05}s both`,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className={`num-ball num-ball-${i === 0 ? 'green' : 'dim'}`} style={{ width: 36, height: 36, fontSize: '1rem' }}>{s.value}</span>
                  <span style={{ fontSize: 13, color: 'var(--text-2)' }}>
                    {new Date(s.date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                  {i === 0 && <span className="badge badge-active" style={{ fontSize: 10 }}>Latest</span>}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-outline btn-sm" onClick={() => handleEdit(s)} style={{ padding: '5px 12px', fontSize: 12 }}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s._id)} style={{ padding: '5px 12px', fontSize: 12 }}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {loading && <div style={{ display: 'flex', justifyContent: 'center', padding: 20 }}><div className="spinner" /></div>}
    </div>
  );
}