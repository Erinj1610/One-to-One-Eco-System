import React from 'react';
import { AlertCircle, AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, CheckCircle, ClipboardList, Clock, Search, Trash2 } from 'lucide-react';

export default function SalesTrackerSheetComparisonModal({
  auditCheckDel, auditCheckInv, auditCheckProc, auditCheckStatus, comparisonStats, evaluatedComparisonRows, filteredComparisonRows, handleApplyPastedSheet, handleClearSheetComparison, handleExportComparisonExcel, handleOpenWorkspace, handleSheetComparisonFileUpload, isSavingSheetComparison, setAuditCheckDel, setAuditCheckInv, setAuditCheckProc, setAuditCheckStatus, setSheetComparisonFilterTab, setSheetComparisonRawText, setSheetComparisonSearch, setSheetSortDirection, setSheetSortField, setShowSheetComparisonModal, sheetComparisonFilterTab, sheetComparisonRawText, sheetComparisonRows, sheetComparisonSearch, sheetSortDirection, sheetSortField, statusColor,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1350, animation: 'fadeIn 0.2s ease', padding: '16px'
        }}>
          <div className="card" style={{ 
            width: '100%', 
            maxWidth: '1280px', 
            height: '92vh', 
            display: 'flex', 
            flexDirection: 'column', 
            background: 'var(--bg-primary)', 
            border: '1px solid var(--border)', 
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', 
            borderRadius: '12px', 
            overflow: 'hidden' 
          }}>
            
            {/* MODAL HEADER */}
            <div style={{ 
              padding: '16px 20px', 
              background: 'var(--bg-secondary)', 
              borderBottom: '1px solid var(--border)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '24px' }}>📊</span>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      External Sheet Actuals vs Portal Live Audit
                    </h3>
                    {isSavingSheetComparison && (
                      <span style={{ fontSize: '11px', color: 'var(--text-info)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} /> Saving to Portal DB...
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                    Paste your tracking spreadsheet (ORDERS, STATUS, PROCURED %, INVOICED %, DELIVERED %) — data persists in Portal Cloud SQL so you can inspect & fix orders.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {evaluatedComparisonRows.length > 0 && (
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline" 
                    onClick={handleExportComparisonExcel}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', height: '32px' }}
                  >
                    📥 Export Discrepancies Excel
                  </button>
                )}
                <button 
                  type="button" 
                  className="btn btn-sm btn-secondary" 
                  onClick={() => setShowSheetComparisonModal(false)}
                  style={{ height: '32px', padding: '0 14px', fontSize: '12px' }}
                >
                  Close
                </button>
              </div>
            </div>

            {/* KPI STATS CARDS */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '12px', 
              padding: '14px 20px', 
              background: 'var(--bg-primary)',
              borderBottom: '1px solid var(--border)' 
            }}>
              <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Sheet Rows</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>{comparisonStats.total}</div>
                </div>
                <ClipboardList size={22} style={{ opacity: 0.4, color: 'var(--text-primary)' }} />
              </div>

              <div 
                style={{ 
                  padding: '10px 14px', 
                  background: sheetComparisonFilterTab === 'in_sync' ? 'rgba(74, 222, 128, 0.15)' : 'var(--bg-secondary)', 
                  border: sheetComparisonFilterTab === 'in_sync' ? '1.5px solid #4ade80' : '1px solid var(--border)', 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  cursor: 'pointer' 
                }}
                onClick={() => setSheetComparisonFilterTab(sheetComparisonFilterTab === 'in_sync' ? 'all' : 'in_sync')}
                title="Click to filter In Sync orders"
              >
                <div>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#4ade80', fontWeight: 700 }}>✅ In Sync</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#4ade80' }}>{comparisonStats.inSync}</div>
                </div>
                <CheckCircle size={22} style={{ color: '#4ade80' }} />
              </div>

              <div 
                style={{ 
                  padding: '10px 14px', 
                  background: sheetComparisonFilterTab === 'discrepancies' ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-secondary)', 
                  border: sheetComparisonFilterTab === 'discrepancies' ? '1.5px solid #f59e0b' : '1px solid var(--border)', 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  cursor: 'pointer' 
                }}
                onClick={() => setSheetComparisonFilterTab(sheetComparisonFilterTab === 'discrepancies' ? 'all' : 'discrepancies')}
                title="Click to filter Discrepancies"
              >
                <div>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#f59e0b', fontWeight: 700 }}>⚠️ Discrepancies</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#f59e0b' }}>{comparisonStats.discrepancies}</div>
                </div>
                <AlertTriangle size={22} style={{ color: '#f59e0b' }} />
              </div>

              <div 
                style={{ 
                  padding: '10px 14px', 
                  background: sheetComparisonFilterTab === 'not_found' ? 'rgba(239, 68, 68, 0.15)' : 'var(--bg-secondary)', 
                  border: sheetComparisonFilterTab === 'not_found' ? '1.5px solid #ef4444' : '1px solid var(--border)', 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  cursor: 'pointer' 
                }}
                onClick={() => setSheetComparisonFilterTab(sheetComparisonFilterTab === 'not_found' ? 'all' : 'not_found')}
                title="Click to filter Not Found orders"
              >
                <div>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#ef4444', fontWeight: 700 }}>❌ Not Found in Portal</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#ef4444' }}>{comparisonStats.notFound}</div>
                </div>
                <AlertCircle size={22} style={{ color: '#ef4444' }} />
              </div>
            </div>

            {/* INPUT ACCORDION / QUICK PASTE BAR */}
            <div style={{ padding: '12px 20px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                
                {/* File Upload Button */}
                <label className="btn btn-sm btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0, height: '32px', fontSize: '12px' }}>
                  📂 Upload Sheet (.xlsx, .csv)
                  <input 
                    type="file" 
                    accept=".xlsx, .xls, .csv" 
                    onChange={handleSheetComparisonFileUpload} 
                    style={{ display: 'none' }} 
                  />
                </label>

                {/* Paste Area Quick Toggle */}
                <details style={{ flex: 1, minWidth: '280px' }}>
                  <summary style={{ cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: 'var(--text-info)', userSelect: 'none' }}>
                    📋 {sheetComparisonRows.length > 0 ? `Update / Paste New Cells (Currently ${sheetComparisonRows.length} rows saved in Portal)` : 'Click here to paste cells directly from Excel / Google Sheets'}
                  </summary>
                  <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <textarea 
                      className="form-control"
                      rows={4}
                      placeholder="Paste cells directly from Excel/Google Sheets (Columns: ORDERS, STATUS, PROCURED %, INVOICED %, DELIVERED %)..."
                      value={sheetComparisonRawText}
                      onChange={e => setSheetComparisonRawText(e.target.value)}
                      style={{ fontFamily: 'monospace', fontSize: '11.5px', resize: 'vertical' }}
                    />
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button 
                        type="button" 
                        className="btn btn-sm btn-primary"
                        onClick={() => handleApplyPastedSheet()}
                        disabled={isSavingSheetComparison || !sheetComparisonRawText.trim()}
                        style={{ fontSize: '12px', height: '28px' }}
                      >
                        💾 Save & Compare Against Live Actuals
                      </button>
                    </div>
                  </div>
                </details>

                {sheetComparisonRows.length > 0 && (
                  <button 
                    type="button" 
                    className="btn btn-sm btn-ghost" 
                    onClick={handleClearSheetComparison}
                    style={{ color: 'var(--text-danger)', fontSize: '12px', height: '32px' }}
                  >
                    <Trash2 size={13} style={{ marginRight: '4px' }} /> Clear Saved Sheet
                  </button>
                )}
              </div>
            </div>

            {/* METRIC AUDIT TOGGLES & SEARCH/FILTER BAR */}
            <div style={{ 
              padding: '10px 20px', 
              background: 'var(--bg-primary)', 
              borderBottom: '1px solid var(--border)', 
              display: 'flex', 
              flexDirection: 'column',
              gap: '10px'
            }}>
              {/* Row 1: Active Audit Metrics Selector */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', background: 'var(--bg-secondary)', padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Audit Discrepancies On:
                  </span>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', color: auditCheckProc ? '#4ade80' : 'var(--text-tertiary)' }}>
                    <input 
                      type="checkbox" 
                      checked={auditCheckProc} 
                      onChange={e => setAuditCheckProc(e.target.checked)} 
                    />
                    Procured %
                  </label>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', color: auditCheckInv ? '#f59e0b' : 'var(--text-tertiary)' }}>
                    <input 
                      type="checkbox" 
                      checked={auditCheckInv} 
                      onChange={e => setAuditCheckInv(e.target.checked)} 
                    />
                    Invoiced %
                  </label>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', color: auditCheckDel ? '#60a5fa' : 'var(--text-tertiary)' }}>
                    <input 
                      type="checkbox" 
                      checked={auditCheckDel} 
                      onChange={e => setAuditCheckDel(e.target.checked)} 
                    />
                    Delivered %
                  </label>

                  <span style={{ borderLeft: '1px solid var(--border)', height: '16px' }}></span>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', color: auditCheckStatus ? 'var(--text-info)' : 'var(--text-tertiary)' }}>
                    <input 
                      type="checkbox" 
                      checked={auditCheckStatus} 
                      onChange={e => setAuditCheckStatus(e.target.checked)} 
                    />
                    Status
                  </label>
                </div>

                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  *Unchecked metrics are ignored in sync/discrepancy calculations
                </div>
              </div>

              {/* Row 2: Filter Tabs & Search */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-xs ${sheetComparisonFilterTab === 'all' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setSheetComparisonFilterTab('all')}
                    style={{ fontSize: '11.5px', padding: '4px 10px' }}
                  >
                    All Rows ({comparisonStats.total})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${sheetComparisonFilterTab === 'discrepancies' ? 'btn-warning' : 'btn-outline'}`}
                    onClick={() => setSheetComparisonFilterTab('discrepancies')}
                    style={{ fontSize: '11.5px', padding: '4px 10px', color: sheetComparisonFilterTab === 'discrepancies' ? '#000' : '#f59e0b' }}
                  >
                    ⚠️ Discrepancies ({comparisonStats.discrepancies})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${sheetComparisonFilterTab === 'not_found' ? 'btn-danger' : 'btn-outline'}`}
                    onClick={() => setSheetComparisonFilterTab('not_found')}
                    style={{ fontSize: '11.5px', padding: '4px 10px', color: sheetComparisonFilterTab === 'not_found' ? '#fff' : '#ef4444' }}
                  >
                    ❌ Not Found ({comparisonStats.notFound})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${sheetComparisonFilterTab === 'in_sync' ? 'btn-success' : 'btn-outline'}`}
                    onClick={() => setSheetComparisonFilterTab('in_sync')}
                    style={{ fontSize: '11.5px', padding: '4px 10px', color: sheetComparisonFilterTab === 'in_sync' ? '#000' : '#4ade80' }}
                  >
                    ✅ In Sync ({comparisonStats.inSync})
                  </button>
                </div>

                {/* Search input */}
                <div style={{ position: 'relative', width: '280px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                  <input 
                    type="text"
                    className="form-control"
                    placeholder="Filter rows by order name..."
                    value={sheetComparisonSearch}
                    onChange={e => setSheetComparisonSearch(e.target.value)}
                    style={{ paddingLeft: '32px', height: '32px', fontSize: '12px' }}
                  />
                </div>
              </div>
            </div>

            {/* COMPARISON RESULTS TABLE */}
            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'auto', background: 'var(--bg-primary)' }}>
              {filteredComparisonRows.length > 0 ? (
                <table className="table" style={{ margin: 0, width: '100%', fontSize: '12px', borderCollapse: 'separate', borderSpacing: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-secondary)', borderBottom: '1.5px solid var(--border)' }}>
                    <tr>
                      {/* External Sheet Order Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '240px', cursor: 'pointer', userSelect: 'none' }}
                        onClick={() => {
                          if (sheetSortField === 'orderName') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('orderName');
                            setSheetSortDirection('asc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          External Sheet Order
                          {sheetSortField === 'orderName' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Matched Portal Order Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '240px', cursor: 'pointer', userSelect: 'none' }}
                        onClick={() => {
                          if (sheetSortField === 'portalOrder') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('portalOrder');
                            setSheetSortDirection('asc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Matched Portal Order
                          {sheetSortField === 'portalOrder' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Status Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '130px', textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}
                        onClick={() => {
                          if (sheetSortField === 'status') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('status');
                            setSheetSortDirection('asc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Status
                          {sheetSortField === 'status' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Procured % Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '120px', textAlign: 'center', cursor: 'pointer', userSelect: 'none', opacity: auditCheckProc ? 1 : 0.4 }}
                        onClick={() => {
                          if (sheetSortField === 'procPct') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('procPct');
                            setSheetSortDirection('desc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Procured %
                          {sheetSortField === 'procPct' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Invoiced % Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '120px', textAlign: 'center', cursor: 'pointer', userSelect: 'none', opacity: auditCheckInv ? 1 : 0.4 }}
                        onClick={() => {
                          if (sheetSortField === 'invPct') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('invPct');
                            setSheetSortDirection('desc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Invoiced %
                          {sheetSortField === 'invPct' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Delivered % Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '120px', textAlign: 'center', cursor: 'pointer', userSelect: 'none', opacity: auditCheckDel ? 1 : 0.4 }}
                        onClick={() => {
                          if (sheetSortField === 'delPct') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('delPct');
                            setSheetSortDirection('desc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Delivered %
                          {sheetSortField === 'delPct' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Discrepancies & Actions Header */}
                      <th 
                        style={{ padding: '10px 14px', minWidth: '180px', cursor: 'pointer', userSelect: 'none' }}
                        onClick={() => {
                          if (sheetSortField === 'matchStatus') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('matchStatus');
                            setSheetSortDirection('asc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Discrepancies & Actions
                          {sheetSortField === 'matchStatus' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredComparisonRows.map((row, idx) => {
                      const isNotFound = row.matchStatus === 'NOT_FOUND';
                      const isInSync = row.matchStatus === 'IN_SYNC';
                      const hasDiscrepancy = row.matchStatus === 'DISCREPANCY';
                      const po = row.portalOrder;

                      return (
                        <tr 
                          key={row.id || idx}
                          style={{
                            borderBottom: '1px solid var(--border)',
                            background: isNotFound 
                              ? 'rgba(239, 68, 68, 0.04)' 
                              : hasDiscrepancy 
                                ? 'rgba(245, 158, 11, 0.04)' 
                                : 'transparent'
                          }}
                        >
                          {/* Sheet Order Name */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', fontWeight: 600, color: 'var(--text-primary)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>{row.orderName}</span>
                            </div>
                          </td>

                          {/* Matched Portal Order */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle' }}>
                            {po ? (
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ fontFamily: 'monospace', fontSize: '11px' }}>{po.id}</span>
                                  <span>—</span>
                                  <span>{po.quote_name || 'General Spec'}</span>
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                  Project: <strong>{po.projectFullName || po.projectName}</strong>
                                </div>
                              </div>
                            ) : (
                              <span style={{ color: '#ef4444', fontStyle: 'italic', fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <AlertCircle size={13} /> No matching quote in portal
                              </span>
                            )}
                          </td>

                          {/* Status: Sheet vs Portal */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', textAlign: 'center', opacity: auditCheckStatus ? 1 : 0.4 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Sheet:</span>
                              <span className="badge b-default" style={{ fontSize: '10.5px' }}>{row.status || '—'}</span>
                              {po && (
                                <>
                                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px' }}>Portal:</span>
                                  <span 
                                    className={`badge ${statusColor[po.status] || 'b-default'}`} 
                                    style={{ 
                                      fontSize: '10.5px',
                                      border: (auditCheckStatus && !row.statusMatches) ? '1.5px solid #ef4444' : undefined 
                                    }}
                                  >
                                    {po.status}
                                  </span>
                                </>
                              )}
                            </div>
                          </td>

                          {/* Procured % */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', textAlign: 'center', opacity: auditCheckProc ? 1 : 0.4 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 600 }}>Sheet: {row.procPct}%</div>
                              {po && (
                                <div style={{ 
                                  fontSize: '11px', 
                                  fontWeight: 700, 
                                  color: !auditCheckProc ? 'var(--text-secondary)' : row.procDiff > 1 ? '#ef4444' : '#4ade80',
                                  background: !auditCheckProc ? 'transparent' : row.procDiff > 1 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(74, 222, 128, 0.1)',
                                  padding: '2px 6px',
                                  borderRadius: '4px'
                                }}>
                                  Portal: {po.procPct || 0}%
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Invoiced % */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', textAlign: 'center', opacity: auditCheckInv ? 1 : 0.4 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 600 }}>Sheet: {row.invPct}%</div>
                              {po && (
                                <div style={{ 
                                  fontSize: '11px', 
                                  fontWeight: 700, 
                                  color: !auditCheckInv ? 'var(--text-secondary)' : row.invDiff > 1 ? '#ef4444' : '#4ade80',
                                  background: !auditCheckInv ? 'transparent' : row.invDiff > 1 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(74, 222, 128, 0.1)',
                                  padding: '2px 6px',
                                  borderRadius: '4px'
                                }}>
                                  Portal: {po.invPct || 0}%
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Delivered % */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', textAlign: 'center', opacity: auditCheckDel ? 1 : 0.4 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 600 }}>Sheet: {row.delPct}%</div>
                              {po && (
                                <div style={{ 
                                  fontSize: '11px', 
                                  fontWeight: 700, 
                                  color: !auditCheckDel ? 'var(--text-secondary)' : row.delDiff > 1 ? '#ef4444' : '#4ade80',
                                  background: !auditCheckDel ? 'transparent' : row.delDiff > 1 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(74, 222, 128, 0.1)',
                                  padding: '2px 6px',
                                  borderRadius: '4px'
                                }}>
                                  Portal: {po.delPct || 0}%
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Discrepancies & Direct Open Action */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                              <div>
                                {isInSync && (
                                  <span className="badge b-success" style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <CheckCircle size={12} /> In Sync
                                  </span>
                                )}
                                {hasDiscrepancy && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                    {row.discrepancies.map((d, dIdx) => (
                                      <span key={dIdx} style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px' }}>
                                        ⚠️ {d}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {isNotFound && (
                                  <span className="badge b-danger" style={{ fontSize: '11px' }}>
                                    Not Found in Database
                                  </span>
                                )}
                              </div>

                              {po && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  onClick={() => {
                                    setShowSheetComparisonModal(false);
                                    handleOpenWorkspace(po);
                                  }}
                                  style={{
                                    fontSize: '11px',
                                    height: '28px',
                                    whiteSpace: 'nowrap',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '0 10px',
                                    fontWeight: 600
                                  }}
                                  title="Open this quotation workspace to adjust items or allocations"
                                >
                                  Open Workspace ↗
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-tertiary)' }}>
                  <div style={{ fontSize: '42px', marginBottom: '10px' }}>📋</div>
                  {sheetComparisonRows.length === 0 ? (
                    <>
                      <h4 style={{ color: 'var(--text-primary)', margin: '0 0 6px 0' }}>No External Sheet Data Loaded</h4>
                      <p style={{ maxWidth: '500px', margin: '0 auto 16px auto', fontSize: '13px' }}>
                        Paste rows directly from your tracking sheet above or upload an Excel/CSV file.
                        Your pasted sheet will be saved to the Portal database so you can inspect and fix orders.
                      </p>
                    </>
                  ) : (
                    <>
                      <h4 style={{ color: 'var(--text-primary)', margin: '0 0 6px 0' }}>No Matching Rows Found</h4>
                      <p style={{ margin: 0, fontSize: '13px' }}>
                        Try changing your filter tab or clearing the search query.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div style={{ 
              padding: '12px 20px', 
              background: 'var(--bg-secondary)', 
              borderTop: '1px solid var(--border)', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px'
            }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Showing <strong>{filteredComparisonRows.length}</strong> of <strong>{evaluatedComparisonRows.length}</strong> rows
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowSheetComparisonModal(false)}
                  style={{ height: '32px', fontSize: '12px' }}
                >
                  Done
                </button>
              </div>
            </div>

          </div>
        </div>
  );
}
