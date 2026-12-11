import React from 'react';
import { BadgeAlert, Copy, Filter, GripVertical, Layers, Plus, RotateCcw, Save, Scissors, Search, Trash2 } from 'lucide-react';
import { roundCents, formatNum2 } from '../../utils/currency';

export default function OrderBoqSpreadsheet({
  PRODUCT_CATALOG, PRODUCT_CATALOG_MAP, SearchableCodeSelect, activeOrderItems, allOrders, boqSearchQuery, catalogCategory, catalogLoading, catalogProducts, catalogSearch, col, creditsSectionOpen, currentOrderObj, erpCreditedItems, field, handleAddBlankSpacerRow, handleAddProductToOrder, handleAddSpreadsheetRow, handleDeleteSpreadsheetRow, handleDuplicateSpreadsheetRow, handleGridKeyDown, handleGridPaste, handleOpenBoqCreateProduct, handleOpenWorkspace, handlePriceEdit, handleSelectProductFromCatalog, handleUpdateSpreadsheetCell, isSpacer, isSubOrderWorkspace, itemId, masterPoRef, navigate, onResizeStart, widths, orderDepositPercent, orderDiscount, orderNotes, orderPaidAmount, orderStatus, orderVatPercent, revisionStatusFilter, row, scopeFilter, selected, selectedOrderId, setActiveItemNoteModal, setActiveOrderItems, setBoqSearchQuery, setCatalogCategory, setCatalogSearch, setCreditsSectionOpen, setOrderDepositPercent, setOrderDiscount, setOrderNotes, setOrderVatPercent, setRevisionStatusFilter, setSelectedCatalogProduct, setShowAreaBreakdown, setShowSplitOrderModal, setSidePanelTab, setSwapTargetItem, showAreaBreakdown, sidePanelTab, size, stockOnHand, supplyNote, supplyStatus, target, value,
}) {
  return (
              /* SUB-TAB 1: BOQ SPREADSHEET ENGINE */
              <div>

                {(() => {
                  const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
                  const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
                  const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
                  const totalRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
                  const totalTrade = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitTrade || item.unit_trade) || 0)), 0);
                  const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
                  const overallMargin = discountedRetail > 0 ? Math.round(((discountedRetail - totalCost) / discountedRetail) * 100) : 0;
                  const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
                  const finalGrossInclVat = discountedRetail * (1 + (effectiveVatPercent / 100));
                  const balanceOutstanding = Math.max(0, finalGrossInclVat - Number(orderPaidAmount));

                  const defaultDepositRate = (finalGrossInclVat < 10000 && finalGrossInclVat > 0) ? 100 : 70;
                  const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
                    ? Number(orderDepositPercent) 
                    : defaultDepositRate;
                  const calculatedDepositVal = finalGrossInclVat * (effectiveDepositPercent / 100);
                  const calculatedBalanceVal = Math.max(0, finalGrossInclVat - calculatedDepositVal);

                  const hasLowMargins = activeOrderItems.filter(item => !(item.is_credit || item.isCredit)).some(item => {
                    const cost = Number(item.unitCost || item.unit_cost) || 0;
                    const retail = Number(item.unitRetail || item.unit_retail) || 0;
                    if (retail === 0) return false;
                    return (((retail - cost) / retail) * 100) < 39;
                  });

                  // Compile Area Subtotals
                  const areaTotals = {};
                  activeOrderItems.forEach(item => {
                    const areaName = item.area || 'General';
                    const lineCost = (Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0);
                    const lineRetail = (Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0);
                    
                    if (!areaTotals[areaName]) {
                      areaTotals[areaName] = { cost: 0, retail: 0 };
                    }
                    areaTotals[areaName].cost += lineCost;
                    areaTotals[areaName].retail += lineRetail;
                  });

                  return (
                    <>
                      {/* VITAL METRICS CARD GRID */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', marginBottom: '20px' }}>
                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Cost Price</span>
                          <span style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', display: 'block', margin: '4px 0' }}>R {formatNum2(totalCost)}</span>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Supplier cost EX VAT</span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Billed Retail EX VAT</span>
                          <span style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', display: 'block', margin: '4px 0' }}>R {formatNum2(totalRetail)}</span>
                          <span style={{ fontSize: '10px', color: totalCreditedRetail > 0 ? 'var(--text-danger)' : 'var(--text-tertiary)' }}>
                            {totalCreditedRetail > 0 ? `Less CN: -R ${formatNum2(totalCreditedRetail)}` : 'Subtotal before discount'}
                          </span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Volume Discount (%)</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                            <input 
                              type="number"
                              className="form-control"
                              style={{ padding: '2px 6px', fontSize: '13px', width: '56px', height: '28px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                              value={orderDiscount}
                              onChange={e => setOrderDiscount(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                            />
                            <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>%</span>
                          </div>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', marginTop: '2px' }}>Reduces final retail price</span>
                        </div>

                        {/* VAT RATE (%) */}
                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>VAT Rate (%)</span>
                            <span style={{ fontSize: '10px', fontWeight: 700, color: effectiveVatPercent === 0 ? 'var(--text-warning)' : 'var(--text-info)' }}>
                              {effectiveVatPercent === 0 ? '0% (Export)' : `${effectiveVatPercent}%`}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                            <input 
                              type="number"
                              min="0"
                              max="100"
                              className="form-control"
                              style={{ padding: '2px 4px', fontSize: '13px', width: '48px', height: '28px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)', fontWeight: 700 }}
                              value={effectiveVatPercent}
                              onChange={e => setOrderVatPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                            />
                            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>%</span>
                            <div style={{ display: 'flex', gap: '2px', marginLeft: 'auto' }}>
                              <button 
                                type="button"
                                title="Zero VAT (Foreign currency / Export)"
                                onClick={() => setOrderVatPercent(0)}
                                className="btn btn-ghost btn-xs"
                                style={{ padding: '1px 3px', fontSize: '9.5px', height: '22px', background: effectiveVatPercent === 0 ? 'rgba(245, 158, 11, 0.15)' : 'transparent', color: effectiveVatPercent === 0 ? 'var(--text-warning)' : 'var(--text-secondary)', border: '1px solid var(--border)', fontWeight: effectiveVatPercent === 0 ? 700 : 400 }}
                              >
                                0%
                              </button>
                              <button 
                                type="button"
                                title="Standard 15% VAT"
                                onClick={() => setOrderVatPercent(15)}
                                className="btn btn-ghost btn-xs"
                                style={{ padding: '1px 3px', fontSize: '9.5px', height: '22px', background: effectiveVatPercent === 15 ? 'rgba(59, 130, 246, 0.15)' : 'transparent', color: effectiveVatPercent === 15 ? 'var(--text-info)' : 'var(--text-secondary)', border: '1px solid var(--border)', fontWeight: effectiveVatPercent === 15 ? 700 : 400 }}
                              >
                                15%
                              </button>
                            </div>
                          </div>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', marginTop: '2px' }}>
                            {effectiveVatPercent === 0 ? 'Zero-rated (No VAT)' : 'Standard 15% VAT'}
                          </span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Final Client Price</span>
                          <span style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-info)', display: 'block', margin: '4px 0' }}>R {formatNum2(discountedRetail)}</span>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                            {effectiveVatPercent === 0 ? 'VAT EXEMPT (0%)' : 'VAT EXCLUDED'}
                          </span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Deposit (%)</span>
                            <span style={{ fontSize: '10px', fontWeight: 600, color: finalGrossInclVat < 10000 && finalGrossInclVat > 0 && orderDepositPercent === null ? 'var(--text-warning)' : 'var(--text-info)' }}>
                              {finalGrossInclVat < 10000 && finalGrossInclVat > 0 && orderDepositPercent === null ? '100% (<R10k)' : `${effectiveDepositPercent}%`}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                            <input 
                              type="number"
                              min="0"
                              max="100"
                              className="form-control"
                              style={{ padding: '2px 4px', fontSize: '13px', width: '50px', height: '28px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)', fontWeight: 700 }}
                              value={effectiveDepositPercent}
                              onChange={e => setOrderDepositPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                            />
                            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>%</span>
                            <div style={{ display: 'flex', gap: '2px', marginLeft: 'auto' }}>
                              <button 
                                type="button"
                                title="Set standard 70% deposit"
                                onClick={() => setOrderDepositPercent(70)}
                                className="btn btn-ghost btn-xs"
                                style={{ padding: '1px 3px', fontSize: '9.5px', height: '22px', background: effectiveDepositPercent === 70 ? 'rgba(59, 130, 246, 0.15)' : 'transparent', color: effectiveDepositPercent === 70 ? 'var(--text-info)' : 'var(--text-secondary)', border: '1px solid var(--border)' }}
                              >
                                70%
                              </button>
                              <button 
                                type="button"
                                title="Set full 100% deposit"
                                onClick={() => setOrderDepositPercent(100)}
                                className="btn btn-ghost btn-xs"
                                style={{ padding: '1px 3px', fontSize: '9.5px', height: '22px', background: effectiveDepositPercent === 100 ? 'rgba(59, 130, 246, 0.15)' : 'transparent', color: effectiveDepositPercent === 100 ? 'var(--text-info)' : 'var(--text-secondary)', border: '1px solid var(--border)' }}
                              >
                                100%
                              </button>
                            </div>
                          </div>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', marginTop: '2px' }}>
                            Due: R {formatNum2(calculatedDepositVal)} {effectiveVatPercent === 0 ? '(0% VAT)' : '(incl VAT)'}
                          </span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: `1px solid ${overallMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)'}`, boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Blended Margin</span>
                          <span style={{ fontSize: '17px', fontWeight: 700, color: overallMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)', display: 'block', margin: '4px 0' }}>
                            {overallMargin}%
                          </span>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Target: &gt;= 39% overall</span>
                        </div>
                      </div>

                      {hasLowMargins && (
                        <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1.5px dashed rgba(239, 68, 68, 0.4)', borderRadius: '6px', padding: '12px 16px', marginBottom: '20px', fontSize: '12px', color: '#f87171', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <BadgeAlert size={16} />
                          <span><strong>RED ALARM MARGIN DETECTED:</strong> There are individual fixtures in this specification sheet below the baseline 39% target margin. Increase markups to avoid pricing erosion.</span>
                        </div>
                      )}

                      {/* REVISION VISIBILITY & IN-TABLE SEARCH TOOLBAR */}
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        padding: '10px 14px',
                        marginBottom: '14px',
                        flexWrap: 'wrap',
                        gap: '10px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          {/* REVISION VISIBILITY TOGGLE */}
                          <button
                            type="button"
                            onClick={() => setRevisionStatusFilter(prev => prev === 'ACTIVE' ? 'ALL' : 'ACTIVE')}
                            className="btn btn-xs btn-ghost"
                            style={{ fontSize: '11px', border: '1px solid var(--border)', color: revisionStatusFilter === 'ALL' ? 'var(--text-warning)' : 'var(--text-secondary)' }}
                          >
                            {revisionStatusFilter === 'ALL' ? '👁️ Showing Swapped Out Items' : '👁️ Hide Swapped Items'}
                          </button>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          {/* QUICK IN-TABLE SEARCH BAR */}
                          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                            <Search size={13} style={{ position: 'absolute', left: '10px', color: '#64748b', pointerEvents: 'none' }} />
                            <input
                              type="text"
                              placeholder="Filter by tag, room, SKU, description..."
                              value={boqSearchQuery}
                              onChange={e => setBoqSearchQuery(e.target.value)}
                              style={{
                                padding: '5px 26px 5px 28px',
                                fontSize: '11.5px',
                                borderRadius: '6px',
                                border: '1px solid var(--border)',
                                background: 'var(--bg-primary)',
                                color: 'var(--text-primary)',
                                width: '240px',
                                height: '28px'
                              }}
                            />
                            {boqSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setBoqSearchQuery('')}
                                style={{
                                  position: 'absolute',
                                  right: '6px',
                                  background: 'none',
                                  border: 'none',
                                  color: '#94a3b8',
                                  cursor: 'pointer',
                                  padding: 0,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}
                                title="Clear filter"
                              >
                                <X size={12} />
                              </button>
                            )}
                          </div>

                          {(() => {
                            const computedEntry = allOrders.find(o => String(o.id) === String(selectedOrderId) || String(o.po_number || o.poNumber) === String(selectedOrderId));
                            const ordStatus = String(computedEntry?.status || currentOrderObj?.status || orderStatus || 'Draft').trim();
                            const isSplitBlocked = ['ongoing', 'complete', 'completed'].includes(ordStatus.toLowerCase());
                            return (
                              <button
                                type="button"
                                className="btn btn-sm btn-ghost"
                                title={
                                  isSplitBlocked
                                    ? `Cannot split an ${ordStatus} order`
                                    : 'Split selected items into a new independent Draft order'
                                }
                                onClick={() => {
                                  if (isSplitBlocked) {
                                    alert(`Cannot split an ${ordStatus} order. Only Draft or Pending orders can be split.`);
                                    return;
                                  }
                                  setShowSplitOrderModal(true);
                                }}
                                style={{
                                  fontSize: '11.5px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  border: '1px solid var(--border)',
                                  fontWeight: 600,
                                  opacity: isSplitBlocked ? 0.55 : 1,
                                  cursor: isSplitBlocked ? 'not-allowed' : 'pointer'
                                }}
                              >
                                <Scissors size={13} /> Split Order
                              </button>
                            );
                          })()}
                        </div>
                      </div>

                      {isSubOrderWorkspace && (
                        <div style={{
                          background: 'rgba(139, 92, 246, 0.08)',
                          border: '1px solid rgba(139, 92, 246, 0.3)',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          marginBottom: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          fontSize: '12px',
                          color: 'var(--text-primary)'
                        }}>
                          <span>
                            🔒 <strong>Sub-Order BOQ is View-Only</strong> — all scope, pricing, and item edits must be done on the Master Order ({masterPoRef}).
                          </span>
                          <button
                            type="button"
                            className="btn btn-xs btn-secondary"
                            onClick={() => {
                              const masterObj = allOrders.find(o => String(o.id) === String(masterPoRef) || String(o.po_number) === String(masterPoRef));
                              if (masterObj) handleOpenWorkspace(masterObj);
                            }}
                          >
                            Open Master Order
                          </button>
                        </div>
                      )}

                      {/* TWO-COLUMN SPREADSHEET + AREA BREAKDOWN LAYOUT */}
                      <div style={{ display: 'grid', gridTemplateColumns: showAreaBreakdown ? '1fr 340px' : '1fr', gap: '20px', marginBottom: '20px' }}>
                        
                        {/* LEFT COLUMN: INTERACTIVE HIGH-DENSITY SPREADSHEET */}
<div 
                          style={{ maxHeight: '600px', overflowY: 'auto', overflowX: 'auto', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}
                          onKeyDown={handleGridKeyDown}
                          onPaste={handleGridPaste}
                        >
                          <fieldset disabled={isSubOrderWorkspace} style={{ border: 'none', padding: 0, margin: 0, minWidth: 0 }}>
                          <table className="table boq-table" style={{ margin: 0, tableLayout: 'fixed', width: '100%', minWidth: '1300px', fontSize: '12px' }}>
                            <thead>
                              <tr style={{ background: 'rgba(0,0,0,0.03)' }}>
                                <th style={{ width: '32px', textAlign: 'center', color: 'var(--text-tertiary)', userSelect: 'none' }}>
                                  ⋮⋮
                                </th>
                                <th style={{ width: widths.qty, position: 'relative', textAlign: 'center' }}>
                                  Qty
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('qty', e)} />
                                </th>
                                <th style={{ width: widths.oneOneCode, position: 'relative' }}>
                                  1:1 Code
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('oneOneCode', e)} />
                                </th>
                                <th style={{ width: widths.type, position: 'relative' }}>
                                  Type
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('type', e)} />
                                </th>
                                <th style={{ width: widths.firstFix, position: 'relative', textAlign: 'center' }}>
                                  First Fix
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('firstFix', e)} />
                                </th>
                                <th style={{ width: widths.itemType, position: 'relative' }}>
                                  Item Type
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('itemType', e)} />
                                </th>
                                <th style={{ width: '135px', position: 'relative' }}>
                                  Supply Status
                                </th>
                                <th style={{ width: widths.code, position: 'relative' }}>
                                  Item Code
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('code', e)} />
                                </th>
                                <th style={{ width: widths.description, position: 'relative' }}>
                                  Description
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('description', e)} />
                                </th>
                                <th style={{ width: widths.floor, position: 'relative' }}>
                                  Floor
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('floor', e)} />
                                </th>
                                <th style={{ width: widths.area, position: 'relative' }}>
                                  Area Space
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('area', e)} />
                                </th>
                                <th style={{ width: widths.dimming, position: 'relative' }}>
                                  Dimming
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('dimming', e)} />
                                </th>
                                <th style={{ width: widths.brand, position: 'relative' }}>
                                  Brand
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('brand', e)} />
                                </th>
                                <th style={{ width: widths.supplier, position: 'relative' }}>
                                  Supplier
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('supplier', e)} />
                                </th>
                                <th style={{ width: widths.cost, position: 'relative', textAlign: 'right' }}>
                                  Cost Ex VAT
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('cost', e)} />
                                </th>
                                <th style={{ width: widths.retail, position: 'relative', textAlign: 'right' }}>
                                  Retail Price
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('retail', e)} />
                                </th>
                                <th style={{ width: widths.totalRetail, position: 'relative', textAlign: 'right' }}>
                                  Total Retail
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('totalRetail', e)} />
                                </th>
                                <th style={{ width: widths.margin, position: 'relative', textAlign: 'center' }}>
                                  Margin
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('margin', e)} />
                                </th>
                                <th style={{ width: widths.stock, position: 'relative' }} title="Available stock quantity in inventory">
                                  Avail Stock
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('stock', e)} />
                                </th>
                                <th style={{ width: widths.eta, position: 'relative' }}>
                                  ETA
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('eta', e)} />
                                </th>
                                <th style={{ width: widths.actions, position: 'relative', textAlign: 'center' }}>
                                  Actions
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {activeOrderItems.filter(item => {
                                if (item.is_credit || item.isCredit) return false;
                                if (revisionStatusFilter === 'ACTIVE' && item.revision_status === 'Swapped') return false;
                                if (revisionStatusFilter === 'SWAPPED' && !['Swapped', 'SwappedCredit'].includes(item.revision_status)) return false;
                                if (scopeFilter === 'UNASSIGNED') {
                                  return !item.sub_order_ref && !item.subOrderRef;
                                }
                                if (scopeFilter !== 'ALL') {
                                  const ref = item.sub_order_ref || item.subOrderRef;
                                  return ref === scopeFilter || (ref && ref.endsWith(scopeFilter));
                                }
                                if (boqSearchQuery && boqSearchQuery.trim()) {
                                  const q = boqSearchQuery.toLowerCase().trim();
                                  const tag = (item.oneOneCode || item.one_one_code || item.tag || '').toLowerCase();
                                  const room = (item.area || '').toLowerCase();
                                  const floor = (item.floor || '').toLowerCase();
                                  const code = (item.code || '').toLowerCase();
                                  const desc = (item.description || '').toLowerCase();
                                  const brand = (item.brand || '').toLowerCase();
                                  const supplier = (item.supplier || '').toLowerCase();
                                  const type = (item.type || '').toLowerCase();
                                  if (!tag.includes(q) && !room.includes(q) && !floor.includes(q) && !code.includes(q) && !desc.includes(q) && !brand.includes(q) && !supplier.includes(q) && !type.includes(q)) {
                                    return false;
                                  }
                                }
                                return true;
                              }).map((item, index) => {
                                const cost = Number(item.unitCost ?? item.unit_cost) || 0;
                                const retail = Number(item.unitRetail ?? item.unit_retail) || 0;
                                const qty = Number(item.qty) || 0;
                                const totalRetailLine = qty * retail;
                                const lineMargin = retail > 0 ? ((retail - cost) / retail) * 100 : 0;
                                const isLowMargin = lineMargin < 39;

                                const itemSupplyStatus = item.supplyStatus || item.supply_status || '1TO1';
                                // Google Sheet & Revision Highlighting rules
                                let rowStyle = {};
                                if (item.revision_status === 'SwappedCredit') {
                                  rowStyle = { background: 'rgba(239, 68, 68, 0.06)' };
                                } else if (item.revision_status === 'Swapped') {
                                  rowStyle = { background: 'rgba(239, 68, 68, 0.08)', opacity: 0.75, textDecoration: 'line-through' };
                                } else if (itemSupplyStatus === 'TBC') {
                                  rowStyle = { background: 'rgba(245, 158, 11, 0.09)' };
                                } else if (itemSupplyStatus !== '1TO1') {
                                  rowStyle = { background: 'rgba(100, 116, 139, 0.08)' };
                                } else if (item.revision_status === 'Added') {
                                  rowStyle = { background: 'rgba(16, 185, 129, 0.08)' };
                                } else if (item.stockStatus === 'In Stock') {
                                  rowStyle = { background: 'rgba(59, 130, 246, 0.08)' };
                                } else if (item.selection === 'Selection') {
                                  rowStyle = { background: 'rgba(16, 185, 129, 0.06)' };
                                }

                                if (item.isSpacer || item.type === 'SPACER') {
                                  return (
                                    <tr 
                                      key={item.id}
                                      draggable
                                      onDragStart={(e) => {
                                        e.dataTransfer.setData('text/plain', index.toString());
                                        e.dataTransfer.effectAllowed = 'move';
                                      }}
                                      onDragOver={(e) => {
                                        e.preventDefault();
                                        e.dataTransfer.dropEffect = 'move';
                                      }}
                                      onDrop={(e) => {
                                        e.preventDefault();
                                        const dragIndexStr = e.dataTransfer.getData('text/plain');
                                        if (dragIndexStr === '') return;
                                        const fromIndex = parseInt(dragIndexStr, 10);
                                        const toIndex = index;
                                        if (fromIndex === toIndex || isNaN(fromIndex)) return;

                                        setActiveOrderItems(prev => {
                                          const nonCreditItems = prev.filter(it => !(it.is_credit || it.isCredit));
                                          const creditItems = prev.filter(it => (it.is_credit || it.isCredit));
                                          const updated = [...nonCreditItems];
                                          const [movedItem] = updated.splice(fromIndex, 1);
                                          updated.splice(toIndex, 0, movedItem);
                                          return [...updated, ...creditItems];
                                        });
                                      }}
                                      style={{ background: 'rgba(0, 0, 0, 0.05)', height: '9px' }}
                                    >
                                      <td 
                                        style={{ textAlign: 'center', cursor: 'grab', userSelect: 'none', color: 'var(--text-tertiary)', padding: 0 }}
                                        title="Click & Drag to reorder space row"
                                      >
                                        <GripVertical size={9} style={{ verticalAlign: 'middle', opacity: 0.5 }} />
                                      </td>
                                      <td colSpan={20} style={{ background: 'rgba(0, 0, 0, 0.04)', height: '9px', padding: 0, borderTop: '1px solid rgba(0,0,0,0.08)', borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
                                        <div style={{ height: '100%', width: '100%' }} />
                                      </td>
                                      <td style={{ textAlign: 'center', padding: '0 4px', verticalAlign: 'middle' }}>
                                        <button 
                                          type="button"
                                          className="btn btn-ghost"
                                          style={{ padding: '0', height: 'auto', color: 'var(--text-danger)', opacity: 0.6 }}
                                          title="Delete Space Row"
                                          onClick={() => handleDeleteSpreadsheetRow(item.id)}
                                        >
                                          <Trash2 size={11} />
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                }

                                return (
                                  <tr 
                                    key={item.id} 
                                    style={rowStyle}
                                    draggable
                                    onDragStart={(e) => {
                                      e.dataTransfer.setData('text/plain', index.toString());
                                      e.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onDragOver={(e) => {
                                      e.preventDefault();
                                      e.dataTransfer.dropEffect = 'move';
                                    }}
                                    onDrop={(e) => {
                                      e.preventDefault();
                                      const dragIndexStr = e.dataTransfer.getData('text/plain');
                                      if (dragIndexStr === '') return;
                                      const fromIndex = parseInt(dragIndexStr, 10);
                                      const toIndex = index;
                                      if (fromIndex === toIndex || isNaN(fromIndex)) return;

                                      setActiveOrderItems(prev => {
                                        const nonCreditItems = prev.filter(it => !(it.is_credit || it.isCredit));
                                        const creditItems = prev.filter(it => (it.is_credit || it.isCredit));
                                        const updated = [...nonCreditItems];
                                        const [movedItem] = updated.splice(fromIndex, 1);
                                        updated.splice(toIndex, 0, movedItem);
                                        return [...updated, ...creditItems];
                                      });
                                    }}
                                  >
                                    {/* ROW DRAG HANDLE */}
                                    <td 
                                      style={{ 
                                        textAlign: 'center', 
                                        cursor: 'grab', 
                                        userSelect: 'none', 
                                        color: 'var(--text-tertiary)',
                                        fontWeight: 'bold',
                                        fontSize: '14px'
                                      }}
                                      title="Click & Drag to reorder row"
                                    >
                                      <GripVertical size={14} style={{ verticalAlign: 'middle', opacity: 0.6 }} />
                                    </td>

                                    {/* QUANTITY */}
                                    <td>
                                      <input 
                                        type="number"
                                        step="any"
                                        className="boq-cell-input"
                                        style={{ textAlign: 'center' }}
                                        value={item.qty}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'qty', e.target.value)}
                                        data-row={index}
                                        data-col={0}
                                        data-field="qty"
                                      />
                                    </td>
                                    
                                    {/* 1:1 CODE */}
                                    <td>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                                        <input 
                                          type="text"
                                          className="boq-cell-input"
                                          style={{ textDecoration: item.revision_status === 'Swapped' ? 'line-through' : 'none' }}
                                          value={item.oneOneCode || ''}
                                          onChange={e => handleUpdateSpreadsheetCell(item.id, 'oneOneCode', e.target.value)}
                                          data-row={index}
                                          data-col={1}
                                          data-field="oneOneCode"
                                        />
                                        {item.revision_status === 'SwappedCredit' && (
                                          <span className="badge b-danger" title={`${item.stock_status || item.stockStatus || 'Variation Credit'}: ${item.swap_reason || ''}`} style={{ fontSize: '8.5px', padding: '1px 4px', flexShrink: 0, textDecoration: 'none' }}>
                                            Minus
                                          </span>
                                        )}
                                        {item.revision_status === 'Swapped' && (
                                          <span className="badge b-danger" title={`Swapped: ${item.swap_reason || ''}`} style={{ fontSize: '8.5px', padding: '1px 3px', flexShrink: 0, textDecoration: 'none' }}>
                                            Swap
                                          </span>
                                        )}
                                        {item.revision_status === 'Added' && (
                                          <span className="badge b-success" title={`Replacement: ${item.swap_reason || ''}`} style={{ fontSize: '8.5px', padding: '1px 3px', flexShrink: 0, textDecoration: 'none' }}>
                                            Add
                                          </span>
                                        )}
                                      </div>
                                    </td>

                                    {/* TYPE CODE */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.type || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'type', e.target.value)}
                                        data-row={index}
                                        data-col={2}
                                        data-field="type"
                                      />
                                    </td>

                                    {/* FIRST FIX TOGGLE */}
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2px 4px' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateSpreadsheetCell(
                                          item.id,
                                          'firstFix',
                                          (item.firstFix || item.first_fix) === 'Yes' ? 'No' : 'Yes'
                                        )}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '4px',
                                          padding: '2px 8px',
                                          borderRadius: '12px',
                                          fontSize: '10px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          border: 'none',
                                          letterSpacing: '0.3px',
                                          transition: 'all 0.15s',
                                          ...(((item.firstFix || item.first_fix) === 'Yes') ? {
                                            background: 'rgba(245, 158, 11, 0.18)',
                                            color: '#d97706',
                                            outline: '1px solid rgba(245, 158, 11, 0.4)'
                                          } : {
                                            background: 'rgba(100, 116, 139, 0.1)',
                                            color: 'var(--text-secondary)',
                                            outline: '1px solid rgba(100, 116, 139, 0.2)'
                                          })
                                        }}
                                        title="Click to toggle First Fix (Yes / No)"
                                      >
                                        {((item.firstFix || item.first_fix) === 'Yes') ? '⚡ Yes (FF)' : 'No'}
                                      </button>
                                    </td>

                                    {/* ITEM TYPE - Styled badge toggle */}
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2px 4px' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateSpreadsheetCell(item.id, 'itemType', (item.itemType || item.item_type || 'Hardware') === 'Hardware' ? 'Service' : 'Hardware')}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '4px',
                                          padding: '2px 8px',
                                          borderRadius: '12px',
                                          fontSize: '10px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          border: 'none',
                                          letterSpacing: '0.3px',
                                          transition: 'all 0.15s',
                                          ...(((item.itemType || item.item_type) === 'Service') ? {
                                            background: 'rgba(245, 158, 11, 0.15)',
                                            color: '#d97706',
                                            outline: '1px solid rgba(245, 158, 11, 0.4)'
                                          } : {
                                            background: 'rgba(59, 130, 246, 0.12)',
                                            color: '#3b82f6',
                                            outline: '1px solid rgba(59, 130, 246, 0.3)'
                                          })
                                        }}
                                        title="Click to toggle Hardware / Service"
                                      >
                                        {((item.itemType || item.item_type) === 'Service') ? '⚙ Service' : '🔩 Hardware'}
                                      </button>
                                    </td>

                                    {/* SUPPLY STATUS (DEDICATED COLUMN) */}
                                    <td style={{ padding: '2px 4px', verticalAlign: 'middle' }}>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                        <select
                                          value={itemSupplyStatus}
                                          onChange={e => handleUpdateSpreadsheetCell(item.id, 'supplyStatus', e.target.value)}
                                          title="Supply Status (TBC / By Others zeroes item price to R 0.00)"
                                          style={{
                                            width: '100%',
                                            fontSize: '10.5px',
                                            fontWeight: 700,
                                            padding: '2px 5px',
                                            borderRadius: '4px',
                                            border: itemSupplyStatus === 'TBC'
                                              ? '1px solid #f59e0b'
                                              : (itemSupplyStatus !== '1TO1' ? '1px solid #64748b' : '1px solid var(--border)'),
                                            background: itemSupplyStatus === 'TBC'
                                              ? 'rgba(245, 158, 11, 0.2)'
                                              : (itemSupplyStatus !== '1TO1' ? 'rgba(100, 116, 139, 0.16)' : 'var(--bg-secondary)'),
                                            color: itemSupplyStatus === 'TBC'
                                              ? '#b45309'
                                              : (itemSupplyStatus !== '1TO1' ? 'var(--text-primary)' : 'var(--text-secondary)'),
                                            cursor: 'pointer',
                                            height: '22px'
                                          }}
                                        >
                                          <option value="1TO1">1TO1</option>
                                          <option value="TBC">⚠️ TBC</option>
                                          <option value="BY_INTERIOR_DESIGNER">🏷️ By Interior Designer</option>
                                          <option value="BY_CLIENT">🏷️ By Client</option>
                                          <option value="BY_OTHERS">🏷️ By Others</option>
                                        </select>
                                        {itemSupplyStatus === 'BY_OTHERS' && (
                                          <input
                                            type="text"
                                            placeholder="Provider..."
                                            value={item.supplyNote || item.supply_note || ''}
                                            onChange={e => handleUpdateSpreadsheetCell(item.id, 'supplyNote', e.target.value)}
                                            style={{
                                              width: '100%',
                                              height: '20px',
                                              fontSize: '10px',
                                              padding: '1px 4px',
                                              borderRadius: '4px',
                                              border: '1px solid var(--border)',
                                              background: 'var(--bg-primary)',
                                              color: 'var(--text-primary)'
                                            }}
                                          />
                                        )}
                                      </div>
                                    </td>

                                    {/* ITEM CODE SELECTOR / CUSTOM ENTRY */}
                                    <td>
                                      <SearchableCodeSelect 
                                        value={item.code || ''}
                                        onChange={val => handleUpdateSpreadsheetCell(item.id, 'code', val)}
                                        onSelect={prod => {
                                          handleSelectProductFromCatalog(item.id, prod);
                                        }}
                                        onOpenCreateProduct={codeText => handleOpenBoqCreateProduct(codeText, item.id)}
                                        rowIdx={index}
                                        colIdx={3}
                                        onKeyDown={handleGridKeyDown}
                                      />
                                    </td>

                                    {/* DESCRIPTION & ITEM NOTE MARKING */}
                                    <td>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <input 
                                          type="text"
                                          className="boq-cell-input"
                                          value={item.description || ''}
                                          onChange={e => handleUpdateSpreadsheetCell(item.id, 'description', e.target.value)}
                                          data-row={index}
                                          data-col={4}
                                          data-field="description"
                                          style={{ flex: 1 }}
                                        />
                                        <button
                                          type="button"
                                          onClick={() => setActiveItemNoteModal({
                                            itemId: item.id,
                                            code: item.oneOneCode || item.code || 'Fitting',
                                            description: item.description || '',
                                            notes: item.notes || ''
                                          })}
                                          style={{
                                            padding: '1px 5px',
                                            fontSize: '11px',
                                            borderRadius: '4px',
                                            border: item.notes ? '1px solid #f59e0b' : '1px solid var(--border)',
                                            background: item.notes ? 'rgba(245, 158, 11, 0.18)' : 'transparent',
                                            color: item.notes ? '#d97706' : 'var(--text-tertiary)',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '2px',
                                            flexShrink: 0,
                                            transition: 'all 0.15s ease'
                                          }}
                                          title={item.notes ? `Note: ${item.notes}` : "Click to view or add notes for this item"}
                                        >
                                          <span>📝</span>
                                          {item.notes && <span style={{ fontSize: '9.5px', fontWeight: 700 }}>Note</span>}
                                        </button>
                                      </div>
                                    </td>

                                    {/* FLOOR */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.floor || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'floor', e.target.value)}
                                        data-row={index}
                                        data-col={5}
                                        data-field="floor"
                                      />
                                    </td>

                                    {/* AREA SPACE */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.area || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'area', e.target.value)}
                                        data-row={index}
                                        data-col={6}
                                        data-field="area"
                                      />
                                    </td>

                                    {/* DIMMING TYPE */}
                                    <td>
                                      <select 
                                        className="boq-cell-input"
                                        value={item.dimming || 'Non-dim'}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'dimming', e.target.value)}
                                        data-row={index}
                                        data-col={7}
                                        data-field="dimming"
                                      >
                                        <option>Non-dim</option>
                                        <option>Phase</option>
                                        <option>DALI</option>
                                        <option>1-10V</option>
                                      </select>
                                    </td>

                                    {/* BRAND */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.brand || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'brand', e.target.value)}
                                        data-row={index}
                                        data-col={8}
                                        data-field="brand"
                                      />
                                    </td>

                                    {/* SUPPLIER */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.supplier || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'supplier', e.target.value)}
                                        data-row={index}
                                        data-col={9}
                                        data-field="supplier"
                                      />
                                    </td>

                                    {/* COST */}
                                    <td>
                                      <input 
                                        type="number"
                                        className="boq-cell-input"
                                        style={{ textAlign: 'right' }}
                                        value={item.unitCost ?? item.unit_cost ?? ''}
                                        onChange={e => handlePriceEdit(item.id, 'unitCost', e.target.value, item.code)}
                                        data-row={index}
                                        data-col={10}
                                        data-field="unitCost"
                                      />
                                    </td>

                                    {/* RETAIL */}
                                    <td>
                                      <input 
                                        type="number"
                                        className="boq-cell-input"
                                        style={{ textAlign: 'right' }}
                                        value={item.unitRetail ?? item.unit_retail ?? ''}
                                        onChange={e => handlePriceEdit(item.id, 'unitRetail', e.target.value, item.code)}
                                        data-row={index}
                                        data-col={11}
                                        data-field="unitRetail"
                                      />
                                    </td>

                                    {/* LINE TOTAL */}
                                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)', fontSize: '13.5px' }}>
                                      R {formatNum2(totalRetailLine)}
                                    </td>

                                    {/* MARGIN */}
                                    <td style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '13.5px', color: isLowMargin ? 'var(--text-danger)' : 'var(--text-success)' }}>
                                      {Math.round(lineMargin)}%
                                    </td>

                                    {/* STOCK STATUS (Available Stock) */}
                                    <td style={{ textAlign: 'center', fontWeight: 600, fontSize: '13px' }}>
                                      {(() => {
                                        const rawAvail = item.stock_available ?? item.stockAvailable ?? item.stock_on_hand ?? item.stockOnHand ?? item.stockQty;
                                        let avail = (rawAvail !== undefined && rawAvail !== null && rawAvail !== '') ? Number(rawAvail) : null;
                                        if (avail === null || isNaN(avail)) {
                                          const catalogItem = PRODUCT_CATALOG_MAP.get((item.code || '').trim()) || PRODUCT_CATALOG.find(p => p.code === item.code);
                                          if (catalogItem) {
                                            avail = Number(catalogItem.stockQty);
                                          }
                                        }
                                        if (avail === null || isNaN(avail)) {
                                          return <span style={{ color: 'var(--text-tertiary)' }}>—</span>;
                                        }
                                        return (
                                          <span style={{ color: avail > 0 ? 'var(--text-success)' : 'var(--text-warning)' }}>
                                            {avail} Avail
                                          </span>
                                        );
                                      })()}
                                    </td>

                                    {/* ETA */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        style={{ textAlign: 'center' }}
                                        value={item.eta || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'eta', e.target.value)}
                                        data-row={index}
                                        data-col={12}
                                        data-field="eta"
                                      />
                                    </td>

                                    {/* ACTIONS */}
                                    <td>
                                      <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                                        <button 
                                          type="button"
                                          className="btn btn-ghost"
                                          style={{ padding: '2px', height: 'auto', color: 'var(--text-info)' }}
                                          title="Duplicate Row"
                                          onClick={() => handleDuplicateSpreadsheetRow(item)}
                                        >
                                          <Copy size={12} />
                                        </button>
                                        <button 
                                          type="button"
                                          className="btn btn-ghost"
                                          style={{ padding: '2px', height: 'auto', color: '#f59e0b' }}
                                          disabled={item.revision_status === 'SwappedCredit'}
                                          title={item.revision_status === 'SwappedCredit' ? 'Cannot swap a Minus credit row' : 'On-Site Item Variation & Swap'}
                                          onClick={() => item.revision_status !== 'SwappedCredit' && setSwapTargetItem(item)}
                                        >
                                          <RotateCcw size={12} />
                                        </button>
                                        <button 
                                          type="button"
                                          className="btn btn-ghost"
                                          style={{ padding: '2px', height: 'auto', color: 'var(--text-danger)' }}
                                          title="Delete Row"
                                          onClick={() => handleDeleteSpreadsheetRow(item.id)}
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                          </fieldset>

                          {erpCreditedItems.length > 0 && (
                            <div style={{ marginTop: '20px', borderTop: '2px solid var(--border-danger)', paddingTop: '16px', paddingBottom: '16px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', marginLeft: '12px', marginRight: '12px' }}>
                                <h4 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-danger)', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                                  🔴 Credited Items & Returns (Allocated from Palladium ERP — {erpCreditedItems.length} line item{erpCreditedItems.length === 1 ? '' : 's'})
                                </h4>
                                <button 
                                  type="button" 
                                  className="btn btn-sm btn-ghost" 
                                  style={{ padding: '2px 8px', fontSize: '11px', color: 'var(--text-danger)', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}
                                  onClick={() => setCreditsSectionOpen(!creditsSectionOpen)}
                                >
                                  {creditsSectionOpen ? 'Collapse ˄' : 'Expand ˅'}
                                </button>
                              </div>
                              {creditsSectionOpen && (
                                <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px', margin: '0 12px' }}>
                                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left', minWidth: '900px' }}>
                                    <thead>
                                      <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.08)', color: 'var(--text-danger)', fontWeight: 700 }}>
                                        <th style={{ padding: '8px 12px', width: '70px', textAlign: 'center' }}>Qty</th>
                                        <th style={{ padding: '8px 12px', width: '140px' }}>Credit Note #</th>
                                        <th style={{ padding: '8px 12px', width: '110px' }}>Date Issued</th>
                                        <th style={{ padding: '8px 12px', width: '160px' }}>Item Code</th>
                                        <th style={{ padding: '8px 12px' }}>Description</th>
                                        <th style={{ padding: '8px 12px', width: '110px', textAlign: 'right' }}>Unit Retail</th>
                                        <th style={{ padding: '8px 12px', width: '120px', textAlign: 'right' }}>Total Credited</th>
                                        <th style={{ padding: '8px 12px', width: '140px' }}>Source / By</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {erpCreditedItems.map((item, idx) => (
                                        <tr key={item.id || idx} style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.03)' }}>
                                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: 'var(--text-danger)' }}>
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
                                          <td style={{ padding: '8px 12px', textAlign: 'right', fontFamily: 'monospace' }}>
                                            R {formatNum2(item.unitRetail)}
                                          </td>
                                          <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace' }}>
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

                        {/* RIGHT COLUMN: BOQ AREA FINANCIAL SUMMARY / PRODUCT CATALOGUE */}
                        {showAreaBreakdown && (
                          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)', minWidth: '340px' }}>
                            {/* Tab selector */}
                            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: '8px', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  type="button"
                                  style={{
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    border: 'none',
                                    background: 'none',
                                    color: sidePanelTab === 'breakdown' ? 'var(--text-info)' : 'var(--text-tertiary)',
                                    borderBottom: sidePanelTab === 'breakdown' ? '2px solid var(--text-info)' : 'none',
                                    padding: '4px 2px',
                                    cursor: 'pointer'
                                  }}
                                  onClick={() => setSidePanelTab('breakdown')}
                                >
                                  Breakdown
                                </button>
                                <button
                                  type="button"
                                  style={{
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    border: 'none',
                                    background: 'none',
                                    color: sidePanelTab === 'catalog' ? 'var(--text-info)' : 'var(--text-tertiary)',
                                    borderBottom: sidePanelTab === 'catalog' ? '2px solid var(--text-info)' : 'none',
                                    padding: '4px 2px',
                                    cursor: 'pointer'
                                  }}
                                  onClick={() => setSidePanelTab('catalog')}
                                >
                                  Catalogue 📖
                                </button>
                              </div>
                              <button 
                                type="button" 
                                className="btn btn-ghost btn-sm" 
                                style={{ padding: '2px 6px', fontSize: '10px', height: 'auto', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                                onClick={() => setShowAreaBreakdown(false)}
                              >
                                Collapse ✕
                              </button>
                            </div>

                            {sidePanelTab === 'breakdown' ? (
                              <>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <h4 style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Layers size={14} color="var(--text-info)" /> Area BOQ Breakdown
                                  </h4>
                                </div>
                                
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '400px', overflowY: 'auto' }}>
                                  {Object.entries(areaTotals)
                                    .filter(([_, totals]) => totals.retail > 0 || totals.cost > 0)
                                    .map(([areaName, totals]) => {
                                      const areaMargin = totals.retail > 0 ? Math.round(((totals.retail - totals.cost) / totals.retail) * 100) : 0;
                                      return (
                                        <div key={areaName} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                                          <span style={{ fontSize: '11px', color: 'var(--text-primary)', fontWeight: 600, display: 'block' }}>{areaName}</span>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                            <span>Billed Retail:</span>
                                            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>R {formatNum2(totals.retail)}</span>
                                          </div>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                            <span>Margin:</span>
                                            <span style={{ fontWeight: 700, color: areaMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)' }}>{areaMargin}%</span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                </div>
                                
                                <div style={{ borderTop: '1px dashed var(--border)', paddingTop: '10px', fontSize: '10px', color: 'var(--text-tertiary)' }}>
                                  Allows PM to review spacing budgets before output generation.
                                </div>
                              </>
                            ) : (
                              /* PRODUCT CATALOGUE VIEW */
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <input
                                    type="search"
                                    className="form-control"
                                    style={{ height: '28px', fontSize: '11px', padding: '4px 8px', flex: 1 }}
                                    placeholder="Search catalog..."
                                    value={catalogSearch}
                                    onChange={e => setCatalogSearch(e.target.value)}
                                  />
                                  <select
                                    className="form-control"
                                    style={{ height: '28px', fontSize: '11px', padding: '2px 4px', width: '90px' }}
                                    value={catalogCategory}
                                    onChange={e => setCatalogCategory(e.target.value)}
                                  >
                                    <option value="All">All Categories</option>
                                    <option value="Downlight">Downlight</option>
                                    <option value="Linear">Linear</option>
                                    <option value="Track">Track</option>
                                    <option value="Wall">Wall</option>
                                    <option value="Pendant">Pendant</option>
                                    <option value="Decorative">Decorative</option>
                                    <option value="Outer">Outer</option>
                                    <option value="Power">Power</option>
                                  </select>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-xs"
                                    style={{ height: '28px', fontSize: '11px', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                                    onClick={() => handleOpenBoqCreateProduct(catalogSearch)}
                                    title="Create an ad-hoc product and add to BOQ"
                                  >
                                    <Plus size={12} /> + New
                                  </button>
                                </div>

                                {catalogLoading ? (
                                  <div style={{ textAlign: 'center', padding: '20px 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                    Loading Catalogue...
                                  </div>
                                ) : catalogProducts.length === 0 ? (
                                  <div style={{ textAlign: 'center', padding: '24px 10px', fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-primary)', border: '1px dashed var(--border)', borderRadius: '6px' }}>
                                    <div>No products found matching "{catalogSearch}"</div>
                                    <button
                                      type="button"
                                      className="btn btn-primary btn-xs"
                                      style={{ marginTop: '10px', fontSize: '11px' }}
                                      onClick={() => handleOpenBoqCreateProduct(catalogSearch)}
                                    >
                                      + Create "{catalogSearch || 'Custom Product'}"
                                    </button>
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '450px', overflowY: 'auto', paddingRight: '4px' }}>
                                    {catalogProducts.map(prod => (
                                      <div 
                                        key={prod.id} 
                                        style={{ 
                                          padding: '10px', 
                                          background: 'var(--bg-primary)', 
                                          border: '1px solid var(--border)', 
                                          borderRadius: '8px', 
                                          fontSize: '11px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '6px'
                                        }}
                                      >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'monospace' }}>{prod.sku}</span>
                                            {prod.one_to_one_code && (
                                              <span className="badge b-info" style={{ fontSize: '9px', padding: '1px 5px', fontWeight: 700, fontFamily: 'monospace' }}>
                                                {prod.one_to_one_code}
                                              </span>
                                            )}
                                          </div>
                                          <span style={{ fontSize: '9px', color: 'var(--text-secondary)', textTransform: 'uppercase', background: 'var(--bg-secondary)', padding: '2px 5px', borderRadius: '4px', border: '1px solid var(--border)', fontWeight: 600 }}>
                                            {prod.category || 'Product'}
                                          </span>
                                        </div>

                                        <div style={{ color: 'var(--text-primary)', fontSize: '11.5px', fontWeight: 600, lineHeight: '1.3' }}>
                                          {prod.client_description || prod.name}
                                        </div>

                                        {/* Specs Badges */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                                          {prod.brand && (
                                            <span style={{ fontSize: '9.5px', background: 'var(--bg-secondary)', padding: '1px 5px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                              {prod.brand}
                                            </span>
                                          )}
                                          {prod.system_power && (
                                            <span style={{ fontSize: '9.5px', background: 'var(--bg-secondary)', padding: '1px 5px', borderRadius: '3px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                                              {prod.system_power}W
                                            </span>
                                          )}
                                          {prod.kelvin && (
                                            <span style={{ fontSize: '9.5px', background: 'var(--bg-secondary)', padding: '1px 5px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                              {prod.kelvin}
                                            </span>
                                          )}
                                          {prod.dimming_protocol && (
                                            <span style={{ fontSize: '9.5px', background: 'var(--bg-secondary)', padding: '1px 5px', borderRadius: '3px', color: 'var(--text-info)' }}>
                                              {prod.dimming_protocol}
                                            </span>
                                          )}
                                          <span style={{ fontSize: '9.5px', color: prod.stock_level > 0 ? 'var(--text-success)' : 'var(--text-warning)', marginLeft: 'auto', fontWeight: 600 }}>
                                            {prod.stock_level > 0 ? `${prod.stock_level} In Stock` : 'Out of Stock'}
                                          </span>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px', paddingTop: '6px', borderTop: '1px solid var(--border)' }}>
                                          <span style={{ fontWeight: 800, color: 'var(--text-info)', fontSize: '12px' }}>
                                            R {formatNum2(prod.retail_price || 0)}
                                          </span>
                                          <div style={{ display: 'flex', gap: '6px' }}>
                                            <button
                                              type="button"
                                              className="btn btn-xs btn-ghost"
                                              style={{ fontSize: '10.5px', padding: '3px 8px', border: '1px solid var(--border)' }}
                                              onClick={() => setSelectedCatalogProduct(prod)}
                                            >
                                              Specs ↗
                                            </button>
                                            <button
                                              type="button"
                                              className="btn btn-xs btn-primary"
                                              style={{ fontSize: '10.5px', padding: '3px 10px', fontWeight: 600 }}
                                              onClick={() => handleAddProductToOrder(prod)}
                                            >
                                              + Add
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* ADD ROW CONTROLS */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button 
                            type="button"
                            className="btn btn-ghost"
                            style={{ border: '1px dashed var(--border)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                            onClick={handleAddSpreadsheetRow}
                          >
                             <Plus size={14} /> Add new fixture row
                          </button>
                          
                          <button 
                            type="button"
                            className="btn btn-ghost"
                            style={{ border: '1px dashed var(--border-tertiary)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', background: 'rgba(0,0,0,0.02)' }}
                            onClick={handleAddBlankSpacerRow}
                            title="Insert a thin blank space row to group fixtures"
                          >
                             <Plus size={14} /> Add blank space row
                          </button>
                          
                          {!showAreaBreakdown && (
                            <button 
                              type="button"
                              className="btn btn-ghost"
                              style={{ border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', background: 'var(--bg-secondary)' }}
                              onClick={() => setShowAreaBreakdown(true)}
                            >
                              Show Area Breakdown 📊
                            </button>
                          )}
                        </div>
                        
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          * Stock items highlight in <span style={{ color: 'var(--text-info)', fontWeight: 600 }}>blue</span>. Selections highlight in <span style={{ color: 'var(--text-success)', fontWeight: 600 }}>green</span>. Low-margins highlight in <span style={{ color: 'var(--text-danger)', fontWeight: 600 }}>red</span>.
                        </div>
                      </div>

                      {/* ORDER-LEVEL IMPORTANT NOTES (IMAGE 3 SPREADSHEET STYLE) */}
                      <div style={{ marginTop: '24px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                        <div style={{ background: '#3b82f6', color: '#ffffff', padding: '9px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '13px', letterSpacing: '0.4px' }}>
                            <span>NOTES:</span>
                            <span style={{ fontWeight: 500, fontSize: '12px', opacity: 0.95 }}>Please use this space to leave important notes :)</span>
                          </div>
                          {orderNotes && (
                            <span style={{ fontSize: '10px', fontWeight: 700, background: 'rgba(255,255,255,0.25)', padding: '2px 8px', borderRadius: '4px' }}>
                              Notes Attached
                            </span>
                          )}
                        </div>
                        <div style={{ padding: '14px 16px' }}>
                          <textarea
                            className="form-control"
                            rows={5}
                            placeholder="Please use this space to leave important notes for the order (e.g. The 13 drivers are meant for Kenzo's inside Owners Villa and Hoseki. They were originally meant to be 1-10V Dim, not DALI. We are not charging the client)..."
                            value={orderNotes}
                            onChange={e => {
                              setOrderNotes(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            style={{
                              width: '100%',
                              fontSize: '12.5px',
                              lineHeight: '1.6',
                              padding: '10px 12px',
                              background: 'var(--bg-secondary)',
                              border: '1px solid var(--border)',
                              borderRadius: '6px',
                              color: 'var(--text-primary)',
                              resize: 'vertical',
                              minHeight: '100px',
                              fontFamily: 'inherit'
                            }}
                          />
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                            <span>Order notes are shared across Takeoff and Sales Tracker. Click 'Save & Update' above to commit changes.</span>
                            <span>{orderNotes.length} characters</span>
                          </div>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
  );
}
