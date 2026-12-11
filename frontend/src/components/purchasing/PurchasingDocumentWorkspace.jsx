import React from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, Clock, Layers, Sparkles, Trash2 } from 'lucide-react';

export default function PurchasingDocumentWorkspace({
  DualCurrencyValue, expandedLineId, handleArchiveDocument, handleBulkUnallocateSelected, handleLineSort, handleMarkInternal, handleOpenAllocModal, handleOpenBatchModal, handleSelectAllUnallocated, handleToggleSelectAll, handleToggleSelectLine, handleUnallocate, handleUnallocateEntireDocument, handleUnallocateLine, handleUnmarkSpecial, renderLineSortIcon, selectedDocument, selectedLineIds, setExpandedLineId, setSelectedLineIds, sortedDocumentLines, tableDensity, unallocatedLinesInDoc,
}) {
  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
          
          {/* Document Header Card */}
          <div style={{ padding: '18px 22px', borderRadius: '10px', background: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <span style={{ 
                    padding: '3px 8px', 
                    borderRadius: '4px', 
                    fontSize: '10.5px', 
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    background: selectedDocument.doc_type === 'PO' ? '#f1f5f9' : '#ecfdf5',
                    color: selectedDocument.doc_type === 'PO' ? '#475569' : '#059669',
                    border: `1px solid ${selectedDocument.doc_type === 'PO' ? '#e2e8f0' : '#d1fae5'}`
                  }}>
                    {selectedDocument.doc_type === 'PO' ? 'Purchase Order' : 'Goods Received Note'}
                  </span>
                  <span style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'monospace', color: '#0f172a', letterSpacing: '-0.02em' }}>
                    {selectedDocument.document_no}
                  </span>
                </div>
                
                <div style={{ display: 'flex', gap: '20px', fontSize: '12px', color: '#64748b', flexWrap: 'wrap' }}>
                  <div>Supplier: <strong style={{ color: '#0f172a' }}>{selectedDocument.vendor_name}</strong></div>
                  <div>Date: <strong style={{ color: '#0f172a' }}>{selectedDocument.transaction_date ? new Date(selectedDocument.transaction_date).toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}</strong></div>
                  {selectedDocument.reference && (
                    <div>Project Ref: <strong style={{ color: '#0f172a', background: '#f8fafc', padding: '2px 6px', borderRadius: '4px', border: '1px solid #e2e8f0' }}>{selectedDocument.reference}</strong></div>
                  )}
                  {selectedDocument.customer_name && (
                    <div>Client: <strong style={{ color: '#0f172a' }}>{selectedDocument.customer_name}</strong></div>
                  )}
                  <div>Total Value: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}><DualCurrencyValue amount={selectedDocument.total_value} docOrLine={selectedDocument} inline showRate /></strong></div>
                </div>
              </div>

              {/* Document Allocation Progress & Batch Action */}
              <div style={{ textAlign: 'right', minWidth: '240px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '6px' }}>
                  <span style={{ color: '#64748b' }}>Allocation Progress:</span>
                  <strong style={{ color: selectedDocument.allocation_status === 'FULLY_ALLOCATED' ? '#059669' : (selectedDocument.allocation_status === 'PARTIAL' ? '#0284c7' : '#b45309'), fontFamily: 'monospace' }}>
                    {selectedDocument.allocated_lines_count} / {selectedDocument.total_lines} items allocated
                  </strong>
                </div>
                <div style={{ width: '100%', height: '6px', background: '#f1f5f9', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ 
                    height: '100%', 
                    width: `${selectedDocument.total_lines > 0 ? (selectedDocument.allocated_lines_count / selectedDocument.total_lines) * 100 : 0}%`,
                    background: selectedDocument.allocation_status === 'FULLY_ALLOCATED' ? '#059669' : '#0f172a',
                    borderRadius: '3px',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
                <div style={{ marginTop: '10px', display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  {(selectedDocument.is_internal || selectedDocument.is_archived) ? (
                    <button
                      onClick={() => handleUnmarkSpecial(selectedDocument)}
                      style={{
                        background: '#ffffff',
                        color: '#64748b',
                        border: '1px solid #e2e8f0',
                        padding: '4px 10px',
                        fontSize: '11px',
                        fontWeight: 600,
                        borderRadius: '6px',
                        cursor: 'pointer'
                      }}
                      title="Restore back to unallocated list"
                    >
                      Restore to Active Queue
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => handleMarkInternal(selectedDocument)}
                        style={{
                          background: '#ffffff',
                          color: '#7c3aed',
                          border: '1px solid #ede9fe',
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: 600,
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                        title="Mark as Internal Office / Company Purchase"
                      >
                        Mark Internal
                      </button>

                      <button
                        onClick={() => handleArchiveDocument(selectedDocument)}
                        style={{
                          background: '#ffffff',
                          color: '#64748b',
                          border: '1px solid #e2e8f0',
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: 600,
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                        title="Archive (Order no longer on portal)"
                      >
                        Archive Document
                      </button>
                    </>
                  )}

                  {selectedDocument.allocated_lines_count > 0 && (
                    <button
                      onClick={() => handleUnallocateEntireDocument(selectedDocument.document_no)}
                      style={{
                        background: '#ffffff',
                        color: '#dc2626',
                        border: '1px solid #fecaca',
                        padding: '4px 10px',
                        fontSize: '11px',
                        fontWeight: 600,
                        borderRadius: '6px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        cursor: 'pointer'
                      }}
                      title="Release all allocations in this document back to unallocated pool"
                    >
                      <Trash2 size={11} /> Unallocate Entire Document
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* BATCH ALLOCATION & UNALLOCATION ACTION BAR (When items are selected) */}
          {selectedLineIds.size > 0 && (() => {
            const selectedLines = (selectedDocument.lines || []).filter(l => selectedLineIds.has(l.id));
            const unallocCount = selectedLines.filter(l => (l.unallocated_qty || 0) > 0).length;
            const allocCount = selectedLines.filter(l => (l.allocated_qty || 0) > 0).length;

            return (
              <div style={{ 
                background: '#0f172a', 
                border: '1px solid #1e293b', 
                borderRadius: '8px', 
                padding: '12px 18px', 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.3)',
                color: '#ffffff',
                flexWrap: 'wrap',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ background: '#1e293b', color: '#f8fafc', fontWeight: 700, padding: '3px 8px', borderRadius: '4px', fontSize: '11.5px', fontFamily: 'monospace' }}>
                    {selectedLineIds.size} items selected
                  </span>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                    {unallocCount > 0 && allocCount > 0 
                      ? `${unallocCount} unallocated, ${allocCount} allocated items`
                      : (unallocCount > 0 ? `${unallocCount} unallocated item(s) ready to assign` : `${allocCount} allocated item(s) ready to release`)}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    onClick={() => setSelectedLineIds(new Set())}
                    style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '11.5px', cursor: 'pointer', padding: '4px 8px' }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = '#ffffff'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = '#94a3b8'; }}
                  >
                    Clear Selection
                  </button>

                  {allocCount > 0 && (
                    <button
                      onClick={handleBulkUnallocateSelected}
                      style={{
                        background: '#ffffff',
                        color: '#dc2626',
                        border: '1px solid #fecaca',
                        fontWeight: 600,
                        fontSize: '11.5px',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer'
                      }}
                      title="Unallocate all active allocations for the selected items"
                    >
                      <Trash2 size={12} /> Bulk Unallocate ({allocCount})
                    </button>
                  )}

                  {unallocCount > 0 && (
                    <button
                      onClick={handleOpenBatchModal}
                      style={{
                        background: '#ffffff',
                        color: '#0f172a',
                        border: '1px solid #ffffff',
                        fontWeight: 600,
                        fontSize: '11.5px',
                        padding: '6px 14px',
                        borderRadius: '6px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer'
                      }}
                    >
                      <Sparkles size={13} style={{ color: '#0f172a' }} /> Allocate Selected ({unallocCount})
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Document Line Items Table */}
          <div style={{ border: '1px solid #e2e8f0', overflow: 'hidden', borderRadius: '10px', flex: 1, display: 'flex', flexDirection: 'column', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <div style={{ padding: '12px 20px', borderBottom: '1px solid #f1f5f9', background: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 700, fontSize: '12.5px', color: '#0f172a' }}>
                  Line Items in {selectedDocument.document_no} ({selectedDocument.lines?.length || 0} items)
                </span>
                {unallocatedLinesInDoc.length > 0 && (
                  <button
                    onClick={handleSelectAllUnallocated}
                    style={{ border: '1px solid #fef3c7', background: '#ffffff', color: '#b45309', fontSize: '10.5px', fontWeight: 600, padding: '3px 8px', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    {selectedLineIds.size === unallocatedLinesInDoc.length ? 'Deselect All' : `Select All Unallocated (${unallocatedLinesInDoc.length})`}
                  </button>
                )}
              </div>

              <span style={{ fontSize: '11px', color: '#64748b' }}>
                Tip: Select multiple items to allocate them together, or allocate individually
              </span>
            </div>

            <div style={{ overflowX: 'auto', flex: 1 }}>
              <table className={`table ${tableDensity === 'compact' ? 'density-compact' : ''}`} style={{ width: '100%', margin: 0, fontSize: tableDensity === 'compact' ? '11px' : '11.5px', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 5 }}>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ width: '40px', textAlign: 'center', padding: '11px 4px' }}>
                      <input 
                        type="checkbox" 
                        checked={(selectedDocument.lines || []).length > 0 && selectedLineIds.size === (selectedDocument.lines || []).length}
                        onChange={handleToggleSelectAll}
                        title="Select/Deselect All Items"
                      />
                    </th>
                    <th style={{ width: '30px', padding: '11px 4px' }}></th>
                    <th style={{ padding: '11px 14px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('item_code')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                        Item Code / Description{renderLineSortIcon('item_code')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 12px', textAlign: 'right', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('unit_cost')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                        Unit Cost{renderLineSortIcon('unit_cost')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 12px', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('ordered_qty')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        Ordered Qty{renderLineSortIcon('ordered_qty')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 12px', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('eta')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        ETA{renderLineSortIcon('eta')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 12px', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('allocated_qty')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        Allocated{renderLineSortIcon('allocated_qty')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 12px', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('unallocated_qty')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        Unallocated{renderLineSortIcon('unallocated_qty')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 14px', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('status')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        Status{renderLineSortIcon('status')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 16px', textAlign: 'right', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedDocumentLines.map((line) => {
                    const isExpanded = expandedLineId === line.id;
                    const hasAllocations = line.allocations && line.allocations.length > 0;
                    const isSelected = selectedLineIds.has(line.id);
                    const isUnallocated = (line.unallocated_qty || 0) > 0;

                    return (
                      <React.Fragment key={line.id}>
                        <tr style={{ 
                          borderBottom: isExpanded ? 'none' : '1px solid var(--border)',
                          background: isSelected ? 'rgba(59, 130, 246, 0.08)' : (isExpanded ? 'rgba(59, 130, 246, 0.03)' : 'transparent'),
                          transition: 'background 0.15s ease'
                        }}>
                          {/* Multi-select Checkbox */}
                          <td style={{ textAlign: 'center', padding: '8px 4px' }}>
                            <input 
                              type="checkbox" 
                              checked={isSelected}
                              onChange={() => handleToggleSelectLine(line.id)}
                            />
                          </td>

                          {/* Expand/Collapse Chevron */}
                          <td style={{ textAlign: 'center', padding: '8px 4px' }}>
                            {hasAllocations && (
                              <button
                                onClick={() => setExpandedLineId(isExpanded ? null : line.id)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '2px' }}
                                title="View allocated projects & orders"
                              >
                                <ChevronRight size={12} style={{ transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s ease', color: isExpanded ? 'var(--text-primary)' : 'var(--text-tertiary)' }} />
                              </button>
                            )}
                          </td>

                          {/* Item Code & Description */}
                          <td style={{ padding: '10px 12px' }}>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '12px' }}>
                              {line.item_code}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                              {line.item_description || 'No description'}
                            </div>
                          </td>

                          {/* Unit Cost */}
                          <td style={{ padding: '10px 10px', textAlign: 'right', fontWeight: 600 }}>
                            <DualCurrencyValue amount={line.unit_cost} docOrLine={line.currency_code ? line : selectedDocument} showBadge={false} />
                          </td>

                          {/* Ordered Qty */}
                          <td style={{ padding: '10px 10px', textAlign: 'center', fontWeight: 600 }}>
                            {line.total_qty} <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{line.item_unit}</span>
                          </td>

                          {/* Supplier ETA */}
                          <td style={{ padding: '10px 10px', textAlign: 'center', fontSize: '11px', fontWeight: 600 }}>
                            {line.eta || line.order_required_date ? (
                              <span style={{ 
                                background: 'rgba(59, 130, 246, 0.08)', 
                                color: 'var(--text-info)', 
                                padding: '2px 6px', 
                                borderRadius: '4px',
                                fontFamily: 'monospace',
                                border: '1px solid rgba(59, 130, 246, 0.2)'
                              }}>
                                {line.eta || line.order_required_date}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-tertiary)' }}>-</span>
                            )}
                          </td>

                          {/* Allocated Qty */}
                          <td style={{ padding: '10px 10px', textAlign: 'center', fontWeight: 700, color: line.allocated_qty > 0 ? '#10b981' : 'var(--text-secondary)' }}>
                            {line.allocated_qty}
                          </td>

                          {/* Unallocated Qty */}
                          <td style={{ padding: '10px 10px', textAlign: 'center', fontWeight: 700, color: line.unallocated_qty > 0 ? '#f59e0b' : '#10b981' }}>
                            {line.unallocated_qty}
                          </td>

                          {/* Allocation Status Badge */}
                          <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                            {line.allocation_status === 'NEEDS_ALLOCATION' && (
                              <span style={{ 
                                background: 'rgba(245, 158, 11, 0.12)', 
                                color: '#f59e0b', 
                                border: '1px solid rgba(245, 158, 11, 0.3)',
                                padding: '2px 8px', 
                                borderRadius: '12px', 
                                fontSize: '10px', 
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                <AlertTriangle size={10} /> Needs Allocation
                              </span>
                            )}
                            {line.allocation_status === 'PARTIAL' && (
                              <span style={{ 
                                background: 'rgba(59, 130, 246, 0.12)', 
                                color: '#3b82f6', 
                                border: '1px solid rgba(59, 130, 246, 0.3)',
                                padding: '2px 8px', 
                                borderRadius: '12px', 
                                fontSize: '10px', 
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                <Clock size={10} /> Partial ({line.allocated_qty}/{line.total_qty})
                              </span>
                            )}
                            {line.allocation_status === 'FULLY_ALLOCATED' && (
                              <span style={{ 
                                background: 'rgba(16, 185, 129, 0.12)', 
                                color: '#10b981', 
                                border: '1px solid rgba(16, 185, 129, 0.3)',
                                padding: '2px 8px', 
                                borderRadius: '12px', 
                                fontSize: '10px', 
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                <Check size={10} /> Fully Allocated
                              </span>
                            )}
                          </td>

                          {/* Action Button */}
                          <td style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
                              {line.unallocated_qty > 0 && (
                                <button
                                  onClick={() => handleOpenAllocModal(line)}
                                  className="btn btn-xs"
                                  style={{
                                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                                    color: '#fff',
                                    border: 'none',
                                    fontWeight: 700,
                                    fontSize: '11px',
                                    padding: '5px 12px',
                                    borderRadius: '6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    boxShadow: '0 2px 4px rgba(37, 99, 235, 0.2)'
                                  }}
                                >
                                  <Sparkles size={11} /> Allocate
                                </button>
                              )}

                              {line.allocated_qty > 0 && (
                                <button
                                  onClick={() => handleUnallocateLine(line, selectedDocument.document_no)}
                                  className="btn btn-xs"
                                  style={{
                                    background: 'rgba(239, 68, 68, 0.1)',
                                    color: '#ef4444',
                                    border: '1px solid rgba(239, 68, 68, 0.3)',
                                    padding: '4px 8px',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    borderRadius: '6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px'
                                  }}
                                  title="Unallocate this line item"
                                >
                                  <Trash2 size={11} /> Unallocate
                                </button>
                              )}

                              {hasAllocations && (
                                <button
                                  onClick={() => setExpandedLineId(isExpanded ? null : line.id)}
                                  className="btn btn-xs btn-ghost"
                                  style={{ fontSize: '11px', color: 'var(--text-secondary)', padding: '4px 6px' }}
                                  title="Toggle allocation details"
                                >
                                  {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* EXPANDED ALLOCATION BREAKDOWN */}
                        {isExpanded && hasAllocations && (
                          <tr style={{ background: 'rgba(59, 130, 246, 0.02)', borderBottom: '1px solid var(--border)' }}>
                            <td colSpan={9} style={{ padding: '10px 20px 14px 44px' }}>
                              <div style={{ 
                                background: 'var(--bg-primary)', 
                                border: '1px solid var(--border)', 
                                borderRadius: '8px', 
                                padding: '10px 14px' 
                              }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <Layers size={12} color="#3b82f6" />
                                  Active Allocations for {line.item_code}:
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  {line.allocations.map((alloc) => (
                                    <div 
                                      key={alloc.id} 
                                      style={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center', 
                                        background: 'var(--bg-secondary)', 
                                        padding: '6px 12px', 
                                        borderRadius: '6px',
                                        fontSize: '11px' 
                                      }}
                                    >
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <span style={{ fontWeight: 700, color: '#3b82f6' }}>
                                          {alloc.allocated_qty} {line.item_unit}
                                        </span>
                                        <span>→</span>
                                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                          {alloc.project_name || `Project #${alloc.project_id}`}
                                        </span>
                                        {alloc.order_id && (
                                          <span style={{ color: 'var(--text-secondary)' }}>
                                            (Order #{alloc.order_id}{alloc.fitting_code ? ` • Fitting: ${alloc.fitting_code}` : ''})
                                          </span>
                                        )}
                                        {alloc.notes && (
                                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                                            "{alloc.notes}"
                                          </span>
                                        )}
                                      </div>

                                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                                          Allocated by {alloc.allocated_by_name || 'Staff'} {alloc.allocated_at ? `on ${new Date(alloc.allocated_at).toLocaleDateString('en-ZA')}` : ''}
                                        </span>
                                        <button
                                          onClick={() => handleUnallocate(alloc.id, selectedDocument.document_no)}
                                          className="btn btn-xs"
                                          style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '2px 6px', fontSize: '10px' }}
                                          title="Release allocation back to unallocated pool"
                                        >
                                          <Trash2 size={10} style={{ marginRight: '3px' }} /> Unallocate
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                  {sortedDocumentLines.length > 0 && (
                    <tfoot>
                      <tr style={{
                        background: '#f8fafc',
                        borderTop: '1px solid #e2e8f0',
                        position: 'sticky',
                        bottom: 0,
                        zIndex: 4
                      }}>
                        <td colSpan={3} style={{ padding: '11px 16px', color: '#0f172a', fontWeight: 700, fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Document Total ({sortedDocumentLines.length} {sortedDocumentLines.length === 1 ? 'line' : 'lines'})
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'right', color: '#0f172a', fontWeight: 700, fontSize: '12.5px', fontFamily: 'monospace' }}>
                          <DualCurrencyValue
                            amount={sortedDocumentLines.reduce((s, l) => s + (Number(l.total_value) || (Number(l.unit_cost || 0) * Number(l.total_qty || 0))), 0)}
                            docOrLine={selectedDocument}
                            showRate
                          />
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'center', color: '#0f172a', fontWeight: 700, fontFamily: 'monospace' }}>
                          {sortedDocumentLines.reduce((s, l) => s + Number(l.total_qty || 0), 0)}
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'center', color: '#059669', fontWeight: 700, fontFamily: 'monospace' }}>
                          {sortedDocumentLines.reduce((s, l) => s + Number(l.allocated_qty || 0), 0)}
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'center', color: sortedDocumentLines.reduce((s, l) => s + Number(l.unallocated_qty || 0), 0) > 0 ? '#b45309' : '#059669', fontWeight: 700, fontFamily: 'monospace' }}>
                          {sortedDocumentLines.reduce((s, l) => s + Number(l.unallocated_qty || 0), 0)}
                        </td>
                        <td colSpan={2}></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>
  );
}
