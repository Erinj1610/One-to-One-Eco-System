import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Plus, LayoutGrid, List, ArrowRight, CheckCircle2,
  Building2, User, Calculator, Clock, MessageSquare, Trash2,
  X, RefreshCw, TrendingUp, AlertTriangle, Layers, FileSpreadsheet
} from 'lucide-react';
import { API_BASE } from '../api_config';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatNum2 } from '../utils/currency';
import SearchableFilterDropdown from '../components/common/SearchableFilterDropdown';
import DesignFeeBuilder from './projects/DesignFeeBuilder';

const STAGES = [
  { id: 'Enquiry', label: 'Enquiry', prob: 10, color: '#475569', badgeClass: 'badge b-default' },
  { id: 'Brief', label: 'Brief & Discovery', prob: 25, color: '#2563eb', badgeClass: 'badge b-info' },
  { id: 'Proposal', label: 'Proposal / Design Fee', prob: 50, color: '#d97706', badgeClass: 'badge b-warning' },
  { id: 'Approved', label: 'Approved / Ready', prob: 80, color: '#7c3aed', badgeClass: 'badge b-info' },
];

const CLOSED_STAGES = [
  { id: 'Converted', label: 'Converted', prob: 100, color: '#16a34a', badgeClass: 'badge b-success' },
  { id: 'Lost', label: 'Lost', prob: 0, color: '#dc2626', badgeClass: 'badge b-danger' },
];

const ALL_STAGES = [...STAGES, ...CLOSED_STAGES];

const OFFERINGS = ['Design & Supply', 'Supply Only', 'Design Only', 'Consulting'];
const SOURCES = ['Referral', 'Architect / Designer', 'Website', 'Repeat Client', 'Cold Outreach', 'Walk-In', 'Other'];
const CLIENT_TYPES = ['Private', 'Commercial', 'Developer', 'Architect', 'Hospitality', 'Retail'];
const LOSS_REASONS = ['Price / Budget', 'Timing / Delayed', 'Lost to Competitor', 'Project Cancelled', 'No Response', 'Scope Mismatch'];

