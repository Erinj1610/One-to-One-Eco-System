import React from 'react';
import { Check, Edit, RefreshCw } from 'lucide-react';

export default function ProductRemapModal({
  handleExecuteRemapSku, isRemapping, remapNewSku, remapTargetProduct, setRemapNewSku, setRemapTargetProduct, setShowRemapModal,
}) {
  return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '20px' }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', borderRadius: '16px', border: '1px solid var(--border)', background: 'var(--bg-primary)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Edit size={16} color="var(--primary)" /> Remap SKU to Palladium
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Updates product code and cascades to all existing quotes & orders automatically.
                </p>
              </div>
              <button 
                onClick={() => { setShowRemapModal(false); setRemapTargetProduct(null); }}
                className="btn btn-ghost btn-sm"
                style={{ borderRadius: '50%', width: '32px', height: '32px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px 16px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Current Temporary Product</div>
                <div style={{ fontSize: '14px', fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-primary)', marginTop: '2px' }}>
                  {remapTargetProduct.sku}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  {remapTargetProduct.name}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Official Palladium ERP Part Number (SKU) *
                </label>
                <input 
                  type="text"
                  required
                  placeholder="Enter official SKU created in Palladium..."
                  className="form-control"
                  style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '13px' }}
                  value={remapNewSku}
                  onChange={e => setRemapNewSku(e.target.value)}
                />
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px', display: 'block' }}>
                  Will read-only check Palladium database. If found, status becomes <strong>VERIFIED</strong>.
                </span>
              </div>

              <div style={{ background: 'rgba(14, 165, 233, 0.08)', border: '1px solid rgba(14, 165, 233, 0.25)', borderRadius: '10px', padding: '10px 14px', fontSize: '11.5px', color: 'var(--text-primary)' }}>
                <strong>Automatic Cascade:</strong> Any accepted quotes or active orders with line items pointing to <code>{remapTargetProduct.sku}</code> will be instantly re-pointed to <code>{remapNewSku}</code> with zero re-work.
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <button 
                  type="button" 
                  onClick={() => { setShowRemapModal(false); setRemapTargetProduct(null); }}
                  className="btn btn-secondary"
                  disabled={isRemapping}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  onClick={handleExecuteRemapSku}
                  disabled={isRemapping || !remapNewSku.trim()}
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  {isRemapping ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
                  {isRemapping ? 'Remapping & Verifying...' : 'Remap SKU & Verify'}
                </button>
              </div>
            </div>
          </div>
        </div>
  );
}
