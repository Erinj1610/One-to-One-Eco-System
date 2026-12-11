import React from 'react';
import { Eye, Plus, Trash2, Zap } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';
import { API_BASE } from '../../api_config';

export default function LinearLedBuilder({
  All, Linear, Master, bg, cost, driverCost, driverName, driverPricing, driverRetail, driverSku, drivers, handleClearLedComponent, handleInspectItem, handleRemoveAccessory, handleRemoveProductFromSpec, handleUpdateAccessoryPrice, handleUpdateAccessoryQtyPerFitting, handleUpdateLedConfig, handleUpdateLedDriverPrice, handleUpdateTagType, info, ledConfig, linearLedTags, margin, openCatalogPicker, product, profileName, profileSku, retail, room, setActiveLedRunConfigTag, specifications, stripName, stripSku, text, total, totalQty, units, value,
}) {
  return (
                linearLedTags.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '28px', marginBottom: '8px' }}>〰️</div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>No Linear LED Runs Found</div>
                    <div style={{ fontSize: '12px', marginTop: '6px', maxWidth: '480px', margin: '6px auto 0', lineHeight: 1.5 }}>
                      Linear LED strips are automatically detected when CAD layers use the <code>0-LEDS-*</code> prefix, plan tags start with <code>L-</code> or <code>LED</code>, or units are in meters (<code>m</code>). You can also switch any Point Fixture to Linear LED using the type dropdown.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))', gap: '16px' }}>
                    {linearLedTags.map(tagInfo => {
                      const tag = tagInfo.tag;
                      const spec = specifications[tag];
                      const ledCfg = spec?.ledConfig || {};
                      const runOverrides = ledCfg.runOverrides || {};
                      const accessories = spec?.accessories || [];
                      const meters = tagInfo.totalMeters || tagInfo.totalQty || 3;
                      const cleanLen = Math.round(meters * 100) / 100;
                      const runs = tagInfo.runs || [];

                      const profileMeters = ledCfg.profileMeters !== undefined ? Number(ledCfg.profileMeters) : cleanLen;
                      const profileCost = ledCfg.profileCost !== undefined ? Number(ledCfg.profileCost) : Number(ledCfg.profileProduct?.cost_price || 0);
                      const profileRetail = ledCfg.profileRetail !== undefined ? Number(ledCfg.profileRetail) : Number(ledCfg.profileProduct?.retail_price || 0);

                      const stripMeters = ledCfg.stripMeters !== undefined ? Number(ledCfg.stripMeters) : cleanLen;
                      const stripCost = ledCfg.stripCost !== undefined ? Number(ledCfg.stripCost) : Number(ledCfg.stripProduct?.cost_price || 0);
                      const stripRetail = ledCfg.stripRetail !== undefined ? Number(ledCfg.stripRetail) : Number(ledCfg.stripProduct?.retail_price || 0);

                      // Distinct drivers across all runs of this LED code
                      const driverMap = new Map();
                      runs.forEach(run => {
                        const runOv = runOverrides[run.id] || {};
                        const drvProd = runOv.driverProduct || ledCfg.driverProduct;
                        const runDrvQty = runOv.driverQty !== undefined ? Number(runOv.driverQty) : 1;
                        const key = runOv.driverSku || (drvProd ? (drvProd.sku || drvProd.one_to_one_code || drvProd.id) : (ledCfg.driverSku || 'default-driver'));
                        
                        if (!driverMap.has(key)) {
                          const overridePricing = ledCfg.driverPricing?.[key] || {};
                          const baseCost = overridePricing.cost !== undefined
                            ? Number(overridePricing.cost)
                            : (runOv.driverCost !== undefined 
                                ? Number(runOv.driverCost) 
                                : (drvProd?.cost_price !== undefined ? Number(drvProd.cost_price) : (ledCfg.driverCost !== undefined ? Number(ledCfg.driverCost) : 180)));
                          const baseRetail = overridePricing.retail !== undefined
                            ? Number(overridePricing.retail)
                            : (runOv.driverRetail !== undefined 
                                ? Number(runOv.driverRetail) 
                                : (drvProd?.retail_price !== undefined ? Number(drvProd.retail_price) : (ledCfg.driverRetail !== undefined ? Number(ledCfg.driverRetail) : 350)));

                          driverMap.set(key, {
                            key,
                            product: drvProd,
                            sku: runOv.driverSku || (drvProd ? drvProd.sku : null) || ledCfg.driverSku || key,
                            name: runOv.driverName || (drvProd ? (drvProd.client_description || drvProd.name) : null) || ledCfg.driverName || '24V Constant Voltage Driver',
                            wattage: runOv.driverWattage || drvProd?.wattage || ledCfg.driverWattage,
                            totalQty: 0,
                            cost: baseCost,
                            retail: baseRetail
                          });
                        }
                        const entry = driverMap.get(key);
                        entry.totalQty += runDrvQty;
                      });

                      // If no runs or no overrides, ensure default master driver exists in driverMap if selected
                      if (driverMap.size === 0 && ledCfg.driverProduct) {
                        const masterKey = ledCfg.driverSku || ledCfg.driverProduct.sku || 'default-driver';
                        driverMap.set(masterKey, {
                          key: masterKey,
                          product: ledCfg.driverProduct,
                          sku: masterKey,
                          name: ledCfg.driverName || ledCfg.driverProduct.client_description || ledCfg.driverProduct.name,
                          wattage: ledCfg.driverWattage || ledCfg.driverProduct.wattage,
                          totalQty: ledCfg.driverQty !== undefined ? Number(ledCfg.driverQty) : 1,
                          cost: ledCfg.driverCost !== undefined ? Number(ledCfg.driverCost) : Number(ledCfg.driverProduct.cost_price || 180),
                          retail: ledCfg.driverRetail !== undefined ? Number(ledCfg.driverRetail) : Number(ledCfg.driverProduct.retail_price || 350)
                        });
                      }

                      const distinctDrivers = Array.from(driverMap.values());
                      const totalDriversCost = distinctDrivers.reduce((sum, d) => sum + (d.totalQty * d.cost), 0);
                      const totalDriversRetail = distinctDrivers.reduce((sum, d) => sum + (d.totalQty * d.retail), 0);

                      // Accessories totals (aggregating across runs, factoring in per-run overrides if set)
                      let accsCost = 0;
                      let accsRetail = 0;
                      accessories.forEach((acc, aIdx) => {
                        const accKey = acc.id || acc.sku || aIdx;
                        const defaultUnits = acc.qtyPerFitting !== undefined ? Math.max(0, parseInt(acc.qtyPerFitting, 10) || 0) : 1;
                        const c = acc.customCost !== undefined ? Number(acc.customCost) : Number(acc.cost_price || 0);
                        const r = acc.customRetail !== undefined ? Number(acc.customRetail) : Number(acc.retail_price || 0);
                        
                        let totalAccQty = 0;
                        if (runs.length > 0) {
                          runs.forEach(run => {
                            const runOv = runOverrides[run.id] || {};
                            const runQty = runOv.accessories && runOv.accessories[accKey] !== undefined
                              ? Number(runOv.accessories[accKey])
                              : defaultUnits;
                            totalAccQty += runQty;
                          });
                        } else {
                          totalAccQty = defaultUnits;
                        }

                        accsCost += (totalAccQty * c);
                        accsRetail += (totalAccQty * r);
                      });

                      const totalRunCost = roundCents((profileMeters * profileCost) + (stripMeters * stripCost) + totalDriversCost + accsCost);
                      const totalRunRetail = roundCents((profileMeters * profileRetail) + (stripMeters * stripRetail) + totalDriversRetail + accsRetail);
                      const marginPct = totalRunRetail > 0 ? Math.round(((totalRunRetail - totalRunCost) / totalRunRetail) * 100) : 0;

                      return (
                        <div 
                          key={tag}
                          style={{ 
                            background: 'var(--bg-primary)', 
                            border: (ledCfg.profileProduct || ledCfg.stripProduct) ? '1px solid var(--border)' : '1.5px dashed var(--border-warning, #f59e0b)', 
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
                                〰️ {tag}
                              </span>
                              <div>
                                <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                  {cleanLen}m total linear run
                                </div>
                                <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                  Across {tagInfo.areasCount} room(s) & {tagInfo.floorsCount} floor(s) [{tagInfo.runs.length} run(s)]
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                type="button"
                                className="btn btn-xs"
                                onClick={() => setActiveLedRunConfigTag(tag)}
                                style={{
                                  background: 'rgba(59, 130, 246, 0.15)',
                                  color: 'var(--text-info)',
                                  borderColor: 'rgba(59, 130, 246, 0.3)',
                                  fontWeight: 700,
                                  fontSize: '11px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '2px 8px'
                                }}
                                title="Configure individual room run lengths, drivers, mounting clips and hardware"
                              >
                                <Zap size={11} /> Configure Runs ({tagInfo.runs.length})
                              </button>

                              <select
                                value="linear_led"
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
                            
                            {/* COMPONENT 1: PROFILE / EXTRUSION */}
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
                                  1. Aluminium Profile Extrusion
                                </span>
                                {!ledCfg.profileProduct && (
                                  <button 
                                    className="btn btn-primary btn-xs"
                                    onClick={() => openCatalogPicker(tag, 'led_profile', 'Linear')}
                                    style={{ fontSize: '11px' }}
                                  >
                                    + Select Profile
                                  </button>
                                )}
                              </div>

                              {ledCfg.profileProduct ? (
                                <>
                                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                    <div 
                                      style={{ 
                                        width: '56px', 
                                        height: '56px', 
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
                                      onClick={() => handleInspectItem(ledCfg.profileProduct, tag)}
                                      title="Click to view full specs"
                                    >
                                      {ledCfg.profileProduct.image_url ? (
                                        <img 
                                          src={ledCfg.profileProduct.image_url.startsWith('http') ? ledCfg.profileProduct.image_url : `${API_BASE}${ledCfg.profileProduct.image_url}`} 
                                          alt="profile" 
                                          style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                                        />
                                      ) : (
                                        <span style={{ fontSize: '18px', opacity: 0.5 }}>📐</span>
                                      )}
                                    </div>

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '12.5px' }}>
                                          {ledCfg.profileSku || ledCfg.profileProduct.sku || ledCfg.profileProduct.one_to_one_code}
                                        </span>
                                        {ledCfg.profileProduct.brand && (
                                          <span style={{ fontSize: '10px', background: 'var(--bg-primary)', padding: '1px 6px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                            {ledCfg.profileProduct.brand}
                                          </span>
                                        )}
                                      </div>
                                      <div style={{ fontSize: '12px', color: 'var(--text-primary)', marginTop: '2px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {ledCfg.profileName || ledCfg.profileProduct.client_description || ledCfg.profileProduct.name}
                                      </div>
                                      <div style={{ display: 'flex', gap: '8px', fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '3px', flexWrap: 'wrap' }}>
                                        {ledCfg.profileProduct.cutout && <span>Cutout: {ledCfg.profileProduct.cutout}</span>}
                                        {ledCfg.profileProduct.color && <span>Finish: {ledCfg.profileProduct.color}</span>}
                                        <span>📏 Extrusion</span>
                                      </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
                                      {(() => {
                                        const avail = ledCfg.profileProduct.stock_available !== undefined && ledCfg.profileProduct.stock_available !== null
                                          ? Number(ledCfg.profileProduct.stock_available)
                                          : (ledCfg.profileProduct.stock_on_hand !== undefined && ledCfg.profileProduct.stock_on_hand !== null
                                              ? Number(ledCfg.profileProduct.stock_on_hand)
                                              : (ledCfg.profileProduct.stock_level !== undefined ? Number(ledCfg.profileProduct.stock_level) : 0));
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
                                        onClick={() => openCatalogPicker(tag, 'led_profile', 'Linear')}
                                        style={{ fontSize: '11px', width: '100%' }}
                                      >
                                        Change
                                      </button>
                                      <button 
                                        className="btn btn-ghost btn-xs"
                                        onClick={() => handleInspectItem(ledCfg.profileProduct, tag)}
                                        style={{ fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px', width: '100%' }}
                                      >
                                        <Eye size={11} /> Specs
                                      </button>
                                      <button 
                                        className="btn btn-ghost btn-xs"
                                        onClick={() => handleClearLedComponent(tag, 'profile')}
                                        style={{ color: 'var(--text-danger)', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px', width: '100%' }}
                                        title="Clear profile"
                                      >
                                        <Trash2 size={11} /> Clear
                                      </button>
                                    </div>
                                  </div>

                                  {/* EDITABLE PROFILE METERS & PRICING BAR */}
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
                                        <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Run Meters:</span>
                                        <input 
                                          type="number" 
                                          step="0.1" 
                                          value={profileMeters} 
                                          onChange={e => handleUpdateLedConfig(tag, 'profileMeters', parseFloat(e.target.value) || 0)}
                                          style={{ width: '60px', height: '22px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                        />
                                        <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)' }}>m</span>
                                      </div>

                                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Cost/m:</span>
                                        <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>R</span>
                                        <input 
                                          type="number" 
                                          step="0.01" 
                                          value={profileCost} 
                                          onChange={e => handleUpdateLedConfig(tag, 'profileCost', parseFloat(e.target.value) || 0)}
                                          style={{ width: '70px', height: '22px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                        />
                                      </div>

                                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Retail/m:</span>
                                        <span style={{ fontSize: '11px', color: 'var(--text-success)' }}>R</span>
                                        <input 
                                          type="number" 
                                          step="0.01" 
                                          value={profileRetail} 
                                          onChange={e => handleUpdateLedConfig(tag, 'profileRetail', parseFloat(e.target.value) || 0)}
                                          style={{ width: '75px', height: '22px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 700, color: 'var(--text-success)' }}
                                        />
                                      </div>
                                    </div>

                                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                      Total: <span style={{ color: 'var(--text-info)' }}>R {formatNum2(profileMeters * profileRetail)}</span>
                                    </div>
                                  </div>
                                </>
                              ) : (
                                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center', padding: '10px' }}>
                                  No extrusion selected yet. Click "+ Select Profile" to choose from master catalog.
                                </div>
                              )}
                            </div>

                            {/* COMPONENT 2: LED STRIP TAPE */}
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
                                  2. LED Strip Tape
                                </span>
                                {!ledCfg.stripProduct && (
                                  <button 
                                    className="btn btn-primary btn-xs"
                                    onClick={() => openCatalogPicker(tag, 'led_strip', 'LEDStrip')}
                                    style={{ fontSize: '11px' }}
                                  >
                                    + Select Strip
                                  </button>
                                )}
                              </div>

                              {ledCfg.stripProduct ? (
                                <>
                                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                    <div 
                                      style={{ 
                                        width: '56px', 
                                        height: '56px', 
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
                                      onClick={() => handleInspectItem(ledCfg.stripProduct, tag)}
                                      title="Click to view full specs"
                                    >
                                      {ledCfg.stripProduct.image_url ? (
                                        <img 
                                          src={ledCfg.stripProduct.image_url.startsWith('http') ? ledCfg.stripProduct.image_url : `${API_BASE}${ledCfg.stripProduct.image_url}`} 
                                          alt="strip" 
                                          style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                                        />
                                      ) : (
                                        <span style={{ fontSize: '18px', opacity: 0.5 }}>〰️</span>
                                      )}
                                    </div>

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '12.5px' }}>
                                          {ledCfg.stripSku || ledCfg.stripProduct.sku || ledCfg.stripProduct.one_to_one_code}
                                        </span>
                                        {ledCfg.stripProduct.brand && (
                                          <span style={{ fontSize: '10px', background: 'var(--bg-primary)', padding: '1px 6px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                            {ledCfg.stripProduct.brand}
                                          </span>
                                        )}
                                      </div>
                                      <div style={{ fontSize: '12px', color: 'var(--text-primary)', marginTop: '2px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {ledCfg.stripName || ledCfg.stripProduct.client_description || ledCfg.stripProduct.name}
                                      </div>
                                      <div style={{ display: 'flex', gap: '8px', fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '3px', flexWrap: 'wrap' }}>
                                        {(ledCfg.stripProduct.wattage || ledCfg.stripWattsPerMeter) && <span>⚡ {ledCfg.stripProduct.wattage || ledCfg.stripWattsPerMeter}W/m</span>}
                                        {(ledCfg.stripProduct.color_temperature || ledCfg.stripProduct.kelvin) && <span>🌡️ {ledCfg.stripProduct.color_temperature || ledCfg.stripProduct.kelvin}</span>}
                                        {ledCfg.stripProduct.ip_rating && <span>💧 {String(ledCfg.stripProduct.ip_rating).toUpperCase().startsWith('IP') ? ledCfg.stripProduct.ip_rating : `IP${ledCfg.stripProduct.ip_rating}`}</span>}
                                        {ledCfg.stripProduct.cri && <span>CRI {ledCfg.stripProduct.cri}</span>}
                                        <span>🔌 24V DC</span>
                                      </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
                                      {(() => {
                                        const avail = ledCfg.stripProduct.stock_available !== undefined && ledCfg.stripProduct.stock_available !== null
                                          ? Number(ledCfg.stripProduct.stock_available)
                                          : (ledCfg.stripProduct.stock_on_hand !== undefined && ledCfg.stripProduct.stock_on_hand !== null
                                              ? Number(ledCfg.stripProduct.stock_on_hand)
                                              : (ledCfg.stripProduct.stock_level !== undefined ? Number(ledCfg.stripProduct.stock_level) : 0));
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
                                        onClick={() => openCatalogPicker(tag, 'led_strip', 'LEDStrip')}
                                        style={{ fontSize: '11px', width: '100%' }}
                                      >
                                        Change
                                      </button>
                                      <button 
                                        className="btn btn-ghost btn-xs"
                                        onClick={() => handleInspectItem(ledCfg.stripProduct, tag)}
                                        style={{ fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px', width: '100%' }}
                                      >
                                        <Eye size={11} /> Specs
                                      </button>
                                      <button 
                                        className="btn btn-ghost btn-xs"
                                        onClick={() => handleClearLedComponent(tag, 'strip')}
                                        style={{ color: 'var(--text-danger)', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px', width: '100%' }}
                                        title="Clear strip"
                                      >
                                        <Trash2 size={11} /> Clear
                                      </button>
                                    </div>
                                  </div>

                                  {/* EDITABLE STRIP METERS & PRICING BAR */}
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
                                        <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Strip Meters:</span>
                                        <input 
                                          type="number" 
                                          step="0.1" 
                                          value={stripMeters} 
                                          onChange={e => handleUpdateLedConfig(tag, 'stripMeters', parseFloat(e.target.value) || 0)}
                                          style={{ width: '60px', height: '22px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                        />
                                        <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)' }}>m</span>
                                      </div>

                                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Cost/m:</span>
                                        <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>R</span>
                                        <input 
                                          type="number" 
                                          step="0.01" 
                                          value={stripCost} 
                                          onChange={e => handleUpdateLedConfig(tag, 'stripCost', parseFloat(e.target.value) || 0)}
                                          style={{ width: '70px', height: '22px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                        />
                                      </div>

                                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Retail/m:</span>
                                        <span style={{ fontSize: '11px', color: 'var(--text-success)' }}>R</span>
                                        <input 
                                          type="number" 
                                          step="0.01" 
                                          value={stripRetail} 
                                          onChange={e => handleUpdateLedConfig(tag, 'stripRetail', parseFloat(e.target.value) || 0)}
                                          style={{ width: '75px', height: '22px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 700, color: 'var(--text-success)' }}
                                        />
                                      </div>
                                    </div>

                                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                      Total: <span style={{ color: 'var(--text-info)' }}>R {formatNum2(stripMeters * stripRetail)}</span>
                                    </div>
                                  </div>
                                </>
                              ) : (
                                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center', padding: '10px' }}>
                                  No LED strip selected yet. Click "+ Select Strip" to choose from master catalog.
                                </div>
                              )}
                            </div>

                            {/* COMPONENT 3: 24V DRIVER(S) */}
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
                                  3. 24V Constant Voltage Drivers ({distinctDrivers.length})
                                </span>
                                <button 
                                  className="btn btn-primary btn-xs"
                                  onClick={() => openCatalogPicker(tag, 'led_driver', 'Accessory')}
                                  style={{ fontSize: '11px' }}
                                >
                                  {distinctDrivers.length > 0 ? '+ Add / Change Master Driver' : '+ Select Driver'}
                                </button>
                              </div>

                              {distinctDrivers.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  {distinctDrivers.map((drv) => {
                                    return (
                                      <div 
                                        key={drv.key}
                                        style={{
                                          background: 'var(--bg-primary)',
                                          border: '1px solid var(--border)',
                                          borderRadius: '6px',
                                          padding: '10px 12px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '8px'
                                        }}
                                      >
                                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                          <div 
                                            style={{ 
                                              width: '46px', 
                                              height: '46px', 
                                              borderRadius: '6px', 
                                              background: 'var(--bg-secondary)', 
                                              border: '1px solid var(--border)', 
                                              overflow: 'hidden', 
                                              display: 'flex', 
                                              alignItems: 'center', 
                                              justifyContent: 'center', 
                                              flexShrink: 0,
                                              cursor: drv.product ? 'pointer' : 'default'
                                            }}
                                            onClick={() => drv.product && handleInspectItem(drv.product, tag)}
                                            title="Click to view specs"
                                          >
                                            {drv.product?.image_url ? (
                                              <img 
                                                src={drv.product.image_url.startsWith('http') ? drv.product.image_url : `${API_BASE}${drv.product.image_url}`} 
                                                alt="driver" 
                                                style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                                              />
                                            ) : (
                                              <span style={{ fontSize: '16px', opacity: 0.6 }}>⚡</span>
                                            )}
                                          </div>

                                          <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                              <span style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '12px' }}>
                                                {drv.sku}
                                              </span>
                                              {drv.wattage && (
                                                <span style={{ fontSize: '10px', background: 'var(--bg-secondary)', padding: '1px 5px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                                  ⚡ {drv.wattage}W
                                                </span>
                                              )}
                                            </div>
                                            <div style={{ fontSize: '11.5px', color: 'var(--text-primary)', marginTop: '2px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                              {drv.name}
                                            </div>
                                          </div>

                                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            {drv.product && (
                                              <button 
                                                className="btn btn-ghost btn-xs"
                                                onClick={() => handleInspectItem(drv.product, tag)}
                                                style={{ fontSize: '10.5px', display: 'flex', alignItems: 'center', gap: '2px', padding: '2px 6px' }}
                                              >
                                                <Eye size={11} /> Specs
                                              </button>
                                            )}
                                            {distinctDrivers.length === 1 && (
                                              <button 
                                                className="btn btn-ghost btn-xs"
                                                onClick={() => handleClearLedComponent(tag, 'driver')}
                                                style={{ color: 'var(--text-danger)', fontSize: '10.5px', padding: '2px 4px' }}
                                                title="Clear driver"
                                              >
                                                <Trash2 size={11} />
                                              </button>
                                            )}
                                          </div>
                                        </div>

                                        {/* EDITABLE DRIVER QTY & PRICING BAR */}
                                        <div style={{ 
                                          borderTop: '1px solid var(--border)', 
                                          paddingTop: '6px', 
                                          display: 'flex', 
                                          alignItems: 'center', 
                                          justifyContent: 'space-between',
                                          flexWrap: 'wrap',
                                          gap: '8px'
                                        }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Total Qty:</span>
                                              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', background: 'var(--bg-secondary)', padding: '1px 7px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                                                {drv.totalQty}
                                              </span>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Cost:</span>
                                              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>R</span>
                                              <input 
                                                type="number" 
                                                step="0.01" 
                                                value={drv.cost} 
                                                onChange={e => handleUpdateLedDriverPrice(tag, drv.key, 'cost', e.target.value)}
                                                style={{ width: '68px', height: '22px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 600, color: 'var(--text-primary)' }}
                                              />
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Retail:</span>
                                              <span style={{ fontSize: '11px', color: 'var(--text-success)' }}>R</span>
                                              <input 
                                                type="number" 
                                                step="0.01" 
                                                value={drv.retail} 
                                                onChange={e => handleUpdateLedDriverPrice(tag, drv.key, 'retail', e.target.value)}
                                                style={{ width: '72px', height: '22px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '11px', textAlign: 'center', fontWeight: 700, color: 'var(--text-success)' }}
                                              />
                                            </div>
                                          </div>

                                          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                            Total: <span style={{ color: 'var(--text-info)' }}>R {formatNum2(drv.totalQty * drv.retail)}</span>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center', padding: '10px' }}>
                                  No driver selected yet. Click "+ Select Driver" to choose from master catalog.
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
                                  No linked accessories. Click "+ Add Accessory" to include end caps, joiners, suspension kits, or mounting clips.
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
                                            <span style={{ color: 'var(--text-secondary)' }}>Units per Run:</span>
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
                                Est. Assembly Cost: <strong style={{ color: 'var(--text-primary)' }}>R {formatNum2(totalRunCost)}</strong>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '10px', background: marginPct >= 30 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', color: marginPct >= 30 ? 'var(--text-success)' : 'var(--text-warning)', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                  {marginPct}% Margin
                                </span>
                                <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-success)' }}>
                                  R {formatNum2(totalRunRetail)}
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
