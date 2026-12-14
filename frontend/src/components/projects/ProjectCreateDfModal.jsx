import React from 'react';

export default function ProjectCreateDfModal({
  handleCreateDesignFee, newDfForm, setNewDfForm, setShowCreateDfModal,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px', overflow: 'hidden' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">Add Design Fee sub-project</div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setShowCreateDfModal(false)}>✕</button>
            </div>
            
            <form onSubmit={handleCreateDesignFee}>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Fee Proposal Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Guest House design, Phase 2 Lighting"
                    value={newDfForm.name} 
                    onChange={e => setNewDfForm({...newDfForm, name: e.target.value})}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white', fontSize: '13px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Sqm Area (m²)</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 500"
                    value={newDfForm.sqm} 
                    onChange={e => setNewDfForm({...newDfForm, sqm: e.target.value})}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white', fontSize: '13px' }}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn" onClick={() => setShowCreateDfModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Fee</button>
              </div>
            </form>
          </div>
        </div>
  );
}
