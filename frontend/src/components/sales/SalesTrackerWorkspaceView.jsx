import React from 'react';
import { API_BASE } from '../../api_config';
import { ArrowLeft, Download, Lock, Save, Unlock } from 'lucide-react';
import UniversalWorkflowBar from '../workflow/UniversalWorkflowBar';
import { formatNum2 } from '../../utils/currency';

export default function SalesTrackerWorkspaceView({
  activeOrderItems, activeTab, allOrders, clientCompany, currentSelectedOrder, deliveryAddress, erpCreditedItems, expectedDepositMonth, fileSource, getFittingType, getItemCreditSettledQty, getItemDefaults, gridFinYearStart, gridSubTab, groupedItems, handleApplyLegacyBaseline, handleClearLegacyBaseline, handleExportPalladiumOrder, handleSaveOrderSpreadsheet, handleSpreadsheetKeyDown, handleSpreadsheetPaste, handleStockStatusChange, handleUpdateSpreadsheetCell, isAdmin, isSupplierMarginMode, marginMode, navigate, orderCreditNotes, orderDate, orderDiscount, orderPaidAmount, orderPayments, orderStatus, orderVatRate, pfDate, pfNumber, pmName, projectClass, projectFullName, projectTier, quotationSentDate, quoteName, refreshProjects, renderDocLinks, salesTrackerCreditsOpen, selectedLedgerItemIds, selectedOrderId, selectedProjectKey, setActiveItemNoteView, setActiveTab, setExpectedDepositMonth, setGridFinYearStart, setGridSubTab, setMarginMode, setOrderDiscount, setOrderStatus, setOrderVatRate, setPlanBreakdownModalItem, setSalesTrackerCreditsOpen, setSelectedLedgerItemIds, setSelectedOrderId, setShowHeaderDetails, setShowMilestones, setShowMonthlyGrid, setShowPaymentViewer, setWaybillHistoryModalItem, showHeaderDetails, showMilestones, showMonthlyGrid, toInputDate, totalCreditVal, user,
}) {
  return (
        <div className="card" style={{ border: '1.5px solid var(--border)', width: '100%', minWidth: 0 }}>
          <div className="card-body" style={{ padding: 'clamp(14px, 1.4vw, 24px)' }}>
            
            {/* UNIVERSAL PROJECT WORKFLOW HANDOVER BAR */}
            {selectedProjectKey && (
              <UniversalWorkflowBar 
                projectKey={selectedProjectKey} 
                currentUser={user} 
                onRouted={() => {
                  refreshProjects();
                }} 
              />
            )}

            {/* WORKSPACE TOP NAV HEADER: 2-TIER FLUID PROPORTIONAL FLOW */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '14px', marginBottom: '16px', width: '100%' }}>
              
              {/* TIER 1: ORDER TITLE & NAV (LEFT) + ACTIONS (RIGHT) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', width: '100%', marginBottom: '4px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <button 
                      type="button"
                      className="btn btn-sm" 
                      style={{ 
                        padding: '4px 10px', 
                        height: 'auto', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        fontSize: '11.5px', 
                        fontWeight: 600,
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        color: '#475569',
                        borderRadius: '6px'
                      }}
                      onClick={() => {
                        if (confirm('Exit Workspace? Ensure you have saved your revisions.')) setSelectedOrderId(null);
                      }}
                    >
                      <ArrowLeft size={13} /> Back to Ledger
                    </button>
                    <span style={{ 
                      fontSize: '11px', 
                      textTransform: 'uppercase', 
                      letterSpacing: '0.04em', 
                      background: '#f1f5f9', 
                      color: '#475569', 
                      border: '1px solid #e2e8f0',
                      padding: '2px 8px', 
                      borderRadius: '6px', 
                      fontWeight: 600 
                    }}>
                      Sales Tracker Workspace
                    </span>
                  </div>
                  <h2 style={{ margin: '2px 0 0 0', fontSize: '22px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span>{quoteName}</span> <span style={{ color: '#64748b', fontWeight: 400 }}>·</span> <span style={{ color: '#0f172a', fontFamily: 'monospace', fontSize: '18px' }}>{selectedOrderId}</span>
                  </h2>
                </div>

                {/* ACTION BUTTONS */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button 
                    type="button"
                    className="btn btn-sm" 
                    onClick={() => {
                      if (confirm('Discard edits and close workspace?')) setSelectedOrderId(null);
                    }}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      color: '#64748b',
                      fontSize: '12px',
                      fontWeight: 600,
                      borderRadius: '8px',
                      padding: '6px 14px'
                    }}
                  >
                    Cancel
                  </button>
                  
                  <button 
                    type="button"
                    className="btn btn-sm" 
                    onClick={handleExportPalladiumOrder}
                    title="Export clean XLSX (Number & Quantity) ready for Palladium Sales Order Item Import"
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      border: '1px solid #e2e8f0', 
                      background: '#ffffff',
                      color: '#0f172a',
                      fontWeight: 600,
                      fontSize: '12px',
                      borderRadius: '8px',
                      padding: '6px 14px',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                    }}
                  >
                    <Download size={14} style={{ color: '#64748b' }} /> Export Palladium SO (.xlsx)
                  </button>

                  <button 
                    type="button"
                    className="btn btn-sm" 
                    onClick={handleSaveOrderSpreadsheet}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '6px',
                      background: '#0f172a',
                      border: '1px solid #0f172a',
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: '12px',
                      borderRadius: '8px',
                      padding: '6px 16px',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.06)'
                    }}
                  >
                    <Save size={14} /> Save & Sync Sales Record
                  </button>
                </div>
              </div>

              {/* TIER 2: FINANCIAL VITALS GRID (FULL 100% WIDTH, PERCENTAGE PROPORTIONS, NO HARDCODED MIN-WIDTH) */}
              {(() => {
                const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
                const totalRetail = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
                const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
                const overallMargin = discountedRetail > 0 ? Math.round(((discountedRetail - totalCost) / discountedRetail) * 100) : 0;
                
                // Calculate dynamic status and percentages
                let totalQtyForProc = 0;
                let totalProcQty = 0;
                let totalQtyForInv = 0;
                let totalInvQty = 0;
                let totalQtyForDel = 0;
                let totalDelQty = 0;

                activeOrderItems.filter(item => !item.is_credit && !item.isCredit).forEach(item => {
                  const q = Number(item.qty) || 0;
                  const isService = (item.itemType || item.item_type) === 'Service';
                  const invoiced = item.invoiceQty !== undefined ? item.invoiceQty : 0;

                  const creditedSettledQty = getItemCreditSettledQty(item, orderCreditNotes);
                  const effectiveInvoiced = Math.min(q, (Number(invoiced) || 0) + creditedSettledQty);

                  if (isService) {
                    totalQtyForInv += q;
                    totalInvQty += effectiveInvoiced;
                    return;
                  }

                  totalQtyForProc += q;
                  totalQtyForInv += q;
                  totalQtyForDel += q;

                  const received = item.receivedQty !== undefined ? item.receivedQty : 0;
                  const delivered = item.deliveryQty !== undefined ? item.deliveryQty : 0;
                  const stockStatus = item.stockStatus !== undefined ? item.stockStatus : '';
                  const stockOnHand = item.stockOnHand !== undefined ? item.stockOnHand : (item.stock_on_hand !== undefined ? item.stock_on_hand : 0);

                  const effectiveProc = stockStatus === 'All Stock on Hand' 
                    ? q 
                    : stockStatus === 'Partial Stock on Hand'
                      ? Math.min(q, (Number(received) || 0) + (Number(stockOnHand) || 0))
                      : (Number(received) || 0);

                  totalProcQty += effectiveProc;
                  totalInvQty += effectiveInvoiced;
                  totalDelQty += Number(delivered) || 0;
                });

                const procPct = totalQtyForProc > 0 ? Math.round((totalProcQty / totalQtyForProc) * 100) : 100;
                const invPct = totalQtyForInv > 0 ? Math.round((totalInvQty / totalQtyForInv) * 100) : 0;
                const delPct = totalQtyForDel > 0 ? Math.round((totalDelQty / totalQtyForDel) * 100) : 100;

                const valueInclVat = discountedRetail * 1.15;
                let paymentStatus = 'Unpaid';
                if (orderPaidAmount > 0) {
                  if (orderPaidAmount >= valueInclVat - 1) {
                    paymentStatus = 'Fully Paid';
                  } else {
                    paymentStatus = 'Partially Paid';
                  }
                }

                let computedStatus = orderStatus || 'Pending';
                if (computedStatus !== 'Draft' && computedStatus !== 'Cancelled') {
                  const isFullyPaid = paymentStatus === 'Fully Paid';
                  if (orderPaidAmount === 0 && procPct === 0 && delPct === 0) {
                    computedStatus = 'Pending';
                  } else if (procPct === 100 && invPct === 100 && delPct === 100 && isFullyPaid) {
                    computedStatus = 'Complete';
                  } else {
                    computedStatus = 'Ongoing';
                  }
                }

                const balanceOutstanding = Math.max(0, valueInclVat - Number(orderPaidAmount));

                return (
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', 
                    gap: '8px', 
                    background: '#ffffff', 
                    padding: '10px 14px', 
                    borderRadius: '10px', 
                    border: '1px solid #e2e8f0', 
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    width: '100%' 
                  }}>
                    <div style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Status</span>
                      <span style={{ 
                        fontSize: '11px', 
                        display: 'inline-block', 
                        marginTop: '3px',
                        padding: '1px 8px',
                        borderRadius: '4px',
                        fontWeight: 600,
                        background: computedStatus === 'Complete' ? '#f1f5f9' : computedStatus === 'Ongoing' ? '#f8fafc' : '#fef3c7',
                        color: computedStatus === 'Complete' ? '#0f172a' : computedStatus === 'Ongoing' ? '#0f172a' : '#b45309',
                        border: '1px solid #e2e8f0'
                      }}>
                        {computedStatus}
                      </span>
                    </div>
                    <div style={{ borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', fontWeight: 600, padding: '1px 5px', borderRadius: '3px', background: '#f8fafc', color: '#475569' }}>
                        <span>Proc:</span> <span style={{ color: '#0f172a', fontFamily: 'monospace' }}>{procPct}%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', fontWeight: 600, padding: '1px 5px', borderRadius: '3px', background: '#f8fafc', color: '#475569' }}>
                        <span>Inv:</span> <span style={{ color: '#0f172a', fontFamily: 'monospace' }}>{invPct}%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', fontWeight: 600, padding: '1px 5px', borderRadius: '3px', background: '#f8fafc', color: '#475569' }}>
                        <span>Del:</span> <span style={{ color: '#0f172a', fontFamily: 'monospace' }}>{delPct}%</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Order Value</span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>R {formatNum2(valueInclVat)}</span>
                    </div>
                    {totalCreditVal > 0 && (
                      <div 
                        style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center', cursor: 'pointer', background: '#fee2e2', borderRadius: '6px', padding: '2px 6px' }}
                        onClick={() => setSalesTrackerCreditsOpen(true)}
                        title="Click to view Credited Items & Returns"
                      >
                        <span style={{ fontSize: '9px', color: '#b91c1c', textTransform: 'uppercase', display: 'block', fontWeight: 700, letterSpacing: '0.04em' }}>Credits</span>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#b91c1c', display: 'block', marginTop: '1px', fontFamily: 'monospace' }}>-R {formatNum2(totalCreditVal)}</span>
                      </div>
                    )}
                    <div style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Paid</span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>R {formatNum2(orderPaidAmount)}</span>
                    </div>
                    <div style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Outstanding</span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: balanceOutstanding > 0 ? '#b45309' : '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>R {formatNum2(balanceOutstanding)}</span>
                    </div>
                    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Margin</span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: overallMargin < 39 ? '#dc2626' : '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>{overallMargin}%</span>
                    </div>
                  </div>
                );
              })()}
            </div>


            {/* SALES TRACKER MIRROR VIEW TITLE */}
            <div style={{ padding: '0 4px', fontSize: '12px', fontWeight: 700, color: 'var(--text-info)', textTransform: 'uppercase', letterSpacing: '0.8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              📈 Sales Tracker Mirror View
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              {/* COMPACT ORDER DETAILS HEADER */}
              <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '15px', fontSize: '12px', color: 'var(--text-secondary)', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      📋 Order Registration Details
                    </span>
                    {!showHeaderDetails && (
                      <>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px' }}><strong>Company:</strong> {clientCompany || '—'}</span>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px' }}><strong>Project:</strong> {projectFullName || '—'}</span>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px' }}><strong>PM Name:</strong> {pmName || '—'}</span>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px' }}><strong>PF:</strong> {pfNumber || '—'}</span>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <strong style={{ color: 'var(--text-info)' }}>⚡ Expected Deposit:</strong>
                          <span className={`badge ${expectedDepositMonth === 'TBC' || !expectedDepositMonth ? 'b-warning' : 'b-info'}`} style={{ fontSize: '11px', fontWeight: 700 }}>
                            {expectedDepositMonth || 'TBC'}
                          </span>
                        </span>
                      </>
                    )}
                  </div>
                  <button 
                    type="button" 
                    className="btn btn-sm btn-ghost" 
                    onClick={() => setShowHeaderDetails(!showHeaderDetails)}
                    style={{ fontSize: '11px', padding: '4px 10px', border: '1px solid var(--border)', height: '28px', borderRadius: '6px' }}
                  >
                    {showHeaderDetails ? 'Collapse Details ▲' : 'View Details ▼'}
                  </button>
                </div>
                
                {showHeaderDetails && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px 18px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                    {/* Company */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Company</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 600 }}>{clientCompany || '—'}</span>
                    </div>

                    {/* Project */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Project Details</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 600 }}>{projectFullName || '—'}</span>
                    </div>

                    {/* Delivery Address */}
                    <div style={{ gridColumn: 'span 2' }}>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Delivery Address</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{deliveryAddress || '—'}</span>
                    </div>

                    {/* PM Name */}
                    <div style={{ gridColumn: 'span 2' }}>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>PM Name</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 600 }}>{pmName || '—'}</span>
                    </div>

                    {/* Expected Deposit Month */}
                    <div style={{ gridColumn: 'span 2', background: 'rgba(59, 130, 246, 0.06)', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                      <span style={{ fontSize: '10.5px', color: 'var(--text-info)', textTransform: 'uppercase', display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                        ⚡ Expected Deposit Month (KPI 3 Pipeline Schedule)
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <select
                          className="form-control"
                          style={{ height: '30px', fontSize: '12px', fontWeight: 600, maxWidth: '240px' }}
                          value={expectedDepositMonth || 'TBC'}
                          onChange={e => setExpectedDepositMonth(e.target.value)}
                        >
                          <option value="TBC">TBC (Unscheduled / Hidden from KPI 3)</option>
                          {(() => {
                            const options = [];
                            const now = new Date();
                            const curYear = now.getFullYear();
                            const curMonth = now.getMonth();
                            const monthNames = [
                              'January', 'February', 'March', 'April', 'May', 'June',
                              'July', 'August', 'September', 'October', 'November', 'December'
                            ];
                            for (let i = 0; i < 18; i++) {
                              const d = new Date(curYear, curMonth + i, 1);
                              const label = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
                              options.push(<option key={label} value={label}>{label}</option>);
                            }
                            return options;
                          })()}
                        </select>
                        <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                          {expectedDepositMonth === 'TBC' || !expectedDepositMonth 
                            ? '⚠️ Excluded from KPI 3 Monthly Columns' 
                            : `✅ Projected in KPI 3 under ${expectedDepositMonth}`}
                        </span>
                      </div>
                    </div>

                    {/* Date Created */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Date Created</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{orderDate || '—'}</span>
                    </div>

                    {/* Quotation Sent */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Quotation Sent</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{quotationSentDate || '—'}</span>
                    </div>

                    {/* Class */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Class</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{projectClass || '—'}</span>
                    </div>

                    {/* Tier */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Tier</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{projectTier || '—'}</span>
                    </div>

                    {/* File Source */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>File Source</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{fileSource || '—'}</span>
                    </div>

                    {/* PF Number & Date */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>PF Number & Date</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                        {pfNumber ? `${pfNumber} (${pfDate || '—'})` : '—'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
                
                {/* TOP SUMMARY STRIP */}
                {(() => {
                  const nonCreditItems = activeOrderItems.filter(item => !item.is_credit && !item.isCredit);
                  const totalMasterQty = nonCreditItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
                  const totalMasterCost = activeOrderItems.reduce((sum, item) => sum + ((Number(item.qty) || 0) * (Number(item.unitCost) || 0)), 0);
                  const totalMasterRetailGross = activeOrderItems.reduce((sum, item) => sum + ((Number(item.qty) || 0) * (Number(item.unitRetail) || 0)), 0);
                  const totalCreditDeduction = totalCreditVal || 0;
                  const totalMasterRetail = Math.max(0, totalMasterRetailGross - totalCreditDeduction);
                  const masterDiscounted = Math.max(0, totalMasterRetail * (1 - (Number(orderDiscount) || 0) / 100));

                  // Delivery metrics calculated from items directly
                  const totalDeliveredQty = nonCreditItems.reduce((sum, item) => {
                    const defaults = getItemDefaults(item);
                    const val = item.deliveryQty !== undefined ? item.deliveryQty : defaults.deliveryQty;
                    return sum + (Number(val) || 0);
                  }, 0);
                  
                  // Financial invoice metrics calculated from items directly
                  const totalInvoicedRetail = activeOrderItems.reduce((sum, item) => {
                    const defaults = getItemDefaults(item);
                    const val = item.invoiceValue !== undefined ? item.invoiceValue : defaults.invoiceValue;
                    return sum + (Number(val) || 0);
                  }, 0);
                  const invoicedDiscounted = Math.max(0, totalInvoicedRetail * (1 - (Number(orderDiscount) || 0) / 100));
                  
                  const remainingToInvoice = Math.max(0, masterDiscounted - invoicedDiscounted);
                  const backOrderQty = Math.max(0, totalMasterQty - totalDeliveredQty);
                  const totalStockOnHand = nonCreditItems.reduce((sum, item) => {
                    const defaults = getItemDefaults(item);
                    const val = item.stockStatus === 'All Stock on Hand' ? item.qty : (item.stockOnHand !== undefined ? item.stockOnHand : defaults.stockOnHand || 0);
                    return sum + (Number(val) || 0);
                  }, 0);

                  return (
                    <>
                      {/* ORDER-LEVEL IMPORTANT NOTES */}
                      {currentSelectedOrder?.notes && (
                        <div style={{
                          background: 'rgba(59, 130, 246, 0.08)',
                          border: '1.5px solid rgba(59, 130, 246, 0.35)',
                          borderRadius: '8px',
                          padding: '12px 16px',
                          marginBottom: '16px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '12px',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                        }}>
                          <span style={{ fontSize: '18px', lineHeight: 1 }}>📝</span>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '3px' }}>
                              Order Notes & Special Instructions
                            </div>
                            <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                              {currentSelectedOrder.notes}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ITEM-BY-ITEM TRACKING SHEET */}
                      <div className="card" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '12px', flexWrap: 'wrap', gap: '12px' }}>
                          <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            📋 Hardware Item Ledger & Fulfillment
                            {activeTab === 'purchasing' && (
                              <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '4px', background: 'rgba(59, 130, 246, 0.15)', color: 'var(--text-info)' }}>
                                Stock on Hand: {totalStockOnHand} / {totalMasterQty} total
                              </span>
                            )}
                            {activeTab === 'purchasing' && currentSelectedOrder && (
                              <button
                                type="button"
                                className="btn btn-sm"
                                style={{
                                  height: '26px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '0 10px',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  background: currentSelectedOrder.stock_checked ? '#dcfce7' : '#ffffff',
                                  color: currentSelectedOrder.stock_checked ? '#16a34a' : '#0f172a',
                                  border: currentSelectedOrder.stock_checked ? '1px solid #86efac' : '1px solid #cbd5e1',
                                }}
                                onClick={async () => {
                                  const po = currentSelectedOrder.po_number || currentSelectedOrder.id;
                                  const nextVal = !currentSelectedOrder.stock_checked;
                                  try {
                                    const res = await fetch(`${API_BASE}/api/workspace/orders/${encodeURIComponent(po)}/stock-checked`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ stock_checked: nextVal, checked_by: user?.name || user?.email || 'Team' }),
                                    });
                                    if (res.ok) {
                                      currentSelectedOrder.stock_checked = nextVal;
                                      if (refreshProjects) refreshProjects();
                                      alert(nextVal ? `Order ${po} marked as Stock Checked! Purchasing has been notified.` : `Order ${po} unmarked from Stock Checked.`);
                                    }
                                  } catch (err) {
                                    alert('Failed to update stock checked status');
                                  }
                                }}
                              >
                                {currentSelectedOrder.stock_checked ? '✓ Stock Checked (Ready for Purchasing)' : 'Mark Stock Checked ✓'}
                              </button>
                            )}
                          </h4>
                          
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            {totalCreditVal > 0 && (
                              <button
                                type="button"
                                className="btn btn-sm"
                                style={{
                                  background: 'rgba(239, 68, 68, 0.12)',
                                  border: '1px solid rgba(239, 68, 68, 0.35)',
                                  color: 'var(--text-danger)',
                                  fontWeight: 700,
                                  fontSize: '11px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  cursor: 'pointer',
                                  height: '32px'
                                }}
                                onClick={() => setSalesTrackerCreditsOpen(!salesTrackerCreditsOpen)}
                              >
                                🔴 {salesTrackerCreditsOpen ? 'Hide Credited Items ˄' : `Credited Items (${erpCreditedItems.length || orderCreditNotes.length || 1}) ˅`}
                              </button>
                            )}
                            {activeTab !== 'order' && (
                              <button
                                className="btn btn-sm"
                                onClick={() => {
                                  if (activeTab === 'purchasing') {
                                    navigate('/purchasing', { state: { filterOrderId: selectedOrderId } });
                                  } else if (activeTab === 'invoicing') {
                                    navigate('/invoices');
                                  } else if (activeTab === 'delivery') {
                                    navigate('/logistics', { state: { filterOrderId: selectedOrderId } });
                                  }
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  border: '1px solid var(--border)',
                                  color: 'var(--text-info)',
                                  height: '32px'
                                }}
                              >
                                {activeTab === 'purchasing' ? '⚙️ Open Purchasing Ledger' : 
                                 activeTab === 'invoicing' ? '💵 Open Invoices Ledger' : '🚚 Open Logistics Ledger'}
                              </button>
                            )}

                            {/* Admin / Procurement Cost & Margin View Toggle */}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => setMarginMode(marginMode === 'supplier' ? 'pm' : 'supplier')}
                                className="btn btn-sm"
                                style={{
                                  borderRadius: '8px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  height: '32px',
                                  background: marginMode === 'supplier' ? 'rgba(239, 68, 68, 0.12)' : 'var(--bg-primary)',
                                  color: marginMode === 'supplier' ? '#ef4444' : 'var(--text-secondary)',
                                  border: marginMode === 'supplier' ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid var(--border)',
                                  cursor: 'pointer'
                                }}
                                title={marginMode === 'supplier' ? "Currently viewing True Factory Cost & Company Margin. Click to switch to PM Cost." : "Currently viewing PM Internal Cost & PM Margin. Click to switch to True Factory Cost."}
                              >
                                {marginMode === 'supplier' ? <Unlock size={14} color="#ef4444" /> : <Lock size={14} />}
                                <span>{marginMode === 'supplier' ? '🔒 True Factory Margins' : 'PM Margins (Internal Cost)'}</span>
                              </button>
                            )}

                            {/* Phase tabs */}
                            <div style={{ display: 'flex', gap: '4px', background: '#f8fafc', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                            {[
                              { id: 'order', label: 'Order Spec' },
                              { id: 'purchasing', label: 'Purchasing & Receiving' },
                              { id: 'invoicing', label: 'Invoicing' },
                              { id: 'delivery', label: 'Delivery Logistics' }
                            ].map(tab => {
                              const isActive = activeTab === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setActiveTab(tab.id)}
                                  className="btn btn-sm"
                                  style={{
                                    padding: '6px 14px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: isActive ? '#0f172a' : 'transparent',
                                    color: isActive ? '#ffffff' : '#64748b',
                                    transition: 'all 0.15s ease',
                                    boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
                                  }}
                                >
                                  {tab.label}
                                </button>
                              );
                            })}
                          </div>
                          </div>
                        </div>

                        {/* Bulk Legacy Baseline Action Bar */}
                        {selectedLedgerItemIds.size > 0 && (
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '12px',
                            background: 'linear-gradient(90deg, rgba(245, 158, 11, 0.15) 0%, rgba(59, 130, 246, 0.1) 100%)',
                            border: '1px solid rgba(245, 158, 11, 0.4)',
                            borderRadius: '6px',
                            padding: '10px 16px',
                            marginBottom: '12px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                ⚡ {selectedLedgerItemIds.size} row{selectedLedgerItemIds.size > 1 ? 's' : ''} selected
                              </span>
                              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                (1-Click Historical Fulfillment Baseline)
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                                Mark as Legacy:
                              </span>
                              <button
                                type="button"
                                className="btn btn-xs"
                                onClick={() => handleApplyLegacyBaseline('ALL')}
                                style={{
                                  background: '#f59e0b',
                                  color: '#000',
                                  fontWeight: 700,
                                  borderRadius: '4px',
                                  padding: '5px 10px',
                                  border: 'none',
                                  cursor: 'pointer'
                                }}
                                title="Fills PO, GRN, and Invoicing balances so item reflects 100% completed"
                              >
                                ⚖️ All (PO, GRN & Inv)
                              </button>
                              <button
                                type="button"
                                className="btn btn-xs"
                                onClick={() => handleApplyLegacyBaseline('PROC')}
                                style={{
                                  background: 'rgba(59, 130, 246, 0.2)',
                                  color: 'var(--text-info)',
                                  border: '1px solid rgba(59, 130, 246, 0.4)',
                                  fontWeight: 600,
                                  borderRadius: '4px',
                                  padding: '5px 10px',
                                  cursor: 'pointer'
                                }}
                                title="Fills only PO and GRN balance"
                              >
                                📦 PO & GRN Only
                              </button>
                              <button
                                type="button"
                                className="btn btn-xs"
                                onClick={() => handleApplyLegacyBaseline('INVOICE')}
                                style={{
                                  background: 'rgba(16, 185, 129, 0.2)',
                                  color: 'var(--text-success)',
                                  border: '1px solid rgba(16, 185, 129, 0.4)',
                                  fontWeight: 600,
                                  borderRadius: '4px',
                                  padding: '5px 10px',
                                  cursor: 'pointer'
                                }}
                                title="Fills only Invoicing balance"
                              >
                                💵 Invoice Only
                              </button>
                              <div style={{ width: '1px', height: '20px', background: 'var(--border-strong)', margin: '0 4px' }} />
                              <button
                                type="button"
                                className="btn btn-xs"
                                onClick={handleClearLegacyBaseline}
                                style={{
                                  background: 'rgba(239, 68, 68, 0.15)',
                                  color: 'var(--text-danger)',
                                  border: '1px solid rgba(239, 68, 68, 0.3)',
                                  fontWeight: 600,
                                  borderRadius: '4px',
                                  padding: '5px 10px',
                                  cursor: 'pointer'
                                }}
                                title="Strips [LEGACY] placeholder baseline and restores live Palladium values"
                              >
                                ✕ Clear Legacy
                              </button>
                              <button
                                type="button"
                                className="btn btn-xs btn-ghost"
                                onClick={() => setSelectedLedgerItemIds(new Set())}
                                style={{ color: 'var(--text-secondary)', fontSize: '11px' }}
                              >
                                Deselect
                              </button>
                            </div>
                          </div>
                        )}
                        
                        <div style={{ overflowX: 'auto', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px' }}>
                          <table className="table" style={{ margin: 0, fontSize: '12px', verticalAlign: 'middle', borderCollapse: 'separate', borderSpacing: '0', minWidth: activeTab === 'purchasing' ? '1380px' : activeTab === 'order' ? '1140px' : activeTab === 'invoicing' ? '1140px' : '1240px' }}>
                            <thead>
                              <tr style={{ background: 'var(--bg-secondary)' }}>
                                <th colSpan={9} style={{ background: 'rgba(0,0,0,0.1)', textAlign: 'center', borderRight: '1px solid var(--border-strong)', fontWeight: 700, fontSize: '11px' }}>CORE FITTING DETAILS</th>
                                
                                {activeTab === 'order' && (
                                  <th 
                                    colSpan={6} 
                                    style={{ background: 'rgba(255, 255, 255, 0.02)', textAlign: 'center', borderRight: '1px solid var(--border-strong)', fontWeight: 700, fontSize: '11px' }}
                                  >
                                    COSTS & SPEC DETAILS
                                  </th>
                                )}

                                {activeTab === 'purchasing' && (
                                  <th 
                                    colSpan={10} 
                                    style={{ background: 'rgba(59, 130, 246, 0.1)', textAlign: 'center', borderRight: '1px solid var(--border-strong)', fontWeight: 700, fontSize: '11px', color: 'var(--text-info)' }}
                                  >
                                    PHASE 1: PROCUREMENT & RECEIVING
                                  </th>
                                )}

                                {activeTab === 'invoicing' && (
                                  <th 
                                    colSpan={5} 
                                    style={{ background: 'rgba(245, 158, 11, 0.1)', textAlign: 'center', borderRight: '1px solid var(--border-strong)', fontWeight: 700, fontSize: '11px', color: 'var(--text-warning)' }}
                                  >
                                    PHASE 2: INVOICING
                                  </th>
                                )}

                                {activeTab === 'delivery' && (
                                  <th 
                                    colSpan={5} 
                                    style={{ background: 'rgba(236, 72, 153, 0.1)', textAlign: 'center', fontWeight: 700, fontSize: '11px', color: 'var(--text-danger)' }}
                                  >
                                    PHASE 3: DELIVERY LOGISTICS
                                  </th>
                                )}
                              </tr>
                              <tr style={{ background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-strong)' }}>
                                <th style={{ width: '38px', textAlign: 'center', padding: '4px' }}>
                                  <input
                                    type="checkbox"
                                    checked={
                                      groupedItems.filter(i => !(i.is_credit || i.isCredit)).length > 0 &&
                                      groupedItems.filter(i => !(i.is_credit || i.isCredit)).every(i => (i.itemIds || [i.id]).every(id => selectedLedgerItemIds.has(id)))
                                    }
                                    onChange={(e) => {
                                      const nonCredit = groupedItems.filter(i => !(i.is_credit || i.isCredit));
                                      if (e.target.checked) {
                                        const next = new Set(selectedLedgerItemIds);
                                        nonCredit.forEach(item => {
                                          (item.itemIds || [item.id]).forEach(id => next.add(id));
                                        });
                                        setSelectedLedgerItemIds(next);
                                      } else {
                                        const next = new Set(selectedLedgerItemIds);
                                        nonCredit.forEach(item => {
                                          (item.itemIds || [item.id]).forEach(id => next.delete(id));
                                        });
                                        setSelectedLedgerItemIds(next);
                                      }
                                    }}
                                    title="Select / Deselect all hardware ledger items"
                                    style={{ cursor: 'pointer' }}
                                  />
                                </th>
                                <th style={{ width: '50px', textAlign: 'center' }}>Qty</th>
                                <th style={{ width: '100px' }}>1:1 Code</th>
                                <th style={{ width: '55px', textAlign: 'center' }} title="Plan Drawing Breakdown">Plans</th>
                                <th style={{ width: '130px' }}>Item Code</th>
                                <th style={{ width: '250px' }}>Description</th>
                                <th style={{ width: '90px', textAlign: 'right' }}>Unit Retail</th>
                                <th style={{ width: '100px', textAlign: 'right' }}>Total Retail</th>
                                <th style={{ width: '150px', textAlign: 'center', borderRight: '1px solid var(--border-strong)' }}>Fulfillment</th>
                                
                                {activeTab === 'order' && (
                                  <>
                                    <th style={{ width: '90px', textAlign: 'right', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                      {isSupplierMarginMode ? '🔒 Factory Cost' : 'Cost'}
                                    </th>
                                    <th style={{ width: '90px', textAlign: 'right', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                      {isSupplierMarginMode ? '🔒 Total Factory' : 'Total Cost'}
                                    </th>
                                    <th style={{ width: '65px', textAlign: 'center', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                      {isSupplierMarginMode ? '🔒 Margin' : 'Margin'}
                                    </th>
                                    <th style={{ width: '90px' }}>Brand</th>
                                    <th style={{ width: '100px' }}>Supplier</th>
                                    <th style={{ width: '120px', borderRight: '1px solid var(--border-strong)' }}>Fitting Type</th>
                                  </>
                                )}

                                {activeTab === 'purchasing' && (
                                  <>
                                    <th style={{ width: '155px' }}>Stock Status</th>
                                    <th style={{ width: '90px', textAlign: 'center' }}>Stock on Hand</th>
                                    <th style={{ width: '100px' }}>PO Reference</th>
                                    <th style={{ width: '120px' }}>Supplier</th>
                                    <th style={{ width: '100px' }}>Date Ordered</th>
                                    <th style={{ width: '70px', textAlign: 'center' }}>Qty Ord</th>
                                    <th style={{ width: '100px', borderRight: '1px solid var(--border-strong)' }}>Delivery ETA</th>
                                    <th style={{ width: '70px', textAlign: 'center' }}>Qty Rec</th>
                                    <th style={{ width: '110px' }}>GRN Reference</th>
                                    <th style={{ width: '100px' }}>Date Rec</th>
                                    <th style={{ width: '100px', textAlign: 'right', borderRight: '1px solid var(--border-strong)' }}>Rec Value</th>
                                  </>
                                )}

                                {activeTab === 'invoicing' && (
                                  <>
                                    <th style={{ width: '70px', textAlign: 'center' }}>Qty Inv</th>
                                    <th style={{ width: '100px' }}>Invoice Ref</th>
                                    <th style={{ width: '100px' }}>Date Inv</th>
                                    <th style={{ width: '100px', textAlign: 'right' }}>Inv Value</th>
                                    <th style={{ width: '100px', textAlign: 'right', borderRight: '1px solid var(--border-strong)' }}>Outstanding</th>
                                  </>
                                )}

                                {activeTab === 'delivery' && (
                                  <>
                                    <th style={{ width: '70px', textAlign: 'center' }}>Qty Del</th>
                                    <th style={{ width: '100px' }}>Date Del</th>
                                    <th style={{ width: '100px' }}>Status</th>
                                    <th style={{ width: '200px' }}>User Comments</th>
                                    <th>Waybill Log</th>
                                  </>
                                )}
                              </tr>
                            </thead>
                            <tbody onKeyDown={handleSpreadsheetKeyDown} onPaste={handleSpreadsheetPaste}>
                              {groupedItems.filter(item => !(item.is_credit || item.isCredit)).map((item, rowIndex) => {
                                const effectiveUnitCost = isSupplierMarginMode ? (item.supplierCost || item.unitCost || 0) : (item.unitCost || 0);
                                const lineMargin = item.unitRetail > 0 ? ((item.unitRetail - effectiveUnitCost) / item.unitRetail) * 100 : 0;
                                const isLowMargin = lineMargin < 39;

                                const poRefVal = item.poRef;
                                const poSupplierVal = item.poSupplier;
                                const poDateVal = item.poDate;
                                const poQtyOrderedVal = item.poQtyOrdered;
                                const poEtaVal = item.poEta;

                                const receivedDateVal = item.receivedDate;
                                const receivedQtyVal = item.receivedQty;

                                const invoiceQtyVal = item.invoiceQty;
                                const invoiceRefVal = item.invoiceRef;
                                const invoiceDateVal = item.invoiceDate;
                                const invoiceValueVal = item.invoiceValue;

                                const deliveryQtyVal = item.deliveryQty;
                                const deliveryDateVal = item.deliveryDate;
                                const deliveryStatusVal = item.deliveryStatus;
                                const deliveryNotesVal = item.deliveryNotes;

                                const calculatedValueReceived = Number(receivedQtyVal) * (item.unitCost || 0);
                                const totalRetailPrice = item.qty * (item.unitRetail || 0);
                                const rowCredQ = getItemCreditSettledQty(item, orderCreditNotes);
                                const creditedValueSettled = rowCredQ * (item.unitRetail || 0);
                                const calculatedOutstandingInvoiceValue = Math.max(0, totalRetailPrice - (Number(invoiceValueVal) || 0) - creditedValueSettled);

                                const targetItemIds = item.itemIds || [item.id];
                                const isRowSelected = targetItemIds.every(id => selectedLedgerItemIds.has(id));

                                return (
                                  <tr 
                                    key={item.id} 
                                    style={{
                                      borderBottom: '1px solid var(--border)',
                                      backgroundColor: isRowSelected ? 'rgba(245, 158, 11, 0.06)' : undefined
                                    }}
                                  >
                                    <td style={{ textAlign: 'center', padding: '4px' }}>
                                      <input
                                        type="checkbox"
                                        checked={isRowSelected}
                                        onChange={(e) => {
                                          const next = new Set(selectedLedgerItemIds);
                                          if (e.target.checked) {
                                            targetItemIds.forEach(id => next.add(id));
                                          } else {
                                            targetItemIds.forEach(id => next.delete(id));
                                          }
                                          setSelectedLedgerItemIds(next);
                                        }}
                                        title="Select item for legacy baseline action"
                                        style={{ cursor: 'pointer' }}
                                      />
                                    </td>
                                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{item.qty}</td>
                                    <td style={{ fontFamily: 'monospace' }}>{item.oneOneCode || '—'}</td>
                                    <td style={{ textAlign: 'center', padding: '4px 6px' }}>
                                      {item.planBreakdown && item.planBreakdown.length > 0 ? (
                                        <button
                                          type="button"
                                          className="btn btn-xs btn-ghost"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setPlanBreakdownModalItem(item);
                                          }}
                                          title={`View Plan Locations: ${item.type || '—'}`}
                                          style={{
                                            padding: '3px 7px',
                                            fontSize: '12px',
                                            color: 'var(--text-info)',
                                            background: 'rgba(59, 130, 246, 0.1)',
                                            borderRadius: '4px',
                                            border: '1px solid rgba(59, 130, 246, 0.3)',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            minHeight: '24px',
                                            height: '24px'
                                          }}
                                        >
                                          🔍
                                        </button>
                                      ) : (
                                        <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>—</span>
                                      )}
                                    </td>
                                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-info)' }}>{item.code || 'CUSTOM'}</td>
                                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                        <span>{item.description}</span>
                                        {item.notes && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setActiveItemNoteView({
                                                code: item.oneOneCode || item.code || 'Fitting',
                                                description: item.description,
                                                notes: item.notes
                                              });
                                            }}
                                            style={{
                                              padding: '1px 6px',
                                              fontSize: '10px',
                                              borderRadius: '4px',
                                              background: 'rgba(245, 158, 11, 0.18)',
                                              border: '1px solid #f59e0b',
                                              color: '#d97706',
                                              cursor: 'pointer',
                                              display: 'inline-flex',
                                              alignItems: 'center',
                                              gap: '3px',
                                              flexShrink: 0
                                            }}
                                            title={`Note: ${item.notes}`}
                                          >
                                            <span>📝</span>
                                            <span style={{ fontWeight: 700 }}>Note</span>
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(item.unitRetail || 0)}</td>
                                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(item.qty * (item.unitRetail || 0))}</td>
                                    <td style={{ borderRight: '1px solid var(--border-strong)', padding: '4px 6px', verticalAlign: 'middle' }}>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '10px' }}>
                                        {/* Procured Badge */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(74, 222, 128, 0.08)', padding: '2px 4px', borderRadius: '4px' }}>
                                          <span style={{ color: '#4ade80', fontWeight: 600 }}>Proc:</span>
                                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-primary)' }}>
                                            {item.is_credit ? '—' : ((item.itemType || item.item_type) === 'Service' ? '100%' : (item.stockStatus === 'All Stock on Hand' ? '100%' : `${Math.min(100, Math.round((((Number(item.receivedQty) || 0) + (Number(item.stockOnHand ?? item.stock_on_hand) || 0)) / (Number(item.qty) || 1)) * 100))}%`))}
                                          </span>
                                        </div>
                                        {/* Invoiced Badge */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(245, 158, 11, 0.08)', padding: '2px 4px', borderRadius: '4px' }}>
                                          <span style={{ color: '#f59e0b', fontWeight: 600 }}>Inv:</span>
                                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-primary)' }}>
                                            {(() => {
                                              if (item.is_credit) return '—';
                                              const q = Number(item.qty) || 1;
                                              const invQ = Number(item.invoiceQty) || 0;
                                              const credQ = getItemCreditSettledQty(item, orderCreditNotes);
                                              const effInv = Math.min(q, invQ + credQ);
                                              return `${Math.round((effInv / q) * 100)}%`;
                                            })()}
                                          </span>
                                        </div>
                                        {/* Delivered Badge */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(96, 165, 250, 0.08)', padding: '2px 4px', borderRadius: '4px' }}>
                                          <span style={{ color: '#60a5fa', fontWeight: 600 }}>Del:</span>
                                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-primary)' }}>
                                            {item.is_credit ? '—' : ((item.itemType || item.item_type) === 'Service' ? '100%' : `${Math.round(((item.deliveryQty || 0) / (item.qty || 1)) * 100)}%`)}
                                          </span>
                                        </div>
                                      </div>
                                    </td>

                                    {activeTab === 'order' && (
                                      <>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                          R {formatNum2(effectiveUnitCost)}
                                        </td>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                          R {formatNum2(item.qty * effectiveUnitCost)}
                                        </td>
                                        <td style={{ textAlign: 'center', fontWeight: 700, color: isSupplierMarginMode ? '#ef4444' : (isLowMargin ? 'var(--text-danger)' : 'var(--text-success)') }}>
                                          {Math.round(lineMargin)}%
                                        </td>
                                        <td>{item.brand || '—'}</td>
                                        <td>{item.supplier || '—'}</td>
                                        <td style={{ borderRight: '1px solid var(--border-strong)', verticalAlign: 'middle', padding: '4px 8px' }}>
                                          <span style={{ fontSize: '11px', color: 'var(--text-primary)', fontWeight: 500 }}>
                                            {getFittingType(item)}
                                          </span>
                                        </td>
                                      </>
                                    )}

                                    {activeTab === 'purchasing' && (
                                      <>
                                        <td style={{ padding: 0 }}>
                                          <select 
                                            className="gs-cell-select" 
                                            value={item.stockStatus || ''}
                                            data-row={rowIndex}
                                            data-col="stockStatus"
                                            onChange={(e) => handleStockStatusChange(item.itemIds, e.target.value)}
                                            style={{
                                              fontWeight: '600',
                                              padding: '4px',
                                              color: (item.stockStatus === 'All Stock on Hand') ? '#4ade80' : 
                                                     (item.stockStatus === 'Partial Stock on Hand') ? '#60a5fa' : 'var(--text-primary)',
                                              backgroundColor: 'transparent',
                                              border: 'none',
                                              outline: 'none',
                                              width: '100%',
                                              height: '100%'
                                            }}
                                          >
                                            <option value="">—</option>
                                            <option value="All Stock on Hand">All Stock on Hand</option>
                                            <option value="Partial Stock on Hand">Partial Stock on Hand</option>
                                            <option value="To Be Ordered">To Be Ordered</option>
                                          </select>
                                        </td>
                                        <td style={{ padding: 0 }}>
                                          <input 
                                            type="number" 
                                            className="gs-cell-input" 
                                            style={{ textAlign: 'center', fontWeight: 'bold', opacity: item.stockStatus === 'All Stock on Hand' ? 0.5 : 1 }}
                                            value={item.stockStatus === 'All Stock on Hand' ? item.qty : (item.stockOnHand !== undefined ? item.stockOnHand : 0)}
                                            disabled={item.stockStatus === 'All Stock on Hand'}
                                            data-row={rowIndex}
                                            data-col="stockOnHand"
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'stockOnHand', Math.max(0, parseInt(e.target.value) || 0))}
                                          />
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', fontFamily: 'monospace', color: 'var(--text-info)', fontWeight: 500 }}>
                                          {renderDocLinks(poRefVal, '/purchasing', selectedProjectKey, item, 'purchasing')}
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                                          {poSupplierVal || '—'}
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                                          {poDateVal || '—'}
                                        </td>
                                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                          {poQtyOrderedVal || 0}
                                        </td>
                                        <td style={{ padding: '8px', borderRight: '1px solid var(--border-strong)', color: 'var(--text-info)', fontWeight: 500 }}>
                                          {poEtaVal || '—'}
                                        </td>
                                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                          {receivedQtyVal || 0}
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', fontFamily: 'monospace', color: 'var(--text-info)', fontWeight: 500 }}>
                                          {renderDocLinks(item.receivedRef, '/purchasing', selectedProjectKey, item, 'receiving')}
                                        </td>
                                        <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>
                                          {receivedDateVal || '—'}
                                        </td>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, borderRight: '1px solid var(--border-strong)', color: 'var(--text-success)', paddingRight: '10px' }}>
                                          R {formatNum2(calculatedValueReceived)}
                                        </td>
                                      </>
                                    )}

                                    {activeTab === 'invoicing' && (
                                      <>
                                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                          {invoiceQtyVal || 0}
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', fontFamily: 'monospace', color: 'var(--text-info)', fontWeight: 500 }}>
                                          {renderDocLinks(invoiceRefVal, '/invoices', selectedProjectKey, item, 'invoicing')}
                                        </td>
                                        <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>
                                          {invoiceDateVal || '—'}
                                        </td>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, paddingRight: '10px' }}>
                                          R {formatNum2(invoiceValueVal)}
                                        </td>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, borderRight: '1px solid var(--border-strong)', color: calculatedOutstandingInvoiceValue > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', paddingRight: '10px' }}>
                                          R {formatNum2(calculatedOutstandingInvoiceValue)}
                                        </td>
                                      </>
                                    )}

                                    {activeTab === 'delivery' && (
                                      <>
                                        <td style={{ padding: 0, textAlign: 'center' }}>
                                          <input 
                                            type="number" 
                                            className="gs-cell-input" 
                                            style={{
                                              border: (deliveryQtyVal > (item.stockStatus === 'All Stock on Hand' ? item.qty : receivedQtyVal + (item.stockStatus === 'Partial Stock on Hand' ? (item.qty - poQtyOrderedVal) : 0))) ? '1.5px dashed #ef4444' : ''
                                            }}
                                            value={deliveryQtyVal}
                                            data-row={rowIndex}
                                            data-col="deliveryQty"
                                            disabled={true}
                                            title={(deliveryQtyVal > (item.stockStatus === 'All Stock on Hand' ? item.qty : receivedQtyVal + (item.stockStatus === 'Partial Stock on Hand' ? (item.qty - poQtyOrderedVal) : 0))) ? "Warning: Qty Delivered exceeds Qty Received/In-stock" : ""}
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'deliveryQty', Math.max(0, parseInt(e.target.value) || 0))}
                                          />
                                        </td>
                                        <td style={{ padding: 0 }}>
                                          <input 
                                            type="date" 
                                            className="gs-cell-input" 
                                            style={{ colorScheme: 'dark' }}
                                            value={toInputDate(deliveryDateVal)}
                                            data-row={rowIndex}
                                            data-col="deliveryDate"
                                            disabled={true}
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'deliveryDate', e.target.value)}
                                          />
                                        </td>
                                        <td style={{ padding: 0 }}>
                                          <select 
                                            className="gs-cell-select" 
                                            value={deliveryStatusVal}
                                            data-row={rowIndex}
                                            data-col="deliveryStatus"
                                            disabled={true}
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'deliveryStatus', e.target.value)}
                                          >
                                            <option>Pending</option>
                                            <option>Partial</option>
                                            <option>Delivered</option>
                                          </select>
                                        </td>
                                        <td style={{ padding: 0 }}>
                                          <input 
                                            type="text" 
                                            className="gs-cell-input" 
                                            placeholder="e.g. comments..."
                                            value={item.deliveryComments || ''}
                                            data-row={rowIndex}
                                            data-col="deliveryComments"
                                            disabled={true}
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'deliveryComments', e.target.value)}
                                          />
                                        </td>
                                        <td style={{ padding: '4px 8px', fontSize: '11px', verticalAlign: 'middle', background: 'rgba(0,0,0,0.03)' }}>
                                          {item.deliveryHistory && item.deliveryHistory.length > 0 ? (
                                            <button
                                              type="button"
                                              className="btn btn-xs btn-outline"
                                              style={{ textTransform: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                                              onClick={() => setWaybillHistoryModalItem(item)}
                                            >
                                              📦 {item.deliveryHistory.length} Waybill{item.deliveryHistory.length > 1 ? 's' : ''} ({item.deliveryQty} units)
                                            </button>
                                          ) : (
                                            <span style={{ color: 'var(--text-tertiary)' }}>{item.deliveryNotes || '—'}</span>
                                          )}
                                        </td>
                                      </>
                                    )}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* COLLAPSIBLE CREDITS SECTION AT THE BOTTOM OF THE LEDGER */}
                        {erpCreditedItems.length > 0 && (
                          <div style={{ marginTop: '20px', borderTop: '2px solid var(--border-danger)', paddingTop: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                              <h4 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-danger)', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                                🔴 Credited Items & Returns (Allocated from Palladium ERP — {erpCreditedItems.length} line item{erpCreditedItems.length === 1 ? '' : 's'})
                              </h4>
                              <button 
                                type="button" 
                                className="btn btn-sm btn-ghost" 
                                style={{ padding: '2px 8px', fontSize: '11px', color: 'var(--text-danger)', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}
                                onClick={() => setSalesTrackerCreditsOpen(!salesTrackerCreditsOpen)}
                              >
                                {salesTrackerCreditsOpen ? 'Collapse ˄' : 'Expand ˅'}
                              </button>
                            </div>
                            {salesTrackerCreditsOpen && (
                              <div style={{ overflowX: 'auto', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px' }}>
                                <table className="table" style={{ margin: 0, fontSize: '12px', verticalAlign: 'middle', borderCollapse: 'collapse', width: '100%', minWidth: '900px' }}>
                                  <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.08)', color: 'var(--text-danger)', fontWeight: 700 }}>
                                      <th style={{ padding: '8px 12px', width: '70px', textAlign: 'center' }}>Qty</th>
                                      <th style={{ padding: '8px 12px', width: '140px' }}>Credit Note #</th>
                                      <th style={{ padding: '8px 12px', width: '110px' }}>Date Issued</th>
                                      <th style={{ padding: '8px 12px', width: '160px' }}>Item Code</th>
                                      <th style={{ padding: '8px 12px' }}>Description</th>
                                      <th style={{ padding: '8px 12px', width: '110px', textAlign: 'right' }}>Unit Retail</th>
                                      <th style={{ padding: '8px 12px', width: '120px', textAlign: 'right' }}>Total Credited</th>
                                      <th style={{ padding: '8px 12px', width: '140px' }}>Allocated By</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {erpCreditedItems.map((item, index) => (
                                      <tr key={item.id || index} style={{ background: 'rgba(239, 68, 68, 0.03)', borderBottom: '1px solid var(--border)' }}>
                                        <td style={{ textAlign: 'center', fontWeight: 'bold', color: 'var(--text-danger)', padding: '8px 12px' }}>
                                          {item.qty}
                                        </td>
                                        <td 
                                          style={{ padding: '8px 12px', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                          onClick={() => navigate('/invoices')}
                                        >
                                          🔴 {item.creditNoteId}
                                        </td>
                                        <td style={{ padding: '8px 12px', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                                          {item.creditNoteDate || '—'}
                                        </td>
                                        <td style={{ padding: '8px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                          {item.code}
                                        </td>
                                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>
                                          {item.description}
                                        </td>
                                        <td style={{ textAlign: 'right', padding: '8px 12px', fontFamily: 'monospace' }}>
                                          R {formatNum2(item.unitRetail)}
                                        </td>
                                        <td style={{ textAlign: 'right', color: 'var(--text-danger)', fontWeight: 'bold', padding: '8px 12px', fontFamily: 'monospace' }}>
                                          -R {formatNum2(Math.abs(item.totalRetail || 0))}
                                        </td>
                                        <td style={{ padding: '8px 12px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                                          {item.allocatedBy || 'Palladium ERP'}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="card" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', marginTop: '20px' }}>
                        
                        {(() => {
                          const subTotal = totalMasterRetail;
                          const discountVal = totalMasterRetail * (Number(orderDiscount) || 0) / 100;
                          const priceExVat = masterDiscounted;
                          const calculatedVat = priceExVat * (Number(orderVatRate) / 100);
                          const totalPriceInclVat = priceExVat + calculatedVat;
                          const totalPaid = Number(orderPaidAmount) || (orderPayments || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                          const depositTarget = totalPriceInclVat * 0.7;
                          const explicitDepositPaid = (orderPayments || []).filter(p => (p.type || '').toLowerCase().includes('deposit')).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                          const explicitBalancePaid = (orderPayments || []).filter(p => (p.type || '').toLowerCase().includes('balance')).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                          const explicitInterimPaid = (orderPayments || []).filter(p => (p.type || '').toLowerCase().includes('interim')).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

                          const depositPaidVal = explicitDepositPaid > 0 ? explicitDepositPaid : Math.min(totalPaid, depositTarget);
                          const balancePaidVal = explicitBalancePaid > 0 ? explicitBalancePaid : Math.max(0, totalPaid - depositPaidVal);
                          const interimPaidVal = explicitInterimPaid;
                          const outstandingBalance = Math.max(0, totalPriceInclVat - totalPaid);

                          // 1. Spec & Cost Totals
                          const specCost = totalMasterCost;
                          const specRetail = totalMasterRetail;
                          const specMargin = specRetail > 0 ? Math.round(((specRetail - specCost) / specRetail) * 100) : 0;

                          // 2. Purchasing & Receiving Totals
                          let lastReceivedDate = '—';
                          let lastExpectedEta = '—';
                          let allReceived = true;
                          let valueReceived = 0;
                          let valueOutstandingRec = 0;

                          activeOrderItems.forEach(item => {
                            const defaults = getItemDefaults(item);
                            const qty = Number(item.qty) || 0;
                            const retail = Number(item.unitRetail) || 0;
                            const isService = (item.itemType || item.item_type) === 'Service';

                            // Service items are always fully received
                            if (isService) {
                              valueReceived += qty * retail;
                              return;
                            }

                            const receivedQty = Number(item.receivedQty !== undefined ? item.receivedQty : defaults.receivedQty) || 0;
                            const stockStatus = item.stockStatus !== undefined ? item.stockStatus : defaults.stockStatus || '';

                            if (stockStatus !== 'All Stock on Hand' && receivedQty < qty) {
                              allReceived = false;
                            }
                            
                            valueReceived += (stockStatus === 'All Stock on Hand' ? qty : receivedQty) * retail;
                            valueOutstandingRec += (stockStatus === 'All Stock on Hand' ? 0 : Math.max(0, qty - receivedQty)) * retail;

                            const rDate = item.receivedDate || defaults.receivedDate;
                            if (rDate && rDate !== '—') {
                              if (lastReceivedDate === '—' || new Date(rDate) > new Date(lastReceivedDate)) {
                                lastReceivedDate = rDate;
                              }
                            }

                            const etaDate = item.poEta || defaults.poEta;
                            if (etaDate && etaDate !== '—') {
                              if (lastExpectedEta === '—' || new Date(etaDate) > new Date(lastExpectedEta)) {
                                lastExpectedEta = etaDate;
                              }
                            }
                          });

                          if (allReceived) {
                            lastExpectedEta = 'None (All Received)';
                          }

                          // 3. Invoicing Totals
                          let valueInvoiced = 0;
                          let valueStillToInvoice = 0;
                          activeOrderItems.forEach(item => {
                            const defaults = getItemDefaults(item);
                            const invoiceQty = Number(item.invoiceQty !== undefined ? item.invoiceQty : defaults.invoiceQty) || 0;
                            const qty = Number(item.qty) || 0;
                            const retail = Number(item.unitRetail) || 0;
                            valueInvoiced += invoiceQty * retail;
                            valueStillToInvoice += Math.max(0, qty - invoiceQty) * retail;
                          });

                          // 4. Delivery Totals
                          let valueDelivered = 0;
                          let valueStillToDeliver = 0;
                          activeOrderItems.forEach(item => {
                            const defaults = getItemDefaults(item);
                            const deliveryQty = Number(item.deliveryQty !== undefined ? item.deliveryQty : defaults.deliveryQty) || 0;
                            const qty = Number(item.qty) || 0;
                            const retail = Number(item.unitRetail) || 0;
                            valueDelivered += deliveryQty * retail;
                            valueStillToDeliver += Math.max(0, qty - deliveryQty) * retail;
                          });

                          return (
                            <>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
                                <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', fontSize: '12px' }}>
                                  <span style={{ fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    🚩 Milestones & Financials Summary
                                  </span>
                                  {!showMilestones && (
                                    <div style={{ display: 'flex', gap: '15px', color: 'var(--text-secondary)' }}>
                                      <span><strong>Sub Total:</strong> R {formatNum2(subTotal)}</span>
                                      <span><strong>Excl. VAT:</strong> R {formatNum2(priceExVat)}</span>
                                      <span><strong>Total Incl. VAT:</strong> <strong style={{ color: 'var(--text-info)' }}>R {formatNum2(totalPriceInclVat)}</strong></span>
                                      <span><strong>Outstanding Balance:</strong> <strong style={{ color: outstandingBalance > 0 ? 'var(--text-warning)' : 'var(--text-success)' }}>R {formatNum2(outstandingBalance)}</strong></span>
                                    </div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-ghost"
                                  onClick={() => setShowMilestones(!showMilestones)}
                                  style={{ fontSize: '11px', padding: '4px 10px', border: '1px solid var(--border)', height: '28px', borderRadius: '6px' }}
                                >
                                  {showMilestones ? 'Collapse Milestones ▲' : 'Show Milestones & Details ▼'}
                                </button>
                              </div>

                              {showMilestones && (
                                <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 2.2fr', gap: '30px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                                  
                                  {/* LEFT SIDE: PROJECT STATUS & PAYMENTS */}
                                  <div>
                                    <h4 style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--text-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                      Project Status & Payments
                                    </h4>
                                    
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px', alignItems: 'center' }}>
                                      <div>
                                        <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Project Status</label>
                                        <select 
                                          className="form-control"
                                          style={{ height: '32px', fontSize: '12.5px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)', width: '100%', padding: '4px 8px' }}
                                          value={orderStatus}
                                          onChange={e => setOrderStatus(e.target.value)}
                                        >
                                          <option value="Pending">Pending</option>
                                          <option value="Delayed">Delayed</option>
                                          <option value="Ongoing">Ongoing</option>
                                          <option value="Complete">Complete</option>
                                          <option value="Cancelled">Cancelled</option>
                                        </select>
                                      </div>

                                      {/* Payment Viewer / Action */}
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                          💳 Order Payments
                                        </div>
                                        <button
                                          type="button"
                                          className="btn btn-sm btn-outline"
                                          style={{ width: '100%', height: '32px', fontSize: '12px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-info)' }}
                                          onClick={() => setShowPaymentViewer(true)}
                                        >
                                          🔍 View Payments (R {formatNum2(orderPaidAmount)} Paid)
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  {/* RIGHT SIDE: FINANCIAL SUMMARY & MONTHLY REALIZATION GRID */}
                                  <div style={{ borderLeft: '1.5px solid var(--border)', paddingLeft: '30px', display: 'flex', flexDirection: 'column' }}>
                                    <h4 style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--text-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                          Financial Calculations & Summaries
                                    </h4>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
                                      
                                      {/* Left Column: Traditional Financial Calculations */}
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                        {/* Sub Total */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <span style={{ color: 'var(--text-secondary)' }}>SUB TOTAL</span>
                                          <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(subTotal)}</strong>
                                        </div>

                                        {totalCreditDeduction > 0 && (
                                          <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                            <span style={{ color: 'var(--text-danger)', fontSize: '11px' }}>LESS: CREDITED (CN)</span>
                                            <strong style={{ fontFamily: 'monospace', color: 'var(--text-danger)' }}>- R {formatNum2(totalCreditDeduction)}</strong>
                                          </div>
                                        )}

                                        {/* Discount */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>DISCOUNT (%)</span>
                                            <input 
                                              type="number"
                                              className="form-control"
                                              style={{ width: '50px', height: '20px', fontSize: '11px', padding: '1px 4px', textAlign: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                                              value={orderDiscount}
                                              onChange={e => setOrderDiscount(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                                            />
                                          </div>
                                          <span style={{ fontFamily: 'monospace', color: discountVal > 0 ? 'var(--text-warning)' : 'var(--text-secondary)' }}>
                                            R {formatNum2(discountVal)}
                                          </span>
                                        </div>

                                        {/* Price Excl VAT */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <span style={{ color: 'var(--text-secondary)' }}>PRICE EXCL. VAT</span>
                                          <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(priceExVat)}</strong>
                                        </div>

                                        {/* VAT */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>VAT (%)</span>
                                            <input 
                                              type="number"
                                              className="form-control"
                                              style={{ width: '50px', height: '20px', fontSize: '11px', padding: '1px 4px', textAlign: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                                              value={orderVatRate}
                                              onChange={e => setOrderVatRate(Math.max(0, parseFloat(e.target.value) || 0))}
                                            />
                                          </div>
                                          <span style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>R {formatNum2(calculatedVat)}</span>
                                        </div>

                                        {/* Total Price Incl VAT */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '2px solid var(--border-strong)' }}>
                                          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>TOTAL PRICE INCL. VAT</span>
                                          <strong style={{ fontSize: '13px', color: 'var(--text-info)', fontFamily: 'monospace' }}>
                                            R {formatNum2(totalPriceInclVat)}
                                          </strong>
                                        </div>

                                        {/* Deposit Incl VAT */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>Deposit Paid (70% Target: R {formatNum2(totalPriceInclVat * 0.7)})</span>
                                          <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)', fontWeight: 600 }}>R {formatNum2(depositPaidVal)}</span>
                                        </div>

                                        {/* Balance Payment */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>Balance Paid (30% Target: R {formatNum2(totalPriceInclVat * 0.3)})</span>
                                          <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)', fontWeight: 600 }}>R {formatNum2(balancePaidVal)}</span>
                                        </div>

                                        {/* Interim Payment */}
                                        {interimPaidVal > 0 && (
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                            <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>Interim Payment Paid</span>
                                            <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)', fontWeight: 600 }}>R {formatNum2(interimPaidVal)}</span>
                                          </div>
                                        )}

                                        {/* Outstanding Balance */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '4px' }}>
                                          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Outstanding Balance</span>
                                          <strong style={{ fontSize: '13px', color: outstandingBalance > 0 ? 'var(--text-warning)' : 'var(--text-success)', fontFamily: 'monospace' }}>
                                            R {formatNum2(outstandingBalance)}
                                          </strong>
                                        </div>
                                      </div>

                                      {/* Right Column: Active Tab specific phase totals next to it */}
                                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'stretch' }}>
                                        {activeTab === 'order' && (
                                          <div style={{ 
                                            background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-primary) 100%)', 
                                            border: '1.5px solid var(--border)', 
                                            borderRadius: '8px', 
                                            padding: '20px',
                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center'
                                          }}>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-info)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Cost & Spec Details</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Total Cost:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(specCost)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Total Retail:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(specRetail)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Blended Margin:</span>
                                                <strong style={{ color: 'var(--text-success)', fontWeight: 700 }}>{specMargin}%</strong>
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {activeTab === 'purchasing' && (
                                          <div style={{ 
                                            background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-primary) 100%)', 
                                            border: '1.5px solid var(--border)', 
                                            borderRadius: '8px', 
                                            padding: '20px',
                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center'
                                          }}>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-info)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Purchasing & Receiving</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Last Rec Date:</span>
                                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lastReceivedDate}</span>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Last ETA:</span>
                                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lastExpectedEta}</span>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Received Value:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(valueReceived)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Outstanding:</span>
                                                <strong style={{ fontFamily: 'monospace', color: valueOutstandingRec > 0 ? 'var(--text-warning)' : 'var(--text-success)' }}>R {formatNum2(valueOutstandingRec)}</strong>
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {activeTab === 'invoicing' && (
                                          <div style={{ 
                                            background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-primary) 100%)', 
                                            border: '1.5px solid var(--border)', 
                                            borderRadius: '8px', 
                                            padding: '20px',
                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center'
                                          }}>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-info)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Invoicing Totals</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Invoiced Value:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(valueInvoiced)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Still to Invoice:</span>
                                                <strong style={{ fontFamily: 'monospace', color: valueStillToInvoice > 0 ? 'var(--text-warning)' : 'var(--text-success)' }}>R {formatNum2(valueStillToInvoice)}</strong>
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {activeTab === 'delivery' && (
                                          <div style={{ 
                                            background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-primary) 100%)', 
                                            border: '1.5px solid var(--border)', 
                                            borderRadius: '8px', 
                                            padding: '20px',
                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center'
                                          }}>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-info)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Delivery Logistics</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Delivered Value:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(valueDelivered)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Still to Deliver:</span>
                                                <strong style={{ fontFamily: 'monospace', color: valueStillToDeliver > 0 ? 'var(--text-warning)' : 'var(--text-success)' }}>R {formatNum2(valueStillToDeliver)}</strong>
                                              </div>
                                            </div>
                                          </div>
                                        )}
                                      </div>

                                    </div>

                                    {/* Monthly Realization Grid with collapse toggle */}
                                    {(() => {
                                      const parseDate = (str) => {
                                        if (!str || str === '—' || str === 'TBD') return null;
                                        let d = new Date(str);
                                        if (!isNaN(d.getTime())) return d;
                                        const parts = str.split(/[-/]/);
                                        if (parts.length === 3) {
                                          if (parts[2].length === 4) {
                                            const dd = parseInt(parts[0], 10);
                                            const mm = parseInt(parts[1], 10) - 1;
                                            const yyyy = parseInt(parts[2], 10);
                                            d = new Date(yyyy, mm, dd);
                                            if (!isNaN(d.getTime())) return d;
                                          } else if (parts[0].length === 4) {
                                            const yyyy = parseInt(parts[0], 10);
                                            const mm = parseInt(parts[1], 10) - 1;
                                            const dd = parseInt(parts[2], 10);
                                            d = new Date(yyyy, mm, dd);
                                            if (!isNaN(d.getTime())) return d;
                                          }
                                        }
                                        return null;
                                      };

                                      const intervals = [];
                                      const today = new Date();
                                      let earliestDate = new Date(today.getFullYear(), today.getMonth(), 1);

                                      activeOrderItems.forEach(item => {
                                        const defaults = getItemDefaults(item);
                                        const poEta = item.poEta !== undefined ? item.poEta : defaults.poEta;
                                        const receivedDate = item.receivedDate !== undefined ? item.receivedDate : defaults.receivedDate;
                                        const invoiceDate = item.invoiceDate !== undefined ? item.invoiceDate : defaults.invoiceDate;
                                        
                                        const d1 = parseDate(poEta);
                                        const d2 = parseDate(receivedDate);
                                        const d3 = parseDate(invoiceDate);
                                        
                                        if (d1 && d1 < earliestDate) earliestDate = d1;
                                        if (d2 && d2 < earliestDate) earliestDate = d2;
                                        if (d3 && d3 < earliestDate) earliestDate = d3;
                                        
                                        const history = item.deliveryHistory || defaults.deliveryHistory || [];
                                        history.forEach(h => {
                                          const d4 = parseDate(h.date);
                                          if (d4 && d4 < earliestDate) earliestDate = d4;
                                        });
                                      });

                                      const startYear = gridFinYearStart;
                                      const startMonth = 2; // March (0-indexed is 2)

                                      for (let i = 0; i < 12; i++) {
                                        const sDate = new Date(startYear, startMonth + i, 1);
                                        const eDate = new Date(startYear, startMonth + i + 1, 0);
                                        
                                        const pad = (n) => String(n).padStart(2, '0');
                                        const startStr = `${pad(sDate.getDate())}/${pad(sDate.getMonth() + 1)}/${sDate.getFullYear()}`;
                                        const endStr = `${pad(eDate.getDate())}/${pad(eDate.getMonth() + 1)}/${eDate.getFullYear()}`;
                                        
                                        intervals.push({
                                          startYear: sDate.getFullYear(),
                                          startMonth: sDate.getMonth(),
                                          startStr,
                                          endStr,
                                          expectedRec: 0,
                                          received: 0,
                                          expectedInv: 0,
                                          invoiced: 0,
                                          expectedDel: 0,
                                          delivered: 0
                                        });
                                      }

                                      activeOrderItems.forEach(item => {
                                        const defaults = getItemDefaults(item);
                                        const qty = Number(item.qty) || 0;
                                        const retail = Number(item.unitRetail) || 0;
                                        const isService = (item.itemType || item.item_type) === 'Service';
                                        const stockStatus = item.stockStatus !== undefined ? item.stockStatus : defaults.stockStatus || '';
                                        
                                        // Service items count as fully received
                                        const recQty = isService ? qty : (stockStatus === 'All Stock on Hand' ? qty : (Number(item.receivedQty !== undefined ? item.receivedQty : defaults.receivedQty) || 0));
                                        const recVal = recQty * retail;
                                        const outRecVal = isService ? 0 : (stockStatus === 'All Stock on Hand' ? 0 : Math.max(0, qty - recQty)) * retail;
                                        
                                        const rDate = parseDate(item.receivedDate || defaults.receivedDate) || new Date();
                                        const etaDate = parseDate(item.poEta || defaults.poEta) || new Date();
                                        
                                        if (recVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === rDate.getFullYear() && inv.startMonth === rDate.getMonth());
                                          if (match) match.received += recVal;
                                          else if (rDate < new Date(startYear, startMonth, 1)) intervals[0].received += recVal;
                                          else intervals[11].received += recVal;
                                        }
                                        if (outRecVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === etaDate.getFullYear() && inv.startMonth === etaDate.getMonth());
                                          if (match) match.expectedRec += outRecVal;
                                          else if (etaDate < new Date(startYear, startMonth, 1)) intervals[0].expectedRec += outRecVal;
                                          else intervals[11].expectedRec += outRecVal;
                                        }
                                        
                                        const invQty = Number(item.invoiceQty !== undefined ? item.invoiceQty : defaults.invoiceQty) || 0;
                                        const invVal = invQty * retail;
                                        const outInvVal = Math.max(0, qty - invQty) * retail;
                                        const iDate = parseDate(item.invoiceDate || defaults.invoiceDate) || new Date();
                                        
                                        if (invVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === iDate.getFullYear() && inv.startMonth === iDate.getMonth());
                                          if (match) match.invoiced += invVal;
                                          else if (iDate < new Date(startYear, startMonth, 1)) intervals[0].invoiced += invVal;
                                          else intervals[11].invoiced += invVal;
                                        }
                                        if (outInvVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === etaDate.getFullYear() && inv.startMonth === etaDate.getMonth());
                                          if (match) match.expectedInv += outInvVal;
                                          else if (etaDate < new Date(startYear, startMonth, 1)) intervals[0].expectedInv += outInvVal;
                                          else intervals[11].expectedInv += outInvVal;
                                        }
                                        
                                        const delQty = Number(item.deliveryQty !== undefined ? item.deliveryQty : defaults.deliveryQty) || 0;
                                        const outDelVal = Math.max(0, qty - delQty) * retail;
                                        const history = item.deliveryHistory || defaults.deliveryHistory || [];
                                        
                                        history.forEach(h => {
                                          const dVal = (Number(h.qty) || 0) * retail;
                                          if (dVal > 0) {
                                            const dDate = parseDate(h.date) || new Date();
                                            const match = intervals.find(inv => inv.startYear === dDate.getFullYear() && inv.startMonth === dDate.getMonth());
                                            if (match) match.delivered += dVal;
                                            else if (dDate < new Date(startYear, startMonth, 1)) intervals[0].delivered += dVal;
                                            else intervals[11].delivered += dVal;
                                          }
                                        });
                                        if (outDelVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === etaDate.getFullYear() && inv.startMonth === etaDate.getMonth());
                                          if (match) match.expectedDel += outDelVal;
                                          else if (etaDate < new Date(startYear, startMonth, 1)) intervals[0].expectedDel += outDelVal;
                                          else intervals[11].expectedDel += outDelVal;
                                        }
                                      });

                                      // Get starting year of the order for reference
                                      const currentOrderObj = allOrders.find(o => o.id === selectedOrderId) || {};
                                      const orderDateStr = currentOrderObj.orderDate || new Date().toISOString().split('T')[0];
                                      const orderDateObj = new Date(orderDateStr);
                                      const orderFinYearStart = (!isNaN(orderDateObj.getTime()) && orderDateObj.getMonth() >= 2) 
                                        ? orderDateObj.getFullYear() 
                                        : (orderDateObj.getFullYear() - 1);

                                      return (
                                        <div style={{ marginTop: '24px', borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                              <h5 style={{ margin: 0, fontSize: '12px', color: 'var(--text-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                Monthly Financial Projections & Ledger
                                              </h5>
                                              {showMonthlyGrid && (
                                                <select
                                                  value={gridFinYearStart}
                                                  onChange={(e) => setGridFinYearStart(Number(e.target.value))}
                                                  style={{
                                                    fontSize: '11px',
                                                    padding: '2px 8px',
                                                    height: '24px',
                                                    borderRadius: '4px',
                                                    border: '1px solid var(--border)',
                                                    background: 'var(--bg-primary)',
                                                    color: 'var(--text-primary)',
                                                    outline: 'none'
                                                  }}
                                                >
                                                  <option value={orderFinYearStart - 1}>Previous FY ({orderFinYearStart - 1}/{String(orderFinYearStart).slice(2)})</option>
                                                  <option value={orderFinYearStart}>Order FY ({orderFinYearStart}/{String(orderFinYearStart + 1).slice(2)})</option>
                                                  <option value={orderFinYearStart + 1}>Next FY ({orderFinYearStart + 1}/{String(orderFinYearStart + 2).slice(2)})</option>
                                                </select>
                                              )}
                                            </div>
                                            <button
                                              type="button"
                                              className="btn btn-xs btn-ghost"
                                              onClick={() => setShowMonthlyGrid(!showMonthlyGrid)}
                                              style={{ fontSize: '10px', height: '24px', padding: '2px 10px', border: '1px solid var(--border)', borderRadius: '4px', background: 'var(--bg-primary)' }}
                                            >
                                              {showMonthlyGrid ? 'Hide Table ▲' : 'Show Table ▼'}
                                            </button>
                                          </div>
                                          
                                          {showMonthlyGrid && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                              {/* Sub-tab selection bar for distinct module grid */}
                                              <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-primary)', padding: '3px', borderRadius: '6px', width: 'fit-content', border: '1px solid var(--border)' }}>
                                                {[
                                                  { key: 'receiving', label: 'Procurement & Receiving' },
                                                  { key: 'invoicing', label: 'Invoicing Progress' },
                                                  { key: 'delivery', label: 'Delivery Logistics' }
                                                ].map(tab => (
                                                  <button
                                                    key={tab.key}
                                                    type="button"
                                                    onClick={() => setGridSubTab(tab.key)}
                                                    style={{
                                                      fontSize: '10.5px',
                                                      padding: '4px 12px',
                                                      borderRadius: '4px',
                                                      border: 'none',
                                                      cursor: 'pointer',
                                                      fontWeight: gridSubTab === tab.key ? 600 : 400,
                                                      background: gridSubTab === tab.key ? 'var(--bg-secondary)' : 'transparent',
                                                      color: gridSubTab === tab.key ? 'var(--text-info)' : 'var(--text-secondary)',
                                                      transition: 'all 0.15s ease'
                                                    }}
                                                  >
                                                    {tab.label}
                                                  </button>
                                                ))}
                                              </div>

                                              <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
                                                  <thead>
                                                    <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                                                      <th style={{ padding: '8px 12px' }}>Start Date</th>
                                                      <th style={{ padding: '8px 12px' }}>End Date</th>
                                                      {gridSubTab === 'receiving' && (
                                                        <>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Expected to Receive</th>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Realized (Received)</th>
                                                        </>
                                                      )}
                                                      {gridSubTab === 'invoicing' && (
                                                        <>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Expected to Invoice</th>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Realized (Invoiced)</th>
                                                        </>
                                                      )}
                                                      {gridSubTab === 'delivery' && (
                                                        <>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Expected to Deliver</th>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Realized (Delivered)</th>
                                                        </>
                                                      )}
                                                    </tr>
                                                  </thead>
                                                  <tbody>
                                                    {intervals.map((inv, idx) => (
                                                      <tr key={idx} style={{ borderBottom: '1px solid var(--border)', background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                                                        <td style={{ padding: '8px 12px', color: 'var(--text-primary)', fontFamily: 'monospace' }}>{inv.startStr}</td>
                                                        <td style={{ padding: '8px 12px', color: 'var(--text-primary)', fontFamily: 'monospace' }}>{inv.endStr}</td>
                                                        {gridSubTab === 'receiving' && (
                                                          <>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.expectedRec > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.expectedRec)}
                                                            </td>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.received > 0 ? 'var(--text-success)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.received)}
                                                            </td>
                                                          </>
                                                        )}
                                                        {gridSubTab === 'invoicing' && (
                                                          <>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.expectedInv > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.expectedInv)}
                                                            </td>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.invoiced > 0 ? 'var(--text-success)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.invoiced)}
                                                            </td>
                                                          </>
                                                        )}
                                                        {gridSubTab === 'delivery' && (
                                                          <>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.expectedDel > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.expectedDel)}
                                                            </td>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.delivered > 0 ? 'var(--text-success)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.delivered)}
                                                            </td>
                                                          </>
                                                        )}
                                                      </tr>
                                                    ))}
                                                  </tbody>
                                                </table>
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>

                    </>
                  );
                })()}
              </div>

          </div>
        </div>
  );
}
