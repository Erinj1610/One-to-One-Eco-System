import React, { useState, useEffect } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Lock, Search } from 'lucide-react';
import ClientPeekCard from '../common/ClientPeekCard';
import EmptyStateBanner from '../common/EmptyStateBanner';
import OneToOneLoader from '../common/OneToOneLoader';
import SearchableFilterDropdown from '../common/SearchableFilterDropdown';
import TableViewOptions from '../common/TableViewOptions';
import { formatNum2 } from '../../utils/currency';
import { API_BASE } from '../../api_config';
import { computeOrderStageInfo } from '../../utils/workflowStage';

export default function SalesTrackerLedgerView({
  ST_TABLE_COLUMNS, activeKpiFilter, activePage, applyPreset, checkIsSubOrder, clientFilter, clientOptions, datePreset, endDate, expandedMasterOrders, filterStatus, filteredOrders, formatCompactOrderId, handleBulkExcelExport, handleBulkExcelImport, handleChangeDensity, handleGenerateReconciliationTemplate, handleOpenWorkspace, handleSort, handleToggleColumn, isStoreLoading, isSupplierMarginMode, kpis, navigate, pageSize, paginatedOrders, paymentStatusFilter, pmFilter, pmOptions, projectFilterKey, projectOptions, renderSortIcon, searchQuery, selectedOrders, setActiveKpiFilter, setClientFilter, setCurrentPage, setDatePreset, setEndDate, setFilterStatus, setPageSize, setPaymentStatusFilter, setPmFilter, setProjectFilterKey, setSearchQuery, setSelectedOrders, setShowSheetComparisonModal, setStartDate, setSubOrderFilter, sheetComparisonRows, sortedOrders, startDate, statusColor, subOrderFilter, subOrdersByParent, tableDensity, toggleExpandMaster, totalPages, visibleColumns,
}) {
  const [workflowAlertByPo, setWorkflowAlertByPo] = useState({});
  useEffect(() => {
    fetch(`${API_BASE}/api/order-workflow/summary`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d?.by_po) setWorkflowAlertByPo(d.by_po); })
      .catch(() => {});
  }, []);
  return (
            <>
              {/* Date range filter banner */}
          <div style={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            gap: '12px', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            background: '#ffffff', 
            border: '1px solid #e2e8f0', 
            borderRadius: '12px', 
            padding: '12px 16px', 
            marginBottom: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Date Range
              </span>
              <div style={{ display: 'flex', gap: '4px', background: '#f8fafc', padding: '2px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                {['All Time', 'Last Week', 'Last 30 Days', 'Financial Year'].map(preset => {
                  const isActive = datePreset === preset;
                  return (
                    <button
                      key={preset}
                      onClick={() => applyPreset(preset)}
                      type="button"
                      style={{ 
                        padding: '4px 10px', 
                        fontSize: '11.5px', 
                        fontWeight: 600,
                        borderRadius: '4px',
                        border: 'none',
                        background: isActive ? '#0f172a' : 'transparent',
                        color: isActive ? '#ffffff' : '#64748b',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11.5px', color: '#64748b' }}>Custom:</span>
              <input
                type="date"
                className="form-control"
                style={{ width: '130px', height: '30px', padding: '2px 8px', fontSize: '11.5px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#0f172a' }}
                value={startDate}
                onChange={e => { setStartDate(e.target.value); setDatePreset('Custom'); }}
              />
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>to</span>
              <input
                type="date"
                className="form-control"
                style={{ width: '130px', height: '30px', padding: '2px 8px', fontSize: '11.5px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#0f172a' }}
                value={endDate}
                onChange={e => { setEndDate(e.target.value); setDatePreset('Custom'); }}
              />
            </div>
          </div>
          {/* KPI STATS GRID */}
          {/* KPI STATS GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px', marginBottom: '20px' }}>
            {/* Total Orders Card */}
            <div 
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'all' ? null : 'all')}
              style={{ 
                background: '#ffffff', 
                border: activeKpiFilter === 'all' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer',
                boxShadow: activeKpiFilter === 'all' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Total Orders
                </span>
                <span style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  padding: '1px 6px', 
                  borderRadius: '4px', 
                  fontSize: '10px', 
                  fontWeight: 600, 
                  background: '#f1f5f9', 
                  color: '#475569' 
                }}>
                  {kpis.all.qty} docs
                </span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                R {formatNum2(kpis.all.value)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                <span>Paid: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(kpis.all.paid)}</strong></span>
                <span>Bal: <strong style={{ color: '#64748b', fontFamily: 'monospace' }}>R {formatNum2(kpis.all.outstanding)}</strong></span>
              </div>
            </div>

            {/* Pending Orders Card */}
            <div 
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'pending' ? null : 'pending')}
              style={{ 
                background: '#ffffff', 
                border: activeKpiFilter === 'pending' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer',
                boxShadow: activeKpiFilter === 'pending' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Pending Orders
                </span>
                <span style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  padding: '1px 6px', 
                  borderRadius: '4px', 
                  fontSize: '10px', 
                  fontWeight: 600, 
                  background: '#fef3c7', 
                  color: '#b45309' 
                }}>
                  {kpis.pending.qty} docs
                </span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                R {formatNum2(kpis.pending.value)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                <span>Paid: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(kpis.pending.paid)}</strong></span>
                <span>Bal: <strong style={{ color: '#64748b', fontFamily: 'monospace' }}>R {formatNum2(kpis.pending.outstanding)}</strong></span>
              </div>
            </div>

            {/* Active Orders Card */}
            <div 
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'active' ? null : 'active')}
              style={{ 
                background: '#ffffff', 
                border: activeKpiFilter === 'active' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer',
                boxShadow: activeKpiFilter === 'active' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Active Orders
                </span>
                <span style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  padding: '1px 6px', 
                  borderRadius: '4px', 
                  fontSize: '10px', 
                  fontWeight: 600, 
                  background: '#dcfce7', 
                  color: '#15803d' 
                }}>
                  {kpis.active.qty} docs
                </span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                R {formatNum2(kpis.active.value)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                <span>Paid: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(kpis.active.paid)}</strong></span>
                <span>Bal: <strong style={{ color: '#64748b', fontFamily: 'monospace' }}>R {formatNum2(kpis.active.outstanding)}</strong></span>
              </div>
            </div>

            {/* Complete Orders Card */}
            <div 
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'complete' ? null : 'complete')}
              style={{ 
                background: '#ffffff', 
                border: activeKpiFilter === 'complete' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer',
                boxShadow: activeKpiFilter === 'complete' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Complete Orders
                </span>
                <span style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  padding: '1px 6px', 
                  borderRadius: '4px', 
                  fontSize: '10px', 
                  fontWeight: 600, 
                  background: '#f1f5f9', 
                  color: '#475569' 
                }}>
                  {kpis.complete.qty} docs
                </span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                R {formatNum2(kpis.complete.value)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                <span>Paid: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(kpis.complete.paid)}</strong></span>
                <span>Bal: <strong style={{ color: '#64748b', fontFamily: 'monospace' }}>R {formatNum2(kpis.complete.outstanding)}</strong></span>
              </div>
            </div>
          </div>


          {/* SEARCH, FILTER & LEDGER GRID */}
          <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)' }}>
            
            {/* TIER 1: TOP FILTER TOOLBAR */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '300px' }}>
                  <div style={{ position: 'relative', width: '100%', maxWidth: '360px' }}>
                    <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-tertiary)' }} />
                    <input 
                      type="search"
                      placeholder="Search Order ID, Order name, Linked Project, Client or PM..."
                      className="form-control"
                      style={{ paddingLeft: '32px', fontSize: '13px', height: '34px' }}
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                    />
                  </div>
                  
                  {/* OPTION 3: SUB-ORDER HIERARCHY FILTER TOGGLE */}
                  <SearchableFilterDropdown 
                    value={subOrderFilter}
                    onChange={setSubOrderFilter}
                    options={[
                      { value: 'All', label: 'All Orders' },
                      { value: 'Master', label: 'Master Only' },
                      { value: 'Sub', label: 'Sub-Orders Only' }
                    ]}
                    allLabel="All Orders"
                    width="145px"
                  />

                  <SearchableFilterDropdown 
                    value={filterStatus}
                    onChange={setFilterStatus}
                    options={['Draft', 'Pending', 'Ongoing', 'Complete', 'Cancelled']}
                    allLabel="All Statuses"
                    width="135px"
                  />

                  <SearchableFilterDropdown 
                    value={projectFilterKey}
                    onChange={setProjectFilterKey}
                    options={projectOptions}
                    allLabel="All Projects"
                    width="155px"
                  />

                  <SearchableFilterDropdown 
                    value={clientFilter}
                    onChange={setClientFilter}
                    options={clientOptions}
                    allLabel="All Clients"
                    width="155px"
                  />

                  <SearchableFilterDropdown 
                    value={pmFilter}
                    onChange={setPmFilter}
                    options={pmOptions}
                    allLabel="All PMs"
                    width="140px"
                  />

                  <SearchableFilterDropdown 
                    value={paymentStatusFilter}
                    onChange={setPaymentStatusFilter}
                    options={['Fully Paid', 'Partially Paid', 'Unpaid']}
                    allLabel="All Payments"
                    width="140px"
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Showing <strong>{filteredOrders.length}</strong> active sales records
                  </div>
                  <TableViewOptions 
                    storageKey="salestracker"
                    columns={ST_TABLE_COLUMNS}
                    visibleColumns={visibleColumns}
                    onToggleColumn={handleToggleColumn}
                    density={tableDensity}
                    onChangeDensity={handleChangeDensity}
                  />
                </div>
              </div>

              {/* BULK OPERATIONS CONTROL BAR */}
              <div 
                style={{ 
                  background: 'var(--bg-secondary)', 
                  border: '1px solid var(--border-strong)', 
                  borderRadius: '8px', 
                  padding: '12px 16px', 
                  marginBottom: '15px', 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  flexWrap: 'wrap', 
                  gap: '12px' 
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  ⚙️ Bulk Document Operations ({selectedOrders.length} orders selected)
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline" 
                    onClick={handleBulkExcelExport}
                    disabled={selectedOrders.length === 0}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '30px', fontSize: '12px' }}
                  >
                    📥 Export Selected to Excel
                  </button>

                  <span style={{ borderLeft: '1px solid var(--border)', height: '20px', margin: '0 4px' }}></span>

                  <label 
                    className="btn btn-sm btn-secondary" 
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', height: '30px', margin: 0, fontSize: '12px', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
                  >
                    🔍 1. Extract Reconciliation Template
                    <input 
                      type="file" 
                      accept=".xlsx, .xls" 
                      onChange={handleGenerateReconciliationTemplate} 
                      style={{ display: 'none' }} 
                    />
                  </label>

                  <label 
                    className="btn btn-sm btn-primary" 
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', height: '30px', margin: 0, fontSize: '12px' }}
                  >
                    📤 2. Upload Reconciled Overwrite Sheet
                    <input 
                      type="file" 
                      accept=".xlsx, .xls" 
                      onChange={handleBulkExcelImport} 
                      style={{ display: 'none' }} 
                    />
                  </label>

                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setShowSheetComparisonModal(true)}
                    style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      height: '30px', 
                      margin: 0, 
                      fontSize: '12px', 
                      background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', 
                      color: '#ffffff', 
                      border: 'none', 
                      borderRadius: '4px', 
                      fontWeight: 700,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                    }}
                    title="Paste or upload tracking sheet to compare against live Portal order actuals"
                  >
                    📊 4. Compare External Sheet Actuals
                    {sheetComparisonRows.length > 0 && (
                      <span style={{ background: 'rgba(255,255,255,0.25)', padding: '1px 6px', borderRadius: '10px', fontSize: '11px' }}>
                        {sheetComparisonRows.length}
                      </span>
                    )}
                  </button>
                </div>

              </div>

              {/* TIER 2: ORDERS LEDGER FULL-BLEED TABLE */}
              <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: '68vh', position: 'relative' }}>
                <table className={`table ${tableDensity === 'compact' ? 'density-compact' : ''}`} style={{ margin: 0, width: '100%', fontSize: tableDensity === 'compact' ? '11.5px' : '12.5px', borderCollapse: 'collapse' }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: '#f8fafc' }}>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ width: '40px', textAlign: 'center', padding: '10px 8px', fontSize: '11px', fontWeight: 600, color: '#64748b' }}>
                        <input 
                          type="checkbox" 
                          checked={sortedOrders.length > 0 && selectedOrders.length === sortedOrders.length}
                          onChange={e => {
                            if (e.target.checked) {
                              setSelectedOrders(sortedOrders.map(o => `${o.projectKey}_${o.id}`));
                            } else {
                              setSelectedOrders([]);
                            }
                          }}
                        />
                      </th>
                      <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order ID {renderSortIcon('id')}</div>
                      </th>
                      <th onClick={() => handleSort('quote_name')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Name {renderSortIcon('quote_name')}</div>
                      </th>
                      {visibleColumns.project !== false && (
                        <th onClick={() => handleSort('project')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Linked Project {renderSortIcon('project')}</div>
                        </th>
                      )}
                      {visibleColumns.client !== false && (
                        <th onClick={() => handleSort('client')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Client {renderSortIcon('client')}</div>
                        </th>
                      )}
                      {visibleColumns.pm !== false && (
                        <th onClick={() => handleSort('pm')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Project Manager {renderSortIcon('pm')}</div>
                        </th>
                      )}
                      {visibleColumns.margin !== false && (
                        <th onClick={() => handleSort('margin')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', background: isSupplierMarginMode ? '#fee2e2' : undefined }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: isSupplierMarginMode ? '#b91c1c' : undefined }}>
                            {isSupplierMarginMode ? '🔒 Factory Margin' : 'Margin'} {renderSortIcon('margin')}
                          </div>
                        </th>
                      )}
                      {visibleColumns.value !== false && (
                        <th onClick={() => handleSort('value')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Value {renderSortIcon('value')}</div>
                        </th>
                      )}
                      {visibleColumns.paid !== false && (
                        <th onClick={() => handleSort('paid')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Paid {renderSortIcon('paid')}</div>
                        </th>
                      )}
                      {visibleColumns.outstanding !== false && (
                        <th onClick={() => handleSort('outstanding')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Balance {renderSortIcon('outstanding')}</div>
                        </th>
                      )}
                      {visibleColumns.status !== false && (
                        <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Status {renderSortIcon('status')}</div>
                        </th>
                      )}
                      {visibleColumns.paymentStatus !== false && (
                        <th onClick={() => handleSort('paymentStatus')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Payment {renderSortIcon('paymentStatus')}</div>
                        </th>
                      )}
                      <th style={{ padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                        Process Stage
                      </th>
                      {visibleColumns.procPct !== false && (
                        <th onClick={() => handleSort('procPct')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Proc % {renderSortIcon('procPct')}</div>
                        </th>
                      )}
                      {visibleColumns.invPct !== false && (
                        <th onClick={() => handleSort('invPct')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Inv % {renderSortIcon('invPct')}</div>
                        </th>
                      )}
                      {visibleColumns.delPct !== false && (
                        <th onClick={() => handleSort('delPct')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Del % {renderSortIcon('delPct')}</div>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedOrders.map(o => {
                      const cost = isSupplierMarginMode ? (o.supplierCostValue || o.costValue || 0) : (o.costValue || 0);
                      const retail = o.value || 0;
                      const margin = retail > 0 ? Math.round(((retail - cost) / retail) * 100) : 0;
                      const isLowMargin = margin < 39;
                      const isSelected = selectedOrders.includes(`${o.projectKey}_${o.id}`);
                      const isSub = checkIsSubOrder(o);
                      const childSubs = (!isSub && subOrdersByParent[o.id]) || [];
                      const hasChildSubs = childSubs.length > 0;
                      const isExpanded = expandedMasterOrders.has(o.id);

                      return (
                        <React.Fragment key={o.id}>
                        <tr 
                          className="clickable" 
                          onClick={() => handleOpenWorkspace(o)}
                          style={{ 
                            background: isSelected ? 'rgba(59, 130, 246, 0.08)' : (hasChildSubs ? 'rgba(59, 130, 246, 0.02)' : 'transparent'),
                            borderLeft: hasChildSubs ? '3px solid #3b82f6' : (isSub ? '3px solid #8b5cf6' : '3px solid transparent')
                          }}
                        >
                          <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                            <input 
                              type="checkbox" 
                              checked={isSelected}
                              onChange={e => {
                                const key = `${o.projectKey}_${o.id}`;
                                if (e.target.checked) {
                                  setSelectedOrders(prev => [...prev, key]);
                                } else {
                                  setSelectedOrders(prev => prev.filter(k => k !== key));
                                }
                              }}
                            />
                          </td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-info)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              {hasChildSubs && (
                                <button
                                  type="button"
                                  className="btn-ghost"
                                  style={{
                                    padding: 0,
                                    height: '18px',
                                    width: '18px',
                                    borderRadius: '4px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: isExpanded ? 'var(--text-primary)' : 'var(--text-tertiary)',
                                    background: isExpanded ? 'rgba(255, 255, 255, 0.06)' : 'transparent',
                                    border: 'none',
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
                              <span title={o.id} style={{ display: 'inline-block', maxWidth: '125px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{formatCompactOrderId(o.id, o.po_number || o.poNumber)}</span>
                              {hasChildSubs && (
                                <span 
                                  style={{ 
                                    fontSize: '9.5px', 
                                    padding: '1px 6px', 
                                    borderRadius: '3px', 
                                    border: '1px solid var(--border)', 
                                    background: 'var(--bg-secondary)', 
                                    color: 'var(--text-secondary)', 
                                    fontWeight: 600,
                                    letterSpacing: '0.02em'
                                  }}
                                >
                                  Master · {childSubs.length} {childSubs.length === 1 ? 'Phase' : 'Phases'}
                                </span>
                              )}
                              {isSub && (
                                <span 
                                  style={{ 
                                    fontSize: '9.5px', 
                                    padding: '1px 6px', 
                                    borderRadius: '3px', 
                                    border: '1px solid var(--border)', 
                                    background: 'var(--bg-secondary)', 
                                    color: 'var(--text-secondary)', 
                                    fontWeight: 600 
                                  }}
                                >
                                  Phase
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {o.quote_name || 'General Spec'}
                            {(o.phase_name || o.phaseName) && (
                              <span style={{ display: 'block', fontSize: '10.5px', color: '#8b5cf6', fontWeight: 500 }}>
                                {o.phase_name || o.phaseName}
                              </span>
                            )}
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--text-info)', cursor: 'pointer', textDecoration: 'underline' }} onClick={(e) => { e.stopPropagation(); navigate(`/projects/${o.projectKey}`); }}>{o.projectFullName || o.projectName}</td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <ClientPeekCard clientName={(o.clientCompany || o.projectClient)} style={{ fontSize: '12px' }} />
                          </td>
                          <td style={{ fontWeight: 600 }}>{o.projectPm || '—'}</td>
                          <td style={{ 
                            fontWeight: 700, 
                            color: isSupplierMarginMode ? '#ef4444' : (isLowMargin ? 'var(--text-danger)' : 'var(--text-success)'),
                            background: isSupplierMarginMode ? 'rgba(239, 68, 68, 0.05)' : undefined
                          }}>
                            {margin}% {isLowMargin && !isSupplierMarginMode && <AlertTriangle size={12} style={{ display: 'inline', marginLeft: '3px' }} />}
                            {isSupplierMarginMode && <Lock size={11} style={{ display: 'inline', marginLeft: '4px' }} />}
                          </td>
                          <td style={{ fontWeight: 600 }}>R {formatNum2(retail)}</td>
                          <td style={{ color: 'var(--text-success)' }}>R {formatNum2((o.paid || 0))}</td>
                          <td style={{ fontWeight: 600, color: (o.outstanding || 0) > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)' }}>
                            R {formatNum2((o.outstanding || 0))}
                          </td>
                          <td>
                            <span className={`badge ${statusColor[o.status] || 'b-default'}`}>{o.status}</span>
                          </td>
                          <td>
                            <span className={`badge ${
                                o.paymentStatus === 'Fully Paid' ? 'b-success' : o.paymentStatus === 'Partially Paid' ? 'b-warning' : 'b-danger'
                              }`}>{o.paymentStatus}</span>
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
                          <td>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(74, 222, 128, 0.08)', color: '#4ade80' }}>
                              Proc: {o.procPct || 0}%
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(245, 158, 11, 0.08)', color: '#f59e0b' }}>
                              Inv: {o.invPct || 0}%
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(96, 165, 250, 0.08)', color: '#60a5fa' }}>
                              Del: {o.delPct || 0}%
                            </div>
                          </td>
                        </tr>

                        {/* EXPANDED SUB-ORDER CHILDREN ROWS */}
                        {hasChildSubs && isExpanded && subOrderFilter === 'All' && childSubs.map(sub => {
                          const subCost = isSupplierMarginMode ? (sub.supplierCostValue || sub.costValue || 0) : (sub.costValue || 0);
                          const subRetail = sub.value || 0;
                          const subMargin = subRetail > 0 ? Math.round(((subRetail - subCost) / subRetail) * 100) : 0;
                          const subIsLowMargin = subMargin < 39;
                          const subIsSelected = selectedOrders.includes(`${sub.projectKey}_${sub.id}`);

                          return (
                            <tr
                              key={sub.id}
                              className="clickable"
                              onClick={() => handleOpenWorkspace(sub)}
                              style={{
                                background: subIsSelected ? 'rgba(59, 130, 246, 0.08)' : 'rgba(255, 255, 255, 0.015)',
                                borderLeft: subIsSelected ? '3px solid #3b82f6' : '3px solid transparent'
                              }}
                            >
                              <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={subIsSelected}
                                  onChange={e => {
                                    const key = `${sub.projectKey}_${sub.id}`;
                                    if (e.target.checked) setSelectedOrders(prev => [...prev, key]);
                                    else setSelectedOrders(prev => prev.filter(k => k !== key));
                                  }}
                                />
                              </td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, paddingLeft: '32px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                  <span style={{ color: 'var(--text-tertiary)', fontSize: '11px', userSelect: 'none' }}>↳</span>
                                  <span style={{ color: 'var(--text-secondary)' }}>{sub.id}</span>
                                  <span 
                                    style={{ 
                                      fontSize: '9.5px', 
                                      padding: '1px 6px', 
                                      borderRadius: '3px', 
                                      border: '1px solid var(--border)', 
                                      background: 'var(--bg-secondary)', 
                                      color: 'var(--text-secondary)', 
                                      fontWeight: 600 
                                    }}
                                  >
                                    {sub.phase_name || sub.phaseName || `Phase ${sub.sub_order_index || 1}`}
                                  </span>
                                </div>
                              </td>
                              <td style={{ fontWeight: 600 }}>
                                {sub.quote_name || 'Phase Scope'}
                              </td>
                              <td style={{ color: 'var(--text-secondary)' }}>{sub.projectFullName || sub.projectName}</td>
                              <td onClick={(e) => e.stopPropagation()}>
                                <ClientPeekCard clientName={(sub.clientCompany || sub.projectClient)} style={{ fontSize: '11.5px' }} />
                              </td>
                              <td style={{ color: 'var(--text-secondary)' }}>{sub.projectPm || '—'}</td>
                              <td style={{ fontWeight: 700, color: subMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)' }}>
                                {subMargin}%
                              </td>
                              <td style={{ fontWeight: 600 }}>R {formatNum2(subRetail)}</td>
                              <td style={{ color: 'var(--text-success)' }}>R {formatNum2((sub.paid || 0))}</td>
                              <td style={{ fontWeight: 600, color: (sub.outstanding || 0) > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)' }}>
                                R {formatNum2((sub.outstanding || 0))}
                              </td>
                              <td>
                                <span className={`badge ${statusColor[sub.status] || 'b-default'}`}>{sub.status}</span>
                              </td>
                              <td>
                                <span className={`badge ${
                                  sub.paymentStatus === 'Fully Paid' ? 'b-success' : sub.paymentStatus === 'Partially Paid' ? 'b-warning' : 'b-danger'
                                }`}>{sub.paymentStatus}</span>
                              </td>
                              <td>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(74, 222, 128, 0.08)', color: '#4ade80' }}>
                                  Proc: {sub.procPct || 0}%
                                </div>
                              </td>
                              <td>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(245, 158, 11, 0.08)', color: '#f59e0b' }}>
                                  Inv: {sub.invPct || 0}%
                                </div>
                              </td>
                              <td>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(96, 165, 250, 0.08)', color: '#60a5fa' }}>
                                  Del: {sub.delPct || 0}%
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        </React.Fragment>
                      );
                    })}

                    {isStoreLoading && (
                      <tr>
                        <td colSpan={14} style={{ textAlign: 'center', padding: '48px' }}>
                          <OneToOneLoader size="lg" text="Loading live sales tracker..." />
                        </td>
                      </tr>
                    )}
                    {!isStoreLoading && filteredOrders.length === 0 && (
                      <EmptyStateBanner
                        colSpan={14}
                        title="No sales tracker records found"
                        subtitle="No active quotations or Bills of Quantity match your selected search or filters."
                        onClear={() => { setSearchQuery(''); setFilterStatus('All'); setSubOrderFilter('All'); setProjectFilterKey('All'); }}
                        clearLabel="Reset filters"
                      />
                    )}
                  </tbody>
                </table>
              </div>

              {/* TIER 3: INTEGRATED CARD FOOTER (High-Performance Paged Pagination Toolbar) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 20px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Showing <strong>{sortedOrders.length > 0 ? (activePage - 1) * (pageSize === 'All' ? sortedOrders.length : Number(pageSize)) + 1 : 0}</strong>–<strong>{Math.min(activePage * (pageSize === 'All' ? sortedOrders.length : Number(pageSize)), sortedOrders.length)}</strong> of <strong>{sortedOrders.length}</strong> orders
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <span>Rows per page:</span>
                    <select 
                      value={pageSize} 
                      onChange={e => {
                        const val = e.target.value === 'All' ? 'All' : Number(e.target.value);
                        React.startTransition(() => {
                          setPageSize(val);
                          setCurrentPage(1);
                        });
                      }}
                      style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 600 }}
                    >
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                      <option value="All">All ({sortedOrders.length})</option>
                    </select>
                  </div>
                  {pageSize !== 'All' && totalPages > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button 
                        type="button"
                        className="btn btn-ghost btn-sm" 
                        disabled={activePage <= 1} 
                        onClick={() => React.startTransition(() => setCurrentPage(1))}
                        style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="First Page"
                      >
                        <ChevronsLeft size={13} /> First
                      </button>
                      <button 
                        type="button"
                        className="btn btn-ghost btn-sm" 
                        disabled={activePage <= 1} 
                        onClick={() => React.startTransition(() => setCurrentPage(p => Math.max(1, p - 1)))}
                        style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="Previous Page"
                      >
                        <ChevronLeft size={13} /> Prev
                      </button>
                      <span style={{ fontSize: '12px', fontWeight: 600, padding: '0 8px', color: 'var(--text-primary)' }}>
                        Page {activePage} of {totalPages}
                      </span>
                      <button 
                        type="button"
                        className="btn btn-ghost btn-sm" 
                        disabled={activePage >= totalPages} 
                        onClick={() => React.startTransition(() => setCurrentPage(p => Math.min(totalPages, p + 1)))}
                        style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="Next Page"
                      >
                        Next <ChevronRight size={13} />
                      </button>
                      <button 
                        type="button"
                        className="btn btn-ghost btn-sm" 
                        disabled={activePage >= totalPages} 
                        onClick={() => React.startTransition(() => setCurrentPage(totalPages))}
                        style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="Last Page"
                      >
                        Last <ChevronsRight size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

          </div>
        </>
  );
}
