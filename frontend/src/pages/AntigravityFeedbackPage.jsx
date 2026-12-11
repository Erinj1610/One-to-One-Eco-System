import React, { useState, useEffect } from 'react';
import { API_BASE, IS_STAGING } from '../api_config';
import {
  Sparkles,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
  Activity,
  MessageSquare,
  Code2,
  Send,
  Star,
  TrendingUp,
} from 'lucide-react';

const PROMPT_TEMPLATES = {
  bug_fix: {
    label: 'Bug Fix',
    module: 'Orders / Sub-Orders',
    goal: 'Fix a specific defect without breaking adjacent workflows',
    current: '',
    expected: '',
    rules: '1. Staging-only (never touch main).\n2. Do not guess — inspect backend routes and DB schema first.\n3. Sub-Order BOQ stays view-only.',
    tests: 'Add/update a pytest or Playwright regression test so this bug can never return.',
  },
  feature: {
    label: 'New Feature (Discuss First)',
    module: 'Takeoff & Spec / Orders',
    goal: '',
    current: 'Not yet implemented.',
    expected: '',
    rules: '1. Analyze & discuss architecture + edge cases with me BEFORE implementing.\n2. Keep components modular (avoid bloating giant files).',
    tests: 'Verify end-to-end with pytest + Vite build + Staging check.',
  },
  refactor: {
    label: 'Refactor Monolith',
    module: 'OrdersPage.jsx / TakeoffSpecEngine.jsx',
    goal: 'Extract a clean, single-purpose sub-component or service with zero behavior change',
    current: 'Logic is embedded inside a 9,000+ line monolithic file.',
    expected: 'Clean, modular file under 500 lines with clear props/contracts.',
    rules: '1. Zero feature regressions.\n2. Keep existing tests green.',
    tests: 'Run full pytest + Playwright smoke + vite build after extraction.',
  },
  architecture: {
    label: '10X Architecture Deep-Dive',
    module: '',
    goal: 'Design the 10X automated version of this workflow',
    current: '',
    expected: '',
    rules: '1. Do NOT implement yet — present options, failure modes, and ask clarifying questions first.',
    tests: 'Define acceptance criteria and regression guards as part of the design.',
  },
};

