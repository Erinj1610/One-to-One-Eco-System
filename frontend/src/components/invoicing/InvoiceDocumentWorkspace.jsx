import React from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, Layers, Sparkles, Trash2 } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function InvoiceDocumentWorkspace({
  allocatedLinesInDoc, expandedLineId, handleBulkUnallocateSelected, handleLineSort, handleOpenAllocModal, handleOpenBatchModal, handleSelectAllLines, handleSelectAllUnallocated, handleToggleCreditIntent, handleToggleSelectLine, handleUnallocate, handleUnallocateEntireDocument, handleUnallocateLine, renderLineSortIcon, selectedDocument, selectedLineIds, setExpandedLineId, setSelectedLineIds, sortedDocumentLines, tableDensity, unallocatedLinesInDoc,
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
                    background: selectedDocument.doc_type === 'CREDIT_NOTE' ? '#fee2e2' : '#f1f5f9',
                    color: selectedDocument.doc_type === 'CREDIT_NOTE' ? '#dc2626' : '#475569',
                    border: `1px solid ${selectedDocument.doc_type === 'CREDIT_NOTE' ? '#fecaca' : '#e2e8f0'}`
                  }}>
                    {selectedDocument.doc_type === 'CREDIT_NOTE' ? 'Credit Note' : 'Tax Invoice'}
                  </span>
                  <span style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'monospace', color: '#0f172a', letterSpacing: '-0.02em' }}>
                    {selectedDocument.document_no}
                  </span>
                </div>
                
                <div style={{ display: 'flex', gap: '20px', fontSize: '12px', color: '#64748b', flexWrap: 'wrap' }}>
                  <div>Client: <strong style={{ color: '#0f172a' }}>{selectedDocument.customer_name}</strong></div>
                  <div>Date: <strong style={{ color: '#0f172a' }}>{selectedDocument.transaction_date ? new Date(selectedDocument.transaction_date).toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}</strong></div>
                  {selectedDocument.reference && (
                    <div>Project Ref: <strong style={{ color: '#0f172a' }}>{selectedDocument.reference}</strong></div>
                  )}
                  <div>Total (Excl): <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(Number(selectedDocument.total_value_excl || 0))}</strong>
                    {selectedDocument.is_foreign_currency && (
                      <span style={{ fontSize: '10.5px', background: '#f8fafc', color: '#0284c7', border: '1px solid #e0f2fe', padding: '2px 6px', borderRadius: '4px', marginLeft: '6px', fontWeight: 600 }}>
                        {selectedDocument.currency_code} {Number(selectedDocument.foreign_document_subtotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} (@ {selectedDocument.exchange_rate})
                      </span>
                    )}
                  </div>
                  {selectedDocument.document_discount > 0 && (
                    <div>Doc Discount: <strong style={{ color: '#059669', fontFamily: 'monospace' }}>-R {formatNum2(Number(selectedDocument.document_discount))}</strong></div>
                  )}
                </div>
              </div>

              {/* Document Allocation Progress */}
              <div style={{ textAlign: 'right', minWidth: '240px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '6px' }}>
                  <span style={{ color: '#64748b' }}>Allocation Progress:</span>
                  <strong style={{ color: selectedDocument.unallocated_qty === 0 ? '#059669' : (selectedDocument.allocated_qty > 0 ? '#0284c7' : '#b45309'), fontFamily: 'monospace' }}>
                    {selectedDocument.allocated_qty} / {selectedDocument.total_qty} units allocated
                  </strong>
                </div>
                <div style={{ width: '100%', height: '6px', background: '#f1f5f9', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ 
                    height: '100%', 
                    width: `${selectedDocument.total_qty > 0 ? (selectedDocument.allocated_qty / selectedDocument.total_qty) * 100 : 0}%`,
                    background: selectedDocument.unallocated_qty === 0 ? '#059669' : '#0f172a',
                    borderRadius: '3px',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
                {selectedDocument.allocated_qty > 0 && (
                  <div style={{ marginTop: '10px' }}>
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
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#fef2f2'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; }}
                      title="Release all allocations in this document back to unallocated pool"
                    >
                      <Trash2 size={11} /> Unallocate Entire Document
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* BATCH ALLOCATION & UNALLOCATION ACTION BAR (When items are selected) */}
          {selectedLineIds.size > 0 && (() => {
            const selectedLines = (selectedDocument.lines || []).filter(l => selectedLineIds.has(l.line_id));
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
                
                <button
                  onClick={handleSelectAllLines}
                  style={{ border: '1px solid #e2e8f0', background: '#ffffff', color: '#475569', fontSize: '10.5px', fontWeight: 600, padding: '3px 8px', borderRadius: '4px', cursor: 'pointer' }}
                >
                  {selectedLineIds.size === (selectedDocument.lines?.length || 0) ? 'Deselect All' : `Select All (${selectedDocument.lines?.length || 0})`}
                </button>

                {unallocatedLinesInDoc.length > 0 && (
                  <button
                    onClick={handleSelectAllUnallocated}
                    style={{ border: '1px solid #fef3c7', background: '#ffffff', color: '#b45309', fontSize: '10.5px', fontWeight: 600, padding: '3px 8px', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    Select Unallocated ({unallocatedLinesInDoc.length})
                  </button>
                )}

                {allocatedLinesInDoc.length > 0 && (
                  <button
                    onClick={() => setSelectedLineIds(new Set(allocatedLinesInDoc.map(l => l.line_id)))}
                    style={{ border: '1px solid #fee2e2', background: '#ffffff', color: '#dc2626', fontSize: '10.5px', fontWeight: 600, padding: '3px 8px', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    Select Allocated ({allocatedLinesInDoc.length})
                  </button>
                )}
              </div>

              <span style={{ fontSize: '11px', color: '#64748b' }}>
                Tip: Use checkboxes to bulk allocate or bulk unallocate multiple lines
              </span>
            </div>

            <div style={{ overflowX: 'auto', flex: 1 }}>
              <table className={`table ${tableDensity === 'compact' ? 'density-compact' : ''}`} style={{ width: '100%', margin: 0, fontSize: tableDensity === 'compact' ? '11px' : '11.5px', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 5 }}>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ width: '40px', textAlign: 'center', padding: '11px 4px' }}>
                      <input 
                        type="checkbox" 
                        checked={(selectedDocument.lines?.length || 0) > 0 && selectedLineIds.size === selectedDocument.lines.length}
                        onChange={handleSelectAllLines}
                        title="Select/Deselect All Items"
                      />
                    </th>
                    <th style={{ width: '30px', padding: '11px 4px' }}></th>
                    <th style={{ padding: '11px 14px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('item_code')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                        SKU / Item Code{renderLineSortIcon('item_code')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 14px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('description')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                        Description{renderLineSortIcon('description')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 12px', textAlign: 'right', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('unit_price')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                        Unit Price (Excl){renderLineSortIcon('unit_price')}
                      </div>
                    </th>
                    <th style={{ padding: '11px 12px', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleLineSort('invoiced_qty')}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        Invoiced Qty{renderLineSortIcon('invoiced_qty')}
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
                    const isExpanded = expandedLineId === line.line_id;
                    const hasAllocations = line.allocations && line.allocations.length > 0;
                    const isSelected = selectedLineIds.has(line.line_id);
                    const isCreditDoc = selectedDocument.doc_type === 'CREDIT_NOTE' || String(selectedDocument.document_no || '').startsWith('CN-') || String(selectedDocument.document_no || '').startsWith('CR-');

                    return (
                      <React.Fragment key={line.line_id}>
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
                              onChange={() => handleToggleSelectLine(line.line_id)}
                            />
                          </td>

                          {/* Expand/Collapse Chevron */}
                          <td style={{ textAlign: 'center', padding: '8px 4px' }}>
                            {hasAllocations && (
                              <button
                                onClick={() => setExpandedLineId(isExpanded ? null : line.line_id)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '2px' }}
                                title="View allocated projects & orders"
                              >
                                <ChevronRight size={12} style={{ transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s ease', color: isExpanded ? 'var(--text-primary)' : 'var(--text-tertiary)' }} />
                              </button>
                            )}
                          </td>

                          {/* Item Code */}
                          <td style={{ padding: '10px 12px' }}>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '12px' }}>
                              {line.item_code}
                            </div>
                          </td>

                          {/* Description */}
                          <td style={{ padding: '10px 12px' }}>
                            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={line.item_description}>
                              {line.item_description || 'No description'}
                            </div>
                          </td>

                          {/* Unit Price Excl */}
                          <td style={{ padding: '10px 10px', textAlign: 'right', fontWeight: 600 }}>
                            <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                              <span>R {formatNum2(Number(line.effective_unit_price_excl || line.unit_price_excl || 0))}</span>
                              {(line.line_disc_perc > 0 || (line.effective_unit_price_excl && line.effective_unit_price_excl < line.unit_price_excl)) && (
                                <span style={{ fontSize: '9.5px', color: '#059669', fontWeight: 700 }}>
                                  {line.line_disc_perc > 0 ? `-${line.line_disc_perc}% off` : 'Discounted'}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Invoiced Qty */}
                          <td style={{ padding: '10px 10px', textAlign: 'center', fontWeight: 600 }}>
                            {line.invoiced_qty} <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{line.item_unit}</span>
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
                            {line.status === 'Unallocated' && (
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
                            {line.status === 'Partially Allocated' && (
                              <span style={{ 
                                background: 'rgba(59, 130, 246, 0.12)', 
                                color: '#3b82f6', 
                                border: '1px solid rgba(59, 130, 246, 0.3)',
                                padding: '2px 8px', 
                                borderRadius: '12px', 
                                fontSize: '10px', 
                                fontWeight: 700 
                              }}>
                                ⏳ Partial ({line.allocated_qty}/{line.invoiced_qty})
                              </span>
                            )}
                            {line.status === 'Fully Allocated' && (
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
                                    padding: '5px 10px',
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
                                    background: 'rgba(239, 68, 68, 0.08)',
                                    color: '#ef4444',
                                    border: '1px solid rgba(239, 68, 68, 0.3)',
                                    padding: '5px 8px',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    borderRadius: '6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}
                                  title="Release all allocations for this item"
                                >
                                  <Trash2 size={11} /> Unallocate
                                </button>
                              )}

                              {hasAllocations && (
                                <button
                                  onClick={() => setExpandedLineId(isExpanded ? null : line.line_id)}
                                  className="btn btn-xs btn-ghost"
                                  style={{ fontSize: '11px', color: 'var(--text-secondary)', padding: '5px 6px' }}
                                  title="View allocated projects & orders"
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
                            <td colSpan={10} style={{ padding: '10px 20px 14px 44px' }}>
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
                                        fontSize: '11px',
                                        flexWrap: 'wrap',
                                        gap: '8px'
                                      }}
                                    >
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                        <span style={{ fontWeight: 700, color: '#3b82f6' }}>
                                          {alloc.allocated_qty} {line.item_unit}
                                        </span>
                                        <span>→</span>
                                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                          {alloc.project_name || `Project #${alloc.project_id}`}
                                        </span>
                                        {alloc.order_id && (
                                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-secondary)' }}>
                                            <span>(Order #{alloc.order_id}</span>
                                            {/-\d{1,2}$/.test(String(alloc.order_id)) && (
                                              <span style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6', padding: '1px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 700 }}>
                                                Phase {String(alloc.order_id).split('-').pop()}
                                              </span>
                                            )}
                                            {alloc.fitting_code ? <span>• Fitting: {alloc.fitting_code}</span> : null}
                                            <span>)</span>
                                          </span>
                                        )}
                                        {isCreditDoc && (
                                          <button
                                            type="button"
                                            onClick={() => handleToggleCreditIntent(alloc.id, alloc.re_invoice_intent)}
                                            className="btn btn-xs"
                                            style={{
                                              background: alloc.re_invoice_intent === 'WILL_REINVOICE' ? 'rgba(245, 158, 11, 0.14)' : 'rgba(16, 185, 129, 0.14)',
                                              color: alloc.re_invoice_intent === 'WILL_REINVOICE' ? '#f59e0b' : '#10b981',
                                              border: `1px solid ${alloc.re_invoice_intent === 'WILL_REINVOICE' ? 'rgba(245, 158, 11, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
                                              padding: '1px 7px',
                                              fontSize: '9.5px',
                                              fontWeight: 700,
                                              borderRadius: '10px'
                                            }}
                                            title="Click to toggle Credit Note Re-invoicing Intent"
                                          >
                                            {alloc.re_invoice_intent === 'WILL_REINVOICE' ? '🔄 Will Re-invoice' : '✓ Final Credit (No Re-bill)'}
                                          </button>
                                        )}
                                        {alloc.notes && (
                                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                                            "{alloc.notes}"
                                          </span>
                                        )}
                                      </div>

                                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                                          Allocated by {alloc.allocated_by || 'Staff'} {alloc.allocated_at ? `on ${new Date(alloc.allocated_at).toLocaleDateString('en-ZA')}` : ''}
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
                {sortedDocumentLines.length > 0 && (() => {
                  const totalDocVal = sortedDocumentLines.reduce((acc, l) => acc + (Number(l.effective_line_total_excl ?? l.line_total_excl ?? ((l.invoiced_qty || 0) * (l.effective_unit_price_excl || l.unit_price_excl || 0)))), 0);
                  const totalInvoicedQty = sortedDocumentLines.reduce((acc, l) => acc + Number(l.invoiced_qty || 0), 0);
                  const totalAllocatedQty = sortedDocumentLines.reduce((acc, l) => acc + Number(l.allocated_qty || 0), 0);
                  const totalUnallocatedQty = sortedDocumentLines.reduce((acc, l) => acc + Number(l.unallocated_qty || 0), 0);
                  return (
                    <tfoot style={{ position: 'sticky', bottom: 0, zIndex: 2, background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                      <tr>
                        <td colSpan={4} style={{ padding: '11px 16px', fontWeight: 700, fontSize: '11.5px', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Document Total ({sortedDocumentLines.length} lines)
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'right', fontWeight: 700, fontSize: '12.5px', color: '#0f172a', fontFamily: 'monospace' }}>
                          R {formatNum2(totalDocVal)}
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'center', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                          {totalInvoicedQty}
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'center', fontWeight: 700, color: '#059669', fontFamily: 'monospace' }}>
                          {totalAllocatedQty}
                        </td>
                        <td style={{ padding: '11px 12px', textAlign: 'center', fontWeight: 700, color: totalUnallocatedQty > 0 ? '#b45309' : '#059669', fontFamily: 'monospace' }}>
                          {totalUnallocatedQty}
                        </td>
                        <td colSpan={2}></td>
                      </tr>
                    </tfoot>
                  );
                })()}
              </table>
            </div>
          </div>
        </div>
  );
}
