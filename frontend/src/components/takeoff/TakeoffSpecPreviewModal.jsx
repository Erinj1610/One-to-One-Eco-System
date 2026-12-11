import React from 'react';
import { API_BASE } from '../../api_config';
import { FileText, X } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function TakeoffSpecPreviewModal({
  catalogModalOpen, catalogTargetMode, handleSelectCatalogItem, inspectedForTag, inspectedProduct, setInspectedProduct,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1350
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '920px', maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '12px' }}>
            
            <div className="card-head" style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  📖 Fitting Specifications: {inspectedProduct.name || inspectedProduct.sku}
                </span>
                {inspectedProduct.one_to_one_code && (
                  <span className="badge b-info" style={{ fontSize: '11px', padding: '2px 8px', fontFamily: 'monospace', fontWeight: 700 }}>
                    {inspectedProduct.one_to_one_code}
                  </span>
                )}
                <span className="badge b-ghost" style={{ fontSize: '11px', padding: '2px 6px', fontFamily: 'monospace' }}>
                  SKU: {inspectedProduct.sku}
                </span>
                <span className={`badge ${inspectedProduct.selection?.toLowerCase().includes('non') ? 'b-ghost' : 'b-success'}`} style={{ fontSize: '11px', padding: '2px 8px', fontWeight: 700 }}>
                  {inspectedProduct.selection || 'Selection'}
                </span>
              </div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setInspectedProduct(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="card-body" style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Description Heading */}
              {inspectedProduct.client_description && (
                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px 14px' }}>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 700 }}>Client Specification Description</span>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
                    {inspectedProduct.client_description}
                  </div>
                </div>
              )}

              {/* DUAL COLUMN: Visuals on Left, Specs on Right */}
              <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '18px' }}>
                
                {/* Visual Assets */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '8px', textAlign: 'left' }}>
                      📷 Product Visual Asset
                    </span>
                    <div style={{ width: '100%', aspectRatio: '4/3', background: 'var(--bg-secondary)', borderRadius: '6px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
                      {inspectedProduct.image_url ? (
                        <img
                          src={inspectedProduct.image_url.startsWith('http') ? inspectedProduct.image_url : `${API_BASE}${inspectedProduct.image_url}`}
                          alt={inspectedProduct.name}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-tertiary)' }}>
                          <span style={{ fontSize: '28px', display: 'block', marginBottom: '4px', opacity: 0.6 }}>📷</span>
                          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>No Visual Photo Available</div>
                        </div>
                      )}
                    </div>
                    <div style={{ marginTop: '8px', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {inspectedProduct.family || inspectedProduct.category || 'Catalog Spec'}
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '8px' }}>
                      📐 Technical / CAD Drawing
                    </span>
                    <div style={{ width: '100%', aspectRatio: '4/3', background: 'var(--bg-secondary)', borderRadius: '6px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
                      {inspectedProduct.technical_image_url ? (
                        <img
                          src={inspectedProduct.technical_image_url.startsWith('http') ? inspectedProduct.technical_image_url : `${API_BASE}${inspectedProduct.technical_image_url}`}
                          alt={`${inspectedProduct.name} CAD`}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-tertiary)' }}>
                          <span style={{ fontSize: '28px', display: 'block', marginBottom: '4px', opacity: 0.6 }}>📐</span>
                          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>No CAD Drawing</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {(inspectedProduct.qr_link || inspectedProduct.spec_sheet_url) && (
                    <a 
                      href={inspectedProduct.qr_link || inspectedProduct.spec_sheet_url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn btn-outline" 
                      style={{ width: '100%', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', padding: '8px' }}
                    >
                      <FileText size={14} color="var(--text-info)" /> Open Official Spec Sheet (PDF) ↗
                    </a>
                  )}
                </div>

                {/* Technical Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '12px', fontWeight: 700, color: 'var(--text-info)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      💡 Optical & Fitting Performance
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Power</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {inspectedProduct.system_power ? `${inspectedProduct.system_power} W` : '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Kelvin (CCT)</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {inspectedProduct.kelvin || '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Color Rendering</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {inspectedProduct.cri ? (String(inspectedProduct.cri).toUpperCase().startsWith('CRI') ? inspectedProduct.cri : `CRI ${inspectedProduct.cri}`) : '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Beam Angle</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {inspectedProduct.beam_angle || '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>IP Rating</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {inspectedProduct.ip_rating ? (String(inspectedProduct.ip_rating).toUpperCase().startsWith('IP') || String(inspectedProduct.ip_rating).toLowerCase().includes('non') ? inspectedProduct.ip_rating : `IP${inspectedProduct.ip_rating}`) : '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Cutout</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px', fontFamily: 'monospace' }}>
                          {inspectedProduct.cutout || '—'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '12px', fontWeight: 700, color: 'var(--text-warning)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      ⚡ Control, Dimming & Light Source
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', fontSize: '11.5px' }}>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Brand:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{inspectedProduct.brand || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Dimmable:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{inspectedProduct.dimmable || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Dimming Protocol:</span>
                        <div style={{ fontWeight: 700, color: 'var(--text-info)' }}>{inspectedProduct.dimming_protocol || 'On-Off'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Driver Included:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{inspectedProduct.driver_incl || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Light Source:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{inspectedProduct.light_source_incl || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Finish / Color:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{inspectedProduct.color || '—'}</div>
                      </div>
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      🌊 Wetworks & Installation Constraints
                    </h4>
                    <div style={{ background: 'rgba(245, 158, 11, 0.06)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '6px', padding: '10px 12px', fontSize: '11.5px', color: 'var(--text-primary)' }}>
                      {inspectedProduct.wetworks ? inspectedProduct.wetworks : 'No special wetworks or installation constraints recorded.'}
                    </div>
                  </div>
                </div>

              </div>

              {/* Financial & Stock Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '16px', background: 'rgba(24, 95, 165, 0.04)', padding: '14px 18px', borderRadius: '10px', border: '1px solid rgba(24, 95, 165, 0.15)' }}>
                <div>
                  <h4 style={{ fontSize: '10.5px', textTransform: 'uppercase', color: 'var(--text-info)', fontWeight: 700, marginBottom: '8px' }}>Default Catalog Pricing</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', fontSize: '12px' }}>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Cost Price:</span>
                      <div style={{ fontWeight: 600 }}>R {formatNum2(Number(inspectedProduct.cost_price || 0))}</div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Trade Price:</span>
                      <div style={{ fontWeight: 600 }}>R {formatNum2(Number(inspectedProduct.trade_price || 0))}</div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Retail Price:</span>
                      <div style={{ fontWeight: 700, color: 'var(--text-info)' }}>R {formatNum2(Number(inspectedProduct.retail_price || 0))}</div>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: '10.5px', textTransform: 'uppercase', color: 'var(--text-info)', fontWeight: 700, marginBottom: '8px' }}>Inventory Summary</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px' }}>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Stock Level:</span>
                      <div style={{ fontWeight: 700, color: inspectedProduct.stock_level > 0 ? 'var(--text-success)' : 'var(--text-warning)' }}>
                        {inspectedProduct.stock_level > 0 ? `${inspectedProduct.stock_level} In Stock` : 'Ordered'}
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Lead Time:</span>
                      <div style={{ fontWeight: 600 }}>{inspectedProduct.lead_time || '4 weeks'}</div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <div className="card-foot" style={{ padding: '12px 20px', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--border)' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setInspectedProduct(null)}>Close</button>
              {inspectedForTag && catalogModalOpen && (
                <button 
                  className="btn btn-primary btn-sm" 
                  onClick={() => handleSelectCatalogItem(inspectedProduct, inspectedForTag)}
                  style={{ fontWeight: 700 }}
                >
                  ✓ Select {catalogTargetMode === 'accessory' ? 'Accessory' : catalogTargetMode?.startsWith('led_') || catalogTargetMode?.startsWith('track_') ? 'Item' : 'Fitting'} for Tag {inspectedForTag}
                </button>
              )}
            </div>
          </div>
        </div>
  );
}
