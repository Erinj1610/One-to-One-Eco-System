import React from 'react';
import { Wallet } from 'lucide-react';
import { formatNum2, roundCents } from '../../utils/currency';

export default function ProjectPaymentsTab({
  grandContractValue, grandPaidValue, id, navigate, orders, p, totalDesignPaid, totalDesignVal, totalOrderPaid, totalOrderVal,
}) {
  return (
              <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ background: 'var(--bg-info)', borderRadius: 'var(--radius-md)', padding: '12px 16px', fontSize: '12.5px', color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Wallet size={14} />
                  <span><strong>Project Payments Ledger:</strong> Below is a consolidated log of all payments received across this project's orders. To log new payments, click on an order ref to open its dedicated sync panel.</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: '20px', alignItems: 'start' }}>
                  
                  {/* Payments Table list */}
                  <div className="card" style={{ margin: 0, padding: '16px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '12px', color: 'white' }}>💳 Consolidated Payments Received</div>
                    <div style={{ overflowX: 'auto' }}>
                      <table className="table" style={{ margin: 0, fontSize: '12px', width: '100%' }}>
                        <thead>
                          <tr style={{ textAlign: 'left' }}>
                            <th style={{ padding: '8px' }}>Date</th>
                            <th style={{ padding: '8px' }}>Order/Quote Ref</th>
                            <th style={{ padding: '8px' }}>Order Name</th>
                            <th style={{ padding: '8px' }}>Receipt / Notes</th>
                            <th style={{ padding: '8px', textAlign: 'right' }}>Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            const allPayments = [];
                            orders.forEach(o => {
                              if (o.payments && Array.isArray(o.payments)) {
                                o.payments.forEach(pay => {
                                  allPayments.push({
                                    orderId: o.id,
                                    quote_name: o.quote_name,
                                    date: pay.date || '—',
                                    reference: pay.receipt_no ? `${pay.receipt_no}${pay.notes ? ` — ${pay.notes}` : ''}` : (pay.reference || pay.notes || pay.type || '—'),
                                    amount: pay.amount
                                  });
                                });
                              }
                            });

                            if (allPayments.length === 0) {
                              return (
                                <tr>
                                  <td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)' }}>
                                    No payments have been logged yet for any order in this project.
                                  </td>
                                </tr>
                              );
                            }

                            // Sort payments by date descending
                            allPayments.sort((a, b) => new Date(b.date) - new Date(a.date));

                            return allPayments.map((pay, idx) => (
                              <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '8px' }}>{pay.date}</td>
                                <td style={{ padding: '8px', fontFamily: 'monospace', fontWeight: 600 }}>
                                  <button 
                                    className="btn-link"
                                    style={{ background: 'none', border: 'none', padding: 0, color: 'var(--text-info)', cursor: 'pointer', textDecoration: 'underline', fontSize: '12px' }}
                                    onClick={() => navigate('/orders', { state: { projectKey: p.key || id, openOrderId: pay.orderId } })}
                                  >
                                    {pay.orderId}
                                  </button>
                                </td>
                                <td style={{ padding: '8px', fontWeight: 500 }}>{pay.quote_name || 'General Spec'}</td>
                                <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{pay.reference}</td>
                                <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600, color: 'var(--text-success)' }}>
                                  R {formatNum2(Number(pay.amount || 0))}
                                </td>
                              </tr>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Summary Card */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="card" style={{ margin: 0, padding: '16px', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Project Finance Summary</div>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
                        {/* Orders (Incl VAT) */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Orders Billed (Incl VAT):</span>
                          <strong style={{ color: 'var(--text-primary)' }}>R {formatNum2(totalOrderVal * 1.15)}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                          <span style={{ color: 'var(--text-success)' }}>↳ Orders Paid Received:</span>
                          <strong style={{ color: 'var(--text-success)' }}>R {formatNum2(totalOrderPaid)}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>↳ Orders Outstanding:</span>
                          <strong style={{ color: 'var(--text-warning)' }}>R {formatNum2(Math.max(0, roundCents(totalOrderVal * 1.15) - totalOrderPaid))}</strong>
                        </div>

                        {/* Design Fees (Incl VAT) */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Design Fees Billed (Incl VAT):</span>
                          <strong style={{ color: 'var(--text-primary)' }}>R {formatNum2(totalDesignVal * 1.15)}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                          <span style={{ color: 'var(--text-success)' }}>↳ Design Fees Paid Received:</span>
                          <strong style={{ color: 'var(--text-success)' }}>R {formatNum2(totalDesignPaid)}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>↳ Design Outstanding:</span>
                          <strong style={{ color: 'var(--text-warning)' }}>R {formatNum2(Math.max(0, roundCents(totalDesignVal * 1.15) - totalDesignPaid))}</strong>
                        </div>

                        {/* Combined Project Totals */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                          <span style={{ color: 'var(--text-success)', fontWeight: 600 }}>Total Payments Cleared:</span>
                          <strong style={{ color: 'var(--text-success)', fontWeight: 700 }}>R {formatNum2(grandPaidValue)}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', borderTop: '2px solid var(--border)', paddingTop: '10px', fontWeight: 700 }}>
                          <span style={{ color: 'var(--text-warning)' }}>Total Outstanding Balance:</span>
                          <strong style={{ color: 'var(--text-warning)' }}>R {formatNum2(Math.max(0, roundCents(grandContractValue * 1.15) - grandPaidValue))}</strong>
                        </div>
                      </div>
                    </div>

                    <div style={{ 
                      background: 'linear-gradient(135deg, rgba(24,95,165,0.03) 0%, rgba(139,92,246,0.01) 100%)', 
                      border: '1.5px dashed var(--border-info)', 
                      borderRadius: 'var(--radius-lg)', 
                      padding: '14px 18px',
                      fontSize: '11.5px',
                      color: 'var(--text-secondary)'
                    }}>
                      <strong>💡 Accounting Ledger Tip:</strong> Payments are stored directly inside the specific Order JSON record. Shifting an order to a different project or client via the <strong>Link</strong> button automatically moves its associated payments.
                    </div>
                  </div>

                </div>
              </div>
  );
}