export default function AntigravityFeedbackPage() {
  const [data, setData] = useState({
    entries: [],
    latest_score: 0,
    latest_wasted: 100,
    codebase_health: [],
    regression_registry: [],
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('scoreboard'); // 'scoreboard' | 'journal' | 'prompt_builder' | 'health'

  // Reply state per entry
  const [replyDrafts, setReplyDrafts] = useState({});
  const [savingReplyId, setSavingReplyId] = useState(null);
  const [savedNotice, setSavedNotice] = useState(null);

  // Prompt Builder state
  const [tplKey, setTplKey] = useState('bug_fix');
  const [promptFields, setPromptFields] = useState(PROMPT_TEMPLATES.bug_fix);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/antigravity-feedback`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
        const drafts = {};
        (json.entries || []).forEach((e) => {
          drafts[e.id] = {
            user_reply: e.user_reply || '',
            user_rating: e.user_rating || 0,
            standing_rules: e.standing_rules || '',
          };
        });
        setReplyDrafts(drafts);
      }
    } catch (err) {
      console.error('Failed to load Antigravity Feedback:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (!IS_STAGING) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        This page is available exclusively in the Staging environment.
      </div>
    );
  }

  const latest = data.entries[0] || null;
  const chronological = [...(data.entries || [])].reverse();

  const handleSelectTemplate = (key) => {
    setTplKey(key);
    setPromptFields({ ...PROMPT_TEMPLATES[key] });
  };

  const generatedPrompt = [
    `[TYPE: ${PROMPT_TEMPLATES[tplKey].label}]`,
    `MODULE: ${promptFields.module || '(specify module)'}`,
    `GOAL: ${promptFields.goal || '(specify goal)'}`,
    '',
    `CURRENT BEHAVIOR:\n${promptFields.current || '(describe what happens today)'}`,
    '',
    `EXPECTED BEHAVIOR:\n${promptFields.expected || '(describe exact expected behavior)'}`,
    '',
    `RULES & GUARDRAILS:\n${promptFields.rules}`,
    '',
    `VERIFICATION / NEVER BREAK TWICE:\n${promptFields.tests}`,
  ].join('\n');

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(generatedPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleSaveReply = async (entryId) => {
    const draft = replyDrafts[entryId] || {};
    setSavingReplyId(entryId);
    try {
      const res = await fetch(`${API_BASE}/api/antigravity-feedback/${entryId}/reply`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_reply: draft.user_reply || '',
          user_rating: draft.user_rating || null,
          standing_rules: draft.standing_rules || '',
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setData((prev) => ({
          ...prev,
          entries: prev.entries.map((e) => (e.id === entryId ? updated : e)),
        }));
        setSavedNotice('Your feedback & standing rules were saved to Staging DB!');
        setTimeout(() => setSavedNotice(null), 3000);
      }
    } catch (err) {
      console.error('Save reply failed:', err);
    } finally {
      setSavingReplyId(null);
    }
  };

  const renderPillarBar = (label, value, color) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600 }}>
        <span style={{ color: 'var(--text-primary)' }}>{label}</span>
        <span style={{ color, fontFamily: 'monospace', fontWeight: 800 }}>{value}%</span>
      </div>
      <div style={{ height: '8px', background: 'var(--bg-secondary)', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--border)' }}>
        <div style={{ width: `${Math.min(100, Math.max(0, value))}%`, height: '100%', background: color, transition: 'width 0.3s ease' }} />
      </div>
    </div>
  );

  return (
    <div style={{ padding: '20px 24px', maxWidth: '1320px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* HEADER */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.14) 0%, rgba(59, 130, 246, 0.08) 100%)',
        border: '1px solid rgba(139, 92, 246, 0.35)',
        borderRadius: '12px',
        padding: '18px 22px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{
              background: '#7c3aed',
              color: '#fff',
              fontSize: '10px',
              fontWeight: 800,
              padding: '2px 8px',
              borderRadius: '999px',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}>
              STAGING ONLY · AI COMMAND CENTER
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={20} color="#8b5cf6" /> ANTIGRAVITY FEEDBACK & 10X LEVERAGE HUB
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            Unfiltered AI ↔ Human feedback, % potential utilized vs wasted, 10X Prompt Builder, and codebase regression health.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '10px 16px', textAlign: 'center' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Potential Used</div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: '#10b981', fontFamily: 'monospace' }}>{data.latest_score}%</div>
          </div>
          <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '10px 16px', textAlign: 'center' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Potential Wasted</div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: '#f59e0b', fontFamily: 'monospace' }}>{data.latest_wasted}%</div>
          </div>
        </div>
      </div>

      {savedNotice && (
        <div style={{
          background: 'rgba(16, 185, 129, 0.12)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          color: '#059669',
          padding: '10px 14px',
          borderRadius: '8px',
          fontSize: '12.5px',
          fontWeight: 600,
        }}>
          ✓ {savedNotice}
        </div>
      )}

      {/* SUB-TABS */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
        {[
          { id: 'scoreboard', label: '📊 Scoreboard & Trend', icon: Activity },
          { id: 'journal', label: '💬 Honest AI ↔ Human Journal', icon: MessageSquare },
          { id: 'prompt_builder', label: '⚡ 10X Prompt Builder', icon: Sparkles },
          { id: 'health', label: '🛡️ Codebase Health & Regression Guards', icon: ShieldCheck },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`btn btn-sm ${activeTab === t.id ? 'btn-primary' : 'btn-ghost'}`}
            style={{
              fontWeight: 700,
              fontSize: '12px',
              background: activeTab === t.id ? '#7c3aed' : 'var(--bg-secondary)',
              color: activeTab === t.id ? '#fff' : 'var(--text-primary)',
              border: '1px solid var(--border)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading Staging AI telemetry...</div>
      ) : (
        <>
          {/* TAB 1: SCOREBOARD */}
          {activeTab === 'scoreboard' && latest && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
              <div className="card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <TrendingUp size={16} color="#8b5cf6" /> Current 4-Pillar Utilization ({latest.session_date})
                </h3>
                {renderPillarBar('1. Prompt Clarity & Structure', latest.prompt_clarity_score, '#3b82f6')}
                {renderPillarBar('2. Architecture vs Quick Patch', latest.architecture_score, '#8b5cf6')}
                {renderPillarBar('3. Automated Test Verification', latest.verification_score, '#10b981')}
                {renderPillarBar('4. Design-First Before Coding', latest.design_first_score, '#f59e0b')}
              </div>

              <div className="card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 800 }}>Session-by-Session Progress</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {chronological.map((item) => (
                    <div key={item.id} style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700 }}>{item.title}</span>
                        <span style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 800, color: '#10b981' }}>
                          {item.overall_score}% used
                        </span>
                      </div>
                      <div style={{ height: '6px', background: 'var(--bg-primary)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${item.overall_score}%`, height: '100%', background: 'linear-gradient(90deg, #8b5cf6, #10b981)' }} />
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {item.session_date} · Wasted: {item.wasted_pct}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TWO-WAY JOURNAL */}
          {activeTab === 'journal' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {data.entries.map((entry) => {
                const draft = replyDrafts[entry.id] || { user_reply: '', user_rating: 0, standing_rules: '' };
                return (
                  <div key={entry.id} className="card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', borderLeft: '4px solid #8b5cf6' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#8b5cf6', fontFamily: 'monospace' }}>
                          {entry.session_date} {entry.commit_sha ? `· ${entry.commit_sha}` : ''}
                        </div>
                        <h3 style={{ margin: '2px 0 0 0', fontSize: '16px', fontWeight: 800 }}>{entry.title}</h3>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.14)', color: '#059669', fontWeight: 800 }}>
                          {entry.overall_score}% Potential Used
                        </span>
                        <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.14)', color: '#b45309', fontWeight: 800 }}>
                          {entry.wasted_pct}% Wasted
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                      <div style={{ background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '8px', padding: '12px' }}>
                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#059669', marginBottom: '6px', textTransform: 'uppercase' }}>
                          ✓ What Worked Well
                        </div>
                        <div style={{ fontSize: '12px', whiteSpace: 'pre-line', lineHeight: 1.5 }}>{entry.what_worked}</div>
                      </div>

                      <div style={{ background: 'rgba(245, 158, 11, 0.07)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '8px', padding: '12px' }}>
                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#b45309', marginBottom: '6px', textTransform: 'uppercase' }}>
                          ⚠️ Where You Limited AI Potential
                        </div>
                        <div style={{ fontSize: '12px', whiteSpace: 'pre-line', lineHeight: 1.5 }}>{entry.where_user_limited_ai}</div>
                      </div>

                      <div style={{ background: 'rgba(239, 68, 68, 0.06)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '8px', padding: '12px' }}>
                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#dc2626', marginBottom: '6px', textTransform: 'uppercase' }}>
                          🔍 Where AI Missed / Needs Accountability
                        </div>
                        <div style={{ fontSize: '12px', whiteSpace: 'pre-line', lineHeight: 1.5 }}>{entry.where_ai_failed}</div>
                      </div>
                    </div>

                    {entry.next_recommendation && (
                      <div style={{ background: 'rgba(59, 130, 246, 0.07)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '8px', padding: '10px 12px', fontSize: '12px', whiteSpace: 'pre-line' }}>
                        <strong style={{ color: '#2563eb' }}>💡 Next High-Leverage Move:</strong>{'\n'}{entry.next_recommendation}
                      </div>
                    )}

                    {/* USER TWO-WAY REPLY */}
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          Your Reply & Feedback to Antigravity AI:
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginRight: '4px' }}>Session Rating:</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReplyDrafts((prev) => ({
                                ...prev,
                                [entry.id]: { ...draft, user_rating: star },
                              }))}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
                              title={`Rate ${star}/5`}
                            >
                              <Star
                                size={16}
                                fill={(draft.user_rating || 0) >= star ? '#f59e0b' : 'none'}
                                color={(draft.user_rating || 0) >= star ? '#f59e0b' : 'var(--text-tertiary)'}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <textarea
                        className="form-control"
                        rows={2}
                        placeholder="Write honest feedback back to AI (what felt slow, confusing, overcomplicated, or great)..."
                        value={draft.user_reply}
                        onChange={(e) => setReplyDrafts((prev) => ({
                          ...prev,
                          [entry.id]: { ...draft, user_reply: e.target.value },
                        }))}
                        style={{ fontSize: '12px' }}
                      />

                      <textarea
                        className="form-control"
                        rows={2}
                        placeholder="Pinned Standing Rules for future sessions..."
                        value={draft.standing_rules}
                        onChange={(e) => setReplyDrafts((prev) => ({
                          ...prev,
                          [entry.id]: { ...draft, standing_rules: e.target.value },
                        }))}
                        style={{ fontSize: '11.5px', fontFamily: 'monospace' }}
                      />

                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={savingReplyId === entry.id}
                          onClick={() => handleSaveReply(entry.id)}
                          style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#7c3aed', border: 'none' }}
                        >
                          <Send size={13} /> {savingReplyId === entry.id ? 'Saving...' : 'Save My Feedback'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: 10X PROMPT BUILDER */}
          {activeTab === 'prompt_builder' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 800 }}>1. Fill Structured Spec</h3>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {Object.entries(PROMPT_TEMPLATES).map(([k, v]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => handleSelectTemplate(k)}
                        className={`btn btn-xs ${tplKey === k ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ fontSize: '11px' }}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>Module</label>
                  <input
                    className="form-control"
                    value={promptFields.module}
                    onChange={(e) => setPromptFields((p) => ({ ...p, module: e.target.value }))}
                    placeholder="e.g. Orders / Sub-Orders / Takeoff"
                    style={{ fontSize: '12px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>Goal (1 clear sentence)</label>
                  <input
                    className="form-control"
                    value={promptFields.goal}
                    onChange={(e) => setPromptFields((p) => ({ ...p, goal: e.target.value }))}
                    placeholder="What outcome do we want?"
                    style={{ fontSize: '12px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>Current Behavior</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={promptFields.current}
                    onChange={(e) => setPromptFields((p) => ({ ...p, current: e.target.value }))}
                    placeholder="What happens right now (include PO/error/screenshot notes)?"
                    style={{ fontSize: '12px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>Expected Behavior</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={promptFields.expected}
                    onChange={(e) => setPromptFields((p) => ({ ...p, expected: e.target.value }))}
                    placeholder="Exactly how should it work?"
                    style={{ fontSize: '12px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>Rules & Guardrails</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={promptFields.rules}
                    onChange={(e) => setPromptFields((p) => ({ ...p, rules: e.target.value }))}
                    style={{ fontSize: '11.5px' }}
                  />
                </div>
              </div>

              <div className="card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 800 }}>2. Generated 10X Prompt</h3>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleCopyPrompt}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', background: copiedPrompt ? '#10b981' : '#7c3aed', border: 'none' }}
                  >
                    {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
                    {copiedPrompt ? 'Copied!' : 'Copy 10X Prompt'}
                  </button>
                </div>
                <pre style={{
                  flex: 1,
                  margin: 0,
                  padding: '14px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  lineHeight: 1.55,
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'monospace',
                  color: 'var(--text-primary)',
                }}>
                  {generatedPrompt}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 4: CODEBASE HEALTH & REGRESSION GUARDS */}
          {activeTab === 'health' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Code2 size={16} color="#8b5cf6" /> Monolith Refactoring Debt (Live File Line Counts)
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
                  {(data.codebase_health || []).map((f) => {
                    const color = f.status === 'healthy' ? '#10b981' : f.status === 'warning' ? '#f59e0b' : '#ef4444';
                    return (
                      <div key={f.path} style={{
                        background: 'var(--bg-secondary)',
                        border: `1px solid ${color}44`,
                        borderRadius: '8px',
                        padding: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 800, fontSize: '13px', fontFamily: 'monospace' }}>{f.name}</span>
                          <span style={{ fontSize: '11px', fontWeight: 800, color, textTransform: 'uppercase' }}>{f.status}</span>
                        </div>
                        <div style={{ fontSize: '20px', fontWeight: 900, color, fontFamily: 'monospace' }}>
                          {f.lines.toLocaleString()} lines
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Target: &lt; {f.target} lines
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={16} color="#10b981" /> "Never Break Twice" Automated Regression Registry
                </h3>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table" style={{ width: '100%', fontSize: '12px' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '90px' }}>ID</th>
                        <th>Past Bug</th>
                        <th>Automated Guard</th>
                        <th style={{ width: '100px', textAlign: 'center' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.regression_registry || []).map((r) => (
                        <tr key={r.id}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#8b5cf6' }}>{r.id}</td>
                          <td style={{ fontWeight: 600 }}>{r.bug}</td>
                          <td style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-secondary)' }}>{r.guard}</td>
                          <td style={{ textAlign: 'center' }}>
                            <span style={{
                              background: 'rgba(16, 185, 129, 0.14)',
                              color: '#059669',
                              fontWeight: 700,
                              fontSize: '11px',
                              padding: '2px 8px',
                              borderRadius: '999px',
                            }}>
                              ✓ {r.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
