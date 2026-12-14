import React from 'react';
import { API_BASE } from '../../api_config';
import { Copy, Eye, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';

export default function PointFixturesTab({
  handleCopySpecification, handleInitiateSpecSwap, handleInspectItem, handleRemoveAccessory, handleRemoveProductFromSpec, handleResetSpecPrices, handleUpdateAccessoryPrice, handleUpdateAccessoryQtyPerFitting, handleUpdateSpecPrice, handleUpdateSupplyStatus, handleUpdateTagType, openCatalogPicker, pointFixtureTags, setCopySourceTag, setCopyTargetTag, setShowCustomCopyInput, specifications, uniqueTags,
}) {
  return (
                pointFixtureTags.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '26px', marginBottom: '8px' }}>💡</div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>No Point Fixtures Found</div>
                    <div style={{ fontSize: '12px', marginTop: '6px', color: 'var(--text-secondary)' }}>
                      All detected plan tags are currently classified under Linear LED or Track Systems.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 360px), 1fr))', gap: '16px' }}>
                    {pointFixtureTags.map(tagInfo => {
                      const tag = tagInfo.tag;
                      const spec = specifications[tag];
                      const product = spec ? spec.product : null;
                      const accessories = (spec && spec.accessories) || [];

                      const rawCost = spec?.customCost !== undefined ? spec.customCost : (product?.cost_price || 0);
                      const rawTrade = spec?.customTrade !== undefined ? spec.customTrade : (product?.trade_price || 0);
                      const rawRetail = spec?.customRetail !== undefined ? spec.customRetail : (product?.retail_price || 0);

                      const costPrice = typeof rawCost === 'number' ? Math.round(rawCost * 100) / 100 : (parseFloat(rawCost) ? Math.round(parseFloat(rawCost) * 100) / 100 : 0);
                      const tradePrice = typeof rawTrade === 'number' ? Math.round(rawTrade * 100) / 100 : (parseFloat(rawTrade) ? Math.round(parseFloat(rawTrade) * 100) / 100 : 0);
                      const retailPrice = typeof rawRetail === 'number' ? Math.round(rawRetail * 100) / 100 : (parseFloat(rawRetail) ? Math.round(parseFloat(rawRetail) * 100) / 100 : 0);
                      
                      const marginPct = retailPrice > 0 
                        ? Math.round(((retailPrice - costPrice) / retailPrice) * 100)
                        : 0;

                      return (
                        <div 
                          key={tag} 
                          style={{ 
                            background: 'var(--bg-primary)', 
                            border: product ? '1px solid var(--border)' : '1.5px dashed var(--border-warning, #f59e0b)', 
                            borderRadius: '10px', 
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                          }}
                        >
                          {/* TAG CARD HEADER */}
                          <div style={{ 
                            background: 'var(--bg-secondary)', 
                            borderBottom: '1px solid var(--border)', 
                            padding: '10px 14px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ 
                                background: '#185fa5', 
                                color: '#ffffff', 
                                fontFamily: 'monospace', 
                                fontWeight: 800, 
                                fontSize: '13px', 
                                padding: '3px 9px', 
                                borderRadius: '6px', 
                                boxShadow: '0 1px 2px rgba(24, 95, 165, 0.25)', 
                                letterSpacing: '0.5px' 
                              }}>
                                {tag}
                              </span>
                              <div>
                                <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                  {tagInfo.totalQty} total fixtures
                                </div>
                                <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                  Across {tagInfo.areasCount} room(s) & {tagInfo.floorsCount} floor(s)
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <select
                                value="fixture"
                                onChange={(e) => handleUpdateTagType(tag, e.target.value)}
                                className="select select-xs"
                                style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', height: '24px', background: 'var(--bg-primary)' }}
                                title="Reclassify fixture type"
                              >
                                <option value="fixture">💡 Point Fixture</option>
                                <option value="linear_led">〰️ Linear LED</option>
                                <option value="track_system">🛤️ Track System</option>
                              </select>

                              {/* Quick Copy Spec from another configured tag */}
                              <select
                                className="select select-xs"
                                onChange={e => {
                                  const src = e.target.value;
                                  if (!src) return;
                                  handleCopySpecification(src, tag);
                                  e.target.value = '';
                                }}
                                style={{
                                  fontSize: '11px',
                                  height: '24px',
                                  padding: '2px 6px',
                                  background: 'var(--bg-primary)',
                                  color: 'var(--text-secondary)',
                                  border: '1px solid var(--border)'
                                }}
                                title="Copy product SKU, pricing, and specs from an already mapped tag"
                              >
                                <option value="">📋 Copy Spec from...</option>
                                {uniqueTags
                                  .filter(t => t.tag !== tag && specifications[t.tag]?.product)
                                  .map(t => (
                                    <option key={t.tag} value={t.tag}>
                                      From {t.tag} ({specifications[t.tag]?.product?.sku || 'Mapped'})
                                    </option>
                                  ))}
                              </select>

                              {product && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-xs"
                                    onClick={() => handleInitiateSpecSwap(tag, spec)}
                                    title="Swap / Replace this fitting across the Takeoff"
                                    style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '3px', background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)', fontWeight: 600 }}
                                  >
                                    <RotateCcw size={11} /> Swap Spec
                                  </button>
                                  <button
                                    className="btn btn-ghost btn-xs"
                                    onClick={() => {
                                      setCopySourceTag(tag);
                                      setCopyTargetTag('');
                                      setShowCustomCopyInput(false);
                                    }}
                                    title="Copy this fixture and accessories to another tag"
                                    style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '3px' }}
                                  >
                                    <Copy size={11} /> Copy
                                  </button>
                                  <button 
                                    className="btn btn-ghost btn-xs" 
                                    onClick={() => handleRemoveProductFromSpec(tag)}
                                    style={{ color: 'var(--text-danger)', fontSize: '11px' }}
                                    title="Remove mapped product"
                                  >
                                    Clear
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* PRODUCT DETAILS & EDITABLE PRICING */}
                          <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {/* SUPPLY / SPEC STATUS BAR (1TO1 / TBC / BY OTHERS) */}
                            {(() => {
                              const supStatus = spec?.supplyStatus || '1TO1';
                              const supNote = spec?.supplyNote || '';
                              const isTbc = supStatus === 'TBC';
                              const isByOthers = supStatus !== '1TO1' && !isTbc;
                              return (
                                <div style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '6px',
                                  padding: '8px 10px',
                                  borderRadius: '6px',
                                  background: isTbc ? 'rgba(245, 158, 11, 0.1)' : isByOthers ? 'rgba(139, 92, 246, 0.08)' : 'var(--bg-secondary)',
                                  border: isTbc ? '1px solid rgba(245, 158, 11, 0.45)' : isByOthers ? '1px solid rgba(139, 92, 246, 0.35)' : '1px solid var(--border)'
                                }}>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '10.5px', fontWeight: 700, color: isTbc ? '#b45309' : isByOthers ? '#6d28d9' : 'var(--text-secondary)', textTransform: 'uppercase' }}>
                                      {isTbc ? '⚠️ TBC (To Be Confirmed)' : isByOthers ? '🏷️ Supplied By Others' : 'Supply Status'}
                                    </span>
                                    <select
                                      value={supStatus}
                                      onChange={e => handleUpdateSupplyStatus(tag, e.target.value)}
                                      style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                                    >
                                      <option value="1TO1">1-to-1 Supplied (Priced)</option>
                                      <option value="TBC">⚠️ TBC — To Be Confirmed (R 0.00)</option>
                                      <option value="BY_INTERIOR_DESIGNER">🏷️ By Interior Designer (R 0.00)</option>
                                      <option value="BY_CLIENT">🏷️ By Client (R 0.00)</option>
                                      <option value="BY_OTHERS">🏷️ By Others / Contractor (R 0.00)</option>
                                    </select>
                                  </div>
                                  {supStatus === 'BY_OTHERS' && (
                                    <input
                                      type="text"
                                      placeholder="Specify who supplies this (e.g. Pool Contractor, Joiner)..."
                                      value={supNote}
                                      onChange={e => handleUpdateSupplyStatus(tag, 'BY_OTHERS', e.target.value)}
                                      style={{ fontSize: '11px', padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                                    />
                                  )}
                                  {supStatus !== '1TO1' && (
                                    <div style={{ fontSize: '10.5px', color: isTbc ? '#b45309' : '#6d28d9', fontWeight: 600 }}>
                                      Shown on Quote, BOQ & Schedule at R 0.00 (excluded from order totals & PO alerts).
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                            {product ? (
                              <div style={{ 
                                background: 'var(--bg-secondary)', 
                                border: '1px solid var(--border)', 
                                borderRadius: '8px', 
                                padding: '12px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px'
                              }}>
                                {/* PRODUCT INFO HEADER WITH THUMBNAIL */}
                                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                  <div 
                                    style={{ 
                                      width: '64px', 
                                      height: '64px', 
                                      borderRadius: '6px', 
                                      background: 'var(--bg-primary)', 
                                      border: '1px solid var(--border)', 
                                      overflow: 'hidden', 
                                      display: 'flex', 
                                      alignItems: 'center', 
                                      justifyContent: 'center', 
                                      flexShrink: 0,
                                      cursor: 'pointer'
                                    }}
                                    onClick={() => handleInspectItem(product, tag)}
                                    title="Click to view photo and specs"
                                  >
                                    {product.image_url ? (
                                      <img 
                                        src={product.image_url.startsWith('http') ? product.image_url : `${API_BASE}${product.image_url}`} 
                                        alt={product.name} 
                                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                      />
                                    ) : (
                                      <span style={{ fontSize: '20px', opacity: 0.5 }}>💡</span>
                                    )}
                                  </div>

                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '13px' }}>
                                        {product.sku || product.one_to_one_code}
                                      </span>
                                      {product.brand && (
                                        <span style={{ fontSize: '10px', background: 'var(--bg-primary)', padding: '1px 6px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                          {product.brand}
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-primary)', marginTop: '2px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {product.client_description || product.name}
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px', fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '3px', flexWrap: 'wrap' }}>
                                      {product.wattage && <span>⚡ {product.wattage}W</span>}
                                      {product.color_temperature && <span>🌡️ {product.color_temperature}</span>}
                                      {product.beam_angle && <span>📐 {product.beam_angle}</span>}
                                      {product.ip_rating && <span>💧 {String(product.ip_rating).toUpperCase().startsWith('IP') ? product.ip_rating : `IP${product.ip_rating}`}</span>}
                                    </div>
                                  </div>

                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
                                    {(() => {
                                      const avail = product.stock_available !== undefined && product.stock_available !== null
                                        ? Number(product.stock_available)
                                        : (product.stock_on_hand !== undefined && product.stock_on_hand !== null
                                            ? Number(product.stock_on_hand)
                                            : (product.stock_level !== undefined ? Number(product.stock_level) : 0));
                                      return (
                                        <span 
                                          title={`Available Stock: ${avail}`}
                                          style={{ 
                                            fontSize: '10.5px', 
                                            fontWeight: 700, 
                                            padding: '2px 7px', 
                                            borderRadius: '4px', 
                                            background: avail > 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)', 
                                            color: avail > 0 ? 'var(--text-success)' : 'var(--text-warning)',
                                            whiteSpace: 'nowrap'
                                          }}
                                        >
                                          {avail} Avail
                                        </span>
                                      );
                                    })()}
                                    <button 
                                      className="btn btn-secondary btn-xs"
                                      onClick={() => openCatalogPicker(tag, 'product', 'All')}
                                      style={{ fontSize: '11px', width: '100%' }}
                                    >
                                      Change
                                    </button>
                                    <button 
                                      className="btn btn-ghost btn-xs"
                                      onClick={() => handleInspectItem(product, tag)}
                                      style={{ fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px', width: '100%' }}
                                    >
                                      <Eye size={11} /> Specs
                                    </button>
                                  </div>
                                </div>

                                {/* EDITABLE PRICING BAR (CLEAN 3-COL MICRO-GRID) */}
                                <div style={{ 
                                  borderTop: '1px solid var(--border)', 
                                  paddingTop: '8px', 
                                  display: 'flex', 
                                  flexDirection: 'column',
                                  gap: '8px'
                                }}>
                                  <div style={{ 
                                    display: 'grid', 
                                    gridTemplateColumns: 'repeat(3, 1fr)', 
                                    gap: '6px', 
                                    alignItems: 'center' 
                                  }}>
                                    {/* COST PRICE */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                                      <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Cost</span>
                                      <div style={{ 
                                        display: 'flex', 
                                        alignItems: 'baseline', 
                                        borderBottom: '1.5px solid var(--border)', 
                                        paddingBottom: '1px',
                                        transition: 'border-color 0.15s'
                                      }}>
                                        <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', marginRight: '2px' }}>R</span>
                                        <input 
                                          type="number"
                                          step="0.01"
                                          value={costPrice}
                                          onChange={e => handleUpdateSpecPrice(tag, 'customCost', e.target.value)}
                                          style={{ 
                                            width: '100%',
                                            minWidth: 0,
                                            background: 'transparent', 
                                            border: 'none', 
                                            outline: 'none', 
                                            fontSize: '12px', 
                                            fontWeight: 600, 
                                            color: 'var(--text-primary)',
                                            padding: 0
                                          }}
                                          onFocus={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--text-info)'}
                                          onBlur={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--border)'}
                                        />
                                      </div>
                                    </div>

                                    {/* TRADE PRICE */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                                      <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Trade</span>
                                      <div style={{ 
                                        display: 'flex', 
                                        alignItems: 'baseline', 
                                        borderBottom: '1.5px solid var(--border)', 
                                        paddingBottom: '1px',
                                        transition: 'border-color 0.15s'
                                      }}>
                                        <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', marginRight: '2px' }}>R</span>
                                        <input 
                                          type="number"
                                          step="0.01"
                                          value={tradePrice}
                                          onChange={e => handleUpdateSpecPrice(tag, 'customTrade', e.target.value)}
                                          style={{ 
                                            width: '100%',
                                            minWidth: 0,
                                            background: 'transparent', 
                                            border: 'none', 
                                            outline: 'none', 
                                            fontSize: '12px', 
                                            fontWeight: 600, 
                                            color: 'var(--text-primary)',
                                            padding: 0
                                          }}
                                          onFocus={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--text-info)'}
                                          onBlur={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--border)'}
                                        />
                                      </div>
                                    </div>

                                    {/* RETAIL PRICE */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                                      <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Retail</span>
                                      <div style={{ 
                                        display: 'flex', 
                                        alignItems: 'baseline', 
                                        borderBottom: '1.5px solid var(--border)', 
                                        paddingBottom: '1px',
                                        transition: 'border-color 0.15s'
                                      }}>
                                        <span style={{ fontSize: '10.5px', color: 'var(--text-success)', marginRight: '2px' }}>R</span>
                                        <input 
                                          type="number"
                                          step="0.01"
                                          value={retailPrice}
                                          onChange={e => handleUpdateSpecPrice(tag, 'customRetail', e.target.value)}
                                          style={{ 
                                            width: '100%',
                                            minWidth: 0,
                                            background: 'transparent', 
                                            border: 'none', 
                                            outline: 'none', 
                                            fontSize: '12px', 
                                            fontWeight: 700, 
                                            color: 'var(--text-success)',
                                            padding: 0
                                          }}
                                          onFocus={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--text-success)'}
                                          onBlur={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--border)'}
                                        />
                                      </div>
                                    </div>
                                  </div>

                                  {/* MARGIN & RESET FOOTER */}
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
                                    <span style={{ 
                                      fontSize: '10.5px', 
                                      fontWeight: 700, 
                                      padding: '2px 8px', 
                                      borderRadius: '4px',
                                      background: marginPct >= 30 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                                      color: marginPct >= 30 ? 'var(--text-success)' : 'var(--text-warning)'
                                    }}>
                                      {marginPct}% Margin
                                    </span>
                                    <button 
                                      className="btn btn-ghost btn-xs" 
                                      onClick={() => handleResetSpecPrices(tag)}
                                      title="Reset prices back to master catalog defaults"
                                      style={{ padding: '2px 6px', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px' }}
                                    >
                                      <RotateCcw size={11} /> Reset
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div style={{ 
                                padding: '24px 16px', 
                                textAlign: 'center', 
                                background: 'var(--bg-secondary)', 
                                borderRadius: '8px', 
                                border: '1px dashed var(--border)',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '8px'
                              }}>
                                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                  No product mapped for plan tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{tag}</strong>
                                </div>
                                <button 
                                  className="btn btn-primary btn-sm"
                                  onClick={() => openCatalogPicker(tag, 'product', 'All')}
                                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                                >
                                  <Search size={13} /> Select Fitting from Master Catalog
                                </button>
                              </div>
                            )}

                            {/* DYNAMIC ACCESSORIES SECTION */}
                            {product && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                    Dynamic Accessories & Drivers ({accessories.length})
                                  </span>
                                  <button 
                                    className="btn btn-ghost btn-xs"
                                    onClick={() => openCatalogPicker(tag, 'accessory', 'All')}
                                    style={{ fontSize: '11px', color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '3px' }}
                                  >
                                    <Plus size={12} /> Add Accessory
                                  </button>
                                </div>

                                {accessories.length === 0 ? (
                                  <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic', padding: '6px 10px', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
                                    No linked accessories. Click "+ Add Accessory" to include remote drivers, honeycombs, or mounts.
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    {accessories.map((acc, accIdx) => {
                                      const accUnits = acc.qtyPerFitting !== undefined 
                                        ? Math.max(1, parseInt(acc.qtyPerFitting, 10) || 1) 
                                        : (acc.ratio ? Math.max(1, Math.round(Number(acc.ratio))) : 1);
                                      const accTotalQty = tagInfo.totalQty * accUnits;
                                      const accCost = acc.customCost !== undefined ? acc.customCost : (acc.cost_price || 0);
                                      const accRetail = acc.customRetail !== undefined ? acc.customRetail : (acc.retail_price || 0);

                                      return (
                                        <div 
                                          key={acc.id || accIdx}
                                          style={{ 
                                            background: 'var(--bg-secondary)', 
                                            border: '1px solid var(--border)', 
                                            borderRadius: '6px', 
                                            padding: '8px 10px',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '6px'
                                          }}
                                        >
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flex: 1 }}>
                                              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-info)', fontFamily: 'monospace' }}>
                                                {acc.sku || acc.one_to_one_code || 'ACC'}
                                              </span>
                                              <span style={{ fontSize: '11.5px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {acc.name || acc.client_description}
                                              </span>
                                              {(() => {
                                                const avail = acc.stock_available !== undefined && acc.stock_available !== null
                                                  ? Number(acc.stock_available)
                                                  : (acc.stock_on_hand !== undefined && acc.stock_on_hand !== null
                                                      ? Number(acc.stock_on_hand)
                                                      : (acc.stock_level !== undefined ? Number(acc.stock_level) : (acc.product?.stock_available ?? acc.product?.stock_level ?? 0)));
                                                return (
                                                  <span 
                                                    title={`Available Stock: ${avail}`}
                                                    style={{ 
                                                      fontSize: '9.5px', 
                                                      fontWeight: 700, 
                                                      padding: '1px 5px', 
                                                      borderRadius: '3px', 
                                                      background: avail > 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)', 
                                                      color: avail > 0 ? 'var(--text-success)' : 'var(--text-warning)',
                                                      flexShrink: 0
                                                    }}
                                                  >
                                                    {avail} Avail
                                                  </span>
                                                );
                                              })()}
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <button 
                                                className="btn btn-ghost btn-xs" 
                                                onClick={() => handleInspectItem(acc, tag)}
                                                style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '2px', padding: '2px 6px' }}
                                                title="View accessory specifications"
                                              >
                                                <Eye size={11} /> Specs
                                              </button>
                                              <button 
                                                className="btn btn-ghost btn-xs" 
                                                onClick={() => handleRemoveAccessory(tag, accIdx)}
                                                style={{ color: 'var(--text-danger)', padding: '2px' }}
                                                title="Remove accessory"
                                              >
                                                <Trash2 size={12} />
                                              </button>
                                            </div>
                                          </div>

                                          {/* ACCESSORY RATIO & PRICING BAR */}
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '11px', borderTop: '1px dashed var(--border)', paddingTop: '6px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                              <span style={{ color: 'var(--text-secondary)' }}>Units per Fitting:</span>
                                              <input 
                                                type="number"
                                                min="1"
                                                value={accUnits}
                                                onChange={e => handleUpdateAccessoryQtyPerFitting(tag, accIdx, e.target.value)}
                                                style={{ width: '42px', height: '22px', textAlign: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', color: 'var(--text-primary)', fontWeight: 600 }}
                                              />
                                              <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)' }}>
                                                (Total: {accTotalQty})
                                              </span>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                              {/* ACC COST */}
                                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>Cost:</span>
                                                <div style={{ 
                                                  display: 'inline-flex', 
                                                  alignItems: 'baseline', 
                                                  borderBottom: '1.5px solid var(--border)', 
                                                  paddingBottom: '1px',
                                                  transition: 'border-color 0.15s'
                                                }}>
                                                  <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)' }}>R</span>
                                                  <input 
                                                    type="number"
                                                    step="0.01"
                                                    value={accCost}
                                                    onChange={e => handleUpdateAccessoryPrice(tag, accIdx, 'customCost', e.target.value)}
                                                    style={{ 
                                                      minWidth: '65px',
                                                      width: '75px', 
                                                      background: 'transparent', 
                                                      border: 'none', 
                                                      outline: 'none', 
                                                      fontSize: '11.5px', 
                                                      fontWeight: 600, 
                                                      color: 'var(--text-primary)',
                                                      padding: '0 2px'
                                                    }}
                                                    onFocus={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--text-info)'}
                                                    onBlur={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--border)'}
                                                  />
                                                </div>
                                              </div>

                                              {/* ACC RETAIL */}
                                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>Retail:</span>
                                                <div style={{ 
                                                  display: 'inline-flex', 
                                                  alignItems: 'baseline', 
                                                  borderBottom: '1.5px solid var(--border)', 
                                                  paddingBottom: '1px',
                                                  transition: 'border-color 0.15s'
                                                }}>
                                                  <span style={{ fontSize: '10.5px', color: 'var(--text-success)' }}>R</span>
                                                  <input 
                                                    type="number"
                                                    step="0.01"
                                                    value={accRetail}
                                                    onChange={e => handleUpdateAccessoryPrice(tag, accIdx, 'customRetail', e.target.value)}
                                                    style={{ 
                                                      minWidth: '70px',
                                                      width: '80px', 
                                                      background: 'transparent', 
                                                      border: 'none', 
                                                      outline: 'none', 
                                                      fontSize: '11.5px', 
                                                      fontWeight: 700, 
                                                      color: 'var(--text-success)',
                                                      padding: '0 2px'
                                                    }}
                                                    onFocus={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--text-success)'}
                                                    onBlur={e => e.target.parentElement.style.borderBottom = '1.5px solid var(--border)'}
                                                  />
                                                </div>
                                              </div>
                                            </div>
                                          </div>

                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}

                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
  );
}
