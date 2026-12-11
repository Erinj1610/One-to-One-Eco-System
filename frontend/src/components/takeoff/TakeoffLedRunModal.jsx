import React from 'react';
import { Plus, X } from 'lucide-react';

export default function TakeoffLedRunModal({
  activeLedRunConfigTag, countUpRows, handleUpdateLedRunAccessoryQty, handleUpdateLedRunOverride, handleUpdateRow, openCatalogPicker, setActiveLedRunConfigTag, specifications,
}) {
        const tag = activeLedRunConfigTag;
        const spec = specifications[tag] || {};
        const ledCfg = spec.ledConfig || {};
        const runOverrides = ledCfg.runOverrides || {};
        const runs = countUpRows.filter(r => (r.tag || '').trim().toUpperCase() === tag);
        const specAccessories = spec.accessories || [];

        // Strip power density (default 9.6W/m if unspecified)
        const stripWpm = parseFloat(ledCfg.stripWattsPerMeter) || parseFloat(ledCfg.stripProduct?.wattage) || 9.6;

        return (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1100
          }}>
            <div className="card" style={{ width: '95%', maxWidth: '1000px', maxHeight: '90vh', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '12px', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.4)' }}>
              
              {/* MODAL HEADER */}
              <div className="card-head" style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ 
                    background: '#185fa5', 
                    color: '#ffffff', 
                    fontFamily: 'monospace', 
                    fontWeight: 800, 
                    fontSize: '13px', 
                    padding: '3px 10px', 
                    borderRadius: '6px', 
                    boxShadow: '0 1px 2px rgba(24, 95, 165, 0.25)', 
                    letterSpacing: '0.5px' 
                  }}>
                    〰️ {tag}
                  </span>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      LED Run Tailoring & Power Calculator
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Configure tailored drivers, lengths, mounting clips, and accessories for each room location of this LED code.
                    </div>
                  </div>
                </div>
                <button className="btn btn-ghost" style={{ padding: '6px' }} onClick={() => setActiveLedRunConfigTag(null)}>
                  <X size={18} />
                </button>
              </div>

              {/* SHARED BASE SPECIFICATION SUMMARY BANNER */}
              <div style={{ padding: '10px 20px', background: 'rgba(59, 130, 246, 0.08)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px' }}>
                  <div>
                    <span style={{ color: 'var(--text-secondary)' }}>Extrusion: </span>
                    <strong style={{ color: 'var(--text-primary)' }}>{ledCfg.profileProduct ? (ledCfg.profileProduct.sku || ledCfg.profileProduct.name) : 'Standard 2m Aluminium Profile'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-secondary)' }}>LED Tape: </span>
                    <strong style={{ color: 'var(--text-primary)' }}>{ledCfg.stripProduct ? (ledCfg.stripProduct.sku || ledCfg.stripProduct.name) : '24V COB / Strip Tape'} ({stripWpm} W/m)</strong>
                  </div>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-info)', fontWeight: 600 }}>
                  ⚡ Total {runs.length} room run(s) recorded
                </div>
              </div>

              {/* RUNS LIST BODY */}
              <div style={{ padding: '16px 20px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {runs.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    No room runs recorded for code {tag} yet. Add runs in the Count-Up tab first.
                  </div>
                ) : (
                  runs.map((run, runIdx) => {
                    const runLen = Math.round((Number(run.lengthMeters) || (run.unit === 'm' ? Number(run.qty) : (Number(run.qty) || 3))) * 100) / 100;
                    const runOv = runOverrides[run.id] || {};

                    // Wattage computation
                    const runWatts = Math.round(runLen * stripWpm * 10) / 10;
                    const recDriverWatts = Math.ceil(runWatts * 1.2); // +20% safety margin

                    // Driver values
                    const driver = runOv.driverProduct || ledCfg.driverProduct;
                    const driverSku = runOv.driverSku || (driver ? driver.sku : null) || `${recDriverWatts}W Driver`;
                    const driverName = runOv.driverName || (driver ? (driver.client_description || driver.name) : `24V Constant Voltage Driver (${recDriverWatts}W)`);
                    const driverQty = runOv.driverQty !== undefined ? Number(runOv.driverQty) : 1;

                    return (
                      <div 
                        key={run.id || runIdx}
                        style={{
                          background: 'var(--bg-primary)',
                          border: '1px solid var(--border)',
                          borderRadius: '8px',
                          padding: '14px 16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px'
                        }}
                      >
                        {/* RUN TOP BAR */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '11px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', padding: '2px 7px', borderRadius: '4px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                              #{runIdx + 1}
                            </span>
                            <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                              📍 {run.floor || 'Ground'} — {run.area || 'General Area'}
                            </span>
                            {run.notes && (
                              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                                ({run.notes})
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>Length:</span>
                              <input 
                                type="number" 
                                step="0.01"
                                min="0.1"
                                value={run.qty}
                                onChange={e => handleUpdateRow(run.id, 'qty', e.target.value)}
                                style={{ width: '65px', height: '24px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px', textAlign: 'center', fontWeight: 700, fontSize: '12px', color: 'var(--text-primary)' }}
                              />
                              <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-info)' }}>m</span>
                            </div>

                            <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--text-success)', padding: '3px 8px', borderRadius: '4px', fontSize: '11.5px', fontWeight: 700 }}>
                              ⚡ {runWatts}W ({stripWpm}W/m)
                            </div>
                            <div style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--text-info)', padding: '3px 8px', borderRadius: '4px', fontSize: '11.5px', fontWeight: 700 }}>
                              Rec. Driver: ≥ {recDriverWatts}W
                            </div>
                          </div>
                        </div>

                        {/* DRIVER & DYNAMIC HARDWARE / ACCESSORIES CONFIGURATION ROW */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          
                          {/* DRIVER SELECTION (SIMPLIFIED - NO COSTING HERE) */}
                          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                              <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                🔌 Driver:
                              </span>
                              <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {driverSku ? `${driverSku} — ` : ''}{driverName}
                              </div>
                              <div style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--text-info)', padding: '2px 6px', borderRadius: '4px', fontSize: '10.5px', fontWeight: 700 }}>
                                ≥ {recDriverWatts}W Rec.
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '11px', fontWeight: 600 }}>Qty:</span>
                                <input 
                                  type="number"
                                  min="1"
                                  value={driverQty}
                                  onChange={e => handleUpdateLedRunOverride(tag, run.id, 'driverQty', Math.max(1, parseInt(e.target.value, 10) || 1))}
                                  style={{ width: '45px', height: '22px', textAlign: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '3px', color: 'var(--text-primary)', fontWeight: 600, fontSize: '11.5px' }}
                                />
                              </div>

                              <button
                                type="button"
                                className="btn btn-xs btn-primary"
                                onClick={() => openCatalogPicker(tag, 'led_run_driver', 'Accessory', run.id)}
                                style={{ fontSize: '10.5px', padding: '2px 9px', height: '22px' }}
                              >
                                {driver ? 'Change Driver' : '+ Select Driver'}
                              </button>
                            </div>
                          </div>

                          {/* DYNAMIC ACCESSORIES LIST FOR THIS RUN */}
                          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                                🧩 Tailored Accessories for Run #{runIdx + 1} ({specAccessories.length})
                              </span>
                              <button
                                type="button"
                                className="btn btn-xs btn-ghost"
                                onClick={() => openCatalogPicker(tag, 'accessory', 'All')}
                                style={{ fontSize: '10.5px', color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '3px', padding: '1px 6px' }}
                              >
                                <Plus size={11} /> + Add Accessory
                              </button>
                            </div>

                            {specAccessories.length === 0 ? (
                              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontStyle: 'italic', padding: '4px 0' }}>
                                No accessories added for this LED yet. Click "+ Add Accessory" above or on the main card to link mounting clips, end caps, joiners, or connectors.
                              </div>
                            ) : (
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '8px' }}>
                                {specAccessories.map((acc, aIdx) => {
                                  const accKey = acc.id || acc.sku || aIdx;
                                  const defaultQty = acc.qtyPerFitting !== undefined ? Math.max(0, parseInt(acc.qtyPerFitting, 10) || 0) : 1;
                                  const runAccQty = runOv.accessories && runOv.accessories[accKey] !== undefined
                                    ? runOv.accessories[accKey]
                                    : defaultQty;

                                  return (
                                    <div 
                                      key={accKey}
                                      style={{
                                        background: 'var(--bg-primary)',
                                        border: '1px solid var(--border)',
                                        borderRadius: '5px',
                                        padding: '7px 10px',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: '6px'
                                      }}
                                    >
                                      <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-info)', fontFamily: 'monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                          {acc.sku || acc.one_to_one_code || 'ACC'}
                                        </div>
                                        <div style={{ fontSize: '11px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 500 }} title={acc.name || acc.client_description}>
                                          {acc.name || acc.client_description}
                                        </div>
                                      </div>

                                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>Qty:</span>
                                        <input 
                                          type="number"
                                          min="0"
                                          value={runAccQty}
                                          onChange={e => handleUpdateLedRunAccessoryQty(tag, run.id, accKey, e.target.value)}
                                          style={{ width: '42px', height: '22px', textAlign: 'center', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '3px', fontSize: '11px', color: 'var(--text-primary)', fontWeight: 700 }}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                        </div>

                      </div>
                    );
                  })
                )}
              </div>

              {/* MODAL FOOTER */}
              <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  💡 Custom run configurations are saved automatically to the order specifications and will be compiled into your BOQ spreadsheet.
                </div>
                <button 
                  className="btn btn-primary btn-sm" 
                  onClick={() => setActiveLedRunConfigTag(null)}
                  style={{ fontWeight: 700, minWidth: '110px' }}
                >
                  Done
                </button>
              </div>

            </div>
          </div>
        );
}
