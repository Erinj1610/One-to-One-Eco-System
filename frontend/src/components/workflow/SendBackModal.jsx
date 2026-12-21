import React, { useState } from 'react';
import { RotateCcw, X, Loader2, AlertCircle } from 'lucide-react';
import { API_BASE } from '../../api_config';

const DEPARTMENTS = [
  'Design / Takeoff',
  'PM',
  'Stock Check',
  'Purchasing',
  'Warehouse / Receiving',
  'Invoicing',
  'Packing / Logistics',
  'Finance',
];

const REASON_PRESETS = [
  'Spec changed — cancel/amend PO or credit',
  'Missing driver / accessory on spec',
  'Margin below 39% — review pricing',
  'Supplier discontinued / ETA slipped',
  'Short-supplied / damaged GRN',
  'Client requested variation',
  'Missing / unclear info',
];

export default function SendBackModal({
  isOpen,
  onClose,
  poNumber,
  currentStage,
  onSentBack,
}) {
  const [targetDepartment, setTargetDepartment] = useState('PM');
  const [reason, setReason] = useState(REASON_PRESETS[0]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !poNumber) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetDepartment || !reason.trim()) {
      setErrorMsg('Please select a target department and reason.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`${API_BASE}/api/order-workflow/order/${encodeURIComponent(poNumber)}/send-back`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_department: targetDepartment,
          reason: reason.trim(),
          note: note.trim() || undefined,
          from_stage: currentStage || undefined,
          created_by: 'User',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Failed to send order back');
      if (onSentBack) await onSentBack(data);
      setNote('');
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send order back');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(3px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '16px'
    }}>
      <div style={{
        width: '100%', maxWidth: '480px', background: 'var(--bg-primary, #fff)',
        border: '1px solid var(--border, #e2e8f0)', borderRadius: '12px',
        boxShadow: '0 20px 40px rgba(0,0,0,0.2)', overflow: 'hidden'
      }}>
        <div style={{
          padding: '14px 18px', borderBottom: '1px solid var(--border, #e2e8f0)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'var(--bg-secondary, #f8fafc)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '14px' }}>
            <RotateCcw size={16} color="#d97706" />
            <span>Send Back / Flag Order — {poNumber}</span>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {errorMsg && (
            <div style={{
              padding: '8px 10px', borderRadius: '6px', background: '#fef2f2',
              border: '1px solid #fecaca', color: '#991b1b', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px'
            }}>
              <AlertCircle size={14} /> {errorMsg}
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px', color: 'var(--text-secondary)' }}>
              Send Back to Department *
            </label>
            <select
              className="form-control"
              value={targetDepartment}
              onChange={(e) => setTargetDepartment(e.target.value)}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px', color: 'var(--text-secondary)' }}>
              Reason *
            </label>
            <select
              className="form-control"
              value={REASON_PRESETS.includes(reason) ? reason : '__custom__'}
              onChange={(e) => setReason(e.target.value === '__custom__' ? '' : e.target.value)}
              style={{ marginBottom: '6px' }}
            >
              {REASON_PRESETS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
              <option value="__custom__">Other (type custom reason)...</option>
            </select>
            {!REASON_PRESETS.includes(reason) && (
              <input
                type="text"
                className="form-control"
                placeholder="Type reason..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            )}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px', color: 'var(--text-secondary)' }}>
              Details / Action Needed (Optional)
            </label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="e.g. Fitting A2 swapped — cancel PO-1042 and do not pack..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
            <button type="button" className="btn btn-sm btn-ghost" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={loading} style={{ background: '#d97706', borderColor: '#d97706', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {loading ? <Loader2 size={13} className="spin" /> : <RotateCcw size={13} />}
              {loading ? 'Sending Back...' : 'Send Back to Dept'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
