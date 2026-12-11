import React from 'react';
import { AlertTriangle, ArrowRight, Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, FileText, RefreshCw, Search, Trash2 } from 'lucide-react';
import ClientPeekCard from '../common/ClientPeekCard';
import SearchableFilterDropdown from '../common/SearchableFilterDropdown';
import TableViewOptions from '../common/TableViewOptions';
import { formatNum2 } from '../../utils/currency';

export default function PurchasingDocumentsLedger({
  DualCurrencyValue, PURCHASING_TABLE_COLUMNS, activeFilterTab, fetchProcurementDocuments, getPaginationPages, getZarEquivalent, handleArchiveDocument, handleChangeDensity, handleDeleteManualDocument, handleDocSort, handleMarkInternal, handleOpenIssueModal, handleResolveIssue, handleToggleColumn, handleUnmarkSpecial, isLoadingProcurement, jumpPageInput, limit, page, procurementDocs, procurementSummary, renderDocSortIcon, searchQuery, setActiveFilterTab, setJumpPageInput, setLimit, setPage, setSearchQuery, setSelectedDocument, setSupplierFilter, sortedProcurementDocs, supplierFilter, tableDensity, totalCount, totalPages, uniqueSuppliers, visibleColumns,
}) {
  return (
          /* ============================================================ */
          /* VIEW B: PRIMARY DOCUMENT LIST (One row per PO / GRN Document)*/
          /* ============================================================ */
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            {/* TIER 1: FILTER TABS & SEARCH BAR */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', background: '#ffffff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                
                {/* Tab Filters */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => setActiveFilterTab('NEEDS_ALLOCATION')}
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: activeFilterTab === 'NEEDS_ALLOCATION' ? '#0f172a' : '#ffffff',
                      color: activeFilterTab === 'NEEDS_ALLOCATION' ? '#ffffff' : '#b45309',
                      border: activeFilterTab === 'NEEDS_ALLOCATION' ? '1px solid #0f172a' : '1px solid #fef3c7',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    Needs Allocation ({procurementSummary.unallocated_count})
                  </button>
                  <button
                    onClick={() => setActiveFilterTab('PARTIAL')}
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: activeFilterTab === 'PARTIAL' ? '#0f172a' : '#ffffff',
                      color: activeFilterTab === 'PARTIAL' ? '#ffffff' : '#0284c7',
                      border: activeFilterTab === 'PARTIAL' ? '1px solid #0f172a' : '1px solid #e0f2fe',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    Partially Allocated ({procurementSummary.partially_allocated_count})
                  </button>
                  <button
                    onClick={() => setActiveFilterTab('FULLY_ALLOCATED')}
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: activeFilterTab === 'FULLY_ALLOCATED' ? '#0f172a' : '#ffffff',
                      color: activeFilterTab === 'FULLY_ALLOCATED' ? '#ffffff' : '#059669',
                      border: activeFilterTab === 'FULLY_ALLOCATED' ? '1px solid #0f172a' : '1px solid #d1fae5',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    Fully Allocated ({procurementSummary.fully_allocated_count})
                  </button>
                  <button
                    onClick={() => setActiveFilterTab('ISSUES')}
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: activeFilterTab === 'ISSUES' ? '#0f172a' : '#ffffff',
                      color: activeFilterTab === 'ISSUES' ? '#ffffff' : '#dc2626',
                      border: activeFilterTab === 'ISSUES' ? '1px solid #0f172a' : '1px solid #fee2e2',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    Issues / Not Found ({procurementSummary.issues_count || 0})
                  </button>
                  <button
                    onClick={() => setActiveFilterTab('INTERNAL')}
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: activeFilterTab === 'INTERNAL' ? '#0f172a' : '#ffffff',
                      color: activeFilterTab === 'INTERNAL' ? '#ffffff' : '#7c3aed',
                      border: activeFilterTab === 'INTERNAL' ? '1px solid #0f172a' : '1px solid #ede9fe',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    Internal / Office ({procurementSummary.internal_count || 0})
                  </button>
                  <button
                    onClick={() => setActiveFilterTab('ARCHIVED')}
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: activeFilterTab === 'ARCHIVED' ? '#0f172a' : '#ffffff',
                      color: activeFilterTab === 'ARCHIVED' ? '#ffffff' : '#64748b',
                      border: activeFilterTab === 'ARCHIVED' ? '1px solid #0f172a' : '1px solid #e2e8f0',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    Archived ({procurementSummary.archived_count || 0})
                  </button>
                  <button
                    onClick={() => setActiveFilterTab('PO')}
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: activeFilterTab === 'PO' ? '#0f172a' : '#ffffff',
                      color: activeFilterTab === 'PO' ? '#ffffff' : '#64748b',
                      border: activeFilterTab === 'PO' ? '1px solid #0f172a' : '1px solid #e2e8f0',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    Purchase Orders (POs)
                  </button>
                  <button
                    onClick={() => setActiveFilterTab('GRN')}
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: activeFilterTab === 'GRN' ? '#0f172a' : '#ffffff',
                      color: activeFilterTab === 'GRN' ? '#ffffff' : '#64748b',
                      border: activeFilterTab === 'GRN' ? '1px solid #0f172a' : '1px solid #e2e8f0',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    Goods Received (GRNs)
                  </button>
                  <button
                    onClick={() => setActiveFilterTab('ALL')}
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: activeFilterTab === 'ALL' ? '#0f172a' : '#ffffff',
                      color: activeFilterTab === 'ALL' ? '#ffffff' : '#64748b',
                      border: activeFilterTab === 'ALL' ? '1px solid #0f172a' : '1px solid #e2e8f0',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    All Documents
                  </button>
                </div>

                {/* Search & Supplier Filter */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{ position: 'relative', width: '240px' }}>
                    <Search size={13} style={{ position: 'absolute', left: '10px', top: '10px', color: '#94a3b8' }} />
                    <input
                      type="search"
                      placeholder="Search Doc #, Supplier, Ref, SKU..."
                      style={{ 
                        paddingLeft: '30px', 
                        height: '34px', 
                        fontSize: '12px',
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        color: '#0f172a',
                        width: '100%',
                        boxSizing: 'border-box'
                      }}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        style={{ position: 'absolute', right: '8px', top: '8px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <SearchableFilterDropdown
                    value={supplierFilter}
                    onChange={setSupplierFilter}
                    options={uniqueSuppliers.filter(s => s !== 'All Suppliers')}
                    allLabel="All Suppliers"
                    width="160px"
                  />
                  <TableViewOptions 
                    storageKey="purchasing"
                    columns={PURCHASING_TABLE_COLUMNS}
                    visibleColumns={visibleColumns}
                    onToggleColumn={handleToggleColumn}
                    density={tableDensity}
                    onChangeDensity={handleChangeDensity}
                  />
                </div>

              </div>
            </div>

            {/* TIER 2: DOCUMENTS LIST FULL-BLEED TABLE */}
            <div style={{ overflowX: 'auto', maxHeight: '68vh', position: 'relative' }}>
              <table className="table" style={{ width: '100%', margin: 0, fontSize: '11.5px', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '11px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleDocSort('document_no')}>
                        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                          Document #{renderDocSortIcon('document_no')}
                        </div>
                      </th>
                      {visibleColumns.doc_type !== false && (
                        <th style={{ padding: '11px 8px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleDocSort('doc_type')}>
                          <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                            Type{renderDocSortIcon('doc_type')}
                          </div>
                        </th>
                      )}
                      {visibleColumns.date !== false && (
                        <th style={{ padding: '11px 12px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleDocSort('date')}>
                          <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                            Date{renderDocSortIcon('date')}
                          </div>
                        </th>
                      )}
                      {visibleColumns.supplier !== false && (
                        <th style={{ padding: '11px 14px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleDocSort('supplier')}>
                          <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                            Supplier{renderDocSortIcon('supplier')}
                          </div>
                        </th>
                      )}
                      {visibleColumns.reference !== false && (
                        <th style={{ padding: '11px 14px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleDocSort('reference')}>
                          <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                            Project Reference{renderDocSortIcon('reference')}
                          </div>
                        </th>
                      )}
                      {visibleColumns.items_qty !== false && (
                        <th style={{ padding: '11px 12px', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleDocSort('items_qty')}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                            Items / Qty{renderDocSortIcon('items_qty')}
                          </div>
                        </th>
                      )}
                      {visibleColumns.total_value !== false && (
                        <th style={{ padding: '11px 14px', textAlign: 'right', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleDocSort('total_value')}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                            Total Value{renderDocSortIcon('total_value')}
                          </div>
                        </th>
                      )}
                      {visibleColumns.status !== false && (
                        <th style={{ padding: '11px 14px', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleDocSort('status')}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                            Allocation Status{renderDocSortIcon('status')}
                          </div>
                        </th>
                      )}
                      <th style={{ padding: '11px 16px', textAlign: 'right', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingProcurement ? (
                      <tr>
                        <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                          <RefreshCw size={20} className="animate-spin" style={{ margin: '0 auto 8px auto', display: 'block', color: '#3b82f6' }} />
                          Loading live ERP documents...
                        </td>
                      </tr>
                    ) : procurementDocs.length === 0 ? (
                      <tr>
                        <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                          <div style={{ fontSize: '24px', marginBottom: '8px' }}>✨</div>
                          <div style={{ fontWeight: 600, fontSize: '13px' }}>No documents found</div>
                          <div style={{ fontSize: '11px', marginTop: '4px' }}>All documents in this view may already be fully allocated or match no search query.</div>
                        </td>
                      </tr>
                    ) : (
                      sortedProcurementDocs.map((doc) => {
                        return (
                          <tr 
                            key={doc.id}
                            onClick={() => setSelectedDocument(doc)}
                            style={{ 
                              borderBottom: '1px solid var(--border)',
                              cursor: 'pointer',
                              transition: 'background 0.15s ease'
                            }}
                            className="hover-row"
                          >
                            {/* Document # */}
                            <td style={{ padding: '10px 14px', fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-primary)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <FileText size={14} color="#3b82f6" />
                                <span style={{ fontSize: '12.5px' }}>{doc.document_no}</span>
                              </div>
                            </td>

                            {/* Type Badge */}
                            <td style={{ padding: '10px 8px' }}>
                              <span style={{ 
                                padding: '2px 6px', 
                                borderRadius: '4px', 
                                fontSize: '10px', 
                                fontWeight: 700,
                                background: doc.doc_type === 'PO' ? 'rgba(59, 130, 246, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                                color: doc.doc_type === 'PO' ? '#3b82f6' : '#10b981',
                                border: `1px solid ${doc.doc_type === 'PO' ? 'rgba(59, 130, 246, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`
                              }}>
                                {doc.doc_type}
                              </span>
                            </td>

                            {/* Date */}
                            <td style={{ padding: '10px 10px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                              {doc.transaction_date ? new Date(doc.transaction_date).toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                            </td>

                            {/* Supplier */}
                            <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {doc.vendor_name}
                            </td>

                            {/* Project Reference */}
                            <td style={{ padding: '10px 12px', color: 'var(--text-primary)', maxWidth: '240px' }}>
                              {doc.reference ? (
                                <div>
                                  <span style={{ fontWeight: 600, fontSize: '11.5px', color: 'var(--text-primary)' }}>
                                    {doc.reference}
                                  </span>
                                  {doc.customer_name && doc.customer_name !== doc.reference && (
                                    <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                      <span>Client:</span> <ClientPeekCard clientName={doc.customer_name} style={{ fontSize: '10.5px' }} />
                                    </div>
                                  )}
                                </div>
                              ) : doc.customer_name ? (
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                  <span>Client:</span> <ClientPeekCard clientName={doc.customer_name} style={{ fontSize: '11px' }} />
                                </div>
                              ) : (
                                <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                              )}
                            </td>

                            {/* Total Lines & Qty */}
                            <td style={{ padding: '10px 10px', textAlign: 'center' }}>
                              <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                {doc.total_lines} {doc.total_lines === 1 ? 'item' : 'items'}
                              </div>
                              <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                                {doc.total_qty} total units
                              </div>
                            </td>

                            {/* Total Value */}
                            <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)' }}>
                              <DualCurrencyValue amount={doc.total_value} docOrLine={doc} showRate />
                            </td>

                            {/* Allocation Status Badge */}
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                              {doc.is_internal ? (
                                <span style={{ 
                                  background: 'rgba(139, 92, 246, 0.12)', 
                                  color: '#8b5cf6', 
                                  border: '1px solid rgba(139, 92, 246, 0.3)',
                                  padding: '3px 8px', 
                                  borderRadius: '12px', 
                                  fontSize: '10px', 
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  🏢 Internal / Office
                                </span>
                              ) : doc.is_archived ? (
                                <span style={{ 
                                  background: 'rgba(107, 114, 128, 0.15)', 
                                  color: 'var(--text-secondary)', 
                                  border: '1px solid rgba(107, 114, 128, 0.3)',
                                  padding: '3px 8px', 
                                  borderRadius: '12px', 
                                  fontSize: '10px', 
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  📦 Archived (Old Order)
                                </span>
                              ) : doc.is_open_issue || (doc.is_flagged_issue && !doc.is_internal && !doc.is_archived) ? (
                                <span style={{ 
                                  background: 'rgba(239, 68, 68, 0.12)', 
                                  color: '#ef4444', 
                                  border: '1px solid rgba(239, 68, 68, 0.3)',
                                  padding: '3px 8px', 
                                  borderRadius: '12px', 
                                  fontSize: '10px', 
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }} title={doc.issue_notes ? `${doc.issue_reason}: ${doc.issue_notes}` : doc.issue_reason}>
                                  ⚠️ {doc.issue_reason || 'Issue / Not Found'}
                                </span>
                              ) : doc.allocation_status === 'NEEDS_ALLOCATION' ? (
                                <span style={{ 
                                  background: 'rgba(245, 158, 11, 0.12)', 
                                  color: '#f59e0b', 
                                  border: '1px solid rgba(245, 158, 11, 0.3)',
                                  padding: '3px 8px', 
                                  borderRadius: '12px', 
                                  fontSize: '10px', 
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  <AlertTriangle size={10} /> Needs Allocation ({doc.unallocated_lines_count} items)
                                </span>
                              ) : doc.allocation_status === 'PARTIAL' ? (
                                <span style={{ 
                                  background: 'rgba(59, 130, 246, 0.12)', 
                                  color: '#3b82f6', 
                                  border: '1px solid rgba(59, 130, 246, 0.3)',
                                  padding: '3px 8px', 
                                  borderRadius: '12px', 
                                  fontSize: '10px', 
                                  fontWeight: 700 
                                }}>
                                  ⏳ Partial ({doc.allocated_lines_count}/{doc.total_lines} allocated)
                                </span>
                              ) : (
                                <span style={{ 
                                  background: 'rgba(16, 185, 129, 0.12)', 
                                  color: '#10b981', 
                                  border: '1px solid rgba(16, 185, 129, 0.3)',
                                  padding: '3px 8px', 
                                  borderRadius: '12px', 
                                  fontSize: '10px', 
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  <Check size={10} /> 100% Allocated
                                </span>
                              )}
                            </td>

                            {/* Action Button */}
                            <td style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedDocument(doc);
                                  }}
                                  style={{
                                    background: '#0f172a',
                                    border: '1px solid #0f172a',
                                    color: '#ffffff',
                                    fontWeight: 600,
                                    fontSize: '11.5px',
                                    padding: '5px 12px',
                                    borderRadius: '6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease'
                                  }}
                                  onMouseEnter={(e) => { e.currentTarget.style.background = '#1e293b'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.background = '#0f172a'; }}
                                >
                                  Open Workspace <ArrowRight size={12} />
                                </button>

                                {/* If document is marked as Internal or Archived, allow restoring it */}
                                {(doc.is_internal || doc.is_archived) ? (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleUnmarkSpecial(doc);
                                    }}
                                    className="btn btn-xs btn-ghost"
                                    style={{
                                      color: 'var(--text-secondary)',
                                      border: '1px solid var(--border)',
                                      fontSize: '10.5px',
                                      padding: '3px 8px',
                                      borderRadius: '6px'
                                    }}
                                    title="Restore back to unallocated list"
                                  >
                                    Restore
                                  </button>
                                ) : (
                                  <>
                                    {/* Mark Internal quick button */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMarkInternal(doc);
                                      }}
                                      className="btn btn-xs btn-ghost"
                                      style={{
                                        color: '#8b5cf6',
                                        border: '1px solid rgba(139, 92, 246, 0.3)',
                                        fontSize: '10.5px',
                                        padding: '3px 8px',
                                        borderRadius: '6px'
                                      }}
                                      title="Mark as Internal Office / Company Purchase"
                                    >
                                      🏢 Internal
                                    </button>

                                    {/* Archive quick button */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleArchiveDocument(doc);
                                      }}
                                      className="btn btn-xs btn-ghost"
                                      style={{
                                        color: 'var(--text-secondary)',
                                        border: '1px solid var(--border)',
                                        fontSize: '10.5px',
                                        padding: '3px 8px',
                                        borderRadius: '6px'
                                      }}
                                      title="Archive (Order no longer on portal)"
                                    >
                                      📦 Archive
                                    </button>

                                    {doc.is_open_issue || (doc.is_flagged_issue && !doc.is_internal && !doc.is_archived) ? (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleResolveIssue(doc);
                                        }}
                                        className="btn btn-xs btn-ghost"
                                        style={{
                                          color: '#10b981',
                                          border: '1px solid rgba(16, 185, 129, 0.4)',
                                          fontSize: '10.5px',
                                          padding: '3px 8px',
                                          borderRadius: '6px',
                                          fontWeight: 600
                                        }}
                                        title="Click to resolve issue and restore to active list"
                                      >
                                        ✓ Resolve
                                      </button>
                                    ) : (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenIssueModal(doc);
                                        }}
                                        className="btn btn-xs btn-ghost"
                                        style={{
                                          color: '#f59e0b',
                                          border: '1px solid var(--border)',
                                          fontSize: '10.5px',
                                          padding: '3px 8px',
                                          borderRadius: '6px'
                                        }}
                                        title="Flag as Issue / Not Found"
                                      >
                                        Flag
                                      </button>
                                    )}
                                  </>
                                )}

                                {/* Delete button STRICTLY for manually recorded legacy documents */}
                                {doc.reference && doc.reference.includes('[LEGACY]') && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteManualDocument(doc);
                                    }}
                                    className="btn btn-xs btn-ghost"
                                    style={{
                                      color: '#ef4444',
                                      borderColor: 'rgba(239, 68, 68, 0.4)',
                                      fontSize: '10.5px',
                                      padding: '3px 8px',
                                      borderRadius: '6px'
                                    }}
                                    title={`Delete manual ${doc.doc_type} '${doc.document_no}'`}
                                  >
                                    <Trash2 size={11} /> Delete
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  {!isLoadingProcurement && sortedProcurementDocs.length > 0 && (
                    <tfoot>
                      <tr style={{
                        background: '#f8fafc',
                        borderTop: '1px solid #e2e8f0',
                        position: 'sticky',
                        bottom: 0,
                        zIndex: 4
                      }}>
                        <td colSpan={5} style={{ padding: '11px 16px', color: '#0f172a', fontWeight: 700, fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Page Total ({sortedProcurementDocs.length} {sortedProcurementDocs.length === 1 ? 'document' : 'documents'})
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'center', color: '#0f172a', fontWeight: 700, fontFamily: 'monospace' }}>
                          <div>{sortedProcurementDocs.reduce((s, d) => s + Number(d.total_lines || 0), 0)} items</div>
                          <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 500, fontFamily: 'inherit' }}>
                            {sortedProcurementDocs.reduce((s, d) => s + Number(d.total_qty || 0), 0)} units
                          </div>
                        </td>
                        <td style={{ padding: '11px 14px', textAlign: 'right', color: '#0f172a', fontWeight: 700, fontSize: '12.5px', fontFamily: 'monospace' }}>
                          R {formatNum2(sortedProcurementDocs.reduce((s, d) => s + (getZarEquivalent(d.total_value, d) ?? Number(d.total_value || 0)), 0))}
                        </td>
                        <td colSpan={2}></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>

            {/* TIER 3: PAGINATION FOOTER */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '11px 20px',
              borderTop: '1px solid var(--border)',
              background: 'var(--bg-secondary)',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              {/* Left Side: Summary & Rows Per Page Dropdown */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <div>
                  Showing <strong style={{ color: 'var(--text-primary)' }}>{totalCount === 0 ? 0 : (page - 1) * limit + 1}</strong> - <strong style={{ color: 'var(--text-primary)' }}>{Math.min(page * limit, totalCount)}</strong> of <strong style={{ color: 'var(--text-primary)' }}>{totalCount.toLocaleString()}</strong> documents
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>Rows per page:</label>
                  <select
                    className="form-control"
                    style={{ height: '28px', fontSize: '11.5px', padding: '2px 8px', width: '80px', fontWeight: 700 }}
                    value={limit}
                    onChange={(e) => {
                      const newLim = Number(e.target.value);
                      setLimit(newLim);
                      setPage(1);
                      fetchProcurementDocuments(1, activeFilterTab, supplierFilter, searchQuery, newLim);
                    }}
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={250}>250</option>
                    <option value={500}>500</option>
                  </select>
                </div>
              </div>

              {/* Right Side: Fast Page Navigation, Pills, and Jump Input */}
              <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => {
                    setPage(1);
                    fetchProcurementDocuments(1, activeFilterTab, supplierFilter, searchQuery, limit);
                  }}
                  disabled={page <= 1}
                  className="btn btn-xs btn-ghost"
                  style={{ border: '1px solid var(--border)', padding: '4px 8px', fontWeight: 600, fontSize: '11px' }}
                  title="Jump to First Page" style={{ border: '1px solid var(--border)', padding: '4px 8px', fontWeight: 600, fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <ChevronsLeft size={13} /> First
                </button>

                <button
                  onClick={() => {
                    const prev = Math.max(1, page - 1);
                    setPage(prev);
                    fetchProcurementDocuments(prev, activeFilterTab, supplierFilter, searchQuery, limit);
                  }}
                  disabled={page <= 1}
                  className="btn btn-xs btn-ghost" style={{ border: '1px solid var(--border)', padding: '4px 8px', fontWeight: 600, fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <ChevronLeft size={13} /> Prev
                </button>

                {getPaginationPages().map((p, idx) => {
                  if (p === '...') {
                    return (
                      <span key={`dots-${idx}`} style={{ padding: '0 4px', color: 'var(--text-tertiary)', fontSize: '11px' }}>
                        •••
                      </span>
                    );
                  }
                  const isCur = page === p;
                  return (
                    <button
                      key={p}
                      onClick={() => {
                        setPage(p);
                        fetchProcurementDocuments(p, activeFilterTab, supplierFilter, searchQuery, limit);
                      }}
                      className={`btn btn-xs ${isCur ? 'btn-primary' : 'btn-ghost'}`}
                      style={{
                        minWidth: '28px',
                        height: '28px',
                        padding: '0 6px',
                        fontSize: '11px',
                        fontWeight: isCur ? 700 : 500,
                        border: isCur ? 'none' : '1px solid var(--border)',
                        background: isCur ? '#3b82f6' : 'transparent',
                        color: isCur ? '#fff' : 'var(--text-primary)'
                      }}
                    >
                      {p}
                    </button>
                  );
                })}

                <button
                  onClick={() => {
                    const next = Math.min(totalPages, page + 1);
                    setPage(next);
                    fetchProcurementDocuments(next, activeFilterTab, supplierFilter, searchQuery, limit);
                  }}
                  disabled={page >= totalPages}
                  className="btn btn-xs btn-ghost" style={{ border: '1px solid var(--border)', padding: '4px 8px', fontWeight: 600, fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  Next <ChevronRight size={13} />
                </button>

                <button
                  onClick={() => {
                    setPage(totalPages);
                    fetchProcurementDocuments(totalPages, activeFilterTab, supplierFilter, searchQuery, limit);
                  }}
                  disabled={page >= totalPages}
                  className="btn btn-xs btn-ghost"
                  style={{ border: '1px solid var(--border)', padding: '4px 8px', fontWeight: 600, fontSize: '11px' }}
                  title="Jump to Last Page" style={{ border: '1px solid var(--border)', padding: '4px 8px', fontWeight: 600, fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  Last <ChevronsRight size={13} />
                </button>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const targetPage = Number(jumpPageInput);
                    if (targetPage >= 1 && targetPage <= totalPages) {
                      setPage(targetPage);
                      fetchProcurementDocuments(targetPage, activeFilterTab, supplierFilter, searchQuery, limit);
                      setJumpPageInput('');
                    }
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '6px' }}
                >
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Go to:</span>
                  <input
                    type="number"
                    min="1"
                    max={totalPages}
                    placeholder={page}
                    className="form-control"
                    style={{ width: '50px', height: '28px', fontSize: '11px', padding: '2px 4px', textAlign: 'center', fontWeight: 600 }}
                    value={jumpPageInput}
                    onChange={(e) => setJumpPageInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-xs btn-ghost"
                    style={{ border: '1px solid var(--border)', height: '28px', fontSize: '10.5px', padding: '2px 8px', fontWeight: 700 }}
                  >
                    Go
                  </button>
                </form>
              </div>
            </div>
          </div>
  );
}
