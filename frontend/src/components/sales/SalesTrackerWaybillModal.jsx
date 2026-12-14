import React from 'react';

export default function SalesTrackerWaybillModal({
  handleDeleteWaybill, setWaybillHistoryModalItem, waybillHistoryModalItem,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          paddingTop: '5vh', overflowY: 'auto',
          zIndex: 1200, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)', padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                📦 Waybill Delivery Log - {waybillHistoryModalItem.code}
              </div>
              <button type="button" className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setWaybillHistoryModalItem(null)}>✕</button>
            </div>
            
            <div style={{ padding: '20px', maxHeight: '60vh', overflowY: 'auto' }}>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '15px' }}>
                {waybillHistoryModalItem.description}
              </p>
              
              <table className="table" style={{ width: '100%', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-primary)' }}>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Waybill / Delivery Note</th>
                    <th style={{ textAlign: 'center', padding: '8px', width: '80px' }}>Qty Del</th>
                    <th style={{ textAlign: 'right', padding: '8px', width: '100px' }}>Date</th>
                    <th style={{ textAlign: 'center', padding: '8px', width: '50px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {waybillHistoryModalItem.deliveryHistory.map((dh, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px', fontWeight: 500 }}><code>{dh.ref}</code></td>
                      <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-danger)' }}>{dh.qty}</td>
                      <td style={{ padding: '8px', textAlign: 'right', color: 'var(--text-secondary)' }}>{dh.date}</td>
                      <td style={{ padding: '8px', textAlign: 'center', display: 'flex', gap: '4px', justifyContent: 'center' }}>
                        <button 
                          type="button" 
                          className="btn btn-xs btn-ghost text-error" 
                          style={{ minHeight: 'unset', height: '24px', padding: '0 6px', color: 'var(--text-danger)' }}
                          onClick={() => handleDeleteWaybill(waybillHistoryModalItem, dh.ref, dh.date)}
                          title="Delete Waybill Log"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}

                </tbody>
              </table>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => setWaybillHistoryModalItem(null)}>Close</button>
            </div>
          </div>
        </div>
  );
}
