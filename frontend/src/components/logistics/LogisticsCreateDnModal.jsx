import React from 'react';
import { ChevronDown, Truck, X } from 'lucide-react';

export default function LogisticsCreateDnModal({
  allOrders, dnCarrierDriver, dnDeliveryAddress, dnDirectItems, dnDispatchMethod, dnExcludedPlIds, dnIncludeBackorders, dnMode, dnNotes, dnOrderDropdownOpen, dnOrderKey, dnOrderSearchQuery, dnSelectedPlIds, dnSiteContactName, dnSiteContactPhone, dnSiteInstructions, dnTrackingNumber, dnVehicleReg, editingDnDoc, getAggregatedDnItems, getAvailablePls, getComputedBackorderItems, handleDnOrderChange, handleSaveDeliveryNote, isSavingLogistics, setDnCarrierDriver, setDnDeliveryAddress, setDnDirectItems, setDnDispatchMethod, setDnExcludedPlIds, setDnIncludeBackorders, setDnMode, setDnNotes, setDnOrderDropdownOpen, setDnOrderSearchQuery, setDnSelectedPlIds, setDnSiteContactName, setDnSiteContactPhone, setDnSiteInstructions, setDnTrackingNumber, setDnVehicleReg, setEditingDnDoc, setShowDnModal,
}) {
  return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(0,0,0,0.82)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={e => {
            if (e.target === e.currentTarget) {
              setShowDnModal(false);
              setEditingDnDoc(null);
            }
          }}
        >
          <div
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: '14px',
              width: '96vw',
              maxWidth: '1380px',
              height: '90vh',
              maxHeight: '920px',
              minHeight: '640px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 25px 60px -15px rgba(0,0,0,0.8)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Truck size={18} style={{ color: 'var(--text-success)' }} />
                  {editingDnDoc ? `Edit Delivery Note (${editingDnDoc.document_number || editingDnDoc.id})` : 'Generate Official Delivery Note (DN)'}
                </h3>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {editingDnDoc
                    ? 'Update transport method, driver details, vehicle registration, site contact, and delivery instructions'
                    : 'Dispatch existing Packing Lists (or emergency Quick Direct DN) and automatically update Order & Sales Tracker delivery metrics'}
                </span>
              </div>
              <button onClick={() => { setShowDnModal(false); setEditingDnDoc(null); }} className="btn btn-ghost btn-sm">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveDeliveryNote} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div style={{ padding: '18px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                {/* Order Selector & Mode Toggle */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '12px', alignItems: 'end' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '5px' }}>
                      Select Project & Quotation Order <span style={{ color: 'var(--text-danger)' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <div
                        onClick={() => !editingDnDoc && setDnOrderDropdownOpen(!dnOrderDropdownOpen)}
                        className="form-control"
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: editingDnDoc ? 'default' : 'pointer',
                          height: '36px',
                          background: 'var(--bg-primary)',
                          opacity: editingDnDoc ? 0.8 : 1,
                        }}
                      >
                        <span style={{ fontSize: '12.5px', color: dnOrderKey ? 'var(--text-primary)' : 'var(--text-tertiary)', fontWeight: dnOrderKey ? 700 : 400 }}>
                          {dnOrderKey
                            ? (() => {
                                const [pKey, oId] = dnOrderKey.split(':::');
                                const ord = allOrders.find(o => o.projectKey === pKey && o.id === oId);
                                return ord
                                  ? `${ord.projectName} ➔ ${ord.quote_name ? `${ord.quote_name} (${ord.id})` : ord.id}`
                                  : `${pKey} ➔ ${oId}`;
                              })()
                            : 'Select Project Order...'}
                        </span>
                        <ChevronDown size={14} />
                      </div>

                      {dnOrderDropdownOpen && (
                        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', boxShadow: '0 16px 40px rgba(0,0,0,0.6)', marginTop: '6px', maxHeight: '380px', overflowY: 'auto' }}>
                          <div style={{ padding: '10px', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, background: 'var(--bg-primary)', zIndex: 10 }}>
                            <input
                              type="text"
                              placeholder="Type to filter projects / orders..."
                              className="form-control"
                              style={{ height: '34px', fontSize: '12.5px' }}
                              value={dnOrderSearchQuery}
                              onChange={e => setDnOrderSearchQuery(e.target.value)}
                              onClick={e => e.stopPropagation()}
                              autoFocus
                            />
                          </div>
                          {allOrders
                            .filter(o => {
                              const q = dnOrderSearchQuery.toLowerCase();
                              return !q || (o.projectName || '').toLowerCase().includes(q) || (o.id || '').toLowerCase().includes(q) || (o.projectClient || '').toLowerCase().includes(q) || (o.quote_name || '').toLowerCase().includes(q);
                            })
                            .map(o => (
                              <div
                                key={`${o.projectKey}:::${o.id}`}
                                onClick={() => handleDnOrderChange(`${o.projectKey}:::${o.id}`)}
                                className="hover-row"
                                style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', cursor: 'pointer', fontSize: '12.5px', transition: 'background 0.15s' }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{o.projectName}</span>
                                  <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', background: 'rgba(59, 130, 246, 0.12)', color: 'var(--text-info)', fontFamily: 'monospace' }}>
                                    {o.id}
                                  </span>
                                </div>
                                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', marginTop: '3px' }}>
                                  <span>{o.quote_name ? `Quote: ${o.quote_name}` : 'Order'}</span>
                                  <span>Client: {o.projectClient || '—'}</span>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '3px' }}>
                    <button
                      type="button"
                      onClick={() => setDnMode('from_pl')}
                      style={{
                        border: 'none',
                        background: dnMode === 'from_pl' ? 'var(--text-success)' : 'transparent',
                        color: dnMode === 'from_pl' ? '#fff' : 'var(--text-secondary)',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      📦 From Packing List (Standard)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDnMode('quick_direct')}
                      style={{
                        border: 'none',
                        background: dnMode === 'quick_direct' ? 'var(--text-warning)' : 'transparent',
                        color: dnMode === 'quick_direct' ? '#fff' : 'var(--text-secondary)',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      ⚡ Quick Direct DN (Emergency)
                    </button>
                  </div>
                </div>

                {/* EMPTY STATE WHEN NO ORDER SELECTED */}
                {!dnOrderKey && (
                  <div style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '40px 20px',
                    background: 'var(--bg-primary)',
                    border: '1px dashed var(--border)',
                    borderRadius: '12px',
                    color: 'var(--text-secondary)',
                    textAlign: 'center',
                    gap: '12px',
                    minHeight: '320px'
                  }}>
                    <div style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '16px',
                      background: 'rgba(34, 197, 94, 0.12)',
                      color: 'var(--text-success)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Truck size={28} />
                    </div>
                    <div>
                      <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '5px' }}>
                        Select a Project & Quotation Order Above
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', maxWidth: '480px', lineHeight: 1.5 }}>
                        Choose an active order to load its boxed packing lists, enter site delivery contact and driver details, and generate the official delivery note document.
                      </div>
                    </div>
                  </div>
                )}

                {/* DISPATCH & TRANSPORT METADATA SECTION */}
                {dnOrderKey && (
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                      Site Contact & Transport Dispatch Metadata
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Dispatch Method</label>
                        <select
                          className="form-control"
                          style={{ height: '32px', fontSize: '12px', marginTop: '3px' }}
                          value={dnDispatchMethod}
                          onChange={e => setDnDispatchMethod(e.target.value)}
                        >
                          <option value="Internal Driver">Internal Driver</option>
                          <option value="Third-Party Courier">Third-Party Courier</option>
                          <option value="Client Collection">Client Collection</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Driver / Courier Name</label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ height: '32px', fontSize: '12px', marginTop: '3px' }}
                          placeholder="e.g. Sipho / DHL Express"
                          value={dnCarrierDriver}
                          onChange={e => setDnCarrierDriver(e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Vehicle Registration</label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ height: '32px', fontSize: '12px', marginTop: '3px' }}
                          placeholder="e.g. CAA 458-921"
                          value={dnVehicleReg}
                          onChange={e => setDnVehicleReg(e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Waybill / Tracking #</label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ height: '32px', fontSize: '12px', marginTop: '3px' }}
                          placeholder="Optional tracking ref"
                          value={dnTrackingNumber}
                          onChange={e => setDnTrackingNumber(e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Site Contact Person</label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ height: '32px', fontSize: '12px', marginTop: '3px' }}
                          placeholder="Site Manager / Foreman"
                          value={dnSiteContactName}
                          onChange={e => setDnSiteContactName(e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Site Contact Phone</label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ height: '32px', fontSize: '12px', marginTop: '3px' }}
                          placeholder="e.g. 082 555 1234"
                          value={dnSiteContactPhone}
                          onChange={e => setDnSiteContactPhone(e.target.value)}
                        />
                      </div>
                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Site Delivery Address</label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ height: '32px', fontSize: '12px', marginTop: '3px' }}
                          placeholder="Full street address for delivery"
                          value={dnDeliveryAddress}
                          onChange={e => setDnDeliveryAddress(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* MODE A: SELECT EXISTING PACKING LISTS */}
                {dnOrderKey && dnMode === 'from_pl' && (() => {
                  const availablePls = getAvailablePls();
                  const dnItems = getAggregatedDnItems();

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          Target Packing List to Dispatch (1 Delivery Note = 1 Packing List)
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Select the specific packing list for this document
                        </span>
                      </div>

                      {availablePls.length === 0 ? (
                        <div style={{ padding: '20px', textAlign: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-tertiary)', fontSize: '12px' }}>
                          No pending Packing Lists found for this order. Create a Packing List first, or switch to "Quick Direct DN" mode above.
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '8px' }}>
                          {availablePls.map(pl => {
                            const plId = pl.id || pl.document_number;
                            const isChecked = !!dnSelectedPlIds[plId];
                            const totalUnits = (pl.items || []).reduce((s, i) => s + (Number(i.qty_packed ?? i.qtyDelivered) || 0), 0);

                            return (
                              <div
                                key={plId}
                                onClick={() => setDnSelectedPlIds({ [plId]: true })}
                                style={{
                                  border: isChecked ? '1.5px solid var(--text-success)' : '1px solid var(--border)',
                                  background: isChecked ? 'rgba(34, 197, 94, 0.08)' : 'var(--bg-primary)',
                                  borderRadius: '8px',
                                  padding: '10px 12px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <input
                                    type="radio"
                                    name="targetPl"
                                    checked={isChecked}
                                    onChange={() => setDnSelectedPlIds({ [plId]: true })}
                                  />
                                  <div>
                                    <div style={{ fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-primary)', fontSize: '13px' }}>{plId}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Issued: {pl.date}</div>
                                  </div>
                                </div>
                                <div style={{ fontSize: '11.5px', fontWeight: 700, color: isChecked ? 'var(--text-success)' : 'var(--text-primary)' }}>
                                  {pl.items?.length || 0} lines ({totalUnits} pcs)
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {dnItems.length > 0 && (
                        <div>
                          <span style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '6px' }}>
                            Items Included in This Dispatch Note ({dnItems.length} lines):
                          </span>
                          <div style={{ border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', maxHeight: '220px', overflowY: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
                              <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-primary)' }}>
                                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                                  <th style={{ padding: '6px 10px' }}>PL #</th>
                                  <th style={{ padding: '6px 10px' }}>1-TO-1 Code</th>
                                  <th style={{ padding: '6px 10px' }}>Plan Code</th>
                                  <th style={{ padding: '6px 10px' }}>Description</th>
                                  <th style={{ padding: '6px 10px' }}>Box #</th>
                                  <th style={{ padding: '6px 10px', textAlign: 'center' }}>Dispatch Qty</th>
                                </tr>
                              </thead>
                              <tbody>
                                {dnItems.map((it, idx) => (
                                  <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td style={{ padding: '6px 10px', fontFamily: 'monospace' }}>{it.packing_list_number}</td>
                                    <td style={{ padding: '6px 10px', fontFamily: 'monospace', fontWeight: 700 }}>{it.one_one_code}</td>
                                    <td style={{ padding: '6px 10px', fontFamily: 'monospace' }}>{it.plan_code || '—'}</td>
                                    <td style={{ padding: '6px 10px' }}>{it.description}</td>
                                    <td style={{ padding: '6px 10px', fontWeight: 700 }}>{it.boxNumber}</td>
                                    <td style={{ padding: '6px 10px', textAlign: 'center', fontWeight: 800, color: 'var(--text-success)' }}>{it.qtyDelivered}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* SECTION 2: OUTSTANDING BACKORDERS & EXCLUSION CHECKLIST */}
                      <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0, fontWeight: 800, fontSize: '12.5px', color: 'var(--text-primary)' }}>
                            <input
                              type="checkbox"
                              checked={dnIncludeBackorders}
                              onChange={e => setDnIncludeBackorders(e.target.checked)}
                            />
                            <span>Include Section 2: Outstanding Backorders Table on Delivery Note</span>
                          </label>
                          <span style={{ fontSize: '11px', color: dnIncludeBackorders ? 'var(--text-success)' : 'var(--text-tertiary)', fontWeight: 700 }}>
                            {dnIncludeBackorders ? 'Section 2 Active on Document' : 'Section 2 Hidden'}
                          </span>
                        </div>

                        {dnIncludeBackorders && (() => {
                          const [pKey, oId] = dnOrderKey.split(':::');
                          const order = allOrders.find(o => o.projectKey === pKey && o.id === oId);
                          const selectedPlId = Object.keys(dnSelectedPlIds).find(k => dnSelectedPlIds[k]);
                          const otherPls = (order?.packingLists || []).filter(
                            p => (p.id || p.document_number) !== selectedPlId && p.status !== 'Cancelled'
                          );
                          const computedBackorders = getComputedBackorderItems();

                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px' }}>
                              {otherPls.length > 0 && (
                                <div style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '8px', padding: '12px' }}>
                                  <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '3px' }}>
                                    📦 Other Packing Lists on this Order (Tick to EXCLUDE from Backorders — e.g. Delivering in same shipment):
                                  </div>
                                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                                    Ticking a packing list indicates it is also being delivered today, so its items will not be stamped as "backorders" on this document.
                                  </div>
                                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '8px' }}>
                                    {otherPls.map(opl => {
                                      const oplId = opl.id || opl.document_number;
                                      const isExcluded = !!dnExcludedPlIds[oplId];
                                      const oplUnits = (opl.items || []).reduce((s, i) => s + (Number(i.qty_packed ?? i.qtyDelivered) || 0), 0);

                                      return (
                                        <label
                                          key={oplId}
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            padding: '8px 12px',
                                            borderRadius: '6px',
                                            border: isExcluded ? '1.5px solid var(--text-info)' : '1px solid var(--border)',
                                            background: isExcluded ? 'rgba(59, 130, 246, 0.12)' : 'var(--bg-secondary)',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s',
                                          }}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={isExcluded}
                                            onChange={() => setDnExcludedPlIds(prev => ({ ...prev, [oplId]: !prev[oplId] }))}
                                          />
                                          <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-primary)' }}>{oplId}</div>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                              {opl.items?.length || 0} lines ({oplUnits} pcs) • {isExcluded ? 'Excluded from Backorder' : 'Not excluded'}
                                            </div>
                                          </div>
                                        </label>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* Live Preview of Section 2 Backorder Table */}
                              <div>
                                <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.4px' }}>
                                  Live Backorder Preview (What will print on Section 2):
                                </div>
                                {computedBackorders.length === 0 ? (
                                  <div style={{ padding: '14px', background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.25)', borderRadius: '6px', color: 'var(--text-success)', fontSize: '12px', fontWeight: 700, textAlign: 'center' }}>
                                    ✓ All items on this order are accounted for between this Delivery Note and excluded packing lists. No backorders will print on this document.
                                  </div>
                                ) : (
                                  <div style={{ border: '1px solid var(--border)', borderRadius: '6px', overflow: 'hidden', maxHeight: '200px', overflowY: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
                                      <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-secondary)' }}>
                                        <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                                          <th style={{ padding: '6px 10px' }}>1-TO-1 Code</th>
                                          <th style={{ padding: '6px 10px' }}>Plan Code</th>
                                          <th style={{ padding: '6px 10px' }}>Description</th>
                                          <th style={{ padding: '6px 10px' }}>Floor / Area</th>
                                          <th style={{ padding: '6px 10px', textAlign: 'center' }}>Ordered</th>
                                          <th style={{ padding: '6px 10px', textAlign: 'center' }}>Remaining</th>
                                          <th style={{ padding: '6px 10px', textAlign: 'center' }}>ETA</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {computedBackorders.map((bo, bIdx) => (
                                          <tr key={bIdx} style={{ borderBottom: '1px solid var(--border)' }}>
                                            <td style={{ padding: '5px 10px', fontFamily: 'monospace', fontWeight: 700 }}>{bo.one_one_code || bo.code}</td>
                                            <td style={{ padding: '5px 10px', fontFamily: 'monospace' }}>{bo.plan_code || '—'}</td>
                                            <td style={{ padding: '5px 10px' }}>{bo.description}</td>
                                            <td style={{ padding: '5px 10px', color: 'var(--text-secondary)' }}>{[bo.floor, bo.area].filter(Boolean).join(' / ') || '—'}</td>
                                            <td style={{ padding: '5px 10px', textAlign: 'center' }}>{bo.qty_ordered}</td>
                                            <td style={{ padding: '5px 10px', textAlign: 'center', fontWeight: 800, color: 'var(--text-warning)' }}>{bo.qty_remaining}</td>
                                            <td style={{ padding: '5px 10px', textAlign: 'center' }}>{bo.backorder_eta || 'TBA'}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })()}

                {/* MODE B: QUICK DIRECT DELIVERY NOTE */}
                {dnOrderKey && dnMode === 'quick_direct' && (
                  <div style={{ border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', maxHeight: '360px', overflowY: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', textAlign: 'left' }}>
                      <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-primary)' }}>
                        <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                          <th style={{ padding: '7px 10px' }}>1-TO-1 Code</th>
                          <th style={{ padding: '7px 10px' }}>Plan Code</th>
                          <th style={{ padding: '7px 10px' }}>Description</th>
                          <th style={{ padding: '7px 10px', textAlign: 'center' }}>Ordered</th>
                          <th style={{ padding: '7px 10px', textAlign: 'center' }}>Remaining</th>
                          <th style={{ padding: '7px 10px', width: '100px', textAlign: 'center' }}>Deliver Now</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dnDirectItems.map((it, idx) => (
                          <tr key={it.order_item_id || idx} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td style={{ padding: '6px 10px', fontFamily: 'monospace', fontWeight: 700 }}>{it.one_one_code}</td>
                            <td style={{ padding: '6px 10px', fontFamily: 'monospace' }}>{it.plan_code || '—'}</td>
                            <td style={{ padding: '6px 10px' }}>{it.description}</td>
                            <td style={{ padding: '6px 10px', textAlign: 'center' }}>{it.qty_ordered}</td>
                            <td style={{ padding: '6px 10px', textAlign: 'center', fontWeight: 700 }}>{it.remaining_to_deliver}</td>
                            <td style={{ padding: '6px 10px' }}>
                              <input
                                type="number"
                                min="0"
                                className="form-control"
                                style={{ height: '26px', textAlign: 'center', fontWeight: 700, fontSize: '12px' }}
                                value={it.qty_to_deliver}
                                onChange={e => {
                                  const v = Math.max(0, parseInt(e.target.value, 10) || 0);
                                  setDnDirectItems(prev =>
                                    prev.map((row, rIdx) => (rIdx === idx ? { ...row, qty_to_deliver: v } : row))
                                  );
                                }}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Special Site / Gate Access Instructions
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ fontSize: '12px', height: '34px', background: 'var(--bg-primary)' }}
                      placeholder="Gate code, estate security rules, crane/offloading notes..."
                      value={dnSiteInstructions}
                      onChange={e => setDnSiteInstructions(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      General Delivery Remarks
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ fontSize: '12px', height: '34px', background: 'var(--bg-primary)' }}
                      placeholder="Optional delivery note remarks..."
                      value={dnNotes}
                      onChange={e => setDnNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setShowDnModal(false); setEditingDnDoc(null); }}>
                  Cancel
                </button>
                <button type="submit" disabled={!dnOrderKey || isSavingLogistics} className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
                  {isSavingLogistics ? 'Saving...' : (editingDnDoc ? 'Update Delivery Note 🚚' : 'Generate Official Delivery Note 🚚')}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
