import React from 'react';
import { Eye, Plus, Trash2 } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';
import { API_BASE } from '../../api_config';

export default function TrackSystemBuilder({
  All, Linear, Profiles, bg, countUpRows, custom, driverCost, driverName, driverRetail, driverSku, drivers, existing, g, handleInspectItem, handleLinkCountUpRowToTrack, handleRemoveAccessory, handleRemoveProductFromSpec, handleRemoveTrackDriver, handleRemoveTrackRail, handleRemoveTrackSpot, handleUpdateAccessoryPrice, handleUpdateAccessoryQtyPerFitting, handleUpdateTagType, handleUpdateTrackDriver, handleUpdateTrackRail, handleUpdateTrackSpot, info, link, linkPickerTrackTag, margin, openCatalogPicker, product, railCost, railMeters, railRetail, rails, room, setLinkPickerTrackTag, specifications, text, total, totalQty, trackConfig, trackSystemTags, value,
}) {
  return (
                trackSystemTags.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '28px', marginBottom: '8px' }}>🛤️</div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>No Track Systems Found</div>
                    <div style={{ fontSize: '12px', marginTop: '6px', maxWidth: '480px', margin: '6px auto 0', lineHeight: 1.5 }}>
                      Track systems are automatically detected when CAD layers use the <code>0-TRACKS-*</code> prefix or plan tags start with <code>TRK</code> or <code>TRACK</code>. You can also switch any Point Fixture to Track System using the type dropdown.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))', gap: '16px' }}>
                    {trackSystemTags.map(tagInfo => {
                      const tag = tagInfo.tag;
                      const spec = specifications[tag];
                      const trackCfg = spec?.trackConfig || {};
                      const accessories = spec?.accessories || [];
                      const spots = trackCfg.spots || [];
                      const meters = tagInfo.totalMeters || tagInfo.totalQty || 3;
                      const cleanLen = Math.round(meters * 100) / 100;

                      const railsList = Array.isArray(trackCfg.rails)
                        ? trackCfg.rails
                        : (trackCfg.railProduct
                            ? [{
                                id: 'rail-legacy',
                                product: trackCfg.railProduct,
                                name: trackCfg.railName || trackCfg.railProduct.client_description || trackCfg.railProduct.name,
                                sku: trackCfg.railSku || trackCfg.railProduct.sku,
                                meters: trackCfg.railMeters !== undefined ? Number(trackCfg.railMeters) : cleanLen,
                                cost_price: trackCfg.railCost !== undefined ? Number(trackCfg.railCost) : Number(trackCfg.railProduct?.cost_price || 0),
                                retail_price: trackCfg.railRetail !== undefined ? Number(trackCfg.railRetail) : Number(trackCfg.railProduct?.retail_price || 0),
                                image_url: trackCfg.railProduct.image_url,
                              }]
                            : []);

                      const driversList = Array.isArray(trackCfg.drivers)
                        ? trackCfg.drivers
                        : (trackCfg.driverProduct
                            ? [{
                                id: 'drv-legacy',
                                product: trackCfg.driverProduct,
                                name: trackCfg.driverName || trackCfg.driverProduct.client_description || trackCfg.driverProduct.name,
                                sku: trackCfg.driverSku || trackCfg.driverProduct.sku,
                                qty: trackCfg.driverQty !== undefined ? Number(trackCfg.driverQty) : 1,
                                wattage: trackCfg.driverProduct.wattage || trackCfg.driverWattage,
                                cost_price: trackCfg.driverCost !== undefined ? Number(trackCfg.driverCost) : Number(trackCfg.driverProduct?.cost_price || 0),
                                retail_price: trackCfg.driverRetail !== undefined ? Number(trackCfg.driverRetail) : Number(trackCfg.driverProduct?.retail_price || 0),
                                image_url: trackCfg.driverProduct.image_url,
                              }]
                            : []);

                      let railsCost = 0;
                      let railsRetail = 0;
                      let totalSelectedRailMeters = 0;
                      railsList.forEach(rl => {
                        const m = Number(rl.meters !== undefined ? rl.meters : cleanLen) || 0;
                        totalSelectedRailMeters += m;
                        railsCost += m * Number(rl.cost_price || 0);
                        railsRetail += m * Number(rl.retail_price || 0);
                      });
                      totalSelectedRailMeters = Math.round(totalSelectedRailMeters * 100) / 100;
                      const railLengthMismatch = railsList.length > 0 && Math.abs(totalSelectedRailMeters - cleanLen) > 0.05;
                      const suggestTrackLayout = (targetM) => {
                        let rem = Math.round(Number(targetM || 0) * 100) / 100;
                        if (rem <= 0) return '';
                        const parts = [];
                        for (const size of [3, 2, 1]) {
                          const cnt = Math.floor((rem + 1e-6) / size);
                          if (cnt > 0) {
                            parts.push(`${cnt}× ${size}m`);
                            rem = Math.round((rem - cnt * size) * 100) / 100;
                          }
                        }
                        if (rem > 0.05) parts.push(`${rem}m custom`);
                        return parts.join(' + ');
                      };

                      let driversCost = 0;
                      let driversRetail = 0;
                      driversList.forEach(dr => {
                        const q = Math.max(1, parseInt(dr.qty, 10) || 1);
                        driversCost += q * Number(dr.cost_price || 0);
                        driversRetail += q * Number(dr.retail_price || 0);
                      });

                      let spotsCost = 0;
                      let spotsRetail = 0;
                      spots.forEach(sp => {
                        const q = Number(sp.qty || 1);
                        spotsCost += (q * Number(sp.cost_price || 0));
                        spotsRetail += (q * Number(sp.retail_price || 0));
                      });

                      let accsCost = 0;
                      let accsRetail = 0;
                      accessories.forEach(acc => {
                        const units = acc.qtyPerFitting !== undefined ? Math.max(1, parseInt(acc.qtyPerFitting, 10) || 1) : 1;
                        const c = acc.customCost !== undefined ? Number(acc.customCost) : Number(acc.cost_price || 0);
                        const r = acc.customRetail !== undefined ? Number(acc.customRetail) : Number(acc.retail_price || 0);
                        accsCost += (units * c);
                        accsRetail += (units * r);
                      });

                      const totalTrackCost = Math.round(railsCost + spotsCost + driversCost + accsCost);
                      const totalTrackRetail = Math.round(railsRetail + spotsRetail + driversRetail + accsRetail);
                      const marginPct = totalTrackRetail > 0 ? Math.round(((totalTrackRetail - totalTrackCost) / totalTrackRetail) * 100) : 0;

                      return (
                        <div 
                          key={tag}
                          style={{ 
                            background: 'var(--bg-primary)', 
                            border: (railsList.length > 0 || spots.length > 0) ? '1px solid var(--border)' : '1.5px dashed var(--border-warning, #f59e0b)', 
                            borderRadius: '10px', 
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                          }}
                        >
                          {/* BUILDER HEADER */}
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
                                🛤️ {tag}
                              </span>
                              <div>
                                <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                  {cleanLen}m total track system
                                </div>
                                <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                  Across {tagInfo.areasCount} room(s) & {tagInfo.floorsCount} floor(s) [{tagInfo.runs.length} run(s)]
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <select
                                value="track_system"
                                onChange={(e) => handleUpdateTagType(tag, e.target.value)}
                                className="select select-xs"
                                style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', height: '24px', background: 'var(--bg-primary)' }}
                              >
                                <option value="fixture">💡 Point Fixture</option>
                                <option value="linear_led">〰️ Linear LED</option>
                                <option value="track_system">🛤️ Track System</option>
                              </select>

                              <button 
                                className="btn btn-ghost btn-xs" 
                                onClick={() => handleRemoveProductFromSpec(tag)}
                                style={{ color: 'var(--text-danger)', fontSize: '11px' }}
                                title="Reset builder configuration"
                              >
                                Clear
                              </button>
                            </div>
                          </div>

                          {/* BUILDER CONTENT */}
                          <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            
                            {/* COMPONENT 1: TRACK RAILS */}
                            <div style={{ 
                              background: railLengthMismatch ? 'rgba(239, 68, 68, 0.05)' : 'var(--bg-secondary)', 
                              border: railLengthMismatch ? '1.5px solid #ef4444' : '1px solid var(--border)', 
                              borderRadius: '8px', 
                              padding: '12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '10px'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                                <span style={{ fontSize: '11px', fontWeight: 700, color: railLengthMismatch ? '#dc2626' : 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  1. Track Profiles & Rails ({railsList.length}) · {totalSelectedRailMeters}m / {cleanLen}m
                                </span>
                                <button
                                  className="btn btn-primary btn-xs"
                                  onClick={() => openCatalogPicker(tag, 'track_rail', 'Track')}
                                  style={{ fontSize: '11px' }}
                                >
                                  + Add Profile / Rail
                                </button>
                              </div>

                              {railLengthMismatch && (
                                <div style={{
                                  background: 'rgba(239, 68, 68, 0.1)',
                                  border: '1px solid rgba(239, 68, 68, 0.35)',
                                  borderRadius: '6px',
                                  padding: '7px 10px',
                                  fontSize: '11.5px',
                                  color: '#b91c1c',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '3px'
                                }}>
                                  <div style={{ fontWeight: 700 }}>
                                    ⚠️ Profile Length Mismatch: Selected {totalSelectedRailMeters}m vs Required {cleanLen}m (
                                    {totalSelectedRailMeters < cleanLen
                                      ? `${Math.round((cleanLen - totalSelectedRailMeters) * 100) / 100}m short`
                                      : `+${Math.round((totalSelectedRailMeters - cleanLen) * 100) / 100}m excess`}
                                    )
                                  </div>
                                  <div style={{ fontSize: '11px', color: '#7f1d1d' }}>
                                    💡 <strong>Suggested Layout ({cleanLen}m):</strong> Use {suggestTrackLayout(cleanLen)}
                                  </div>
                                </div>
                              )}

                              {railsList.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  {railsList.map((rail) => {
                                    const rProd = rail.product || {};
                                    const rMeters = rail.meters !== undefined ? Number(rail.meters) : cleanLen;
                                    const rCost = rail.cost_price !== undefined ? Number(rail.cost_price) : Number(rProd.cost_price || 0);
                                    const rRetail = rail.retail_price !== undefined ? Number(rail.retail_price) : Number(rProd.retail_price || 0);
                                    const avail = rProd.stock_available !== undefined && rProd.stock_available !== null
                                      ? Number(rProd.stock_available)
                                      : (rProd.stock_on_hand !== undefined && rProd.stock_on_hand !== null
                                          ? Number(rProd.stock_on_hand)
                                          : (rProd.stock_level !== undefined ? Number(rProd.stock_level) : 0));
                                    return (
                                      <div
                                        key={rail.id}
                                        style={{
                                          background: 'var(--bg-primary)',
                                          border: '1px solid var(--border)',
                                          borderRadius: '6px',
                                          padding: '10px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '8px'
                                        }}
                                      >
                                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                          <div
                                            style={{
                                              width: '48px',
                                              height: '48px',
                                              borderRadius: '6px',
                                              background: 'var(--bg-secondary)',
                                              border: '1px solid var(--border)',
                                              overflow: 'hidden',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              flexShrink: 0,
                                              cursor: 'pointer'
                                            }}
                                            onClick={() => handleInspectItem(rProd, tag)}
                                            title="Click to view full specs"
                                          >
                                            {(rail.image_url || rProd.image_url) ? (
                                              <img
                                                src={(rail.image_url || rProd.image_url).startsWith('http') ? (rail.image_url || rProd.image_url) : `${API_BASE}${rail.image_url || rProd.image_url}`}
                                                alt="rail"
                                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                              />
                                            ) : (
                                              <span style={{ fontSize: '18px', opacity: 0.5 }}>🛤️</span>
                                            )}
                                          </div>

                                          <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                              <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '12px' }}>
                                                {rail.sku || rProd.sku || rProd.one_to_one_code}
                                              </span>
                                              {rProd.brand && (
                                                <span style={{ fontSize: '10px', background: 'var(--bg-secondary)', padding: '1px 6px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                                  {rProd.brand}
                                                </span>
                                              )}
                                            </div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-primary)', marginTop: '2px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                              {rail.name || rProd.client_description || rProd.name}
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px', fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '3px', flexWrap: 'wrap' }}>
                                              {rProd.color && <span>Finish: {rProd.color}</span>}
                                              <span>📏 Track Rail</span>
                                            </div>
                                          </div>

                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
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
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                              <button
                                                className="btn btn-ghost btn-xs"
                                                onClick={() => handleInspectItem(rProd, tag)}
                                                style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '2px' }}
                                              >
                                                <Eye size={11} /> Specs
                                              </button>
                                              <button
                                                className="btn btn-ghost btn-xs"
                                                onClick={() => handleRemoveTrackRail(tag, rail.id)}
                                                style={{ color: 'var(--text-danger)', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '2px' }}
                                                title="Remove rail"
                                              >
                                                <Trash2 size={11} />
                                              </button>
                                            </div>
                                          </div>
                                        </div>

                                        <div style={{
                                          borderTop: '1px solid var(--border)',
                                          paddingTop: '8px',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                          flexWrap: 'wrap',
                                          gap: '8px'
                                        }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Qty:</span>
                                              <input
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={rail.qty !== undefined ? rail.qty : 1}
                                                onChange={e => handleUpdateTrackRail(tag, rail.id, 'qty', Math.max(1, parseInt(e.target.value, 10) || 1))}
                                                style={{ width: '42px', height: '22px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                              />
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>× Piece:</span>
                                              <input
                                                type="number"
                                                step="0.1"
                                                value={rail.pieceLength !== undefined ? rail.pieceLength : rMeters}
                                                onChange={e => handleUpdateTrackRail(tag, rail.id, 'pieceLength', parseFloat(e.target.value) || 0)}
                                                style={{ width: '50px', height: '22px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                              />
                                              <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)' }}>m = <strong>{rMeters}m</strong></span>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Cost/m:</span>
                                              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>R</span>
                                              <input
                                                type="number"
                                                step="0.01"
                                                value={rCost}
                                                onChange={e => handleUpdateTrackRail(tag, rail.id, 'cost_price', parseFloat(e.target.value) || 0)}
                                                style={{ width: '70px', height: '22px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                              />
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Retail/m:</span>
                                              <span style={{ fontSize: '11px', color: 'var(--text-success)' }}>R</span>
                                              <input
                                                type="number"
                                                step="0.01"
                                                value={rRetail}
                                                onChange={e => handleUpdateTrackRail(tag, rail.id, 'retail_price', parseFloat(e.target.value) || 0)}
                                                style={{ width: '75px', height: '22px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 700, color: 'var(--text-success)' }}
                                              />
                                            </div>
                                          </div>

                                          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                            Total: <span style={{ color: 'var(--text-info)' }}>R {formatNum2(rMeters * rRetail)}</span>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center', padding: '10px' }}>
                                  No track profile selected yet. Click "+ Add Profile / Rail" to add one or more profiles (e.g. 2m + 3m).
                                </div>
                              )}
                            </div>

                            {/* COMPONENT 2: TRACK SPOTLIGHTS & LUMINAIRES */}
                            <div style={{ 
                              background: 'var(--bg-secondary)', 
                              border: '1px solid var(--border)', 
                              borderRadius: '8px', 
                              padding: '12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '10px'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  2. Mounted Luminaires & Track Heads ({spots.length})
                                </span>
                                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                  <button
                                    className="btn btn-secondary btn-xs"
                                    onClick={() => openCatalogPicker(tag, 'track_spot', 'All')}
                                    style={{ fontSize: '11px' }}
                                  >
                                    + Add Luminaire
                                  </button>
                                  <button
                                    className="btn btn-xs"
                                    onClick={() => setLinkPickerTrackTag(prev => prev === tag ? null : tag)}
                                    style={{
                                      fontSize: '11px',
                                      background: linkPickerTrackTag === tag ? '#185fa5' : 'var(--bg-primary)',
                                      color: linkPickerTrackTag === tag ? '#fff' : '#185fa5',
                                      border: '1px solid #185fa5',
                                      fontWeight: 600,
                                    }}
                                    title="Link an existing Count-Up fitting row (e.g. SP) directly onto this track"
                                  >
                                    🔗 + Link from Count-Up
                                  </button>
                                </div>
                              </div>

                              {linkPickerTrackTag === tag && (() => {
                                const linkableRows = countUpRows.filter(r => !r.linkedToTag && r.tag && r.tag.trim().toUpperCase() !== tag.toUpperCase() && (Number(r.qty) > 0 || Number(r.length) > 0));
                                return (
                                  <div style={{
                                    background: 'rgba(24, 95, 165, 0.06)',
                                    border: '1px solid rgba(24, 95, 165, 0.25)',
                                    borderRadius: '6px',
                                    padding: '8px 10px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '6px'
                                  }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#185fa5' }}>
                                        Select Count-Up rows to mount onto {tag} (they stay visible in Count-Up as 🔗 Linked):
                                      </span>
                                      <button
                                        className="btn btn-ghost btn-xs"
                                        onClick={() => setLinkPickerTrackTag(null)}
                                        style={{ fontSize: '11px' }}
                                      >
                                        Done
                                      </button>
                                    </div>
                                    {linkableRows.length === 0 ? (
                                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                                        No unlinked Count-Up rows available to link.
                                      </div>
                                    ) : (
                                      <div style={{ maxHeight: '160px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        {linkableRows.map(r => (
                                          <div
                                            key={r.id}
                                            style={{
                                              display: 'flex',
                                              justifyContent: 'space-between',
                                              alignItems: 'center',
                                              background: 'var(--bg-primary)',
                                              border: '1px solid var(--border)',
                                              borderRadius: '4px',
                                              padding: '4px 8px',
                                              fontSize: '11px'
                                            }}
                                          >
                                            <span>
                                              <strong style={{ fontFamily: 'monospace', color: '#185fa5' }}>{r.tag}</strong>
                                              {' · '}
                                              {r.floor || 'Unassigned'} → {r.area || 'General'}
                                              {' · '}
                                              <span style={{ fontWeight: 600 }}>Qty: {r.qty || 1}</span>
                                              {r.notes ? <span style={{ color: 'var(--text-tertiary)' }}> ({r.notes})</span> : null}
                                            </span>
                                            <button
                                              className="btn btn-primary btn-xs"
                                              onClick={() => handleLinkCountUpRowToTrack(tag, r)}
                                              style={{ fontSize: '10.5px', padding: '2px 8px' }}
                                            >
                                              Link
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}

                              {spots.length === 0 ? (
                                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center', padding: '8px' }}>
                                  No luminaires mounted to this track yet. Click "+ Add Luminaire" or "🔗 + Link from Count-Up".
                                </div>                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  {spots.map(sp => (
                                    <div 
                                      key={sp.id}
                                      style={{ 
                                        background: 'var(--bg-primary)', 
                                        border: '1px solid var(--border)', 
                                        borderRadius: '6px', 
                                        padding: '10px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '8px'
                                      }}
                                    >
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                                          <div 
                                            style={{ 
                                              width: '44px', 
                                              height: '44px', 
                                              borderRadius: '4px', 
                                              background: 'var(--bg-secondary)', 
                                              border: '1px solid var(--border)', 
                                              overflow: 'hidden', 
                                              display: 'flex', 
                                              alignItems: 'center', 
                                              justifyContent: 'center', 
                                              flexShrink: 0,
                                              cursor: 'pointer'
                                            }}
                                            onClick={() => handleInspectItem(sp.product || sp, tag)}
                                            title="Click to view full specs"
                                          >
                                            {sp.image_url || sp.product?.image_url ? (
                                              <img 
                                                src={(sp.image_url || sp.product?.image_url).startsWith('http') ? (sp.image_url || sp.product?.image_url) : `${API_BASE}${sp.image_url || sp.product?.image_url}`} 
                                                alt="spot" 
                                                style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                                              />
                                            ) : (
                                              <span style={{ fontSize: '14px' }}>💡</span>
                                            )}
                                          </div>
                                          <div style={{ minWidth: 0, flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                              <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-info)', fontFamily: 'monospace' }}>
                                                {sp.sku || sp.product?.sku}
                                              </span>
                                              {sp.product?.brand && (
                                                <span style={{ fontSize: '10px', background: 'var(--bg-secondary)', padding: '1px 6px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                                  {sp.product.brand}
                                                </span>
                                              )}
                                              {(() => {
                                                const p = sp.product || sp;
                                                const avail = p.stock_available !== undefined && p.stock_available !== null
                                                  ? Number(p.stock_available)
                                                  : (p.stock_on_hand !== undefined && p.stock_on_hand !== null
                                                      ? Number(p.stock_on_hand)
                                                      : (p.stock_level !== undefined ? Number(p.stock_level) : 0));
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
                                                      whiteSpace: 'nowrap'
                                                    }}
                                                  >
                                                    {avail} Avail
                                                  </span>
                                                );
                                              })()}
                                            </div>
                                            <div style={{ fontSize: '11.5px', color: 'var(--text-primary)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                              {sp.name || sp.product?.client_description || sp.product?.name}
                                            </div>
                                            <div style={{ display: 'flex', gap: '6px', fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px', flexWrap: 'wrap' }}>
                                              {(sp.product?.wattage || sp.wattage) && <span>⚡ {sp.product?.wattage || sp.wattage}W</span>}
                                              {(sp.product?.color_temperature || sp.cct) && <span>🌡️ {sp.product?.color_temperature || sp.cct}</span>}
                                              {(sp.product?.beam_angle || sp.beamAngle) && <span>📐 {sp.product?.beam_angle || sp.beamAngle}</span>}
                                              {sp.product?.cri && <span>CRI {sp.product?.cri}</span>}
                                            </div>
                                          </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                          <button 
                                            className="btn btn-ghost btn-xs" 
                                            onClick={() => handleInspectItem(sp.product || sp, tag)}
                                            style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '2px', padding: '2px 6px' }}
                                            title="View spotlight specifications"
                                          >
                                            <Eye size={11} /> Specs
                                          </button>
                                          <button 
                                            className="btn btn-ghost btn-xs" 
                                            onClick={() => handleRemoveTrackSpot(tag, sp.id)}
                                            style={{ padding: '2px', color: 'var(--text-danger)' }}
                                            title="Remove spotlight"
                                          >
                                            <Trash2 size={12} />
                                          </button>
                                        </div>
                                      </div>

                                      {/* SPOT QTY & PRICING BAR */}
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '11px', borderTop: '1px dashed var(--border)', paddingTop: '6px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                          <span style={{ color: 'var(--text-secondary)' }}>Qty:</span>
                                          <input 
                                            type="number" 
                                            min="1" 
                                            value={sp.qty || 1} 
                                            onChange={e => handleUpdateTrackSpot(tag, sp.id, 'qty', Math.max(1, parseInt(e.target.value, 10) || 1))}
                                            style={{ width: '42px', height: '22px', padding: '1px 3px', fontSize: '11px', textAlign: 'center', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 600 }}
                                          />
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>Cost:</span>
                                            <span style={{ color: 'var(--text-tertiary)' }}>R</span>
                                            <input 
                                              type="number" 
                                              step="0.01" 
                                              value={sp.cost_price || 0} 
                                              onChange={e => handleUpdateTrackSpot(tag, sp.id, 'cost_price', parseFloat(e.target.value) || 0)}
                                              style={{ width: '55px', height: '22px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', textAlign: 'center', fontSize: '11px', color: 'var(--text-primary)' }}
                                            />
                                          </div>

                                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>Retail:</span>
                                            <span style={{ color: 'var(--text-success)' }}>R</span>
                                            <input 
                                              type="number" 
                                              step="0.01" 
                                              value={sp.retail_price || 0} 
                                              onChange={e => handleUpdateTrackSpot(tag, sp.id, 'retail_price', parseFloat(e.target.value) || 0)}
                                              style={{ width: '60px', height: '22px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--text-success)', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: 'var(--text-success)' }}
                                            />
                                          </div>

                                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                            Total: <span style={{ color: 'var(--text-info)' }}>R {formatNum2((sp.qty || 1) * (sp.retail_price || 0))}</span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* COMPONENT 3: TRACK POWER SUPPLY / DRIVER */}
                            <div style={{ 
                              background: 'var(--bg-secondary)', 
                              border: '1px solid var(--border)', 
                              borderRadius: '8px', 
                              padding: '12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '10px'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  3. Track Power Supplies & Drivers ({driversList.length})
                                </span>
                                <button
                                  className="btn btn-primary btn-xs"
                                  onClick={() => openCatalogPicker(tag, 'track_driver', 'Accessory')}
                                  style={{ fontSize: '11px' }}
                                >
                                  + Add Driver
                                </button>
                              </div>

                              {driversList.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  {driversList.map((drv) => {
                                    const dProd = drv.product || {};
                                    const dQty = drv.qty !== undefined ? Math.max(1, parseInt(drv.qty, 10) || 1) : 1;
                                    const dCost = drv.cost_price !== undefined ? Number(drv.cost_price) : Number(dProd.cost_price || 0);
                                    const dRetail = drv.retail_price !== undefined ? Number(drv.retail_price) : Number(dProd.retail_price || 0);
                                    const avail = dProd.stock_available !== undefined && dProd.stock_available !== null
                                      ? Number(dProd.stock_available)
                                      : (dProd.stock_on_hand !== undefined && dProd.stock_on_hand !== null
                                          ? Number(dProd.stock_on_hand)
                                          : (dProd.stock_level !== undefined ? Number(dProd.stock_level) : 0));
                                    return (
                                      <div
                                        key={drv.id}
                                        style={{
                                          background: 'var(--bg-primary)',
                                          border: '1px solid var(--border)',
                                          borderRadius: '6px',
                                          padding: '10px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '8px'
                                        }}
                                      >
                                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                          <div
                                            style={{
                                              width: '48px',
                                              height: '48px',
                                              borderRadius: '6px',
                                              background: 'var(--bg-secondary)',
                                              border: '1px solid var(--border)',
                                              overflow: 'hidden',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              flexShrink: 0,
                                              cursor: 'pointer'
                                            }}
                                            onClick={() => handleInspectItem(dProd, tag)}
                                            title="Click to view full specs"
                                          >
                                            {(drv.image_url || dProd.image_url) ? (
                                              <img
                                                src={(drv.image_url || dProd.image_url).startsWith('http') ? (drv.image_url || dProd.image_url) : `${API_BASE}${drv.image_url || dProd.image_url}`}
                                                alt="driver"
                                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                              />
                                            ) : (
                                              <span style={{ fontSize: '18px', opacity: 0.5 }}>⚡</span>
                                            )}
                                          </div>

                                          <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                              <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '12px' }}>
                                                {drv.sku || dProd.sku || dProd.one_to_one_code}
                                              </span>
                                              {dProd.brand && (
                                                <span style={{ fontSize: '10px', background: 'var(--bg-secondary)', padding: '1px 6px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                                  {dProd.brand}
                                                </span>
                                              )}
                                            </div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-primary)', marginTop: '2px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                              {drv.name || dProd.client_description || dProd.name}
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px', fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '3px', flexWrap: 'wrap' }}>
                                              {(dProd.wattage || drv.wattage) && <span>⚡ {dProd.wattage || drv.wattage}W</span>}
                                              <span>🔌 Power Supply</span>
                                              {dProd.dimming_protocol && <span>🎛️ {dProd.dimming_protocol}</span>}
                                            </div>
                                          </div>

                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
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
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                              <button
                                                className="btn btn-ghost btn-xs"
                                                onClick={() => handleInspectItem(dProd, tag)}
                                                style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '2px' }}
                                              >
                                                <Eye size={11} /> Specs
                                              </button>
                                              <button
                                                className="btn btn-ghost btn-xs"
                                                onClick={() => handleRemoveTrackDriver(tag, drv.id)}
                                                style={{ color: 'var(--text-danger)', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '2px' }}
                                                title="Remove driver"
                                              >
                                                <Trash2 size={11} />
                                              </button>
                                            </div>
                                          </div>
                                        </div>

                                        <div style={{
                                          borderTop: '1px solid var(--border)',
                                          paddingTop: '8px',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                          flexWrap: 'wrap',
                                          gap: '8px'
                                        }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Qty:</span>
                                              <input
                                                type="number"
                                                min="1"
                                                value={dQty}
                                                onChange={e => handleUpdateTrackDriver(tag, drv.id, 'qty', Math.max(1, parseInt(e.target.value, 10) || 1))}
                                                style={{ width: '45px', height: '22px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                              />
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Cost:</span>
                                              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>R</span>
                                              <input
                                                type="number"
                                                step="0.01"
                                                value={dCost}
                                                onChange={e => handleUpdateTrackDriver(tag, drv.id, 'cost_price', parseFloat(e.target.value) || 0)}
                                                style={{ width: '70px', height: '22px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                              />
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Retail:</span>
                                              <span style={{ fontSize: '11px', color: 'var(--text-success)' }}>R</span>
                                              <input
                                                type="number"
                                                step="0.01"
                                                value={dRetail}
                                                onChange={e => handleUpdateTrackDriver(tag, drv.id, 'retail_price', parseFloat(e.target.value) || 0)}
                                                style={{ width: '75px', height: '22px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 700, color: 'var(--text-success)' }}
                                              />
                                            </div>
                                          </div>

                                          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                            Total: <span style={{ color: 'var(--text-info)' }}>R {formatNum2(dQty * dRetail)}</span>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center', padding: '10px' }}>
                                  No driver selected yet. Click "+ Add Driver" to choose from master catalog.
                                </div>
                              )}
                            </div>

                            {/* DYNAMIC ACCESSORIES SECTION */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  Dynamic Accessories & Hardware ({accessories.length})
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
                                  No linked accessories. Click "+ Add Accessory" to include joiners, live feeds, dead ends, or suspension kits.
                                </div>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  {accessories.map((acc, accIdx) => {
                                    const accUnits = acc.qtyPerFitting !== undefined 
                                      ? Math.max(1, parseInt(acc.qtyPerFitting, 10) || 1) 
                                      : (acc.ratio ? Math.max(1, Math.round(Number(acc.ratio))) : 1);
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

                                        {/* ACCESSORY UNITS & PRICING BAR */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '11px', borderTop: '1px dashed var(--border)', paddingTop: '6px' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>Units per System:</span>
                                            <input 
                                              type="number"
                                              min="1"
                                              value={accUnits}
                                              onChange={e => handleUpdateAccessoryQtyPerFitting(tag, accIdx, e.target.value)}
                                              style={{ width: '42px', height: '22px', textAlign: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', color: 'var(--text-primary)', fontWeight: 600 }}
                                            />
                                          </div>

                                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ color: 'var(--text-secondary)' }}>Cost:</span>
                                              <span style={{ color: 'var(--text-tertiary)' }}>R</span>
                                              <input 
                                                type="number"
                                                step="0.01"
                                                value={accCost}
                                                onChange={e => handleUpdateAccessoryPrice(tag, accIdx, 'customCost', e.target.value)}
                                                style={{ width: '55px', height: '22px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', textAlign: 'center', fontSize: '11px', color: 'var(--text-primary)' }}
                                              />
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ color: 'var(--text-secondary)' }}>Retail:</span>
                                              <span style={{ color: 'var(--text-success)' }}>R</span>
                                              <input 
                                                type="number"
                                                step="0.01"
                                                value={accRetail}
                                                onChange={e => handleUpdateAccessoryPrice(tag, accIdx, 'customRetail', e.target.value)}
                                                style={{ width: '60px', height: '22px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--text-success)', textAlign: 'center', fontSize: '11px', fontWeight: 700, color: 'var(--text-success)' }}
                                              />
                                            </div>

                                            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                              Total: <span style={{ color: 'var(--text-info)' }}>R {formatNum2(accUnits * accRetail)}</span>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {/* FINANCIALS SUMMARY FOOTER */}
                            <div style={{ 
                              background: 'var(--bg-secondary)', 
                              borderTop: '1px solid var(--border)', 
                              margin: '0 -14px -14px -14px', 
                              padding: '10px 14px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center'
                            }}>
                              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                Est. Track System Cost: <strong style={{ color: 'var(--text-primary)' }}>R {formatNum2(totalTrackCost)}</strong>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '10px', background: marginPct >= 30 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', color: marginPct >= 30 ? 'var(--text-success)' : 'var(--text-warning)', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                  {marginPct}% Margin
                                </span>
                                <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-success)' }}>
                                  R {formatNum2(totalTrackRetail)}
                                </div>
                              </div>
                            </div>

                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
  );
}
