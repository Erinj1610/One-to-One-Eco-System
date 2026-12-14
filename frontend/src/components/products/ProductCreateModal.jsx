import React from 'react';
import { Plus, ShieldAlert } from 'lucide-react';

export default function ProductCreateModal({
  filterOptions, handleCreateProduct, newBrand, newCategory, newCreatedByName, newIsPendingPalladium, newName, newPendingNotes, newRetailPrice, newSku, newSourceRef, newStock, newSupplier, newUnitCost, setNewBrand, setNewCategory, setNewCreatedByName, setNewIsPendingPalladium, setNewName, setNewPendingNotes, setNewRetailPrice, setNewSku, setNewSourceRef, setNewStock, setNewSupplier, setNewUnitCost, setShowCreateModal,
}) {
  return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '20px' }}>
          <div className="card" style={{ width: '100%', maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto', borderRadius: '16px', border: '1px solid var(--border)', background: 'var(--bg-primary)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>✨</span> Add New Product
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Create an ad-hoc or catalog product immediately for quotes and orders.
                </p>
              </div>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="btn btn-ghost btn-sm"
                style={{ borderRadius: '50%', width: '32px', height: '32px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProduct} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* STATUS BANNER */}
              <div style={{ background: newIsPendingPalladium ? 'rgba(239, 68, 68, 0.08)' : 'rgba(16, 185, 129, 0.08)', border: newIsPendingPalladium ? '1px solid rgba(239, 68, 68, 0.25)' : '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <ShieldAlert size={18} color={newIsPendingPalladium ? '#ef4444' : '#10b981'} />
                  <div>
                    <strong style={{ fontSize: '12.5px', color: newIsPendingPalladium ? '#ef4444' : '#10b981' }}>
                      {newIsPendingPalladium ? 'Queue for Palladium Verification' : 'Verified / Pre-existing in ERP'}
                    </strong>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      {newIsPendingPalladium ? 'Notifies inventory manager to create this item in Palladium.' : 'Product is already live in Palladium ERP.'}
                    </div>
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', cursor: 'pointer', fontWeight: 600 }}>
                  <input 
                    type="checkbox" 
                    checked={newIsPendingPalladium} 
                    onChange={e => setNewIsPendingPalladium(e.target.checked)} 
                  />
                  Pending
                </label>
              </div>

              {/* SKU & NAME */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    Product SKU *
                  </label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. DL-28402-FW"
                    className="form-control"
                    value={newSku}
                    onChange={e => setNewSku(e.target.value)}
                    style={{ fontFamily: 'monospace', fontWeight: 600 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    Description / Product Name *
                  </label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Downlight Entero RD-S 14W 2700K White"
                    className="form-control"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                  />
                </div>
              </div>

              {/* CATEGORY & SUPPLIER & BRAND */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    Category
                  </label>
                  <input 
                    type="text"
                    list="category-suggestions"
                    placeholder="Downlight"
                    className="form-control"
                    value={newCategory}
                    onChange={e => setNewCategory(e.target.value)}
                  />
                  <datalist id="category-suggestions">
                    {filterOptions.categories.map(c => <option key={c} value={c} />)}
                  </datalist>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    Supplier
                  </label>
                  <input 
                    type="text"
                    list="supplier-suggestions"
                    placeholder="ELDC"
                    className="form-control"
                    value={newSupplier}
                    onChange={e => setNewSupplier(e.target.value)}
                  />
                  <datalist id="supplier-suggestions">
                    {filterOptions.suppliers.map(s => <option key={s} value={s} />)}
                  </datalist>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    Brand / Family
                  </label>
                  <input 
                    type="text"
                    placeholder="Delta Light"
                    className="form-control"
                    value={newBrand}
                    onChange={e => setNewBrand(e.target.value)}
                  />
                </div>
              </div>

              {/* PRICING & INITIAL STOCK */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    Unit Cost (R)
                  </label>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="form-control"
                    value={newUnitCost}
                    onChange={e => setNewUnitCost(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    RRP Retail Price (R)
                  </label>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="form-control"
                    value={newRetailPrice}
                    onChange={e => setNewRetailPrice(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    Initial Stock Qty
                  </label>
                  <input 
                    type="number"
                    className="form-control"
                    value={newStock}
                    onChange={e => setNewStock(e.target.value)}
                  />
                </div>
              </div>

              {/* QUOTER AUDIT TRACKING */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    Quoter / Created By Name
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. Dani / Erin"
                    className="form-control"
                    value={newCreatedByName}
                    onChange={e => setNewCreatedByName(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                    Source Quote / Project Ref
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. Q-2026-041 or Waters Edge"
                    className="form-control"
                    value={newSourceRef}
                    onChange={e => setNewSourceRef(e.target.value)}
                  />
                </div>
              </div>

              {/* NOTES */}
              <div>
                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
                  Inventory Notes / Palladium Instructions
                </label>
                <textarea 
                  rows={2}
                  placeholder="Special instructions or supplier part code for accounting/inventory..."
                  className="form-control"
                  style={{ fontSize: '12px', resize: 'vertical' }}
                  value={newPendingNotes}
                  onChange={e => setNewPendingNotes(e.target.value)}
                />
              </div>

              {/* MODAL ACTIONS */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <button 
                  type="button" 
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Plus size={14} /> Create Product
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
