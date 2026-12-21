import React from 'react';
import { ChevronRight } from 'lucide-react';
import ClientPeekCard from '../common/ClientPeekCard';
import OneToOneLoader from '../common/OneToOneLoader';
import EmptyStateBanner from '../common/EmptyStateBanner';
import { formatNum2 } from '../../utils/currency';
import { computeOrderStageInfo } from '../../utils/workflowStage';

export default function OrdersLedgerTable({
  tableDensity, sortedOrders, selectedPoNumbers, toggleSelectAllPos, handleSort, renderSortIcon, visibleColumns, paginatedOrders, subOrdersByParent, expandedMasterOrders, debouncedSearchQuery, handleOpenWorkspace, toggleSelectPo, toggleExpandMaster, formatCompactOrderId, navigate, isStoreLoading, filteredOrders, setSearchQuery, setFilterStatus, setSubOrderFilter, blendedMarginCompany, workflowAlertByPo = {},
}) {
  return (
            <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: '68vh', position: 'relative' }}>
              <table className={`table ${tableDensity === 'compact' ? 'density-compact' : ''}`} style={{ margin: 0, width: '100%', fontSize: tableDensity === 'compact' ? '11.5px' : '12.5px', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ width: '40px', textAlign: 'center', padding: '10px 8px', verticalAlign: 'middle' }}>
                      <input 
                        type="checkbox" 
                        checked={sortedOrders.length > 0 && sortedOrders.every(o => selectedPoNumbers.has(o.id))}
                        onChange={() => toggleSelectAllPos(sortedOrders)}
                        style={{ cursor: 'pointer' }}
                      />
                    </th>
                    <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order ID {renderSortIcon('id')}</div>
                    </th>
                    <th onClick={() => handleSort('quote_name')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Name {renderSortIcon('quote_name')}</div>
                    </th>
                    {visibleColumns.project !== false && (
                      <th onClick={() => handleSort('project')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Linked Project {renderSortIcon('project')}</div>
                      </th>
                    )}
                    {visibleColumns.client !== false && (
                      <th onClick={() => handleSort('client')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Client {renderSortIcon('client')}</div>
                      </th>
                    )}
                    {visibleColumns.pm !== false && (
                      <th onClick={() => handleSort('pm')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Project Manager {renderSortIcon('pm')}</div>
                      </th>
                    )}
                    {visibleColumns.margin !== false && (
                      <th onClick={() => handleSort('margin')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Margin {renderSortIcon('margin')}</div>
                      </th>
                    )}
                    {visibleColumns.value !== false && (
                      <th onClick={() => handleSort('value')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Value {renderSortIcon('value')}</div>
                      </th>
                    )}
                    {visibleColumns.paid !== false && (
                      <th onClick={() => handleSort('paid')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Amount Paid {renderSortIcon('paid')}</div>
                      </th>
                    )}
                    {visibleColumns.outstanding !== false && (
                      <th onClick={() => handleSort('outstanding')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Balance Outstanding {renderSortIcon('outstanding')}</div>
                      </th>
                    )}
                    {visibleColumns.status !== false && (
                      <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Status {renderSortIcon('status')}</div>
                      </th>
                    )}
                    {visibleColumns.paymentStatus !== false && (
                      <th onClick={() => handleSort('paymentStatus')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Payment Status {renderSortIcon('paymentStatus')}</div>
                      </th>
                    )}
                    <th style={{ padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                      Process Stage
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedOrders.map(o => {
                    const cost = o.costValue || 0;
                    const retail = o.value || 0;
                    const margin = retail > 0 ? Math.round(((retail - cost) / retail) * 100) : 0;
                    const isLowMargin = margin < 39;
                    const isSelected = selectedPoNumbers.has(o.id);

                    const childSubs = subOrdersByParent[o.id] || subOrdersByParent[o.po_number] || [];
                    const hasChildSubs = childSubs.length > 0;
                    const isExpanded = expandedMasterOrders.has(o.id) || (debouncedSearchQuery && childSubs.some(sub => (sub.id || '').toLowerCase().includes(debouncedSearchQuery.toLowerCase())));

                    return (
                      <React.Fragment key={o.id}>
                        <tr 
                          className="clickable" 
                          onClick={() => handleOpenWorkspace(o)}
                          style={{
                            background: isSelected ? 'rgba(59, 130, 246, 0.08)' : (hasChildSubs ? 'rgba(59, 130, 246, 0.02)' : 'transparent'),
                            borderLeft: isSelected ? '3px solid #3b82f6' : '3px solid transparent'
                          }}
                        >
                          <td onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
                            <input 
                              type="checkbox" 
                              checked={selectedPoNumbers.has(o.id)}
                              onChange={(e) => toggleSelectPo(o.id, e)}
                              style={{ cursor: 'pointer' }}
                            />
                          </td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600 }} onClick={e => e.stopPropagation()}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'nowrap' }}>
                              {hasChildSubs && (
                                <button
                                  type="button"
                                  style={{
                                    padding: 0,
                                    height: '20px',
                                    width: '20px',
                                    borderRadius: '4px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: isExpanded ? '#0f172a' : '#94a3b8',
                                    background: isExpanded ? '#f1f5f9' : 'transparent',
                                    border: '1px solid #e2e8f0',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease'
                                  }}
                                  onClick={(e) => toggleExpandMaster(o.id, e)}
                                  title={isExpanded ? "Collapse Sub-Orders" : `Expand ${childSubs.length} Sub-Orders`}
                                >
                                  <ChevronRight 
                                    size={12} 
                                    style={{ 
                                      transform: isExpanded ? 'rotate(90deg)' : 'none', 
                                      transition: 'transform 0.15s ease' 
                                    }} 
                                  />
                                </button>
                              )}
                              <span 
                                style={{ 
                                  cursor: 'pointer', 
                                  textDecoration: 'none', 
                                  color: '#0f172a',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  padding: '2px 7px',
                                  borderRadius: '5px',
                                  background: '#f8fafc',
                                  border: '1px solid #e2e8f0',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  maxWidth: '125px',
                                  display: 'inline-block'
                                }} 
                                onClick={() => handleOpenWorkspace(o)}
                                title={o.id}
                              >
                                {formatCompactOrderId(o.id, o.po_number || o.poNumber)}
                              </span>
                              {hasChildSubs && (
                                <span 
                                  style={{ 
                                    fontSize: '9.5px', 
                                    padding: '2px 6px', 
                                    borderRadius: '4px', 
                                    border: '1px solid #e2e8f0', 
                                    background: '#f1f5f9', 
                                    color: '#475569', 
                                    fontWeight: 700,
                                    letterSpacing: '0.04em',
                                    textTransform: 'uppercase',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  {childSubs.length}P
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ fontWeight: 600, color: '#0f172a' }}>{o.quote_name || 'Standard Quotation'}</td>
                          <td style={{ fontWeight: 600, color: '#334155', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); navigate(`/projects/${o.projectKey}`); }}>
                            <span style={{ borderBottom: '1px dotted #cbd5e1' }}>{o.projectName}</span>
                          </td>
                          <td onClick={e => e.stopPropagation()}>
                            <ClientPeekCard clientName={o.projectClient} />
                          </td>
                          <td style={{ color: '#64748b' }}>{o.projectPm || '—'}</td>
                          <td style={{ fontWeight: 700, color: isLowMargin ? '#dc2626' : '#16a34a', fontFamily: 'monospace' }}>
                            {margin}%
                          </td>
                          <td style={{ fontWeight: 600, fontFamily: 'monospace', color: '#0f172a' }}>R {formatNum2(retail)}</td>
                          <td style={{ color: '#16a34a', fontFamily: 'monospace' }}>R {formatNum2(o.paid || 0)}</td>
                          <td style={{ fontWeight: 600, color: o.outstanding > 0 ? '#d97706' : '#94a3b8', fontFamily: 'monospace' }}>
                            R {formatNum2(o.outstanding || 0)}
                          </td>
                          <td>
                            <span className={`status-pill ${
                              o.status === 'Complete' ? 'complete' : o.status === 'Ongoing' ? 'ongoing' : o.status === 'Pending' ? 'pending' : 'draft'
                            }`}>
                              <span className="status-pill-dot" />
                              {o.status || 'Draft'}
                            </span>
                          </td>
                          <td>
                            <span className={`status-pill ${
                              o.paymentStatus === 'Fully Paid' ? 'complete' : o.paymentStatus === 'Partially Paid' ? 'partial' : 'draft'
                            }`}>
                              <span className="status-pill-dot" />
                              {o.paymentStatus || 'Unpaid'}
                            </span>
                          </td>
                          <td>
                            {(() => {
                              const st = computeOrderStageInfo(o, workflowAlertByPo);
                              return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
                                  <span style={{
                                    fontSize: '10.5px', fontWeight: 700, padding: '2px 7px', borderRadius: '999px',
                                    background: st.bg, color: st.color, whiteSpace: 'nowrap'
                                  }}>
                                    {st.short}
                                  </span>
                                  {st.alert && (
                                    <span
                                      title={st.alert.latest_reason || 'Open Send-Back / Alert'}
                                      style={{
                                        fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px',
                                        background: st.alert.latest_type === 'SPEC_CHANGE_ALERT' ? '#fef2f2' : '#fffbeb',
                                        color: st.alert.latest_type === 'SPEC_CHANGE_ALERT' ? '#b91c1c' : '#b45309',
                                        border: st.alert.latest_type === 'SPEC_CHANGE_ALERT' ? '1px solid #fecaca' : '1px solid #fde68a',
                                        whiteSpace: 'nowrap'
                                      }}
                                    >
                                      ↩ {st.alert.departments?.join(', ') || 'Alert'} ({st.alert.open_count})
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                        </tr>

                        {/* Hierarchical Sub-Orders List */}
                        {isExpanded && childSubs.map(sub => {
                          const subCost = sub.costValue || 0;
                          const subRetail = sub.value || 0;
                          const subMargin = subRetail > 0 ? Math.round(((subRetail - subCost) / subRetail) * 100) : 0;
                          const subPaid = sub.paid || 0;
                          const subOut = sub.outstanding || 0;
                          const isSubSelected = selectedPoNumbers.has(sub.id);

                          return (
                            <tr 
                              key={sub.id}
                              className="clickable"
                              onClick={() => handleOpenWorkspace(sub)}
                              style={{ 
                                background: isSubSelected ? 'rgba(59, 130, 246, 0.08)' : 'rgba(255, 255, 255, 0.015)',
                                borderLeft: isSubSelected ? '3px solid #3b82f6' : '3px solid transparent'
                              }}
                            >
                              <td onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
                                <input 
                                  type="checkbox" 
                                  checked={selectedPoNumbers.has(sub.id)}
                                  onChange={(e) => toggleSelectPo(sub.id, e)}
                                  style={{ cursor: 'pointer' }}
                                />
                              </td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, paddingLeft: '32px' }} onClick={e => e.stopPropagation()}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'nowrap' }}>
                                  <span style={{ color: '#94a3b8', fontSize: '11px', userSelect: 'none' }}>↳</span>
                                  <span 
                                    style={{ 
                                      cursor: 'pointer', 
                                      color: '#475569', 
                                      textDecoration: 'none',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      background: '#f8fafc',
                                      border: '1px solid #e2e8f0',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      maxWidth: '120px'
                                    }} 
                                    onClick={() => handleOpenWorkspace(sub)}
                                    title={sub.id}
                                  >
                                    {formatCompactOrderId(sub.id, sub.po_number || sub.poNumber)}
                                  </span>
                                  <span 
                                    style={{ 
                                      fontSize: '9.5px', 
                                      padding: '1px 5px', 
                                      borderRadius: '4px', 
                                      border: '1px solid #e2e8f0', 
                                      background: '#f1f5f9', 
                                      color: '#64748b', 
                                      fontWeight: 600,
                                      whiteSpace: 'nowrap'
                                    }}
                                  >
                                    {sub.phase_name || sub.phaseName || `Phase ${sub.sub_order_index || 1}`}
                                  </span>
                                </div>
                              </td>
                              <td style={{ fontWeight: 500, color: '#475569' }}>{sub.quote_name || 'Phase Scope'}</td>
                              <td style={{ fontWeight: 500, color: '#475569', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); navigate(`/projects/${sub.projectKey || o.projectKey}`); }}>
                                <span style={{ borderBottom: '1px dotted #cbd5e1' }}>{sub.projectName || o.projectName}</span>
                              </td>
                              <td onClick={e => e.stopPropagation()}>
                                <ClientPeekCard clientName={sub.projectClient || o.projectClient} />
                              </td>
                              <td style={{ color: '#94a3b8' }}>{sub.projectPm || o.projectPm || '—'}</td>
                              <td style={{ fontWeight: 600, color: subMargin < 39 ? '#dc2626' : '#16a34a', fontFamily: 'monospace' }}>
                                {subMargin}%
                              </td>
                              <td style={{ fontWeight: 600, fontFamily: 'monospace', color: '#0f172a' }}>R {formatNum2(subRetail)}</td>
                              <td style={{ color: '#16a34a', fontFamily: 'monospace' }}>R {formatNum2(subPaid)}</td>
                              <td style={{ fontWeight: 600, color: subOut > 0 ? '#d97706' : '#94a3b8', fontFamily: 'monospace' }}>
                                R {formatNum2(subOut)}
                              </td>
                              <td>
                                <span className={`status-pill ${
                                  sub.status === 'Complete' ? 'complete' : sub.status === 'Ongoing' ? 'ongoing' : sub.status === 'Pending' ? 'pending' : 'draft'
                                }`}>
                                  <span className="status-pill-dot" />
                                  {sub.status || 'Draft'}
                                </span>
                              </td>
                              <td>
                                <span className={`status-pill ${
                                  sub.paymentStatus === 'Fully Paid' ? 'complete' : sub.paymentStatus === 'Partially Paid' ? 'partial' : 'draft'
                                }`}>
                                  <span className="status-pill-dot" />
                                  {sub.paymentStatus || 'Unpaid'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}

                  {isStoreLoading && (
                    <tr>
                      <td colSpan={12} style={{ textAlign: 'center', padding: '48px' }}>
                        <OneToOneLoader size="lg" text="Loading live orders & quotations..." />
                      </td>
                    </tr>
                  )}
                  {!isStoreLoading && filteredOrders.length === 0 && (
                    <EmptyStateBanner
                      colSpan={12}
                      title="No orders or quotations found"
                      subtitle="No records matched your search terms or active status filters."
                      onClear={() => { setSearchQuery(''); setFilterStatus('All'); setSubOrderFilter?.('All'); }}
                      clearLabel="Reset search & filters"
                    />
                  )}
                </tbody>
                {sortedOrders.length > 0 && (() => {
                  const totalVal = sortedOrders.reduce((s, o) => s + (Number(o.value) || 0), 0);
                  const totalPaid = sortedOrders.reduce((s, o) => s + (Number(o.paid) || 0), 0);
                  const totalOut = sortedOrders.reduce((s, o) => s + (Number(o.outstanding) || 0), 0);
                  return (
                    <tfoot style={{ position: 'sticky', bottom: 0, background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', zIndex: 5, boxShadow: '0 -2px 6px rgba(0,0,0,0.06)' }}>
                      <tr>
                        <td colSpan={6} style={{ fontWeight: 700, fontSize: '11px', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '12px 14px', whiteSpace: 'nowrap' }}>
                          LEDGER TOTAL ({sortedOrders.length} {sortedOrders.length === 1 ? 'Order' : 'Orders'})
                        </td>
                        <td style={{ fontWeight: 700, fontSize: '12px', color: blendedMarginCompany < 39 ? 'var(--text-danger)' : 'var(--text-success)', padding: '12px 12px', whiteSpace: 'nowrap' }}>
                          {blendedMarginCompany}%
                        </td>
                        <td style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--text-primary)', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums', padding: '12px 12px', whiteSpace: 'nowrap' }}>
                          R {formatNum2(totalVal)}
                        </td>
                        <td style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--text-success)', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums', padding: '12px 12px', whiteSpace: 'nowrap' }}>
                          R {formatNum2(totalPaid)}
                        </td>
                        <td style={{ fontWeight: 700, fontSize: '12.5px', color: totalOut > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums', padding: '12px 12px', whiteSpace: 'nowrap' }}>
                          R {formatNum2(totalOut)}
                        </td>
                        <td colSpan={2} />
                      </tr>
                    </tfoot>
                  );
                })()}
              </table>
            </div>
  );
}
