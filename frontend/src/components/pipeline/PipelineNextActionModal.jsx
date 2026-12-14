import React from 'react';
import { CheckSquare } from 'lucide-react';

export default function PipelineNextActionModal({
  handleUpdateNextAction, newNextAction, newNextActionDate, nextActionModal, setNewNextAction, setNewNextActionDate,
}) {
  return (
        <div className="modal-bg active" style={{ zIndex: 10000 }}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div className="modal-head" style={{ background: '#f0fdf4', borderBottom: '1px solid #bbf7d0' }}>
              <div className="modal-title" style={{ color: 'var(--text-success)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckSquare size={16} /> Task Completed! Schedule Next step
              </div>
            </div>
            
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '20px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                You checked off action: <strong>"{nextActionModal.oldAction}"</strong>. 
                <br />
                Leads cannot sit idle. You **must** define your new Next Action and Due Date immediately.
              </div>

              <div className="form-row" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 600 }}>New PM Next Action *</label>
                <input 
                  className="form-control" 
                  placeholder="e.g. Follow up on budget option draft"
                  value={newNextAction}
                  onChange={e => setNewNextAction(e.target.value)}
                />
              </div>

              <div className="form-row" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 600 }}>Next Action Due Date *</label>
                <input 
                  type="date"
                  className="form-control" 
                  value={newNextActionDate}
                  onChange={e => setNewNextActionDate(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '0.5px solid var(--border)' }}>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleUpdateNextAction}>
                Schedule Next Action & Save
              </button>
            </div>
          </div>
        </div>
  );
}
