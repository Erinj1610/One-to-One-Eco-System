import React from 'react';
import ClientPeekCard from '../common/ClientPeekCard';
import { Search } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function SalesTrackerPipelineView({
  filteredPipelineOrders, formatCompactOrderId, getOrderDepositInfo, handleOpenWorkspace, handlePipelineSort, handleUpdateOrderExpectedMonth, mapOrderToDivision, monthPickerOptions, pipelineDivFilter, pipelinePmFilter, pipelineSavingId, pipelineSearch, pipelineTbcOnly, pmOptions, preDepositOrders, renderPipelineSortIcon, setPipelineDivFilter, setPipelinePmFilter, setPipelineSearch, setPipelineTbcOnly, statusColor,
}) {
  return (
          <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)' }}>
            <div style={{ padding: '16px 20px' }}>
              {/* Pipeline Header Summary & Info Banner */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', padding: '16px 20px', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(217, 119, 6, 0.03) 100%)', borderRadius: '12px', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span className="badge b-warning" style={{ textTransform: 'uppercase', fontSize: '9px', fontWeight: 800, letterSpacing: '0.5px' }}>Pre-Deposit Pipeline</span>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Orders pending initial deposit payment</span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    ⚡ Deposit Pipeline & Expected Month Manager
                  </h2>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Assign expected deposit months to feed <strong>Executive KPI 3 (Expected Deposits Pipeline)</strong>. Orders left as <strong>TBC</strong> are strictly kept off monthly KPI columns.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ background: 'var(--bg-primary)', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 700 }}>Total Order Value (Ex-VAT)</div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      R {formatNum2(preDepositOrders.reduce((sum, o) => sum + (Number(o.value) || 0), 0))}
                    </div>
                  </div>
                  <div style={{ background: 'var(--bg-primary)', padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.4)', textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', textTransform: 'uppercase', color: '#f59e0b', fontWeight: 700 }}>Projected Deposit (Ex-VAT)</div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#f59e0b' }}>
                      R {formatNum2(preDepositOrders.reduce((sum, o) => sum + getOrderDepositInfo(o).depositValue, 0))}
                    </div>
                  </div>
                  <div style={{ background: 'var(--bg-primary)', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 700 }}>Scheduled / TBC</div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      <span style={{ color: 'var(--text-success)' }}>{preDepositOrders.filter(o => o.expected_deposit_month && o.expected_deposit_month !== 'TBC').length}</span>
                      <span style={{ color: 'var(--text-tertiary)', margin: '0 4px' }}>/</span>
                      <span style={{ color: '#ef4444' }}>{preDepositOrders.filter(o => !o.expected_deposit_month || o.expected_deposit_month === 'TBC').length} TBC</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Filters Bar */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <div style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '300px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ position: 'relative', width: '100%', maxWidth: '320px' }}>
                    <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-tertiary)' }} />
                    <input 
                      type="search"
                      placeholder="Search Quote, Order ID, Project, Client or PM..."
                      className="form-control"
                      style={{ paddingLeft: '32px', fontSize: '13px', height: '34px' }}
                      value={pipelineSearch}
                      onChange={e => setPipelineSearch(e.target.value)}
                    />
                  </div>

                  <select 
                    className="form-control"
                    style={{ width: '160px', height: '34px', fontSize: '13px' }}
                    value={pipelinePmFilter}
                    onChange={e => setPipelinePmFilter(e.target.value)}
                  >
                    <option value="All">All PMs ({pmOptions.length})</option>
                    {pmOptions.map(pm => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>

                  <select 
                    className="form-control"
                    style={{ width: '200px', height: '34px', fontSize: '13px' }}
                    value={pipelineDivFilter}
                    onChange={e => setPipelineDivFilter(e.target.value)}
                  >
                    <option value="All">All Divisions</option>
                    <option value="MODUS PROFESSIONAL ( Ryan )">MODUS PROFESSIONAL ( Ryan )</option>
                    <option value="MODUS SIGNATURE ( Thando )">MODUS SIGNATURE ( Thando )</option>
                    <option value="MADE ( Jon-Peer)">MADE ( Jon-Peer)</option>
                    <option value="LUXELINE">LUXELINE</option>
                    <option value="MODUS PROJECTS ( Dani )">MODUS PROJECTS ( Dani )</option>
                    <option value="PROJECTS (Dani own)">PROJECTS (Dani own)</option>
                    <option value="MOOD STORES">MOOD STORES</option>
                    <option value="INTERNAL - Office">INTERNAL - Office</option>
                    <option value="UNALLOCATED / UNASSIGNED">UNALLOCATED / UNASSIGNED</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setPipelineTbcOnly(!pipelineTbcOnly)}
                    className="btn btn-sm"
                    style={{
                      height: '34px',
                      padding: '0 12px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      borderRadius: '6px',
                      border: pipelineTbcOnly ? '1.5px solid #ef4444' : '1px solid var(--border)',
                      background: pipelineTbcOnly ? 'rgba(239, 68, 68, 0.12)' : 'var(--bg-secondary)',
                      color: pipelineTbcOnly ? '#ef4444' : 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    ⚠️ TBC Only ({preDepositOrders.filter(o => !o.expected_deposit_month || o.expected_deposit_month === 'TBC').length})
                  </button>

                  {(pipelineSearch || pipelinePmFilter !== 'All' || pipelineDivFilter !== 'All' || pipelineTbcOnly) && (
                    <button
                      type="button"
                      onClick={() => {
                        setPipelineSearch('');
                        setPipelinePmFilter('All');
                        setPipelineDivFilter('All');
                        setPipelineTbcOnly(false);
                      }}
                      className="btn btn-ghost btn-sm"
                      style={{ height: '34px', fontSize: '12px', color: 'var(--text-secondary)' }}
                    >
                      Clear Filters ×
                    </button>
                  )}
                </div>

                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Showing {filteredPipelineOrders.length} of {preDepositOrders.length} pre-deposit orders
                </div>
              </div>

            </div>

            {/* TIER 2: Pipeline Orders Full-Bleed Table */}
            <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: '68vh', position: 'relative' }}>
              <table className="table" style={{ margin: 0, width: '100%', fontSize: '12.5px', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: '#f8fafc' }}>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <th onClick={() => handlePipelineSort('id')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order ID {renderPipelineSortIcon('id')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('quote_name')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Quote / Order Name {renderPipelineSortIcon('quote_name')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('projectName')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Linked Project {renderPipelineSortIcon('projectName')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('projectClient')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Client {renderPipelineSortIcon('projectClient')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('projectPm')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Project Manager {renderPipelineSortIcon('projectPm')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('division')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Division {renderPipelineSortIcon('division')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('value')} style={{ cursor: 'pointer', userSelect: 'none', textAlign: 'right', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', justifyContent: 'flex-end', width: '100%' }}>Order Value (Ex-VAT) {renderPipelineSortIcon('value')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('deposit_value')} style={{ cursor: 'pointer', userSelect: 'none', textAlign: 'right', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.04em', background: '#fef3c7' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', justifyContent: 'flex-end', width: '100%', color: '#b45309', fontWeight: 700 }}>
                          Projected Deposit {renderPipelineSortIcon('deposit_value')}
                        </div>
                      </th>
                      <th onClick={() => handlePipelineSort('status')} style={{ cursor: 'pointer', userSelect: 'none', textAlign: 'center', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Status {renderPipelineSortIcon('status')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('expected_deposit_month')} style={{ cursor: 'pointer', userSelect: 'none', minWidth: '220px', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.04em', background: '#fef3c7' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#b45309', fontWeight: 700 }}>
                          Expected Deposit Month {renderPipelineSortIcon('expected_deposit_month')}
                        </div>
                      </th>
                      <th style={{ width: '80px', textAlign: 'center', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPipelineOrders.map(o => {
                      const retail = Number(o.value) || 0;
                      const { depositValue: depVal, depositPercent: depPct } = getOrderDepositInfo(o);
                      const currentMonth = o.expected_deposit_month || o.expectedDepositMonth || 'TBC';
                      const isTbc = !currentMonth || currentMonth === 'TBC';
                      const isSaving = pipelineSavingId === o.id;
                      const div = mapOrderToDivision(o);

                      return (
                        <tr 
                          key={o.id}
                          style={{
                            background: isTbc ? 'rgba(239, 68, 68, 0.03)' : 'transparent',
                            transition: 'background 0.15s ease'
                          }}
                        >
                          <td style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-info)' }}>
                            <span title={o.id} style={{ display: 'inline-block', maxWidth: '125px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {formatCompactOrderId(o.id, o.po_number || o.poNumber)}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {o.quote_name || o.orderName || o.name || '—'}
                          </td>
                          <td>
                            <span style={{ fontWeight: 600 }}>{o.projectName || '—'}</span>
                          </td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <ClientPeekCard clientName={o.projectClient} style={{ fontSize: '12px' }} />
                          </td>
                          <td>
                            <span className="badge b-secondary" style={{ fontSize: '11px', fontWeight: 600 }}>
                              {o.projectPm || 'Unassigned'}
                            </span>
                          </td>
                          <td style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                            {div}
                          </td>
                          <td style={{ fontWeight: 600, textAlign: 'right', color: 'var(--text-primary)' }}>
                            R {formatNum2(retail)}
                          </td>
                          <td style={{ fontWeight: 700, textAlign: 'right', color: '#f59e0b', background: 'rgba(245, 158, 11, 0.03)' }}>
                            <div>R {formatNum2(depVal)}</div>
                            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 600 }}>({depPct}% deposit)</span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span className={`badge ${statusColor[o.status] || 'b-warning'}`}>{o.status || 'Draft'}</span>
                          </td>
                          <td style={{ background: isTbc ? 'rgba(239, 68, 68, 0.06)' : 'rgba(16, 185, 129, 0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <select
                                className="form-control"
                                style={{
                                  height: '32px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  borderColor: isTbc ? '#ef4444' : '#10b981',
                                  background: 'var(--bg-primary)',
                                  color: isTbc ? '#ef4444' : 'var(--text-primary)',
                                  cursor: 'pointer'
                                }}
                                value={currentMonth}
                                onChange={e => handleUpdateOrderExpectedMonth(o, e.target.value)}
                              >
                                {monthPickerOptions.map(opt => (
                                  <option key={opt} value={opt}>
                                    {opt === 'TBC' ? '⚠️ TBC (Unscheduled / Excluded from KPI 3)' : opt}
                                  </option>
                                ))}
                              </select>
                              {isSaving && (
                                <span style={{ fontSize: '11px', color: 'var(--text-info)', fontWeight: 600 }}>Saving...</span>
                              )}
                            </div>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenWorkspace(o)}
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '4px 10px', fontSize: '11.5px', color: 'var(--text-info)', fontWeight: 600 }}
                              title="Open in Workspace"
                            >
                              Open ↗
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredPipelineOrders.length === 0 && (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-tertiary)' }}>
                          No pre-deposit orders match your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
          </div>
  );
}
