import React from 'react';
import { API_BASE } from '../../api_config';
import { ArrowLeft, ExternalLink, FileText, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function ProductDetailWorkspace({
  StockTrendChart, accessoriesList, activeProduct, activeTab, fetchAccessories, fetchStockHistory, handleGenerateSpecsSheet, handleSyncSheetSpecs, isAdmin, isGeneratingSheet, isLoadingAccessories, isLoadingStockHistory, isSyncingSheetSpecs, setActiveTab, setSelectedSku, specsSheetInfo, stockHistoryData,
}) {
  return (
        <>
          {/* ========================================================= */}
          {/* SCREEN 2: PRODUCT DETAIL WORKSPACE VIEW                     */}
          {/* ========================================================= */}
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', overflow: 'hidden' }}>
            <div style={{ padding: '24px' }}>
              
              {/* TOP HEADER CONTROLS */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '18px', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <button 
                    style={{ padding: '4px 10px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: '#475569', background: '#f8fafc', border: '1px solid #cbd5e1', cursor: 'pointer', marginBottom: '10px' }}
                    onClick={() => setSelectedSku(null)}
                  >
                    <ArrowLeft size={13} /> Back to Master Database
                  </button>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b', fontWeight: 700 }}>
                      PRODUCT WORKSPACE ENGINE
                    </span>
                  </div>
                  
                  <h2 style={{ margin: '6px 0 0 0', fontSize: '22px', color: '#0f172a', fontWeight: 800, letterSpacing: '-0.02em' }}>
                    {activeProduct.sku} — {activeProduct.name}
                  </h2>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ 
                    fontSize: '11px', 
                    padding: '4px 10px', 
                    borderRadius: '6px', 
                    fontWeight: 700,
                    background: activeProduct.status === 'Inactive' || !activeProduct.is_active ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                    color: activeProduct.status === 'Inactive' || !activeProduct.is_active ? '#dc2626' : '#059669',
                    border: activeProduct.status === 'Inactive' || !activeProduct.is_active ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)'
                  }}>
                    {activeProduct.status === 'Inactive' || !activeProduct.is_active ? 'Discontinued in ERP' : 'Active in Palladium ERP'}
                  </span>
                  <span style={{ fontSize: '11px', color: '#475569', display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#f8fafc', border: '1px solid #e2e8f0', padding: '4px 10px', borderRadius: '6px', fontWeight: 600 }}>
                    🔒 Single Source of Truth
                  </span>
                </div>
              </div>

              {/* READ-ONLY ERP SAFETY BANNER */}
              <div style={{ background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '10px', padding: '12px 18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12.5px', color: 'var(--text-primary)' }}>
                <ShieldCheck size={20} color="#10b981" />
                <div>
                  <strong>Palladium ERP Managed Record:</strong> All product names, SKUs, selling prices, cost prices, categories, and stock quantities are live-synchronized from Palladium Accounting. Editing in the portal is disabled to protect database integrity.
                </div>
              </div>

              {/* TABS CONTROLLER (Segmented Architectural Pill Control) */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '4px',
                marginBottom: '24px',
                gap: '4px',
                flexWrap: 'wrap'
              }}>
                {[
                  { id: 'specs', label: 'Specifications & Assets' },
                  { id: 'costing', label: 'Costing & Warehouses' },
                  { id: 'history', label: 'Stock Movement History' },
                  { id: 'accessories', label: '⚡ Linked Drivers & Accessories' }
                ].map(t => {
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      style={{
                        padding: '7px 16px',
                        borderRadius: '7px',
                        fontSize: '12.5px',
                        fontWeight: isActive ? 700 : 500,
                        color: isActive ? '#ffffff' : '#64748b',
                        background: isActive ? '#0f172a' : 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseOver={(e) => {
                        if (!isActive) e.currentTarget.style.color = '#0f172a';
                      }}
                      onMouseOut={(e) => {
                        if (!isActive) e.currentTarget.style.color = '#64748b';
                      }}
                      onClick={() => {
                        setActiveTab(t.id);
                        if (t.id === 'history' && activeProduct?.sku) fetchStockHistory(activeProduct.sku);
                        if (t.id === 'accessories' && activeProduct?.id) fetchAccessories(activeProduct.id);
                      }}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* ACTIVE TAB CONTENT */}
              <div className="animation-fade-in">
                {activeTab === 'specs' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                    {/* Google Sheets Specs Master Toolbar */}
                    <div style={{ 
                      background: '#f8fafc', 
                      border: '1px solid #e2e8f0', 
                      borderRadius: '12px', 
                      padding: '14px 20px', 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center', 
                      flexWrap: 'wrap', 
                      gap: '12px' 
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#ffffff', border: '1px solid #e2e8f0', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '16px' }}>
                          📊
                        </div>
                        <div>
                          <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0f172a' }}>
                            Specifications & Digital Assets Master
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>
                            Synchronized with 31-Column Master Google Sheet • Tab: <code>ITEM DATABASE</code>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button 
                          style={{ 
                            fontSize: '12px', 
                            fontWeight: 700,
                            padding: '0 16px', 
                            height: '34px',
                            background: '#0f172a',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: isSyncingSheetSpecs ? 'not-allowed' : 'pointer'
                          }}
                          onClick={handleSyncSheetSpecs}
                          disabled={isSyncingSheetSpecs}
                        >
                          <RefreshCw size={13} className={isSyncingSheetSpecs ? 'spin' : ''} />
                          <span>{isSyncingSheetSpecs ? 'Syncing...' : 'Sync Product Specs'}</span>
                        </button>
                        
                        <a 
                          href={specsSheetInfo.spreadsheet_url || "https://docs.google.com/spreadsheets/d/15A8TQ-BAXITQy7-BWfg6O8zeg71K3_lRITuWxIDYMYU/edit"} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          style={{ 
                            border: '1px solid #cbd5e1', 
                            fontSize: '12px', 
                            fontWeight: 600,
                            padding: '0 14px', 
                            height: '34px', 
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            gap: '6px',
                            background: '#ffffff',
                            color: '#0f172a',
                            borderRadius: '8px',
                            textDecoration: 'none'
                          }}
                        >
                          <ExternalLink size={13} /> Open Master Sheet ↗
                        </a>

                        {!specsSheetInfo.spreadsheet_url && (
                          <button
                            className="btn btn-outline btn-sm"
                            style={{ fontSize: '11px', padding: '6px 12px', height: '32px' }}
                            onClick={handleGenerateSpecsSheet}
                            disabled={isGeneratingSheet}
                          >
                            ⚡ Generate Sheet
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Hero Product Summary Header Card */}
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                          <div style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.2px' }}>
                            {activeProduct.name || activeProduct.sku}
                          </div>
                          {activeProduct.client_description && activeProduct.client_description !== activeProduct.name && (
                            <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                              {activeProduct.client_description}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          {activeProduct.one_to_one_code && (
                            <span className="badge b-info" style={{ fontSize: '11px', padding: '4px 10px', fontWeight: 700, fontFamily: 'monospace' }}>
                              {activeProduct.one_to_one_code}
                            </span>
                          )}
                          <span className="badge b-ghost" style={{ fontSize: '11px', padding: '4px 8px', fontFamily: 'monospace' }}>
                            SKU: {activeProduct.sku}
                          </span>
                          <span className={`badge ${activeProduct.selection?.toLowerCase().includes('non') ? 'b-ghost' : 'b-success'}`} style={{ fontSize: '11px', padding: '4px 10px', fontWeight: 700 }}>
                            {activeProduct.selection || 'Selection'}
                          </span>
                        </div>
                      </div>

                      {/* Quick Specs Badges */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', paddingTop: '6px', borderTop: '1px solid var(--border)' }}>
                        {activeProduct.brand && (
                          <span style={{ fontSize: '11px', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: '6px', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                            Brand: <strong>{activeProduct.brand}</strong>
                          </span>
                        )}
                        {activeProduct.family && (
                          <span style={{ fontSize: '11px', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: '6px', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                            Family: <strong>{activeProduct.family}</strong>
                          </span>
                        )}
                        {activeProduct.category && (
                          <span style={{ fontSize: '11px', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: '6px', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                            Category: <strong>{activeProduct.category}</strong>
                          </span>
                        )}
                        {activeProduct.lighting_type && (
                          <span style={{ fontSize: '11px', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: '6px', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                            Type: <strong>{activeProduct.lighting_type}</strong>
                          </span>
                        )}
                        {activeProduct.local_or_import && (
                          <span style={{ fontSize: '11px', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: '6px', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                            Origin: <strong>{activeProduct.local_or_import}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Master 3-Column Specifications Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
                      
                      {/* ========================================================
                          COLUMN 1: VISUAL ASSETS & PDF DATASHEET
                          ======================================================== */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {/* Product Photo Card */}
                        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                              📷 Product Visual Asset
                            </span>
                            {activeProduct.image_url && (
                              <span className="badge b-success" style={{ fontSize: '9px', padding: '1px 6px' }}>Linked</span>
                            )}
                          </div>
                          <div style={{ position: 'relative', width: '100%', aspectRatio: '4/3', background: 'var(--bg-secondary)', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {activeProduct.image_url ? (
                              <img
                                src={activeProduct.image_url.startsWith('http') ? activeProduct.image_url : `${API_BASE}${activeProduct.image_url}`}
                                alt={activeProduct.name}
                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                              />
                            ) : (
                              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)' }}>
                                <span style={{ fontSize: '32px', display: 'block', marginBottom: '8px', opacity: 0.6 }}>📷</span>
                                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>No Visual Photo Provided</div>
                                <div style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', marginTop: '2px' }}>Add a photo URL in column F of the Google Sheet</div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Technical / CAD Drawing Card */}
                        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                              📐 Technical Dimension / CAD Drawing
                            </span>
                            {activeProduct.technical_image_url && (
                              <span className="badge b-success" style={{ fontSize: '9px', padding: '1px 6px' }}>Linked</span>
                            )}
                          </div>
                          <div style={{ position: 'relative', width: '100%', aspectRatio: '4/3', background: 'var(--bg-secondary)', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {activeProduct.technical_image_url ? (
                              <img
                                src={activeProduct.technical_image_url.startsWith('http') ? activeProduct.technical_image_url : `${API_BASE}${activeProduct.technical_image_url}`}
                                alt={`${activeProduct.name} - Technical`}
                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                              />
                            ) : (
                              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)' }}>
                                <span style={{ fontSize: '32px', display: 'block', marginBottom: '8px', opacity: 0.6 }}>📐</span>
                                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>No CAD Drawing Provided</div>
                                <div style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', marginTop: '2px' }}>Add a technical drawing URL in column G of the Google Sheet</div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Official PDF Datasheet Button */}
                        {(activeProduct.qr_link || activeProduct.spec_sheet_url) && (
                          <a 
                            href={activeProduct.qr_link || activeProduct.spec_sheet_url} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="btn btn-outline" 
                            style={{ width: '100%', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', padding: '10px' }}
                          >
                            <FileText size={15} color="var(--text-info)" /> Open Official Spec Sheet (PDF) ↗
                          </a>
                        )}
                      </div>

                      {/* ========================================================
                          COLUMN 2: LIGHTING PERFORMANCE & ELECTRICAL
                          ======================================================== */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {/* Optical Metrics KPI Grid */}
                        <div className="card" style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '18px' }}>
                          <h4 style={{ margin: '0 0 14px 0', fontSize: '13px', fontWeight: 700, color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            💡 Lighting Performance & Optical Metrics
                          </h4>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>System Power (W)</span>
                              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                                {activeProduct.system_power ? `${activeProduct.system_power} W` : '—'}
                              </div>
                            </div>

                            <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Color Temp (CCT)</span>
                              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                                {activeProduct.kelvin || '—'}
                              </div>
                            </div>

                            <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Color Rendering</span>
                              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                                {activeProduct.cri ? (String(activeProduct.cri).toUpperCase().startsWith('CRI') ? activeProduct.cri : `CRI ${activeProduct.cri}`) : '—'}
                              </div>
                            </div>

                            <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Beam Angle</span>
                              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                                {activeProduct.beam_angle || '—'}
                              </div>
                            </div>

                            <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Ingress Protection</span>
                              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                                {activeProduct.ip_rating ? (String(activeProduct.ip_rating).toUpperCase().startsWith('IP') || String(activeProduct.ip_rating).toLowerCase().includes('non') ? activeProduct.ip_rating : `IP${activeProduct.ip_rating}`) : '—'}
                              </div>
                            </div>

                            <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Lighting Type</span>
                              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                                {activeProduct.lighting_type || '—'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Dimming, Driver & Light Source Specifications */}
                        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                          <h4 style={{ margin: '0 0 14px 0', fontSize: '13px', fontWeight: 700, color: 'var(--text-warning)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            ⚡ Dimming, Drivers & Light Source
                          </h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Dimmable</span>
                              <strong>{activeProduct.dimmable || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Dimming Protocol</span>
                              <strong className={activeProduct.dimming_protocol ? "badge b-info" : ""} style={{ fontSize: '11px', padding: '2px 8px' }}>
                                {activeProduct.dimming_protocol || 'On-Off'}
                              </strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Driver Included</span>
                              <strong>{activeProduct.driver_incl || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Light Source Included</span>
                              <strong>{activeProduct.light_source_incl || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Light Source Type</span>
                              <strong>{activeProduct.light_source_type || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Ceiling Cutout</span>
                              <strong style={{ fontFamily: 'monospace' }}>{activeProduct.cutout || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Finish / Color</span>
                              <strong>{activeProduct.color || '—'}</strong>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* ========================================================
                          COLUMN 3: PROJECT SPECIFICATIONS & WETWORKS
                          ======================================================== */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {/* Project & 1-to-1 Specifications Card */}
                        <div className="card" style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '18px' }}>
                          <h4 style={{ margin: '0 0 14px 0', fontSize: '13px', fontWeight: 700, color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            📋 Project & Catalog Classification
                          </h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>1-to-1 Code</span>
                              <strong style={{ fontFamily: 'monospace', color: 'var(--text-info)' }}>{activeProduct.one_to_one_code || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>FOH Code</span>
                              <strong>{activeProduct.foh_code_description || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Client Description</span>
                              <strong>{activeProduct.client_description || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Family</span>
                              <strong>{activeProduct.family || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Category</span>
                              <strong>{activeProduct.category || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Brand</span>
                              <strong>{activeProduct.brand || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Selection Status</span>
                              <strong>{activeProduct.selection || '—'}</strong>
                            </div>
                          </div>
                        </div>

                        {/* Procurement & Sourcing Card */}
                        <div className="card" style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '18px' }}>
                          <h4 style={{ margin: '0 0 14px 0', fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            📦 Procurement & Compliance
                          </h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Local / Import</span>
                              <strong>{activeProduct.local_or_import || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Consignment</span>
                              <strong>{activeProduct.consignment || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Redlist</span>
                              <strong>{activeProduct.red_list || '—'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>First Fix</span>
                              <strong>{activeProduct.first_fix || '—'}</strong>
                            </div>
                          </div>
                        </div>

                        {/* Wetworks & Installation Specifications Card */}
                        <div className="card" style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '18px' }}>
                          <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', fontWeight: 700, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            🌊 Wetworks & Installation Constraints
                          </h4>
                          <div style={{ 
                            background: 'rgba(245, 158, 11, 0.06)', 
                            border: '1px solid rgba(245, 158, 11, 0.25)', 
                            borderRadius: '8px', 
                            padding: '12px 14px', 
                            fontSize: '12px', 
                            lineHeight: '1.6', 
                            color: 'var(--text-primary)',
                            whiteSpace: 'pre-line',
                            fontFamily: activeProduct.wetworks ? 'inherit' : 'sans-serif'
                          }}>
                            {activeProduct.wetworks ? activeProduct.wetworks : 'No special wetworks or installation constraints specified.'}
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                )}

                {/* 2. COSTING & COMMERCIAL STRUCTURE VIEW */}
                {activeTab === 'costing' && (
                  <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    
                    {/* 1. TOP COMMERCIAL KPI SUMMARY CARDS */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                      
                      {/* PM Cost Price */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                        <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                          PM Internal Cost Price
                        </span>
                        <div style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', marginTop: '6px', fontFamily: 'monospace' }}>
                          R {formatNum2((activeProduct.unitCost || activeProduct.cost_price || 0))}
                        </div>
                        <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                          Base Cost for PMs & Quoting
                        </span>
                      </div>

                      {/* Admin Only: Confidential Factory / Supplier Cost */}
                      {isAdmin && (
                        <div style={{ background: 'rgba(239, 68, 68, 0.04)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '12px', padding: '16px 18px' }}>
                          <span style={{ fontSize: '10px', color: '#ef4444', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Lock size={12} /> True Factory Cost (Supplier)
                          </span>
                          <div style={{ fontSize: '22px', fontWeight: 700, color: '#ef4444', marginTop: '6px' }}>
                            R {formatNum2((activeProduct.supplierCost ?? activeProduct.supplier_cost ?? activeProduct.cost_price ?? 0))}
                          </div>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            Palladium SUPPLIER Local Cost
                          </span>
                        </div>
                      )}

                      {/* RRP Selling Price */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                        <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                          RRP Selling Price (Excl. VAT)
                        </span>
                        <div style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', marginTop: '6px', fontFamily: 'monospace' }}>
                          R {formatNum2((activeProduct.retailPrice || activeProduct.retail_price || 0))}
                        </div>
                        <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                          R {formatNum2(((activeProduct.retailPrice || activeProduct.retail_price || 0) * 1.15))} (Incl. 15% VAT)
                        </span>
                      </div>

                      {/* Gross Profit Margin % & Markup */}
                      <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px 18px' }}>
                        <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                          📈 Profit Margin & Mark-Up
                        </span>
                        <div style={{ fontSize: '22px', fontWeight: 700, color: '#10b981', marginTop: '6px' }}>
                          {activeProduct.retailPrice > 0 ? (((activeProduct.retailPrice - activeProduct.unitCost) / activeProduct.retailPrice) * 100).toFixed(1) : '0.0'}% Margin
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Mark-Up: {activeProduct.unitCost > 0 ? (((activeProduct.retailPrice - activeProduct.unitCost) / activeProduct.unitCost) * 100).toFixed(1) : '0.0'}%
                        </span>
                      </div>

                      {/* Total Warehouse Stock Valuation */}
                      {(() => {
                        const onHandVal = typeof activeProduct.stock_on_hand === 'number' ? activeProduct.stock_on_hand : (activeProduct.stock ?? 0);
                        const unitCostVal = activeProduct.unitCost || activeProduct.cost_price || 0;

                        return (
                          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px 18px' }}>
                            <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                              🏢 Total Stock Valuation
                            </span>
                            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '6px' }}>
                              R {formatNum2((onHandVal * unitCostVal))}
                            </div>
                            <span style={{ fontSize: '11px', color: '#10b981', fontWeight: 600 }}>
                              {onHandVal} {activeProduct.unit_of_measure || 'EA'} Physical On Hand
                            </span>
                          </div>
                        );
                      })()}

                    </div>

                    {/* 2. VENDOR & COMMERCIAL PROCUREMENT DETAILS (LIST TABLE) */}
                    <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                          🏢 Vendor & Commercial Procurement List
                        </h4>
                        <span className="badge b-success" style={{ fontSize: '10px', padding: '3px 8px' }}>
                          Source: Palladium tblInvVend
                        </span>
                      </div>

                      {(() => {
                        const rawVendors = activeProduct.supplier_details_json;
                        const vendorList = Array.isArray(rawVendors) 
                          ? rawVendors 
                          : (rawVendors && typeof rawVendors === 'object' && Object.keys(rawVendors).length > 0 ? [rawVendors] : []);

                        if (vendorList.length === 0) {
                          return (
                            <div style={{ textAlign: 'center', padding: '24px 16px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px dashed var(--border)' }}>
                              <div style={{ fontSize: '20px', marginBottom: '4px' }}>📦</div>
                              <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                No alternate vendors or procurement price lists linked in Palladium.
                              </p>
                            </div>
                          );
                        }

                        return (
                          <div style={{ overflowX: 'auto' }}>
                            <table className="table" style={{ width: '100%', fontSize: '12px', margin: 0, textAlign: 'left', whiteSpace: 'nowrap' }}>
                              <thead>
                                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                                  <th style={{ padding: '8px 12px' }}>Number</th>
                                  <th style={{ padding: '8px 12px' }}>Vendor Name</th>
                                  <th style={{ padding: '8px 12px' }}>Vendor Item Code</th>
                                  <th style={{ padding: '8px 12px' }}>Vendor Item Description</th>
                                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Warranty</th>
                                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Vendor Price</th>
                                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Exchange</th>
                                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Local Price</th>
                                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Disc %</th>
                                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Landed Cost Factor %</th>
                                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Estimated Landed</th>
                                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Preferred</th>
                                </tr>
                              </thead>
                              <tbody>
                                {vendorList.map((vend, idx) => (
                                  <tr key={idx}>
                                    <td style={{ padding: '9px 12px', fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-primary)' }}>
                                      {vend.vendor_number || vend.vend_code || vend.vendor_name || '-'}
                                    </td>
                                    <td style={{ padding: '9px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                      {vend.vendor_name || vend.vend_code || '-'}
                                    </td>
                                    <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-info)' }}>
                                      {vend.vendor_item_code || vend.vend_item_code || '-'}
                                    </td>
                                    <td style={{ padding: '9px 12px', color: 'var(--text-secondary)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                      {vend.vendor_item_desc || vend.vend_item_desc || '-'}
                                    </td>
                                    <td style={{ padding: '9px 10px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                      {vend.warranty_days !== undefined ? vend.warranty_days : 0}
                                    </td>
                                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 600 }}>
                                      {(vend.vendor_price !== undefined ? vend.vendor_price : (vend.vend_price || 0)).toFixed(2)}
                                    </td>
                                    <td style={{ padding: '9px 10px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                      {(vend.exchange_rate !== undefined ? vend.exchange_rate : 1.0).toFixed(4)}
                                    </td>
                                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>
                                      {(vend.local_price !== undefined ? vend.local_price : (vend.vend_local_price || 0)).toFixed(2)}
                                    </td>
                                    <td style={{ padding: '9px 10px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                      {(vend.discount_pct !== undefined ? vend.discount_pct : 0).toFixed(2)}
                                    </td>
                                    <td style={{ padding: '9px 10px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                      {(vend.landed_cost_factor_pct !== undefined ? vend.landed_cost_factor_pct : 0).toFixed(2)}
                                    </td>
                                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>
                                      {(vend.estimated_landed !== undefined ? vend.estimated_landed : (vend.local_price || 0)).toFixed(2)}
                                    </td>
                                    <td style={{ padding: '9px 10px', textAlign: 'center' }}>
                                      {vend.is_preferred ? (
                                        <span style={{ color: '#10b981', fontSize: '14px', fontWeight: 700 }}>
                                          ☑
                                        </span>
                                      ) : (
                                        <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>☐</span>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      })()}
                    </div>

                    {/* 3. LIVE INVENTORY & WAREHOUSE LOCATION BREAKDOWN */}
                    <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', background: 'var(--bg-primary)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700 }}>🏢 Live Warehouse Stock & Allocations</h4>
                        <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          Unit of Measure: <strong>{activeProduct.unit_of_measure || 'EA'}</strong> | Lead Time: <strong>{activeProduct.lead_time || 'In Stock'}</strong>
                        </span>
                      </div>

                      {(() => {
                        const availVal = typeof activeProduct.stock_available === 'number' ? activeProduct.stock_available : (activeProduct.stock ?? 0);
                        const onHandVal = typeof activeProduct.stock_on_hand === 'number' ? activeProduct.stock_on_hand : 0;
                        const allocVal = activeProduct.stock_allocated || 0;
                        const onOrderVal = activeProduct.stock_on_order || 0;

                        return (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
                              <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Available to Sell</span>
                              <div style={{ fontSize: '20px', fontWeight: 700, color: availVal > 0 ? '#10b981' : (availVal === 0 ? 'var(--text-secondary)' : 'var(--text-danger)'), marginTop: '4px' }}>
                                {availVal}
                              </div>
                            </div>

                            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
                              <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Physical On Hand</span>
                              <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
                                {onHandVal}
                              </div>
                            </div>

                            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
                              <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Allocated to Orders</span>
                              <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-warning)', marginTop: '4px' }}>
                                {allocVal}
                              </div>
                            </div>

                            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
                              <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Incoming (On PO)</span>
                              <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-info)', marginTop: '4px' }}>
                                {onOrderVal}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Detailed Location & Bin Breakdown Rows */}
                      {(() => {
                        const rawLocs = activeProduct.stock_locations_json;
                        let locList = [];
                        if (Array.isArray(rawLocs)) {
                          locList = rawLocs;
                        } else if (rawLocs && typeof rawLocs === 'object') {
                          locList = Object.entries(rawLocs).map(([locName, locData]) => ({
                            location: locName,
                            bin_code: 'DEFAULT',
                            bin_desc: 'General Location',
                            on_hand: locData.on_hand || 0,
                            avail: locData.avail || 0,
                            alloc: locData.alloc || 0
                          }));
                        }

                        if (locList.length === 0) {
                          return (
                            <div style={{ textAlign: 'center', padding: '16px', fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
                              No location or bin allocation records found. All stock managed under standard inventory.
                            </div>
                          );
                        }

                        return (
                          <div style={{ border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
                            <div style={{ background: 'var(--bg-secondary)', padding: '8px 12px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                              Warehouse & Bin Breakdown
                            </div>
                            <table className="table" style={{ width: '100%', fontSize: '12px', margin: 0 }}>
                              <thead>
                                <tr style={{ background: 'var(--bg-primary)' }}>
                                  <th style={{ padding: '8px 12px' }}>Warehouse / Location</th>
                                  <th style={{ padding: '8px 12px' }}>Bin / Shelf / Zone</th>
                                  <th style={{ textAlign: 'right', padding: '8px 12px' }}>Physical On Hand</th>
                                  <th style={{ textAlign: 'right', padding: '8px 12px' }}>Available to Sell</th>
                                  <th style={{ textAlign: 'right', padding: '8px 12px' }}>Allocated</th>
                                </tr>
                              </thead>
                              <tbody>
                                {locList.map((loc, idx) => (
                                  <tr key={idx}>
                                    <td style={{ fontWeight: 600, padding: '9px 12px' }}>
                                      {loc.location === 'STOCK' ? '🏢 Main Warehouse (STOCK)' : loc.location === 'PROJECT' ? '📋 Project Allocated (PROJECT)' : loc.location === 'FAULT' ? '⚠️ Fault / QA (FAULT)' : (loc.location || 'Warehouse')}
                                    </td>
                                    <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-info)' }}>
                                      {loc.bin_code && loc.bin_code !== 'DEFAULT' ? `📍 ${loc.bin_code}` : 'Standard Bin'}
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)', padding: '9px 12px' }}>
                                      {loc.on_hand || 0}
                                    </td>
                                    <td style={{ textAlign: 'right', color: '#10b981', fontWeight: 700, padding: '9px 12px' }}>
                                      {loc.avail || 0}
                                    </td>
                                    <td style={{ textAlign: 'right', color: 'var(--text-warning)', fontWeight: 600, padding: '9px 12px' }}>
                                      {loc.alloc || 0}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      })()}
                    </div>

                    {/* 4. DISCREET ERP SYNC FOOTER */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '14px', fontSize: '11px', color: 'var(--text-secondary)', padding: '2px 4px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }}></span>
                        ERP Data Source: <strong>paldbOnetoOneLive</strong>
                      </span>
                      <span>•</span>
                      <span>Last Synced: <strong>{(() => {
                        const d = activeProduct.palladium_last_synced_at;
                        if (!d) return 'Live';
                        const str = String(d);
                        const dateObj = !str.endsWith('Z') && !str.includes('+') ? new Date(str + 'Z') : new Date(str);
                        return isNaN(dateObj.getTime()) ? 'Live' : dateObj.toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
                      })()}</strong></span>
                    </div>

                  </div>
                )}

                {/* 3. STOCK HISTORY VIEW (LIVE PALLADIUM AUDIT TRAIL) */}
                {activeTab === 'history' && (
                  <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    
                    {/* SVG Stock level Trend Area Chart */}
                    <StockTrendChart 
                      chartPoints={stockHistoryData?.chart_points || []} 
                      currentStock={activeProduct.stock_on_hand || activeProduct.stock || 0} 
                    />

                    {/* Stock Movements Log ledger */}
                    <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', background: 'var(--bg-primary)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                          📦 Stock Movement Transaction Log
                        </h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <button 
                            className="btn btn-ghost btn-sm" 
                            style={{ fontSize: '11px', padding: '4px 10px', height: '28px' }}
                            onClick={() => fetchStockHistory(activeProduct.sku)}
                            disabled={isLoadingStockHistory}
                          >
                            <RefreshCw size={12} className={isLoadingStockHistory ? 'spin' : ''} /> Refresh History
                          </button>
                          <span className="badge b-success" style={{ fontSize: '10px', padding: '3px 8px' }}>
                            Source: Palladium ERP Ledger
                          </span>
                        </div>
                      </div>

                      {isLoadingStockHistory ? (
                        <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                          <RefreshCw size={20} className="spin" style={{ marginBottom: '8px' }} />
                          <div>Loading live stock movement transactions from Palladium ERP...</div>
                        </div>
                      ) : stockHistoryData?.transactions && stockHistoryData.transactions.length > 0 ? (
                        <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '8px' }}>
                          <table className="table" style={{ width: '100%', fontSize: '12px', margin: 0, textAlign: 'left' }}>
                            <thead>
                              <tr style={{ background: 'var(--bg-secondary)' }}>
                                <th style={{ padding: '8px 12px' }}>Date</th>
                                <th style={{ padding: '8px 12px' }}>Transaction Type</th>
                                <th style={{ padding: '8px 12px' }}>Reference Document</th>
                                <th style={{ textAlign: 'right', padding: '8px 12px' }}>Quantity Changed</th>
                                <th style={{ textAlign: 'right', padding: '8px 12px' }}>Running Balance</th>
                                <th style={{ padding: '8px 12px' }}>Handled By</th>
                              </tr>
                            </thead>
                            <tbody>
                              {stockHistoryData.transactions.map((t, idx) => (
                                <tr key={idx}>
                                  <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>{t.date}</td>
                                  <td style={{ padding: '10px 12px' }}>
                                    <span className={`badge ${
                                      t.type.includes('Receipt') || t.type.includes('GRV') ? 'b-success' : 
                                      t.type.includes('Sales') || t.type.includes('Invoice') ? 'b-danger' : 
                                      'b-warning'
                                    }`} style={{ fontSize: '9.5px', padding: '2px 8px', fontWeight: 700 }}>
                                      {t.type}
                                    </span>
                                  </td>
                                  <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: 'var(--text-info)', fontWeight: 600 }}>
                                    {t.doc_number} {t.reference && t.reference !== 'Supplier' && t.reference !== 'Customer' ? `(${t.reference})` : ''}
                                  </td>
                                  <td style={{ textAlign: 'right', padding: '10px 12px', fontWeight: 700, color: t.qty > 0 ? '#10b981' : 'var(--text-danger)' }}>
                                    {t.qty_display}
                                  </td>
                                  <td style={{ textAlign: 'right', padding: '10px 12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                    {t.balance}
                                  </td>
                                  <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>
                                    {t.handled_by || 'System'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div style={{ textAlign: 'center', padding: '36px 16px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px dashed var(--border)' }}>
                          <div style={{ fontSize: '24px', marginBottom: '6px' }}>📦</div>
                          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                            No stock movement transactions recorded in Palladium ERP for this item.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. LINKED ACCESSORIES & DRIVERS VIEW */}
                {activeTab === 'accessories' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '16px 20px', background: 'var(--bg-primary)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                        <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          ⚡ Linked Drivers, Bezels & Accessories
                        </h4>
                        <span style={{ fontSize: '11px', color: '#10b981', display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'rgba(16, 185, 129, 0.1)', padding: '4px 10px', borderRadius: '6px', fontWeight: 600 }}>
                          🔒 Read-Only • Managed by Google Sheet (Col AE)
                        </span>
                      </div>
                      
                      {/* READ-ONLY SOURCE OF TRUTH BANNER */}
                      <div style={{ background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '10px', padding: '12px 18px', marginBottom: '18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', fontSize: '12.5px', color: 'var(--text-primary)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <ShieldCheck size={20} color="#10b981" style={{ flexShrink: 0 }} />
                          <div>
                            <strong>Google Sheet Single Source of Truth:</strong> Linked drivers, mounting kits, and accessories for this fitting are synchronized directly from <strong>Column AE</strong> (<em>Linked Accessories / Drivers</em>) of the Master Google Sheet. Manual editing in the portal is disabled to keep your sheet 100% authoritative.
                          </div>
                        </div>
                        {specsSheetInfo.spreadsheet_url && (
                          <a 
                            href={specsSheetInfo.spreadsheet_url} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="btn btn-ghost btn-sm" 
                            style={{ border: '1px solid var(--border)', fontSize: '11px', padding: '6px 12px', height: '32px', display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
                          >
                            <ExternalLink size={13} /> Edit in Sheet ↗
                          </a>
                        )}
                      </div>

                      {/* ACCESSORIES TABLE */}
                      {isLoadingAccessories ? (
                        <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading linked accessories...</div>
                      ) : accessoriesList.length === 0 ? (
                        <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '13px', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
                          No drivers or accessories linked in Column AE of the Google Sheet for SKU: <code>{activeProduct.sku}</code>
                        </div>
                      ) : (
                        <div className="table-responsive">
                          <table className="table" style={{ width: '100%', fontSize: '12px' }}>
                            <thead>
                              <tr style={{ background: 'var(--bg-secondary)' }}>
                                <th>Relationship</th>
                                <th>Accessory SKU</th>
                                <th>Description / Name</th>
                                <th style={{ textAlign: 'right' }}>RRP Price</th>
                                <th style={{ textAlign: 'center' }}>Stock Qty</th>
                                <th style={{ textAlign: 'center' }}>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {accessoriesList.map((acc) => {
                                const stockQty = acc.stock || 0;
                                return (
                                  <tr key={acc.id}>
                                    <td>
                                      <span className="badge b-info" style={{ fontSize: '10px', padding: '2px 8px' }}>
                                        {acc.relationship_type}
                                      </span>
                                    </td>
                                    <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-info)' }}>{acc.sku}</td>
                                    <td style={{ fontWeight: 600 }}>{acc.name}</td>
                                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>R {formatNum2((acc.retail_price || 0))}</td>
                                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{stockQty}</td>
                                    <td style={{ textAlign: 'center' }}>
                                      <span className={`badge ${stockQty > 0 ? 'b-success' : 'b-danger'}`} style={{ fontSize: '9.5px', padding: '2px 7px' }}>
                                        {stockQty > 0 ? 'In Stock' : 'Out of Stock'}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
  );
}
