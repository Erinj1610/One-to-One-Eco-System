import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CheckCircle2, Circle, ChevronDown, ChevronRight, ArrowRight,
  Settings, Plus, Trash2, Save, User, Calendar, Check
} from 'lucide-react';
import { API_BASE } from '../../api_config';
import { useStore } from '../../context/StoreContext';

export default function DesignStagesPanel({ feeRef, onStatusUpdated }) {
  const { projectManagers } = useStore();
  const teamOptions = useMemo(() => {
    if (!Array.isArray(projectManagers)) return [];
    return projectManagers.map((pm) => (typeof pm === 'string' ? pm : pm?.name || pm?.email)).filter(Boolean);
  }, [projectManagers]);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [expandedStageId, setExpandedStageId] = useState(null);
  const [editingStages, setEditingStages] = useState(false);
  const [draftStages, setDraftStages] = useState([]);

  const [currentStage, setCurrentStage] = useState('');
  const [designerName, setDesignerName] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [clientSignedOff, setClientSignedOff] = useState(false);
  const [completedDeliverables, setCompletedDeliverables] = useState([]);
  const [notes, setNotes] = useState('');

  const loadData = useCallback(async () => {
    if (!feeRef) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/design-workflow/fee/${encodeURIComponent(feeRef)}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
        const p = json.progress || {};
        const stId = p.current_stage || json.stages?.[0]?.id || '';
        setCurrentStage(stId);
        setExpandedStageId(stId);
        setDesignerName(p.designer_name || '');
        setTargetDate(p.target_date || '');
        setClientSignedOff(Boolean(p.client_signed_off));
        setCompletedDeliverables(Array.isArray(p.completed_deliverables) ? p.completed_deliverables : []);
        setNotes(p.notes || '');
        setDraftStages(json.stages || []);
      }
    } catch (err) {
      console.warn('DesignStagesPanel load error:', err);
    } finally {
      setLoading(false);
    }
  }, [feeRef]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const persistProgress = async (overrides = {}) => {
    if (!feeRef) return;
    setSaveState('saving');
    const payload = {
      current_stage: overrides.current_stage !== undefined ? overrides.current_stage : currentStage,
      designer_name: overrides.designer_name !== undefined ? overrides.designer_name : designerName,
      target_date: overrides.target_date !== undefined ? overrides.target_date : targetDate,
      client_signed_off: overrides.client_signed_off !== undefined ? overrides.client_signed_off : clientSignedOff,
      completed_deliverables: overrides.completed_deliverables !== undefined ? overrides.completed_deliverables : completedDeliverables,
      notes: overrides.notes !== undefined ? overrides.notes : notes,
      ...(overrides.status ? { status: overrides.status } : {}),
    };
    try {
      const res = await fetch(`${API_BASE}/api/design-workflow/fee/${encodeURIComponent(feeRef)}/progress`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Save failed');
      setSaveState('saved');
      setTimeout(() => setSaveState((s) => (s === 'saved' ? 'idle' : s)), 2000);
      if (onStatusUpdated) onStatusUpdated();
    } catch (err) {
      console.error('Save design progress error:', err);
      setSaveState('error');
    }
  };

  const handleToggleDeliverable = (label) => {
    const next = completedDeliverables.includes(label)
      ? completedDeliverables.filter((x) => x !== label)
      : [...completedDeliverables, label];
    setCompletedDeliverables(next);
    persistProgress({ completed_deliverables: next });
  };

  const handleAdvanceStage = () => {
    const stages = data?.stages || [];
    const idx = stages.findIndex((s) => s.id === currentStage);
    const curStageObj = stages[idx];
    // Auto-check all deliverables of current stage when completing it
    let nextDelivs = [...completedDeliverables];
    if (curStageObj?.deliverables) {
      curStageObj.deliverables.forEach((d) => {
        if (!nextDelivs.includes(d)) nextDelivs.push(d);
      });
    }
    setCompletedDeliverables(nextDelivs);

    if (idx >= 0 && idx < stages.length - 1) {
      const nextSt = stages[idx + 1];
      setCurrentStage(nextSt.id);
      setExpandedStageId(nextSt.id);
      persistProgress({
        current_stage: nextSt.id,
        completed_deliverables: nextDelivs,
        status: data?.status === 'Draft' ? 'Ongoing' : undefined,
      });
    } else {
      persistProgress({ completed_deliverables: nextDelivs, status: 'Complete' });
    }
  };

  const handleSaveStagesConfig = async () => {
    setSaveState('saving');
    try {
      const res = await fetch(`${API_BASE}/api/design-workflow/stages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stages: draftStages }),
      });
      if (res.ok) {
        setEditingStages(false);
        await loadData();
        setSaveState('saved');
      } else {
        setSaveState('error');
      }
    } catch (err) {
      console.error('Save custom stages failed:', err);
      setSaveState('error');
    }
  };

  if (loading && !data) {
    return <div style={{ padding: '24px', color: 'var(--text-secondary)', fontSize: '13px' }}>Loading design workflow...</div>;
  }

  const stages = data?.stages || [];
  const currentIdx = Math.max(0, stages.findIndex((s) => s.id === currentStage));
  const allDeliverables = stages.flatMap((s) => s.deliverables || []);
  const doneCount = allDeliverables.filter((d) => completedDeliverables.includes(d)).length;
  const pct = allDeliverables.length > 0 ? Math.round((doneCount / allDeliverables.length) * 100) : 0;
  const isLastStage = currentIdx >= stages.length - 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* TOP SUMMARY & CONTROLS */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Overall Progress</div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>
                {doneCount} / {allDeliverables.length} tasks ({pct}%)
              </div>
            </div>
            <div style={{ width: '160px', height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? '#059669' : '#0f172a', transition: 'width 0.2s ease' }} />
            </div>
            {saveState === 'saving' && <span style={{ fontSize: '11.5px', color: '#64748b' }}>Saving...</span>}
            {saveState === 'saved' && <span style={{ fontSize: '11.5px', color: '#059669', fontWeight: 600 }}>✓ Saved</span>}
            {saveState === 'error' && <span style={{ fontSize: '11.5px', color: '#dc2626', fontWeight: 600 }}>Save failed — retry</span>}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={13} color="#64748b" />
              <select
                className="form-control"
                style={{ width: '175px', height: '32px', fontSize: '12px' }}
                value={designerName}
                onChange={(e) => {
                  setDesignerName(e.target.value);
                  persistProgress({ designer_name: e.target.value });
                }}
              >
                <option value="">Assign Designer...</option>
                {teamOptions.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
                {designerName && !teamOptions.includes(designerName) && (
                  <option value={designerName}>{designerName}</option>
                )}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={13} color="#64748b" />
              <input
                type="date"
                className="form-control"
                style={{ width: '140px', height: '32px', fontSize: '12px' }}
                value={targetDate}
                onChange={(e) => {
                  setTargetDate(e.target.value);
                  persistProgress({ target_date: e.target.value });
                }}
              />
            </div>

            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleAdvanceStage}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: isLastStage ? '#059669' : '#0f172a', border: 'none' }}
            >
              {isLastStage ? <Check size={14} /> : <ArrowRight size={14} />}
              {isLastStage ? 'Mark Design Complete' : 'Complete Stage & Next'}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-ghost"
              title="Customize Design Stages"
              onClick={() => setEditingStages((v) => !v)}
              style={{ border: '1px solid var(--border)' }}
            >
              <Settings size={14} />
            </button>
          </div>
        </div>

        {editingStages && (
          <div style={{ paddingTop: '12px', borderTop: '1px dashed var(--border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>Customize Studio Design Stages</div>
            {draftStages.map((ds, i) => (
              <div key={ds.id || i} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="text"
                  className="form-control"
                  value={ds.label}
                  onChange={(e) => {
                    const next = [...draftStages];
                    next[i] = { ...next[i], label: e.target.value };
                    setDraftStages(next);
                  }}
                />
                <input
                  type="text"
                  className="form-control"
                  style={{ width: '140px' }}
                  value={ds.owner || ''}
                  onChange={(e) => {
                    const next = [...draftStages];
                    next[i] = { ...next[i], owner: e.target.value };
                    setDraftStages(next);
                  }}
                  placeholder="Role..."
                />
                <button
                  type="button"
                  className="btn btn-xs btn-ghost"
                  onClick={() => setDraftStages(draftStages.filter((_, idx) => idx !== i))}
                  style={{ color: '#dc2626' }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn-xs btn-ghost"
                onClick={() => setDraftStages([...draftStages, { id: `stage_${Date.now()}`, label: `${draftStages.length + 1}. New Stage`, owner: 'Design', deliverables: [] }])}
                style={{ border: '1px solid var(--border)' }}
              >
                <Plus size={12} /> Add Stage
              </button>
              <button type="button" className="btn btn-xs btn-primary" onClick={handleSaveStagesConfig}>
                <Save size={12} /> Save Stage List
              </button>
            </div>
          </div>
        )}
      </div>

      {/* VERTICAL GUIDED STAGE CARDS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {stages.map((st, idx) => {
          const isCurrent = st.id === currentStage;
          const isCompleted = data?.status === 'Complete' || idx < currentIdx;
          const isExpanded = expandedStageId === st.id;
          const stDelivs = st.deliverables || [];
          const stDone = stDelivs.filter((d) => completedDeliverables.includes(d)).length;

          return (
            <div
              key={st.id}
              className="card"
              style={{
                padding: 0,
                border: isCurrent ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
                overflow: 'hidden',
              }}
            >
              <div
                onClick={() => setExpandedStageId(isExpanded ? null : st.id)}
                style={{
                  padding: '12px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  background: isCurrent ? '#f8fafc' : '#ffffff',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {isExpanded ? <ChevronDown size={15} color="#64748b" /> : <ChevronRight size={15} color="#64748b" />}
                  {isCompleted ? (
                    <CheckCircle2 size={16} color="#059669" />
                  ) : (
                    <Circle size={16} color={isCurrent ? '#0f172a' : '#cbd5e1'} />
                  )}
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{st.label}</span>
                  <span style={{
                    fontSize: '10.5px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px',
                    background: isCompleted ? 'rgba(16, 185, 129, 0.12)' : isCurrent ? '#0f172a' : '#f1f5f9',
                    color: isCompleted ? '#047857' : isCurrent ? '#fff' : '#64748b',
                  }}>
                    {isCompleted ? 'Completed' : isCurrent ? 'In Progress' : 'Upcoming'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', color: '#64748b' }}>
                  <span>{stDone}/{stDelivs.length} done</span>
                  {!isCurrent && (
                    <button
                      type="button"
                      className="btn btn-xs btn-ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentStage(st.id);
                        setExpandedStageId(st.id);
                        persistProgress({ current_stage: st.id });
                      }}
                      style={{ border: '1px solid var(--border)', fontSize: '11px' }}
                    >
                      Set Active
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div style={{ padding: '14px 16px', borderTop: '1px solid #f1f5f9', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', background: '#fff' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '2px' }}>
                      Checklist (click to auto-save)
                    </div>
                    {stDelivs.length === 0 ? (
                      <div style={{ fontSize: '12px', color: '#94a3b8' }}>No tasks configured for this stage.</div>
                    ) : (
                      stDelivs.map((deliv) => {
                        const done = completedDeliverables.includes(deliv);
                        return (
                          <button
                            key={deliv}
                            type="button"
                            onClick={() => handleToggleDeliverable(deliv)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px',
                              borderRadius: '6px', border: '1px solid #e2e8f0', cursor: 'pointer',
                              background: done ? 'rgba(16, 185, 129, 0.08)' : '#f8fafc', textAlign: 'left', fontSize: '12.5px',
                            }}
                          >
                            {done ? <CheckCircle2 size={15} color="#059669" /> : <Circle size={15} color="#94a3b8" />}
                            <span style={{ textDecoration: done ? 'line-through' : 'none', color: done ? '#047857' : '#0f172a' }}>{deliv}</span>
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', padding: '8px 10px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <input
                        type="checkbox"
                        checked={clientSignedOff}
                        onChange={(e) => {
                          setClientSignedOff(e.target.checked);
                          persistProgress({ client_signed_off: e.target.checked });
                        }}
                      />
                      Client Sign-Off Received
                    </label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="Stage notes, client feedback, or electrician queries (auto-saves when you click away)..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      onBlur={() => persistProgress({ notes })}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
