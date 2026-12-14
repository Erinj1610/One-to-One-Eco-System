import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { API_BASE } from '../api_config';
import TemplateSettings from './admin/TemplateSettings';
import DropdownSettings from './admin/DropdownSettings';
import SystemAlertSettings from './admin/SystemAlertSettings';
import ModuleNavigationSettings from './admin/ModuleNavigationSettings';
import ReleasesDeploymentSettings from './admin/ReleasesDeploymentSettings';
import ApiIntegrationsSettings from './admin/ApiIntegrationsSettings';
import WorkflowManager from './admin/WorkflowManager';
import DriveFolderSettings from './admin/DriveFolderSettings';
import CompanyProfileSettings from './admin/CompanyProfileSettings';
import RateCardSettings from './admin/RateCardSettings';
import { 
  Users, Shield, Key, Plus, Search, Check, AlertTriangle, 
  Trash2, Edit3, RefreshCw, Copy, CheckCircle2, Lock, Unlock,
  Sliders, Grid, List, Layers, ArrowRight, UserPlus, ExternalLink, X,
  Briefcase, CheckSquare, Sparkles, RotateCcw, SlidersHorizontal, ChevronLeft, ArrowLeft, Building2, Percent
} from 'lucide-react';
import SettingsUsersTab from '../components/settings/SettingsUsersTab';
import SettingsActivityLogTab from '../components/settings/SettingsActivityLogTab';
import SettingsProjectManagersTab from '../components/settings/SettingsProjectManagersTab';


const MODULE_GROUPS = [
  {
    name: 'Studio & Creative Design',
    modules: ['Design tracker', 'Design fee', 'Projects']
  },
  {
    name: 'Sales & CRM Pipeline',
    modules: ['Dashboard', 'CRM', 'Pipeline']
  },
  {
    name: 'Procurement & Commerce',
    modules: ['Products', 'BOQ Maker', 'Orders', 'Invoices']
  },
  {
    name: 'Governance & Administration',
    modules: ['Time tracking', 'Documents', 'HR & people', 'Reports', 'Support']
  }
];

const PERMISSION_LEVELS = ['Full access', 'Can edit', 'View only', 'No access'];

