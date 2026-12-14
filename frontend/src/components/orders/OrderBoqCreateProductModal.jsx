import React from 'react';
import { Check, RefreshCw } from 'lucide-react';

export default function OrderBoqCreateProductModal({
  boqCustomBrand, boqCustomCategory, boqCustomCost, boqCustomName, boqCustomRetail, boqCustomSku, boqCustomSupplier, handleCreateCustomProductInBOQ, isCreatingBoqProduct, selectedOrderId, setBoqCustomBrand, setBoqCustomCategory, setBoqCustomCost, setBoqCustomName, setBoqCustomRetail, setBoqCustomSku, setBoqCustomSupplier, setShowBoqCreateProductModal,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1300, padding: '20px'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '520px', borderRadius: '16px', background: 'var(--bg-primary)', border: '1px solid var(--border)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>✨</span> Add New Product to Quote / Order
                </h3>
                <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  Will be inserted into BOQ for <strong style={{ color: 'var(--text-info)' }}>{selectedOrderId ? `Order #${selectedOrderId}` : 'Current Quote'}</strong>
                </span>
              </div>
              <button 
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '4px' }}
                onClick={() => setShowBoqCreateProductModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCustomProductInBOQ} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              <div style={{ background: 'rgba(239, 68, 68, 0.06)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '8px', padding: '10px 14px', fontSize: '11.5px', color: 'var(--text-primary)' }}>
                <strong>🔴 Pending Palladium Queue:</strong> Item will be active in your BOQ and client quotes immediately. Accounting will receive an alert to set it up in Palladium ERP.
              </div>

              {/* SKU & NAME */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Proposed SKU *
                  </label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. DL-TEMP-01"
                    className="form-control"
                    style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '12px' }}
                    value={boqCustomSku}
                    onChange={e => setBoqCustomSku(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Description / Product Name *
                  </label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. Custom Trimless Downlight 3000K"
                    className="form-control"
                    style={{ fontSize: '12px' }}
                    value={boqCustomName}
                    onChange={e => setBoqCustomName(e.target.value)}
                  />
                </div>
              </div>

              {/* CATEGORY, SUPPLIER & BRAND */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Category
                  </label>
                  <input 
                    type="text"
                    placeholder="Downlight"
                    className="form-control"
                    style={{ fontSize: '12px' }}
                    value={boqCustomCategory}
                    onChange={e => setBoqCustomCategory(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Supplier
                  </label>
                  <input 
                    type="text"
                    placeholder="ELDC"
                    className="form-control"
                    style={{ fontSize: '12px' }}
                    value={boqCustomSupplier}
                    onChange={e => setBoqCustomSupplier(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Brand
                  </label>
                  <input 
                    type="text"
                    placeholder="Delta Light"
                    className="form-control"
                    style={{ fontSize: '12px' }}
                    value={boqCustomBrand}
                    onChange={e => setBoqCustomBrand(e.target.value)}
                  />
                </div>
              </div>

              {/* PRICING */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Unit Cost Price (R)
                  </label>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="form-control"
                    style={{ fontSize: '12.5px', fontWeight: 600 }}
                    value={boqCustomCost}
                    onChange={e => setBoqCustomCost(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    RRP Retail Price (R)
                  </label>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="form-control"
                    style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-success)' }}
                    value={boqCustomRetail}
                    onChange={e => setBoqCustomRetail(e.target.value)}
                  />
                </div>
              </div>

              {/* ACTIONS */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '14px', marginTop: '4px' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowBoqCreateProductModal(false)}
                  disabled={isCreatingBoqProduct}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary btn-sm"
                  disabled={isCreatingBoqProduct || !boqCustomSku.trim() || !boqCustomName.trim()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
                >
                  {isCreatingBoqProduct ? <RefreshCw size={13} className="spin" /> : <Check size={13} />}
                  {isCreatingBoqProduct ? 'Creating...' : 'Create & Add to BOQ'}
                </button>
              </div>

            </form>
          </div>
        </div>
  );
}
