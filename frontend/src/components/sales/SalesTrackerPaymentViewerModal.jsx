import React from 'react';
import { CreditCard } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function SalesTrackerPaymentViewerModal({
  navigate, orderPaidAmount, orderPayments, selectedOrderId, setShowPaymentViewer,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          paddingTop: '5vh', overflowY: 'auto',
          zIndex: 1200, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '600px', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)', padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                💳 Payments Log Viewer - Quotation {selectedOrderId}
              </div>
              <button type="button" className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setShowPaymentViewer(false)}>✕</button>
            </div>
            
            <div style={{ padding: '20px' }}>
              <table className="table" style={{ width: '100%', fontSize: '12.5px', marginBottom: '15px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-primary)' }}>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Receipt #</th>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Date</th>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Payment Type</th>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Reference / Notes</th>
                    <th style={{ textAlign: 'right', padding: '8px', width: '120px' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {orderPayments.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No payments allocated yet for this order.
                      </td>
                    </tr>
                  ) : (
                    orderPayments.map((p, idx) => (
                      <tr key={p.id || idx} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '8px', fontWeight: 700, fontFamily: 'monospace', color: '#3b82f6' }}>
                          {p.receipt_no || p.receiptNo || (p.reference && p.reference.startsWith('RC-') ? p.reference : `RC-00000${idx + 1}`)}
                        </td>
                        <td style={{ padding: '8px' }}>{p.date || '—'}</td>
                        <td style={{ padding: '8px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', background: 'rgba(96, 165, 250, 0.15)', color: 'var(--text-info)' }}>
                            {p.type || 'Deposit Payment'}
                          </span>
                        </td>
                        <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{p.notes || p.reference || '—'}</td>
                        <td style={{ padding: '8px', textAlign: 'right', fontWeight: 'bold', color: 'var(--text-success)', fontFamily: 'monospace' }}>
                          R {formatNum2((Number(p.amount) || 0))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              
              <div style={{ background: 'var(--bg-primary)', borderRadius: '6px', padding: '12px', display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600 }}>
                <span>Total Paid to Date:</span>
                <span style={{ color: 'var(--text-success)', fontFamily: 'monospace' }}>R {formatNum2((Number(orderPaidAmount) || 0))}</span>
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button 
                type="button" 
                className="btn btn-sm btn-outline"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                onClick={() => {
                  setShowPaymentViewer(false);
                  navigate('/payments');
                }}
              >
                <CreditCard size={13} /> Open Payments & Allocations Hub
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setShowPaymentViewer(false)}>Close</button>
            </div>
          </div>
        </div>
  );
}
