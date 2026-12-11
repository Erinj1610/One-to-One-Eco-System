import React from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, RefreshCw, Search, Sparkles, X } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function PurchasingSmartBulkModal({
  DualCurrencyValue, handleExecuteBulkWizard, handleToggleWizardSelect, handleWizardRowChange, handleWizardSort, isLoadingWizard, isSubmittingWizard, renderWizardSortIcon, setIsBulkWizardOpen, setWizardExpandedDocNos, setWizardFilterTab, setWizardSearchQuery, setWizardSelectedDocNos, wizardAvailableProjects, wizardData, wizardExpandedDocNos, wizardFilterTab, wizardRowOverrides, wizardSearchQuery, wizardSelectedDocNos, wizardSortDirection, wizardSortField, wizardSubmitProgress,
}) {
  return createPortal(
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '16px'
        }}>
          <div className="card" style={{
            width: '96vw',
            maxWidth: '1280px',
            height: '92vh',
            display: 'flex',
            flexDirection: 'column',
            padding: 0,
            borderRadius: '14px',
            overflow: 'hidden',
            background: 'var(--bg-primary, #ffffff)',
            border: '1px solid var(--border)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)'
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 24px',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: '#f1f5f9',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#4f46e5'
                }}>
                  <Sparkles size={16} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.01em' }}>
                    Bulk Purchase Order Auto-Allocation
                  </h3>
                  <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                    Pre-matches POs to projects using Palladium references and sets default ETAs. Review, cross-check, or edit any project assignment and delivery ETA before committing.
                  </p>
                </div>
              </div>

              <button 
                type="button"
                onClick={() => !isSubmittingWizard && setIsBulkWizardOpen(false)}
                disabled={isSubmittingWizard}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                  padding: '5px',
                  color: '#64748b',
                  cursor: isSubmittingWizard ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Filter & Toolbar */}
            <div style={{
              padding: '12px 24px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--bg-primary)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              {/* Filter Tabs */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setWizardFilterTab('ALL')}
                  className="btn btn-xs"
                  style={{
                    borderRadius: '20px',
                    padding: '5px 14px',
                    fontWeight: wizardFilterTab === 'ALL' ? 700 : 500,
                    background: wizardFilterTab === 'ALL' ? 'var(--text-primary)' : 'var(--bg-secondary)',
                    color: wizardFilterTab === 'ALL' ? 'var(--bg-primary)' : 'var(--text-secondary)',
                    border: '1px solid var(--border)'
                  }}
                >
                  All Unallocated ({wizardData.length})
                </button>

                <button
                  onClick={() => setWizardFilterTab('READY')}
                  className="btn btn-xs"
                  style={{
                    borderRadius: '20px',
                    padding: '5px 14px',
                    fontWeight: wizardFilterTab === 'READY' ? 700 : 500,
                    background: wizardFilterTab === 'READY' ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-secondary)',
                    color: wizardFilterTab === 'READY' ? '#10b981' : 'var(--text-secondary)',
                    border: wizardFilterTab === 'READY' ? '1px solid #10b981' : '1px solid var(--border)'
                  }}
                >
                  Auto-Matched Ready ({wizardData.filter(d => d.match_confidence === 'HIGH' || d.match_confidence === 'MEDIUM').length})
                </button>

                <button
                  onClick={() => setWizardFilterTab('REVIEW')}
                  className="btn btn-xs"
                  style={{
                    borderRadius: '20px',
                    padding: '5px 14px',
                    fontWeight: wizardFilterTab === 'REVIEW' ? 700 : 500,
                    background: wizardFilterTab === 'REVIEW' ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-secondary)',
                    color: wizardFilterTab === 'REVIEW' ? '#f59e0b' : 'var(--text-secondary)',
                    border: wizardFilterTab === 'REVIEW' ? '1px solid #f59e0b' : '1px solid var(--border)'
                  }}
                >
                  Needs Project Review ({wizardData.filter(d => d.match_confidence === 'UNMATCHED').length})
                </button>
              </div>

              {/* Search & Bulk Selection Controls */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <div style={{ position: 'relative', width: '260px' }}>
                  <Search size={13} style={{ position: 'absolute', left: '10px', top: '9px', color: 'var(--text-secondary)' }} />
                  <input
                    type="search"
                    value={wizardSearchQuery}
                    onChange={(e) => setWizardSearchQuery(e.target.value)}
                    placeholder="Search PO #, supplier, ref..."
                    className="input"
                    style={{ paddingLeft: '30px', height: '32px', fontSize: '12px', width: '100%', borderRadius: '8px' }}
                  />
                </div>

                <button
                  onClick={() => {
                    const filtered = wizardData.filter(d => {
                      if (wizardFilterTab === 'READY' && d.match_confidence !== 'HIGH' && d.match_confidence !== 'MEDIUM') return false;
                      if (wizardFilterTab === 'REVIEW' && d.match_confidence !== 'UNMATCHED') return false;
                      if (wizardSearchQuery.trim()) {
                        const q = wizardSearchQuery.toLowerCase();
                        const docNo = (d.document_no || '').toLowerCase();
                        const sup = (d.vendor_name || '').toLowerCase();
                        const ref = (d.po_reference || '').toLowerCase();
                        const proj = (d.detected_project_name || '').toLowerCase();
                        if (!docNo.includes(q) && !sup.includes(q) && !ref.includes(q) && !proj.includes(q)) return false;
                      }
                      return true;
                    });
                    const next = new Set(wizardSelectedDocNos);
                    filtered.forEach(d => next.add(d.document_no));
                    setWizardSelectedDocNos(next);
                  }}
                  className="btn btn-xs"
                  style={{ height: '32px', padding: '0 10px', fontSize: '11px', border: '1px solid var(--border)' }}
                >
                  Select All Filtered
                </button>

                <button
                  onClick={() => {
                    const filtered = wizardData.filter(d => {
                      if (wizardFilterTab === 'READY' && d.match_confidence !== 'HIGH' && d.match_confidence !== 'MEDIUM') return false;
                      if (wizardFilterTab === 'REVIEW' && d.match_confidence !== 'UNMATCHED') return false;
                      if (wizardSearchQuery.trim()) {
                        const q = wizardSearchQuery.toLowerCase();
                        const docNo = (d.document_no || '').toLowerCase();
                        const sup = (d.vendor_name || '').toLowerCase();
                        const ref = (d.po_reference || '').toLowerCase();
                        const proj = (d.detected_project_name || '').toLowerCase();
                        if (!docNo.includes(q) && !sup.includes(q) && !ref.includes(q) && !proj.includes(q)) return false;
                      }
                      return true;
                    });
                    const next = new Set(wizardSelectedDocNos);
                    filtered.forEach(d => next.delete(d.document_no));
                    setWizardSelectedDocNos(next);
                  }}
                  className="btn btn-xs btn-ghost"
                  style={{ height: '32px', padding: '0 8px', fontSize: '11px', color: 'var(--text-secondary)' }}
                >
                  Deselect All
                </button>
              </div>
            </div>

            {/* Main Table Area */}
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-primary)' }}>
              {isLoadingWizard ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '12px' }}>
                  <RefreshCw size={24} className="animate-spin" color="#6366f1" />
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Scanning unallocated purchase orders and matching to projects...</span>
                </div>
              ) : (() => {
                const filteredDocs = wizardData.filter(d => {
                  if (wizardFilterTab === 'READY' && d.match_confidence !== 'HIGH' && d.match_confidence !== 'MEDIUM') return false;
                  if (wizardFilterTab === 'REVIEW' && d.match_confidence !== 'UNMATCHED') return false;
                  if (wizardSearchQuery.trim()) {
                    const q = wizardSearchQuery.toLowerCase();
                    const docNo = (d.document_no || '').toLowerCase();
                    const sup = (d.vendor_name || '').toLowerCase();
                    const ref = (d.po_reference || '').toLowerCase();
                    const proj = (d.detected_project_name || '').toLowerCase();
                    if (!docNo.includes(q) && !sup.includes(q) && !ref.includes(q) && !proj.includes(q)) return false;
                  }
                  return true;
                });

                if (filteredDocs.length === 0) {
                  return (
                    <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                      <CheckCircle2 size={32} color="#10b981" style={{ marginBottom: '10px' }} />
                      <div style={{ fontSize: '14px', fontWeight: 600 }}>No purchase orders match this filter.</div>
                    </div>
                  );
                }

                // Sort filtered documents
                const sortedDocs = [...filteredDocs].sort((a, b) => {
                  if (!wizardSortField) return 0;
                  let valA = '';
                  let valB = '';

                  if (wizardSortField === 'document_no') {
                    valA = a.document_no || '';
                    valB = b.document_no || '';
                  } else if (wizardSortField === 'vendor_name') {
                    valA = (a.vendor_name || '').toLowerCase();
                    valB = (b.vendor_name || '').toLowerCase();
                  } else if (wizardSortField === 'po_reference') {
                    valA = (a.po_reference || '').toLowerCase();
                    valB = (b.po_reference || '').toLowerCase();
                  } else if (wizardSortField === 'project') {
                    const overrideA = wizardRowOverrides[a.document_no]?.project_id;
                    const projA = overrideA ? wizardAvailableProjects.find(p => String(p.id) === String(overrideA)) : null;
                    valA = (projA?.name || a.detected_project_name || '').toLowerCase();

                    const overrideB = wizardRowOverrides[b.document_no]?.project_id;
                    const projB = overrideB ? wizardAvailableProjects.find(p => String(p.id) === String(overrideB)) : null;
                    valB = (projB?.name || b.detected_project_name || '').toLowerCase();
                  } else if (wizardSortField === 'order') {
                    const overrideA = wizardRowOverrides[a.document_no]?.order_id;
                    let titleA = a.suggested_order_title || '';
                    if (overrideA) {
                      for (const p of wizardAvailableProjects) {
                        const o = p.orders?.find(ord => String(ord.id) === String(overrideA));
                        if (o) { titleA = o.title || o.po_number || `Order #${o.id}`; break; }
                      }
                    }
                    valA = titleA.toLowerCase();

                    const overrideB = wizardRowOverrides[b.document_no]?.order_id;
                    let titleB = b.suggested_order_title || '';
                    if (overrideB) {
                      for (const p of wizardAvailableProjects) {
                        const o = p.orders?.find(ord => String(ord.id) === String(overrideB));
                        if (o) { titleB = o.title || o.po_number || `Order #${o.id}`; break; }
                      }
                    }
                    valB = titleB.toLowerCase();
                  } else if (wizardSortField === 'eta') {
                    valA = wizardRowOverrides[a.document_no]?.eta || a.default_eta || '';
                    valB = wizardRowOverrides[b.document_no]?.eta || b.default_eta || '';
                  } else if (wizardSortField === 'status') {
                    const rank = { HIGH: 1, MEDIUM: 2, UNMATCHED: 3 };
                    valA = rank[a.match_confidence] || 4;
                    valB = rank[b.match_confidence] || 4;
                  }

                  if (valA < valB) return wizardSortDirection === 'asc' ? -1 : 1;
                  if (valA > valB) return wizardSortDirection === 'asc' ? 1 : -1;
                  return 0;
                });

                return (
                  <table className="table" style={{ width: '100%', margin: 0, fontSize: '12px', borderCollapse: 'collapse' }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                      <tr>
                        <th style={{ width: '40px', textAlign: 'center', padding: '10px 4px' }}>
                          <input
                            type="checkbox"
                            checked={sortedDocs.length > 0 && sortedDocs.every(d => wizardSelectedDocNos.has(d.document_no))}
                            onChange={() => {
                              const allSelected = sortedDocs.every(d => wizardSelectedDocNos.has(d.document_no));
                              const next = new Set(wizardSelectedDocNos);
                              sortedDocs.forEach(d => {
                                if (allSelected) next.delete(d.document_no);
                                else next.add(d.document_no);
                              });
                              setWizardSelectedDocNos(next);
                            }}
                            title="Select/Deselect All Filtered"
                          />
                        </th>
                        <th 
                          onClick={() => handleWizardSort('document_no')}
                          style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, width: '130px', cursor: 'pointer', userSelect: 'none' }}
                          title="Click to sort by PO Document #"
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            PO Document {renderWizardSortIcon('document_no')}
                          </div>
                        </th>
                        <th 
                          onClick={() => handleWizardSort('vendor_name')}
                          style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, width: '160px', cursor: 'pointer', userSelect: 'none' }}
                          title="Click to sort by Supplier"
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            Supplier {renderWizardSortIcon('vendor_name')}
                          </div>
                        </th>
                        <th 
                          onClick={() => handleWizardSort('po_reference')}
                          style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, width: '220px', cursor: 'pointer', userSelect: 'none' }}
                          title="Click to sort by PO Reference"
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            PO Reference (Palladium) {renderWizardSortIcon('po_reference')}
                          </div>
                        </th>
                        <th 
                          onClick={() => handleWizardSort('project')}
                          style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, minWidth: '220px', cursor: 'pointer', userSelect: 'none' }}
                          title="Click to sort by Destination Project"
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            Destination Project {renderWizardSortIcon('project')}
                          </div>
                        </th>
                        <th 
                          onClick={() => handleWizardSort('order')}
                          style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, width: '160px', cursor: 'pointer', userSelect: 'none' }}
                          title="Click to sort by Destination Order"
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            Destination Order {renderWizardSortIcon('order')}
                          </div>
                        </th>
                        <th 
                          onClick={() => handleWizardSort('eta')}
                          style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, width: '140px', cursor: 'pointer', userSelect: 'none' }}
                          title="Click to sort by Delivery ETA"
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            Delivery ETA {renderWizardSortIcon('eta')}
                          </div>
                        </th>
                        <th 
                          onClick={() => handleWizardSort('status')}
                          style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 600, width: '130px', cursor: 'pointer', userSelect: 'none' }}
                          title="Click to sort by Match Status"
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px', width: '100%' }}>
                            Match Status {renderWizardSortIcon('status')}
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedDocs.map((d) => {
                        const isSelected = wizardSelectedDocNos.has(d.document_no);
                        const isExpanded = wizardExpandedDocNos.has(d.document_no);
                        const override = wizardRowOverrides[d.document_no] || {};
                        const activeProjId = override.project_id !== undefined ? override.project_id : (d.detected_project_id ? String(d.detected_project_id) : '');
                        const activeOrderId = override.order_id !== undefined ? override.order_id : (d.suggested_order_id ? String(d.suggested_order_id) : '');
                        const activeEta = override.eta !== undefined ? override.eta : (d.default_eta || '');

                        const selectedProj = wizardAvailableProjects.find(p => String(p.id) === String(activeProjId));
                        const projectOrders = selectedProj?.orders || [];

                        return (
                          <React.Fragment key={d.document_no}>
                            <tr style={{
                              borderBottom: isExpanded ? 'none' : '1px solid var(--border)',
                              background: isSelected ? 'rgba(99, 102, 241, 0.05)' : (isExpanded ? 'rgba(99, 102, 241, 0.02)' : 'transparent'),
                              transition: 'background 0.15s ease'
                            }}>
                              {/* Checkbox */}
                              <td style={{ textAlign: 'center', padding: '8px 4px' }}>
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleWizardSelect(d.document_no)}
                                />
                              </td>

                              {/* PO Document & Date */}
                              <td style={{ padding: '8px 12px' }}>
                                <div style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-primary)' }}>
                                  {d.document_no}
                                </div>
                                <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                  {d.transaction_date || '—'}
                                </div>
                              </td>

                              {/* Supplier & Value */}
                              <td style={{ padding: '8px 12px' }}>
                                <div style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '150px' }}>
                                  {d.vendor_name}
                                </div>
                                <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                  <DualCurrencyValue amount={d.total_value} docOrLine={d} inline />
                                </div>
                              </td>

                              {/* PO Reference */}
                              <td style={{ padding: '8px 12px' }}>
                                {d.po_reference ? (
                                  <div style={{
                                    background: 'rgba(99, 102, 241, 0.08)',
                                    color: 'var(--text-primary)',
                                    border: '1px solid rgba(99, 102, 241, 0.25)',
                                    borderRadius: '6px',
                                    padding: '4px 8px',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    lineHeight: 1.3
                                  }} title={d.po_reference}>
                                    {d.po_reference}
                                  </div>
                                ) : (
                                  <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic', fontSize: '11px' }}>None</span>
                                )}
                              </td>

                              {/* Destination Project Dropdown */}
                              <td style={{ padding: '8px 12px' }}>
                                <select
                                  value={activeProjId}
                                  onChange={(e) => handleWizardRowChange(d.document_no, 'project_id', e.target.value)}
                                  className="select"
                                  style={{
                                    width: '100%',
                                    fontSize: '11.5px',
                                    height: '32px',
                                    borderRadius: '6px',
                                    border: activeProjId ? (d.match_confidence === 'HIGH' ? '1px solid #10b981' : '1px solid #3b82f6') : '1.5px solid #f59e0b',
                                    background: activeProjId ? 'transparent' : 'rgba(245, 158, 11, 0.08)',
                                    fontWeight: activeProjId ? 600 : 400
                                  }}
                                >
                                  <option value="">-- Select Destination Project --</option>
                                  {wizardAvailableProjects.map(p => (
                                    <option key={p.id} value={p.id}>
                                      {p.name} {p.project_key ? `(${p.project_key})` : ''}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              {/* Destination Order Dropdown */}
                              <td style={{ padding: '8px 12px' }}>
                                <select
                                  value={activeOrderId}
                                  onChange={(e) => handleWizardRowChange(d.document_no, 'order_id', e.target.value)}
                                  className="select"
                                  disabled={!activeProjId || projectOrders.length === 0}
                                  style={{
                                    width: '100%',
                                    fontSize: '11.5px',
                                    height: '32px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--border)'
                                  }}
                                >
                                  {projectOrders.length === 0 ? (
                                    <option value="">{activeProjId ? 'Primary Project Order' : 'Select project first'}</option>
                                  ) : (
                                    projectOrders.map(o => (
                                      <option key={o.id} value={o.id}>
                                        {o.title || o.po_number || `Order #${o.id}`}
                                      </option>
                                    ))
                                  )}
                                </select>
                              </td>

                              {/* Delivery ETA Input */}
                              <td style={{ padding: '8px 12px' }}>
                                <input
                                  type="date"
                                  value={activeEta}
                                  onChange={(e) => handleWizardRowChange(d.document_no, 'eta', e.target.value)}
                                  className="input"
                                  style={{
                                    fontSize: '11.5px',
                                    height: '32px',
                                    borderRadius: '6px',
                                    padding: '0 8px',
                                    width: '135px',
                                    border: '1px solid var(--border)'
                                  }}
                                  title="Delivery ETA (defaults to Palladium Date Required)"
                                />
                              </td>

                              {/* Match Status & Items Toggle */}
                              <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                  <span style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    padding: '2px 7px',
                                    borderRadius: '10px',
                                    background: d.match_confidence === 'HIGH' ? 'rgba(16, 185, 129, 0.15)' : (d.match_confidence === 'MEDIUM' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(245, 158, 11, 0.15)'),
                                    color: d.match_confidence === 'HIGH' ? '#10b981' : (d.match_confidence === 'MEDIUM' ? '#3b82f6' : '#f59e0b'),
                                    border: `1px solid ${d.match_confidence === 'HIGH' ? 'rgba(16, 185, 129, 0.3)' : (d.match_confidence === 'MEDIUM' ? 'rgba(59, 130, 246, 0.3)' : 'rgba(245, 158, 11, 0.3)')}`,
                                    whiteSpace: 'nowrap'
                                  }}>
                                    {d.match_confidence === 'HIGH' ? '✓ Ready' : (d.match_confidence === 'MEDIUM' ? '⚡ Med' : '⚠ Review')}
                                  </span>

                                  <button
                                    onClick={() => {
                                      const next = new Set(wizardExpandedDocNos);
                                      if (next.has(d.document_no)) next.delete(d.document_no);
                                      else next.add(d.document_no);
                                      setWizardExpandedDocNos(next);
                                    }}
                                    className="btn btn-ghost"
                                    style={{ padding: '3px 5px', fontSize: '10.5px', color: 'var(--text-secondary)' }}
                                    title="Toggle line items"
                                  >
                                    {d.lines?.length || 0} items {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Sub-row with Line Items Preview */}
                            {isExpanded && (
                              <tr style={{ background: 'rgba(99, 102, 241, 0.03)', borderBottom: '1px solid var(--border)' }}>
                                <td colSpan={8} style={{ padding: '8px 20px 12px 48px' }}>
                                  <div style={{ background: 'var(--bg-secondary)', borderRadius: '8px', padding: '8px 12px', border: '1px solid var(--border)' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                                      Line Items in {d.document_no} ({d.lines?.length || 0} items, {d.unallocated_lines_count} unallocated):
                                    </div>
                                    <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
                                      <thead>
                                        <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                                          <th style={{ padding: '4px 8px' }}>Item Code</th>
                                          <th style={{ padding: '4px 8px' }}>Description</th>
                                          <th style={{ padding: '4px 8px', textAlign: 'center' }}>Unallocated Qty</th>
                                          <th style={{ padding: '4px 8px', textAlign: 'right' }}>Unit Cost</th>
                                          <th style={{ padding: '4px 8px', textAlign: 'right' }}>Line Total</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {(d.lines || []).map((l, lIdx) => (
                                          <tr key={lIdx} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                                            <td style={{ padding: '4px 8px', fontFamily: 'monospace', fontWeight: 600 }}>{l.item_code}</td>
                                            <td style={{ padding: '4px 8px', color: 'var(--text-secondary)' }}>{l.item_description}</td>
                                            <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 700, color: '#f59e0b' }}>{l.unallocated_qty}</td>
                                            <td style={{ padding: '4px 8px', textAlign: 'right' }}><DualCurrencyValue amount={l.unit_cost} docOrLine={d} showBadge={false} /></td>
                                            <td style={{ padding: '4px 8px', textAlign: 'right', fontWeight: 600 }}><DualCurrencyValue amount={l.total_value} docOrLine={d} showBadge={false} /></td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '14px 24px',
              borderTop: '1px solid #e2e8f0',
              background: '#f8fafc',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ 
                  background: '#0f172a', 
                  color: '#ffffff', 
                  fontWeight: 600, 
                  padding: '3px 10px', 
                  borderRadius: '6px', 
                  fontSize: '11.5px',
                  letterSpacing: '0.02em'
                }}>
                  {wizardSelectedDocNos.size} POs selected
                </span>
                <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                  {isSubmittingWizard ? wizardSubmitProgress : 'Cross-check detected projects and ETAs before confirming'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setIsBulkWizardOpen(false)}
                  disabled={isSubmittingWizard}
                  style={{
                    padding: '7px 14px',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#475569',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    cursor: isSubmittingWizard ? 'not-allowed' : 'pointer'
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleExecuteBulkWizard}
                  disabled={isSubmittingWizard || wizardSelectedDocNos.size === 0}
                  style={{
                    padding: '7px 18px',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#ffffff',
                    background: '#059669',
                    border: 'none',
                    borderRadius: '8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 1px 2px rgba(5, 150, 105, 0.2)',
                    cursor: (isSubmittingWizard || wizardSelectedDocNos.size === 0) ? 'not-allowed' : 'pointer',
                    opacity: (isSubmittingWizard || wizardSelectedDocNos.size === 0) ? 0.6 : 1
                  }}
                >
                  {isSubmittingWizard ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" /> Allocating...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} /> Approve & Bulk Allocate ({wizardSelectedDocNos.size} POs)
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>,
        document.body
  );
}
