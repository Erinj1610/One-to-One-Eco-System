import React from 'react';
import { CheckCircle, ClipboardList, CreditCard, DollarSign, FileText, Truck } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function OrderOperationsTab({
  activeOrderItems, activeOrderObject, erpCreditedItems, handleUpdateCreditNoteIntent, navigate, operationsSubSection, orderCreditNotes, orderDepositPercent, orderDiscount, orderPaidAmount, orderPayments, orderVatPercent, selectedOrderId, setOperationsSubSection, setShowVoidedLogisticsDocs, showVoidedLogisticsDocs, size, target, value,
}) {
              const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
              const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
              const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
              const totalRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
              const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
              const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
              const vatAmount = discountedRetail * (effectiveVatPercent / 100);
              const finalTotalInclVat = discountedRetail + vatAmount;
              const balanceOutstanding = Math.max(0, finalTotalInclVat - Number(orderPaidAmount));
              const defaultDepositRate = (finalTotalInclVat < 10000 && finalTotalInclVat > 0) ? 100 : 70;
              const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
                ? Number(orderDepositPercent) 
                : defaultDepositRate;
              const depositRequired = finalTotalInclVat * (effectiveDepositPercent / 100);
              const depositCleared = orderPaidAmount >= depositRequired;

              const totalErpCredited = (orderCreditNotes || []).reduce((sum, cn) => sum + Math.abs(Number(cn.totalValue || cn.value || cn.amount || 0)), 0);
              const grossOrderValue = activeOrderItems.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0), 0) * (1 - (orderDiscount || 0) / 100);
              const netOrderValue = Math.max(0, grossOrderValue - totalErpCredited);

              const isDocVoided = (doc) => {
                const s = String(doc?.status || '').toLowerCase();
                return s === 'cancelled' || s === 'voided' || Boolean(doc?.voided_at);
              };

              const allPls = activeOrderObject?.packingLists || [];
              const allDns = activeOrderObject?.deliveryNotes || [];
              const voidedCount = allPls.filter(isDocVoided).length + allDns.filter(isDocVoided).length;
              const displayedPackingLists = allPls.filter(pl => showVoidedLogisticsDocs || !isDocVoided(pl));
              const displayedDeliveryNotes = allDns.filter(dn => showVoidedLogisticsDocs || !isDocVoided(dn));
              const totalVisible = displayedPackingLists.length + displayedDeliveryNotes.length;

              const poList = activeOrderObject?.purchaseOrders || [];
              const grnList = activeOrderObject?.goodsReceivedNotes || [];
              const invoiceList = activeOrderObject?.invoices || [];

              return (
                <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px', width: '100%' }}>
                  {/* 1. TOP EXECUTIVE OPERATIONS RIBBON (4 KPI CARDS) */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                    
                    {/* KPI 1: CASH FLOW & PAYMENTS */}
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                          Cash Flow & Balance
                        </span>
                        <DollarSign size={16} color="var(--text-info)" />
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        R {formatNum2(orderPaidAmount)}
                        <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-secondary)', marginLeft: '6px' }}>Paid</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11.5px', color: 'var(--text-secondary)', paddingTop: '6px', borderTop: '1px dashed var(--border)' }}>
                        <span>Total: <strong>R {formatNum2(finalTotalInclVat)}</strong></span>
                        <span style={{ color: balanceOutstanding > 0 ? 'var(--text-warning)' : 'var(--text-success)', fontWeight: 600 }}>
                          Bal: R {formatNum2(balanceOutstanding)}
                        </span>
                      </div>
                    </div>

                    {/* KPI 2: 70% DEPOSIT PROCUREMENT GATE */}
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                          {effectiveDepositPercent}% Deposit Gate
                        </span>
                        <CheckCircle size={16} color={depositCleared ? '#10b981' : '#f59e0b'} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: '12px',
                          background: depositCleared ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                          color: depositCleared ? '#10b981' : '#d97706',
                          border: '1px solid',
                          borderColor: depositCleared ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'
                        }}>
                          {depositCleared ? 'CLEARED FOR PROCUREMENT ✓' : 'DEPOSIT PENDING'}
                        </span>
                      </div>
                      <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-secondary)', paddingTop: '6px', borderTop: '1px dashed var(--border)' }}>
                        {depositCleared
                          ? `Cleared full ${effectiveDepositPercent}% required (R ${formatNum2(depositRequired)})`
                          : `Requires R ${formatNum2(Math.max(0, depositRequired - orderPaidAmount))} more before releasing POs`}
                      </div>
                    </div>

                    {/* KPI 3: SUPPLIER PURCHASING */}
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                          Supplier Procurement
                        </span>
                        <ClipboardList size={16} color="var(--text-info)" />
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {poList.length} <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Purchase Orders</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11.5px', color: 'var(--text-secondary)', paddingTop: '6px', borderTop: '1px dashed var(--border)' }}>
                        <span>GRNs: <strong>{grnList.length} Received</strong></span>
                        <span>Items: <strong>{activeOrderItems.length} Fittings</strong></span>
                      </div>
                    </div>

                    {/* KPI 4: LOGISTICS & CREDITS */}
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                          Site Fulfillment & Returns
                        </span>
                        <Truck size={16} color="var(--text-info)" />
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {displayedDeliveryNotes.length} <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Delivery Notes</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11.5px', color: 'var(--text-secondary)', paddingTop: '6px', borderTop: '1px dashed var(--border)' }}>
                        <span>Invoices: <strong>{invoiceList.length}</strong></span>
                        <span style={{ color: orderCreditNotes.length > 0 ? 'var(--text-danger)' : 'var(--text-secondary)' }}>
                          Credits: <strong>{orderCreditNotes.length}</strong>
                        </span>
                      </div>
                    </div>

                  </div>

                  {/* 2. OPERATIONS FILTER / DRILL-DOWN SUB-PILL BAR */}
                  <div style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    padding: '10px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {[
                        { id: 'all', label: '⚡ All Operations Overview', count: null },
                        { id: 'payments', label: '💳 Payments & Receipts', count: orderPayments.length },
                        { id: 'purchasing', label: '📋 Supplier POs & GRNs', count: poList.length + grnList.length },
                        { id: 'invoices', label: '💵 Client Invoices', count: invoiceList.length },
                        { id: 'logistics', label: '📦 Logistics & Waybills', count: displayedDeliveryNotes.length },
                        { id: 'credits', label: '🔴 ERP Credit Notes', count: orderCreditNotes.length }
                      ].map(tab => {
                        const isActive = operationsSubSection === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            className="btn btn-xs"
                            style={{
                              background: isActive ? 'var(--bg-secondary)' : 'transparent',
                              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                              fontWeight: isActive ? 700 : 500,
                              border: isActive ? '1px solid var(--border)' : '1px solid transparent',
                              borderRadius: '6px',
                              padding: '5px 12px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: 'pointer'
                            }}
                            onClick={() => setOperationsSubSection(tab.id)}
                          >
                            <span>{tab.label}</span>
                            {tab.count !== null && (
                              <span style={{
                                fontSize: '10px',
                                padding: '1px 5px',
                                borderRadius: '8px',
                                background: isActive ? 'var(--color-primary, #3b82f6)' : 'var(--border)',
                                color: isActive ? '#fff' : 'var(--text-secondary)'
                              }}>
                                {tab.count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                      Order {selectedOrderId} &bull; Operational Health Cockpit
                    </span>
                  </div>

                  {/* 3. OPERATIONS CONTENT SECTIONS */}
                  {/* PAYMENTS SECTION */}
                  {(operationsSubSection === 'all' || operationsSubSection === 'payments') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                            💳 Section 1: Customer Payments & Receipts ({orderPayments.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-info)' }}
                            onClick={() => setOperationsSubSection('payments')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      {/* SUB-TAB 3: DEDICATED PALLADIUM PAYMENTS LOG WORKSPACE */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
                
                {/* Left Side: Authentic Palladium Allocations Ledger */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  
                  <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-info)' }}>
                          💳 Palladium Payments Received Ledger
                        </h4>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Live read-only receipts allocated from Palladium ERP ({orderPayments.length} payment{orderPayments.length === 1 ? '' : 's'})
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: 600 }}
                        onClick={() => navigate('/payments', { state: { filterOrderId: selectedOrderId } })}
                      >
                        <CreditCard size={13} /> Open Payments & Allocations Hub
                      </button>
                    </div>
                    
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.5px' }}>
                            <th style={{ padding: '8px 10px' }}>Receipt / Doc #</th>
                            <th style={{ padding: '8px 10px' }}>Date</th>
                            <th style={{ padding: '8px 10px' }}>Payment Type</th>
                            <th style={{ padding: '8px 10px' }}>Reference / ERP Memo</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right' }}>Amount Paid</th>
                            <th style={{ padding: '8px 10px', textAlign: 'center' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orderPayments.length === 0 ? (
                            <tr>
                              <td colSpan={6} style={{ padding: '36px 10px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                <CreditCard size={28} style={{ margin: '0 auto 8px auto', opacity: 0.4 }} />
                                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>No customer payments allocated yet for this quotation.</div>
                                <div style={{ fontSize: '11.5px', marginTop: '4px' }}>Allocate receipts from Palladium ERP via the Payments Hub.</div>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  style={{ marginTop: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11.5px' }}
                                  onClick={() => navigate('/payments', { state: { filterOrderId: selectedOrderId } })}
                                >
                                  <CreditCard size={13} /> Go to Payments & Allocations
                                </button>
                              </td>
                            </tr>
                          ) : (
                            orderPayments.map((p, idx) => (
                              <tr key={p.id || idx} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '10px', fontWeight: 700, fontFamily: 'monospace', color: '#3b82f6' }}>
                                  {p.receipt_no || p.receiptNo || (p.reference && p.reference.startsWith('RC-') ? p.reference : `RC-00000${idx + 1}`)}
                                </td>
                                <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>
                                  {p.date ? new Date(p.date).toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                                </td>
                                <td style={{ padding: '10px' }}>
                                  <span className="badge b-info" style={{ fontSize: '11px', fontWeight: 600 }}>
                                    {p.type || 'Deposit Payment'}
                                  </span>
                                </td>
                                <td style={{ padding: '10px', color: 'var(--text-secondary)', maxWidth: '220px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {p.notes || p.reference || '—'}
                                </td>
                                <td style={{ padding: '10px', textAlign: 'right', fontWeight: 800, color: 'var(--text-success)', fontSize: '13px' }}>
                                  R {formatNum2((Number(p.amount) || 0))}
                                </td>
                                <td style={{ padding: '10px', textAlign: 'center' }}>
                                  <span style={{ fontSize: '10.5px', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
                                    Active ✓
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Right Side: Payment Status Vitals Card */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {(() => {
                    const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
                    const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
                    const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
                    const totalRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
                    const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
                    const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
                    const vatAmount = discountedRetail * (effectiveVatPercent / 100);
                    const finalTotalInclVat = discountedRetail + vatAmount;
                    const balanceOutstanding = Math.max(0, finalTotalInclVat - Number(orderPaidAmount));
                    const defaultDepositRate = (finalTotalInclVat < 10000 && finalTotalInclVat > 0) ? 100 : 70;
                    const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
                      ? Number(orderDepositPercent) 
                      : defaultDepositRate;
                    const depositRequired = finalTotalInclVat * (effectiveDepositPercent / 100);
                    const depositCleared = orderPaidAmount >= depositRequired;

                    return (
                      <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <h4 style={{ margin: 0, fontSize: '13px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                          Payment Vitals & Balances
                        </h4>

                        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Quotation Value (Ex VAT):</span>
                          <strong style={{ display: 'block', fontSize: '18px', color: 'var(--text-primary)', marginTop: '2px' }}>
                            R {formatNum2(discountedRetail)}
                          </strong>
                        </div>

                        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Gross Value ({effectiveVatPercent === 0 ? '0% VAT' : `Incl ${effectiveVatPercent}% VAT`}):</span>
                          <strong style={{ display: 'block', fontSize: '18px', color: 'var(--text-primary)', marginTop: '2px' }}>
                            R {formatNum2(finalTotalInclVat)}
                          </strong>
                        </div>

                        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Paid to Date:</span>
                          <strong style={{ display: 'block', fontSize: '18px', color: 'var(--text-success)', marginTop: '2px' }}>
                            R {formatNum2(orderPaidAmount)}
                          </strong>
                        </div>

                        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Outstanding Balance:</span>
                          <strong style={{ display: 'block', fontSize: '18px', color: balanceOutstanding > 0 ? 'var(--text-warning)' : 'var(--text-muted)', marginTop: '2px' }}>
                            R {formatNum2(balanceOutstanding)}
                          </strong>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', borderRadius: '6px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ 
                            width: '12px', 
                            height: '12px', 
                            borderRadius: '50%', 
                            background: depositCleared ? 'var(--text-success)' : 'var(--text-warning)' 
                          }}></div>
                          <div>
                            <span style={{ fontSize: '11px', fontWeight: 600, display: 'block' }}>{effectiveDepositPercent}% Deposit Status</span>
                            <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                              {depositCleared ? 'Cleared ✓' : `Requires R ${formatNum2(Math.max(0, depositRequired - orderPaidAmount))} more`}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', width: '100%', fontSize: '11.5px', fontWeight: 600 }}
                          onClick={() => navigate('/payments', { state: { filterOrderId: selectedOrderId } })}
                        >
                          <CreditCard size={13} /> Open Payments & Allocations
                        </button>
                      </div>
                    );
                  })()}
                </div>
              </div>
                    </div>
                  )}

                  {/* PURCHASING SECTION */}
                  {(operationsSubSection === 'all' || operationsSubSection === 'purchasing') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                            📋 Section 2: Supplier Procurement & Goods Received ({poList.length + grnList.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-info)' }}
                            onClick={() => setOperationsSubSection('purchasing')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      {/* SUB-TAB 5: PURCHASING & RECEIVING REFERENCE VIEW */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-info)' }}>
                        📋 Purchasing & Receiving Documents
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Purchase Orders and Goods Received Notes issued for this quotation order.</span>
                    </div>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline" 
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => navigate('/purchasing', { state: { filterOrderId: selectedOrderId } })}
                    >
                      <ClipboardList size={14} /> Open Purchasing Dashboard
                    </button>
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          <th style={{ padding: '10px 12px' }}>Document ID</th>
                          <th style={{ padding: '10px 12px' }}>Document Type</th>
                          <th style={{ padding: '10px 12px' }}>Date Issued</th>
                          <th style={{ padding: '10px 12px' }}>Items Count</th>
                          <th style={{ padding: '10px 12px' }}>Supplier</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(!activeOrderObject?.purchaseOrders?.length && !activeOrderObject?.goodsReceivedNotes?.length) ? (
                          <tr>
                            <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                              No purchase orders or goods received notes have been generated for this order yet. Go to Purchasing & Receiving to draft one.
                            </td>
                          </tr>
                        ) : (
                          <>
                            {/* Render POs */}
                            {(activeOrderObject?.purchaseOrders || []).map((po, idx) => (
                              <tr key={`po-${idx}`} style={{ borderBottom: '1px solid var(--border)', background: 'transparent' }}>
                                <td 
                                  style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-info)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                  onClick={() => navigate('/purchasing', { state: { openDocId: po.id, projectKey: activeOrderObject.projectKey } })}
                                >
                                  {po.id}
                                </td>
                                <td style={{ padding: '10px 12px' }}>📋 Purchase Order</td>
                                <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{po.date || '—'}</td>
                                <td style={{ padding: '10px 12px' }}>{(po.items || []).length} items</td>
                                <td style={{ padding: '10px 12px' }}>{po.supplier || '—'}</td>
                              </tr>
                            ))}
                            {/* Render GRNs */}
                            {(activeOrderObject?.goodsReceivedNotes || []).map((grn, idx) => (
                              <tr key={`grn-${idx}`} style={{ borderBottom: '1px solid var(--border)', background: 'transparent' }}>
                                <td 
                                  style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-info)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                  onClick={() => navigate('/purchasing', { state: { openDocId: grn.id, projectKey: activeOrderObject.projectKey } })}
                                >
                                  {grn.id}
                                </td>
                                <td style={{ padding: '10px 12px' }}>📥 Goods Received Note</td>
                                <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{grn.date || '—'}</td>
                                <td style={{ padding: '10px 12px' }}>{(grn.items || []).length} items</td>
                                <td style={{ padding: '10px 12px' }}>{activeOrderObject.supplier || '—'}</td>
                              </tr>
                            ))}
                          </>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
                    </div>
                  )}

                  {/* INVOICES SECTION */}
                  {(operationsSubSection === 'all' || operationsSubSection === 'invoices') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                            💵 Section 3: Client Invoicing ({invoiceList.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-info)' }}
                            onClick={() => setOperationsSubSection('invoices')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      {/* SUB-TAB 6: INVOICING REFERENCE VIEW */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-info)' }}>
                        💵 Client Product Invoices
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Client product invoices generated for this quotation order.</span>
                    </div>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline" 
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => navigate('/invoices', { state: { filterOrderId: selectedOrderId } })}
                    >
                      <FileText size={14} /> Open Invoices Dashboard
                    </button>
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          <th style={{ padding: '10px 12px' }}>Invoice ID</th>
                          <th style={{ padding: '10px 12px' }}>Document Type</th>
                          <th style={{ padding: '10px 12px' }}>Date Issued</th>
                          <th style={{ padding: '10px 12px' }}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {!activeOrderObject?.clientInvoices?.length ? (
                          <tr>
                            <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                              No product invoices have been issued for this order yet. Go to Invoices ledger to create one.
                            </td>
                          </tr>
                        ) : (
                          activeOrderObject.clientInvoices.map((inv, idx) => (
                            <tr key={`inv-${idx}`} style={{ borderBottom: '1px solid var(--border)', background: 'transparent' }}>
                              <td 
                                style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-info)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                onClick={() => navigate('/invoices', { state: { openDocId: inv.id, filterOrderId: selectedOrderId } })}
                              >
                                {inv.id}
                              </td>
                              <td style={{ padding: '10px 12px' }}>💵 Client Product Invoice</td>
                              <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{inv.date || '—'}</td>
                              <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                                R {formatNum2(Number(inv.totalValue || inv.value || inv.amount || (inv.items ? inv.items.reduce((s, it) => s + ((it.qtyAction || it.qty || 0) * (it.unitPrice || it.rate || it.unitCost || 0)), 0) : 0)))}
                              </td>

                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
                    </div>
                  )}

                  {/* LOGISTICS SECTION */}
                  {(operationsSubSection === 'all' || operationsSubSection === 'logistics') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                            📦 Section 4: Site Logistics & Waybills ({displayedDeliveryNotes.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-info)' }}
                            onClick={() => setOperationsSubSection('logistics')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-info)' }}>
                          📦 Logistics Documents & Waybills
                        </h4>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Packing Lists and Delivery Notes issued for this quotation order.</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        {voidedCount > 0 && (
                          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer', userSelect: 'none', background: 'var(--bg-primary)', border: '1px solid var(--border)', padding: '5px 10px', borderRadius: '4px' }}>
                            <input 
                              type="checkbox" 
                              checked={showVoidedLogisticsDocs} 
                              onChange={(e) => setShowVoidedLogisticsDocs(e.target.checked)} 
                              style={{ cursor: 'pointer' }}
                            />
                            Show Voided / Cancelled ({voidedCount})
                          </label>
                        )}
                        <button 
                          type="button" 
                          className="btn btn-sm btn-outline" 
                          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                          onClick={() => navigate('/logistics', { state: { filterOrderId: selectedOrderId } })}
                        >
                          <Truck size={14} /> Open Logistics Dashboard
                        </button>
                      </div>
                    </div>

                    <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                            <th style={{ padding: '10px 12px' }}>Document ID</th>
                            <th style={{ padding: '10px 12px' }}>Document Type</th>
                            <th style={{ padding: '10px 12px' }}>Date Issued</th>
                            <th style={{ padding: '10px 12px' }}>Items Count</th>
                            <th style={{ padding: '10px 12px' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {totalVisible === 0 ? (
                            <tr>
                              <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                {voidedCount > 0 && !showVoidedLogisticsDocs
                                  ? `All ${voidedCount} document(s) on this order are voided. Tick 'Show Voided / Cancelled' to view them.`
                                  : 'No packing lists or delivery notes have been generated for this order yet. Go to Logistics to draft one.'}
                              </td>
                            </tr>
                          ) : (
                            <>
                              {/* Render Packing Lists */}
                              {displayedPackingLists.map((pl, idx) => {
                                const isVoided = isDocVoided(pl);
                                return (
                                  <tr 
                                    key={`pl-${idx}`} 
                                    style={{ 
                                      borderBottom: '1px solid var(--border)', 
                                      background: isVoided ? 'rgba(239, 68, 68, 0.03)' : 'transparent',
                                      opacity: isVoided ? 0.65 : 1
                                    }}
                                  >
                                    <td 
                                      style={{ 
                                        padding: '10px 12px', 
                                        fontWeight: 600, 
                                        color: isVoided ? 'var(--text-secondary)' : 'var(--text-info)', 
                                        fontFamily: 'monospace', 
                                        cursor: 'pointer', 
                                        textDecoration: isVoided ? 'line-through' : 'underline' 
                                      }}
                                      onClick={() => navigate('/logistics', { state: { openDocId: pl.id, projectKey: pl.projectKey || activeOrderObject.projectKey } })}
                                    >
                                      {pl.id}
                                    </td>
                                    <td style={{ padding: '10px 12px' }}>📋 Packing List / Box Label</td>
                                    <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{pl.date || '—'}</td>
                                    <td style={{ padding: '10px 12px' }}>{(pl.items || []).length} items</td>
                                    <td style={{ padding: '10px 12px' }}>
                                      {isVoided ? (
                                        <span className="badge b-danger" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>Voided</span>
                                      ) : pl.status === 'Delivered' ? (
                                        <span className="badge b-success">Delivered</span>
                                      ) : (
                                        <span className="badge b-info">{pl.status || 'Issued'}</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                              {/* Render Delivery Notes */}
                              {displayedDeliveryNotes.map((dn, idx) => {
                                const isVoided = isDocVoided(dn);
                                const dnStatusLower = String(dn.status || '').toLowerCase();
                                const isDelivered = dnStatusLower === 'delivered';
                                return (
                                  <tr 
                                    key={`dn-${idx}`} 
                                    style={{ 
                                      borderBottom: '1px solid var(--border)', 
                                      background: isVoided ? 'rgba(239, 68, 68, 0.03)' : 'transparent',
                                      opacity: isVoided ? 0.65 : 1
                                    }}
                                  >
                                    <td 
                                      style={{ 
                                        padding: '10px 12px', 
                                        fontWeight: 600, 
                                        color: isVoided ? 'var(--text-secondary)' : 'var(--text-info)', 
                                        fontFamily: 'monospace', 
                                        cursor: 'pointer', 
                                        textDecoration: isVoided ? 'line-through' : 'underline' 
                                      }}
                                      onClick={() => navigate('/logistics', { state: { openDocId: dn.id, projectKey: dn.projectKey || activeOrderObject.projectKey } })}
                                    >
                                      {dn.id}
                                    </td>
                                    <td style={{ padding: '10px 12px' }}>🚚 Delivery Note (Waybill)</td>
                                    <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{dn.date || '—'}</td>
                                    <td style={{ padding: '10px 12px' }}>{(dn.items || []).length} items</td>
                                    <td style={{ padding: '10px 12px' }}>
                                      {isVoided ? (
                                        <span className="badge b-danger" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>Voided</span>
                                      ) : isDelivered ? (
                                        <span className="badge b-success" style={{ background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0' }}>Delivered</span>
                                      ) : (
                                        <span className="badge b-warning" style={{ background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' }}>🚚 Dispatched</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
                    </div>
                  )}

                  {/* CREDITS SECTION */}
                  {((operationsSubSection === 'all' && orderCreditNotes.length > 0) || operationsSubSection === 'credits') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-danger)', letterSpacing: '0.4px' }}>
                            🔴 Section 5: ERP Credit Notes & Returned Items ({orderCreditNotes.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-danger)' }}
                            onClick={() => setOperationsSubSection('credits')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      {/* SUB-TAB: CREDITS & RETURNS */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* VITAL METRICS CARD GRID FOR CREDITS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
                  <div style={{ background: 'var(--bg-primary)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total ERP Credit Notes</span>
                    <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-danger)', display: 'block', margin: '4px 0' }}>
                      {orderCreditNotes.length} Document{orderCreditNotes.length === 1 ? '' : 's'}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Allocated from Palladium ERP</span>
                  </div>

                  <div style={{ background: 'var(--bg-primary)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Retail Credited</span>
                    <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-danger)', display: 'block', margin: '4px 0' }}>
                      -R {formatNum2(totalErpCredited)}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Customer credit deduction</span>
                  </div>

                  <div style={{ background: 'var(--bg-primary)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Net Order Value</span>
                    <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', display: 'block', margin: '4px 0' }}>
                      R {formatNum2(netOrderValue)}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Gross order minus total ERP credits</span>
                  </div>
                </div>

                {/* 1. OFFICIAL PALLADIUM ERP CREDIT NOTES TABLE */}
                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-danger)' }}>
                        🔴 Official Palladium ERP Credit Notes ({orderCreditNotes.length})
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Credit Notes allocated from Palladium ERP against this quotation order.</span>
                    </div>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline" 
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => navigate('/invoices')}
                    >
                      <FileText size={14} /> Open Invoices Workspace
                    </button>
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          <th style={{ padding: '10px 12px' }}>Document ID</th>
                          <th style={{ padding: '10px 12px' }}>Document Type</th>
                          <th style={{ padding: '10px 12px' }}>Date Issued</th>
                          <th style={{ padding: '10px 12px' }}>Items Credited</th>
                          <th style={{ padding: '10px 12px', textAlign: 'center' }}>Billing Intent</th>
                          <th style={{ padding: '10px 12px', textAlign: 'right' }}>Credited Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orderCreditNotes.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                              No Credit Notes have been allocated to this order yet. Go to Invoices workspace to allocate pending Credit Notes from Palladium.
                            </td>
                          </tr>
                        ) : (
                          orderCreditNotes.map((cn, idx) => {
                            const isReInvoice = cn.re_invoice_intent === 'WILL_REINVOICE';
                            return (
                              <tr key={`cn-${idx}`} style={{ borderBottom: '1px solid var(--border)', background: 'transparent' }}>
                                <td 
                                  style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                  onClick={() => navigate('/invoices')}
                                >
                                  {cn.id}
                                </td>
                                <td style={{ padding: '10px 12px' }}>
                                  <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.12)', color: 'var(--text-danger)', fontSize: '10.5px', fontWeight: 700 }}>
                                    🔴 Credit Note (ERP)
                                  </span>
                                </td>
                                <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{String(cn.date || '').split('T')[0] || '—'}</td>
                                <td style={{ padding: '10px 12px' }}>
                                  {cn.items?.length > 0 ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                      {cn.items.map((it, iIdx) => (
                                        <span key={iIdx} style={{ fontSize: '11px', color: 'var(--text-primary)' }}>
                                          {it.code} (Qty: {Math.abs(Number(it.qtyAction || it.qty || 1))})
                                        </span>
                                      ))}
                                    </div>
                                  ) : `${cn.items?.length || 1} items`}
                                </td>
                                <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                  <select
                                    value={isReInvoice ? 'WILL_REINVOICE' : 'WILL_NOT_REINVOICE'}
                                    onChange={(e) => handleUpdateCreditNoteIntent(cn.id, e.target.value)}
                                    style={{
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      padding: '3px 8px',
                                      borderRadius: '4px',
                                      border: isReInvoice ? '1px solid #f59e0b' : '1px solid #10b981',
                                      background: isReInvoice ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                      color: isReInvoice ? '#b45309' : '#047857',
                                      cursor: 'pointer',
                                      outline: 'none'
                                    }}
                                  >
                                    <option value="WILL_NOT_REINVOICE">✓ Will NOT Re-invoice (Closed)</option>
                                    <option value="WILL_REINVOICE">⏳ Will Re-invoice (Pending Re-bill)</option>
                                  </select>
                                </td>
                                <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-danger)', textAlign: 'right' }}>
                                  -R {formatNum2(Math.abs(Number(cn.totalValue || cn.value || cn.amount || 0)))}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. ITEMIZED CREDITED LINES BREAKDOWN TABLE */}
                {erpCreditedItems.length > 0 && (
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                    <div style={{ marginBottom: '16px' }}>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-danger)' }}>
                        📋 Itemized Credited Line Items ({erpCreditedItems.length})
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>All individual line items credited across allocated Palladium ERP Credit Notes.</span>
                    </div>

                    <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.08)', color: 'var(--text-danger)', fontWeight: 700 }}>
                            <th style={{ padding: '10px 12px', width: '70px', textAlign: 'center' }}>Qty</th>
                            <th style={{ padding: '10px 12px', width: '140px' }}>Credit Note #</th>
                            <th style={{ padding: '10px 12px', width: '110px' }}>Date Issued</th>
                            <th style={{ padding: '10px 12px', width: '160px' }}>Item Code</th>
                            <th style={{ padding: '10px 12px' }}>Description</th>
                            <th style={{ padding: '10px 12px', width: '110px', textAlign: 'right' }}>Unit Retail</th>
                            <th style={{ padding: '10px 12px', width: '120px', textAlign: 'right' }}>Total Credited</th>
                            <th style={{ padding: '10px 12px', width: '130px', textAlign: 'center' }}>Billing Intent</th>
                            <th style={{ padding: '10px 12px', width: '140px' }}>Allocated By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {erpCreditedItems.map((item, idx) => (
                            <tr key={item.id || idx} style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.02)' }}>
                              <td style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, color: 'var(--text-danger)' }}>
                                {item.qty}
                              </td>
                              <td 
                                style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                onClick={() => navigate('/invoices')}
                              >
                                🔴 {item.creditNoteId}
                              </td>
                              <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                                {String(item.creditNoteDate || '').split('T')[0] || '—'}
                              </td>
                              <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                {item.code}
                              </td>
                              <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>
                                {item.description}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'monospace' }}>
                                R {formatNum2(item.unitRetail)}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace' }}>
                                -R {formatNum2(Math.abs(item.totalRetail || 0))}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                {item.reInvoiceIntent === 'WILL_REINVOICE' ? (
                                  <span style={{ fontSize: '10.5px', padding: '2px 6px', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.12)', color: '#b45309', fontWeight: 600, border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                                    ⏳ Re-invoice
                                  </span>
                                ) : (
                                  <span style={{ fontSize: '10.5px', padding: '2px 6px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.12)', color: '#047857', fontWeight: 600, border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                                    ✓ Closed
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: '10px 12px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                                {item.allocatedBy || 'Palladium ERP'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
                    </div>
                  )}
                </div>
              );
}
