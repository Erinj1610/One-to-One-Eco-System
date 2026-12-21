import React from 'react';
import {
  TrendingUp, CreditCard, PackageCheck, ShoppingCart, Boxes,
  FileText, Package, Truck, AlertTriangle, ArrowRight, User,
} from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function WorkspaceOverviewTab({
  data,
  pmFilter,
  onSelectPm,
  onSelectStage,
}) {
  const s1 = data?.stage1_pipeline || { summary: {}, leads: [], pending_orders: [] };
  const s2 = data?.stage2_payments || { summary: {}, expected_deposits: [], balance_due_orders: [] };
  const s3 = data?.stage3_stock_check || { summary: {}, orders: [] };
  const s4 = data?.stage4_purchasing || { summary: {}, ongoing_without_po: [], overdue_pos: [] };
  const s5 = data?.stage5_picking || { summary: {}, orders: [] };
  const s6 = data?.stage6_invoicing || { summary: {}, open_pick_tickets: [], overdue_to_invoice: [], still_to_invoice: [] };
  const s7 = data?.stage7_packing || { summary: {}, ready_to_pack: [] };
  const s8 = data?.stage8_delivery || { summary: {}, packed_awaiting_delivery: [], delivery_schedule: [] };
  const pmSummary = data?.pm_summary || [];

  const filterByPm = (arr) => {
    if (!pmFilter || pmFilter === 'ALL') return arr || [];
    return (arr || []).filter((r) => (r.pm_name || 'Unassigned') === pmFilter);
  };

  const funnelCards = [
    {
      id: 'pipeline',
      step: '1',
      title: 'Pipeline',
      count: filterByPm(s1.leads).length + filterByPm(s1.pending_orders).length,
      value: [...filterByPm(s1.leads), ...filterByPm(s1.pending_orders)].reduce((s, r) => s + Number(r.value || 0), 0),
      sub: `${filterByPm(s1.leads).length} leads • ${filterByPm(s1.pending_orders).length} pending orders`,
      icon: TrendingUp,
      color: '#2563eb',
      alert: false,
    },
    {
      id: 'payments',
      step: '2',
      title: 'Payments & ETAs',
      count: filterByPm(s2.expected_deposits).length + filterByPm(s2.balance_due_orders).length,
      value: [...filterByPm(s2.expected_deposits), ...filterByPm(s2.balance_due_orders)].reduce((s, r) => s + Number(r.outstanding || r.amount_due || 0), 0),
      sub: `${filterByPm(s2.expected_deposits).length} deposits • ${filterByPm(s2.balance_due_orders).length} balance due`,
      icon: CreditCard,
      color: '#7c3aed',
      alert: false,
    },
    {
      id: 'stock_check',
      step: '3',
      title: 'Stock Check',
      count: filterByPm(s3.orders).length,
      value: filterByPm(s3.orders).reduce((s, r) => s + Number(r.value || 0), 0),
      sub: 'Ongoing orders awaiting check',
      icon: PackageCheck,
      color: '#0891b2',
      alert: filterByPm(s3.orders).length > 5,
    },
    {
      id: 'purchasing',
      step: '4',
      title: 'Purchasing & GRN',
      count: filterByPm(s4.ongoing_without_po).length + filterByPm(s4.overdue_pos).length,
      value: filterByPm(s4.overdue_pos).reduce((s, r) => s + Number(r.open_value || 0), 0),
      sub: `${filterByPm(s4.ongoing_without_po).length} need PO • ${filterByPm(s4.overdue_pos).length} overdue`,
      icon: ShoppingCart,
      color: '#d97706',
      alert: filterByPm(s4.overdue_pos).length > 0,
    },
    {
      id: 'picking',
      step: '5',
      title: 'Warehouse Picking',
      count: filterByPm(s5.orders).length,
      value: filterByPm(s5.orders).reduce((s, r) => s + Number(r.value || 0), 0),
      sub: 'Ready to pick',
      icon: Boxes,
      color: '#0d9488',
      alert: false,
    },
    {
      id: 'invoicing',
      step: '6',
      title: 'Invoicing',
      count: filterByPm(s6.open_pick_tickets).length + filterByPm(s6.overdue_to_invoice).length,
      value: filterByPm(s6.still_to_invoice).reduce((s, r) => s + Number(r.to_invoice_val || 0), 0),
      sub: `${filterByPm(s6.overdue_to_invoice).length} overdue • ${filterByPm(s6.open_pick_tickets).length} pick tickets`,
      icon: FileText,
      color: '#dc2626',
      alert: filterByPm(s6.overdue_to_invoice).length > 0,
    },
    {
      id: 'packing',
      step: '7',
      title: 'Packing',
      count: filterByPm(s7.ready_to_pack).length,
      value: null,
      sub: 'Orders ready to pack',
      icon: Package,
      color: '#4f46e5',
      alert: false,
    },
    {
      id: 'delivery',
      step: '8',
      title: 'Delivery',
      count: filterByPm(s8.packed_awaiting_delivery).length + filterByPm(s8.delivery_schedule).length,
      value: null,
      sub: `${filterByPm(s8.packed_awaiting_delivery).length} awaiting • ${filterByPm(s8.delivery_schedule).length} scheduled`,
      icon: Truck,
      color: '#16a34a',
      alert: false,
    },
  ];

  const visiblePms = pmFilter && pmFilter !== 'ALL'
    ? pmSummary.filter((p) => p.pm_name === pmFilter)
    : pmSummary;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 8-Stage Funnel Grid */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
            End-to-End Workflow Funnel {pmFilter !== 'ALL' ? `• Filtered to ${pmFilter}` : '• Company Wide'}
          </h3>
          <span style={{ fontSize: '11.5px', color: '#64748b' }}>Click any stage card to open its detailed report</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          {funnelCards.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectStage(c.id)}
                style={{
                  textAlign: 'left',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: '#ffffff',
                  border: c.alert ? '1.5px solid #fca5a5' : '1px solid #e2e8f0',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  transition: 'transform 0.12s ease, box-shadow 0.12s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {c.step}. {c.title}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {c.alert && <AlertTriangle size={13} color="#dc2626" />}
                    <Icon size={15} color={c.color} />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ fontSize: '24px', fontWeight: 800, color: c.alert ? '#dc2626' : '#0f172a', lineHeight: 1.1 }}>
                    {c.count}
                  </span>
                  {c.value !== null && (
                    <span style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'monospace', color: '#334155' }}>
                      R {formatNum2(c.value)}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', fontSize: '11.5px', color: '#64748b' }}>
                  <span>{c.sub}</span>
                  <ArrowRight size={12} color="#94a3b8" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* PM Workload & Bottleneck Matrix */}
      <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <strong style={{ fontSize: '14px', color: '#0f172a' }}>PM Workload & Bottleneck Summary</strong>
            <div style={{ fontSize: '12px', color: '#64748b' }}>
              Click any PM to filter the entire Workspace to their queues, or click a count to jump straight to that stage.
            </div>
          </div>
          {pmFilter !== 'ALL' && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => onSelectPm('ALL')}>
              Show All PMs
            </button>
          )}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="table" style={{ fontSize: '12.5px', margin: 0 }}>
            <thead>
              <tr>
                <th>Project Manager</th>
                <th style={{ textAlign: 'right' }}>Pipeline</th>
                <th style={{ textAlign: 'right' }}>Deposits / Due</th>
                <th style={{ textAlign: 'right' }}>Stock Check</th>
                <th style={{ textAlign: 'right' }}>Need PO / Overdue</th>
                <th style={{ textAlign: 'right' }}>Picking</th>
                <th style={{ textAlign: 'right' }}>Overdue Inv</th>
                <th style={{ textAlign: 'right' }}>Pack / Deliver</th>
                <th style={{ textAlign: 'right' }}>Total Active</th>
              </tr>
            </thead>
            <tbody>
              {visiblePms.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                    No active PM items found for this period.
                  </td>
                </tr>
              ) : (
                visiblePms.map((pm) => {
                  const activePm = pmFilter === pm.pm_name;
                  return (
                    <tr
                      key={pm.pm_name}
                      className="clickable"
                      onClick={() => onSelectPm(activePm ? 'ALL' : pm.pm_name)}
                      style={{ background: activePm ? '#eff6ff' : undefined }}
                    >
                      <td style={{ fontWeight: 700, color: '#0f172a' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <User size={13} color={activePm ? '#2563eb' : '#64748b'} />
                          {pm.pm_name}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => { e.stopPropagation(); onSelectPm(pm.pm_name); onSelectStage('pipeline'); }}>
                        <span className="badge b-info">{pm.pipeline_count}</span>
                        <div style={{ fontSize: '10.5px', fontFamily: 'monospace', color: '#64748b' }}>R {formatNum2(pm.pipeline_value)}</div>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => { e.stopPropagation(); onSelectPm(pm.pm_name); onSelectStage('payments'); }}>
                        <span className="badge b-warning">{pm.deposits_due_count}</span>
                        <div style={{ fontSize: '10.5px', fontFamily: 'monospace', color: '#64748b' }}>R {formatNum2(pm.deposits_due_value)}</div>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => { e.stopPropagation(); onSelectPm(pm.pm_name); onSelectStage('stock_check'); }}>
                        <span className={`badge ${pm.stock_check_count > 0 ? 'b-info' : 'b-default'}`}>{pm.stock_check_count}</span>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => { e.stopPropagation(); onSelectPm(pm.pm_name); onSelectStage('purchasing'); }}>
                        <span className={`badge ${pm.overdue_po_count > 0 ? 'b-danger' : pm.without_po_count > 0 ? 'b-warning' : 'b-default'}`}>
                          {pm.without_po_count} / {pm.overdue_po_count}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => { e.stopPropagation(); onSelectPm(pm.pm_name); onSelectStage('picking'); }}>
                        <span className="badge b-default">{pm.picking_count}</span>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => { e.stopPropagation(); onSelectPm(pm.pm_name); onSelectStage('invoicing'); }}>
                        <span className={`badge ${pm.overdue_invoice_count > 0 ? 'b-danger' : 'b-default'}`}>{pm.overdue_invoice_count}</span>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => { e.stopPropagation(); onSelectPm(pm.pm_name); onSelectStage('delivery'); }}>
                        <span className="badge b-success">{pm.packing_count} / {pm.delivery_count}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 800, color: '#0f172a' }}>
                        {pm.total_action_items}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
