import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus, Search, Plus, LayoutGrid, List, ArrowRight, CheckCircle2,
  XCircle, Calendar, Building2, User, Mail, Phone, MapPin, FileText,
  Calculator, Clock, MessageSquare, AlertTriangle, ExternalLink, Trash2,
  Sparkles, Filter, X, RefreshCw
} from 'lucide-react';
import { API_BASE } from '../api_config';
import { useAuth } from '../context/AuthContext';
import { formatZAR } from '../utils/currency';

const STAGES = [
  { id: 'Enquiry', label: 'Enquiry', prob: 10, color: '#64748b', bg: 'rgba(100,116,139,0.12)' },
  { id: 'Brief', label: 'Brief & Discovery', prob: 25, color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  { id: 'Proposal', label: 'Proposal / Design Fee', prob: 50, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  { id: 'Approved', label: 'Approved / Ready', prob: 80, color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
];

const CLOSED_STAGES = [
  { id: 'Converted', label: 'Converted', prob: 100, color: '#10b981', bg: 'rgba(16,185,129,0.14)' },
  { id: 'Lost', label: 'Lost', prob: 0, color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
];

const ALL_STAGES = [...STAGES, ...CLOSED_STAGES];

const OFFERINGS = ['Design & Supply', 'Supply Only', 'Design Only', 'Consulting'];
const SOURCES = ['Referral', 'Architect / Designer', 'Website', 'Repeat Client', 'Cold Outreach', 'Walk-In', 'Other'];
const CLIENT_TYPES = ['Private', 'Commercial', 'Developer', 'Architect', 'Hospitality', 'Retail'];
const LOSS_REASONS = ['Price / Budget', 'Timing / Delayed', 'Lost to Competitor', 'Project Cancelled', 'No Response', 'Scope Mismatch'];

const EMPTY_FORM = {
  // Section 1: Client Info
  clientMode: 'prospect', // 'existing' | 'prospect'
  client_id: '',
  prospect_name: '',
  prospect_company: '',
  prospect_email: '',
  prospect_phone: '',
  prospect_type: 'Private',
  prospect_city: '',
  // Section 2: Project Info
  title: '',
  offering: 'Design & Supply',
  sqm: '',
  landscape_sqm: '',
  site_location: '',
  target_start_date: '',
  expected_close_date: '',
  source: 'Referral',
  owner_name: '',
  // Section 3: Quotes & Estimates
  estimate_mode: 'manual', // 'design_fee' | 'manual'
  design_fee_id: '',
  design_fee_value: '',
  value: '',
  probability: 10,
  quote_reference: '',
  // Section 4: Stages & Tracking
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
  const editable = canEdit ? canEdit('Pipeline') : true;

  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [designFees, setDesignFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // View & Filters
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'table'
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [ownerFilter, setOwnerFilter] = useState('ALL');
  const [showClosed, setShowClosed] = useState(false);

  // Workspace Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('client'); // 'client' | 'project' | 'quotes' | 'tracking'
  const [editingLead, setEditingLead] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Activity / Note input
  const [noteType, setNoteType] = useState('Note');
  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  // Convert Modal
  const [convertTarget, setConvertTarget] = useState(null);
  const [converting, setConverting] = useState(false);
  const [convertResult, setConvertResult] = useState(null);

  // Drag & Drop state
  const [draggedLeadId, setDraggedLeadId] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [leadsRes, clientsRes, feesRes] = await Promise.all([
        fetch(`${API_BASE}/api/leads`),
        fetch(`${API_BASE}/api/clients`),
        fetch(`${API_BASE}/api/leads/design-fees/available`),
      ]);
      if (!leadsRes.ok) throw new Error(`Failed to load leads (${leadsRes.status})`);
      const leadsData = await leadsRes.json();
      setLeads(Array.isArray(leadsData) ? leadsData : []);

      if (clientsRes.ok) {
        const cData = await clientsRes.json();
        setClients(Array.isArray(cData) ? cData : []);
      }
      if (feesRes.ok) {
        const fData = await feesRes.json();
        setDesignFees(Array.isArray(fData) ? fData : []);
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

  // Owners list for filter
  const owners = useMemo(() => {
    const set = new Set();
    leads.forEach((l) => { if (l.owner_name) set.add(l.owner_name); });
    return Array.from(set).sort();
  }, [leads]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const isClosed = l.pipeline_status === 'Converted' || l.pipeline_status === 'Lost' || l.pipeline_status === 'Won';
      if (!showClosed && isClosed && stageFilter === 'ALL') return false;
      if (stageFilter !== 'ALL' && l.pipeline_status !== stageFilter) return false;
      if (ownerFilter !== 'ALL' && l.owner_name !== ownerFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${l.title} ${l.display_client} ${l.prospect_name} ${l.prospect_company} ${l.owner_name} ${l.site_location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, showClosed, stageFilter, ownerFilter, search]);

  // KPI Metrics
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
      owner_name: user?.name || user?.displayName || user?.email?.split('@')[0] || '',
    });
    setActiveTab('client');
    setNoteText('');
    setIsModalOpen(true);
  };

  const openEditModal = (lead, tab = 'client') => {
    setEditingLead(lead);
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
      target_start_date: lead.target_start_date || '',
      expected_close_date: lead.expected_close_date || '',
      source: lead.source || 'Referral',
      owner_name: lead.owner_name || '',
      estimate_mode: lead.estimate_mode || 'manual',
      design_fee_id: lead.design_fee_id ? String(lead.design_fee_id) : '',
      design_fee_value: lead.design_fee_value ? String(lead.design_fee_value) : '',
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

  const handleDesignFeeSelect = (feeId) => {
    const fee = designFees.find((f) => String(f.id) === String(feeId));
    if (!fee) {
      setForm((prev) => ({ ...prev, design_fee_id: '' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      design_fee_id: String(fee.id),
      design_fee_value: String(fee.fee_value || 0),
      value: fee.estimated_product_value > 0 ? String(fee.estimated_product_value) : prev.value,
      sqm: !prev.sqm && fee.sqm ? String(fee.sqm) : prev.sqm,
      landscape_sqm: !prev.landscape_sqm && fee.landscape_sqm ? String(fee.landscape_sqm) : prev.landscape_sqm,
    }));
  };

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
        target_start_date: form.target_start_date,
        expected_close_date: form.expected_close_date,
        source: form.source,
        owner_name: form.owner_name,
        estimate_mode: form.estimate_mode,
        design_fee_id: form.estimate_mode === 'design_fee' && form.design_fee_id ? Number(form.design_fee_id) : null,
        design_fee_value: form.estimate_mode === 'design_fee' ? Number(form.design_fee_value || 0) : 0,
        value: Number(form.value || 0),
        probability: Number(form.probability || 0),
        quote_reference: form.quote_reference,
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

  const formTotalEst = Number(form.value || 0) + (form.estimate_mode === 'design_fee' ? Number(form.design_fee_value || 0) : 0);
  const formWeightedEst = formTotalEst * (Number(form.probability || 0) / 100);

  return (
    <div style={{ padding: '20px 24px', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-primary)' }}>
            <UserPlus size={22} color="var(--text-info, #3b82f6)" />
            Leads & Enquiries
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
            Track pre-project enquiries & estimates separately from CRM and Projects until converted.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            className="btn btn-secondary"
            onClick={loadAll}
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', fontSize: '13px' }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          {editable && (
            <button
              className="btn btn-primary"
              onClick={openCreateModal}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', fontSize: '13px', fontWeight: 600 }}
            >
              <Plus size={16} /> New Lead
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px', marginBottom: '20px' }}>
        <div className="card" style={{ padding: '14px 16px', borderRadius: '10px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', fontWeight: 600 }}>Open Leads</div>
          <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px', color: 'var(--text-primary)' }}>{kpis.openCount}</div>
        </div>
        <div className="card" style={{ padding: '14px 16px', borderRadius: '10px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Lead Pipeline</div>
          <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px', color: '#3b82f6' }}>{formatZAR(kpis.totalPipeline)}</div>
        </div>
        <div className="card" style={{ padding: '14px 16px', borderRadius: '10px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', fontWeight: 600 }}>Weighted Pipeline</div>
          <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px', color: '#10b981' }}>{formatZAR(kpis.weightedPipeline)}</div>
        </div>
        <div className="card" style={{ padding: '14px 16px', borderRadius: '10px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', fontWeight: 600 }}>Follow-Ups Overdue</div>
          <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px', color: kpis.overdueCount > 0 ? '#ef4444' : 'var(--text-primary)' }}>{kpis.overdueCount}</div>
        </div>
        <div className="card" style={{ padding: '14px 16px', borderRadius: '10px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', fontWeight: 600 }}>Conversion Rate</div>
          <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px', color: 'var(--text-primary)' }}>
            {kpis.convRate}% <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>({kpis.convertedCount} won)</span>
          </div>
        </div>
      </div>

      {/* Filter & View Bar */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
        gap: '12px', marginBottom: '16px', padding: '12px 14px',
        background: 'var(--bg-card)', borderRadius: '10px', border: '1px solid var(--border-subtle)'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', flex: 1 }}>
          <div style={{ position: 'relative', minWidth: '220px', flex: '1 1 220px', maxWidth: '340px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              className="form-control"
              placeholder="Search lead, prospect, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '32px', width: '100%', fontSize: '13px' }}
            />
          </div>

          <select className="form-control" value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} style={{ fontSize: '13px', width: 'auto' }}>
            <option value="ALL">All Stages</option>
            {ALL_STAGES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>

          <select className="form-control" value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} style={{ fontSize: '13px', width: 'auto' }}>
            <option value="ALL">All Owners</option>
            {owners.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />
            Show Converted / Lost
          </label>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-main, rgba(0,0,0,0.15))', padding: '4px', borderRadius: '8px' }}>
          <button
            onClick={() => setViewMode('kanban')}
            style={{
              display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 600,
              background: viewMode === 'kanban' ? 'var(--bg-card)' : 'transparent',
              color: viewMode === 'kanban' ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            <LayoutGrid size={14} /> Kanban
          </button>
          <button
            onClick={() => setViewMode('table')}
            style={{
              display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 600,
              background: viewMode === 'table' ? 'var(--bg-card)' : 'transparent',
              color: viewMode === 'table' ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            <List size={14} /> Table
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', marginBottom: '16px', borderRadius: '8px', background: 'rgba(239,68,68,0.12)', color: '#ef4444', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading leads...</div>
      ) : viewMode === 'kanban' ? (
        /* KANBAN BOARD */
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${showClosed ? 6 : 4}, minmax(260px, 1fr))`,
          gap: '14px',
          overflowX: 'auto',
          paddingBottom: '12px'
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
                  background: 'var(--bg-card)',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: '420px'
                }}
              >
                <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: stage.color }} />
                      {stage.label}
                      <span style={{ fontSize: '11px', fontWeight: 600, padding: '1px 7px', borderRadius: '10px', background: stage.bg, color: stage.color }}>
                        {colLeads.length}
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                      {formatZAR(colTotal)} ({stage.prob}%)
                    </div>
                  </div>
                </div>

                <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                  {colLeads.length === 0 ? (
                    <div style={{ padding: '24px 12px', textAlign: 'center', fontSize: '12px', color: 'var(--text-secondary)', opacity: 0.7 }}>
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
                            padding: '12px',
                            borderRadius: '8px',
                            background: 'var(--bg-main, rgba(255,255,255,0.03))',
                            border: overdue ? '1px solid rgba(239,68,68,0.5)' : '1px solid var(--border-subtle)',
                            cursor: 'pointer',
                            transition: 'transform 0.1s ease'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                            <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.3 }}>
                              {lead.title}
                            </div>
                            {lead.estimate_mode === 'design_fee' && (
                              <span title="Estimated from Design Fee" style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '6px', background: 'rgba(139,92,246,0.15)', color: '#a78bfa', fontWeight: 600, flexShrink: 0 }}>
                                DF
                              </span>
                            )}
                          </div>

                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <Building2 size={12} /> {lead.display_client}
                          </div>

                          <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, fontSize: '13px', color: '#10b981' }}>
                              {formatZAR(lead.total_estimate)}
                            </span>
                            {lead.owner_name && (
                              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{lead.owner_name}</span>
                            )}
                          </div>

                          {lead.next_follow_up_date && (
                            <div style={{ marginTop: '8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '5px', color: overdue ? '#ef4444' : 'var(--text-secondary)' }}>
                              <Clock size={11} />
                              {overdue ? 'Overdue: ' : 'Follow-up: '}{lead.next_follow_up_date}
                            </div>
                          )}

                          {editable && lead.pipeline_status !== 'Converted' && lead.pipeline_status !== 'Lost' && (
                            <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'flex-end' }}>
                              <button
                                className="btn btn-secondary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConvertResult(null);
                                  setConvertTarget(lead);
                                }}
                                style={{ fontSize: '11px', padding: '4px 9px', display: 'flex', alignItems: 'center', gap: '4px', color: '#10b981', borderColor: 'rgba(16,185,129,0.4)' }}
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
      ) : (
        /* TABLE VIEW */
        <div className="card" style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-subtle)', background: 'var(--bg-card)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 14px' }}>Lead / Project</th>
                  <th style={{ padding: '12px 14px' }}>Client / Prospect</th>
                  <th style={{ padding: '12px 14px' }}>Stage</th>
                  <th style={{ padding: '12px 14px' }}>Estimate Mode</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Est. Total</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Weighted</th>
                  <th style={{ padding: '12px 14px' }}>Next Follow-Up</th>
                  <th style={{ padding: '12px 14px' }}>Owner</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ padding: '36px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      No leads match your filters. Click <strong>+ New Lead</strong> to add one.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => {
                    const meta = getStageMeta(lead.pipeline_status);
                    const overdue = isOverdue(lead.next_follow_up_date, lead.pipeline_status);
                    return (
                      <tr
                        key={lead.id}
                        onClick={() => openEditModal(lead)}
                        style={{ borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer' }}
                      >
                        <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--text-primary)' }}>{lead.title}</td>
                        <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>{lead.display_client}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{ padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: 600, background: meta.bg, color: meta.color }}>
                            {meta.label}
                          </span>
                        </td>
                        <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>
                          {lead.estimate_mode === 'design_fee' ? `Design Fee${lead.design_fee_ref ? ` (${lead.design_fee_ref})` : ''}` : 'Manual Estimate'}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600 }}>{formatZAR(lead.total_estimate)}</td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', color: 'var(--text-secondary)' }}>{formatZAR(lead.weighted_value)}</td>
                        <td style={{ padding: '12px 14px', color: overdue ? '#ef4444' : 'var(--text-secondary)' }}>
                          {lead.next_follow_up_date || '—'}
                        </td>
                        <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>{lead.owner_name || '—'}</td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          {lead.pipeline_status === 'Converted' && lead.converted_project_key ? (
                            <button
                              className="btn btn-secondary"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/projects/${lead.converted_project_key}`);
                              }}
                              style={{ fontSize: '11px', padding: '4px 8px' }}
                            >
                              Open Project
                            </button>
                          ) : (
                            editable && lead.pipeline_status !== 'Lost' && (
                              <button
                                className="btn btn-secondary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConvertResult(null);
                                  setConvertTarget(lead);
                                }}
                                style={{ fontSize: '11px', padding: '4px 8px', color: '#10b981' }}
                              >
                                Convert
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
        </div>
      )}

      {/* 4-SECTION LEAD WORKSPACE MODAL */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div style={{
            width: '100%', maxWidth: '860px', maxHeight: '90vh', display: 'flex', flexDirection: 'column',
            background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-subtle)', overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>
                  {editingLead ? editingLead.title : 'Create New Lead'}
                </h2>
                {editingLead && (
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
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
                    style={{ background: '#10b981', borderColor: '#10b981', fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '5px' }}
                  >
                    <CheckCircle2 size={14} /> Convert Lead
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* 4-Section Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-main, rgba(0,0,0,0.1))', padding: '0 16px', gap: '4px', overflowX: 'auto' }}>
              {[
                { id: 'client', label: '1. Client Info', icon: User },
                { id: 'project', label: '2. Project Info', icon: Building2 },
                { id: 'quotes', label: '3. Quotes & Estimates', icon: Calculator },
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
                      display: 'flex', alignItems: 'center', gap: '6px', padding: '12px 14px',
                      background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600,
                      borderBottom: active ? '2px solid #3b82f6' : '2px solid transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <Icon size={14} /> {t.label}
                  </button>
                );
              })}
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSave} style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
              {activeTab === 'client' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      className={`btn ${form.clientMode === 'prospect' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setForm((p) => ({ ...p, clientMode: 'prospect', client_id: '' }))}
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      New Prospect (Not in CRM yet)
                    </button>
                    <button
                      type="button"
                      className={`btn ${form.clientMode === 'existing' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setForm((p) => ({ ...p, clientMode: 'existing' }))}
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      Link Existing CRM Client
                    </button>
                  </div>

                  {form.clientMode === 'existing' ? (
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>Select Existing Client</label>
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
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Contact Name</label>
                        <input className="form-control" style={{ width: '100%' }} value={form.prospect_name} onChange={(e) => setForm((p) => ({ ...p, prospect_name: e.target.value }))} placeholder="e.g. Sarah Venter" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Company / Firm Name</label>
                        <input className="form-control" style={{ width: '100%' }} value={form.prospect_company} onChange={(e) => setForm((p) => ({ ...p, prospect_company: e.target.value }))} placeholder="e.g. Venter Architects" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Email</label>
                        <input type="email" className="form-control" style={{ width: '100%' }} value={form.prospect_email} onChange={(e) => setForm((p) => ({ ...p, prospect_email: e.target.value }))} placeholder="sarah@company.co.za" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Phone</label>
                        <input className="form-control" style={{ width: '100%' }} value={form.prospect_phone} onChange={(e) => setForm((p) => ({ ...p, prospect_phone: e.target.value }))} placeholder="082 456 7890" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Client Type</label>
                        <select className="form-control" style={{ width: '100%' }} value={form.prospect_type} onChange={(e) => setForm((p) => ({ ...p, prospect_type: e.target.value }))}>
                          {CLIENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>City / Region</label>
                        <input className="form-control" style={{ width: '100%' }} value={form.prospect_city} onChange={(e) => setForm((p) => ({ ...p, prospect_city: e.target.value }))} placeholder="e.g. Johannesburg" />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'project' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Lead / Project Title *</label>
                    <input className="form-control" style={{ width: '100%' }} required value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Steyn City Penthouse Lighting" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Offering / Scope</label>
                    <select className="form-control" style={{ width: '100%' }} value={form.offering} onChange={(e) => setForm((p) => ({ ...p, offering: e.target.value }))}>
                      {OFFERINGS.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Lead Source</label>
                    <select className="form-control" style={{ width: '100%' }} value={form.source} onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}>
                      {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Lead Owner / Rep</label>
                    <input className="form-control" style={{ width: '100%' }} value={form.owner_name} onChange={(e) => setForm((p) => ({ ...p, owner_name: e.target.value }))} placeholder="Sales Rep name" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Estimated SQM</label>
                    <input type="number" className="form-control" style={{ width: '100%' }} value={form.sqm} onChange={(e) => setForm((p) => ({ ...p, sqm: e.target.value }))} placeholder="e.g. 650" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Landscape SQM</label>
                    <input type="number" className="form-control" style={{ width: '100%' }} value={form.landscape_sqm} onChange={(e) => setForm((p) => ({ ...p, landscape_sqm: e.target.value }))} placeholder="e.g. 300" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Site Location</label>
                    <input className="form-control" style={{ width: '100%' }} value={form.site_location} onChange={(e) => setForm((p) => ({ ...p, site_location: e.target.value }))} placeholder="e.g. Waterfall Estate" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Target Start Date</label>
                    <input type="date" className="form-control" style={{ width: '100%' }} value={form.target_start_date} onChange={(e) => setForm((p) => ({ ...p, target_start_date: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Expected Close Date</label>
                    <input type="date" className="form-control" style={{ width: '100%' }} value={form.expected_close_date} onChange={(e) => setForm((p) => ({ ...p, expected_close_date: e.target.value }))} />
                  </div>
                </div>
              )}

              {activeTab === 'quotes' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      className={`btn ${form.estimate_mode === 'manual' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setForm((p) => ({ ...p, estimate_mode: 'manual' }))}
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      Manual Estimate (No Design Fee)
                    </button>
                    <button
                      type="button"
                      className={`btn ${form.estimate_mode === 'design_fee' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setForm((p) => ({ ...p, estimate_mode: 'design_fee' }))}
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      From Design Fee
                    </button>
                  </div>

                  {form.estimate_mode === 'design_fee' && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', padding: '12px', borderRadius: '8px', background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.25)' }}>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Link Design Fee</label>
                        <select
                          className="form-control"
                          style={{ width: '100%' }}
                          value={form.design_fee_id}
                          onChange={(e) => handleDesignFeeSelect(e.target.value)}
                        >
                          <option value="">-- Select a Design Fee --</option>
                          {designFees.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.fee_ref} — {f.name} ({formatZAR(f.fee_value)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Estimated Design Fee (Excl.)</label>
                        <input type="number" step="0.01" className="form-control" style={{ width: '100%' }} value={form.design_fee_value} onChange={(e) => setForm((p) => ({ ...p, design_fee_value: e.target.value }))} placeholder="0.00" />
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                        Estimated Order / Product Value (Excl.)
                      </label>
                      <input type="number" step="0.01" className="form-control" style={{ width: '100%' }} value={form.value} onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))} placeholder="e.g. 250000" />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Win Probability (%)</label>
                      <input type="number" min="0" max="100" className="form-control" style={{ width: '100%' }} value={form.probability} onChange={(e) => setForm((p) => ({ ...p, probability: e.target.value }))} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Quote / Proposal Reference</label>
                      <input className="form-control" style={{ width: '100%' }} value={form.quote_reference} onChange={(e) => setForm((p) => ({ ...p, quote_reference: e.target.value }))} placeholder="e.g. Q-2026-041" />
                    </div>
                  </div>

                  <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'var(--bg-main, rgba(0,0,0,0.15))', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total Lead Estimate (Feeds Pipeline Reports)</div>
                      <div style={{ fontSize: '18px', fontWeight: 700, color: '#3b82f6' }}>{formatZAR(formTotalEst)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Weighted Value ({form.probability || 0}%)</div>
                      <div style={{ fontSize: '18px', fontWeight: 700, color: '#10b981' }}>{formatZAR(formWeightedEst)}</div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'tracking' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Pipeline Stage</label>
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
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Next Follow-Up Date</label>
                      <input type="date" className="form-control" style={{ width: '100%' }} value={form.next_follow_up_date} onChange={(e) => setForm((p) => ({ ...p, next_follow_up_date: e.target.value }))} />
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Next Action</label>
                      <input className="form-control" style={{ width: '100%' }} value={form.next_action} onChange={(e) => setForm((p) => ({ ...p, next_action: e.target.value }))} placeholder="e.g. Call architect to confirm lighting layout" />
                    </div>
                    {form.pipeline_status === 'Lost' && (
                      <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px', color: '#ef4444' }}>Loss Reason *</label>
                        <select className="form-control" style={{ width: '100%' }} value={form.loss_reason} onChange={(e) => setForm((p) => ({ ...p, loss_reason: e.target.value }))}>
                          <option value="">-- Select Reason --</option>
                          {LOSS_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Activity / Notes Timeline */}
                  {editingLead && (
                    <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '10px' }}>Activity & Notes Timeline</div>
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
                        <button type="button" className="btn btn-secondary" onClick={handleAddNote} disabled={addingNote || !noteText.trim()} style={{ fontSize: '12px' }}>
                          {addingNote ? 'Adding...' : 'Add Note'}
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                        {(editingLead.activities || []).length === 0 ? (
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>No activity logged yet.</div>
                        ) : (
                          editingLead.activities.map((a) => (
                            <div key={a.id} style={{ padding: '8px 10px', borderRadius: '6px', background: 'var(--bg-main, rgba(0,0,0,0.12))', fontSize: '12px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '3px', fontSize: '11px' }}>
                                <strong>{a.type} • {a.user}</strong>
                                <span>{a.timestamp ? a.timestamp.slice(0, 16).replace('T', ' ') : ''}</span>
                              </div>
                              <div style={{ color: 'var(--text-primary)' }}>{a.note}</div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Footer */}
              <div style={{ marginTop: '22px', paddingTop: '14px', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  {editingLead && editable && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleDeleteLead(editingLead)}
                      style={{ color: '#ef4444', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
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

      {/* CONVERT LEAD MODAL */}
      {convertTarget && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 1100,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div style={{
            width: '100%', maxWidth: '500px', background: 'var(--bg-card)',
            borderRadius: '12px', border: '1px solid var(--border-subtle)', padding: '22px'
          }}>
            {!convertResult ? (
              <>
                <h3 style={{ margin: '0 0 8px', fontSize: '17px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={20} color="#10b981" /> Convert Lead to Active Project
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 14px' }}>
                  Converting <strong>{convertTarget.title}</strong> will:
                </p>
                <ul style={{ fontSize: '13px', color: 'var(--text-primary)', paddingLeft: '20px', margin: '0 0 18px', lineHeight: 1.7 }}>
                  <li>
                    {convertTarget.client_id
                      ? `Link to existing CRM Client: ${convertTarget.display_client}`
                      : `Create new CRM Client: ${convertTarget.display_client}`}
                  </li>
                  <li>Create new Project: <strong>{convertTarget.title}</strong></li>
                  {convertTarget.design_fee_id && (
                    <li>Link Design Fee <strong>{convertTarget.design_fee_ref || `#${convertTarget.design_fee_id}`}</strong> to the new Project</li>
                  )}
                  <li>Mark this Lead as <strong>Converted</strong> (removed from open Lead pipeline)</li>
                </ul>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button className="btn btn-secondary" onClick={() => setConvertTarget(null)}>Cancel</button>
                  <button
                    className="btn btn-primary"
                    disabled={converting}
                    onClick={handleConvertLead}
                    style={{ background: '#10b981', borderColor: '#10b981' }}
                  >
                    {converting ? 'Converting...' : 'Confirm & Convert'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 style={{ margin: '0 0 8px', fontSize: '17px', fontWeight: 700, color: '#10b981', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={20} /> Lead Converted Successfully
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                  Client <strong>{convertResult.client?.name}</strong> and Project <strong>{convertResult.project?.name}</strong> are now live in Cloud SQL.
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button className="btn btn-secondary" onClick={() => setConvertTarget(null)}>Stay on Leads</button>
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      const key = convertResult.project?.project_key;
                      setConvertTarget(null);
                      if (key) navigate(`/projects/${key}`);
                    }}
                  >
                    Open New Project <ArrowRight size={14} style={{ marginLeft: '4px' }} />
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
