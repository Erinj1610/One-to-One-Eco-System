import React, { useState, useEffect, useCallback } from 'react';
import { RotateCcw, CheckCircle2, AlertTriangle, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { API_BASE } from '../../api_config';
import SendBackModal from './SendBackModal';

export default function OrderProcessStepper({ poNumber, refreshTrigger }) {
  const [wf, setWf] = useState(null);
  const [showSendBack, setShowSendBack] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);

  const loadWorkflow = useCallback(async () => {
    if (!poNumber) return;
    try {
      const res = await fetch(`${API_BASE}/api/order-workflow/order/${encodeURIComponent(poNumber)}`);
      if (res.ok) {
        const data = await res.json();
        setWf(data);
      }
    } catch (err) {
      console.warn('OrderProcessStepper load error:', err);
    }
  }, [poNumber]);

  useEffect(() => {
    loadWorkflow();
  }, [loadWorkflow, refreshTrigger]);

  const handleResolve = async (eventId) => {
    const note = window.prompt('Resolution note (optional):', 'Actioned and cleared.') ?? '';
    setResolvingId(eventId);
    try {
      const res = await fetch(`${API_BASE}/api/order-workflow/events/${eventId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolved_by: 'User', resolution_note: note }),
      });
      if (res.ok) {
        await loadWorkflow();
      }
    } catch (err) {
      console.error('Resolve workflow event failed:', err);
    } finally {
      setResolvingId(null);
    }
  };

  if (!wf) return null;

  const stages = wf.stages || [];
  const currentIdx = stages.findIndex((s) => s.id === wf.current_stage);
  const openAlerts = wf.open_alerts || [];
  const timeline = wf.timeline || [];
  const om = wf.ongoing_metrics || {};

  return (
    <div style={{
      background: 'var(--bg-primary, #fff)',
      border: '1px solid var(--border, #e2e8f0)',
      borderRadius: '10px',
      padding: '10px 14px',
      marginBottom: '12px',
    }}>
      {/* Top row: 8-Stage Stepper + Send Back & Timeline buttons */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', flex: 1 }}>
          {stages.map((st, idx) => {
            const isCurrent = st.id === wf.current_stage;
            const isDone = currentIdx > idx || wf.is_complete;
            return (
              <React.Fragment key={st.id}>
                <div
                  title={`Owner: ${st.dept}`}
                  style={{
                    padding: '3px 8px',
                    borderRadius: '999px',
                    fontSize: '10.5px',
                    fontWeight: isCurrent ? 700 : 600,
                    background: isCurrent
                      ? '#0f172a'
                      : isDone
                        ? 'rgba(16, 185, 129, 0.12)'
                        : 'var(--bg-secondary, #f8fafc)',
                    color: isCurrent
                      ? '#ffffff'
                      : isDone
                        ? '#047857'
                        : 'var(--text-tertiary, #64748b)',
                    border: isCurrent
                      ? '1px solid #0f172a'
                      : isDone
                        ? '1px solid rgba(16, 185, 129, 0.3)'
                        : '1px solid var(--border, #e2e8f0)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {idx + 1}. {st.label}
                </div>
                {idx < stages.length - 1 && (
                  <span style={{ color: '#cbd5e1', fontSize: '11px' }}>→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {timeline.length > 0 && (
            <button
              type="button"
              className="btn btn-xs btn-ghost"
              onClick={() => setShowTimeline((v) => !v)}
              style={{ fontSize: '11px', border: '1px solid var(--border)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Clock size={12} /> Timeline ({timeline.length})
              {showTimeline ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
          )}
          <button
            type="button"
            className="btn btn-xs btn-ghost"
            onClick={() => setShowSendBack(true)}
            style={{
              fontSize: '11px', fontWeight: 700,
              border: '1px solid rgba(217, 119, 6, 0.45)',
              background: 'rgba(245, 158, 11, 0.1)',
              color: '#b45309',
              display: 'inline-flex', alignItems: 'center', gap: '4px',
            }}
          >
            <RotateCcw size={12} /> Send Back
          </button>
        </div>
      </div>

      {/* 5 Separate Ongoing Parallel Pills (PO Ordered, Received, Picked, Invoiced, Delivered) */}
      {wf.is_ongoing && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap',
          marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed var(--border, #e2e8f0)',
          fontSize: '11px',
        }}>
          <span style={{ fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.4px', fontSize: '10px' }}>
            Live Fulfillment:
          </span>
          {[
            { label: 'PO Ordered', val: om.po_ordered_pct ?? 0, color: '#2563eb' },
            { label: 'Received (GRN)', val: om.received_pct ?? 0, color: '#059669' },
            { label: 'Picked / On Hand', val: om.picked_pct ?? 0, color: '#7c3aed' },
            { label: 'Invoiced', val: om.invoiced_pct ?? 0, color: '#d97706' },
            { label: 'Delivered', val: om.delivered_pct ?? 0, color: '#0f172a' },
          ].map((p) => (
            <span
              key={p.label}
              style={{
                padding: '2px 8px',
                borderRadius: '6px',
                background: 'var(--bg-secondary, #f8fafc)',
                border: '1px solid var(--border, #e2e8f0)',
                fontWeight: 600,
                color: 'var(--text-secondary)',
              }}
            >
              {p.label}: <strong style={{ color: p.color }}>{p.val}%</strong>
            </span>
          ))}
        </div>
      )}

      {/* Open Send-Backs & Spec-Change Alerts Banner */}
      {openAlerts.length > 0 && (
        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {openAlerts.map((al) => (
            <div
              key={al.id}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap',
                padding: '7px 10px', borderRadius: '7px',
                background: al.event_type === 'SPEC_CHANGE_ALERT' ? '#fef2f2' : '#fffbeb',
                border: al.event_type === 'SPEC_CHANGE_ALERT' ? '1px solid #fecaca' : '1px solid #fde68a',
                fontSize: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                <AlertTriangle size={15} color={al.event_type === 'SPEC_CHANGE_ALERT' ? '#dc2626' : '#d97706'} />
                <div>
                  <span style={{
                    fontWeight: 700,
                    color: al.event_type === 'SPEC_CHANGE_ALERT' ? '#991b1b' : '#92400e',
                  }}>
                    [{al.target_department}] {al.reason}
                  </span>
                  {al.note && (
                    <span style={{ color: '#475569', marginLeft: '6px' }}>— {al.note}</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-xs"
                disabled={resolvingId === al.id}
                onClick={() => handleResolve(al.id)}
                style={{
                  background: '#059669', color: '#fff', border: 'none',
                  fontSize: '11px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px',
                }}
              >
                <CheckCircle2 size={12} /> {resolvingId === al.id ? 'Resolving...' : 'Mark Resolved'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Collapsible Workflow Timeline */}
      {showTimeline && timeline.length > 0 && (
        <div style={{
          marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border, #e2e8f0)',
          maxHeight: '160px', overflowY: 'auto', fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '4px'
        }}>
          {timeline.map((ev) => (
            <div key={ev.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', color: 'var(--text-secondary)' }}>
              <span>
                <strong>{ev.event_type}</strong> · [{ev.target_department || 'Flow'}] {ev.reason}
                {ev.note ? ` — ${ev.note}` : ''}
              </span>
              <span style={{ whiteSpace: 'nowrap', color: 'var(--text-tertiary)', fontSize: '10.5px' }}>
                {ev.status} · {ev.created_at ? new Date(ev.created_at).toLocaleString() : ''}
              </span>
            </div>
          ))}
        </div>
      )}

      <SendBackModal
        isOpen={showSendBack}
        onClose={() => setShowSendBack(false)}
        poNumber={poNumber}
        currentStage={wf.current_stage}
        onSentBack={loadWorkflow}
      />
    </div>
  );
}
