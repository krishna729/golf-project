import React, { useState, useEffect } from 'react';
import { getLatestDraw, getMyResults, uploadProof } from '../api/api';
import { useAuth } from '../App';

export default function DrawResult() {
  const { user } = useAuth();
  const [latestDraw, setLatestDraw] = useState(null);
  const [myResults, setMyResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('latest');

  // Per-draw proof state: { [drawId]: { url, uploading, msg } }
  const [proofState, setProofState] = useState({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [drawRes, myRes] = await Promise.all([
        getLatestDraw().catch(() => ({ data: null })),
        getMyResults().catch(() => ({ data: [] })),
      ]);
      setLatestDraw(drawRes.data);
      setMyResults(myRes.data || []);
    } catch { }
    finally { setLoading(false); }
  };

  const setProof = (drawId, patch) =>
    setProofState(prev => ({ ...prev, [drawId]: { ...prev[drawId], ...patch } }));

  const handleProofSubmit = async (drawId) => {
    const url = proofState[drawId]?.url;
    if (!url?.trim()) return setProof(drawId, { msg: 'Please enter a URL', msgType: 'error' });
    setProof(drawId, { uploading: true, msg: '' });
    try {
      await uploadProof(drawId, url);
      setProof(drawId, { uploading: false, url: '', msg: '✓ Proof submitted — awaiting admin review', msgType: 'success' });
      // Refresh data so the proofUrl appears immediately
      loadData();
    } catch (err) {
      setProof(drawId, { uploading: false, msg: err.response?.data?.message || 'Upload failed. Try again.', msgType: 'error' });
    }
  };

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  // Check if logged-in user is a winner in the latest draw
  const myLatestWin = latestDraw?.winners?.find(
    w => w.user?._id?.toString() === user?._id?.toString() || w.user?.toString() === user?._id?.toString()
  );

  // ── Proof upload section (reusable for both tabs) ────────────────────────────
  const ProofUpload = ({ drawId, win }) => {
    const ps = proofState[drawId] || {};

    if (!win || win.paymentStatus === 'paid') return null;

    // Already submitted proof — show submitted state
    if (win.proofUrl) {
      return (
        <div style={{ marginTop: 14, padding: '12px 16px', background: 'rgba(61,220,132,0.06)', borderRadius: 10, border: '1px solid rgba(61,220,132,0.2)' }}>
          <p style={{ fontSize: 13, color: 'var(--green)', marginBottom: 4 }}>✓ Proof submitted</p>
          <p style={{ fontSize: 12, color: 'var(--text-3)' }}>
            {win.verified ? 'Verified by admin — payment being processed.' : 'Awaiting admin review.'}
          </p>
          <a href={win.proofUrl} target="_blank" rel="noopener noreferrer"
            style={{ fontSize: 12, color: 'var(--green)', marginTop: 6, display: 'inline-block' }}>
            View submitted proof →
          </a>
        </div>
      );
    }

    // No proof yet — show upload form
    return (
      <div style={{ marginTop: 14, padding: '16px', background: 'rgba(212,175,55,0.06)', borderRadius: 10, border: '1px solid rgba(212,175,55,0.2)' }}>
        <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--gold)', marginBottom: 6 }}>
          📎 Upload proof to claim your prize
        </p>
        <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 12, lineHeight: 1.6 }}>
          Take a screenshot of your scores from your golf platform and upload it to an image host
          (e.g. <a href="https://imgbb.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--green)' }}>imgbb.com</a> or
          <a href="https://imgur.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--green)', marginLeft: 4 }}>imgur.com</a>),
          then paste the direct image URL below.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="url"
            placeholder="https://i.imgur.com/yourscreenshot.png"
            value={ps.url || ''}
            onChange={e => setProof(drawId, { url: e.target.value })}
            onKeyDown={e => e.key === 'Enter' && handleProofSubmit(drawId)}
            style={{ flex: 1, minWidth: 200, fontSize: 13 }}
          />
          <button
            className="btn btn-gold btn-sm"
            onClick={() => handleProofSubmit(drawId)}
            disabled={ps.uploading}
            style={{ whiteSpace: 'nowrap' }}
          >
            {ps.uploading
              ? <span className="spinner" style={{ width: 14, height: 14 }} />
              : 'Submit Proof'}
          </button>
        </div>
        {ps.msg && (
          <p style={{
            fontSize: 12, marginTop: 8,
            color: ps.msgType === 'success' ? 'var(--green)' : 'var(--red)',
          }}>
            {ps.msg}
          </p>
        )}
      </div>
    );
  };

  // ── Winner status steps display ───────────────────────────────────────────────
  const WinnerStatusSteps = ({ win }) => {
    const steps = [
      { label: 'Won', done: true },
      { label: 'Proof submitted', done: !!win.proofUrl },
      { label: 'Verified', done: win.verified },
      { label: 'Paid', done: win.paymentStatus === 'paid' },
    ];
    return (
      <div style={{ display: 'flex', gap: 0, marginTop: 12, marginBottom: 4 }}>
        {steps.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 0, flex: i < steps.length - 1 ? 1 : 'none' }}>
            <div style={{
              width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
              background: s.done ? 'var(--green)' : 'var(--surface)',
              border: `1px solid ${s.done ? 'var(--green)' : 'var(--border)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, color: s.done ? 'var(--bg)' : 'var(--text-3)', fontWeight: 600,
            }}>
              {s.done ? '✓' : i + 1}
            </div>
            <div style={{ marginLeft: 6, marginRight: i < steps.length - 1 ? 0 : 0 }}>
              <p style={{ fontSize: 10, color: s.done ? 'var(--text)' : 'var(--text-3)', whiteSpace: 'nowrap' }}>{s.label}</p>
            </div>
            {i < steps.length - 1 && (
              <div style={{ flex: 1, height: 1, background: s.done ? 'var(--green)' : 'var(--border)', margin: '0 8px', minWidth: 12 }} />
            )}
          </div>
        ))}
      </div>
    );
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
      <div className="spinner" />
    </div>
  );

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'var(--surface)', padding: 4, borderRadius: 10, width: 'fit-content' }}>
        {['latest', 'history'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '8px 20px', borderRadius: 8, border: 'none', cursor: 'pointer',
            background: tab === t ? 'var(--bg-2)' : 'transparent',
            color: tab === t ? 'var(--text)' : 'var(--text-3)',
            fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 500,
            transition: 'all 0.2s', textTransform: 'capitalize',
            boxShadow: tab === t ? '0 2px 8px rgba(0,0,0,0.3)' : 'none',
          }}>
            {t === 'latest' ? 'Latest Draw' : 'My History'}
          </button>
        ))}
      </div>

      {/* ══ LATEST DRAW TAB ════════════════════════════════════════════════════ */}
      {tab === 'latest' && (
        <div>
          {!latestDraw ? (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>🎰</div>
              <p style={{ color: 'var(--text-2)', fontSize: 14 }}>No draws have been published yet.</p>
              <p style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 4 }}>Draws are run monthly — check back soon!</p>
            </div>
          ) : (
            <div>
              {/* Draw header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: 4 }}>
                    {MONTHS[latestDraw.month - 1]} {latestDraw.year} Draw
                  </h3>
                  <p style={{ color: 'var(--text-3)', fontSize: 12 }}>
                    {latestDraw.drawType === 'algorithmic' ? '⚡ Algorithmic draw' : '🎲 Random draw'}
                    {latestDraw.jackpotRolledOver && ' · Jackpot rolled over'}
                  </p>
                </div>
                <span className="badge badge-active">Published</span>
              </div>

              {/* Drawn Numbers */}
              <div style={{ marginBottom: 24 }}>
                <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
                  Winning Numbers
                </p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {latestDraw.drawnNumbers?.map((n, i) => (
                    <div key={i} className="num-ball num-ball-gold" style={{
                      width: 52, height: 52, fontSize: '1.2rem',
                      animation: `fadeUp 0.5s ${i * 0.1}s both`,
                    }}>{n}</div>
                  ))}
                </div>
              </div>

              {/* Winner banner OR no match */}
              {myLatestWin ? (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(212,175,55,0.1), rgba(212,175,55,0.05))',
                  border: '1px solid var(--border-gold)', borderRadius: 14,
                  padding: '20px 24px', marginBottom: 20, animation: 'fadeUp 0.5s both',
                }}>
                  <p style={{ fontSize: 11, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>
                    🏆 You're a Winner!
                  </p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', marginBottom: 8 }}>
                    {myLatestWin.matchType} · £{(myLatestWin.prizeAmount / 100).toFixed(2)}
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 6 }}>Your matched numbers:</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                    {myLatestWin.matchedNumbers?.map((n, i) => (
                      <span key={i} className="num-ball num-ball-green" style={{ width: 36, height: 36, fontSize: '0.9rem' }}>{n}</span>
                    ))}
                  </div>
                  <WinnerStatusSteps win={myLatestWin} />
                  <ProofUpload drawId={latestDraw._id} win={myLatestWin} />
                </div>
              ) : (
                <div style={{
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  borderRadius: 12, padding: '16px 20px', marginBottom: 20,
                }}>
                  <p style={{ color: 'var(--text-2)', fontSize: 14 }}>No match this draw.</p>
                  <p style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 4 }}>Keep entering scores for the next draw!</p>
                </div>
              )}

              {/* Prize Pool Breakdown */}
              <div>
                <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
                  Prize Breakdown
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  {[
                    { label: '5 Match', share: '40%', icon: '🏆', note: 'Jackpot — rolls over' },
                    { label: '4 Match', share: '35%', icon: '🥈', note: 'Split among winners' },
                    { label: '3 Match', share: '25%', icon: '🥉', note: 'Split among winners' },
                  ].map((t, i) => (
                    <div key={i} style={{
                      background: 'var(--bg)', border: '1px solid var(--border)',
                      borderRadius: 10, padding: '14px 12px', textAlign: 'center',
                    }}>
                      <div style={{ fontSize: 20, marginBottom: 4 }}>{t.icon}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-2)', marginBottom: 2 }}>{t.label}</div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', color: 'var(--gold)', marginBottom: 4 }}>{t.share}</div>
                      <div style={{ fontSize: 10, color: 'var(--text-3)' }}>{t.note}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══ MY HISTORY TAB ══════════════════════════════════════════════════════ */}
      {tab === 'history' && (
        <div>
          {myResults.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
              <p style={{ color: 'var(--text-2)', fontSize: 14 }}>No winning history yet.</p>
              <p style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 4 }}>Your wins will appear here when a draw is published.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {myResults.map((r, i) => (
                <div key={i} style={{
                  background: r.myWin ? 'linear-gradient(135deg, rgba(212,175,55,0.06), rgba(212,175,55,0.02))' : 'var(--surface)',
                  border: `1px solid ${r.myWin ? 'var(--border-gold)' : 'var(--border)'}`,
                  borderRadius: 14, padding: '20px',
                  animation: `fadeUp 0.3s ${i * 0.06}s both`,
                }}>
                  {/* Draw date + numbers */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
                    <div>
                      <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', marginBottom: 8 }}>
                        {MONTHS[r.month - 1]} {r.year}
                      </p>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {r.drawnNumbers?.map((n, j) => (
                          <span
                            key={j}
                            className={`num-ball ${r.myWin?.matchedNumbers?.includes(n) ? 'num-ball-green' : 'num-ball-dim'}`}
                            style={{ width: 32, height: 32, fontSize: '0.85rem' }}
                          >
                            {n}
                          </span>
                        ))}
                      </div>
                    </div>

                    {r.myWin && (
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ color: 'var(--gold)', fontSize: 13, marginBottom: 4 }}>🏆 {r.myWin.matchType}</p>
                        <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: 6 }}>
                          £{(r.myWin.prizeAmount / 100).toFixed(2)}
                        </p>
                        <span className={`badge ${r.myWin.paymentStatus === 'paid' ? 'badge-active' : 'badge-gold'}`} style={{ fontSize: 10 }}>
                          {r.myWin.paymentStatus === 'paid' ? '✓ Paid' : 'Pending'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Winner detail — status steps + proof upload */}
                  {r.myWin && (
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                      <WinnerStatusSteps win={r.myWin} />
                      {/* drawId is now included in the response from draw.js */}
                      <ProofUpload drawId={r.drawId} win={r.myWin} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}