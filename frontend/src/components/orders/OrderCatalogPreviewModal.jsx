import React from 'react';
import { API_BASE } from '../../api_config';
import { FileText } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function OrderCatalogPreviewModal({
  handleAddProductToOrder, selectedCatalogProduct, setSelectedCatalogProduct,
}) {
  return (
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1200 }}>
          <div className="modal-container" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '14px', width: '920px', maxHeight: '92vh', display: 'flex', flexDirection: 'column', boxShadow: '0 12px 35px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
            <div className="modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  📖 Fitting Specifications: {selectedCatalogProduct.name || selectedCatalogProduct.sku}
                </span>
                {selectedCatalogProduct.one_to_one_code && (
                  <span className="badge b-info" style={{ fontSize: '11px', padding: '2px 8px', fontFamily: 'monospace', fontWeight: 700 }}>
                    {selectedCatalogProduct.one_to_one_code}
                  </span>
                )}
                <span className="badge b-ghost" style={{ fontSize: '11px', padding: '2px 6px', fontFamily: 'monospace' }}>
                  SKU: {selectedCatalogProduct.sku}
                </span>
                <span className={`badge ${selectedCatalogProduct.selection?.toLowerCase().includes('non') ? 'b-ghost' : 'b-success'}`} style={{ fontSize: '11px', padding: '2px 8px', fontWeight: 700 }}>
                  {selectedCatalogProduct.selection || 'Selection'}
                </span>
              </div>
              <button style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setSelectedCatalogProduct(null)}>✕</button>
            </div>
            
            <div className="modal-body" style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Client Description Heading */}
              {selectedCatalogProduct.client_description && (
                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px 14px' }}>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 700 }}>Client Specification Description</span>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
                    {selectedCatalogProduct.client_description}
                  </div>
                </div>
              )}

              {/* DUAL COLUMN: Visuals on Left, Specs on Right */}
              <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '18px' }}>
                
                {/* LEFT: Visual Photo & CAD Drawing */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Photo Card */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '8px', textAlign: 'left' }}>
                      📷 Product Visual Asset
                    </span>
                    <div style={{ width: '100%', aspectRatio: '4/3', background: 'var(--bg-secondary)', borderRadius: '6px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
                      {selectedCatalogProduct.image_url ? (
                        <img
                          src={selectedCatalogProduct.image_url.startsWith('http') ? selectedCatalogProduct.image_url : `${API_BASE}${selectedCatalogProduct.image_url}`}
                          alt={selectedCatalogProduct.name}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-tertiary)' }}>
                          <span style={{ fontSize: '24px', display: 'block', marginBottom: '4px', opacity: 0.6 }}>📷</span>
                          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>No Visual Photo</div>
                        </div>
                      )}
                    </div>
                    <div style={{ marginTop: '8px', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {selectedCatalogProduct.family || selectedCatalogProduct.category || 'Catalog Spec'}
                    </div>
                  </div>

                  {/* CAD Drawing Card */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '8px' }}>
                      📐 Technical / CAD Drawing
                    </span>
                    <div style={{ width: '100%', aspectRatio: '4/3', background: 'var(--bg-secondary)', borderRadius: '6px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
                      {selectedCatalogProduct.technical_image_url ? (
                        <img
                          src={selectedCatalogProduct.technical_image_url.startsWith('http') ? selectedCatalogProduct.technical_image_url : `${API_BASE}${selectedCatalogProduct.technical_image_url}`}
                          alt={`${selectedCatalogProduct.name} CAD`}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-tertiary)' }}>
                          <span style={{ fontSize: '24px', display: 'block', marginBottom: '4px', opacity: 0.6 }}>📐</span>
                          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>No CAD Drawing</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* PDF Spec Sheet Link */}
                  {(selectedCatalogProduct.qr_link || selectedCatalogProduct.spec_sheet_url) && (
                    <a 
                      href={selectedCatalogProduct.qr_link || selectedCatalogProduct.spec_sheet_url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn btn-outline" 
                      style={{ width: '100%', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', padding: '8px' }}
                    >
                      <FileText size={14} color="var(--text-info)" /> Open Official Spec Sheet (PDF) ↗
                    </a>
                  )}
                </div>

                {/* RIGHT: Technical Specifications & Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  
                  {/* Optical Performance Metrics KPI */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '12px', fontWeight: 700, color: 'var(--text-info)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      💡 Optical & Fitting Performance
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Power</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.system_power ? `${selectedCatalogProduct.system_power} W` : '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Kelvin (CCT)</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.kelvin || '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Color Rendering</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.cri ? (String(selectedCatalogProduct.cri).toUpperCase().startsWith('CRI') ? selectedCatalogProduct.cri : `CRI ${selectedCatalogProduct.cri}`) : '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Beam Angle</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.beam_angle || '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>IP Rating</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.ip_rating ? (String(selectedCatalogProduct.ip_rating).toUpperCase().startsWith('IP') || String(selectedCatalogProduct.ip_rating).toLowerCase().includes('non') ? selectedCatalogProduct.ip_rating : `IP${selectedCatalogProduct.ip_rating}`) : '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Cutout</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px', fontFamily: 'monospace' }}>
                          {selectedCatalogProduct.cutout || '—'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dimming & Light Source Specifications */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '12px', fontWeight: 700, color: 'var(--text-warning)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      ⚡ Control, Dimming & Light Source
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', fontSize: '11.5px' }}>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Brand:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.brand || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Dimmable:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.dimmable || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Dimming Protocol:</span>
                        <div style={{ fontWeight: 700, color: 'var(--text-info)' }}>{selectedCatalogProduct.dimming_protocol || 'On-Off'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Driver Included:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.driver_incl || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Light Source Included:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.light_source_incl || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Light Source Type:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.light_source_type || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Finish / Color:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.color || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>FOH Code:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.foh_code_description || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Origin:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.local_or_import || '—'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Wetworks & Installation Specifications Card */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      🌊 Wetworks & Installation Constraints
                    </h4>
                    <div style={{ 
                      background: 'rgba(245, 158, 11, 0.06)', 
                      border: '1px solid rgba(245, 158, 11, 0.25)', 
                      borderRadius: '6px', 
                      padding: '10px 12px', 
                      fontSize: '11.5px', 
                      lineHeight: '1.5', 
                      color: 'var(--text-primary)',
                      whiteSpace: 'pre-line'
                    }}>
                      {selectedCatalogProduct.wetworks ? selectedCatalogProduct.wetworks : 'No special wetworks or installation constraints recorded.'}
                    </div>
                  </div>

                </div>

              </div>

              {/* FINANCIAL & INVENTORY COORDINATES */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '16px', background: 'rgba(24, 95, 165, 0.03)', padding: '14px 18px', borderRadius: '10px', border: '1px solid rgba(24, 95, 165, 0.12)' }}>
                <div>
                  <h4 style={{ fontSize: '10.5px', textTransform: 'uppercase', color: 'var(--text-info)', fontWeight: 700, borderBottom: '1.5px solid rgba(24, 95, 165, 0.2)', paddingBottom: '4px', marginBottom: '8px' }}>Pricing Details</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', fontSize: '11.5px' }}>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Cost Price:</span>
                      <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>R {formatNum2(selectedCatalogProduct.cost_price || 0)}</div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Trade Price:</span>
                      <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>R {formatNum2(selectedCatalogProduct.trade_price || 0)}</div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Retail Price:</span>
                      <div style={{ fontWeight: 700, color: 'var(--text-info)' }}>R {formatNum2(selectedCatalogProduct.retail_price || 0)}</div>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 style={{ fontSize: '10.5px', textTransform: 'uppercase', color: 'var(--text-info)', fontWeight: 700, borderBottom: '1.5px solid rgba(24, 95, 165, 0.2)', paddingBottom: '4px', marginBottom: '8px' }}>Inventory Summary</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '11.5px' }}>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Stock Level:</span>
                      <div style={{ fontWeight: 700, color: selectedCatalogProduct.stock_level > 0 ? 'var(--text-success)' : 'var(--text-warning)' }}>
                        {selectedCatalogProduct.stock_level > 0 ? `${selectedCatalogProduct.stock_level} In Stock` : 'Out of Stock'}
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Lead Time:</span>
                      <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{selectedCatalogProduct.lead_time || '4 weeks'}</div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <div className="modal-footer" style={{ padding: '12px 20px', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--border)' }}>
              <button className="btn" style={{ padding: '6px 14px', fontSize: '12px', cursor: 'pointer' }} onClick={() => setSelectedCatalogProduct(null)}>Close</button>
              <button 
                className="btn btn-primary" 
                style={{ padding: '6px 16px', fontSize: '12px', cursor: 'pointer', fontWeight: 600 }} 
                onClick={() => {
                  handleAddProductToOrder(selectedCatalogProduct);
                  setSelectedCatalogProduct(null);
                }}
              >
                + Add to Order
              </button>
            </div>
          </div>
        </div>
  );
}
