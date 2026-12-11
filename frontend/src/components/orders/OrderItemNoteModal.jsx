import React from 'react';

export default function OrderItemNoteModal({
  activeItemNoteModal, handleUpdateSpreadsheetCell, setActiveItemNoteModal,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1300
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '520px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 8px 30px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 700 }}>
                <span>📝 Item Notes</span>
                <span style={{ fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '12px' }}>[{activeItemNoteModal.code}]</span>
              </div>
              <button 
                type="button" 
                className="btn btn-ghost" 
                style={{ padding: '4px' }} 
                onClick={() => setActiveItemNoteModal(null)}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: '6px' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Description: </span>
                {activeItemNoteModal.description || 'No description'}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Specific Item Instructions & Notes
                </label>
                <textarea
                  className="form-control"
                  rows={4}
                  autoFocus
                  placeholder="Leave specific instructions for this fixture (e.g. cut length, custom driver specs, special mounting, client requirements)..."
                  value={activeItemNoteModal.notes}
                  onChange={e => setActiveItemNoteModal(prev => ({ ...prev, notes: e.target.value }))}
                  style={{
                    width: '100%',
                    fontSize: '12.5px',
                    lineHeight: '1.5',
                    padding: '8px 10px',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    color: 'var(--text-primary)'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 18px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
              {activeItemNoteModal.notes ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--text-danger)', fontSize: '11.5px' }}
                  onClick={() => {
                    handleUpdateSpreadsheetCell(activeItemNoteModal.itemId, 'notes', '');
                    setActiveItemNoteModal(null);
                  }}
                >
                  Clear Note
                </button>
              ) : <div />}
              
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveItemNoteModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    handleUpdateSpreadsheetCell(activeItemNoteModal.itemId, 'notes', activeItemNoteModal.notes);
                    setActiveItemNoteModal(null);
                  }}
                >
                  Save Note
                </button>
              </div>
            </div>
          </div>
        </div>
  );
}
