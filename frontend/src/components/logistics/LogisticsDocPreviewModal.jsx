import React from 'react';
import { Ban, Edit3, Printer, Tag, Trash2, Upload, X } from 'lucide-react';

export default function LogisticsDocPreviewModal({
  activeDoc, handleOpenDnModal, handleOpenLabelPrinter, handleOpenPlModal, handleOpenPodModal, handleUpdatePlStage, openDeleteModal, setSelectedDocId, setSelectedProjectKey,
}) {
  return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            overflowY: 'auto',
            padding: '24px 16px',
          }}
          onClick={e => {
            if (e.target === e.currentTarget) {
              setSelectedDocId(null);
              setSelectedProjectKey(null);
            }
          }}
        >
          <div
            style={{
              margin: 'auto',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '1020px',
              maxHeight: 'calc(100vh - 48px)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Top Workspace Action Bar */}
            <div style={{ padding: '14px 24px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '3px 8px',
                  borderRadius: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  background: activeDoc.type === 'packing_list' ? '#e0f2fe' : '#dcfce7',
                  color: activeDoc.type === 'packing_list' ? '#0369a1' : '#15803d',
                  border: '1px solid #e2e8f0'
                }}>
                  {activeDoc.type === 'packing_list' ? 'Packing List' : 'Delivery Note'}
                </span>
                <h3 style={{ margin: 0, fontSize: '15px', color: '#0f172a', fontWeight: 700, fontFamily: 'monospace' }}>
                  {activeDoc.id}
                </h3>
                {activeDoc.status === 'Cancelled' ? (
                  <span style={{ fontSize: '11px', background: '#fee2e2', color: '#b91c1c', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                    VOIDED / CANCELLED
                  </span>
                ) : activeDoc.type === 'packing_list' ? (
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: activeDoc.status === 'Boxed' || activeDoc.status === 'Boxed & Packed'
                        ? '#dcfce7'
                        : activeDoc.status === 'Labels Printed' || activeDoc.status === 'Labeled'
                        ? '#e0f2fe'
                        : '#fef3c7',
                      color: activeDoc.status === 'Boxed' || activeDoc.status === 'Boxed & Packed'
                        ? '#15803d'
                        : activeDoc.status === 'Labels Printed' || activeDoc.status === 'Labeled'
                        ? '#0369a1'
                        : '#b45309',
                      border: '1px solid #e2e8f0'
                    }}>
                      {activeDoc.status === 'Boxed' || activeDoc.status === 'Boxed & Packed'
                        ? 'STAGE 3: BOXED'
                        : activeDoc.status === 'Labels Printed' || activeDoc.status === 'Labeled'
                        ? 'STAGE 2: LABELS PRINTED'
                        : 'STAGE 1: PICK SHEET READY'}
                    </span>
                    {!activeDoc.deliveryNoteId && (
                      <select
                        style={{ height: '28px', fontSize: '11.5px', fontWeight: 600, borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', padding: '0 8px', cursor: 'pointer' }}
                        value={activeDoc.status || 'Pick Sheet Ready'}
                        onChange={e => handleUpdatePlStage(activeDoc, e.target.value)}
                      >
                        <option value="Pick Sheet Ready">Stage 1: Pick Sheet</option>
                        <option value="Labels Printed">Stage 2: Labels</option>
                        <option value="Boxed">Stage 3: Boxing</option>
                      </select>
                    )}
                  </div>
                ) : null}
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, border: '1px solid #cbd5e1', color: '#0284c7', background: '#ffffff', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer' }}
                  onClick={() => handleOpenLabelPrinter(activeDoc)}
                >
                  <Tag size={13} /> Print Thermal Labels (Argox)
                </button>
                {activeDoc.type === 'delivery_note' && activeDoc.status !== 'Cancelled' && (
                  <button
                    type="button"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, border: '1px solid #cbd5e1', color: activeDoc.pod_received ? '#059669' : '#d97706', background: '#ffffff', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer' }}
                    onClick={() => handleOpenPodModal(activeDoc)}
                  >
                    <Upload size={13} /> {activeDoc.pod_received ? 'View / Replace Signed POD' : 'Upload Signed POD'}
                  </button>
                )}
                {activeDoc.type === 'packing_list' && activeDoc.status !== 'Cancelled' && (
                  <button
                    type="button"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, border: '1px solid #cbd5e1', color: '#334155', background: '#ffffff', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer' }}
                    onClick={() => {
                      const docToEdit = activeDoc;
                      setSelectedDocId(null);
                      setSelectedProjectKey(null);
                      handleOpenPlModal('', docToEdit);
                    }}
                  >
                    <Edit3 size={13} /> Edit Packing List
                  </button>
                )}
                {activeDoc.type !== 'packing_list' && activeDoc.status !== 'Cancelled' && (
                  <button
                    type="button"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, border: '1px solid #cbd5e1', color: '#334155', background: '#ffffff', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer' }}
                    onClick={() => {
                      const docToEdit = activeDoc;
                      setSelectedDocId(null);
                      setSelectedProjectKey(null);
                      handleOpenDnModal('', docToEdit);
                    }}
                  >
                    <Edit3 size={13} /> Edit Delivery Note
                  </button>
                )}
                <button
                  type="button"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, background: '#0f172a', color: '#ffffff', border: 'none', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer' }}
                  onClick={() => window.print()}
                >
                  <Printer size={13} /> Print / Save PDF
                </button>
                {activeDoc.status !== 'Cancelled' && (
                  <button
                    type="button"
                    style={{ color: '#dc2626', border: '1px solid #fecaca', background: '#ffffff', fontSize: '12px', fontWeight: 600, padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    onClick={() => openDeleteModal(activeDoc)}
                  >
                    {activeDoc.type === 'packing_list' ? <><Trash2 size={13} /> Delete</> : <><Ban size={13} /> Void / Cancel DN</>}
                  </button>
                )}
                <button
                  type="button"
                  style={{ border: '1px solid #e2e8f0', background: '#ffffff', color: '#64748b', borderRadius: '6px', padding: '5px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  onClick={() => {
                    setSelectedDocId(null);
                    setSelectedProjectKey(null);
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* LIVE DOCUMENT SHEET */}
            <div style={{ padding: '24px', overflowY: 'auto', flex: 1, display: 'flex', justifyContent: 'center', background: 'var(--bg-primary)' }}>
              <div
                id="print-shipment-canvas"
                style={{
                  width: '100%',
                  maxWidth: '900px',
                  background: 'white',
                  color: '#0f172a',
                  padding: '36px 44px',
                  borderRadius: '6px',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                }}
              >
                {/* Letterhead Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2.5px solid #0f172a', paddingBottom: '16px', marginBottom: '20px' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0f172a', letterSpacing: '0.5px' }}>
                      ONE TO ONE LIGHTING DESIGN
                    </h2>
                    <span style={{ fontSize: '10.5px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                      VAT Reg No: 4590312965 • Reg No: 2022/863083/07
                    </span>
                    <span style={{ fontSize: '10.5px', color: '#64748b', display: 'block' }}>
                      Cape Town, South Africa • info@1-to-1.world
                    </span>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                      background: '#f1f5f9',
                      color: '#0f172a',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      fontWeight: 700,
                    }}>
                      {activeDoc.type === 'packing_list' ? 'Logistical Packing List' : 'Official Delivery Note'}
                    </span>
                    <h3 style={{ margin: '6px 0 0 0', fontSize: '17px', fontWeight: 800, color: '#0f172a', fontFamily: 'monospace' }}>
                      {activeDoc.id}
                    </h3>
                    <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Date: {activeDoc.date}</span>
                    <span style={{ fontSize: '10.5px', color: '#64748b', display: 'block', fontStyle: 'italic' }}>Order Ref: {activeDoc.orderId}</span>
                  </div>
                </div>

                {/* Recipient, Site Delivery & Transport Vitals */}
                <div style={{ display: 'grid', gridTemplateColumns: activeDoc.type === 'delivery_note' ? '1fr 1fr 1fr' : '1fr 1fr', gap: '14px', fontSize: '11.5px', color: '#334155', marginBottom: '20px', background: '#f8fafc', padding: '14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                  <div>
                    <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '3px' }}>Client & Contact</span>
                    <strong style={{ fontSize: '12px' }}>{activeDoc.orderObj?.clientCompany || activeDoc.projectClient || '—'}</strong>
                    <span style={{ display: 'block', marginTop: '2px' }}>Site Contact: {activeDoc.site_contact_name || activeDoc.orderObj?.clientContact || '—'}</span>
                    <span style={{ display: 'block' }}>Phone: {activeDoc.site_contact_phone || activeDoc.orderObj?.clientPhone || '—'}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '3px' }}>Project & Site Address</span>
                    <strong style={{ fontSize: '12px' }}>{activeDoc.projectName}</strong>
                    <span style={{ display: 'block', whiteSpace: 'pre-line', marginTop: '2px' }}>
                      {activeDoc.delivery_address || activeDoc.orderObj?.deliveryAddress || 'Site Delivery Address on file'}
                    </span>
                    {activeDoc.site_instructions && (
                      <span style={{ display: 'block', marginTop: '3px', fontSize: '10.5px', color: '#475569' }}>
                        <strong>Gate/Site Note:</strong> {activeDoc.site_instructions}
                      </span>
                    )}
                  </div>
                  {activeDoc.type === 'delivery_note' && (
                    <div>
                      <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '3px' }}>Transport & Dispatch</span>
                      <strong style={{ fontSize: '12px' }}>{activeDoc.dispatch_method || 'Internal Driver'}</strong>
                      {activeDoc.carrier_driver && <span style={{ display: 'block', marginTop: '2px' }}>Driver / Courier: {activeDoc.carrier_driver}</span>}
                      {activeDoc.vehicle_reg && <span style={{ display: 'block' }}>Vehicle Reg: {activeDoc.vehicle_reg}</span>}
                      {activeDoc.tracking_number && <span style={{ display: 'block' }}>Waybill / Tracking: {activeDoc.tracking_number}</span>}
                    </div>
                  )}
                </div>

                {activeDoc.type === 'packing_list' ? (
                  /* PACKING LIST TABLE */
                  <div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '24px' }}>
                      <thead>
                        <tr style={{ background: '#0f172a', color: 'white', textAlign: 'left', fontWeight: 700 }}>
                          <th style={{ padding: '7px 8px', width: '85px' }}>1-TO-1 Code</th>
                          <th style={{ padding: '7px 8px', width: '70px' }}>Plan Code</th>
                          <th style={{ padding: '7px 8px', width: '85px' }}>Supplier Code</th>
                          <th style={{ padding: '7px 8px' }}>Description</th>
                          <th style={{ padding: '7px 8px', width: '65px' }}>Floor</th>
                          <th style={{ padding: '7px 8px', width: '75px' }}>Area</th>
                          <th style={{ padding: '7px 8px', width: '85px' }}>Material/Col</th>
                          <th style={{ padding: '7px 8px', width: '48px', textAlign: 'center' }}>1st Fix</th>
                          <th style={{ padding: '7px 8px', width: '48px', textAlign: 'center' }}>Red List</th>
                          <th style={{ padding: '7px 8px', width: '50px', textAlign: 'center' }}>Packed</th>
                          <th style={{ padding: '7px 8px', width: '50px', textAlign: 'center' }}>B/Ord</th>
                          <th style={{ padding: '7px 8px', width: '65px', textAlign: 'center' }}>Box #</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeDoc.items || []).map((item, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0', background: item.is_accessory ? '#faf5ff' : (idx % 2 === 0 ? 'white' : '#f8fafc') }}>
                            <td style={{ padding: '7px 8px', fontWeight: 700, fontFamily: 'monospace', paddingLeft: item.is_accessory ? '18px' : '8px' }}>
                              {item.is_accessory ? `↳ ${item.one_one_code}` : item.one_one_code || '—'}
                            </td>
                            <td style={{ padding: '7px 8px', fontWeight: 700, fontFamily: 'monospace', color: '#334155' }}>{item.plan_code || '—'}</td>
                            <td style={{ padding: '7px 8px', fontFamily: 'monospace', color: '#64748b' }}>{item.supplier_code || '—'}</td>
                            <td style={{ padding: '7px 8px' }}>
                              {item.description}
                              {item.parent_fitting_code && (
                                <div style={{ fontSize: '9.5px', color: '#7e22ce', fontWeight: 600 }}>Attached to: {item.parent_fitting_code}</div>
                              )}
                            </td>
                            <td style={{ padding: '7px 8px', color: '#64748b' }}>{item.floor || '—'}</td>
                            <td style={{ padding: '7px 8px', color: '#64748b' }}>{item.area || '—'}</td>
                            <td style={{ padding: '7px 8px', color: '#64748b' }}>{item.material_colour || '—'}</td>
                            <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: item.first_fix === 'Yes' ? 700 : 400, color: item.first_fix === 'Yes' ? '#2563eb' : '#94a3b8' }}>{item.first_fix || 'No'}</td>
                            <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: item.red_list === 'Yes' ? 700 : 400, color: item.red_list === 'Yes' ? '#dc2626' : '#94a3b8' }}>{item.red_list || 'No'}</td>
                            <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 800, color: '#0f172a' }}>{item.qtyDelivered}</td>
                            <td style={{ padding: '7px 8px', textAlign: 'center', color: item.qty_backorder > 0 ? '#d97706' : '#94a3b8' }}>{item.qty_backorder || 0}</td>
                            <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 700, background: '#f1f5f9', borderRadius: '3px' }}>{item.boxNumber || 'Box 1'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  /* TWO-TIER DELIVERY NOTE DOCUMENT */
                  <div>
                    <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '4px', padding: '8px 12px', marginBottom: '12px', fontSize: '11px', color: '#166534', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>
                        <strong>SECTION 1 — GOODS DISPATCHED ON THIS VEHICLE:</strong> Please verify box count and item quantities upon offloading.
                      </span>
                      {activeDoc.packingListIds?.length > 0 && (
                        <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                          Packing Lists: {activeDoc.packingListIds.join(', ')}
                        </span>
                      )}
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '22px' }}>
                      <thead>
                        <tr style={{ background: '#0f172a', color: 'white', textAlign: 'left', fontWeight: 700 }}>
                          <th style={{ padding: '7px 8px', width: '90px' }}>1-TO-1 Code</th>
                          <th style={{ padding: '7px 8px', width: '75px' }}>Plan Code</th>
                          <th style={{ padding: '7px 8px' }}>Description</th>
                          <th style={{ padding: '7px 8px', width: '75px' }}>Floor</th>
                          <th style={{ padding: '7px 8px', width: '85px' }}>Area</th>
                          <th style={{ padding: '7px 8px', width: '80px', textAlign: 'center' }}>Box #</th>
                          <th style={{ padding: '7px 8px', width: '65px', textAlign: 'center' }}>Ord Qty</th>
                          <th style={{ padding: '7px 8px', width: '75px', textAlign: 'center' }}>Delivered</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeDoc.items || []).map((item, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0', background: idx % 2 === 0 ? 'white' : '#f8fafc' }}>
                            <td style={{ padding: '7px 8px', fontWeight: 700, fontFamily: 'monospace' }}>
                              {item.is_accessory ? `↳ ${item.one_one_code}` : item.one_one_code || '—'}
                            </td>
                            <td style={{ padding: '7px 8px', fontFamily: 'monospace', fontWeight: 700, color: '#334155' }}>{item.plan_code || '—'}</td>
                            <td style={{ padding: '7px 8px' }}>{item.description}</td>
                            <td style={{ padding: '7px 8px', color: '#64748b' }}>{item.floor || '—'}</td>
                            <td style={{ padding: '7px 8px', color: '#64748b' }}>{item.area || '—'}</td>
                            <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 700, background: '#f1f5f9' }}>{item.boxNumber || 'Box 1'}</td>
                            <td style={{ padding: '7px 8px', textAlign: 'center', color: '#64748b' }}>{item.qty_ordered || '—'}</td>
                            <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 800, color: '#15803d', fontSize: '12px' }}>{item.qtyDelivered}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* SECTION 2: OUTSTANDING / BACKORDERED ITEMS */}
                    {Array.isArray(activeDoc.outstanding_snapshot) && activeDoc.outstanding_snapshot.length > 0 && (
                      <div style={{ marginBottom: '24px' }}>
                        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '4px', padding: '7px 12px', marginBottom: '8px', fontSize: '11px', color: '#92400e', fontWeight: 700 }}>
                          SECTION 2 — OUTSTANDING / BACKORDERED ITEMS (TO FOLLOW ON SUBSEQUENT DELIVERY)
                        </div>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
                          <thead>
                            <tr style={{ background: '#334155', color: 'white', textAlign: 'left', fontWeight: 700 }}>
                              <th style={{ padding: '6px 8px', width: '90px' }}>1-TO-1 Code</th>
                              <th style={{ padding: '6px 8px', width: '75px' }}>Plan Code</th>
                              <th style={{ padding: '6px 8px' }}>Description</th>
                              <th style={{ padding: '6px 8px', width: '110px' }}>Floor / Area</th>
                              <th style={{ padding: '6px 8px', width: '65px', textAlign: 'center' }}>Ordered</th>
                              <th style={{ padding: '6px 8px', width: '75px', textAlign: 'center' }}>Remaining</th>
                              <th style={{ padding: '6px 8px', width: '95px', textAlign: 'center' }}>Backorder ETA</th>
                            </tr>
                          </thead>
                          <tbody>
                            {activeDoc.outstanding_snapshot.map((bo, bIdx) => (
                              <tr key={bIdx} style={{ borderBottom: '1px solid #e2e8f0', background: bIdx % 2 === 0 ? '#fffbeb' : 'white' }}>
                                <td style={{ padding: '6px 8px', fontFamily: 'monospace', fontWeight: 700 }}>{bo.one_one_code || bo.code}</td>
                                <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>{bo.plan_code || '—'}</td>
                                <td style={{ padding: '6px 8px' }}>{bo.description}</td>
                                <td style={{ padding: '6px 8px', color: '#64748b' }}>{[bo.floor, bo.area].filter(Boolean).join(' / ') || '—'}</td>
                                <td style={{ padding: '6px 8px', textAlign: 'center' }}>{bo.qty_ordered}</td>
                                <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: '#b45309' }}>{bo.qty_remaining}</td>
                                <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 600 }}>{bo.backorder_eta || 'TBA'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeDoc.notes && (
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '10px 12px', fontSize: '11px', color: '#334155', marginBottom: '24px' }}>
                    <strong>Logistics & Handling Notes:</strong>
                    <div style={{ marginTop: '2px', whiteSpace: 'pre-line' }}>{activeDoc.notes}</div>
                  </div>
                )}

                {/* SIGNATURE HANDOVER SECTION */}
                <div style={{ borderTop: '1.5px solid #cbd5e1', paddingTop: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', fontSize: '11px', color: '#334155' }}>
                  <div>
                    <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '20px' }}>
                      Dispatched By ({activeDoc.carrier_driver || 'One to One Warehouse'})
                    </span>
                    <div style={{ borderBottom: '1px solid #0f172a', marginBottom: '6px' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '10px' }}>
                      <span>Driver / Warehouse Signature</span>
                      <span>Date: {activeDoc.date}</span>
                    </div>
                  </div>

                  <div>
                    <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '20px' }}>
                      Received In Good Order (Site Representative: {activeDoc.received_by || '____________________'})
                    </span>
                    <div style={{ borderBottom: '1px solid #0f172a', marginBottom: '6px' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '10px' }}>
                      <span>Recipient Signature & Full Name</span>
                      <span>Date: _____ / _____ / 2026</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
  );
}
