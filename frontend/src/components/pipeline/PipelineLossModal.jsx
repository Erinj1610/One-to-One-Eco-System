import React from 'react';
import { Ban } from 'lucide-react';

export default function PipelineLossModal({
  handleConfirmLoss, lossModalLead, lossNotes, lossReason, setLossModalLead, setLossNotes, setLossReason, triggerToast,
}) {
  return (
        <div className="modal-bg active" style={{ zIndex: 10000 }}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <div className="modal-head" style={{ background: '#fee2e2', borderBottom: '1px solid #fca5a5' }}>
              <div className="modal-title" style={{ color: 'var(--text-danger)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Ban size={16} /> Mandatory Loss Reason capture
              </div>
            </div>
            
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                Please capture the primary reason why deal <strong>"{lossModalLead.lead.title}"</strong> is marked lost. This is required for company statistical tracking.
              </div>
              
              <div className="form-row" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 600 }}>Primary Reason *</label>
                <select 
                  className="form-control"
                  value={lossReason}
                  onChange={e => setLossReason(e.target.value)}
                >
                  <option>Price Too High</option>
                  <option>Competitor</option>
                  <option>Ghosted</option>
                  <option>Timing/Budget Paused</option>
                  <option>Outside Scope</option>
                  <option>Other</option>
                </select>
              </div>

              <div className="form-row" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 600 }}>Explanatory Notes (Optional)</label>
                <textarea 
                  className="form-control" 
                  placeholder="e.g. competitor quoted 20% lower on design fees"
                  style={{ height: '60px', resize: 'none', fontSize: '11.5px' }}
                  value={lossNotes}
                  onChange={e => setLossNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '0.5px solid var(--border)' }}>
              <button 
                className="btn btn-ghost" 
                onClick={() => {
                  setLossModalLead(null);
                  triggerToast('❌ Lost conversion aborted. Lead restored.');
                }}
              >
                Cancel Move
              </button>
              <button className="btn btn-danger" onClick={handleConfirmLoss}>
                Confirm Loss Reason
              </button>
            </div>
          </div>
        </div>
  );
}
