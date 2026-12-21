import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, Circle, Edit3, Plus, Save, Trash2, Loader2, User, Calendar } from 'lucide-react';
import { API_BASE } from '../../api_config';

export default function DesignStagesPanel({ feeRef, projectKey, onStatusUpdated }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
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
        setCurrentStage(p.current_stage || json.stages?.[0]?.id || '');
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

  const handleSaveProgress = async (nextStageOverride = null, nextStatus = null) => {
    if (!feeRef) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/design-workflow/fee/${encodeURIComponent(feeRef)}/progress`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_stage: nextStageOverride || currentStage,
          designer_name: designerName,
          target_date: targetDate,
          client_signed_off: clientSignedOff,
          completed_deliverables: completedDeliverables,
          notes,
          ...(nextStatus ? { status: nextStatus } : {}),
        }),
      });
      if (res.ok) {
        await loadData();
        if (onStatusUpdated) onStatusUpdated();
      }
    } catch (err) {
      console.error('Save design progress error:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStagesConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/design-workflow/stages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stages: draftStages }),
      });
      if (res.ok) {
        setEditingStages(false);
        await loadData();
      }
    } catch (err) {
      console.error('Save custom stages failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const toggleDeliverable = (label) => {
    setCompletedDeliverables((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  if (loading && !data) {
    return <div style={{ padding: '24px', color: 'var(--text-secondary)', fontSize: '13px' }}>Loading design stages...</div>;
  }

  const stages = data?.stages || [];
  const activeStageObj = stages.find((s) => s.id === currentStage) || stages[0];
  const currentIdx = stages.findIndex((s) => s.id === currentStage);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Stage Stepper Card */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>Design Process Stages</div>
            <div style={{ fontSize: '12px', color: '#64748b' }}>
              Status: <strong>{data?.status || 'Draft'}</strong> · Paid: <strong>R {Number(data?.paid || 0).toLocaleString()}</strong>
              {Number(data?.paid || 0) > 0 && ' (Auto-activated on deposit)'}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-xs btn-ghost"
            onClick={() => setEditingStages((v) => !v)}
            style={{ border: '1px solid var(--border)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            <Edit3 size={12} /> {editingStages ? 'Close Stage Editor' : 'Customize Stages'}
          </button>
        </div>

        {/* Configurable Stage Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {stages.map((st, idx) => {
            const isCurrent = st.id === currentStage;
            const isDone = currentIdx > idx;
            return (
              <React.Fragment key={st.id}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentStage(st.id);
                    handleSaveProgress(st.id);
                  }}
                  style={{
                    padding: '6px 12px', borderRadius: '999px', fontSize: '12px',
                    fontWeight: isCurrent ? 700 : 600, cursor: 'pointer',
                    background: isCurrent ? '#0f172a' : isDone ? 'rgba(16, 185, 129, 0.12)' : '#f8fafc',
                    color: isCurrent ? '#fff' : isDone ? '#047857' : '#475569',
                    border: isCurrent ? '1px solid #0f172a' : isDone ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid #e2e8f0',
                  }}
                >
                  {st.label}
                </button>
                {idx < stages.length - 1 && <span style={{ color: '#cbd5e1' }}>→</span>}
              </React.Fragment>
            );
          })}
        </div>

        {/* Editable Stage Definitions */}
        {editingStages && (
          <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px dashed var(--border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                  placeholder="Stage name..."
                />
                <input
                  type="text"
                  className="form-control"
                  style={{ width: '150px' }}
                  value={ds.owner || ''}
                  onChange={(e) => {
                    const next = [...draftStages];
                    next[i] = { ...next[i], owner: e.target.value };
                    setDraftStages(next);
                  }}
                  placeholder="Owner role..."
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
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
              <button
                type="button"
                className="btn btn-xs btn-ghost"
                onClick={() => setDraftStages([...draftStages, { id: `stage_${Date.now()}`, label: `${draftStages.length + 1}. New Stage`, owner: 'Design', deliverables: [] }])}
                style={{ border: '1px solid var(--border)' }}
              >
                <Plus size={12} /> Add Stage
              </button>
              <button type="button" className="btn btn-xs btn-primary" onClick={handleSaveStagesConfig} disabled={saving}>
                <Save size={12} /> Save Stage List
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active Stage Deliverables & Sign-Off */}
      <div className="card" style={{ padding: '16px 20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: '#0f172a' }}>
            Deliverables — {activeStageObj?.label}
          </div>
          {(activeStageObj?.deliverables || []).length === 0 ? (
            <div style={{ fontSize: '12px', color: '#64748b' }}>No deliverables configured for this stage yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {activeStageObj.deliverables.map((deliv) => {
                const done = completedDeliverables.includes(deliv);
                return (
                  <button
                    key={deliv}
                    type="button"
                    onClick={() => toggleDeliverable(deliv)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 10px',
                      borderRadius: '6px', border: '1px solid var(--border)', cursor: 'pointer',
                      background: done ? 'rgba(16, 185, 129, 0.08)' : '#fff', textAlign: 'left', fontSize: '12.5px'
                    }}
                  >
                    {done ? <CheckCircle2 size={15} color="#059669" /> : <Circle size={15} color="#94a3b8" />}
                    <span style={{ textDecoration: done ? 'line-through' : 'none', color: done ? '#047857' : '#0f172a' }}>{deliv}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px', color: '#475569' }}>
                <User size={12} /> Assigned Designer
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Designer name..."
                value={designerName}
                onChange={(e) => setDesignerName(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px', color: '#475569' }}>
                <Calendar size={12} /> Target Milestone Date
              </label>
              <input
                type="date"
                className="form-control"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', padding: '6px 10px', borderRadius: '6px', background: '#f8fafc', border: '1px solid var(--border)' }}>
            <input type="checkbox" checked={clientSignedOff} onChange={(e) => setClientSignedOff(e.target.checked)} />
            Client Sign-Off Received for Current Stage
          </label>

          <textarea
            className="form-control"
            rows={2}
            placeholder="Design revision notes, electrician queries, or site visit notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={saving}
              onClick={() => handleSaveProgress()}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {saving ? <Loader2 size={13} className="spin" /> : <Save size={13} />}
              {saving ? 'Saving...' : 'Save Design Progress'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
