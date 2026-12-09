import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp, CreditCard, PackageCheck, ShoppingCart, Boxes,
  RefreshCw, ChevronDown, ChevronRight, ExternalLink, CheckCircle2,
  AlertTriangle, Clock, Search, FileText, Package, Truck
} from 'lucide-react';
import { API_BASE } from '../api_config';
import { useAuth } from '../context/AuthContext';
import { formatNum2 } from '../utils/currency';

const PERIODS = [
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'next_4_weeks', label: 'Next 4 Weeks' },
  { id: 'fy', label: 'Financial Year' },
  { id: 'all', label: 'All Time' },
];

function KpiCard({ label, value, sub, icon: Icon, iconColor = '#2563eb', valueColor = '#0f172a', onClick, active }) {
  return (
    <div
      className={onClick ? 'clickable' : ''}
      onClick={onClick}
      style={{
        background: '#ffffff',
        padding: '15px 18px',
        borderRadius: '12px',
        border: active ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
        boxShadow: active ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>
          {label}
        </span>
        <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={14} color={iconColor} />
        </div>
      </div>
      <div style={{ fontSize: '21px', fontWeight: 700, color: valueColor, fontFamily: 'monospace' }}>{value}</div>
      {sub && <div style={{ fontSize: '11px', color: '#64748b', marginTop: '5px' }}>{sub}</div>}
    </div>
  );
}

function LineItemsSubTable({ items = [], mode = 'default' }) {
  if (!items || items.length === 0) {
    return (
      <div style={{ padding: '12px 20px', fontSize: '12px', color: '#64748b', background: '#f8fafc' }}>
        No line items recorded on this order yet.
      </div>
    );
  }
  return (
    <div style={{ padding: '10px 18px 14px', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
      <table className="table" style={{ margin: 0, fontSize: '11.5px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
        <thead>
          <tr>
            <th>1:1 Code</th>
            <th>Item Code</th>
            <th>Description</th>
            <th style={{ textAlign: 'right' }}>Qty</th>
            <th>Stock Status</th>
            <th style={{ textAlign: 'right' }}>On Hand</th>
            <th>PO Ref</th>
            <th style={{ textAlign: 'right' }}>Ordered</th>
            <th style={{ textAlign: 'right' }}>Received</th>
            <th>ETA</th>
            {mode === 'picking' ? <th style={{ textAlign: 'right' }}>Ready to Pick</th> : <th style={{ textAlign: 'right' }}>Line Value</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((it, idx) => (
            <tr key={it.id || idx}>
              <td style={{ fontFamily: 'monospace', color: '#475569' }}>{it.one_one_code || '—'}</td>
              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{it.code || '—'}</td>
              <td style={{ color: '#0f172a', maxWidth: '280px' }}>{it.description || '—'}</td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{it.qty}</td>
              <td><span className="badge b-default">{it.stock_status || '—'}</span></td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace', color: it.stock_available > 0 ? '#16a34a' : '#64748b', fontWeight: 600 }}>
                {it.stock_available}
              </td>
              <td style={{ fontFamily: 'monospace', color: '#475569' }}>{it.po_ref || '—'}</td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{it.po_qty_ordered}</td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace', color: it.received_qty > 0 ? '#16a34a' : '#64748b' }}>{it.received_qty}</td>
              <td>
                {it.eta_state === 'PAST_ETA' ? (
                  <span className="badge b-danger">{it.eta} (Past ETA)</span>
                ) : it.eta_state === 'RECEIVED' ? (
                  <span className="badge b-success">Received</span>
                ) : (
                  <span style={{ color: '#475569' }}>{it.eta || '—'}</span>
                )}
              </td>
              {mode === 'picking' ? (
                <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#16a34a' }}>{it.ready_to_pick}</td>
              ) : (
                <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(it.line_total)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function MyWorkspace() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [period, setPeriod] = useState('month');
  const [activeStage, setActiveStage] = useState('pipeline');
  const [subView, setSubView] = useState('all');
  const [forecastGranularity, setForecastGranularity] = useState('monthly'); // 'monthly' | 'weekly'
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedRows, setExpandedRows] = useState({});
  const [syncingPickTickets, setSyncingPickTickets] = useState(false);

  const loadHub = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/workspace/process-hub?period=${encodeURIComponent(period)}`);
      if (!res.ok) throw new Error(`Failed to load workspace (${res.status})`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err.message || 'Could not load process workspace');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadHub();
  }, [loadHub]);

  const toggleExpand = (key) => {
    setExpandedRows((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleMarkStockChecked = async (poNumber) => {
    try {
      const res = await fetch(`${API_BASE}/api/workspace/orders/${encodeURIComponent(poNumber)}/stock-checked`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock_checked: true, checked_by: user?.name || user?.email || 'Team' }),
      });
      if (res.ok) loadHub();
    } catch (err) {
      alert('Failed to mark stock checked');
    }
  };

  const handleSyncPickTickets = async () => {
    setSyncingPickTickets(true);
    try {
      const res = await fetch(`${API_BASE}/api/workspace/sync-pick-tickets`, { method: 'POST' });
      if (res.ok) {
        await loadHub();
      }
    } catch (err) {
      alert('Failed to sync Pick Tickets from Palladium');
    } finally {
      setSyncingPickTickets(false);
    }
  };

  const q = search.trim().toLowerCase();
  const matches = (txt) => !q || String(txt || '').toLowerCase().includes(q);

  const s1 = data?.stage1_pipeline || { summary: {}, leads: [], design_fees: [], pending_orders: [], pf_sent: [] };
  const s2 = data?.stage2_payments || { summary: {}, expected_deposits: [], unallocated_payments: [], balance_due_orders: [] };
  const s3 = data?.stage3_stock_check || { summary: {}, orders: [] };
  const s4 = data?.stage4_purchasing || { summary: {}, ongoing_without_po: [], unallocated_pos: [], overdue_pos: [], upcoming_etas: [], grn_received: [], project_progress: [] };
  const s5 = data?.stage5_picking || { summary: {}, orders: [] };
  const s6 = data?.stage6_invoicing || { summary: {}, open_pick_tickets: [], still_to_invoice: [], overdue_to_invoice: [], invoiced_in_period: [], unallocated_invoices: [] };
  const s7 = data?.stage7_packing || { summary: {}, ready_to_pack: [], packed_orders: [], prepare_for_packing: [] };
  const s8 = data?.stage8_delivery || { summary: {}, packed_awaiting_delivery: [], picked_awaiting_da: [], delivery_schedule: [], delivered_in_period: [] };

  const stages = [
    { id: 'pipeline', label: '1. Pipeline', count: (s1.summary.leads_count || 0) + (s1.summary.pending_orders_count || 0), icon: TrendingUp },
    { id: 'payments', label: '2. Payments & ETAs', count: (s2.summary.expected_deposits_count || 0) + (s2.summary.balance_due_count || 0), icon: CreditCard },
    { id: 'stock_check', label: '3. Initial Stock Check', count: s3.summary.awaiting_check_count || 0, icon: PackageCheck },
    { id: 'purchasing', label: '4. Purchasing & GRN', count: (s4.summary.without_po_count || 0) + (s4.summary.overdue_po_count || 0), icon: ShoppingCart },
    { id: 'picking', label: '5. Warehouse Picking', count: s5.summary.orders_ready_count || 0, icon: Boxes },
    { id: 'invoicing', label: '6. Invoicing', count: (s6.summary.open_pick_tickets_count || 0) + (s6.summary.overdue_to_invoice_count || 0), icon: FileText },
    { id: 'packing', label: '7. Packing', count: s7.summary.ready_to_pack_count || 0, icon: Package },
    { id: 'delivery', label: '8. Delivery', count: (s8.summary.awaiting_delivery_count || 0) + (s8.summary.scheduled_count || 0), icon: Truck },
  ];

  return (
    <div style={{ paddingBottom: '32px' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>
            Team Process Workspace
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#64748b' }}>
            Live workflow queues from Pipeline → Payments → Stock Check → Purchasing & GRN → Warehouse Picking
            {data ? ` (${data.period_start} to ${data.period_end})` : ''}.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', background: '#f8fafc', borderRadius: '6px', padding: '2px', border: '1px solid #e2e8f0' }}>
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                style={{
                  padding: '5px 10px', borderRadius: '4px', border: 'none', cursor: 'pointer', fontSize: '11.5px', fontWeight: 600,
                  background: period === p.id ? '#ffffff' : 'transparent',
                  color: period === p.id ? '#0f172a' : '#64748b',
                  boxShadow: period === p.id ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button className="btn btn-ghost" onClick={loadHub} disabled={loading}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </div>

      {/* 5 PROCESS STAGE TABS */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
        {stages.map((st) => {
          const Icon = st.icon;
          const active = activeStage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => { setActiveStage(st.id); setSubView('all'); setExpandedRows({}); }}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px',
                borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 600,
                background: active ? '#0f172a' : '#ffffff',
                color: active ? '#ffffff' : '#334155',
                border: active ? '1px solid #0f172a' : '1px solid #e2e8f0',
                boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
              }}
            >
              <Icon size={15} />
              {st.label}
              <span style={{
                fontSize: '11px', fontWeight: 700, padding: '1px 7px', borderRadius: '10px',
                background: active ? 'rgba(255,255,255,0.2)' : '#f1f5f9',
                color: active ? '#ffffff' : '#0f172a',
              }}>
                {st.count}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div style={{ padding: '12px 16px', marginBottom: '16px', borderRadius: '8px', background: '#fef2f2', color: '#dc2626', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {loading && !data ? (
        <div style={{ padding: '48px', textAlign: 'center', color: '#64748b' }}>Loading live process queues...</div>
      ) : (
        <>
          {/* ── STAGE 1: PIPELINE ── */}
          {activeStage === 'pipeline' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                <KpiCard label="LEADS MADE (OPEN)" value={`R ${formatNum2(s1.summary.leads_value || 0)}`} sub={`${s1.summary.leads_count || 0} open enquiries`} icon={TrendingUp} active={subView === 'leads'} onClick={() => setSubView('leads')} />
                <KpiCard label="DESIGN FEES (PENDING)" value={`R ${formatNum2(s1.summary.design_fees_value || 0)}`} sub={`${s1.summary.design_fees_count || 0} awaiting approval`} icon={Clock} iconColor="#d97706" active={subView === 'design_fees'} onClick={() => setSubView('design_fees')} />
                <KpiCard label="ORDERS MADE (PENDING)" value={`R ${formatNum2(s1.summary.pending_orders_value || 0)}`} sub={`${s1.summary.pending_orders_count || 0} awaiting deposit`} icon={ShoppingCart} active={subView === 'all' || subView === 'orders'} onClick={() => setSubView('orders')} />
                <KpiCard label="PF INVOICES SENT" value={`R ${formatNum2(s1.summary.pf_sent_value || 0)}`} sub={`${s1.summary.pf_sent_count || 0} proformas sent • Conv in period: R ${formatNum2(s1.summary.period_actual_converted || 0)}`} icon={CheckCircle2} iconColor="#16a34a" active={subView === 'pf'} onClick={() => setSubView('pf')} />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'all', label: `Pending Orders (${s1.pending_orders.length})` },
                      { id: 'leads', label: `Open Leads (${s1.leads.length})` },
                      { id: 'design_fees', label: `Pending Design Fees (${s1.design_fees.length})` },
                      { id: 'pf', label: `PF Invoices Sent (${s1.pf_sent.length})` },
                      { id: 'forecast', label: `Forecast (${s1.fy_label || 'FY'})` },
                    ].map((t) => (
                      <button key={t.id} type="button" className={`btn btn-sm ${(subView === t.id || (subView === 'orders' && t.id === 'all')) ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView(t.id)}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {subView === 'forecast' && (
                      <div style={{ display: 'flex', border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden', background: '#f8fafc' }}>
                        <button
                          type="button"
                          onClick={() => setForecastGranularity('monthly')}
                          style={{
                            padding: '5px 10px', border: 'none', cursor: 'pointer', fontSize: '11.5px', fontWeight: 600,
                            background: forecastGranularity === 'monthly' ? '#ffffff' : 'transparent',
                            color: forecastGranularity === 'monthly' ? '#0f172a' : '#64748b',
                            borderRight: '1px solid #e2e8f0'
                          }}
                        >
                          Monthly (12M)
                        </button>
                        <button
                          type="button"
                          onClick={() => setForecastGranularity('weekly')}
                          style={{
                            padding: '5px 10px', border: 'none', cursor: 'pointer', fontSize: '11.5px', fontWeight: 600,
                            background: forecastGranularity === 'weekly' ? '#ffffff' : 'transparent',
                            color: forecastGranularity === 'weekly' ? '#0f172a' : '#64748b',
                          }}
                        >
                          Weekly (All FY Weeks)
                        </button>
                      </div>
                    )}
                    <div style={{ position: 'relative', width: '240px' }}>
                      <Search size={14} style={{ position: 'absolute', left: '10px', top: '9px', color: '#94a3b8' }} />
                      <input className="form-control" style={{ paddingLeft: '30px', height: '32px', fontSize: '12.5px' }} placeholder="Search pipeline..." value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                  </div>
                </div>

                {subView === 'forecast' ? (
                  <div style={{ overflowX: 'auto', maxHeight: '520px', overflowY: 'auto' }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>{forecastGranularity === 'monthly' ? `Month (${s1.fy_label || 'FY'})` : `Week (${s1.fy_label || 'FY'})`}</th>
                          <th style={{ textAlign: 'right' }}>Leads Expected</th>
                          <th style={{ textAlign: 'right' }}>Design Fees Expected</th>
                          <th style={{ textAlign: 'right' }}>Orders Expected</th>
                          <th style={{ textAlign: 'right' }}>Total Forecast</th>
                          <th style={{ textAlign: 'right' }}>Actual Converted</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(forecastGranularity === 'monthly' ? (s1.forecast_monthly || []) : (s1.forecast_weekly || [])).map((row) => (
                          <tr key={row.key} style={{ background: row.is_current ? '#eff6ff' : undefined }}>
                            <td style={{ fontWeight: row.is_current ? 700 : 600, color: row.is_current ? '#1d4ed8' : '#0f172a' }}>
                              {row.label} {row.is_current && <span className="badge b-info" style={{ marginLeft: '6px' }}>Current</span>}
                            </td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(row.leads_expected)}</td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(row.design_fees_expected)}</td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(row.orders_expected)}</td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>R {formatNum2(row.total_expected)}</td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#16a34a' }}>R {formatNum2(row.actual_converted)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : subView === 'leads' ? (
                  <table className="table">
                    <thead><tr><th>Lead</th><th>Client / Prospect</th><th>PM</th><th>Stage</th><th>Expected Close</th><th style={{ textAlign: 'right' }}>Est. Value</th><th style={{ textAlign: 'right' }}>Action</th></tr></thead>
                    <tbody>
                      {s1.leads.filter((x) => matches(`${x.title} ${x.client} ${x.pm}`)).map((x) => (
                        <tr key={x.id}>
                          <td style={{ fontWeight: 600 }}>{x.title}</td>
                          <td>{x.client}</td>
                          <td>{x.pm}</td>
                          <td><span className="badge b-info">{x.stage}</span></td>
                          <td>{x.expected_close_date}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(x.value)}</td>
                          <td style={{ textAlign: 'right' }}>
                            <button className="btn btn-sm btn-ghost" onClick={() => navigate('/leads', { state: { openLeadId: x.id } })}>
                              Open <ExternalLink size={12} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : subView === 'design_fees' ? (
                  <table className="table">
                    <thead><tr><th>DF#</th><th>Name</th><th>Project</th><th>Status</th><th>Date</th><th style={{ textAlign: 'right' }}>Fee Value</th><th style={{ textAlign: 'right' }}>Action</th></tr></thead>
                    <tbody>
                      {s1.design_fees.filter((x) => matches(`${x.fee_ref} ${x.name} ${x.project_name}`)).map((x) => (
                        <tr key={x.id}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.fee_ref}</td>
                          <td style={{ fontWeight: 600 }}>{x.name}</td>
                          <td>{x.project_name}</td>
                          <td><span className="badge b-warning">{x.status}</span></td>
                          <td>{x.creation_date}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(x.fee_value)}</td>
                          <td style={{ textAlign: 'right' }}>
                            <button className="btn btn-sm btn-ghost" onClick={() => navigate('/design', { state: { openFeeId: x.fee_ref } })}>
                              Open <ExternalLink size={12} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="table">
                    <thead><tr><th style={{ width: '30px' }}></th><th>Order #</th><th>Quote / Spec</th><th>Project / Client</th><th>{subView === 'pf' ? 'PF# / Sent Date' : 'Order Date'}</th><th>Expected Deposit</th><th style={{ textAlign: 'right' }}>Value (Excl.)</th><th style={{ textAlign: 'right' }}>Action</th></tr></thead>
                    <tbody>
                      {(subView === 'pf' ? s1.pf_sent : s1.pending_orders).filter((x) => matches(`${x.po_number} ${x.quote_name} ${x.project_name} ${x.client}`)).map((x) => {
                        const open = !!expandedRows[`s1-${x.po_number}`];
                        return (
                          <React.Fragment key={x.po_number}>
                            <tr className="clickable" onClick={() => toggleExpand(`s1-${x.po_number}`)}>
                              <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.po_number}</td>
                              <td style={{ fontWeight: 600 }}>{x.quote_name} <span style={{ fontSize: '11px', color: '#64748b' }}>({x.items_count} lines)</span></td>
                              <td>{x.project_name} • <span style={{ color: '#64748b' }}>{x.client}</span></td>
                              <td>{subView === 'pf' ? `${x.pf_number || 'PF'} (${x.pf_sent_date})` : (x.order_date || '—')}</td>
                              <td><span className="badge b-default">{x.expected_deposit_month}</span></td>
                              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(x.value)}</td>
                              <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                                <button className="btn btn-sm btn-ghost" onClick={() => navigate('/orders', { state: { openOrderId: x.po_number } })}>
                                  Open <ExternalLink size={12} />
                                </button>
                              </td>
                            </tr>
                            {open && (
                              <tr><td colSpan={8} style={{ padding: 0 }}><LineItemsSubTable items={x.items} /></td></tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* ── STAGE 2: PAYMENTS & ETAs ── */}
          {activeStage === 'payments' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                <KpiCard label="EXPECTED DEPOSITS" value={`R ${formatNum2(s2.summary.expected_deposits_value || 0)}`} sub={`${s2.summary.expected_deposits_count || 0} pending orders & fees`} icon={Clock} iconColor="#d97706" active={subView === 'deposits'} onClick={() => setSubView('deposits')} />
                <KpiCard label="PAYMENTS RECEIVED" value={`R ${formatNum2(s2.summary.payments_received_value || 0)}`} sub={`In selected period`} icon={CheckCircle2} iconColor="#16a34a" />
                <KpiCard label="OUTSTANDING BALANCES" value={`R ${formatNum2(s2.summary.balance_due_value || 0)}`} sub={`${s2.summary.balance_due_count || 0} ongoing orders owing`} icon={CreditCard} active={subView === 'all' || subView === 'balances'} onClick={() => setSubView('balances')} />
                <KpiCard label="PAST-ETA STOCK LINES" value={s2.summary.past_eta_lines_count || 0} sub={`${s2.summary.unallocated_count || 0} unallocated payments`} icon={AlertTriangle} iconColor="#dc2626" valueColor={(s2.summary.past_eta_lines_count || 0) > 0 ? '#dc2626' : '#0f172a'} active={subView === 'unallocated'} onClick={() => setSubView('unallocated')} />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'all', label: `Ongoing Balance Due & ETAs (${s2.balance_due_orders.length})` },
                      { id: 'deposits', label: `Expected Deposits (${s2.expected_deposits.length})` },
                      { id: 'unallocated', label: `Unallocated Payments (${s2.unallocated_payments.length})` },
                    ].map((t) => (
                      <button key={t.id} type="button" className={`btn btn-sm ${(subView === t.id || (subView === 'balances' && t.id === 'all')) ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView(t.id)}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div style={{ position: 'relative', width: '260px' }}>
                    <Search size={14} style={{ position: 'absolute', left: '10px', top: '9px', color: '#94a3b8' }} />
                    <input className="form-control" style={{ paddingLeft: '30px', height: '32px', fontSize: '12.5px' }} placeholder="Search order, client..." value={search} onChange={(e) => setSearch(e.target.value)} />
                  </div>
                </div>

                {subView === 'deposits' ? (
                  <table className="table">
                    <thead><tr><th style={{ width: '30px' }}></th><th>Type</th><th>Ref</th><th>Project / Name</th><th>Client</th><th>Expected</th><th style={{ textAlign: 'right' }}>Amount Due</th><th style={{ textAlign: 'right' }}>Action</th></tr></thead>
                    <tbody>
                      {s2.expected_deposits.filter((x) => matches(`${x.ref} ${x.name} ${x.project_name} ${x.client}`)).map((x) => {
                        const open = !!expandedRows[`s2d-${x.ref}`];
                        return (
                          <React.Fragment key={`${x.type}-${x.ref}`}>
                            <tr className="clickable" onClick={() => toggleExpand(`s2d-${x.ref}`)}>
                              <td>{x.items?.length > 0 ? (open ? <ChevronDown size={14} /> : <ChevronRight size={14} />) : null}</td>
                              <td><span className="badge b-default">{x.type}</span></td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.ref}</td>
                              <td style={{ fontWeight: 600 }}>{x.name} <span style={{ color: '#64748b', fontWeight: 400 }}>({x.project_name})</span></td>
                              <td>{x.client}</td>
                              <td>{x.expected}</td>
                              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(x.amount_due)}</td>
                              <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                                <button className="btn btn-sm btn-ghost" onClick={() => navigate('/payments')}>Payments <ExternalLink size={12} /></button>
                              </td>
                            </tr>
                            {open && x.items?.length > 0 && <tr><td colSpan={8} style={{ padding: 0 }}><LineItemsSubTable items={x.items} /></td></tr>}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                ) : subView === 'unallocated' ? (
                  <table className="table">
                    <thead><tr><th>Payment ID</th><th>Date</th><th>Note</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
                    <tbody>
                      {s2.unallocated_payments.length === 0 ? (
                        <tr><td colSpan={4} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>No unallocated payments.</td></tr>
                      ) : s2.unallocated_payments.map((p) => (
                        <tr key={p.id}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>PAY-{p.id}</td>
                          <td>{p.payment_date}</td>
                          <td>{p.note}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(p.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="table">
                    <thead><tr><th style={{ width: '30px' }}></th><th>Order #</th><th>Project / Spec</th><th>Client</th><th>Stock / ETA Status</th><th style={{ textAlign: 'right' }}>Order Value</th><th style={{ textAlign: 'right' }}>Paid</th><th style={{ textAlign: 'right' }}>Balance Due</th></tr></thead>
                    <tbody>
                      {s2.balance_due_orders.filter((x) => matches(`${x.po_number} ${x.quote_name} ${x.project_name} ${x.client}`)).map((x) => {
                        const open = !!expandedRows[`s2b-${x.po_number}`];
                        return (
                          <React.Fragment key={x.po_number}>
                            <tr className="clickable" onClick={() => toggleExpand(`s2b-${x.po_number}`)}>
                              <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.po_number}</td>
                              <td style={{ fontWeight: 600 }}>{x.quote_name} <span style={{ color: '#64748b', fontWeight: 400 }}>({x.project_name})</span></td>
                              <td>{x.client}</td>
                              <td>
                                <span className={`badge ${x.past_eta_count > 0 ? 'b-danger' : x.eta_summary.includes('All Stock') ? 'b-success' : 'b-warning'}`}>
                                  {x.eta_summary}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(x.value)}</td>
                              <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#16a34a' }}>R {formatNum2(x.paid)}</td>
                              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#d97706' }}>R {formatNum2(x.outstanding)}</td>
                            </tr>
                            {open && <tr><td colSpan={8} style={{ padding: 0 }}><LineItemsSubTable items={x.items} /></td></tr>}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* ── STAGE 3: INITIAL STOCK CHECK ── */}
          {activeStage === 'stock_check' && (
            <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
              <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <strong style={{ fontSize: '14px', color: '#0f172a' }}>Newly Ongoing Orders Awaiting Stock Check ({s3.orders.length})</strong>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    Open in Sales Tracker, fill in Stock Status & Stock on Hand, then click <strong>Mark Stock Checked ✓</strong> to hand off to Purchasing.
                  </div>
                </div>
                <div style={{ position: 'relative', width: '260px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '9px', color: '#94a3b8' }} />
                  <input className="form-control" style={{ paddingLeft: '30px', height: '32px', fontSize: '12.5px' }} placeholder="Search ongoing orders..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>
              <table className="table">
                <thead><tr><th style={{ width: '30px' }}></th><th>Order #</th><th>Project / Spec</th><th>Client</th><th>Lines (On Hand)</th><th style={{ textAlign: 'right' }}>Value</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
                <tbody>
                  {s3.orders.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>All Ongoing orders have been stock-checked!</td></tr>
                  ) : s3.orders.filter((x) => matches(`${x.po_number} ${x.quote_name} ${x.project_name} ${x.client}`)).map((x) => {
                    const open = !!expandedRows[`s3-${x.po_number}`];
                    return (
                      <React.Fragment key={x.po_number}>
                        <tr className="clickable" onClick={() => toggleExpand(`s3-${x.po_number}`)}>
                          <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.po_number}</td>
                          <td style={{ fontWeight: 600 }}>{x.quote_name} <span style={{ color: '#64748b', fontWeight: 400 }}>({x.project_name})</span></td>
                          <td>{x.client}</td>
                          <td><span className="badge b-info">{x.in_stock_lines} / {x.items_count} lines on hand</span></td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(x.value)}</td>
                          <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button className="btn btn-sm btn-ghost" onClick={() => navigate('/sales-tracker', { state: { projectKey: x.project_key, activeTab: 'purchasing' } })}>
                                Sales Tracker <ExternalLink size={12} />
                              </button>
                              <button className="btn btn-sm btn-primary" style={{ background: '#16a34a', borderColor: '#16a34a' }} onClick={() => handleMarkStockChecked(x.po_number)}>
                                <CheckCircle2 size={12} /> Stock Checked
                              </button>
                            </div>
                          </td>
                        </tr>
                        {open && <tr><td colSpan={7} style={{ padding: 0 }}><LineItemsSubTable items={x.items} /></td></tr>}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* ── STAGE 4: PURCHASING & RECEIVING ── */}
          {activeStage === 'purchasing' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                <KpiCard label="ONGOING WITHOUT POs" value={s4.summary.without_po_count || 0} sub="Orders needing supplier POs" icon={ShoppingCart} iconColor="#d97706" active={subView === 'all' || subView === 'no_po'} onClick={() => setSubView('no_po')} />
                <KpiCard label="OVERDUE PURCHASES" value={`R ${formatNum2(s4.summary.overdue_po_value || 0)}`} sub={`${s4.summary.overdue_po_count || 0} PO lines past ETA`} icon={AlertTriangle} iconColor="#dc2626" valueColor={(s4.summary.overdue_po_count || 0) > 0 ? '#dc2626' : '#0f172a'} active={subView === 'overdue'} onClick={() => setSubView('overdue')} />
                <KpiCard label="ETA EXPECTED (PERIOD)" value={`R ${formatNum2(s4.summary.eta_expected_value || 0)}`} sub={`Still to receive total: R ${formatNum2(s4.summary.still_to_receive_value || 0)}`} icon={Clock} active={subView === 'etas'} onClick={() => setSubView('etas')} />
                <KpiCard label="GRN RECEIVED (PERIOD)" value={`R ${formatNum2(s4.summary.grn_received_value || 0)}`} sub={`${s4.summary.unallocated_po_count || 0} unallocated PO lines`} icon={CheckCircle2} iconColor="#16a34a" active={subView === 'grn'} onClick={() => setSubView('grn')} />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'all', label: `Need POs (${s4.ongoing_without_po.length})` },
                      { id: 'progress', label: `Project % Ordered / Received (${s4.project_progress.length})` },
                      { id: 'overdue', label: `Overdue POs (${s4.overdue_pos.length})` },
                      { id: 'etas', label: `Supplier ETAs / Payments (${s4.upcoming_etas.length})` },
                      { id: 'unallocated', label: `Unallocated POs (${s4.unallocated_pos.length})` },
                      { id: 'grn', label: `Period GRNs (${s4.grn_received.length})` },
                    ].map((t) => (
                      <button key={t.id} type="button" className={`btn btn-sm ${(subView === t.id || (subView === 'no_po' && t.id === 'all')) ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView(t.id)}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button className="btn btn-sm btn-ghost" onClick={() => navigate('/purchasing')}>
                    Open Purchasing <ExternalLink size={12} />
                  </button>
                </div>

                {subView === 'progress' ? (
                  <table className="table">
                    <thead><tr><th style={{ width: '30px' }}></th><th>Order #</th><th>Project / Spec</th><th>Stock Checked</th><th>% Ordered</th><th>% Received</th><th style={{ textAlign: 'right' }}>Value</th></tr></thead>
                    <tbody>
                      {s4.project_progress.map((x) => {
                        const open = !!expandedRows[`s4p-${x.po_number}`];
                        return (
                          <React.Fragment key={x.po_number}>
                            <tr className="clickable" onClick={() => toggleExpand(`s4p-${x.po_number}`)}>
                              <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.po_number}</td>
                              <td style={{ fontWeight: 600 }}>{x.quote_name} <span style={{ color: '#64748b', fontWeight: 400 }}>({x.project_name})</span></td>
                              <td><span className={`badge ${x.stock_checked ? 'b-success' : 'b-warning'}`}>{x.stock_checked ? 'Checked' : 'Pending Check'}</span></td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{x.pct_ordered}%</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#16a34a' }}>{x.pct_received}%</td>
                              <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(x.value)}</td>
                            </tr>
                            {open && <tr><td colSpan={7} style={{ padding: 0 }}><LineItemsSubTable items={x.items} /></td></tr>}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                ) : ['overdue', 'etas', 'unallocated'].includes(subView) ? (
                  <table className="table">
                    <thead><tr><th>PO #</th><th>Supplier</th><th>SKU</th><th>Description</th><th style={{ textAlign: 'right' }}>Open Qty</th><th>ETA / Due</th><th style={{ textAlign: 'right' }}>Open Value</th></tr></thead>
                    <tbody>
                      {(subView === 'overdue' ? s4.overdue_pos : subView === 'unallocated' ? s4.unallocated_pos : s4.upcoming_etas).map((pl) => (
                        <tr key={pl.id}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{pl.document_no}</td>
                          <td>{pl.vendor_name}</td>
                          <td style={{ fontFamily: 'monospace' }}>{pl.item_code}</td>
                          <td style={{ maxWidth: '280px' }}>{pl.item_description}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{pl.open_qty}</td>
                          <td><span className={`badge ${pl.is_overdue ? 'b-danger' : 'b-default'}`}>{pl.eta}</span></td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(pl.open_value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : subView === 'grn' ? (
                  <table className="table">
                    <thead><tr><th>GRN #</th><th>Supplier</th><th>SKU</th><th>Description</th><th>Date</th><th style={{ textAlign: 'right' }}>Received Qty</th><th style={{ textAlign: 'right' }}>Total Excl.</th></tr></thead>
                    <tbody>
                      {s4.grn_received.map((g, i) => (
                        <tr key={`${g.document_no}-${i}`}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#16a34a' }}>{g.document_no}</td>
                          <td>{g.vendor_name}</td>
                          <td style={{ fontFamily: 'monospace' }}>{g.item_code}</td>
                          <td style={{ maxWidth: '280px' }}>{g.item_description}</td>
                          <td>{g.date}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{g.received_qty}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(g.total_excl)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="table">
                    <thead><tr><th style={{ width: '30px' }}></th><th>Order #</th><th>Project / Spec</th><th>Client</th><th>Stock Check</th><th>Items Needing PO</th><th style={{ textAlign: 'right' }}>Order Value</th></tr></thead>
                    <tbody>
                      {s4.ongoing_without_po.map((x) => {
                        const open = !!expandedRows[`s4n-${x.po_number}`];
                        return (
                          <React.Fragment key={x.po_number}>
                            <tr className="clickable" onClick={() => toggleExpand(`s4n-${x.po_number}`)}>
                              <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.po_number}</td>
                              <td style={{ fontWeight: 600 }}>{x.quote_name} <span style={{ color: '#64748b', fontWeight: 400 }}>({x.project_name})</span></td>
                              <td>{x.client}</td>
                              <td><span className={`badge ${x.stock_checked ? 'b-success' : 'b-warning'}`}>{x.stock_checked ? 'Stock Checked ✓' : 'Awaiting Check'}</span></td>
                              <td><span className="badge b-danger">{x.unpurchased_count} / {x.total_items} lines need PO</span></td>
                              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(x.value)}</td>
                            </tr>
                            {open && <tr><td colSpan={7} style={{ padding: 0 }}><LineItemsSubTable items={x.items} /></td></tr>}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* ── STAGE 5: WAREHOUSE PICKING ── */}
          {activeStage === 'picking' && (
            <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
              <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <strong style={{ fontSize: '14px', color: '#0f172a' }}>Received & On-Hand Stock Ready to Pick ({s5.orders.length} orders)</strong>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    Click any order to see the exact line items already received (GRN) or on hand ready to pick for Logistics.
                  </div>
                </div>
                <button className="btn btn-sm btn-ghost" onClick={() => navigate('/logistics')}>
                  Open Logistics <ExternalLink size={12} />
                </button>
              </div>
              <table className="table">
                <thead><tr><th style={{ width: '30px' }}></th><th>Order #</th><th>Project / Spec</th><th>Client</th><th>Pickable Lines</th></tr></thead>
                <tbody>
                  {s5.orders.map((x) => {
                    const open = !!expandedRows[`s5-${x.po_number}`];
                    return (
                      <React.Fragment key={x.po_number}>
                        <tr className="clickable" onClick={() => toggleExpand(`s5-${x.po_number}`)}>
                          <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.po_number}</td>
                          <td style={{ fontWeight: 600 }}>{x.quote_name} <span style={{ color: '#64748b', fontWeight: 400 }}>({x.project_name})</span></td>
                          <td>{x.client}</td>
                          <td><span className="badge b-success">{x.pickable_lines} / {x.total_lines} lines ready</span></td>
                        </tr>
                        {open && <tr><td colSpan={5} style={{ padding: 0 }}><LineItemsSubTable items={x.items} mode="picking" /></td></tr>}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* ── STAGE 6: INVOICING ── */}
          {activeStage === 'invoicing' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                <KpiCard label="OPEN PICK TICKETS" value={s6.summary.open_pick_tickets_count || 0} sub="Palladium open TK awaiting invoice/clear" icon={FileText} active={subView === 'all' || subView === 'pick_tickets'} onClick={() => setSubView('pick_tickets')} />
                <KpiCard label="STILL TO INVOICE" value={`R ${formatNum2(s6.summary.still_to_invoice_value || 0)}`} sub={`${s6.summary.still_to_invoice_count || 0} ongoing orders`} icon={Clock} iconColor="#d97706" active={subView === 'to_invoice'} onClick={() => setSubView('to_invoice')} />
                <KpiCard label="ACTUAL VS TARGET (PERIOD)" value={`R ${formatNum2(s6.summary.net_invoiced_period || 0)}`} sub={`Inv: R ${formatNum2(s6.summary.actual_invoiced_period || 0)} • Credits: -R ${formatNum2(s6.summary.actual_credits_period || 0)} • Target: R ${formatNum2(s6.summary.period_target || 0)}`} icon={CheckCircle2} iconColor="#16a34a" active={subView === 'invoiced'} onClick={() => setSubView('invoiced')} />
                <KpiCard label="OVERDUE TO INVOICE (ETA)" value={`R ${formatNum2(s6.summary.overdue_to_invoice_value || 0)}`} sub={`${s6.summary.overdue_to_invoice_count || 0} orders past ETA • ${s6.summary.unallocated_invoices_count || 0} unallocated IN`} icon={AlertTriangle} iconColor="#dc2626" valueColor={(s6.summary.overdue_to_invoice_count || 0) > 0 ? '#dc2626' : '#0f172a'} active={subView === 'overdue'} onClick={() => setSubView('overdue')} />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'all', label: `Open Pick Tickets (${s6.open_pick_tickets.length})` },
                      { id: 'to_invoice', label: `Still to Invoice (${s6.still_to_invoice.length})` },
                      { id: 'overdue', label: `Overdue ETA (${s6.overdue_to_invoice.length})` },
                      { id: 'invoiced', label: `Invoiced & Credits (${s6.invoiced_in_period.length})` },
                      { id: 'unallocated', label: `Unallocated Palladium (${s6.unallocated_invoices.length})` },
                    ].map((t) => (
                      <button key={t.id} type="button" className={`btn btn-sm ${(subView === t.id || (subView === 'pick_tickets' && t.id === 'all')) ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView(t.id)}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={handleSyncPickTickets} disabled={syncingPickTickets}>
                      <RefreshCw size={12} /> {syncingPickTickets ? 'Syncing TK...' : 'Sync Pick Tickets'}
                    </button>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => navigate('/invoices')}>
                      Open Invoices <ExternalLink size={12} />
                    </button>
                  </div>
                </div>

                {(subView === 'all' || subView === 'pick_tickets') ? (
                  <table className="table">
                    <thead><tr><th style={{ width: '30px' }}></th><th>Pick Ticket</th><th>Sales Order</th><th>Customer</th><th>Reference</th><th>Rep</th><th>Status</th><th>Date</th></tr></thead>
                    <tbody>
                      {s6.open_pick_tickets.filter((x) => matches(`${x.document_no} ${x.sales_order_no} ${x.customer_name} ${x.reference}`)).map((pt) => {
                        const open = !!expandedRows[`s6pt-${pt.document_no}`];
                        return (
                          <React.Fragment key={pt.document_no}>
                            <tr className="clickable" onClick={() => toggleExpand(`s6pt-${pt.document_no}`)}>
                              <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{pt.document_no}</td>
                              <td style={{ fontFamily: 'monospace' }}>{pt.sales_order_no}</td>
                              <td style={{ fontWeight: 600 }}>{pt.customer_name}</td>
                              <td>{pt.reference}</td>
                              <td>{pt.sales_person}</td>
                              <td>
                                <span className={`badge ${pt.bit_da ? 'b-success' : pt.bit_picked ? 'b-info' : 'b-warning'}`}>
                                  {pt.bit_da ? 'Picked + DA' : pt.bit_picked ? 'Picked' : pt.bit_printed ? 'Printed' : 'Open'}
                                </span>
                              </td>
                              <td>{pt.doc_date}</td>
                            </tr>
                            {open && (
                              <tr>
                                <td colSpan={8} style={{ padding: '10px 18px', background: '#f8fafc' }}>
                                  <table className="table" style={{ margin: 0, fontSize: '11.5px', background: '#ffffff', border: '1px solid #e2e8f0' }}>
                                    <thead><tr><th>SKU</th><th>Description</th><th>Location</th><th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Picked</th><th>ETA</th></tr></thead>
                                    <tbody>
                                      {pt.items.map((it, idx) => (
                                        <tr key={idx}>
                                          <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{it.item_code}</td>
                                          <td>{it.item_description}</td>
                                          <td>{it.location}</td>
                                          <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{it.qty}</td>
                                          <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#16a34a' }}>{it.qty_picked}</td>
                                          <td>{it.line_eta}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (subView === 'to_invoice' || subView === 'overdue') ? (
                  <table className="table">
                    <thead><tr><th style={{ width: '30px' }}></th><th>Order #</th><th>Project / Spec</th><th>Client</th><th>% Invoiced</th><th style={{ textAlign: 'right' }}>Invoiced</th><th style={{ textAlign: 'right' }}>Still to Invoice</th></tr></thead>
                    <tbody>
                      {(subView === 'overdue' ? s6.overdue_to_invoice : s6.still_to_invoice).filter((x) => matches(`${x.po_number} ${x.quote_name} ${x.project_name} ${x.client}`)).map((x) => {
                        const open = !!expandedRows[`s6inv-${x.po_number}`];
                        return (
                          <React.Fragment key={x.po_number}>
                            <tr className="clickable" onClick={() => toggleExpand(`s6inv-${x.po_number}`)}>
                              <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.po_number}</td>
                              <td style={{ fontWeight: 600 }}>{x.quote_name} <span style={{ color: '#64748b', fontWeight: 400 }}>({x.project_name})</span></td>
                              <td>{x.client}</td>
                              <td><span className={`badge ${x.invoiced_pct >= 100 ? 'b-success' : 'b-warning'}`}>{x.invoiced_pct}%</span></td>
                              <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#16a34a' }}>R {formatNum2(x.invoiced_val)}</td>
                              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#d97706' }}>R {formatNum2(x.to_invoice_val)}</td>
                            </tr>
                            {open && <tr><td colSpan={7} style={{ padding: 0 }}><LineItemsSubTable items={x.items} /></td></tr>}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <table className="table">
                    <thead><tr><th>Doc #</th><th>Type</th><th>Customer</th><th>Reference</th><th>Date</th><th style={{ textAlign: 'right' }}>Total Excl.</th></tr></thead>
                    <tbody>
                      {(subView === 'unallocated' ? s6.unallocated_invoices : s6.invoiced_in_period).filter((x) => matches(`${x.document_no} ${x.customer_name} ${x.reference}`)).map((doc) => (
                        <tr key={doc.document_no}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{doc.document_no}</td>
                          <td><span className={`badge ${doc.type === 'Credit Note' ? 'b-danger' : 'b-success'}`}>{doc.type}</span></td>
                          <td style={{ fontWeight: 600 }}>{doc.customer_name}</td>
                          <td>{doc.reference}</td>
                          <td>{doc.date}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: doc.total_excl < 0 ? '#dc2626' : '#0f172a' }}>R {formatNum2(doc.total_excl)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* ── STAGE 7: PACKING ── */}
          {activeStage === 'packing' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                <KpiCard label="READY TO PACK" value={s7.summary.ready_to_pack_count || 0} sub="Orders with received/on-hand stock" icon={Package} iconColor="#2563eb" active={subView === 'all' || subView === 'ready'} onClick={() => setSubView('ready')} />
                <KpiCard label="ORDERS PACKED" value={s7.summary.packed_count || 0} sub="Packing lists created" icon={CheckCircle2} iconColor="#16a34a" active={subView === 'packed'} onClick={() => setSubView('packed')} />
                <KpiCard label="PREPARE FOR PACKING (ETAs)" value={s7.summary.prepare_eta_count || 0} sub="Last items arriving in selected period" icon={Clock} iconColor="#d97706" active={subView === 'prepare'} onClick={() => setSubView('prepare')} />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'all', label: `Ready to Pack (${s7.ready_to_pack.length})` },
                      { id: 'packed', label: `Packed Orders (${s7.packed_orders.length})` },
                      { id: 'prepare', label: `Prepare by ETA (${s7.prepare_for_packing.length})` },
                    ].map((t) => (
                      <button key={t.id} type="button" className={`btn btn-sm ${(subView === t.id || (subView === 'ready' && t.id === 'all')) ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView(t.id)}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button className="btn btn-sm btn-ghost" onClick={() => navigate('/logistics')}>Open Logistics <ExternalLink size={12} /></button>
                </div>

                {subView === 'packed' ? (
                  <table className="table">
                    <thead><tr><th style={{ width: '30px' }}></th><th>Packing List #</th><th>Order #</th><th>Project</th><th>Boxes / Items</th><th>Status</th><th>Delivery Note</th></tr></thead>
                    <tbody>
                      {s7.packed_orders.map((pl) => {
                        const open = !!expandedRows[`s7pl-${pl.document_number}`];
                        return (
                          <React.Fragment key={pl.document_number}>
                            <tr className="clickable" onClick={() => toggleExpand(`s7pl-${pl.document_number}`)}>
                              <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{pl.document_number}</td>
                              <td style={{ fontFamily: 'monospace' }}>{pl.order_po_number}</td>
                              <td style={{ fontWeight: 600 }}>{pl.project_name}</td>
                              <td>{pl.total_boxes} boxes • {pl.total_items} items</td>
                              <td><span className={`badge ${pl.status === 'Delivered' ? 'b-success' : 'b-info'}`}>{pl.status}</span></td>
                              <td style={{ fontFamily: 'monospace' }}>{pl.delivery_note_number}</td>
                            </tr>
                            {open && (
                              <tr>
                                <td colSpan={7} style={{ padding: '10px 18px', background: '#f8fafc' }}>
                                  <table className="table" style={{ margin: 0, fontSize: '11.5px', background: '#ffffff', border: '1px solid #e2e8f0' }}>
                                    <thead><tr><th>1:1 Code</th><th>Code</th><th>Description</th><th>Box</th><th style={{ textAlign: 'right' }}>Ordered</th><th style={{ textAlign: 'right' }}>Packed</th></tr></thead>
                                    <tbody>
                                      {pl.items.map((it, idx) => (
                                        <tr key={idx}>
                                          <td style={{ fontFamily: 'monospace' }}>{it.one_one_code}</td>
                                          <td style={{ fontFamily: 'monospace' }}>{it.code}</td>
                                          <td>{it.description}</td>
                                          <td>{it.box_number}</td>
                                          <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{it.qty_ordered}</td>
                                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: '#16a34a' }}>{it.qty_packed}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <table className="table">
                    <thead><tr><th style={{ width: '30px' }}></th><th>Order #</th><th>Project / Spec</th><th>Client</th><th>{subView === 'prepare' ? 'Arriving Lines / Next ETA' : 'Ready Lines'}</th></tr></thead>
                    <tbody>
                      {(subView === 'prepare' ? s7.prepare_for_packing : s7.ready_to_pack).map((x) => {
                        const open = !!expandedRows[`s7-${x.po_number}`];
                        return (
                          <React.Fragment key={x.po_number}>
                            <tr className="clickable" onClick={() => toggleExpand(`s7-${x.po_number}`)}>
                              <td>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{x.po_number}</td>
                              <td style={{ fontWeight: 600 }}>{x.quote_name} <span style={{ color: '#64748b', fontWeight: 400 }}>({x.project_name})</span></td>
                              <td>{x.client}</td>
                              <td>
                                {subView === 'prepare'
                                  ? <span className="badge b-warning">{x.arriving_lines} lines • Next ETA: {x.next_eta}</span>
                                  : <span className="badge b-success">{x.ready_lines} lines ready to pack</span>}
                              </td>
                            </tr>
                            {open && <tr><td colSpan={5} style={{ padding: 0 }}><LineItemsSubTable items={x.items} mode={subView === 'prepare' ? 'default' : 'picking'} /></td></tr>}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* ── STAGE 8: DELIVERY ── */}
          {activeStage === 'delivery' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                <KpiCard label="PACKED AWAITING DELIVERY" value={s8.summary.awaiting_delivery_count || 0} sub="Packing lists ready to dispatch" icon={Package} iconColor="#d97706" active={subView === 'all' || subView === 'awaiting'} onClick={() => setSubView('awaiting')} />
                <KpiCard label="PICKED AWAITING DA" value={s8.summary.picked_awaiting_da_count || 0} sub="Palladium picked tickets needing DA" icon={FileText} iconColor="#2563eb" active={subView === 'da'} onClick={() => setSubView('da')} />
                <KpiCard label="DELIVERY SCHEDULE" value={s8.summary.scheduled_count || 0} sub="Active / In-Transit Delivery Notes" icon={Truck} active={subView === 'schedule'} onClick={() => setSubView('schedule')} />
                <KpiCard label="DELIVERED (PERIOD)" value={s8.summary.delivered_count || 0} sub="Completed deliveries in period" icon={CheckCircle2} iconColor="#16a34a" active={subView === 'delivered'} onClick={() => setSubView('delivered')} />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'all', label: `Packed Awaiting Delivery (${s8.packed_awaiting_delivery.length})` },
                      { id: 'da', label: `Picked Awaiting DA (${s8.picked_awaiting_da.length})` },
                      { id: 'schedule', label: `Delivery Schedule (${s8.delivery_schedule.length})` },
                      { id: 'delivered', label: `Delivered (${s8.delivered_in_period.length})` },
                    ].map((t) => (
                      <button key={t.id} type="button" className={`btn btn-sm ${(subView === t.id || (subView === 'awaiting' && t.id === 'all')) ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView(t.id)}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button className="btn btn-sm btn-ghost" onClick={() => navigate('/logistics')}>Open Logistics <ExternalLink size={12} /></button>
                </div>

                {subView === 'da' ? (
                  <table className="table">
                    <thead><tr><th>Pick Ticket</th><th>Sales Order</th><th>Customer</th><th>Reference</th><th>Picked Date</th><th>Lines</th></tr></thead>
                    <tbody>
                      {s8.picked_awaiting_da.map((pt) => (
                        <tr key={pt.document_no}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{pt.document_no}</td>
                          <td style={{ fontFamily: 'monospace' }}>{pt.sales_order_no}</td>
                          <td style={{ fontWeight: 600 }}>{pt.customer_name}</td>
                          <td>{pt.reference}</td>
                          <td>{pt.picked_date}</td>
                          <td><span className="badge b-warning">{pt.items.length} items</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (subView === 'schedule' || subView === 'delivered') ? (
                  <table className="table">
                    <thead><tr><th>DN #</th><th>Order #</th><th>Project</th><th>Method / Driver</th><th>Address</th><th>Status</th><th>Date</th></tr></thead>
                    <tbody>
                      {(subView === 'delivered' ? s8.delivered_in_period : s8.delivery_schedule).map((dn) => (
                        <tr key={dn.document_number}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{dn.document_number}</td>
                          <td style={{ fontFamily: 'monospace' }}>{dn.order_po_number}</td>
                          <td style={{ fontWeight: 600 }}>{dn.project_name}</td>
                          <td>{dn.dispatch_method} ({dn.carrier_driver})</td>
                          <td>{dn.delivery_address}</td>
                          <td><span className={`badge ${dn.status === 'Delivered' ? 'b-success' : 'b-info'}`}>{dn.status}</span></td>
                          <td>{subView === 'delivered' ? dn.received_at : dn.dispatched_at}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="table">
                    <thead><tr><th>Packing List #</th><th>Order #</th><th>Project</th><th>Boxes / Items</th><th>Status</th><th>Created</th></tr></thead>
                    <tbody>
                      {s8.packed_awaiting_delivery.map((pl) => (
                        <tr key={pl.document_number}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{pl.document_number}</td>
                          <td style={{ fontFamily: 'monospace' }}>{pl.order_po_number}</td>
                          <td style={{ fontWeight: 600 }}>{pl.project_name}</td>
                          <td>{pl.total_boxes} boxes • {pl.total_items} items</td>
                          <td><span className="badge b-warning">{pl.status}</span></td>
                          <td>{pl.created_at}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
