import React from 'react';
import { formatNum2, roundCents } from '../../utils/currency';

export default function SalesTrackerItemLedgerModal({
  activeItemLedgerModal, handleNavigateToDoc, selectedProjectKey, setActiveItemLedgerModal,
}) {
        const { item, type, transactions } = activeItemLedgerModal;
        const totalOrdered = Number(item.qty) || 0;
        const netQty = transactions.reduce((sum, t) => sum + (Number(t.qty) || 0), 0);
        const netTotalVal = transactions.reduce((sum, t) => sum + (Number(t.total) || 0), 0);
        
        let modalTitle = 'Item Transaction History';
        let modalIcon = '📊';
        let typeBadgeColor = '#3b82f6';
        let typeBadgeBg = 'rgba(59, 130, 246, 0.12)';
        
        if (type === 'invoicing') {
          modalTitle = 'Item Invoicing & Credit History';
          modalIcon = '🧾';
          typeBadgeColor = '#f59e0b';
          typeBadgeBg = 'rgba(245, 158, 11, 0.12)';
        } else if (type === 'purchasing') {
          modalTitle = 'Item Procurement & PO History';
          modalIcon = '📦';
          typeBadgeColor = '#8b5cf6';
          typeBadgeBg = 'rgba(139, 92, 246, 0.12)';
        } else if (type === 'receiving') {
          modalTitle = 'Item Goods Received (GRN) History';
          modalIcon = '🚚';
          typeBadgeColor = '#10b981';
          typeBadgeBg = 'rgba(16, 185, 129, 0.12)';
        }

        const creditedSettledQty = type === 'invoicing'
          ? transactions.filter(t => t.type === 'credit_note' && t.re_invoice_intent !== 'WILL_REINVOICE').reduce((sum, t) => sum + Math.abs(Number(t.qty) || 0), 0)
          : 0;
        const effectiveSettledQty = Math.min(totalOrdered, Math.max(0, netQty) + creditedSettledQty);
        const isFullySettled = totalOrdered > 0 && (effectiveSettledQty >= totalOrdered || (netQty === 0 && creditedSettledQty >= totalOrdered));
        const isCredited = transactions.some(t => t.qty < 0 || t.type === 'credit_note');

        return (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(5px)',
            display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
            paddingTop: '6vh', paddingBottom: '6vh', overflowY: 'auto',
            zIndex: 1250, animation: 'fadeIn 0.2s ease'
          }}>
            <div className="card" style={{ width: '100%', maxWidth: '780px', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-secondary)', boxShadow: '0 25px 35px -5px rgba(0, 0, 0, 0.55)', borderRadius: '12px' }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: 'var(--bg-primary)', padding: '16px 22px', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '18px' }}>{modalIcon}</span>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {modalTitle}
                    </h3>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      color: typeBadgeColor,
                      background: typeBadgeBg,
                      textTransform: 'uppercase',
                      letterSpacing: '0.4px'
                    }}>
                      {type}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                    <span>1:1 Code: <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>{item.oneOneCode || '—'}</strong></span>
                    <span>│</span>
                    <span>Supplier Code: <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{item.code || 'CUSTOM'}</strong></span>
                    <span>│</span>
                    <span>Ordered: <strong style={{ color: 'var(--text-primary)' }}>{totalOrdered} units</strong></span>
                  </div>
                  {item.description && (
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '620px', lineHeight: 1.35 }}>
                      {item.description}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '4px 8px', fontSize: '14px', lineHeight: 1 }}
                  onClick={() => setActiveItemLedgerModal(null)}
                >
                  ✕
                </button>
              </div>

              {/* Transactions List */}
              <div style={{ padding: '18px 22px', maxHeight: '55vh', overflowY: 'auto' }}>
                {transactions.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-tertiary)' }}>
                    <div style={{ fontSize: '32px', marginBottom: '8px' }}>📋</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>No Transaction Entries Found</div>
                    <div style={{ fontSize: '11.5px', marginTop: '4px' }}>
                      There are currently no detailed line allocations recorded for this item under {type}.
                    </div>
                  </div>
                ) : (
                  <table className="table" style={{ width: '100%', fontSize: '12px', borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead>
                      <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border)' }}>
                        <th style={{ textAlign: 'left', padding: '10px 12px' }}>Document Ref</th>
                        <th style={{ textAlign: 'left', padding: '10px 12px', width: '110px' }}>Date</th>
                        <th style={{ textAlign: 'center', padding: '10px 12px', width: '85px' }}>Qty Delta</th>
                        <th style={{ textAlign: 'right', padding: '10px 12px', width: '110px' }}>Unit Price</th>
                        <th style={{ textAlign: 'right', padding: '10px 12px', width: '120px' }}>Net Value</th>
                        <th style={{ textAlign: 'center', padding: '10px 12px', width: '110px' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tr, idx) => {
                        const isNegative = Number(tr.qty) < 0;
                        const qtySign = isNegative ? '' : '+';
                        const qtyColor = isNegative ? 'var(--text-danger)' : 'var(--text-success)';
                        const valColor = isNegative ? 'var(--text-danger)' : 'var(--text-primary)';
                        const isCN = tr.type === 'credit_note';

                        return (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                            {/* Document Ref & Badge */}
                            <td style={{ padding: '10px 12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{
                                  fontFamily: 'monospace',
                                  fontWeight: 700,
                                  fontSize: '11.5px',
                                  color: isCN ? 'var(--text-danger)' : 'var(--text-info)',
                                  background: isCN ? 'rgba(239, 68, 68, 0.12)' : 'rgba(59, 130, 246, 0.1)',
                                  border: isCN ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(59, 130, 246, 0.25)',
                                  padding: '2px 7px',
                                  borderRadius: '4px'
                                }}>
                                  {isCN ? `🔴 ${tr.ref}` : tr.ref}
                                </span>
                                <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                                  ({tr.typeLabel || tr.type})
                                </span>
                              </div>
                              {tr.re_invoice_intent && (
                                <div style={{ fontSize: '10px', color: tr.re_invoice_intent === 'WILL_NOT_REINVOICE' ? '#10b981' : '#f59e0b', marginTop: '2px', fontWeight: 600 }}>
                                  {tr.re_invoice_intent === 'WILL_NOT_REINVOICE' ? '✓ Will Not Re-invoice (Permanent Credit)' : '↻ Will Re-invoice (Temporary Correction)'}
                                </div>
                              )}
                              {tr.supplier && (
                                <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                  Supplier: {tr.supplier}
                                </div>
                              )}
                            </td>

                            {/* Date */}
                            <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontFamily: 'monospace', fontSize: '11.5px' }}>
                              {tr.date || '—'}
                            </td>

                            {/* Signed Quantity Delta */}
                            <td style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, fontFamily: 'monospace', fontSize: '12.5px', color: qtyColor }}>
                              {qtySign}{tr.qty}
                            </td>

                            {/* Unit Price */}
                            <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                              R {formatNum2(tr.unitPrice || 0)}
                            </td>

                            {/* Net Value */}
                            <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: valColor }}>
                              {isNegative ? '-' : ''}R {formatNum2(Math.abs(roundCents(tr.total || 0)))}
                            </td>

                            {/* Direct Deep-link Action Button */}
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                              <button
                                type="button"
                                className="btn btn-xs btn-primary"
                                style={{
                                  padding: '3px 8px',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  height: '24px',
                                  minHeight: '24px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                                title={`Navigate directly to ${tr.ref} in ${tr.page}`}
                                onClick={() => {
                                  setActiveItemLedgerModal(null);
                                  handleNavigateToDoc(tr.page, tr.ref, selectedProjectKey);
                                }}
                              >
                                View Doc ↗
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: 'var(--bg-primary)', fontWeight: 700, borderTop: '2px solid var(--border-strong)' }}>
                        <td style={{ padding: '12px' }}>
                          <span style={{ fontSize: '12px', color: 'var(--text-primary)' }}>Net Totals:</span>
                        </td>
                        <td style={{ padding: '12px', color: 'var(--text-secondary)', fontSize: '11px' }}>
                          {transactions.length} entries
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center', color: (isFullySettled || netQty >= totalOrdered) ? 'var(--text-success)' : 'var(--text-warning)', fontSize: '13px', fontFamily: 'monospace' }}>
                          {netQty} / {totalOrdered}
                          {type === 'invoicing' && creditedSettledQty > 0 && (
                            <div style={{ fontSize: '10px', color: '#10b981', fontWeight: 600 }}>
                              ({creditedSettledQty} Credited/Settled)
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '11px' }}>
                          Net Value:
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'monospace' }}>
                          R {formatNum2(netTotalVal)}
                        </td>
                        <td style={{ padding: '12px' }}></td>
                      </tr>
                    </tfoot>
                  </table>
                )}
              </div>

              {/* Modal Footer */}
              <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Status:</span>
                  {totalOrdered > 0 && isFullySettled ? (
                    <span className="badge b-success" style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      ✓ 100% Settled {isCredited && (creditedSettledQty > 0 ? `(${creditedSettledQty} Credited)` : '(Credited)')}
                    </span>
                  ) : (totalOrdered > 0 && netQty === 0 && isCredited) ? (
                    <span className="badge b-warning" style={{ fontSize: '11px' }}>
                      Fully Credited (0 Active Invoiced)
                    </span>
                  ) : (totalOrdered > 0 && netQty > 0) ? (
                    <span className="badge b-info" style={{ fontSize: '11px' }}>
                      Partially Fulfilled ({Math.round((effectiveSettledQty / totalOrdered) * 100)}%)
                    </span>
                  ) : (
                    <span className="badge" style={{ fontSize: '11px', background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                      Pending (0%)
                    </span>
                  )}
                </div>
                <button type="button" className="btn btn-secondary" onClick={() => setActiveItemLedgerModal(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        );
}
