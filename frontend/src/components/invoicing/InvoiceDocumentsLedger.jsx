import React from 'react';
import { AlertTriangle, ArrowRight, Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Receipt, RefreshCw, Search, Trash2 } from 'lucide-react';
import ClientPeekCard from '../common/ClientPeekCard';
import SearchableFilterDropdown from '../common/SearchableFilterDropdown';
import TableViewOptions from '../common/TableViewOptions';
import { formatNum2 } from '../../utils/currency';

export default function InvoiceDocumentsLedger({
  INVOICES_TABLE_COLUMNS, activeFilterTab, customerFilter, fetchInvoicingDocuments, fetchSingleDocumentDetails, handleChangeDensity, handleCustomerChange, handleDeleteManualInvoice, handleDocSort, handleOpenIssueModal, handleResolveIssue, handleTabChange, handleToggleColumn, invoicingDocs, invoicingSummary, isLoadingInvoicing, jumpPageInput, limit, page, renderDocSortIcon, searchQuery, setJumpPageInput, setPage, setSearchQuery, sortedInvoicingDocs, tableDensity, totalCount, totalPages, uniqueCustomers, visibleColumns,
}) {
  return (
        /* ============================================================ */
        /* VIEW B: PRIMARY DOCUMENT LIST (One row per Invoice Document) */
        /* ============================================================ */
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          {/* TIER 1: FILTER TABS & SEARCH BAR */}
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', background: '#ffffff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              
              {/* Tab Filters */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => handleTabChange('NEEDS_ALLOCATION')}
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
                  Needs Allocation ({invoicingSummary.unallocated_count})
                </button>
                <button
                  onClick={() => handleTabChange('PARTIAL')}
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
                  Partially Allocated ({invoicingSummary.partially_allocated_count})
                </button>
                <button
                  onClick={() => handleTabChange('FULLY_ALLOCATED')}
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
                  Fully Allocated ({invoicingSummary.fully_allocated_count})
                </button>
                <button
                  onClick={() => handleTabChange('ISSUES')}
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
                  Issues / Not Found ({invoicingSummary.issues_count || 0})
                </button>
                <button
                  onClick={() => handleTabChange('IN')}
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '6px 12px',
                    borderRadius: '6px',
                    background: activeFilterTab === 'IN' ? '#0f172a' : '#ffffff',
                    color: activeFilterTab === 'IN' ? '#ffffff' : '#64748b',
                    border: activeFilterTab === 'IN' ? '1px solid #0f172a' : '1px solid #e2e8f0',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  Tax Invoices (IN)
                </button>
                <button
                  onClick={() => handleTabChange('CN')}
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '6px 12px',
                    borderRadius: '6px',
                    background: activeFilterTab === 'CN' ? '#0f172a' : '#ffffff',
                    color: activeFilterTab === 'CN' ? '#ffffff' : '#64748b',
                    border: activeFilterTab === 'CN' ? '1px solid #0f172a' : '1px solid #e2e8f0',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  Credit Notes (CN)
                </button>
                <button
                  onClick={() => handleTabChange('ALL')}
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
                  All Invoices
                </button>
              </div>

              {/* Search & Customer Filter */}
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <div style={{ position: 'relative', width: '240px' }}>
                  <Search size={13} style={{ position: 'absolute', left: '10px', top: '10px', color: '#94a3b8' }} />
                  <input
                    type="search"
                    placeholder="Search Doc #, Client, Ref, SKU..."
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
                      onClick={() => {
                        setSearchQuery('');
                        fetchInvoicingDocuments(1, activeFilterTab, customerFilter, '', limit);
                      }}
                      style={{ position: 'absolute', right: '8px', top: '8px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}
                    >
                      ✕
                    </button>
                  )}
                </div>

                <SearchableFilterDropdown
                  value={customerFilter}
                  onChange={handleCustomerChange}
                  options={uniqueCustomers.filter(c => c !== 'All Clients')}
                  allLabel="All Clients"
                  width="160px"
                />
                <TableViewOptions 
                  storageKey="invoices"
                  columns={INVOICES_TABLE_COLUMNS}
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
                    {visibleColumns.client !== false && (
                      <th style={{ padding: '11px 14px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleDocSort('client')}>
                        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                          Client Name{renderDocSortIcon('client')}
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
                          Total Value (Excl){renderDocSortIcon('total_value')}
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
                  {isLoadingInvoicing ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: '0 auto 8px auto', display: 'block', color: '#3b82f6' }} />
                        Loading live Palladium Invoices...
                      </td>
                    </tr>
                  ) : invoicingDocs.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                        <div style={{ fontSize: '24px', marginBottom: '8px' }}>✨</div>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>No invoice documents found</div>
                        <div style={{ fontSize: '11px', marginTop: '4px' }}>All documents in this view may already be fully allocated or match no search query.</div>
                      </td>
                    </tr>
                  ) : (
                    sortedInvoicingDocs.map((doc) => {
                      const isCreditNote = doc.doc_type === 'CREDIT_NOTE';
                      return (
                        <tr 
                          key={doc.document_no}
                          onClick={() => fetchSingleDocumentDetails(doc.document_no)}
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
                              <Receipt size={14} color="#3b82f6" />
                              <span style={{ fontSize: '12.5px' }}>{doc.document_no}</span>
                            </div>
                          </td>

                          {/* Type */}
                          <td style={{ padding: '10px 8px' }}>
                            <span style={{ 
                              padding: '2px 6px', 
                              borderRadius: '4px', 
                              fontSize: '10px', 
                              fontWeight: 700,
                              background: isCreditNote ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                              color: isCreditNote ? '#ef4444' : '#3b82f6',
                              border: `1px solid ${isCreditNote ? 'rgba(239, 68, 68, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`
                            }}>
                              {isCreditNote ? 'CN' : 'INV'}
                            </span>
                          </td>

                          {/* Date */}
                          <td style={{ padding: '10px 10px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                            {doc.transaction_date ? new Date(doc.transaction_date).toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                          </td>

                          {/* Client Name */}
                          <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }} onClick={e => e.stopPropagation()}>
                            <ClientPeekCard clientName={doc.customer_name} style={{ fontSize: '12px' }} />
                          </td>

                          {/* Project Reference */}
                          <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={doc.reference}>
                            {doc.reference || '—'}
                          </td>

                          {/* Items / Qty */}
                          <td style={{ padding: '10px 10px', textAlign: 'center', color: 'var(--text-primary)', fontWeight: 600 }}>
                            {doc.lines_count} <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>items</span> • {doc.total_qty} <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>units</span>
                          </td>

                          {/* Total Value */}
                          <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>
                            <div>R {formatNum2(Number(doc.total_value_excl || 0))}</div>
                            {doc.is_foreign_currency && (
                              <div style={{ fontSize: '10px', color: '#3b82f6', fontWeight: 600 }}>
                                {doc.currency_code} {Number(doc.foreign_document_subtotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </div>
                            )}
                          </td>

                          {/* Allocation Status */}
                          <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                            {doc.is_flagged_issue ? (
                              <span style={{ 
                                background: 'rgba(239, 68, 68, 0.12)', 
                                color: '#ef4444', 
                                border: '1px solid rgba(239, 68, 68, 0.3)',
                                padding: '3px 8px', 
                                borderRadius: '12px', 
                                fontSize: '10.5px', 
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }} title={doc.issue_notes ? `${doc.issue_reason}: ${doc.issue_notes}` : doc.issue_reason}>
                                ⚠️ {doc.issue_reason || 'Issue / Not Found'}
                              </span>
                            ) : doc.allocation_status === 'Fully Allocated' || (Number(doc.allocated_qty) > 0 && Number(doc.allocated_qty) >= Number(doc.total_qty)) ? (
                              <span style={{ 
                                background: 'rgba(16, 185, 129, 0.12)', 
                                color: '#10b981', 
                                border: '1px solid rgba(16, 185, 129, 0.3)',
                                padding: '3px 8px', 
                                borderRadius: '12px', 
                                fontSize: '10.5px', 
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                <Check size={11} /> Fully Allocated
                              </span>
                            ) : doc.allocation_status === 'Partially Allocated' || (Number(doc.allocated_qty) > 0 && Number(doc.allocated_qty) < Number(doc.total_qty)) ? (
                              <span style={{ 
                                background: 'rgba(59, 130, 246, 0.12)', 
                                color: '#3b82f6', 
                                border: '1px solid rgba(59, 130, 246, 0.3)',
                                padding: '3px 8px', 
                                borderRadius: '12px', 
                                fontSize: '10.5px', 
                                fontWeight: 700 
                              }}>
                                ⏳ Partial ({doc.allocated_qty}/{doc.total_qty})
                              </span>
                            ) : (
                              <span style={{ 
                                background: 'rgba(245, 158, 11, 0.12)', 
                                color: '#f59e0b', 
                                border: '1px solid rgba(245, 158, 11, 0.3)',
                                padding: '3px 8px', 
                                borderRadius: '12px', 
                                fontSize: '10.5px', 
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                <AlertTriangle size={11} /> Needs Allocation
                              </span>
                            )}
                          </td>

                          {/* Action Button */}
                          <td style={{ padding: '10px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  fetchSingleDocumentDetails(doc.document_no);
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

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  doc.is_flagged_issue ? handleResolveIssue(doc) : handleOpenIssueModal(doc);
                                }}
                                className="btn btn-xs btn-ghost"
                                style={{
                                  color: doc.is_flagged_issue ? '#10b981' : '#f59e0b',
                                  border: '1px solid var(--border)',
                                  fontSize: '10.5px',
                                  padding: '3px 8px',
                                  borderRadius: '6px'
                                }}
                                title={doc.is_flagged_issue ? 'Click to resolve issue' : 'Flag as Issue / Not Found'}
                              >
                                {doc.is_flagged_issue ? 'Resolve' : 'Flag'}
                              </button>

                              {/* Delete button STRICTLY for manually recorded legacy invoices */}
                              {doc.reference && doc.reference.includes('[LEGACY]') && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteManualInvoice(doc);
                                  }}
                                  className="btn btn-xs btn-ghost"
                                  style={{
                                    color: '#ef4444',
                                    borderColor: 'rgba(239, 68, 68, 0.4)',
                                    fontSize: '10.5px',
                                    padding: '3px 8px',
                                    borderRadius: '6px'
                                  }}
                                  title={`Delete manual Tax Invoice '${doc.document_no}'`}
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
                {!isLoadingInvoicing && sortedInvoicingDocs.length > 0 && (() => {
                  const pageTotalLines = sortedInvoicingDocs.reduce((acc, d) => acc + Number(d.lines_count || 0), 0);
                  const pageTotalUnits = sortedInvoicingDocs.reduce((acc, d) => acc + Number(d.total_qty || 0), 0);
                  const pageTotalVal = sortedInvoicingDocs.reduce((acc, d) => acc + Number(d.total_value_excl || 0), 0);
                  return (
                    <tfoot style={{ position: 'sticky', bottom: 0, zIndex: 2, background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                      <tr>
                        <td colSpan={5} style={{ padding: '11px 16px', fontWeight: 700, fontSize: '11.5px', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Page Total ({sortedInvoicingDocs.length} documents)
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'center', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                          {pageTotalLines} <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 500, fontFamily: 'inherit' }}>items</span> • {pageTotalUnits} <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 500, fontFamily: 'inherit' }}>units</span>
                        </td>
                        <td style={{ padding: '11px 14px', textAlign: 'right', fontWeight: 700, fontSize: '12.5px', color: '#0f172a', fontFamily: 'monospace' }}>
                          R {formatNum2(pageTotalVal)}
                        </td>
                        <td colSpan={2}></td>
                      </tr>
                    </tfoot>
                  );
                })()}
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
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                Showing <strong>{invoicingDocs.length}</strong> of <strong>{totalCount}</strong> documents
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button
                  onClick={() => {
                    setPage(1);
                    fetchInvoicingDocuments(1, activeFilterTab, customerFilter, searchQuery, limit);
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
                    fetchInvoicingDocuments(prev, activeFilterTab, customerFilter, searchQuery, limit);
                  }}
                  disabled={page <= 1}
                  className="btn btn-xs btn-ghost" style={{ border: '1px solid var(--border)', padding: '4px 8px', fontWeight: 600, fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <ChevronLeft size={13} /> Prev
                </button>

                <span style={{ fontSize: '11.5px', fontWeight: 700, padding: '0 8px', color: 'var(--text-primary)' }}>
                  Page {page} of {totalPages}
                </span>

                <button
                  onClick={() => {
                    const next = Math.min(totalPages, page + 1);
                    setPage(next);
                    fetchInvoicingDocuments(next, activeFilterTab, customerFilter, searchQuery, limit);
                  }}
                  disabled={page >= totalPages}
                  className="btn btn-xs btn-ghost" style={{ border: '1px solid var(--border)', padding: '4px 8px', fontWeight: 600, fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                Next <ChevronRight size={13} />
                </button>

                <button
                  onClick={() => {
                    setPage(totalPages);
                    fetchInvoicingDocuments(totalPages, activeFilterTab, customerFilter, searchQuery, limit);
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
                      fetchInvoicingDocuments(targetPage, activeFilterTab, customerFilter, searchQuery, limit);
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
