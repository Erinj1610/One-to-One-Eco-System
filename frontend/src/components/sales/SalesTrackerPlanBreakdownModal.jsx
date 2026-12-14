import React from 'react';

export default function SalesTrackerPlanBreakdownModal({
  planBreakdownModalItem, setPlanBreakdownModalItem,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          paddingTop: '6vh', overflowY: 'auto',
          zIndex: 1200, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '580px', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-secondary)', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)', padding: '14px 20px', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div className="card-title" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📐 Plan Code & Location Breakdown</span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px', fontFamily: 'monospace' }}>
                  1:1 Code: <strong style={{ color: 'var(--text-primary)' }}>{planBreakdownModalItem.oneOneCode || '—'}</strong> │ Item: <strong style={{ color: 'var(--text-info)' }}>{planBreakdownModalItem.code || 'CUSTOM'}</strong>
                </div>
              </div>
              <button type="button" className="btn btn-ghost" style={{ padding: '4px 8px' }} onClick={() => setPlanBreakdownModalItem(null)}>✕</button>
            </div>
            
            <div style={{ padding: '16px 20px', maxHeight: '60vh', overflowY: 'auto' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '14px', lineHeight: 1.4 }}>
                {planBreakdownModalItem.description}
              </div>
              
              <table className="table" style={{ width: '100%', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border)' }}>
                    <th style={{ textAlign: 'left', padding: '8px 10px', width: '90px' }}>Plan Code</th>
                    <th style={{ textAlign: 'center', padding: '8px 10px', width: '60px' }}>Qty</th>
                    <th style={{ textAlign: 'left', padding: '8px 10px' }}>Area / Room</th>
                    <th style={{ textAlign: 'left', padding: '8px 10px', width: '90px' }}>Floor</th>
                  </tr>
                </thead>
                <tbody>
                  {(planBreakdownModalItem.planBreakdown || []).map((pb, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 10px' }}>
                        <span style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          color: 'var(--text-info)',
                          background: 'rgba(59, 130, 246, 0.1)',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '11px'
                        }}>
                          {pb.type || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, fontSize: '12px' }}>
                        {pb.qty}
                      </td>
                      <td style={{ padding: '8px 10px', color: 'var(--text-primary)', fontWeight: 500 }}>
                        {pb.area || '—'}
                      </td>
                      <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>
                        {pb.floor || 'Ground'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: 'var(--bg-primary)', fontWeight: 700, borderTop: '2px solid var(--border-strong)' }}>
                    <td style={{ padding: '10px' }}>Total Units:</td>
                    <td style={{ padding: '10px', textAlign: 'center', color: 'var(--text-success)', fontSize: '13px' }}>
                      {planBreakdownModalItem.qty}
                    </td>
                    <td colSpan={2} style={{ padding: '10px', color: 'var(--text-secondary)', fontSize: '11px' }}>
                      Across {(planBreakdownModalItem.planBreakdown || []).length} specification entries
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', background: 'var(--bg-primary)' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setPlanBreakdownModalItem(null)}>Close</button>
            </div>
          </div>
        </div>
  );
}