const getRoleBadgeStyle = (roleName) => {
  const norm = (roleName || '').toLowerCase();
  if (norm.includes('admin')) {
    return { bg: '#f8fafc', color: '#0f172a', border: '1px solid #cbd5e1' };
  }
  if (norm.includes('senior')) {
    return { bg: '#f1f5f9', color: '#1e293b', border: '1px solid #cbd5e1' };
  }
  if (norm.includes('designer')) {
    return { bg: '#f8fafc', color: '#334155', border: '1px solid #e2e8f0' };
  }
  if (norm.includes('coordinator')) {
    return { bg: '#ffffff', color: '#475569', border: '1px solid #cbd5e1' };
  }
  if (norm.includes('showroom')) {
    return { bg: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0' };
  }
  return { bg: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0' };
};

const getPermLevelStyle = (level) => {
  switch (level) {
    case 'Full access':
      return { label: 'Full access', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.25)', dot: '#10b981' };
    case 'Can edit':
      return { label: 'Can edit', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.12)', border: '1px solid rgba(56, 189, 248, 0.25)', dot: '#38bdf8' };
    case 'View only':
      return { label: 'View only', color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.12)', border: '1px solid rgba(251, 191, 36, 0.25)', dot: '#fbbf24' };
    case 'No access':
    default:
      return { label: 'No access', color: '#9ca3af', bg: 'rgba(156, 163, 175, 0.08)', border: '1px solid rgba(156, 163, 175, 0.2)', dot: '#6b7280' };
  }
};

const getInitials = (name, email) => {
  if (name && name !== 'Unknown') {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }
  if (email) return email.slice(0, 2).toUpperCase();
  return 'U';
};

const ROLES = ['Admin', 'Senior Designer', 'Designer', 'Coordinator', 'Showroom'];
const MODULES = ['Dashboard', 'CRM', 'Pipeline', 'Design tracker', 'Projects', 'Design fee', 'Time tracking', 'Products', 'BOQ Maker', 'Orders', 'Invoices', 'Documents', 'HR & people', 'Reports', 'Support'];

const RATES = [
  { zone: 'Experiential living (30%)',     concept: 180, schematic: 144, final: 117,   budget: 1050 },
  { zone: 'Secondary living (60%)',         concept: 105, schematic: 84,  final: 68.25, budget: 750 },
  { zone: 'Non-experiential (10%)',         concept: 30,  schematic: 24,  final: 19.50, budget: 300 },
  { zone: 'Experiential landscape (40%)',   concept: 140, schematic: 112, final: 91,    budget: 825 },
  { zone: 'Secondary landscape (60%)',      concept: 55,  schematic: 44,  final: 35.75, budget: 525 },
];

function DesignFeeCostingsSettings() {
  const DEFAULT_COSTING_MATRIX = {
    currency_rates: { usdConv: 20.00 },
    phase_multipliers: { schematicPercent: 0.80, finalPercent: 0.65, siteSupportPercent: 0.2272, commissioningPercent: 0.1070 },
    area_rates: {
      experiential_living: { archFitting: 1050.00, conceptLighting: 180.00 },
      secondary_living: { archFitting: 750.00, conceptLighting: 105.00 },
      non_experiential_living: { archFitting: 300.00, conceptLighting: 30.00 },
      experiential_landscape: { archFitting: 825.00, conceptLighting: 140.00 },
      secondary_landscape: { archFitting: 525.00, conceptLighting: 55.00 }
    },
    default_discounts: { designDiscountRate: 0.20, archDiscountRate: 0.04 },
    signature_consultant_flat: { siteSupport: 4000.00, commissioning: 4000.00 }
  };

  const [costingRates, setCostingRates] = useState(DEFAULT_COSTING_MATRIX);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE}/admin/configs/DESIGN_FEE_RATES`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.config_json && Object.keys(data.config_json).length > 0) {
          setCostingRates(data.config_json);
        }
      })
      .catch(err => console.error("Error fetching rate card:", err));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_BASE}/admin/configs/DESIGN_FEE_RATES`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(costingRates)
      });
      if (res.ok) {
        setMessage({ type: 'success', text: 'Design Fee Costings Rate Card saved successfully!' });
        setTimeout(() => setMessage(null), 3000);
      } else {
        setMessage({ type: 'error', text: 'Failed to save rate card.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Error saving rate card.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animation-fade-in" style={{ paddingBottom: '30px' }}>
      <div className="section-label">💰 Design Fee Costings Rate Card Matrix</div>
      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
        Configure backend base rates for Architectural Fittings, Concept Lighting, and phase multipliers used when creating new project fee proposals.
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', marginBottom: '20px', overflowX: 'auto' }}>
        <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', color: 'var(--text-primary)' }}>📐 Meterage & Phase Costing Rates (Excl. VAT)</h4>
        
        <table className="table" style={{ width: '100%', fontSize: '11.5px', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#fef08a', color: '#854d0e', textAlign: 'center', fontWeight: 700 }}>
              <th style={{ padding: '6px', border: '1px solid #fde047', background: 'transparent' }}></th>
              <th style={{ padding: '6px', border: '1px solid #fde047' }}>0.00%</th>
              <th style={{ padding: '6px', border: '1px solid #fde047' }}>0.00%</th>
              <th style={{ padding: '6px', border: '1px solid #fde047' }}>
                <input 
                  type="number" step="1" style={{ width: '60px', textAlign: 'center', background: 'white', border: '1px solid #ca8a04', borderRadius: '3px', fontWeight: 700 }}
                  value={Math.round((costingRates.phase_multipliers?.schematicPercent * 100) || 80)}
                  onChange={e => setCostingRates({
                    ...costingRates,
                    phase_multipliers: { ...costingRates.phase_multipliers, schematicPercent: (parseFloat(e.target.value) || 0) / 100 }
                  })}
                /> %
              </th>
              <th style={{ padding: '6px', border: '1px solid #fde047' }}>
                <input 
                  type="number" step="1" style={{ width: '60px', textAlign: 'center', background: 'white', border: '1px solid #ca8a04', borderRadius: '3px', fontWeight: 700 }}
                  value={Math.round((costingRates.phase_multipliers?.finalPercent * 100) || 65)}
                  onChange={e => setCostingRates({
                    ...costingRates,
                    phase_multipliers: { ...costingRates.phase_multipliers, finalPercent: (parseFloat(e.target.value) || 0) / 100 }
                  })}
                /> %
              </th>
              <th style={{ padding: '6px', border: '1px solid #fde047' }}>
                <input 
                  type="number" step="0.01" style={{ width: '65px', textAlign: 'center', background: 'white', border: '1px solid #ca8a04', borderRadius: '3px', fontWeight: 700 }}
                  value={(costingRates.phase_multipliers?.siteSupportPercent * 100) || 22.72}
                  onChange={e => setCostingRates({
                    ...costingRates,
                    phase_multipliers: { ...costingRates.phase_multipliers, siteSupportPercent: (parseFloat(e.target.value) || 0) / 100 }
                  })}
                /> %
              </th>
              <th style={{ padding: '6px', border: '1px solid #fde047' }}>
                <input 
                  type="number" step="0.01" style={{ width: '65px', textAlign: 'center', background: 'white', border: '1px solid #ca8a04', borderRadius: '3px', fontWeight: 700 }}
                  value={(costingRates.phase_multipliers?.commissioningPercent * 100) || 10.70}
                  onChange={e => setCostingRates({
                    ...costingRates,
                    phase_multipliers: { ...costingRates.phase_multipliers, commissioningPercent: (parseFloat(e.target.value) || 0) / 100 }
                  })}
                /> %
              </th>
            </tr>
            <tr style={{ background: 'rgba(255,255,255,0.03)', textAlign: 'left', fontWeight: 700 }}>
              <th style={{ padding: '10px 8px' }}>Areas</th>
              <th style={{ padding: '10px 8px' }}>Architectural Fitting (R/m²)</th>
              <th style={{ padding: '10px 8px' }}>Concept Lighting Design (R/m²)</th>
              <th style={{ padding: '10px 8px' }}>Schematic Design Development</th>
              <th style={{ padding: '10px 8px' }}>Final Design</th>
              <th style={{ padding: '10px 8px' }}>Site Support</th>
              <th style={{ padding: '10px 8px' }}>Commissioning</th>
            </tr>
          </thead>
          <tbody>
            {[
              { key: 'experiential_living', label: 'Experiential Living' },
              { key: 'secondary_living', label: 'Secondary Living' },
              { key: 'non_experiential_living', label: 'Non-Experiential Living' },
              { key: 'experiential_landscape', label: 'Experiential Landscape' },
              { key: 'secondary_landscape', label: 'Secondary Landscape' }
            ].map(row => {
              const concept = costingRates.area_rates?.[row.key]?.conceptLighting || 0;
              const schematic = concept * (costingRates.phase_multipliers?.schematicPercent || 0.8);
              const finalD = concept * (costingRates.phase_multipliers?.finalPercent || 0.65);

              return (
                <tr key={row.key} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px', fontWeight: 700 }}>{row.label}</td>
                  <td style={{ padding: '8px' }}>
                    <input 
                      type="number"
                      className="form-control"
                      style={{ height: '30px', fontSize: '12px', width: '130px' }}
                      value={costingRates.area_rates?.[row.key]?.archFitting || 0}
                      onChange={e => setCostingRates({
                        ...costingRates,
                        area_rates: {
                          ...(costingRates.area_rates || {}),
                          [row.key]: {
                            ...(costingRates.area_rates?.[row.key] || {}),
                            archFitting: parseFloat(e.target.value) || 0
                          }
                        }
                      })}
                    />
                  </td>
                  <td style={{ padding: '8px' }}>
                    <input 
                      type="number"
                      className="form-control"
                      style={{ height: '30px', fontSize: '12px', width: '130px' }}
                      value={costingRates.area_rates?.[row.key]?.conceptLighting || 0}
                      onChange={e => setCostingRates({
                        ...costingRates,
                        area_rates: {
                          ...(costingRates.area_rates || {}),
                          [row.key]: {
                            ...(costingRates.area_rates?.[row.key] || {}),
                            conceptLighting: parseFloat(e.target.value) || 0
                          }
                        }
                      })}
                    />
                  </td>
                  <td style={{ padding: '8px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    R {schematic.toFixed(2)}
                  </td>
                  <td style={{ padding: '8px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    R {finalD.toFixed(2)}
                  </td>
                  <td style={{ padding: '8px', color: 'var(--text-tertiary)', fontSize: '11px' }}>
                    {((costingRates.phase_multipliers?.siteSupportPercent || 0.2272) * 100).toFixed(2)}% of Subtotal
                  </td>
                  <td style={{ padding: '8px', color: 'var(--text-tertiary)', fontSize: '11px' }}>
                    {((costingRates.phase_multipliers?.commissioningPercent || 0.1070) * 100).toFixed(2)}% of Subtotal
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', marginBottom: '20px', maxWidth: '500px' }}>
        <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: 'var(--text-primary)' }}>💱 Currency & Signature Consultant Fees</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>USD Conversion Rate (ZAR / USD)</label>
            <input 
              type="number" step="0.1" className="form-control" style={{ height: '32px', fontSize: '12px' }}
              value={costingRates.currency_rates?.usdConv || 20.00}
              onChange={e => setCostingRates({
                ...costingRates,
                currency_rates: { ...costingRates.currency_rates, usdConv: parseFloat(e.target.value) || 20.00 }
              })}
            />
          </div>
          <div>
            <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Signature Consultant Site Support Flat (R)</label>
            <input 
              type="number" className="form-control" style={{ height: '32px', fontSize: '12px' }}
              value={costingRates.signature_consultant_flat?.siteSupport || 4000}
              onChange={e => setCostingRates({
                ...costingRates,
                signature_consultant_flat: { ...costingRates.signature_consultant_flat, siteSupport: parseFloat(e.target.value) || 0 }
              })}
            />
          </div>
          <div>
            <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Signature Consultant Commissioning Flat (R)</label>
            <input 
              type="number" className="form-control" style={{ height: '32px', fontSize: '12px' }}
              value={costingRates.signature_consultant_flat?.commissioning || 4000}
              onChange={e => setCostingRates({
                ...costingRates,
                signature_consultant_flat: { ...costingRates.signature_consultant_flat, commissioning: parseFloat(e.target.value) || 0 }
              })}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Rate Card'}
        </button>
      </div>

      {message && (
        <div style={{ 
          marginTop: '16px', padding: '10px 14px', borderRadius: '6px', 
          background: message.type === 'success' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
          border: message.type === 'success' ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid rgba(239, 68, 68, 0.2)',
          color: message.type === 'success' ? 'var(--text-success)' : 'var(--text-danger)',
          fontSize: '12.5px', textAlign: 'center'
        }}>
          {message.text}
        </div>
      )}
    </div>
  );
}



export default function SettingsPage() {
  const { isAdmin, refreshPermissions } = useAuth();
  const navigate = useNavigate();

  const { 
    projects, 
    updateProject, 
    alertSettings, 
    setAlertSettings, 
    moduleConfig, 
    setModuleConfig, 
    projectManagers, 
    setProjectManagers, 
    activityLogs,
    refreshActivityLogs
  } = useStore();


  const hostname = typeof window !== 'undefined' ? (window.location.hostname || '') : '';
  const isStaging = hostname.includes('staging') || hostname.includes('localhost') || hostname.includes('127.0.0.1');

  const SETTINGS_CATEGORIES = [
    {
      group: 'Organization & Brand',
      description: 'Studio identity, VAT, billing entity & financial margin baselines',
      tabs: [
        { 
          id: 'General', 
          label: 'Company Profile & Branding', 
          desc: 'Studio address, VAT numbers, invoice banking details & document header previews.',
          icon: Building2 
        },
        { 
          id: 'Rate card', 
          label: 'Rate Cards & Target Margins', 
          desc: 'Default margin percentages, design fees, and commercial pricing models.',
          icon: Percent 
        }
      ]
    },
    {
      group: 'Team & Governance',
      description: 'Staff accounts, role permission matrix, and access security logs',
      tabs: [
        { 
          id: 'Users & Permissions', 
          label: 'Users & Access Permissions', 
          desc: 'Manage staff accounts, assign standard roles, and adjust granular module permissions.',
          icon: Shield, 
          adminOnly: true 
        },
        { 
          id: 'Project managers', 
          label: 'Project Managers & Leads', 
          desc: 'Active studio PMs assigned to projects, client orders, and delivery pipelines.',
          icon: Briefcase, 
          adminOnly: true 
        },
        { 
          id: 'Activity log', 
          label: 'Activity Audit Log', 
          desc: 'Comprehensive timestamped audit trail of logins, edits, allocations, and deletions.',
          icon: List, 
          adminOnly: true 
        }
      ]
    },
    {
      group: 'Workflow & Operations',
      description: 'Project pipeline milestones, cloud storage automation & document layouts',
      tabs: [
        { 
          id: 'Workflow Stages', 
          label: 'Workflow Stages', 
          desc: 'Linear milestone phases and automatic blockers across all project pipelines.',
          icon: SlidersHorizontal 
        },
        { 
          id: 'Drive & Folders', 
          label: 'Google Drive Routing', 
          desc: 'Dynamic cloud storage folder structures, document routing, and duplicate consolidation.',
          icon: Layers, 
          adminOnly: true 
        },
        { 
          id: 'Dropdowns', 
          label: 'Dropdowns & Lookups', 
          desc: 'Central management for tags, categories, client types, and custom statuses.',
          icon: Grid, 
          adminOnly: true 
        },
        { 
          id: 'Templates', 
          label: 'Document Templates', 
          desc: 'Thermal sticker presets, Argox label layouts, and document export definitions.',
          icon: Copy, 
          adminOnly: true 
        }
      ]
    },
    {
      group: 'System & Releases',
      description: 'Cloud Run revision promotion, system alert rules & external integrations',
      tabs: [
        ...(isStaging ? [{ 
          id: 'Releases & Deployments', 
          label: 'Releases & Deployments', 
          desc: 'Promote verified staging revisions directly to live production traffic.',
          icon: Sparkles, 
          adminOnly: true 
        }] : []),
        { 
          id: 'Alerts', 
          label: 'System Alerts & Rules', 
          desc: 'Automated margin warnings, overdue order notifications, and threshold alerts.',
          icon: AlertTriangle 
        },
        { 
          id: 'Modules', 
          label: 'Modules & Navigation', 
          desc: 'Control navigation visibility and toggle specialized portal features.',
          icon: Sliders, 
          adminOnly: true 
        },
        { 
          id: 'Integrations', 
          label: 'API Integrations', 
          desc: 'Google Drive, Firebase Auth, and external microservice connectivity.',
          icon: ExternalLink 
        }
      ]
    }
  ];

  const availableTabs = SETTINGS_CATEGORIES.flatMap(c => c.tabs).filter(t => !t.adminOnly || isAdmin).map(t => t.id);

  // When null, we show the clean Tile Directory Grid. When set to an ID, we show that setting with a back button.
  const [activeTab, setActiveTab] = useState(null);
  const [activeRole, setActiveRole] = useState('Admin');
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [ruleForm, setRuleForm] = useState({ module: 'projects', parameter: 'margin', condition: 'less_than', value: '', label: '' });
  const [general, setGeneral] = useState({ 
    companyName: '1-to-1 World', 
    email: 'studio@1-to-1.world', 
    phone: '+27 21 000 0000', 
    address: 'Woodstock, Cape Town', 
    vat: '4880123456', 
    currency: 'ZAR',
    defaultTargetMargin: 39
  });

  useEffect(() => {
    if (alertSettings) {
      setGeneral({
        companyName: alertSettings.general?.companyName || '1-to-1 World',
        email: alertSettings.general?.email || 'studio@1-to-1.world',
        phone: alertSettings.general?.phone || '+27 21 000 0000',
        address: alertSettings.general?.address || 'Woodstock, Cape Town',
        vat: alertSettings.general?.vat || '4880123456',
        currency: alertSettings.general?.currency || 'ZAR',
        defaultTargetMargin: alertSettings.defaultTargetMargin || 39
      });
    }
  }, [alertSettings]);

  // Dynamic Dropdowns Lookup State
  const [lookups, setLookups] = useState([]);
  const [lookupCategories, setLookupCategories] = useState([]);
  const [selectedLookupCategory, setSelectedLookupCategory] = useState('client_type');
  const [lookupsLoading, setLookupsLoading] = useState(false);
  const [newLookup, setNewLookup] = useState({ label: '', value: '', sort_order: 1, is_active: true, color: 'default' });
  const [editingLookup, setEditingLookup] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupSuccess, setLookupSuccess] = useState('');

  // Users Management State
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', role_id: 3, department: 'Design' });
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  
  // Edit & Reset Password States
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', role_id: 3, department: 'Design', disabled: false });
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');
  const [resetPwLink, setResetPwLink] = useState('');

  // Project Managers Settings State
  const [newPmName, setNewPmName] = useState('');
  const [newPmEmail, setNewPmEmail] = useState('');
  const [newPmPhone, setNewPmPhone] = useState('');
  const [editingPmId, setEditingPmId] = useState(null);

  // Roles & Permissions state
  const [dbRoles, setDbRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [permissionsData, setPermissionsData] = useState({ roles: [], modules: [], matrix: {} });
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [hasUnsavedPerms, setHasUnsavedPerms] = useState(false);
  const [savingPerms, setSavingPerms] = useState(false);
  const [permSuccessMessage, setPermSuccessMessage] = useState('');
  const [permViewMode, setPermViewMode] = useState('matrix'); // 'matrix' | 'role'
  const [selectedRoleDetailId, setSelectedRoleDetailId] = useState(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showNewRoleModal, setShowNewRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [userDeptFilter, setUserDeptFilter] = useState('All');
  const [userOverrideFilter, setUserOverrideFilter] = useState('All'); // 'All' | 'Custom' | 'Standard'
  const [roleUpdatingUserId, setRoleUpdatingUserId] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Unified Team & Permissions View Mode
  const [teamSubView, setTeamSubView] = useState('members'); // 'members' | 'roles'
  const [userPermissionsModalUser, setUserPermissionsModalUser] = useState(null);
  const [userPermsForm, setUserPermsForm] = useState({});
  const [savingUserPerms, setSavingUserPerms] = useState(false);
  const [userPermsSuccess, setUserPermsSuccess] = useState('');

  const fetchUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/users/`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUsersLoading(false);
    }
  };

  const fetchRoles = async () => {
    setRolesLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/users/roles`);
      if (res.ok) {
        const data = await res.json();
        setDbRoles(data);
        if (data.length > 0 && !selectedRoleDetailId) {
          setSelectedRoleDetailId(data[0].id);
        }
      }
    } catch (err) {
      console.error("Error fetching roles:", err);
    } finally {
      setRolesLoading(false);
    }
  };

  const fetchPermissions = async () => {
    setPermissionsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/users/permissions`);
      if (res.ok) {
        const data = await res.json();
        setPermissionsData(data);
        setHasUnsavedPerms(false);
        if (data.roles && data.roles.length > 0 && !selectedRoleDetailId) {
          setSelectedRoleDetailId(data.roles[0].id);
        }
      }
    } catch (err) {
      console.error("Error fetching permissions:", err);
    } finally {
      setPermissionsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'Users & Permissions' || activeTab === 'Users' || activeTab === 'Permissions') {
      fetchUsers();
      fetchRoles();
      fetchPermissions();
    }
  }, [activeTab]);

  const handleOpenUserPermissions = (u) => {
    setUserPermissionsModalUser(u);
    setUserPermsForm(u.custom_permissions || {});
    setUserPermsSuccess('');
  };

  const handleSaveUserPermissions = async () => {
    if (!userPermissionsModalUser) return;
    setSavingUserPerms(true);
    setUserPermsSuccess('');
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userPermissionsModalUser.id}/permissions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ custom_permissions: userPermsForm })
      });
      if (res.ok) {
        setUserPermsSuccess('Permissions saved successfully!');
        await fetchUsers();
        if (refreshPermissions) {
          try { await refreshPermissions(); } catch (e) { console.error(e); }
        }
        setTimeout(() => {
          setUserPermissionsModalUser(null);
          setUserPermsSuccess('');
        }, 600);
      } else {
        const err = await res.json();
        alert(err.detail || 'Failed to save user permissions');
      }
    } catch (err) {
      alert(`Error saving user permissions: ${err.message}`);
    } finally {
      setSavingUserPerms(false);
    }
  };

  const handleResetUserToRoleDefaults = async () => {
    if (!userPermissionsModalUser) return;
    if (!(await window.otoConfirm(`Reset all custom overrides for ${userPermissionsModalUser.name}? All permissions will cleanly inherit from ${userPermissionsModalUser.role}.`))) return;
    setSavingUserPerms(true);
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userPermissionsModalUser.id}/permissions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ custom_permissions: {} })
      });
      if (res.ok) {
        setUserPermsForm({});
        setUserPermsSuccess('Reset to role defaults!');
        await fetchUsers();
        if (refreshPermissions) {
          try { await refreshPermissions(); } catch (e) { console.error(e); }
        }
        setTimeout(() => {
          setUserPermissionsModalUser(null);
          setUserPermsSuccess('');
        }, 500);
      } else {
        const err = await res.json();
        alert(err.detail || 'Failed to reset permissions');
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setSavingUserPerms(false);
    }
  };


  const handleInlineRoleChange = async (userId, newRoleId) => {
    const userToUpdate = users.find(u => u.id === userId);
    if (!userToUpdate) return;
    setRoleUpdatingUserId(userId);
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: userToUpdate.name,
          role_id: parseInt(newRoleId),
          department: userToUpdate.department,
          disabled: userToUpdate.disabled
        })
      });
      if (res.ok) {
        await fetchUsers();
        await fetchRoles();
        if (refreshPermissions) {
          try { await refreshPermissions(); } catch (e) { console.error(e); }
        }
      } else {
        const err = await res.json();
        alert(err.detail || 'Failed to update user role');
      }
    } catch (err) {
      alert(`Error updating role: ${err.message}`);
    } finally {
      setRoleUpdatingUserId(null);
    }
  };

  const handleToggleUserStatus = async (user) => {
    const newStatus = !user.disabled;
    const confirmMsg = newStatus 
      ? `Disable account access for ${user.name} (${user.email})?`
      : `Re-activate account for ${user.name} (${user.email})?`;
    if (!(await window.otoConfirm(confirmMsg))) return;

    try {
      const res = await fetch(`${API_BASE}/admin/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: user.name,
          role_id: user.role_id,
          department: user.department,
          disabled: newStatus
        })
      });
      if (res.ok) {
        fetchUsers();
      } else {
        alert('Failed to update account status');
      }
    } catch (err) {
      alert(`Error updating status: ${err.message}`);
    }
  };

  const handleSavePermissions = async () => {
    setSavingPerms(true);
    setPermSuccessMessage('');
    try {
      const res = await fetch(`${API_BASE}/admin/users/permissions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matrix: permissionsData.matrix })
      });
      if (res.ok) {
        setHasUnsavedPerms(false);
        setPermSuccessMessage('Permissions matrix successfully saved to Cloud SQL database!');
        setTimeout(() => setPermSuccessMessage(''), 4000);
        if (refreshPermissions) {
          try { await refreshPermissions(); } catch (e) { console.error(e); }
        }
      } else {
        alert('Failed to save permissions to database');
      }
    } catch (err) {
      alert(`Error saving permissions: ${err.message}`);
    } finally {
      setSavingPerms(false);
    }
  };

  const handlePermissionCellChange = (roleId, moduleName, newLevel) => {
    setPermissionsData(prev => {
      const newMatrix = { ...prev.matrix };
      const roleKey = String(roleId);
      newMatrix[roleKey] = {
        ...(newMatrix[roleKey] || {}),
        [moduleName]: newLevel
      };
      return { ...prev, matrix: newMatrix };
    });
    setHasUnsavedPerms(true);
  };

  const handleBulkSetRolePermissions = async (roleId, level) => {
    if (!(await window.otoConfirm(`Set all modules for this role to '${level}'?`))) return;
    setPermissionsData(prev => {
      const newMatrix = { ...prev.matrix };
      const roleKey = String(roleId);
      const rolePerms = { ...(newMatrix[roleKey] || {}) };
      (prev.modules || []).forEach(mod => {
        rolePerms[mod] = level;
      });
      newMatrix[roleKey] = rolePerms;
      return { ...prev, matrix: newMatrix };
    });
    setHasUnsavedPerms(true);
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/admin/users/roles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newRoleName.trim() })
      });
      if (res.ok) {
        setNewRoleName('');
        setShowNewRoleModal(false);
        await fetchRoles();
        await fetchPermissions();
      } else {
        const err = await res.json();
        alert(err.detail || 'Failed to create role');
      }
    } catch (err) {
      alert(`Error creating role: ${err.message}`);
    }
  };

  const fetchLookups = async () => {
    setLookupsLoading(true);
    setLookupError('');
    try {
      const res = await fetch(`${API_BASE}/api/lookups/admin/all`);
      if (res.ok) {
        const data = await res.json();
        setLookups(data);
      } else {
        setLookupError('Failed to load lookup configurations.');
      }
    } catch (err) {
      setLookupError('Network error loading lookups.');
    } finally {
      setLookupsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/lookups/categories`);
      if (res.ok) {
        const data = await res.json();
        setLookupCategories(data);
      }
    } catch (err) {
      console.error("Error loading lookup categories", err);
    }
  };

  useEffect(() => {
    if (activeTab === 'Dropdowns') {
      fetchLookups();
      fetchCategories();
    }
  }, [activeTab]);

  const handleSaveLookup = async (e) => {
    e.preventDefault();
    setLookupError('');
    setLookupSuccess('');
    try {
      const payload = {
        category: selectedLookupCategory,
        label: newLookup.label,
        value: newLookup.value || newLookup.label,
        is_active: newLookup.is_active,
        sort_order: Number(newLookup.sort_order),
        metadata_json: newLookup.color ? { color: newLookup.color } : null
      };

      let url = `${API_BASE}/api/lookups/admin`;
      let method = 'POST';

      if (editingLookup) {
        url = `${API_BASE}/api/lookups/admin/${editingLookup.id}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setLookupSuccess(editingLookup ? 'Option updated successfully!' : 'Option added successfully!');
        setNewLookup({ label: '', value: '', sort_order: 1, is_active: true, color: 'default' });
        setEditingLookup(null);
        fetchLookups();
        fetchCategories();
      } else {
        const errData = await res.json();
        setLookupError(errData.detail || 'Failed to save lookup option.');
      }
    } catch (err) {
      setLookupError('Network error saving option.');
    }
  };

  const handleEditLookupClick = (item) => {
    setEditingLookup(item);
    setNewLookup({
      label: item.label,
      value: item.value,
      sort_order: item.sort_order,
      is_active: item.is_active,
      color: item.metadata_json?.color || 'default'
    });
  };

  const handleDeleteLookup = async (id) => {
    if (!(await window.otoConfirm('Are you sure you want to delete this option?'))) return;
    setLookupError('');
    setLookupSuccess('');
    try {
      const res = await fetch(`${API_BASE}/api/lookups/admin/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setLookupSuccess('Option deleted successfully!');
        fetchLookups();
        fetchCategories();
      } else {
        const errData = await res.json();
        setLookupError(errData.detail || 'Failed to delete lookup option.');
      }
    } catch (err) {
      setLookupError('Network error deleting option.');
    }
  };


  const handleInvite = async (e) => {
    e.preventDefault();
    setInviteError('');
    setInviteSuccess('');
    setGeneratedLink('');
    try {
      const res = await fetch(`${API_BASE}/admin/users/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inviteForm)
      });
      const data = await res.json();
      if (res.ok) {
        setInviteSuccess(`Successfully invited ${inviteForm.name}!`);
        if (data.reset_link) {
          setGeneratedLink(data.reset_link);
        }
        setInviteForm({ name: '', email: '', role_id: 3, department: 'Design' });
        fetchUsers();
      } else {
        setInviteError(data.detail || 'Failed to invite user');
      }
    } catch (err) {
      setInviteError('Network error');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!(await window.otoConfirm("Are you sure you want to delete this user? This will also remove them from Firebase Auth."))) return;
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchUsers();
      } else {
        const data = await res.json();
        alert(data.detail || 'Failed to delete user');
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const handleEditClick = (u) => {
    setEditingUser(u);
    setEditForm({
      name: u.name,
      role_id: u.role_id || 3,
      department: u.department || 'Design',
      disabled: !!u.disabled
    });
    setEditError('');
    setEditSuccess('');
    setResetPwLink('');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setEditError('');
    setEditSuccess('');
    try {
      const res = await fetch(`${API_BASE}/admin/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm)
      });
      const data = await res.json();
      if (res.ok) {
        setEditSuccess(`Successfully updated ${editForm.name}!`);
        fetchUsers();
        if (refreshPermissions) {
          try { await refreshPermissions(); } catch (e) { console.error(e); }
        }
        setTimeout(() => {
          setEditingUser(null);
        }, 1500);
      } else {
        setEditError(data.detail || 'Failed to update user');
      }
    } catch (err) {
      setEditError('Network error');
    }
  };

  const handleResetPassword = async (userId, userEmail) => {
    if (!(await window.otoConfirm(`Trigger password reset email/link for ${userEmail}?`, { title: "Reset Password", isDanger: false, confirmText: "Send Reset Link" }))) return;
    setResetPwLink('');
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userId}/reset-password`, {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok) {
        alert("Password reset email triggered successfully!");
        if (data.reset_link) {
          setResetPwLink(data.reset_link);
        }
      } else {
        alert(data.detail || 'Failed to trigger password reset');
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const [activitySearch, setActivitySearch] = useState('');
  const [activityFilterType, setActivityFilterType] = useState('All');
  const [selectedUserFilter, setSelectedUserFilter] = useState('All');
  const [isRefreshingLogs, setIsRefreshingLogs] = useState(false);

  useEffect(() => {
    if (activeTab !== 'Activity log' || !isAdmin || !refreshActivityLogs) return;
    refreshActivityLogs();
    const timer = setInterval(() => {
      refreshActivityLogs();
    }, 10000);
    return () => clearInterval(timer);
  }, [activeTab, isAdmin, refreshActivityLogs]);

  const handleManualRefreshLogs = async () => {
    if (!refreshActivityLogs) return;
    setIsRefreshingLogs(true);
    try {
      await refreshActivityLogs();
    } finally {
      setIsRefreshingLogs(false);
    }
  };

  const uniqueUsers = useMemo(() => {
    const users = new Set();
    (activityLogs || []).forEach(log => {
      if (log.userEmail) users.add(log.userEmail);
    });
    return Array.from(users).sort((a, b) => a.localeCompare(b));
  }, [activityLogs]);

  const filteredActivityLogs = (activityLogs || []).filter(log => {
    const matchesSearch = 
      (log.userEmail || '').toLowerCase().includes(activitySearch.toLowerCase()) ||
      (log.details || '').toLowerCase().includes(activitySearch.toLowerCase()) ||
      (log.type || '').toLowerCase().includes(activitySearch.toLowerCase());
    const matchesType = activityFilterType === 'All' || log.type === activityFilterType;
    const matchesUser = selectedUserFilter === 'All' || log.userEmail === selectedUserFilter;
    return matchesSearch && matchesType && matchesUser;
  });

  return (
    <div className="animation-fade-in">
      {/* 1. ROOT VIEW: Clean Luxury Tile Directory Grid */}
      {!activeTab && (
        <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1200px' }}>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Settings & Preferences
            </h1>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
              Manage studio identity, team permissions, pipeline workflows, and system infrastructure.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            {SETTINGS_CATEGORIES.map(cat => {
              const visibleTabs = cat.tabs.filter(t => !t.adminOnly || isAdmin);
              if (visibleTabs.length === 0) return null;

              return (
                <div key={cat.group}>
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>
                      {cat.group}
                    </div>
                    {cat.description && (
                      <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                        {cat.description}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px' }}>
                    {visibleTabs.map(t => {
                      const IconComp = t.icon || Sliders;
                      return (
                        <div
                          key={t.id}
                          onClick={() => setActiveTab(t.id)}
                          style={{
                            background: '#ffffff',
                            border: '1px solid var(--border)',
                            borderRadius: '10px',
                            padding: '18px 20px',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            transition: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
                            position: 'relative',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-2px)';
                            e.currentTarget.style.borderColor = 'rgba(0, 0, 0, 0.18)';
                            e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.06)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.borderColor = 'var(--border)';
                            e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.03)';
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div 
                                style={{ 
                                  width: '32px', 
                                  height: '32px', 
                                  borderRadius: '8px', 
                                  background: 'var(--bg-secondary)', 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  justifyContent: 'center',
                                  color: 'var(--text-primary)'
                                }}
                              >
                                <IconComp size={16} />
                              </div>
                              <h3 style={{ margin: 0, fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                {t.label}
                              </h3>
                            </div>
                            <ArrowRight size={14} color="#94a3b8" />
                          </div>

                          <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
                            {t.desc}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. SUB-VIEW HEADER: Clean Top Navigation Breadcrumb when inside a setting */}
      {activeTab && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '22px' }}>
          <button
            type="button"
            onClick={() => setActiveTab(null)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              background: '#ffffff',
              border: '1px solid var(--border)',
              borderRadius: '7px',
              color: 'var(--text-primary)',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background 0.12s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary)'}
            onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
          >
            <ChevronLeft size={16} /> All Settings
          </button>
          <span style={{ color: 'var(--text-tertiary)', fontSize: '13px' }}>/</span>
          <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {SETTINGS_CATEGORIES.flatMap(c => c.tabs).find(t => t.id === activeTab)?.label || activeTab}
          </span>
        </div>
      )}

      {activeTab === 'General' && (
        <CompanyProfileSettings 
          general={general} 
          setGeneral={setGeneral} 
          onSave={() => {
            setAlertSettings(prev => ({
              ...prev,
              general: {
                companyName: general.companyName,
                email: general.email,
                phone: general.phone,
                address: general.address,
                vat: general.vat,
                regNumber: general.regNumber,
                bankingDetails: general.bankingDetails,
                currency: general.currency,
                paymentTerms: general.paymentTerms
              },
              defaultTargetMargin: Number(general.defaultTargetMargin) || 39
            }));
            if (window.otoToast) {
              window.otoToast('Company Profile & document branding synchronized successfully!', 'success');
            } else {
              alert('Company Profile & document branding synchronized successfully!');
            }
          }} 
        />
      )}

      {activeTab === 'Workflow Stages' && (
        <WorkflowManager />
      )}

      {(activeTab === 'Users & Permissions' || activeTab === 'Users') && isAdmin && (
        <SettingsUsersTab
          MODULES={MODULES}
          MODULE_GROUPS={MODULE_GROUPS}
          PERMISSION_LEVELS={PERMISSION_LEVELS}
          copiedLink={copiedLink}
          dbRoles={dbRoles}
          editError={editError}
          editForm={editForm}
          editSuccess={editSuccess}
          editingUser={editingUser}
          fetchRoles={fetchRoles}
          fetchUsers={fetchUsers}
          generatedLink={generatedLink}
          getInitials={getInitials}
          getPermLevelStyle={getPermLevelStyle}
          getRoleBadgeStyle={getRoleBadgeStyle}
          handleBulkSetRolePermissions={handleBulkSetRolePermissions}
          handleCreateRole={handleCreateRole}
          handleDeleteUser={handleDeleteUser}
          handleEditClick={handleEditClick}
          handleInlineRoleChange={handleInlineRoleChange}
          handleInvite={handleInvite}
          handleOpenUserPermissions={handleOpenUserPermissions}
          handlePermissionCellChange={handlePermissionCellChange}
          handleResetPassword={handleResetPassword}
          handleResetUserToRoleDefaults={handleResetUserToRoleDefaults}
          handleSavePermissions={handleSavePermissions}
          handleSaveUserPermissions={handleSaveUserPermissions}
          handleToggleUserStatus={handleToggleUserStatus}
          handleUpdate={handleUpdate}
          hasUnsavedPerms={hasUnsavedPerms}
          inviteError={inviteError}
          inviteForm={inviteForm}
          inviteSuccess={inviteSuccess}
          newRoleName={newRoleName}
          permSuccessMessage={permSuccessMessage}
          permViewMode={permViewMode}
          permissionsData={permissionsData}
          permissionsLoading={permissionsLoading}
          resetPwLink={resetPwLink}
          roleUpdatingUserId={roleUpdatingUserId}
          savingPerms={savingPerms}
          savingUserPerms={savingUserPerms}
          selectedRoleDetailId={selectedRoleDetailId}
          setCopiedLink={setCopiedLink}
          setEditForm={setEditForm}
          setGeneratedLink={setGeneratedLink}
          setInviteError={setInviteError}
          setInviteForm={setInviteForm}
          setInviteSuccess={setInviteSuccess}
          setNewRoleName={setNewRoleName}
          setPermViewMode={setPermViewMode}
          setResetPwLink={setResetPwLink}
          setSelectedRoleDetailId={setSelectedRoleDetailId}
          setShowEditModal={setShowEditModal}
          setShowInviteModal={setShowInviteModal}
          setShowNewRoleModal={setShowNewRoleModal}
          setTeamSubView={setTeamSubView}
          setUserDeptFilter={setUserDeptFilter}
          setUserOverrideFilter={setUserOverrideFilter}
          setUserPermissionsModalUser={setUserPermissionsModalUser}
          setUserPermsForm={setUserPermsForm}
          setUserRoleFilter={setUserRoleFilter}
          setUserSearch={setUserSearch}
          showEditModal={showEditModal}
          showInviteModal={showInviteModal}
          showNewRoleModal={showNewRoleModal}
          teamSubView={teamSubView}
          userDeptFilter={userDeptFilter}
          userOverrideFilter={userOverrideFilter}
          userPermissionsModalUser={userPermissionsModalUser}
          userPermsForm={userPermsForm}
          userPermsSuccess={userPermsSuccess}
          userRoleFilter={userRoleFilter}
          userSearch={userSearch}
          users={users}
          usersLoading={usersLoading}
        />
      )}

      {activeTab === 'Activity log' && isAdmin && (
        <SettingsActivityLogTab
          activityFilterType={activityFilterType}
          activityLogs={activityLogs}
          activitySearch={activitySearch}
          filteredActivityLogs={filteredActivityLogs}
          handleManualRefreshLogs={handleManualRefreshLogs}
          isRefreshingLogs={isRefreshingLogs}
          selectedUserFilter={selectedUserFilter}
          setActivityFilterType={setActivityFilterType}
          setActivitySearch={setActivitySearch}
          setSelectedUserFilter={setSelectedUserFilter}
          uniqueUsers={uniqueUsers}
        />
      )}

      {activeTab === 'Project managers' && isAdmin && (
        <SettingsProjectManagersTab
          editingPmId={editingPmId}
          newPmEmail={newPmEmail}
          newPmName={newPmName}
          newPmPhone={newPmPhone}
          projectManagers={projectManagers}
          setEditingPmId={setEditingPmId}
          setNewPmEmail={setNewPmEmail}
          setNewPmName={setNewPmName}
          setNewPmPhone={setNewPmPhone}
          setProjectManagers={setProjectManagers}
        />
      )}

      {activeTab === 'Rate card' && (
        <RateCardSettings />
      )}

      {activeTab === 'Integrations' && (
        <ApiIntegrationsSettings
          projects={projects}
          updateProject={updateProject}
          onBack={() => setActiveTab(null)}
        />
      )}

      {activeTab === 'Drive & Folders' && isAdmin && (
        <DriveFolderSettings />
      )}

      {activeTab === 'Templates' && isAdmin && (
        <TemplateSettings onBack={() => setActiveTab(null)} />
      )}
      {activeTab === 'Alerts' && (
        <SystemAlertSettings 
          alertSettings={alertSettings}
          setAlertSettings={setAlertSettings}
          setShowRuleModal={setShowRuleModal}
          onBack={() => setActiveTab(null)}
        />
      )}

      {activeTab === 'Modules' && isAdmin && (
        <ModuleNavigationSettings
          moduleConfig={moduleConfig}
          setModuleConfig={setModuleConfig}
          onBack={() => setActiveTab(null)}
        />
      )}

      {activeTab === 'Dropdowns' && isAdmin && (
        <DropdownSettings
          lookups={lookups}
          lookupCategories={lookupCategories}
          selectedLookupCategory={selectedLookupCategory}
          setSelectedLookupCategory={setSelectedLookupCategory}
          lookupsLoading={lookupsLoading}
          newLookup={newLookup}
          setNewLookup={setNewLookup}
          editingLookup={editingLookup}
          setEditingLookup={setEditingLookup}
          handleSaveLookup={handleSaveLookup}
          handleEditLookupClick={handleEditLookupClick}
          handleDeleteLookup={handleDeleteLookup}
          lookupError={lookupError}
          lookupSuccess={lookupSuccess}
          setLookupCategories={setLookupCategories}
          onBack={() => setActiveTab(null)}
        />
      )}

      {activeTab === 'Releases & Deployments' && isAdmin && (
        <ReleasesDeploymentSettings onBack={() => setActiveTab(null)} />
      )}


      {/* ADD CUSTOM ALERT RULE MODAL */}
      {showRuleModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '480px', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 700 }}>Add Custom Alert Rule</div>
              <button style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '14px' }} onClick={() => setShowRuleModal(false)}>✕</button>
            </div>
            <div className="card-body" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-row">
                <label className="form-label" style={{ color: 'var(--text-primary)' }}>Target Module</label>
                <select 
                  className="form-control" 
                  value={ruleForm.module} 
                  onChange={e => {
                    const mod = e.target.value;
                    let param = 'margin';
                    if (mod === 'crm') param = 'nps';
                    if (mod === 'design') param = 'outstanding';
                    setRuleForm(prev => ({ ...prev, module: mod, parameter: param }));
                  }}
                >
                  <option value="crm">CRM Module</option>
                  <option value="design">Design tracker Module</option>
                  <option value="projects">Projects Module</option>
                  <option value="orders">Orders Module</option>
                </select>
              </div>

              <div className="form-row">
                <label className="form-label" style={{ color: 'var(--text-primary)' }}>Condition Parameter</label>
                <select 
                  className="form-control" 
                  value={ruleForm.parameter}
                  onChange={e => setRuleForm(prev => ({ ...prev, parameter: e.target.value }))}
                >
                  {ruleForm.module === 'crm' && (
                    <>
                      <option value="nps">Client NPS Score</option>
                      <option value="days_dormant">Days since last project</option>
                      <option value="days_since_contact">Days since last contact</option>
                    </>
                  )}
                  {ruleForm.module === 'design' && (
                    <>
                      <option value="outstanding">Outstanding design fee balance (R)</option>
                      <option value="overdue_days">Drawing phase overdue days</option>
                    </>
                  )}
                  {ruleForm.module === 'projects' && (
                    <>
                      <option value="margin">Dynamic Project margin (%)</option>
                      <option value="overdue_days">Project overdue days</option>
                      <option value="outstanding">Outstanding design fee balance (R)</option>
                    </>
                  )}
                  {ruleForm.module === 'orders' && (
                    <>
                      <option value="margin">Order margin (%)</option>
                      <option value="value">Order retail value (R)</option>
                    </>
                  )}
                </select>
              </div>

              <div className="row-2">
                <div className="form-row">
                  <label className="form-label" style={{ color: 'var(--text-primary)' }}>Condition</label>
                  <select 
                    className="form-control" 
                    value={ruleForm.condition}
                    onChange={e => setRuleForm(prev => ({ ...prev, condition: e.target.value }))}
                  >
                    <option value="less_than">Less Than (&lt;)</option>
                    <option value="greater_than">Greater Than (&gt;)</option>
                    <option value="equals">Equals (=)</option>
                  </select>
                </div>
                <div className="form-row">
                  <label className="form-label" style={{ color: 'var(--text-primary)' }}>Threshold Value</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    placeholder="e.g. 18 or 5000" 
                    value={ruleForm.value}
                    onChange={e => setRuleForm(prev => ({ ...prev, value: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <label className="form-label" style={{ color: 'var(--text-primary)' }}>Alert Label Description</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Margin is below 18%" 
                  value={ruleForm.label}
                  onChange={e => setRuleForm(prev => ({ ...prev, label: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button className="btn btn-secondary" onClick={() => setShowRuleModal(false)}>Cancel</button>
                <button 
                  className="btn btn-primary" 
                  onClick={() => {
                    if (!ruleForm.value || !ruleForm.label) return;
                    const newRule = {
                      id: `rule-${Date.now()}`,
                      ...ruleForm,
                      value: Number(ruleForm.value)
                    };
                    setAlertSettings(prev => ({
                      ...prev,
                      customRules: [...(prev.customRules || []), newRule]
                    }));
                    setShowRuleModal(false);
                    setRuleForm({ module: 'projects', parameter: 'margin', condition: 'less_than', value: '', label: '' });
                  }}
                >
                  Save Rule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
