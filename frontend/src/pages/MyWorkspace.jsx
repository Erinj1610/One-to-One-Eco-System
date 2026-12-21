import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, TrendingUp, CreditCard, PackageCheck, ShoppingCart, Boxes,
  RefreshCw, ExternalLink, CheckCircle2, AlertTriangle, Clock, Search,
  FileText, Package, Truck, Layers, User,
} from 'lucide-react';
import { API_BASE } from '../api_config';
import { useAuth } from '../context/AuthContext';
import { formatNum2 } from '../utils/currency';
import WorkspaceOverviewTab from '../components/workspace/WorkspaceOverviewTab';
import WorkspacePivotTable from '../components/workspace/WorkspacePivotTable';
import WorkspaceLineItemsModal from '../components/workspace/WorkspaceLineItemsModal';
import ActionInbox from '../components/workflow/ActionInbox';

const PERIODS = [
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'next_4_weeks', label: 'Next 4 Weeks' },
  { id: 'fy', label: 'Financial Year' },
  { id: 'all', label: 'All Time' },
];

const GROUP_MODES = [
  { id: 'pm_project', label: 'By PM → Project' },
  { id: 'project', label: 'By Project' },
  { id: 'flat', label: 'Flat Orders' },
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

function ProgressBar({ pct = 0, color = '#2563eb', label }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  return (
    <div style={{ minWidth: '110px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#475569', marginBottom: '3px' }}>
        <span>{label || `${clamped}%`}</span>
        <span style={{ fontWeight: 700 }}>{clamped}%</span>
      </div>
      <div style={{ height: '6px', borderRadius: '999px', background: '#e2e8f0', overflow: 'hidden' }}>
        <div style={{ width: `${clamped}%`, height: '100%', background: color, borderRadius: '999px' }} />
      </div>
    </div>
  );
}

export default function MyWorkspace() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [period, setPeriod] = useState('month');
  const [activeStage, setActiveStage] = useState('overview');
  const [subView, setSubView] = useState('all');
  const [groupBy, setGroupBy] = useState('pm_project');
  const [pmFilter, setPmFilter] = useState('ALL');
  const pmInitializedRef = useRef(false);
  const [forecastGranularity, setForecastGranularity] = useState('monthly');
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncingPickTickets, setSyncingPickTickets] = useState(false);
  const [modalRow, setModalRow] = useState(null);

  const loadHub = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/workspace/process-hub?period=${encodeURIComponent(period)}`);
      if (!res.ok) throw new Error(`Failed to load workspace (${res.status})`);
      const json = await res.json();
      setData(json);

      // Default PM filter to the logged-in PM on first load if their name matches a PM bucket
      if (!pmInitializedRef.current) {
        pmInitializedRef.current = true;
        const userName = (user?.name || '').trim().toLowerCase();
        const pmNames = (json.pm_summary || []).map((p) => p.pm_name).filter(Boolean);
        const matched = userName
          ? pmNames.find((n) => n.toLowerCase() === userName || n.toLowerCase().includes(userName) || userName.includes(n.toLowerCase()))
          : null;
        if (matched) setPmFilter(matched);
      }
    } catch (err) {
      setError(err.message || 'Could not load process workspace');
    } finally {
      setLoading(false);
    }
  }, [period, user]);

  useEffect(() => {
    loadHub();
  }, [loadHub]);

  const handleMarkStockChecked = async (poNumber) => {
    try {
      const res = await fetch(`${API_BASE}/api/workspace/orders/${encodeURIComponent(poNumber)}/stock-checked`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock_checked: true, checked_by: user?.name || user?.email || 'Team' }),
      });
      if (res.ok) loadHub();
    } catch {
      alert('Failed to mark stock checked');
    }
  };

  const handleSyncPickTickets = async () => {
    setSyncingPickTickets(true);
    try {
      const res = await fetch(`${API_BASE}/api/workspace/sync-pick-tickets`, { method: 'POST' });
      if (res.ok) await loadHub();
    } catch {
      alert('Failed to sync Pick Tickets from Palladium');
    } finally {
      setSyncingPickTickets(false);
    }
  };

  const q = search.trim().toLowerCase();
  const applyFilters = useCallback(
    (rows = [], textBuilder) =>
      (rows || []).filter((r) => {
        if (pmFilter !== 'ALL' && (r.pm_name || 'Unassigned') !== pmFilter) return false;
        if (!q) return true;
        return String(textBuilder ? textBuilder(r) : `${r.po_number || ''} ${r.quote_name || ''} ${r.project_name || ''} ${r.client || ''} ${r.pm_name || ''} ${r.title || ''} ${r.document_number || ''}`)
          .toLowerCase()
          .includes(q);
      }),
    [pmFilter, q]
  );

  const openItemsModal = (row, stageLabel) => {
    if (!row) return;
    setModalRow({ ...row, stageLabel });
  };

  const s1 = data?.stage1_pipeline || { summary: {}, leads: [], design_fees: [], pending_orders: [], pf_sent: [], forecast_monthly: [], forecast_weekly: [] };
  const s2 = data?.stage2_payments || { summary: {}, expected_deposits: [], unallocated_payments: [], balance_due_orders: [] };
  const s3 = data?.stage3_stock_check || { summary: {}, orders: [] };
  const s4 = data?.stage4_purchasing || { summary: {}, ongoing_without_po: [], unallocated_pos: [], overdue_pos: [], upcoming_etas: [], grn_received: [], project_progress: [] };
  const s5 = data?.stage5_picking || { summary: {}, orders: [] };
  const s6 = data?.stage6_invoicing || { summary: {}, open_pick_tickets: [], still_to_invoice: [], overdue_to_invoice: [], invoiced_in_period: [], unallocated_invoices: [] };
  const s7 = data?.stage7_packing || { summary: {}, ready_to_pack: [], packed_orders: [], prepare_for_packing: [] };
  const s8 = data?.stage8_delivery || { summary: {}, packed_awaiting_delivery: [], picked_awaiting_da: [], delivery_schedule: [], delivered_in_period: [] };

  const pmOptions = useMemo(() => (data?.pm_summary || []).map((p) => p.pm_name), [data]);

  const stages = [
    { id: 'overview', label: '0. Overview', count: null, icon: LayoutDashboard },
    { id: 'pipeline', label: '1. Pipeline', count: applyFilters(s1.leads).length + applyFilters(s1.pending_orders).length, icon: TrendingUp },
    { id: 'payments', label: '2. Payments & ETAs', count: applyFilters(s2.expected_deposits).length + applyFilters(s2.balance_due_orders).length, icon: CreditCard },
    { id: 'stock_check', label: '3. Stock Check', count: applyFilters(s3.orders).length, icon: PackageCheck },
    { id: 'purchasing', label: '4. Purchasing & GRN', count: applyFilters(s4.ongoing_without_po).length + applyFilters(s4.overdue_pos).length, icon: ShoppingCart },
    { id: 'picking', label: '5. Picking', count: applyFilters(s5.orders).length, icon: Boxes },
    { id: 'invoicing', label: '6. Invoicing', count: applyFilters(s6.open_pick_tickets).length + applyFilters(s6.overdue_to_invoice).length, icon: FileText },
    { id: 'packing', label: '7. Packing', count: applyFilters(s7.ready_to_pack).length, icon: Package },
    { id: 'delivery', label: '8. Delivery', count: applyFilters(s8.packed_awaiting_delivery).length + applyFilters(s8.delivery_schedule).length, icon: Truck },
  ];

  const poCol = (label = 'Order #') => ({
    key: 'po_number',
    label,
    render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>{r.po_number || r.document_number || '—'}</span>,
  });

  const projectClientCol = {
    key: 'project_name',
    label: 'Project / Client',
    render: (r) => (
      <div>
        <div style={{ fontWeight: 600, color: '#0f172a' }}>{r.quote_name || r.project_name || r.title || '—'}</div>
        <div style={{ fontSize: '11px', color: '#64748b' }}>
          {r.project_name && r.quote_name ? `${r.project_name} • ` : ''}{r.client || ''}
        </div>
      </div>
    ),
  };

  return (
    <div style={{ paddingBottom: '36px' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>
            Team Process Workspace
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#64748b' }}>
            Combined Executive Overview & Drill-Down Workflow Reports (click any row to inspect line items)
            {data ? ` • ${data.period_start} to ${data.period_end}` : ''}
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

      {/* GLOBAL PM + PIVOT GROUPING + SEARCH BAR */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', padding: '10px 14px', background: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', fontWeight: 700, color: '#475569' }}>
            <User size={13} /> PM:
          </span>
          <select
            className="form-control"
            style={{ height: '30px', fontSize: '12px', width: 'auto', minWidth: '170px', fontWeight: 600 }}
            value={pmFilter}
            onChange={(e) => setPmFilter(e.target.value)}
          >
            <option value="ALL">All Project Managers</option>
            {pmOptions.map((pm) => (
              <option key={pm} value={pm}>{pm}</option>
            ))}
          </select>
          {pmFilter !== 'ALL' && (
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => setPmFilter('ALL')}>
              Show All PMs
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {activeStage !== 'overview' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#f8fafc', padding: '2px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <Layers size={12} color="#64748b" style={{ marginLeft: '6px' }} />
              {GROUP_MODES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupBy(g.id)}
                  style={{
                    padding: '4px 9px', borderRadius: '4px', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: 600,
                    background: groupBy === g.id ? '#0f172a' : 'transparent',
                    color: groupBy === g.id ? '#ffffff' : '#64748b',
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>
          )}

          <div style={{ position: 'relative', width: '240px' }}>
            <Search size={13} style={{ position: 'absolute', left: '10px', top: '9px', color: '#94a3b8' }} />
            <input
              className="form-control"
              style={{ paddingLeft: '30px', height: '30px', fontSize: '12px' }}
              placeholder="Search order, project, client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* 9 STAGE TABS (0. OVERVIEW + 1..8) */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
        {stages.map((st) => {
          const Icon = st.icon;
          const active = activeStage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => { setActiveStage(st.id); setSubView('all'); }}
              style={{
                display: 'flex', alignItems: 'center', gap: '7px', padding: '9px 13px',
                borderRadius: '10px', cursor: 'pointer', fontSize: '12.5px', fontWeight: 600,
                background: active ? '#0f172a' : '#ffffff',
                color: active ? '#ffffff' : '#334155',
                border: active ? '1px solid #0f172a' : '1px solid #e2e8f0',
              }}
            >
              <Icon size={14} />
              {st.label}
              {st.count !== null && (
                <span style={{
                  fontSize: '11px', fontWeight: 700, padding: '1px 7px', borderRadius: '10px',
                  background: active ? 'rgba(255,255,255,0.2)' : '#f1f5f9',
                  color: active ? '#ffffff' : '#0f172a',
                }}>
                  {st.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <ActionInbox onOpenOrder={(po) => navigate(`/orders?open=${encodeURIComponent(po)}`)} />

      {error && (
        <div style={{ padding: '12px 16px', marginBottom: '16px', borderRadius: '8px', background: '#fef2f2', color: '#dc2626', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {loading && !data ? (
        <div style={{ padding: '48px', textAlign: 'center', color: '#64748b' }}>Loading live process queues...</div>
      ) : (
        <>
          {/* ── 0. OVERVIEW ── */}
          {activeStage === 'overview' && (
            <WorkspaceOverviewTab
              data={data}
              pmFilter={pmFilter}
              onSelectPm={(pm) => setPmFilter(pm)}
              onSelectStage={(st) => { setActiveStage(st); setSubView('all'); }}
            />
          )}

          {/* ── 1. PIPELINE ── */}
          {activeStage === 'pipeline' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                <KpiCard label="OPEN LEADS" value={`R ${formatNum2(applyFilters(s1.leads).reduce((s, r) => s + Number(r.value || 0), 0))}`} sub={`${applyFilters(s1.leads).length} enquiries`} icon={TrendingUp} active={subView === 'leads'} onClick={() => setSubView('leads')} />
                <KpiCard label="PENDING DESIGN FEES" value={`R ${formatNum2(applyFilters(s1.design_fees).reduce((s, r) => s + Number(r.fee_value || 0), 0))}`} sub={`${applyFilters(s1.design_fees).length} awaiting approval`} icon={Clock} iconColor="#d97706" active={subView === 'design_fees'} onClick={() => setSubView('design_fees')} />
                <KpiCard label="PENDING ORDERS" value={`R ${formatNum2(applyFilters(s1.pending_orders).reduce((s, r) => s + Number(r.value || 0), 0))}`} sub={`${applyFilters(s1.pending_orders).length} awaiting deposit`} icon={ShoppingCart} active={subView === 'all' || subView === 'orders'} onClick={() => setSubView('orders')} />
                <KpiCard label="PF INVOICES SENT" value={`R ${formatNum2(applyFilters(s1.pf_sent).reduce((s, r) => s + Number(r.value || 0), 0))}`} sub={`${applyFilters(s1.pf_sent).length} proformas sent`} icon={CheckCircle2} iconColor="#16a34a" active={subView === 'pf'} onClick={() => setSubView('pf')} />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '12px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'all', label: `Pending Orders (${applyFilters(s1.pending_orders).length})` },
                      { id: 'leads', label: `Open Leads (${applyFilters(s1.leads).length})` },
                      { id: 'design_fees', label: `Design Fees (${applyFilters(s1.design_fees).length})` },
                      { id: 'pf', label: `PF Sent (${applyFilters(s1.pf_sent).length})` },
                      { id: 'forecast', label: `Forecast (${s1.fy_label || 'FY'})` },
                    ].map((t) => (
                      <button key={t.id} type="button" className={`btn btn-sm ${(subView === t.id || (subView === 'orders' && t.id === 'all')) ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView(t.id)}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  {subView === 'forecast' && (
                    <div style={{ display: 'flex', border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden' }}>
                      <button type="button" className={`btn btn-xs ${forecastGranularity === 'monthly' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setForecastGranularity('monthly')}>Monthly</button>
                      <button type="button" className={`btn btn-xs ${forecastGranularity === 'weekly' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setForecastGranularity('weekly')}>Weekly</button>
                    </div>
                  )}
                </div>

                {(subView === 'all' || subView === 'orders') && (
                  <WorkspacePivotTable
                    rows={applyFilters(s1.pending_orders)}
                    groupBy={groupBy}
                    valueField="value"
                    onRowClick={(r) => openItemsModal(r, 'Pipeline — Pending Order')}
                    columns={[
                      poCol(),
                      projectClientCol,
                      { key: 'status', label: 'Status', render: (r) => <span className="badge b-warning">{r.status || 'Pending'}</span> },
                      { key: 'expected_deposit_month', label: 'Expected Month' },
                      { key: 'value', label: 'Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.value)}</span> },
                    ]}
                  />
                )}

                {subView === 'leads' && (
                  <WorkspacePivotTable
                    rows={applyFilters(s1.leads)}
                    groupBy={groupBy}
                    valueField="value"
                    columns={[
                      { key: 'title', label: 'Lead Title', render: (r) => <strong>{r.title}</strong> },
                      { key: 'client', label: 'Client' },
                      { key: 'stage', label: 'Stage', render: (r) => <span className="badge b-info">{r.stage}</span> },
                      { key: 'expected_close_date', label: 'Expected Close' },
                      { key: 'value', label: 'Est. Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.value)}</span> },
                    ]}
                  />
                )}

                {subView === 'design_fees' && (
                  <WorkspacePivotTable
                    rows={applyFilters(s1.design_fees)}
                    groupBy={groupBy}
                    valueField="fee_value"
                    columns={[
                      { key: 'fee_ref', label: 'Fee Ref', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{r.fee_ref}</span> },
                      { key: 'name', label: 'Project / Fee Name', render: (r) => <span>{r.name} <span style={{ color: '#64748b' }}>({r.project_name})</span></span> },
                      { key: 'status', label: 'Status', render: (r) => <span className="badge b-warning">{r.status}</span> },
                      { key: 'fee_value', label: 'Fee Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.fee_value)}</span> },
                    ]}
                  />
                )}

                {subView === 'pf' && (
                  <WorkspacePivotTable
                    rows={applyFilters(s1.pf_sent)}
                    groupBy={groupBy}
                    valueField="value"
                    onRowClick={(r) => openItemsModal(r, 'Pipeline — PF Sent')}
                    columns={[
                      poCol('Quote / PF #'),
                      projectClientCol,
                      { key: 'pf_date', label: 'PF Date' },
                      { key: 'value', label: 'Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.value)}</span> },
                    ]}
                  />
                )}

                {subView === 'forecast' && (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="table" style={{ margin: 0 }}>
                      <thead>
                        <tr>
                          <th>Period</th>
                          <th style={{ textAlign: 'right' }}>Leads Expected</th>
                          <th style={{ textAlign: 'right' }}>Design Fees</th>
                          <th style={{ textAlign: 'right' }}>Orders Expected</th>
                          <th style={{ textAlign: 'right' }}>Total Expected</th>
                          <th style={{ textAlign: 'right' }}>Actual Converted</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(forecastGranularity === 'monthly' ? (s1.forecast_monthly || []) : (s1.forecast_weekly || [])).map((row) => (
                          <tr key={row.key} style={{ background: row.is_current ? '#eff6ff' : undefined }}>
                            <td style={{ fontWeight: row.is_current ? 700 : 500 }}>{row.label}</td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(row.leads_expected)}</td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(row.design_fees_expected)}</td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(row.orders_expected)}</td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(row.total_expected)}</td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#16a34a', fontWeight: 700 }}>R {formatNum2(row.actual_converted)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ── 2. PAYMENTS & ETAs ── */}
          {activeStage === 'payments' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                <KpiCard label="EXPECTED DEPOSITS" value={`R ${formatNum2(applyFilters(s2.expected_deposits).reduce((s, r) => s + Number(r.amount_due || 0), 0))}`} sub={`${applyFilters(s2.expected_deposits).length} orders awaiting deposit`} icon={CreditCard} iconColor="#d97706" active={subView === 'all' || subView === 'deposits'} onClick={() => setSubView('deposits')} />
                <KpiCard label="BALANCE DUE (ONGOING)" value={`R ${formatNum2(applyFilters(s2.balance_due_orders).reduce((s, r) => s + Number(r.outstanding || 0), 0))}`} sub={`${applyFilters(s2.balance_due_orders).length} orders with balance`} icon={AlertTriangle} iconColor="#dc2626" active={subView === 'balance'} onClick={() => setSubView('balance')} />
                <KpiCard label="PAYMENTS RECEIVED" value={`R ${formatNum2(s2.summary.payments_received_value || 0)}`} sub={`${s2.summary.unallocated_count || 0} unallocated receipts`} icon={CheckCircle2} iconColor="#16a34a" />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '12px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '6px' }}>
                  <button type="button" className={`btn btn-sm ${subView !== 'balance' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView('deposits')}>Expected Deposits ({applyFilters(s2.expected_deposits).length})</button>
                  <button type="button" className={`btn btn-sm ${subView === 'balance' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView('balance')}>Balance Due & ETAs ({applyFilters(s2.balance_due_orders).length})</button>
                </div>

                {subView !== 'balance' ? (
                  <WorkspacePivotTable
                    rows={applyFilters(s2.expected_deposits)}
                    groupBy={groupBy}
                    valueField="amount_due"
                    onRowClick={(r) => openItemsModal(r, 'Payments — Expected Deposit')}
                    columns={[
                      poCol(),
                      projectClientCol,
                      { key: 'expected_deposit_month', label: 'Expected Month' },
                      { key: 'amount_due', label: 'Deposit Due', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#d97706' }}>R {formatNum2(r.amount_due)}</span> },
                    ]}
                  />
                ) : (
                  <WorkspacePivotTable
                    rows={applyFilters(s2.balance_due_orders)}
                    groupBy={groupBy}
                    valueField="outstanding"
                    onRowClick={(r) => openItemsModal(r, 'Payments — Balance Due')}
                    columns={[
                      poCol(),
                      projectClientCol,
                      {
                        key: 'collection',
                        label: 'Collection Progress',
                        render: (r) => <ProgressBar pct={r.value > 0 ? (r.paid / r.value) * 100 : 0} color="#16a34a" label={`R ${formatNum2(r.paid)} paid`} />,
                      },
                      {
                        key: 'eta_summary',
                        label: 'ETA Status',
                        render: (r) => <span className={`badge ${r.past_eta_count > 0 ? 'b-danger' : 'b-warning'}`}>{r.eta_summary || '—'}</span>,
                      },
                      { key: 'outstanding', label: 'Outstanding', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#d97706' }}>R {formatNum2(r.outstanding)}</span> },
                    ]}
                  />
                )}
              </div>
            </>
          )}

          {/* ── 3. STOCK CHECK ── */}
          {activeStage === 'stock_check' && (
            <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
              <WorkspacePivotTable
                rows={applyFilters(s3.orders)}
                groupBy={groupBy}
                valueField="value"
                emptyText="All Ongoing orders have been stock-checked!"
                onRowClick={(r) => openItemsModal(r, 'Initial Stock Check')}
                columns={[
                  poCol(),
                  projectClientCol,
                  {
                    key: 'readiness',
                    label: 'Stock Readiness',
                    render: (r) => <ProgressBar pct={r.items_count > 0 ? (r.in_stock_lines / r.items_count) * 100 : 0} color="#0891b2" label={`${r.in_stock_lines} / ${r.items_count} lines`} />,
                  },
                  { key: 'value', label: 'Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.value)}</span> },
                  {
                    key: 'actions',
                    label: 'Handoff',
                    align: 'right',
                    render: (r) => (
                      <div style={{ display: 'inline-flex', gap: '6px' }} onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="btn btn-sm btn-primary" style={{ background: '#16a34a', borderColor: '#16a34a' }} onClick={() => handleMarkStockChecked(r.po_number)}>
                          <CheckCircle2 size={12} /> Stock Checked
                        </button>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          )}

          {/* ── 4. PURCHASING & GRN ── */}
          {activeStage === 'purchasing' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                <KpiCard label="NEED SUPPLIER POs" value={applyFilters(s4.ongoing_without_po).length} sub="Orders needing POs" icon={ShoppingCart} iconColor="#d97706" active={subView === 'all' || subView === 'no_po'} onClick={() => setSubView('all')} />
                <KpiCard label="OVERDUE PO LINES" value={applyFilters(s4.overdue_pos).length} sub={`R ${formatNum2(applyFilters(s4.overdue_pos).reduce((s, r) => s + Number(r.open_value || 0), 0))}`} icon={AlertTriangle} iconColor="#dc2626" valueColor="#dc2626" active={subView === 'overdue'} onClick={() => setSubView('overdue')} />
                <KpiCard label="UPCOMING ETAs" value={applyFilters(s4.upcoming_etas).length} sub="Expected deliveries" icon={Clock} active={subView === 'etas'} onClick={() => setSubView('etas')} />
                <KpiCard label="PROJECT % ORDERED" value={applyFilters(s4.project_progress).length} sub="Active project rollups" icon={CheckCircle2} iconColor="#16a34a" active={subView === 'progress'} onClick={() => setSubView('progress')} />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '12px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {[
                    { id: 'all', label: `Need POs (${applyFilters(s4.ongoing_without_po).length})` },
                    { id: 'progress', label: `Project % Ordered / Received (${applyFilters(s4.project_progress).length})` },
                    { id: 'overdue', label: `Overdue POs (${applyFilters(s4.overdue_pos).length})` },
                    { id: 'etas', label: `Upcoming ETAs (${applyFilters(s4.upcoming_etas).length})` },
                  ].map((t) => (
                    <button key={t.id} type="button" className={`btn btn-sm ${subView === t.id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView(t.id)}>{t.label}</button>
                  ))}
                </div>

                {subView === 'all' && (
                  <WorkspacePivotTable
                    rows={applyFilters(s4.ongoing_without_po)}
                    groupBy={groupBy}
                    valueField="value"
                    onRowClick={(r) => openItemsModal(r, 'Purchasing — Need PO')}
                    columns={[poCol(), projectClientCol, { key: 'lines', label: 'Lines', render: (r) => <span className="badge b-warning">{r.items_count || (r.items || []).length} lines</span> }, { key: 'value', label: 'Order Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.value)}</span> }]}
                  />
                )}
                {subView === 'progress' && (
                  <WorkspacePivotTable
                    rows={applyFilters(s4.project_progress)}
                    groupBy={groupBy}
                    valueField="value"
                    onRowClick={(r) => openItemsModal(r, 'Purchasing — Project Progress')}
                    columns={[
                      poCol(),
                      projectClientCol,
                      { key: 'ordered', label: '% Ordered', render: (r) => <ProgressBar pct={r.ordered_pct} color="#2563eb" label="Ordered" /> },
                      { key: 'received', label: '% Received', render: (r) => <ProgressBar pct={r.received_pct} color="#16a34a" label="Received" /> },
                    ]}
                  />
                )}
                {subView === 'overdue' && (
                  <WorkspacePivotTable
                    rows={applyFilters(s4.overdue_pos)}
                    groupBy={groupBy}
                    valueField="open_value"
                    onRowClick={(r) => openItemsModal(r, 'Purchasing — Overdue PO')}
                    columns={[poCol('PO #'), { key: 'vendor_name', label: 'Supplier' }, { key: 'item_description', label: 'Item' }, { key: 'eta', label: 'ETA', render: (r) => <span className="badge b-danger">{r.eta || 'Overdue'}</span> }, { key: 'open_value', label: 'Open Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.open_value)}</span> }]}
                  />
                )}
                {subView === 'etas' && (
                  <WorkspacePivotTable
                    rows={applyFilters(s4.upcoming_etas)}
                    groupBy={groupBy}
                    valueField="open_value"
                    onRowClick={(r) => openItemsModal(r, 'Purchasing — Upcoming ETA')}
                    columns={[poCol('PO #'), { key: 'vendor_name', label: 'Supplier' }, { key: 'item_description', label: 'Item' }, { key: 'eta', label: 'ETA', render: (r) => <span className="badge b-info">{r.eta || '—'}</span> }, { key: 'open_value', label: 'Open Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.open_value)}</span> }]}
                  />
                )}
              </div>
            </>
          )}

          {/* ── 5. PICKING ── */}
          {activeStage === 'picking' && (
            <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
              <WorkspacePivotTable
                rows={applyFilters(s5.orders)}
                groupBy={groupBy}
                valueField="value"
                emptyText="No orders currently ready to pick."
                onRowClick={(r) => openItemsModal(r, 'Warehouse Picking')}
                columns={[
                  poCol(),
                  projectClientCol,
                  { key: 'pickable', label: 'Pickable Progress', render: (r) => <ProgressBar pct={r.total_lines > 0 ? (r.pickable_lines / r.total_lines) * 100 : 0} color="#0d9488" label={`${r.pickable_lines} / ${r.total_lines} lines`} /> },
                  { key: 'value', label: 'Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.value)}</span> },
                ]}
              />
            </div>
          )}

          {/* ── 6. INVOICING ── */}
          {activeStage === 'invoicing' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                <KpiCard label="OVERDUE TO INVOICE" value={applyFilters(s6.overdue_to_invoice).length} sub={`R ${formatNum2(applyFilters(s6.overdue_to_invoice).reduce((s, r) => s + Number(r.to_invoice_val || 0), 0))}`} icon={AlertTriangle} iconColor="#dc2626" valueColor="#dc2626" active={subView === 'overdue'} onClick={() => setSubView('overdue')} />
                <KpiCard label="OPEN PICK TICKETS" value={applyFilters(s6.open_pick_tickets).length} sub="Picked / awaiting invoice" icon={FileText} iconColor="#d97706" active={subView === 'all' || subView === 'tickets'} onClick={() => setSubView('all')} />
                <KpiCard label="STILL TO INVOICE" value={`R ${formatNum2(applyFilters(s6.still_to_invoice).reduce((s, r) => s + Number(r.to_invoice_val || 0), 0))}`} sub={`${applyFilters(s6.still_to_invoice).length} orders`} icon={Clock} active={subView === 'still'} onClick={() => setSubView('still')} />
                <KpiCard label="NET INVOICED (PERIOD)" value={`R ${formatNum2(s6.summary.net_invoiced_period || 0)}`} sub={`Target: R ${formatNum2(s6.summary.period_target || 0)}`} icon={CheckCircle2} iconColor="#16a34a" />
              </div>

              <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ padding: '12px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button type="button" className={`btn btn-sm ${subView === 'all' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView('all')}>Open Pick Tickets ({applyFilters(s6.open_pick_tickets).length})</button>
                    <button type="button" className={`btn btn-sm ${subView === 'overdue' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView('overdue')}>Overdue ({applyFilters(s6.overdue_to_invoice).length})</button>
                    <button type="button" className={`btn btn-sm ${subView === 'still' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView('still')}>Still to Invoice ({applyFilters(s6.still_to_invoice).length})</button>
                  </div>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={handleSyncPickTickets} disabled={syncingPickTickets}>
                    <RefreshCw size={12} /> {syncingPickTickets ? 'Syncing...' : 'Sync Pick Tickets'}
                  </button>
                </div>

                {subView === 'all' && (
                  <WorkspacePivotTable
                    rows={applyFilters(s6.open_pick_tickets)}
                    groupBy={groupBy}
                    valueField="to_invoice_val"
                    onRowClick={(r) => openItemsModal(r, 'Invoicing — Open Pick Ticket')}
                    columns={[poCol('Pick / Order #'), projectClientCol, { key: 'status', label: 'Stage', render: (r) => <span className="badge b-warning">{r.bit_invoiced ? 'Invoiced' : r.bit_picked ? 'Picked' : 'Open'}</span> }, { key: 'to_invoice_val', label: 'Value', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>R {formatNum2(r.to_invoice_val || 0)}</span> }]}
                  />
                )}
                {(subView === 'overdue' || subView === 'still') && (
                  <WorkspacePivotTable
                    rows={applyFilters(subView === 'overdue' ? s6.overdue_to_invoice : s6.still_to_invoice)}
                    groupBy={groupBy}
                    valueField="to_invoice_val"
                    onRowClick={(r) => openItemsModal(r, 'Invoicing — To Invoice')}
                    columns={[
                      poCol(),
                      projectClientCol,
                      { key: 'inv_pct', label: '% Invoiced', render: (r) => <ProgressBar pct={r.invoiced_pct || 0} color={subView === 'overdue' ? '#dc2626' : '#2563eb'} label="Invoiced" /> },
                      { key: 'to_invoice_val', label: 'Remaining', align: 'right', render: (r) => <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#d97706' }}>R {formatNum2(r.to_invoice_val)}</span> },
                    ]}
                  />
                )}
              </div>
            </>
          )}

          {/* ── 7. PACKING ── */}
          {activeStage === 'packing' && (
            <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
              <div style={{ padding: '12px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '6px' }}>
                <button type="button" className={`btn btn-sm ${subView !== 'prepare' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView('all')}>Ready to Pack ({applyFilters(s7.ready_to_pack).length})</button>
                <button type="button" className={`btn btn-sm ${subView === 'prepare' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView('prepare')}>Prepare for Upcoming ETA ({applyFilters(s7.prepare_for_packing).length})</button>
              </div>
              <WorkspacePivotTable
                rows={applyFilters(subView === 'prepare' ? s7.prepare_for_packing : s7.ready_to_pack)}
                groupBy={groupBy}
                valueField="value"
                onRowClick={(r) => openItemsModal(r, 'Warehouse Packing')}
                columns={[
                  poCol(),
                  projectClientCol,
                  { key: 'next_eta', label: 'Target / ETA', render: (r) => <span className="badge b-info">{r.next_eta || 'Ready Now'}</span> },
                  { key: 'lines', label: 'Lines', align: 'right', render: (r) => <span>{r.arriving_lines || (r.items || []).length} lines</span> },
                ]}
              />
            </div>
          )}

          {/* ── 8. DELIVERY ── */}
          {activeStage === 'delivery' && (
            <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: '#ffffff' }}>
              <div style={{ padding: '12px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '6px' }}>
                <button type="button" className={`btn btn-sm ${subView !== 'schedule' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView('all')}>Awaiting Delivery ({applyFilters(s8.packed_awaiting_delivery).length})</button>
                <button type="button" className={`btn btn-sm ${subView === 'schedule' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSubView('schedule')}>Delivery Schedule ({applyFilters(s8.delivery_schedule).length})</button>
              </div>
              <WorkspacePivotTable
                rows={applyFilters(subView === 'schedule' ? s8.delivery_schedule : s8.packed_awaiting_delivery)}
                groupBy={groupBy}
                valueField="value"
                onRowClick={(r) => openItemsModal(r, 'Logistics & Delivery')}
                columns={[
                  poCol(subView === 'schedule' ? 'DN #' : 'Order #'),
                  projectClientCol,
                  { key: 'status', label: 'Status', render: (r) => <span className={`badge ${r.pod_received ? 'b-success' : 'b-warning'}`}>{r.status || 'Awaiting Dispatch'}</span> },
                  { key: 'carrier', label: 'Carrier / Method', render: (r) => <span>{r.carrier_driver || r.dispatch_method || '—'}</span> },
                ]}
              />
            </div>
          )}
        </>
      )}

      {/* READ-ONLY LINE ITEMS POPUP MODAL */}
      <WorkspaceLineItemsModal
        modalData={modalRow}
        onClose={() => setModalRow(null)}
        navigate={navigate}
      />
    </div>
  );
}