const EMPTY_BOQ_ITEM = () => ({
  id: `boq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  code: '',
  description: '',
  qty: 1,
  cost_price: 0,
  unit_price: 0,
});

const EMPTY_FORM = {
  clientMode: 'prospect',
  client_id: '',
  prospect_name: '',
  prospect_company: '',
  prospect_email: '',
  prospect_phone: '',
  prospect_type: 'Private',
  prospect_city: '',
  title: '',
  offering: 'Design & Supply',
  sqm: '',
  landscape_sqm: '',
  site_location: '',
  start_design_date: '',
  start_order_date: '',
  expected_close_date: '',
  source: 'Referral',
  owner_name: '',
  has_draft_design_fee: false,
  draft_design_fee: null,
  design_fee_value: '',
  order_mode: 'estimate', // 'none' | 'estimate' | 'full_order'
  draft_order: { order_name: '', quote_reference: '', notes: '', items: [EMPTY_BOQ_ITEM()] },
  value: '',
  probability: 10,
  quote_reference: '',
  pipeline_status: 'Enquiry',
  next_action: '',
  next_follow_up_date: '',
  loss_reason: '',
};

const getStageMeta = (status) =>
  ALL_STAGES.find((s) => s.id.toLowerCase() === (status || '').toLowerCase()) || STAGES[0];

const isOverdue = (dateStr, status) => {
  if (!dateStr) return false;
  if (['Converted', 'Won', 'Lost'].includes(status)) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dateStr < today;
};

export default function LeadsPage() {
  const navigate = useNavigate();
  const { user, canEdit } = useAuth();
  const { projectManagers } = useStore();
  const editable = canEdit ? canEdit('Pipeline') : true;

  const pmOptions = useMemo(() => {
    if (!Array.isArray(projectManagers)) return [];
    return projectManagers.map((pm) => (typeof pm === 'string' ? pm : pm?.name || pm?.email)).filter(Boolean);
  }, [projectManagers]);

  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // View & Filters
  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All Stages');
  const [ownerFilter, setOwnerFilter] = useState('All PMs');
  const [activeKpiFilter, setActiveKpiFilter] = useState(null);
  const [showClosed, setShowClosed] = useState(false);

  // Workspace Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('client');
  const [editingLead, setEditingLead] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [showDesignCalcModal, setShowDesignCalcModal] = useState(false);

  // Activity / Note input
  const [noteType, setNoteType] = useState('Note');
  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  // Convert Modal
  const [convertTarget, setConvertTarget] = useState(null);
  const [converting, setConverting] = useState(false);
  const [convertResult, setConvertResult] = useState(null);

  // Drag & Drop
  const [draggedLeadId, setDraggedLeadId] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [leadsRes, clientsRes] = await Promise.all([
        fetch(`${API_BASE}/api/leads`),
        fetch(`${API_BASE}/api/clients`),
      ]);
      if (!leadsRes.ok) throw new Error(`Failed to load leads (${leadsRes.status})`);
      const leadsData = await leadsRes.json();
      setLeads(Array.isArray(leadsData) ? leadsData : []);

      if (clientsRes.ok) {
        const cData = await clientsRes.json();
        setClients(Array.isArray(cData) ? cData : []);
      }
    } catch (err) {
      setError(err.message || 'Could not load Leads data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const owners = useMemo(() => {
    const set = new Set(pmOptions);
    leads.forEach((l) => { if (l.owner_name) set.add(l.owner_name); });
    return Array.from(set).sort();
  }, [leads, pmOptions]);

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const isClosed = l.pipeline_status === 'Converted' || l.pipeline_status === 'Lost' || l.pipeline_status === 'Won';
      if (activeKpiFilter === 'converted') {
        if (l.pipeline_status !== 'Converted' && l.pipeline_status !== 'Won') return false;
      } else if (activeKpiFilter === 'overdue') {
        if (!isOverdue(l.next_follow_up_date, l.pipeline_status)) return false;
      } else {
        if (!showClosed && isClosed && stageFilter === 'All Stages') return false;
      }

      if (stageFilter !== 'All Stages' && l.pipeline_status !== stageFilter) return false;
      if (ownerFilter !== 'All PMs' && l.owner_name !== ownerFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${l.title} ${l.display_client} ${l.prospect_name} ${l.prospect_company} ${l.owner_name} ${l.site_location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, showClosed, stageFilter, ownerFilter, search, activeKpiFilter]);

  const kpis = useMemo(() => {
    const open = leads.filter((l) => !['Converted', 'Won', 'Lost'].includes(l.pipeline_status));
    const converted = leads.filter((l) => l.pipeline_status === 'Converted' || l.pipeline_status === 'Won');
    const lost = leads.filter((l) => l.pipeline_status === 'Lost');
    const totalPipeline = open.reduce((sum, l) => sum + Number(l.total_estimate || 0), 0);
    const weightedPipeline = open.reduce((sum, l) => sum + Number(l.weighted_value || 0), 0);
    const overdueCount = open.filter((l) => isOverdue(l.next_follow_up_date, l.pipeline_status)).length;
    const closedTotal = converted.length + lost.length;
    const convRate = closedTotal > 0 ? Math.round((converted.length / closedTotal) * 100) : 0;
    return {
      openCount: open.length,
      totalPipeline,
      weightedPipeline,
      overdueCount,
      convRate,
      convertedCount: converted.length,
    };
  }, [leads]);

  const openCreateModal = () => {
    setEditingLead(null);
    setForm({
      ...EMPTY_FORM,
      draft_order: { order_name: '', quote_reference: '', notes: '', items: [EMPTY_BOQ_ITEM()] },
      owner_name: pmOptions[0] || user?.name || '',
    });
    setActiveTab('client');
    setNoteText('');
    setIsModalOpen(true);
  };

  const openEditModal = (lead, tab = 'client') => {
    setEditingLead(lead);
    const dOrder = lead.draft_order && typeof lead.draft_order === 'object'
      ? {
          order_name: lead.draft_order.order_name || '',
          quote_reference: lead.draft_order.quote_reference || '',
          notes: lead.draft_order.notes || '',
          items: Array.isArray(lead.draft_order.items) && lead.draft_order.items.length > 0
            ? lead.draft_order.items
            : [EMPTY_BOQ_ITEM()],
        }
      : { order_name: lead.title || '', quote_reference: lead.quote_reference || '', notes: '', items: [EMPTY_BOQ_ITEM()] };

    setForm({
      clientMode: lead.client_id ? 'existing' : 'prospect',
      client_id: lead.client_id ? String(lead.client_id) : '',
      prospect_name: lead.prospect_name || '',
      prospect_company: lead.prospect_company || '',
      prospect_email: lead.prospect_email || '',
      prospect_phone: lead.prospect_phone || '',
      prospect_type: lead.prospect_type || 'Private',
      prospect_city: lead.prospect_city || '',
      title: lead.title || '',
      offering: lead.offering || 'Design & Supply',
      sqm: lead.sqm ? String(lead.sqm) : '',
      landscape_sqm: lead.landscape_sqm ? String(lead.landscape_sqm) : '',
      site_location: lead.site_location || '',
      start_design_date: lead.start_design_date || '',
      start_order_date: lead.start_order_date || '',
      expected_close_date: lead.expected_close_date || '',
      source: lead.source || 'Referral',
      owner_name: lead.owner_name || '',
      has_draft_design_fee: Boolean(lead.has_draft_design_fee),
      draft_design_fee: lead.draft_design_fee || null,
      design_fee_value: lead.design_fee_value ? String(lead.design_fee_value) : '',
      order_mode: lead.order_mode || 'estimate',
      draft_order: dOrder,
      value: lead.value ? String(lead.value) : '',
      probability: lead.probability ?? getStageMeta(lead.pipeline_status).prob,
      quote_reference: lead.quote_reference || '',
      pipeline_status: lead.pipeline_status || 'Enquiry',
      next_action: lead.next_action || '',
      next_follow_up_date: lead.next_follow_up_date || '',
      loss_reason: lead.loss_reason || '',
    });
    setActiveTab(tab);
    setNoteText('');
    setIsModalOpen(true);
  };

  // Compute BOQ total when in full_order mode
  const fullOrderBoqTotal = useMemo(() => {
    const items = form.draft_order?.items || [];
    return items.reduce((sum, it) => sum + (Number(it.qty || 0) * Number(it.unit_price || 0)), 0);
  }, [form.draft_order]);

  const effectiveOrderValue = form.order_mode === 'full_order'
    ? fullOrderBoqTotal
    : Number(form.value || 0);

  const effectiveDesignFeeValue = form.has_draft_design_fee
    ? Number(form.design_fee_value || 0)
    : 0;

  const formTotalEst = effectiveOrderValue + effectiveDesignFeeValue;
  const formWeightedEst = formTotalEst * (Number(form.probability || 0) / 100);

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!form.title.trim()) {
      setActiveTab('project');
      alert('Please enter a Lead / Project Title in Project Info.');
      return;
    }
    if (form.pipeline_status === 'Lost' && !form.loss_reason) {
      setActiveTab('tracking');
      alert('Please select a Loss Reason before marking a lead as Lost.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        client_id: form.clientMode === 'existing' && form.client_id ? Number(form.client_id) : null,
        prospect_name: form.prospect_name,
        prospect_company: form.prospect_company,
        prospect_email: form.prospect_email,
        prospect_phone: form.prospect_phone,
        prospect_type: form.prospect_type,
        prospect_city: form.prospect_city,
        title: form.title.trim(),
        offering: form.offering,
        sqm: Number(form.sqm || 0),
        landscape_sqm: Number(form.landscape_sqm || 0),
        site_location: form.site_location,
        start_design_date: form.start_design_date,
        start_order_date: form.start_order_date,
        expected_close_date: form.expected_close_date,
        source: form.source,
        owner_name: form.owner_name,
        estimate_mode: form.has_draft_design_fee ? 'design_fee' : 'manual',
        has_draft_design_fee: form.has_draft_design_fee,
        draft_design_fee: form.has_draft_design_fee ? form.draft_design_fee : null,
        design_fee_value: effectiveDesignFeeValue,
        order_mode: form.order_mode,
        draft_order: form.order_mode === 'full_order'
          ? { ...form.draft_order, total_value: fullOrderBoqTotal }
          : null,
        value: effectiveOrderValue,
        probability: Number(form.probability || 0),
        quote_reference: form.order_mode === 'full_order' ? (form.draft_order.quote_reference || form.quote_reference) : form.quote_reference,
        pipeline_status: form.pipeline_status,
        next_action: form.next_action,
        next_follow_up_date: form.next_follow_up_date,
        loss_reason: form.pipeline_status === 'Lost' ? form.loss_reason : '',
        updated_by: user?.name || user?.email || 'Team',
      };

      const url = editingLead ? `${API_BASE}/api/leads/${editingLead.id}` : `${API_BASE}/api/leads`;
      const method = editingLead ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Failed to save lead (${res.status})`);
      }
      const saved = await res.json();
      setLeads((prev) =>
        editingLead ? prev.map((l) => (l.id === saved.id ? saved : l)) : [saved, ...prev]
      );
      setIsModalOpen(false);
    } catch (err) {
      alert(err.message || 'Error saving lead');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStageMove = async (lead, newStage) => {
    if (lead.pipeline_status === newStage || lead.pipeline_status === 'Converted') return;
    try {
      const res = await fetch(`${API_BASE}/api/leads/${lead.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pipeline_status: newStage,
          updated_by: user?.name || user?.email || 'Team',
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      }
    } catch (err) {
      console.error('Stage move failed:', err);
    }
  };

  const handleAddNote = async () => {
    if (!editingLead || !noteText.trim()) return;
    setAddingNote(true);
    try {
      const res = await fetch(`${API_BASE}/api/leads/${editingLead.id}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: noteType,
          note: noteText.trim(),
          user: user?.name || user?.email || 'Team',
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setEditingLead(updated);
        setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        setNoteText('');
      }
    } catch (err) {
      alert('Failed to log note');
    } finally {
      setAddingNote(false);
    }
  };

  const handleConvertLead = async () => {
    if (!convertTarget) return;
    setConverting(true);
    try {
      const res = await fetch(`${API_BASE}/api/leads/${convertTarget.id}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          converted_by: user?.name || user?.email || 'Team',
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Conversion failed (${res.status})`);
      }
      const data = await res.json();
      setConvertResult(data);
      setLeads((prev) => prev.map((l) => (l.id === data.lead.id ? data.lead : l)));
    } catch (err) {
      alert(err.message || 'Conversion failed');
    } finally {
      setConverting(false);
    }
  };

  const handleDeleteLead = async (lead) => {
    if (!window.confirm(`Delete lead "${lead.title}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${API_BASE}/api/leads/${lead.id}`, { method: 'DELETE' });
      if (res.ok) {
        setLeads((prev) => prev.filter((l) => l.id !== lead.id));
        setIsModalOpen(false);
      }
    } catch (err) {
      alert('Failed to delete lead');
    }
  };

  const updateBoqItem = (idx, field, val) => {
    setForm((p) => {
      const items = [...(p.draft_order?.items || [])];
      items[idx] = { ...items[idx], [field]: val };
      return { ...p, draft_order: { ...p.draft_order, items } };
    });
  };

  return (
    <div style={{ paddingBottom: '32px' }}>
      {/* PAGE HEADER */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>
            Leads & Enquiries
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#64748b' }}>
            Draft new project enquiries, Design Fees & BOQs here — kept separate from CRM, Projects, Design & Orders until converted.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button className="btn btn-ghost" onClick={loadAll} disabled={loading}>
            <RefreshCw size={13} /> Refresh
          </button>
          {editable && (
            <button className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={14} /> New Lead
            </button>
          )}
        </div>
      </div>

      {/* KPI STRIP */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '18px' }}>
        <div
          className="clickable"
          onClick={() => setActiveKpiFilter(null)}
          style={{
            background: '#ffffff', padding: '16px 18px', borderRadius: '12px',
            border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>OPEN LEADS</span>
            <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Layers size={14} color="#2563eb" />
            </div>
          </div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>{kpis.openCount}</div>
          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>Active enquiries in pipeline</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>TOTAL LEAD PIPELINE</span>
            <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={14} color="#2563eb" />
            </div>
          </div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(kpis.totalPipeline)}</div>
          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>Weighted: R {formatNum2(kpis.weightedPipeline)}</div>
        </div>

        <div
          className="clickable"
          onClick={() => setActiveKpiFilter(activeKpiFilter === 'overdue' ? null : 'overdue')}
          style={{
            background: '#ffffff', padding: '16px 18px', borderRadius: '12px',
            border: activeKpiFilter === 'overdue' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
            boxShadow: activeKpiFilter === 'overdue' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)', cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>FOLLOW-UPS OVERDUE</span>
            <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={14} color={kpis.overdueCount > 0 ? '#dc2626' : '#64748b'} />
            </div>
          </div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: kpis.overdueCount > 0 ? '#dc2626' : '#0f172a', fontFamily: 'monospace' }}>{kpis.overdueCount}</div>
          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>Click to filter overdue actions</div>
        </div>

        <div
          className="clickable"
          onClick={() => setActiveKpiFilter(activeKpiFilter === 'converted' ? null : 'converted')}
          style={{
            background: '#ffffff', padding: '16px 18px', borderRadius: '12px',
            border: activeKpiFilter === 'converted' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
            boxShadow: activeKpiFilter === 'converted' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)', cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>CONVERSION RATE</span>
            <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={14} color="#16a34a" />
            </div>
          </div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>{kpis.convRate}%</div>
          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>{kpis.convertedCount} converted to active projects</div>
        </div>
      </div>

      {/* INTEGRATED LEADS DIRECTORY CARD */}
      <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '300px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '320px' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-tertiary)' }} />
              <input
                type="search"
                placeholder="Search Lead, Prospect, or PM..."
                className="form-control"
                style={{ paddingLeft: '32px', fontSize: '13px', height: '34px' }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {activeKpiFilter && (
              <button
                className="btn btn-sm btn-ghost"
                onClick={() => setActiveKpiFilter(null)}
                style={{ fontSize: '11px', color: 'var(--text-danger)', height: '34px' }}
              >
                Clear Filter ({activeKpiFilter})
              </button>
            )}

            <SearchableFilterDropdown
              value={stageFilter}
              onChange={setStageFilter}
              options={ALL_STAGES.map((s) => s.id)}
              allLabel="All Stages"
              width="150px"
            />

            <SearchableFilterDropdown
              value={ownerFilter}
              onChange={setOwnerFilter}
              options={owners}
              allLabel="All PMs"
              width="145px"
            />

            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748b', cursor: 'pointer', userSelect: 'none' }}>
              <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />
              Show Converted / Lost
            </label>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Showing <strong>{filteredLeads.length}</strong> leads
            </div>
            <div style={{ display: 'flex', border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden', background: '#f8fafc' }}>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                style={{
                  display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 11px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 600,
                  background: viewMode === 'table' ? '#ffffff' : 'transparent',
                  color: viewMode === 'table' ? '#0f172a' : '#64748b',
                  borderRight: '1px solid #e2e8f0'
                }}
              >
                <List size={13} /> Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                style={{
                  display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 11px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 600,
                  background: viewMode === 'kanban' ? '#ffffff' : 'transparent',
                  color: viewMode === 'kanban' ? '#0f172a' : '#64748b',
                }}
              >
                <LayoutGrid size={13} /> Kanban
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div style={{ padding: '12px 20px', background: '#fef2f2', color: '#dc2626', fontSize: '13px', borderBottom: '1px solid #fecaca' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: '48px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>Loading leads...</div>
        ) : viewMode === 'table' ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Lead / Project</th>
                  <th>Client / Prospect</th>
                  <th>Stage</th>
                  <th>Scope Drafted</th>
                  <th style={{ textAlign: 'right' }}>Est. Total (Excl.)</th>
                  <th style={{ textAlign: 'right' }}>Weighted</th>
                  <th>Expected Close</th>
                  <th>Project Manager</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                      No leads found. Click <strong>+ New Lead</strong> to add an enquiry.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => {
                    const meta = getStageMeta(lead.pipeline_status);
                    const overdue = isOverdue(lead.next_follow_up_date, lead.pipeline_status);
                    return (
                      <tr key={lead.id} onClick={() => openEditModal(lead)} style={{ cursor: 'pointer' }}>
                        <td style={{ fontWeight: 600, color: '#0f172a' }}>
                          {lead.title}
                          {lead.site_location && (
                            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 400 }}>{lead.site_location}</div>
                          )}
                        </td>
                        <td style={{ color: '#334155' }}>
                          {lead.display_client}
                          {lead.client_id && (
                            <span className="badge b-info" style={{ marginLeft: '6px', fontSize: '9px' }}>CRM</span>
                          )}
                        </td>
                        <td>
                          <span className={meta.badgeClass}>{meta.label}</span>
                        </td>
                        <td style={{ fontSize: '11.5px', color: '#475569' }}>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            {lead.has_draft_design_fee && <span className="badge b-info">Design Fee</span>}
                            {lead.order_mode === 'full_order' && <span className="badge b-success">Full Order/BOQ</span>}
                            {lead.order_mode === 'estimate' && !lead.has_draft_design_fee && <span className="badge b-default">Manual Est.</span>}
                            {!lead.has_draft_design_fee && lead.order_mode === 'none' && <span className="badge b-default">Enquiry Only</span>}
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600, fontFamily: 'monospace', color: '#0f172a' }}>
                          R {formatNum2(lead.total_estimate)}
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#64748b' }}>
                          R {formatNum2(lead.weighted_value)}
                        </td>
                        <td style={{ color: overdue ? '#dc2626' : '#475569', fontWeight: overdue ? 600 : 400 }}>
                          {lead.expected_close_date || lead.next_follow_up_date || '—'}
                        </td>
                        <td style={{ color: '#475569' }}>{lead.owner_name || '—'}</td>
                        <td style={{ textAlign: 'right' }}>
                          {lead.pipeline_status === 'Converted' && lead.converted_project_key ? (
                            <button
                              className="btn btn-sm btn-ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/projects/${encodeURIComponent(lead.converted_project_key)}`);
                              }}
                            >
                              Open Project <ArrowRight size={12} />
                            </button>
                          ) : (
                            editable && lead.pipeline_status !== 'Lost' && (
                              <button
                                className="btn btn-sm btn-ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConvertResult(null);
                                  setConvertTarget(lead);
                                }}
                                style={{ color: '#16a34a', borderColor: '#bbf7d0' }}
                              >
                                <CheckCircle2 size={12} /> Convert
                              </button>
                            )
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* KANBAN BOARD */
          <div style={{
            padding: '16px 20px',
            background: '#f8fafc',
            display: 'grid',
            gridTemplateColumns: `repeat(${showClosed ? 6 : 4}, minmax(260px, 1fr))`,
            gap: '14px',
            overflowX: 'auto',
          }}>
            {(showClosed ? ALL_STAGES : STAGES).map((stage) => {
              const colLeads = filteredLeads.filter((l) => l.pipeline_status === stage.id);
              const colTotal = colLeads.reduce((s, l) => s + Number(l.total_estimate || 0), 0);
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedLeadId && stage.id !== 'Converted') {
                      const target = leads.find((l) => l.id === draggedLeadId);
                      if (target) handleQuickStageMove(target, stage.id);
                      setDraggedLeadId(null);
                    }
                  }}
                  style={{
                    background: '#ffffff',
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: '400px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
                  }}
                >
                  <div style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', borderTopLeftRadius: '10px', borderTopRightRadius: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 700, fontSize: '12.5px', color: '#0f172a' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: stage.color }} />
                        {stage.label}
                      </div>
                      <span className={stage.badgeClass}>{colLeads.length}</span>
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', fontFamily: 'monospace' }}>
                      R {formatNum2(colTotal)} ({stage.prob}%)
                    </div>
                  </div>

                  <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                    {colLeads.length === 0 ? (
                      <div style={{ padding: '28px 12px', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
                        No leads in {stage.label}
                      </div>
                    ) : (
                      colLeads.map((lead) => {
                        const overdue = isOverdue(lead.next_follow_up_date, lead.pipeline_status);
                        return (
                          <div
                            key={lead.id}
                            draggable={editable && lead.pipeline_status !== 'Converted'}
                            onDragStart={() => setDraggedLeadId(lead.id)}
                            onClick={() => openEditModal(lead)}
                            style={{
                              padding: '12px', borderRadius: '8px', background: '#ffffff',
                              border: overdue ? '1px solid #fca5a5' : '1px solid #e2e8f0',
                              boxShadow: '0 1px 2px rgba(15,23,42,0.04)', cursor: 'pointer',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                              <div style={{ fontWeight: 600, fontSize: '13px', color: '#0f172a', lineHeight: 1.35 }}>
                                {lead.title}
                              </div>
                              <div style={{ display: 'flex', gap: '3px', flexShrink: 0 }}>
                                {lead.has_draft_design_fee && <span className="badge b-info" style={{ fontSize: '9px' }}>DF</span>}
                                {lead.order_mode === 'full_order' && <span className="badge b-success" style={{ fontSize: '9px' }}>ORD</span>}
                              </div>
                            </div>

                            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                              <Building2 size={12} /> {lead.display_client}
                            </div>

                            <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontWeight: 700, fontSize: '13px', color: '#0f172a', fontFamily: 'monospace' }}>
                                R {formatNum2(lead.total_estimate)}
                              </span>
                              {lead.owner_name && (
                                <span style={{ fontSize: '11px', color: '#64748b' }}>{lead.owner_name}</span>
                              )}
                            </div>

                            {lead.next_follow_up_date && (
                              <div style={{ marginTop: '8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '5px', color: overdue ? '#dc2626' : '#64748b' }}>
                                <Clock size={11} />
                                {overdue ? 'Overdue: ' : 'Follow-up: '}{lead.next_follow_up_date}
                              </div>
                            )}

                            {editable && lead.pipeline_status !== 'Converted' && lead.pipeline_status !== 'Lost' && (
                              <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-ghost"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConvertResult(null);
                                    setConvertTarget(lead);
                                  }}
                                  style={{ color: '#16a34a', borderColor: '#bbf7d0' }}
                                >
                                  <CheckCircle2 size={12} /> Convert Lead
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4-SECTION LEAD WORKSPACE MODAL */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div style={{
            width: '100%', maxWidth: '920px', maxHeight: '92vh', display: 'flex', flexDirection: 'column',
            background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', overflow: 'hidden'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
                  {editingLead ? editingLead.title : 'Create New Lead'}
                </h3>
                {editingLead && (
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                    Lead #{editingLead.id} • {editingLead.display_client}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {editingLead && editingLead.pipeline_status !== 'Converted' && editingLead.pipeline_status !== 'Lost' && editable && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setIsModalOpen(false);
                      setConvertResult(null);
                      setConvertTarget(editingLead);
                    }}
                    style={{ background: '#16a34a', borderColor: '#16a34a' }}
                  >
                    <CheckCircle2 size={13} /> Convert Lead
                  </button>
                )}
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setIsModalOpen(false)}>
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* 4-Section Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', padding: '0 16px', gap: '4px', overflowX: 'auto' }}>
              {[
                { id: 'client', label: '1. Client Info', icon: User },
                { id: 'project', label: '2. Project Info', icon: Building2 },
                { id: 'quotes', label: '3. Design Fee & Order BOQ', icon: Calculator },
                { id: 'tracking', label: '4. Stages, Tracking & Notes', icon: MessageSquare },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px', padding: '11px 14px',
                      background: 'none', border: 'none', cursor: 'pointer', fontSize: '12.5px', fontWeight: 600,
                      borderBottom: active ? '2px solid #2563eb' : '2px solid transparent',
                      color: active ? '#0f172a' : '#64748b',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <Icon size={14} /> {t.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSave} style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
              {activeTab === 'client' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      className={`btn ${form.clientMode === 'prospect' ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => setForm((p) => ({ ...p, clientMode: 'prospect', client_id: '' }))}
                    >
                      New Prospect (Not in CRM yet)
                    </button>
                    <button
                      type="button"
                      className={`btn ${form.clientMode === 'existing' ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => setForm((p) => ({ ...p, clientMode: 'existing' }))}
                    >
                      Link Existing CRM Client
                    </button>
                  </div>

                  {form.clientMode === 'existing' ? (
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>Select Existing Client</label>
                      <select
                        className="form-control"
                        value={form.client_id}
                        onChange={(e) => setForm((p) => ({ ...p, client_id: e.target.value }))}
                        style={{ width: '100%' }}
                      >
                        <option value="">-- Choose a CRM Client --</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>{c.company || c.name} ({c.type || 'Client'})</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Contact Name</label>
                        <input className="form-control" style={{ width: '100%' }} value={form.prospect_name} onChange={(e) => setForm((p) => ({ ...p, prospect_name: e.target.value }))} placeholder="e.g. Sarah Venter" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Company / Firm Name</label>
                        <input className="form-control" style={{ width: '100%' }} value={form.prospect_company} onChange={(e) => setForm((p) => ({ ...p, prospect_company: e.target.value }))} placeholder="e.g. Venter Architects" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Email</label>
                        <input type="email" className="form-control" style={{ width: '100%' }} value={form.prospect_email} onChange={(e) => setForm((p) => ({ ...p, prospect_email: e.target.value }))} placeholder="sarah@company.co.za" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Phone</label>
                        <input className="form-control" style={{ width: '100%' }} value={form.prospect_phone} onChange={(e) => setForm((p) => ({ ...p, prospect_phone: e.target.value }))} placeholder="082 456 7890" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Client Type</label>
                        <select className="form-control" style={{ width: '100%' }} value={form.prospect_type} onChange={(e) => setForm((p) => ({ ...p, prospect_type: e.target.value }))}>
                          {CLIENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>City / Region</label>
                        <input className="form-control" style={{ width: '100%' }} value={form.prospect_city} onChange={(e) => setForm((p) => ({ ...p, prospect_city: e.target.value }))} placeholder="e.g. Johannesburg" />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'project' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Lead / Project Title *</label>
                    <input className="form-control" style={{ width: '100%' }} required value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Steyn City Penthouse Lighting" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Offering / Scope</label>
                    <select className="form-control" style={{ width: '100%' }} value={form.offering} onChange={(e) => setForm((p) => ({ ...p, offering: e.target.value }))}>
                      {OFFERINGS.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Project Manager</label>
                    <select className="form-control" style={{ width: '100%' }} value={form.owner_name} onChange={(e) => setForm((p) => ({ ...p, owner_name: e.target.value }))}>
                      <option value="">-- Select Project Manager --</option>
                      {pmOptions.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Lead Source</label>
                    <select className="form-control" style={{ width: '100%' }} value={form.source} onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}>
                      {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Estimated SQM</label>
                    <input type="number" className="form-control" style={{ width: '100%' }} value={form.sqm} onChange={(e) => setForm((p) => ({ ...p, sqm: e.target.value }))} placeholder="e.g. 650" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Landscape SQM</label>
                    <input type="number" className="form-control" style={{ width: '100%' }} value={form.landscape_sqm} onChange={(e) => setForm((p) => ({ ...p, landscape_sqm: e.target.value }))} placeholder="e.g. 300" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Site Location</label>
                    <input className="form-control" style={{ width: '100%' }} value={form.site_location} onChange={(e) => setForm((p) => ({ ...p, site_location: e.target.value }))} placeholder="e.g. Waterfall Estate" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Start Design Date</label>
                    <input type="date" className="form-control" style={{ width: '100%' }} value={form.start_design_date} onChange={(e) => setForm((p) => ({ ...p, start_design_date: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Start Order Date</label>
                    <input type="date" className="form-control" style={{ width: '100%' }} value={form.start_order_date} onChange={(e) => setForm((p) => ({ ...p, start_order_date: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Expected Close Date</label>
                    <input type="date" className="form-control" style={{ width: '100%' }} value={form.expected_close_date} onChange={(e) => setForm((p) => ({ ...p, expected_close_date: e.target.value }))} />
                  </div>
                </div>
              )}

              {activeTab === 'quotes' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {/* PART A: DESIGN FEE DRAFT */}
                  <div style={{ padding: '14px 16px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>A. Design Fee Calculation (Draft Inside Lead)</div>
                        <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                          Stays isolated in Leads until converted — moves to Design module as Draft/Pending upon conversion.
                        </div>
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600, color: '#0f172a', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={form.has_draft_design_fee}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setForm((p) => ({ ...p, has_draft_design_fee: checked }));
                          }}
                        />
                        Include Design Fee
                      </label>
                    </div>

                    {form.has_draft_design_fee && (
                      <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Design Fee (Excl.)</div>
                            <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'monospace', color: '#0f172a' }}>
                              R {formatNum2(form.design_fee_value || 0)}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Design Fee Product Estimate</div>
                            <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'monospace', color: '#2563eb' }}>
                              R {formatNum2(form.draft_design_fee?.fittings || 0)}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => setShowDesignCalcModal(true)}
                        >
                          <Calculator size={14} /> {form.draft_design_fee ? 'Edit Full Design Fee Calculation' : 'Open Full Design Fee Calculator'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* PART B: ORDER / QUOTATION BOQ */}
                  <div style={{ padding: '14px 16px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#ffffff' }}>
                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>B. Order / Quotation BOQ</div>
                      <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                        Choose whether this Lead has only an estimate placeholder or a full Order / BOQ ready to become Pending in Orders on conversion.
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
                      {[
                        { id: 'none', label: 'Design Fee Placeholder Only (No Order Yet)' },
                        { id: 'estimate', label: 'Manual Order Estimate' },
                        { id: 'full_order', label: 'Full Order / BOQ Quotation' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`btn ${form.order_mode === opt.id ? 'btn-primary' : 'btn-ghost'}`}
                          onClick={() => {
                            setForm((p) => ({
                              ...p,
                              order_mode: opt.id,
                              value: opt.id === 'none' && p.draft_design_fee?.fittings ? String(p.draft_design_fee.fittings) : p.value,
                            }));
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {form.order_mode === 'none' && (
                      <div style={{ fontSize: '12.5px', color: '#64748b', padding: '10px 12px', background: '#f8fafc', borderRadius: '6px' }}>
                        Using Design Fee product estimate (<strong>R {formatNum2(form.value || 0)}</strong>) as the pipeline placeholder. No Order will be created in Orders until quoted later on the Project.
                      </div>
                    )}

                    {form.order_mode === 'estimate' && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Estimated Order Value (Excl.)</label>
                          <input type="number" step="0.01" className="form-control" style={{ width: '100%' }} value={form.value} onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))} placeholder="e.g. 250000" />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Quote / Reference</label>
                          <input className="form-control" style={{ width: '100%' }} value={form.quote_reference} onChange={(e) => setForm((p) => ({ ...p, quote_reference: e.target.value }))} placeholder="e.g. Q-2026-041" />
                        </div>
                      </div>
                    )}

                    {form.order_mode === 'full_order' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Order / Quote Name</label>
                            <input
                              className="form-control"
                              style={{ width: '100%' }}
                              value={form.draft_order?.order_name || ''}
                              onChange={(e) => setForm((p) => ({ ...p, draft_order: { ...p.draft_order, order_name: e.target.value } }))}
                              placeholder={form.title || 'e.g. Phase 1 Lighting Supply'}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Quote / PO Reference</label>
                            <input
                              className="form-control"
                              style={{ width: '100%' }}
                              value={form.draft_order?.quote_reference || ''}
                              onChange={(e) => setForm((p) => ({ ...p, draft_order: { ...p.draft_order, quote_reference: e.target.value } }))}
                              placeholder="Auto-generated if blank"
                            />
                          </div>
                        </div>

                        <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                          <table className="table" style={{ margin: 0, fontSize: '12px' }}>
                            <thead>
                              <tr>
                                <th style={{ width: '110px' }}>Code</th>
                                <th>Description</th>
                                <th style={{ width: '75px' }}>Qty</th>
                                <th style={{ width: '110px' }}>Unit Cost</th>
                                <th style={{ width: '110px' }}>Unit Sell</th>
                                <th style={{ width: '110px', textAlign: 'right' }}>Line Total</th>
                                <th style={{ width: '40px' }}></th>
                              </tr>
                            </thead>
                            <tbody>
                              {(form.draft_order?.items || []).map((it, idx) => {
                                const lineTotal = Number(it.qty || 0) * Number(it.unit_price || 0);
                                return (
                                  <tr key={it.id || idx}>
                                    <td><input className="form-control" style={{ height: '28px', fontSize: '12px' }} value={it.code} onChange={(e) => updateBoqItem(idx, 'code', e.target.value)} placeholder="1-1-01" /></td>
                                    <td><input className="form-control" style={{ height: '28px', fontSize: '12px' }} value={it.description} onChange={(e) => updateBoqItem(idx, 'description', e.target.value)} placeholder="Luminaire / Item description" /></td>
                                    <td><input type="number" className="form-control" style={{ height: '28px', fontSize: '12px' }} value={it.qty} onChange={(e) => updateBoqItem(idx, 'qty', e.target.value)} /></td>
                                    <td><input type="number" step="0.01" className="form-control" style={{ height: '28px', fontSize: '12px' }} value={it.cost_price} onChange={(e) => updateBoqItem(idx, 'cost_price', e.target.value)} /></td>
                                    <td><input type="number" step="0.01" className="form-control" style={{ height: '28px', fontSize: '12px' }} value={it.unit_price} onChange={(e) => updateBoqItem(idx, 'unit_price', e.target.value)} /></td>
                                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(lineTotal)}</td>
                                    <td style={{ textAlign: 'center' }}>
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-ghost"
                                        onClick={() => {
                                          setForm((p) => ({
                                            ...p,
                                            draft_order: {
                                              ...p.draft_order,
                                              items: p.draft_order.items.filter((_, i) => i !== idx),
                                            },
                                          }));
                                        }}
                                      >
                                        <X size={12} />
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                          <div style={{ padding: '8px 12px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <button
                              type="button"
                              className="btn btn-sm btn-ghost"
                              onClick={() => setForm((p) => ({ ...p, draft_order: { ...p.draft_order, items: [...(p.draft_order?.items || []), EMPTY_BOQ_ITEM()] } }))}
                            >
                              <Plus size={12} /> Add BOQ Line Item
                            </button>
                            <div style={{ fontSize: '12.5px', fontWeight: 700, fontFamily: 'monospace' }}>
                              Order BOQ Total: R {formatNum2(fullOrderBoqTotal)}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SUMMARY BAR */}
                  <div style={{ padding: '14px 16px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: '#64748b' }}>Total Lead Estimate (Feeds Pipeline Reports)</div>
                      <div style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace', marginTop: '2px' }}>R {formatNum2(formTotalEst)}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#64748b' }}>Win Probability (%)</label>
                        <input type="number" min="0" max="100" className="form-control" style={{ width: '80px', height: '30px', fontSize: '12px' }} value={form.probability} onChange={(e) => setForm((p) => ({ ...p, probability: e.target.value }))} />
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: '#64748b' }}>Weighted Value</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, color: '#16a34a', fontFamily: 'monospace', marginTop: '2px' }}>R {formatNum2(formWeightedEst)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'tracking' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Pipeline Stage</label>
                      <select
                        className="form-control"
                        style={{ width: '100%' }}
                        value={form.pipeline_status}
                        disabled={editingLead?.pipeline_status === 'Converted'}
                        onChange={(e) => {
                          const st = e.target.value;
                          const meta = getStageMeta(st);
                          setForm((p) => ({ ...p, pipeline_status: st, probability: meta.prob }));
                        }}
                      >
                        {ALL_STAGES.filter((s) => s.id !== 'Converted' || editingLead?.pipeline_status === 'Converted').map((s) => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Next Follow-Up Date</label>
                      <input type="date" className="form-control" style={{ width: '100%' }} value={form.next_follow_up_date} onChange={(e) => setForm((p) => ({ ...p, next_follow_up_date: e.target.value }))} />
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>Next Action</label>
                      <input className="form-control" style={{ width: '100%' }} value={form.next_action} onChange={(e) => setForm((p) => ({ ...p, next_action: e.target.value }))} placeholder="e.g. Call architect to confirm lighting layout" />
                    </div>
                    {form.pipeline_status === 'Lost' && (
                      <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#dc2626', marginBottom: '4px' }}>Loss Reason *</label>
                        <select className="form-control" style={{ width: '100%' }} value={form.loss_reason} onChange={(e) => setForm((p) => ({ ...p, loss_reason: e.target.value }))}>
                          <option value="">-- Select Reason --</option>
                          {LOSS_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </div>
                    )}
                  </div>

                  {editingLead && (
                    <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '14px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>Activity & Notes Timeline</div>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                        <select className="form-control" value={noteType} onChange={(e) => setNoteType(e.target.value)} style={{ width: '120px', fontSize: '12px' }}>
                          <option value="Note">Note</option>
                          <option value="Call">Call</option>
                          <option value="Meeting">Meeting</option>
                          <option value="Email">Email</option>
                          <option value="Site Visit">Site Visit</option>
                        </select>
                        <input
                          className="form-control"
                          style={{ flex: 1, fontSize: '13px' }}
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Log a call, meeting note, or client update..."
                        />
                        <button type="button" className="btn btn-ghost" onClick={handleAddNote} disabled={addingNote || !noteText.trim()}>
                          {addingNote ? 'Adding...' : 'Add Note'}
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                        {(editingLead.activities || []).length === 0 ? (
                          <div style={{ fontSize: '12px', color: '#64748b' }}>No activity logged yet.</div>
                        ) : (
                          editingLead.activities.map((a) => (
                            <div key={a.id} style={{ padding: '9px 12px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '12px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', marginBottom: '3px', fontSize: '11px' }}>
                                <strong style={{ color: '#334155' }}>{a.type} • {a.user}</strong>
                                <span>{a.timestamp ? a.timestamp.slice(0, 16).replace('T', ' ') : ''}</span>
                              </div>
                              <div style={{ color: '#0f172a' }}>{a.note}</div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div style={{ marginTop: '22px', paddingTop: '14px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  {editingLead && editable && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleDeleteLead(editingLead)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancel</button>
                  {editable && (
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      {saving ? 'Saving...' : editingLead ? 'Save Changes' : 'Create Lead'}
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FULL DESIGN FEE CALCULATOR MODAL (LEAD DRAFT MODE) */}
      {showDesignCalcModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1200,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div style={{
            width: '100%', maxWidth: '1200px', maxHeight: '92vh', display: 'flex', flexDirection: 'column',
            background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden'
          }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>
                  Lead Design Fee Calculator — {form.title || 'New Lead'}
                </h3>
                <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                  Click "Save & Sync Project Financials" below to attach this calculation to the Lead draft.
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setShowDesignCalcModal(false)}>
                <X size={16} /> Close
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
              <DesignFeeBuilder
                isLocked={false}
                isLeadDraft={true}
                initialLivingArea={Number(form.sqm) || 995}
                initialLandscapeArea={Number(form.landscape_sqm) || 0}
                initialFeeSnapshot={form.draft_design_fee || {
                  name: form.title ? `${form.title} Design Fee` : 'Design Fee Proposal',
                  sqm: Number(form.sqm) || 995,
                  landscapeSqm: Number(form.landscape_sqm) || 0,
                }}
                updateFee={(feeData) => {
                  setForm((p) => ({
                    ...p,
                    has_draft_design_fee: true,
                    draft_design_fee: {
                      ...feeData,
                      name: feeData.feeName || `${p.title || 'Lead'} Design Fee`,
                      sqm: feeData.livingArea,
                      landscapeSqm: feeData.landscapeArea,
                      feeType: feeData.proposalType,
                      estimated_product_value: feeData.fittings || 0,
                    },
                    design_fee_value: String(feeData.feeValue || 0),
                    sqm: feeData.livingArea ? String(feeData.livingArea) : p.sqm,
                    landscape_sqm: feeData.landscapeArea ? String(feeData.landscapeArea) : p.landscape_sqm,
                    value: (p.order_mode === 'none' || !p.value) && feeData.fittings ? String(feeData.fittings) : p.value,
                  }));
                  setShowDesignCalcModal(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* CONVERT LEAD MODAL */}
      {convertTarget && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1100,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div style={{
            width: '100%', maxWidth: '520px', background: '#ffffff',
            borderRadius: '12px', border: '1px solid #e2e8f0',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', padding: '22px'
          }}>
            {!convertResult ? (
              <>
                <h3 style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={18} color="#16a34a" /> Convert Lead to Active Project
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 14px' }}>
                  Converting <strong style={{ color: '#0f172a' }}>{convertTarget.title}</strong> will atomically create:
                </p>
                <ul style={{ fontSize: '13px', color: '#334155', paddingLeft: '20px', margin: '0 0 18px', lineHeight: 1.75 }}>
                  <li>
                    {convertTarget.client_id
                      ? `Link to existing CRM Client: ${convertTarget.display_client}`
                      : `New CRM Client: ${convertTarget.display_client}`}
                  </li>
                  <li>New Project: <strong>{convertTarget.title}</strong> (PM: {convertTarget.owner_name || 'Unassigned'})</li>
                  {convertTarget.has_draft_design_fee && (
                    <li>Design Fee in <strong>Design</strong> module under <strong>Draft / Pending</strong> (R {formatNum2(convertTarget.design_fee_value || 0)})</li>
                  )}
                  {convertTarget.order_mode === 'full_order' && (
                    <li>Order / BOQ in <strong>Orders</strong> module under <strong>Pending</strong> (R {formatNum2(convertTarget.value || 0)})</li>
                  )}
                  {convertTarget.order_mode === 'estimate' && (
                    <li>Order Estimate (R {formatNum2(convertTarget.value || 0)}) saved on Project metadata (no empty Order created)</li>
                  )}
                </ul>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button className="btn btn-ghost" onClick={() => setConvertTarget(null)}>Cancel</button>
                  <button
                    className="btn btn-primary"
                    disabled={converting}
                    onClick={handleConvertLead}
                    style={{ background: '#16a34a', borderColor: '#16a34a' }}
                  >
                    {converting ? 'Converting...' : 'Confirm & Convert'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: 700, color: '#16a34a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={18} /> Lead Converted Successfully
                </h3>
                <p style={{ fontSize: '13px', color: '#475569', margin: '0 0 12px' }}>
                  Created in Cloud SQL:
                </p>
                <ul style={{ fontSize: '13px', color: '#334155', paddingLeft: '20px', margin: '0 0 16px', lineHeight: 1.7 }}>
                  <li>Client: <strong>{convertResult.client?.name}</strong></li>
                  <li>Project: <strong>{convertResult.project?.name}</strong></li>
                  {convertResult.design_fee && <li>Design Fee: <strong>{convertResult.design_fee.fee_ref}</strong> (Draft / Pending)</li>}
                  {convertResult.order && <li>Order: <strong>{convertResult.order.po_number}</strong> (Pending)</li>}
                </ul>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button className="btn btn-ghost" onClick={() => setConvertTarget(null)}>Stay on Leads</button>
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      const key = convertResult.project?.project_key;
                      setConvertTarget(null);
                      if (key) navigate(`/projects/${encodeURIComponent(key)}`);
                    }}
                  >
                    Open New Project <ArrowRight size={13} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
