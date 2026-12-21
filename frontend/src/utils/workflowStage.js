export const WORKFLOW_STAGE_LABELS = {
  lead_design: { short: '1. Lead / Design', bg: '#f1f5f9', color: '#475569' },
  takeoff_spec: { short: '2. Takeoff', bg: '#ede9fe', color: '#6d28d9' },
  boq_pricing: { short: '3. BOQ', bg: '#dbeafe', color: '#1d4ed8' },
  quote_pf_sent: { short: '4. Quote / PF Sent', bg: '#fef3c7', color: '#b45309' },
  stock_check: { short: '5. Stock Check', bg: '#ffedd5', color: '#c2410c' },
  purchasing_receiving: { short: '6. Purchasing', bg: '#e0e7ff', color: '#4338ca' },
  picking_invoicing: { short: '7. Picking & Inv', bg: '#cffafe', color: '#0e7490' },
  packing_delivery: { short: '8. Packing & Del', bg: '#d1fae5', color: '#047857' },
};

export function computeOrderStageInfo(order, alertByPo = {}) {
  if (!order) return { stageId: 'lead_design', ...WORKFLOW_STAGE_LABELS.lead_design, alert: null };
  const po = order.po_number || order.poNumber || order.id;
  const alert = alertByPo[po] || null;

  const rawStatus = String(order.status || 'Draft').trim().toLowerCase();
  const paid = Number(order.paid || 0);
  const items = Array.isArray(order.itemsList) ? order.itemsList : (Array.isArray(order.items) ? order.items : []);
  const activeItems = items.filter(
    (it) => !it.is_credit && !it.isCredit && !['Swapped', 'SwappedCredit'].includes(it.revision_status) && Number(it.qty || 0) > 0
  );
  const totalQty = activeItems.reduce((s, it) => s + (Number(it.qty) || 0), 0);
  const poQty = activeItems.reduce((s, it) => s + Math.min(Number(it.qty) || 0, Number(it.po_qty_ordered || it.poQtyOrdered || 0) || ((it.po_ref || it.poRef) ? Number(it.qty || 0) : 0)), 0);
  const recQty = activeItems.reduce((s, it) => s + Math.min(Number(it.qty) || 0, Number(it.received_qty || it.receivedQty || 0)), 0);
  const invQty = activeItems.reduce((s, it) => s + Math.min(Number(it.qty) || 0, Number(it.invoice_qty || it.invoiceQty || 0)), 0);
  const delQty = activeItems.reduce((s, it) => s + Math.min(Number(it.qty) || 0, Number(it.delivery_qty || it.deliveryQty || 0)), 0);

  const poPct = totalQty > 0 ? Math.round((poQty / totalQty) * 100) : 0;
  const recPct = totalQty > 0 ? Math.round((recQty / totalQty) * 100) : 0;
  const invPct = totalQty > 0 ? Math.round((invQty / totalQty) * 100) : 0;
  const delPct = totalQty > 0 ? Math.round((delQty / totalQty) * 100) : 0;

  let stageId = 'lead_design';
  if (rawStatus === 'draft') {
    const td = order.takeoffData || order.takeoff_data;
    const hasTakeoff = td && Array.isArray(td.countUpRows) && td.countUpRows.length > 0;
    stageId = activeItems.length > 0 ? 'boq_pricing' : (hasTakeoff ? 'takeoff_spec' : 'lead_design');
  } else if (paid <= 0 && (rawStatus === 'pending' || (poPct === 0 && recPct === 0 && invPct === 0))) {
    stageId = 'quote_pf_sent';
  } else if (rawStatus === 'complete' || rawStatus === 'completed' || (totalQty > 0 && delPct >= 100 && invPct >= 100)) {
    stageId = 'packing_delivery';
  } else if (invPct >= 100 || delPct > 0) {
    stageId = 'packing_delivery';
  } else if (recPct > 0 || invPct > 0) {
    stageId = 'picking_invoicing';
  } else if (Boolean(order.stock_checked || order.stockChecked) || poPct > 0) {
    stageId = 'purchasing_receiving';
  } else {
    stageId = 'stock_check';
  }

  return {
    stageId,
    ...(WORKFLOW_STAGE_LABELS[stageId] || WORKFLOW_STAGE_LABELS.lead_design),
    alert,
  };
}
