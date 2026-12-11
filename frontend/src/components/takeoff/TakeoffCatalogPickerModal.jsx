import React from 'react';
import { API_BASE } from '../../api_config';
import { Eye, Plus, RefreshCw, Search, X } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function TakeoffCatalogPickerModal({
  CATEGORY_OPTIONS, catalogCategory, catalogLoading, catalogResults, catalogSearch, catalogTargetMode, catalogTargetTag, handleOpenCreateProduct, handleSelectCatalogItem, setCatalogCategory, setCatalogModalOpen, setCatalogSearch, setInspectedForTag, setInspectedProduct,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1250
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '780px', maxHeight: '88vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 700 }}>
                <Search size={16} style={{ color: 'var(--text-info)' }} /> 
                {catalogTargetMode === 'product' && (
                  <span>Select Master Fitting for Tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{catalogTargetTag}</strong></span>
                )}
                {catalogTargetMode === 'accessory' && (
                  <span>Add Accessory for Tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{catalogTargetTag}</strong></span>
                )}
                {catalogTargetMode === 'led_profile' && (
                  <span>Select Aluminium Profile / Channel for Tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{catalogTargetTag}</strong></span>
                )}
                {catalogTargetMode === 'led_strip' && (
                  <span>Select LED Strip Tape for Tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{catalogTargetTag}</strong></span>
                )}
                {catalogTargetMode === 'led_driver' && (
                  <span>Select 24V Constant Voltage Driver for Tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{catalogTargetTag}</strong></span>
                )}
                {catalogTargetMode === 'led_run_driver' && (
                  <span>Select Tailored Driver for Run of Tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{catalogTargetTag}</strong></span>
                )}
                {catalogTargetMode === 'track_rail' && (
                  <span>Select Track Rail / Profile for Tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{catalogTargetTag}</strong></span>
                )}
                {catalogTargetMode === 'track_spot' && (
                  <span>Add Spotlight / Track Luminaire for Tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{catalogTargetTag}</strong></span>
                )}
                {catalogTargetMode === 'track_driver' && (
                  <span>Select Power Supply / Track Driver for Tag <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{catalogTargetTag}</strong></span>
                )}
              </div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setCatalogModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            {/* SEARCH & WORKING CATEGORY FILTER BAR */}
            <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', gap: '10px' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '4px 10px' }}>
                <Search size={14} style={{ color: 'var(--text-secondary)', marginRight: '8px' }} />
                <input 
                  type="text" 
                  autoFocus
                  placeholder="Search catalog by code, name, brand, or specs..."
                  value={catalogSearch}
                  onChange={e => setCatalogSearch(e.target.value)}
                  style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '12.5px' }}
                />
              </div>
              <select 
                className="select select-sm"
                value={catalogCategory}
                onChange={e => setCatalogCategory(e.target.value)}
                style={{ width: '150px', fontSize: '12px' }}
              >
                {CATEGORY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              <button 
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleOpenCreateProduct}
                style={{ fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' }}
                title="Create an ad-hoc / new product and map it to this tag"
              >
                <Plus size={13} /> + New Fitting
              </button>
            </div>

            {/* RESULTS LIST */}
            <div style={{ padding: '14px 18px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {catalogLoading ? (
                <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '12px' }}>
                  <RefreshCw size={18} className="spin" style={{ marginBottom: '8px' }} />
                  <div>Searching master catalog...</div>
                </div>
              ) : catalogResults.length === 0 ? (
                <div style={{ padding: '36px 20px', textAlign: 'center', background: 'var(--bg-primary)', border: '1.5px dashed var(--border)', borderRadius: '10px' }}>
                  <div style={{ fontSize: '24px', marginBottom: '8px' }}>🔍</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                    No catalog products found matching "{catalogSearch}"
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                    Need a product not currently in the catalog? Create it now to use in this quote.
                  </div>
                  <button 
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleOpenCreateProduct}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                  >
                    <Plus size={14} /> Create "{catalogSearch.trim() || 'Custom Fitting'}" as New Product
                  </button>
                </div>
              ) : (
                catalogResults.map(prod => (
                  <div 
                    key={prod.id}
                    style={{ 
                      background: 'var(--bg-primary)', 
                      border: '1px solid var(--border)', 
                      borderRadius: '8px', 
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      transition: 'border-color 0.15s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--text-info)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    {/* THUMBNAIL PHOTO */}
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
                      onClick={() => {
                        setInspectedProduct(prod);
                        setInspectedForTag(catalogTargetTag);
                      }}
                      title="Click to view full specifications and photo"
                    >
                      {prod.image_url ? (
                        <img 
                          src={prod.image_url.startsWith('http') ? prod.image_url : `${API_BASE}${prod.image_url}`} 
                          alt={prod.name} 
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <span style={{ fontSize: '16px', opacity: 0.5 }}>📷</span>
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '13px' }}>
                          {prod.sku || prod.one_to_one_code || 'PROD'}
                        </span>
                        {prod.brand && (
                          <span style={{ fontSize: '10px', background: 'var(--bg-secondary)', padding: '1px 6px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                            {prod.brand}
                          </span>
                        )}
                        {prod.category && (
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                            • {prod.category}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-primary)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {prod.client_description || prod.name}
                      </div>
                      {prod.driver_spec && (
                        <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          ⚡ Driver: {prod.driver_spec}
                        </div>
                      )}
                    </div>

                    <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-success)' }}>
                          R {formatNum2(Number(prod.retail_price || 0))}
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                          Cost: R {formatNum2(Number(prod.cost_price || 0))}
                        </div>
                      </div>

                      <button 
                        className="btn btn-secondary btn-xs"
                        onClick={() => {
                          setInspectedProduct(prod);
                          setInspectedForTag(catalogTargetTag);
                        }}
                        style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '3px' }}
                        title="Inspect full specifications before selecting"
                      >
                        <Eye size={12} /> View
                      </button>

                      <button 
                        className="btn btn-primary btn-xs"
                        onClick={() => handleSelectCatalogItem(prod)}
                        style={{ fontSize: '11px', fontWeight: 600 }}
                      >
                        Select
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ padding: '10px 18px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setCatalogModalOpen(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
  );
}
