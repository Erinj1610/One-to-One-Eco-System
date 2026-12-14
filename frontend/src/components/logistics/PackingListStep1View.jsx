import React from 'react';
import { Check, CheckCircle2, ChevronDown, ChevronRight, Layers, Package, Plus, Search, Sparkles, Unlink, X } from 'lucide-react';

export default function PackingListStep1View({
  activeOrderObj, attachModalSearch, attachRatioInput, attachSelectedItemKey, attachingToModelKey, childAllocationStats, expandedAreaKeys, expandedKitKeys, filteredOrdersList, handleAutoLinkByPlanCode, handleClearAllPairings, handleConfirmManualAttach, handleOpenAttachModal, handleProceedToStep2PickSheet, handleRemoveAttachmentFromModel, hideFullyPacked, initialDoc, isLoadingItems, loadOrderItems, plOrderDropdownOpen, plOrderKey, plOrderSearchQuery, setAttachModalSearch, setAttachRatioInput, setAttachSelectedItemKey, setAttachingToModelKey, setHideFullyPacked, setPlOrderDropdownOpen, setPlOrderSearchQuery, setSummarySearchQuery, summaryModels, summarySearchQuery, toggleAllKits, toggleAreaBreakdown, toggleKitExpand, topLevelSummaryModels, visibleSummaryModels,
}) {
  return (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            {/* Top Toolbar */}
            <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {!initialDoc && (
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Destination Project & Quotation Order *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <div
                      onClick={() => setPlOrderDropdownOpen(!plOrderDropdownOpen)}
                      className="form-control"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', height: '34px', background: 'var(--bg-secondary)' }}
                    >
                      <span style={{ fontSize: '12.5px', color: plOrderKey ? 'var(--text-primary)' : 'var(--text-tertiary)', fontWeight: plOrderKey ? 700 : 400 }}>
                        {plOrderKey && activeOrderObj
                          ? `${activeOrderObj.quote_name ? `${activeOrderObj.quote_name} (${activeOrderObj.id})` : activeOrderObj.id} • ${activeOrderObj.projectName}`
                          : 'Select Quotation Order / BOQ...'}
                      </span>
                      <ChevronDown size={14} style={{ color: 'var(--text-secondary)' }} />
                    </div>

                    {plOrderDropdownOpen && (
                      <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', boxShadow: '0 15px 35px rgba(0,0,0,0.55)', marginTop: '4px', minHeight: '260px', maxHeight: '420px', overflowY: 'auto' }}>
                        <div style={{ padding: '8px', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, background: 'var(--bg-primary)' }}>
                          <input
                            type="text"
                            placeholder="Type to filter projects / orders..."
                            className="form-control"
                            style={{ height: '30px', fontSize: '12px' }}
                            value={plOrderSearchQuery}
                            onChange={e => setPlOrderSearchQuery(e.target.value)}
                            autoFocus
                          />
                        </div>
                        <div style={{ padding: '6px' }}>
                          {filteredOrdersList.map(ord => (
                            <div
                              key={`${ord.projectKey}:::${ord.id}`}
                              onClick={() => loadOrderItems(`${ord.projectKey}:::${ord.id}`, null)}
                              className="dropdown-item"
                              style={{ padding: '8px 10px', borderRadius: '6px', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.03)' }}
                            >
                              <div style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--text-primary)' }}>
                                {ord.quote_name || ord.id}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', gap: '8px' }}>
                                <span>{ord.projectName}</span>
                                {ord.projectClient && <span>&bull; {ord.projectClient}</span>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Action Toolbar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="text"
                    placeholder="Search summarized products..."
                    className="form-control"
                    style={{ height: '30px', fontSize: '12px', width: '240px', background: 'var(--bg-secondary)' }}
                    value={summarySearchQuery}
                    onChange={e => setSummarySearchQuery(e.target.value)}
                  />
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {topLevelSummaryModels.length} top-level items ({summaryModels.length} total products)
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{
                      border: hideFullyPacked ? '1px solid var(--text-info)' : '1px solid var(--border)',
                      background: hideFullyPacked ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                      color: hideFullyPacked ? 'var(--text-info)' : 'var(--text-secondary)',
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                    onClick={() => setHideFullyPacked(!hideFullyPacked)}
                    title="Toggle between showing remaining unfulfilled products vs all products"
                  >
                    <CheckCircle2 size={13} />
                    {hideFullyPacked ? 'Unpacked Only' : 'All Products'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ border: '1px solid var(--border)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}
                    onClick={toggleAllKits}
                    title="Expand or collapse all assembled kit hierarchies"
                  >
                    <Layers size={13} /> Toggle Kits
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ border: '1px solid rgba(59, 130, 246, 0.4)', color: 'var(--text-info)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    onClick={handleAutoLinkByPlanCode}
                    title="Automatically link secondary items sharing the exact same Plan Code"
                  >
                    <Sparkles size={14} /> ⚡ Auto-Link Shared Plan Codes
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ border: '1px solid var(--border)', fontSize: '12px' }}
                    onClick={handleClearAllPairings}
                    title="Clear all attached items"
                  >
                    Clear All Links
                  </button>
                </div>
              </div>
            </div>

            {/* Consolidated Summary Table (NO ARTIFICIAL ROLE COLUMN) */}
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-primary)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-primary)', boxShadow: '0 1px 0 var(--border)' }}>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)', fontWeight: 650 }}>
                    <th style={{ padding: '9px 12px', width: '90px', textAlign: 'center' }}>Plan Code</th>
                    <th style={{ padding: '9px 12px', minWidth: '120px' }}>One to One Code</th>
                    <th style={{ padding: '9px 12px', minWidth: '120px' }}>Supplier / SKU</th>
                    <th style={{ padding: '9px 12px', minWidth: '260px' }}>Description & Specification</th>
                    <th style={{ padding: '9px 10px', width: '100px', textAlign: 'center' }}>Total Order</th>
                    <th style={{ padding: '9px 12px' }}>Attached Items / Accessories</th>
                    <th style={{ padding: '9px 12px', width: '140px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleSummaryModels.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '50px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                        {isLoadingItems ? 'Loading & summarizing order items...' : 'No products found. Select an order to begin.'}
                      </td>
                    </tr>
                  ) : (
                    visibleSummaryModels.map(model => {
                      const hasAttachments = model.attachedItems && model.attachedItems.length > 0;
                      const isKitExp = expandedKitKeys.has(model.modelKey);
                      const isAreasExp = !!expandedAreaKeys[model.modelKey];
                      const stats = childAllocationStats[model.modelKey];
                      const consumedByOthers = stats ? stats.consumedTotal : 0;
                      const hasLeftover = stats && stats.parentRefs.length > 0 && !hasAttachments;
                      const remainingUnallocated = Math.max(0, (Number(model.total_ordered) || 0) - consumedByOthers);

                      return (
                        <React.Fragment key={model.modelKey}>
                          {/* Top-Level Product Row */}
                          <tr
                            style={{
                              borderBottom: '1px solid var(--border)',
                              background: hasAttachments
                                ? 'rgba(168, 85, 247, 0.04)'
                                : hasLeftover
                                ? 'rgba(59, 130, 246, 0.03)'
                                : 'transparent',
                            }}
                          >
                            {/* Plan Code & Kit Expander */}
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                                {hasAttachments && (
                                  <button
                                    type="button"
                                    onClick={() => toggleKitExpand(model.modelKey)}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      cursor: 'pointer',
                                      padding: '2px',
                                      color: '#a855f7',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                    }}
                                    title={isKitExp ? 'Collapse Kit Components' : 'Expand Kit Components'}
                                  >
                                    {isKitExp ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                  </button>
                                )}
                                {model.plan_code ? (
                                  <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 800, fontFamily: 'monospace', background: 'rgba(59, 130, 246, 0.12)', color: 'var(--text-info)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                                    {model.plan_code}
                                  </span>
                                ) : (
                                  <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                                )}
                              </div>
                            </td>

                            {/* One to One Code */}
                            <td style={{ padding: '10px 12px', fontFamily: 'monospace', fontSize: '12px', fontWeight: 650, color: 'var(--text-primary)' }}>
                              {model.one_one_code || '—'}
                            </td>

                            {/* Supplier / SKU */}
                            <td style={{ padding: '10px 12px', fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-secondary)' }}>
                              {model.supplier_code || '—'}
                            </td>

                            {/* Description & Specification */}
                            <td style={{ padding: '10px 12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 650, color: 'var(--text-primary)' }}>
                                  {model.description}
                                </span>
                                {hasAttachments && (
                                  <span style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    background: 'rgba(168, 85, 247, 0.14)',
                                    color: '#a855f7',
                                    padding: '1px 7px',
                                    borderRadius: '4px',
                                    border: '1px solid rgba(168, 85, 247, 0.35)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                  }}>
                                    <Package size={11} /> Assembled Kit ({model.attachedItems.length} component{model.attachedItems.length === 1 ? '' : 's'})
                                  </span>
                                )}
                                {hasLeftover && (
                                  <span style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    background: 'rgba(234, 179, 8, 0.14)',
                                    color: 'var(--text-warning)',
                                    padding: '1px 7px',
                                    borderRadius: '4px',
                                    border: '1px solid rgba(234, 179, 8, 0.35)',
                                  }}>
                                    Spare Units ({consumedByOthers} absorbed into kits)
                                  </span>
                                )}
                              </div>

                              {/* Clickable Used in X rooms / areas button */}
                              {model.room_instances && model.room_instances.length > 0 && (
                                <div style={{ marginTop: '4px' }}>
                                  <button
                                    type="button"
                                    onClick={() => toggleAreaBreakdown(model.modelKey)}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px',
                                      background: isAreasExp ? 'rgba(59, 130, 246, 0.16)' : 'rgba(59, 130, 246, 0.08)',
                                      color: 'var(--text-info)',
                                      padding: '2px 8px',
                                      borderRadius: '4px',
                                      fontSize: '10.5px',
                                      fontWeight: 650,
                                      border: isAreasExp ? '1px solid var(--text-info)' : '1px solid rgba(59, 130, 246, 0.25)',
                                      cursor: 'pointer',
                                      transition: 'all 0.15s ease',
                                    }}
                                    title="Click to toggle room & floor breakdown"
                                  >
                                    <Layers size={11} />
                                    <span>Used in {model.room_instances.length} room{model.room_instances.length === 1 ? '' : 's'} / area{model.room_instances.length === 1 ? '' : 's'}</span>
                                    {isAreasExp ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                                  </button>
                                </div>
                              )}
                            </td>

                            {/* Total Order & Remaining Balance Qty */}
                            <td style={{ padding: '10px', textAlign: 'center' }}>
                              <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>
                                {model.total_ordered}
                              </div>
                              {hasLeftover ? (
                                <div style={{ fontSize: '10px', color: 'var(--text-warning)', fontWeight: 650, marginTop: '2px' }}>
                                  {remainingUnallocated} spare unassigned
                                </div>
                              ) : model.total_already_packed > 0 ? (
                                model.total_remaining_to_pack === 0 ? (
                                  <span style={{ fontSize: '9.5px', fontWeight: 700, color: 'var(--text-success)', background: 'rgba(16, 185, 129, 0.12)', padding: '1px 5px', borderRadius: '4px', display: 'inline-block', marginTop: '2px' }}>
                                    ✓ All {model.total_ordered} packed
                                  </span>
                                ) : (
                                  <div style={{ fontSize: '10px', color: 'var(--text-info)', fontWeight: 650, marginTop: '2px' }}>
                                    {model.total_remaining_to_pack} rem • {model.total_already_packed} prev
                                  </div>
                                )
                              ) : (
                                <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                                  ordered
                                </div>
                              )}
                            </td>

                            {/* Attached Items / Accessories Column */}
                            <td style={{ padding: '10px 12px' }}>
                              {hasAttachments ? (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                                  {model.attachedItems.map(att => (
                                    <span
                                      key={att.itemKey}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        background: 'rgba(168, 85, 247, 0.12)',
                                        color: '#a855f7',
                                        border: '1px solid rgba(168, 85, 247, 0.35)',
                                        borderRadius: '6px',
                                        padding: '2px 8px',
                                        fontSize: '11px',
                                        fontWeight: 650,
                                      }}
                                    >
                                      <strong style={{ background: '#a855f7', color: '#fff', borderRadius: '3px', padding: '1px 4px', fontSize: '10px' }}>
                                        {att.ratio}x
                                      </strong>
                                      <span>{att.name}</span>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveAttachmentFromModel(model.modelKey, att.itemKey)}
                                        style={{ background: 'transparent', border: 'none', color: '#a855f7', cursor: 'pointer', padding: '0 2px' }}
                                        title="Remove attachment"
                                      >
                                        <X size={11} />
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              ) : hasLeftover ? (
                                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                                  ↳ {consumedByOthers} pcs absorbed into parent kits; {remainingUnallocated} spare pcs unassigned
                                </div>
                              ) : (
                                <span style={{ fontSize: '11.5px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                                  Standalone item
                                </span>
                              )}
                            </td>

                            {/* Actions Column */}
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                style={{ border: '1px solid rgba(59, 130, 246, 0.4)', color: 'var(--text-info)', fontSize: '11px', padding: '3px 8px' }}
                                onClick={() => handleOpenAttachModal(model.modelKey)}
                              >
                                <Plus size={12} /> Attach Item
                              </button>
                            </td>
                          </tr>

                          {/* Room Breakdown Accordion Row */}
                          {isAreasExp && model.room_instances && (
                            <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                              <td colSpan={7} style={{ padding: '10px 16px 14px 44px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Layers size={13} color="var(--text-info)" />
                                    <span>Room & Area Distribution: <strong style={{ color: 'var(--text-primary)' }}>{model.plan_code ? `[${model.plan_code}] ` : ''}{model.description}</strong></span>
                                  </div>
                                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                                    {model.total_ordered} pcs total across {model.room_instances.length} room{model.room_instances.length === 1 ? '' : 's'}
                                  </span>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '8px' }}>
                                  {model.room_instances.map((r, idx) => (
                                    <div
                                      key={idx}
                                      style={{
                                        background: 'var(--bg-primary)',
                                        border: '1px solid var(--border)',
                                        borderRadius: '6px',
                                        padding: '7px 10px',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        fontSize: '11.5px',
                                      }}
                                    >
                                      <div>
                                        <div style={{ fontWeight: 650, color: 'var(--text-primary)' }}>
                                          {r.area || 'General / Unspecified'}
                                        </div>
                                        {r.floor && (
                                          <div style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                                            Floor: {r.floor}
                                          </div>
                                        )}
                                      </div>
                                      <div style={{ fontWeight: 800, fontSize: '12px', color: 'var(--text-info)', background: 'rgba(59, 130, 246, 0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                                        {r.qty_ordered || r.qty_packed || 0} pcs
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}

                          {/* Nested Kit Child Rows in Tree View */}
                          {isKitExp && hasAttachments && model.attachedItems.map(att => {
                            const childModel = summaryModels.find(m => m.modelKey === att.itemKey);
                            const childTotalConsumed = (Number(model.total_ordered) || 0) * (Number(att.ratio) || 1);

                            return (
                              <tr
                                key={`${model.modelKey}__child__${att.itemKey}`}
                                style={{
                                  background: 'rgba(168, 85, 247, 0.035)',
                                  borderBottom: '1px dashed rgba(168, 85, 247, 0.25)',
                                }}
                              >
                                {/* Tree marker & Plan Code */}
                                <td style={{ padding: '8px 12px 8px 30px', textAlign: 'left' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ color: '#a855f7', fontWeight: 800, fontSize: '14px', lineHeight: 1 }}>↳</span>
                                    {att.plan_code ? (
                                      <span style={{ display: 'inline-block', padding: '1px 6px', borderRadius: '4px', fontSize: '10.5px', fontWeight: 800, fontFamily: 'monospace', background: 'rgba(168, 85, 247, 0.15)', color: '#a855f7', border: '1px solid rgba(168, 85, 247, 0.3)' }}>
                                        {att.plan_code}
                                      </span>
                                    ) : (
                                      <span style={{ color: 'var(--text-tertiary)', fontSize: '10px' }}>—</span>
                                    )}
                                  </div>
                                </td>

                                {/* One to One Code */}
                                <td style={{ padding: '8px 12px', fontFamily: 'monospace', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                                  {childModel?.one_one_code || '—'}
                                </td>

                                {/* Supplier SKU */}
                                <td style={{ padding: '8px 12px', fontFamily: 'monospace', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                                  {childModel?.supplier_code || '—'}
                                </td>

                                {/* Child Description */}
                                <td style={{ padding: '8px 12px' }}>
                                  <div style={{ fontSize: '12px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <span>{childModel?.description || att.name}</span>
                                    <span style={{
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      background: 'rgba(168, 85, 247, 0.15)',
                                      color: '#a855f7',
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      border: '1px solid rgba(168, 85, 247, 0.3)'
                                    }}>
                                      Kit Component ({att.ratio}x per fitting)
                                    </span>
                                  </div>
                                </td>

                                {/* Consumed Qty */}
                                <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 800, fontSize: '12.5px', color: '#a855f7' }}>
                                  {childTotalConsumed}
                                </td>

                                {/* Note */}
                                <td style={{ padding: '8px 12px' }}>
                                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                    Absorbed into [{model.plan_code || 'Kit'}] ({att.ratio} × {model.total_ordered} = {childTotalConsumed} pcs)
                                  </span>
                                </td>

                                {/* Detach Action */}
                                <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-xs"
                                    style={{
                                      border: '1px solid rgba(239, 68, 68, 0.35)',
                                      color: 'var(--text-danger)',
                                      fontSize: '11px',
                                      padding: '2px 8px',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                    }}
                                    onClick={() => handleRemoveAttachmentFromModel(model.modelKey, att.itemKey)}
                                    title="Detach component from this kit"
                                  >
                                    <Unlink size={11} /> Detach
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Rich Component / Accessory Picker Modal */}
            {attachingToModelKey && (() => {
              const parentModel = summaryModels.find(m => m.modelKey === attachingToModelKey);
              if (!parentModel) return null;

              const candidateModels = summaryModels.filter(m =>
                m.modelKey !== parentModel.modelKey &&
                !(parentModel.attachedItems || []).some(a => a.itemKey === m.modelKey)
              );

              const parentPlan = (parentModel.plan_code || '').trim().toUpperCase();
              const recommendedModels = parentPlan
                ? candidateModels.filter(m => (m.plan_code || '').trim().toUpperCase() === parentPlan)
                : [];

              const q = attachModalSearch.toLowerCase().trim();
              const filteredCandidates = q
                ? candidateModels.filter(m =>
                    (m.plan_code || '').toLowerCase().includes(q) ||
                    (m.supplier_code || '').toLowerCase().includes(q) ||
                    (m.one_one_code || '').toLowerCase().includes(q) ||
                    (m.description || '').toLowerCase().includes(q)
                  )
                : candidateModels;

              const selectedCandidate = summaryModels.find(m => m.modelKey === attachSelectedItemKey);
              const parentUnits = Number(parentModel.total_ordered) || 0;
              const ratio = Math.max(1, Number(attachRatioInput) || 1);
              const totalRequired = parentUnits * ratio;
              const selectedStats = selectedCandidate ? childAllocationStats[selectedCandidate.modelKey] : null;
              const alreadyConsumed = selectedStats ? selectedStats.consumedTotal : 0;
              const totalCandidateUnits = selectedCandidate ? Number(selectedCandidate.total_ordered || 0) : 0;
              const unallocatedAvailable = Math.max(0, totalCandidateUnits - alreadyConsumed);
              const remainingAfter = totalCandidateUnits - (alreadyConsumed + totalRequired);

              return (
                <div
                  style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 1300,
                    background: 'rgba(0,0,0,0.72)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px',
                  }}
                  onClick={() => setAttachingToModelKey(null)}
                >
                  <div
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      borderRadius: '14px',
                      width: '640px',
                      maxWidth: '95vw',
                      maxHeight: '90vh',
                      display: 'flex',
                      flexDirection: 'column',
                      boxShadow: '0 25px 50px -12px rgba(0,0,0,0.7)',
                      overflow: 'hidden',
                    }}
                    onClick={e => e.stopPropagation()}
                  >
                    {/* Header */}
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Package size={17} color="#a855f7" /> Attach Component / Accessory to Kit
                        </h3>
                        <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                          Group accessories (e.g. lamps, drivers, bezels) directly under their parent fitting.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => setAttachingToModelKey(null)}
                        style={{ color: 'var(--text-secondary)', padding: '4px' }}
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {/* Body */}
                    <div style={{ padding: '18px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {/* Target Parent Summary Card */}
                      <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)', display: 'block', marginBottom: '2px' }}>
                            Target Parent Fitting
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {parentModel.plan_code && (
                              <span style={{ padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 800, fontFamily: 'monospace', background: 'rgba(59, 130, 246, 0.12)', color: 'var(--text-info)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                                {parentModel.plan_code}
                              </span>
                            )}
                            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {parentModel.description}
                            </span>
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            SKU: {parentModel.supplier_code || '—'} • 1:1: {parentModel.one_one_code || '—'}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block' }}>Parent Units</span>
                          <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
                            {parentUnits}
                          </span>
                        </div>
                      </div>

                      {/* Smart Recommendations */}
                      {recommendedModels.length > 0 && (
                        <div style={{ background: 'rgba(168, 85, 247, 0.08)', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '8px', padding: '10px 12px' }}>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: '#a855f7', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                            <Sparkles size={13} />
                            <span>Recommended Accessories (Matching Plan Code [{parentPlan}]):</span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {recommendedModels.map(rec => {
                              const recStats = childAllocationStats[rec.modelKey];
                              const recConsumed = recStats ? recStats.consumedTotal : 0;
                              const recAvail = Math.max(0, (Number(rec.total_ordered) || 0) - recConsumed);
                              const suggestedRatio = parentUnits > 0 ? Math.max(1, Math.round(rec.total_ordered / parentUnits)) : 1;
                              const isSelected = attachSelectedItemKey === rec.modelKey;

                              return (
                                <div
                                  key={rec.modelKey}
                                  style={{
                                    background: isSelected ? 'rgba(168, 85, 247, 0.15)' : 'var(--bg-primary)',
                                    border: isSelected ? '1px solid #a855f7' : '1px solid var(--border)',
                                    borderRadius: '6px',
                                    padding: '6px 10px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    cursor: 'pointer',
                                  }}
                                  onClick={() => {
                                    setAttachSelectedItemKey(rec.modelKey);
                                    setAttachRatioInput(suggestedRatio);
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <input
                                      type="radio"
                                      name="attach_rec_select"
                                      checked={isSelected}
                                      onChange={() => {
                                        setAttachSelectedItemKey(rec.modelKey);
                                        setAttachRatioInput(suggestedRatio);
                                      }}
                                    />
                                    <div>
                                      <div style={{ fontSize: '12px', fontWeight: 650, color: 'var(--text-primary)' }}>
                                        {rec.description}
                                      </div>
                                      <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                        SKU: {rec.supplier_code || '—'} • {recAvail} pcs unallocated (of {rec.total_ordered})
                                      </div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-xs"
                                    style={{
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      color: '#a855f7',
                                      border: '1px solid rgba(168, 85, 247, 0.4)',
                                      padding: '2px 8px',
                                    }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setAttachSelectedItemKey(rec.modelKey);
                                      setAttachRatioInput(suggestedRatio);
                                    }}
                                  >
                                    Select ({suggestedRatio}x)
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Component Search & Selector */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                            Select Component to Attach:
                          </label>
                          <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                            {filteredCandidates.length} available items
                          </span>
                        </div>

                        <div style={{ position: 'relative', marginBottom: '8px' }}>
                          <Search size={13} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-tertiary)' }} />
                          <input
                            type="text"
                            placeholder="Search candidates by SKU, Plan Code, or name..."
                            className="form-control"
                            style={{ height: '32px', fontSize: '12px', paddingLeft: '30px', width: '100%', background: 'var(--bg-primary)' }}
                            value={attachModalSearch}
                            onChange={e => setAttachModalSearch(e.target.value)}
                          />
                        </div>

                        <div
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: '8px',
                            maxHeight: '190px',
                            overflowY: 'auto',
                            background: 'var(--bg-primary)',
                          }}
                        >
                          {filteredCandidates.length === 0 ? (
                            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '12px' }}>
                              No matching components found.
                            </div>
                          ) : (
                            filteredCandidates.map(c => {
                              const isSelected = attachSelectedItemKey === c.modelKey;
                              const cStats = childAllocationStats[c.modelKey];
                              const cConsumed = cStats ? cStats.consumedTotal : 0;
                              const cAvail = Math.max(0, (Number(c.total_ordered) || 0) - cConsumed);

                              return (
                                <div
                                  key={c.modelKey}
                                  style={{
                                    padding: '8px 12px',
                                    borderBottom: '1px solid var(--border)',
                                    background: isSelected ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '10px',
                                    transition: 'background 0.1s ease',
                                  }}
                                  onClick={() => {
                                    setAttachSelectedItemKey(c.modelKey);
                                    if (parentUnits > 0 && c.total_ordered > 0) {
                                      const suggested = Math.max(1, Math.round(c.total_ordered / parentUnits));
                                      setAttachRatioInput(suggested);
                                    }
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                    <input
                                      type="radio"
                                      name="attach_cand_select"
                                      checked={isSelected}
                                      onChange={() => {
                                        setAttachSelectedItemKey(c.modelKey);
                                        if (parentUnits > 0 && c.total_ordered > 0) {
                                          const suggested = Math.max(1, Math.round(c.total_ordered / parentUnits));
                                          setAttachRatioInput(suggested);
                                        }
                                      }}
                                    />
                                    <div style={{ minWidth: '40px' }}>
                                      {c.plan_code ? (
                                        <span style={{ padding: '1px 5px', borderRadius: '3px', fontSize: '10px', fontWeight: 800, fontFamily: 'monospace', background: 'rgba(59, 130, 246, 0.12)', color: 'var(--text-info)' }}>
                                          {c.plan_code}
                                        </span>
                                      ) : (
                                        <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>—</span>
                                      )}
                                    </div>
                                    <div style={{ minWidth: 0 }}>
                                      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                        {c.description}
                                      </div>
                                      <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                        SKU: {c.supplier_code || '—'} • 1:1: {c.one_one_code || '—'}
                                      </div>
                                    </div>
                                  </div>

                                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                    <span style={{ fontSize: '11px', fontWeight: 700, color: cAvail > 0 ? 'var(--text-primary)' : 'var(--text-danger)' }}>
                                      {cAvail} pcs unallocated
                                    </span>
                                    <div style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                                      (of {c.total_ordered} total)
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>

                      {/* Quantity Ratio & Live Calculation Box */}
                      {selectedCandidate && (
                        <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                            <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                              Quantity Ratio (Units of this component per 1 parent fitting):
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <input
                                type="number"
                                min={1}
                                max={100}
                                className="form-control"
                                style={{ width: '70px', height: '32px', fontSize: '13px', fontWeight: 800, textAlign: 'center', background: 'var(--bg-secondary)' }}
                                value={attachRatioInput}
                                onChange={e => setAttachRatioInput(Math.max(1, parseInt(e.target.value, 10) || 1))}
                              />
                              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>x</span>
                            </div>
                          </div>

                          {/* Math Breakdown */}
                          <div style={{ background: 'var(--bg-secondary)', borderRadius: '6px', padding: '8px 12px', fontSize: '11.5px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Formula:</span>
                              <span style={{ fontWeight: 650, color: 'var(--text-primary)' }}>
                                {parentUnits} parent fittings × {ratio} = <strong style={{ color: '#a855f7' }}>{totalRequired} pcs required</strong>
                              </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Available in Order:</span>
                              <span style={{ fontWeight: 650, color: 'var(--text-primary)' }}>
                                {totalCandidateUnits} pcs total ({unallocatedAvailable} currently unallocated)
                              </span>
                            </div>
                            <div style={{ borderTop: '1px dashed var(--border)', paddingTop: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Result after attach:</span>
                              {remainingAfter === 0 ? (
                                <span style={{ fontWeight: 700, color: 'var(--text-success)' }}>
                                  ✓ 100% absorbed into kit (0 spare leftover)
                                </span>
                              ) : remainingAfter > 0 ? (
                                <span style={{ fontWeight: 700, color: 'var(--text-info)' }}>
                                  ✓ {remainingAfter} pcs remaining as unallocated spares
                                </span>
                              ) : (
                                <span style={{ fontWeight: 700, color: 'var(--text-danger)' }}>
                                  ⚠️ Exceeds order quantity by {Math.abs(remainingAfter)} pcs!
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Modal Footer */}
                    <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '8px', background: 'var(--bg-primary)' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setAttachingToModelKey(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        disabled={!selectedCandidate}
                        onClick={handleConfirmManualAttach}
                      >
                        <Check size={14} /> Attach Component ✓
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Step 1 Footer */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Organize attachments here at the summary level, and the system automatically calculates rooms in Step 2!
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ fontWeight: 800, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}
                onClick={handleProceedToStep2PickSheet}
                disabled={summaryModels.length === 0}
              >
                Proceed to Step 2: Auto-Organized Pick Sheet →
              </button>
            </div>
          </div>
  );
}
