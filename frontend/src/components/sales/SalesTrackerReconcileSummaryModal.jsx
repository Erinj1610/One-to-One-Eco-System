import React from 'react';

export default function SalesTrackerReconcileSummaryModal({
  executeBulkImportSync, reconcileSummary, setPendingImportData, setReconcileSummary,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1300, animation: 'fadeIn 0.2s ease', padding: '20px'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '650px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', background: 'var(--bg-primary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '24px' }}>📋</span>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Reconciliation Import Summary Preview</h3>
                <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-secondary)' }}>Review parsed contents before committing overwrite to the database</p>
              </div>
            </div>
            
            <div style={{ padding: '24px', maxHeight: '55vh', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div style={{ padding: '16px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-info)' }}>{reconcileSummary.totalRows}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px' }}>Ledger Rows Parsed</div>
                </div>
                <div style={{ padding: '16px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-success)' }}>{reconcileSummary.totalOrders}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px' }}>Total Orders To Overwrite</div>
                </div>
              </div>

              <div style={{ marginBottom: '10px', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Target Project Breakdown:
              </div>

              <div style={{ border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
                <table className="table" style={{ margin: 0, width: '100%', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-primary)' }}>
                      <th style={{ padding: '10px 16px', textAlign: 'left' }}>Project Name</th>
                      <th style={{ padding: '10px 16px', textAlign: 'right', width: '150px' }}>Orders Overwritten</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reconcileSummary.projectsList.map((p, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '10px 16px', fontWeight: 500 }}>{p.name}</td>
                        <td style={{ padding: '10px 16px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-info)' }}>{p.ordersCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', display: 'flex', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>⚠️</span>
                <p style={{ margin: 0, fontSize: '11.5px', color: 'var(--text-danger)', lineHeight: 1.4 }}>
                  <strong>Important Note:</strong> This operation will perform a clean, transactional overwrite on all matching Order IDs listed above. This matches your spreadsheet data and cannot be undone.
                </p>
              </div>
            </div>

            <div style={{ padding: '16px 24px', background: 'var(--bg-primary)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                type="button" 
                className="btn btn-ghost" 
                onClick={() => {
                  setReconcileSummary(null);
                  setPendingImportData(null);
                }}
              >
                Cancel Import
              </button>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={executeBulkImportSync}
              >
                Confirm & Overwrite Database
              </button>
            </div>
          </div>
        </div>
  );
}
