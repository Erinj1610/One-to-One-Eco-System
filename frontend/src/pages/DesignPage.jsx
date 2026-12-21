import React, { useState, useEffect, useMemo } from 'react';
import { roundCents, formatNum2, formatZAR } from '../utils/currency';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { API_BASE } from '../api_config';
import { 
  Save, TrendingUp, AlertCircle, Plus, Search, ArrowLeft, 
  Edit3, Filter, CheckCircle, FileSpreadsheet, AlertTriangle, 
  Printer, FileText, DollarSign, Layers, ChevronRight, Sparkles, ClipboardList,
  Calendar, Clock, Play, TrendingDown, Calculator
} from 'lucide-react';
import CollapsibleAlertSidebar from '../components/common/CollapsibleAlertSidebar';
import SearchableFilterDropdown from '../components/common/SearchableFilterDropdown';
import DesignFeeBuilder from './projects/DesignFeeBuilder';
import DesignBoardView from '../components/design/DesignBoardView';
import DesignStagesPanel from '../components/design/DesignStagesPanel';
import DesignLinkedOrdersPanel from '../components/design/DesignLinkedOrdersPanel';
import DesignDocsPreviewPanel from '../components/design/DesignDocsPreviewPanel';
import DriveFileExplorer from '../components/common/DriveFileExplorer';

const PHI_ADVISORIES = {
  design: {
    author: "Aristotle (Nicomachean Ethics)",
    quote: "Beauty in art and architecture is found in the right proportions—neither too much nor too little.",
    advice: "Proportional Scope Costing. Ensure your design sub-project calculator balances Experiential Living rates (R180/m²) against non-experiential layout buffers. Under-scoping design capacity represents the principal bottleneck to project quality."
  }
};

const statusColor = { 
  Approved: 'b-success', 
  Draft: 'b-default', 
  'In Review': 'b-warning',
  Cancelled: 'b-danger'
};

// Rate card configuration from spec
const RATE_CARD = {
  ExperientialLiving: { concept: 180, schematic: 144, final: 117 },
  SecondaryLiving: { concept: 105, schematic: 84, final: 68.25 },
  NonExperiential: { concept: 30, schematic: 24, final: 19.50 },
  ExperientialLandscape: { concept: 140, schematic: 112, final: 91 },
  SecondaryLandscape: { concept: 55, schematic: 44, final: 35.75 }
};

export default function DesignPage({ defaultMainTab = 'table' }) {
  const { projects, updateProject, refreshProjects, contacts, setContacts, logAttrition, addInvoice, invoices, moveDesignFee, getModuleName } = useStore();
  const { isAdmin } = useAuth();
  const location = useLocation();
  const [mainViewTab, setMainViewTab] = useState(defaultMainTab === 'tracker' ? 'board' : defaultMainTab);
  const [designSubTab, setDesignSubTab] = useState('fee');
  const [designStages, setDesignStages] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/design-workflow/stages`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (Array.isArray(d?.stages)) setDesignStages(d.stages); })
      .catch(() => {});
  }, []);

  const handleMoveDesignStage = async (fee, targetStageId) => {
    const feeIdentifier = fee?.fee_ref || fee?.feeRef || fee?.id;
    if (!feeIdentifier || !targetStageId) return;
    // Optimistically update in-memory project designFees
    if (fee.projectKey && projects[fee.projectKey]) {
      const updatedFees = (projects[fee.projectKey].designFees || []).map(df => {
        if (String(df.id) === String(fee.id) || String(df.fee_ref) === String(feeIdentifier)) {
          const prevJson = df.fee_json || df.feeJson || {};
          return {
            ...df,
            fee_json: {
              ...prevJson,
              design_progress: { ...(prevJson.design_progress || {}), current_stage: targetStageId },
            },
          };
        }
        return df;
      });
      updateProject(fee.projectKey, 'designFees', updatedFees);
    }
    try {
      await fetch(`${API_BASE}/api/design-workflow/fee/${encodeURIComponent(feeIdentifier)}/progress`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current_stage: targetStageId }),
      });
      if (refreshProjects) refreshProjects();
    } catch (err) {
      console.error('Drag-drop stage update failed:', err);
    }
  };
  const navigate = useNavigate();

  // Attrition/Cancellation modal state
  const [cancelModalItem, setCancelModalItem] = useState(null); // { feeId, projectKey, clientName }
  const [lossReason, setLossReason] = useState('Price');
  const [lossNotes, setLossNotes] = useState('');

  const [selectedFeeId, setSelectedFeeId] = useState(null);
  const [selectedProjectKey, setSelectedProjectKey] = useState(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed_design') === 'true';
  });
  
  // Link/Unlink modal state
  const [linkModalItem, setLinkModalItem] = useState(null);
  const [linkClient, setLinkClient] = useState('');
  const [linkProjectKey, setLinkProjectKey] = useState('');
  
  // Workspace active values
  const [activeFeeName, setActiveFeeName] = useState('');
  const [activeFeeSqm, setActiveFeeSqm] = useState(1000);
  const [feeStatus, setFeeStatus] = useState('Draft');
  const [feePaidAmount, setFeePaidAmount] = useState(0);

  // New design fee modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newFeeName, setNewFeeName] = useState('');
  const [newFeeProjectKey, setNewFeeProjectKey] = useState('');

  const handleCreateDesignFee = () => {
    if (!newFeeName.trim()) {
      alert("Please enter a name for the design fee.");
      return;
    }
    if (!newFeeProjectKey) {
      alert("Please select a project to link the design fee to.");
      return;
    }

    const proj = projects[newFeeProjectKey];
    if (!proj) return;

    // Generate unique ID in the format DF-XXXX (4-digit number)
    const existingIds = Object.values(projects)
      .flatMap(p => p.designFees || [])
      .map(f => f.id);
    
    let nextIdVal = 101;
    while (existingIds.includes(`DF-${nextIdVal}`)) {
      nextIdVal++;
    }
    const newId = `DF-${nextIdVal}`;

    const newFee = {
      id: newId,
      name: newFeeName.trim(),
      sqm: 1000,
      landscapeSqm: 500,
      feeType: 'Signature',
      flatBaseFee: 50000,
      includeConcept: true,
      includeSchematic: true,
      includeFinal: true,
      includeSite: false,
      includeCommissioning: false,
      adjustmentPercent: 0,
      procurementDiscountActive: false,
      status: 'Draft',
      date: new Date().toISOString().split('T')[0],
      paid: 0,
      outstanding: 0,
      margin: 18,
      feeValue: 0,
      milestones: [
        { label: 'Deposit / Commitment Fee', percent: 30, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false },
        { label: 'Concept Design Approval', percent: 30, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false },
        { label: 'Schematic Layout Approval', percent: 20, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false },
        { label: 'Final Delivery & Sign-off', percent: 20, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false }
      ]
    };

    const updatedFees = [...(proj.designFees || []), newFee];
    updateProject(newFeeProjectKey, 'designFees', updatedFees);

    // Explicit direct write to SQL endpoint to ensure immediate insertion into Cloud SQL design_fees table
    fetch(`${API_BASE}/api/projects/${newFeeProjectKey}/design-fee`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newFee)
    }).catch(err => console.error("Error writing design fee to SQL table:", err));

    // Reset create fields
    setNewFeeName('');
    setNewFeeProjectKey('');
    setShowCreateModal(false);

    // Auto-open workspace for the newly created fee
    handleOpenWorkspace({
      ...newFee,
      projectKey: proj.key,
      projectName: proj.name,
      projectClient: proj.client,
      pmName: proj.pm,
      projectStart: proj.start
    });
  };


  // Form registration details
  const [clientCompany, setClientCompany] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [projectFullName, setProjectFullName] = useState('');
  const [projectTier, setProjectTier] = useState('Signature');
  const [targetMargin, setTargetMargin] = useState(18);
  const [actualMargin, setActualMargin] = useState(18);
  const [oneOneRep, setOneOneRep] = useState('Martin Döller');
  const [pmName, setPmName] = useState('Dani');

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const [filterStatus, setFilterStatus] = useState('All');
  const [projectFilterKey, setProjectFilterKey] = useState('All');
  const [includeLeadDrafts, setIncludeLeadDrafts] = useState(false);

  // Date Filter States
  const [datePreset, setDatePreset] = useState('All Time');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeKpiFilter, setActiveKpiFilter] = useState(null); // null | 'all' | 'pending' | 'active' | 'complete'

  // Workspace View State (BOQ Spreadsheet vs Document Generator)
  const [workspaceSubTab, setWorkspaceSubTab] = useState('calculator'); // 'calculator' | 'files'
  const [showCalculatorBuilder, setShowCalculatorBuilder] = useState(false);
  const [showRegForm, setShowRegForm] = useState(true);

  // Stages breakdown settings
  const [includeConcept, setIncludeConcept] = useState(true);
  const [includeSchematic, setIncludeSchematic] = useState(true);
  const [includeFinal, setIncludeFinal] = useState(true);

  // Date parser helper
  const parseProjectDate = (dateStr) => {
    if (!dateStr || dateStr === '—') return null;
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
  };

  // Date range checking logic
  const isDateInRange = (dateStr) => {
    if (!startDate && !endDate) return true;
    if (!dateStr) return true; // Default to visible if no date string present
    const pDate = parseProjectDate(dateStr);
    if (!pDate) return true;
    
    if (startDate) {
      const start = new Date(startDate);
      if (pDate < start) return false;
    }
    if (endDate) {
      const end = new Date(endDate);
      if (pDate > end) return false;
    }
    return true;
  };

  // Preset Date Applier
  const applyPreset = (preset) => {
    setDatePreset(preset);
    if (preset === 'All Time') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'Last Week') {
      setStartDate('2026-05-11');
      setEndDate('2026-05-18');
    } else if (preset === 'Last 30 Days') {
      setStartDate('2026-04-18');
      setEndDate('2026-05-18');
    } else if (preset === 'Financial Year') {
      setStartDate('2026-03-01');
      setEndDate('2027-02-28');
    }
  };

  // Aggregate all design fees from projects
  const allFees = useMemo(() => {
    const list = [];
    Object.values(projects).forEach(p => {
      if (p.designFees) {
        p.designFees.forEach(f => {
          list.push({
            ...f,
            projectKey: p.key,
            projectName: p.name,
            projectClient: f.companyName || f.contactPerson || p.client,
            pmName: f.quoteBy || p.pm,
            projectStart: p.start
          });
        });
      }
    });
    return list;
  }, [projects]);

  // Sync state from project context or direct navigation
  const handleOpenWorkspace = (fee) => {
    setSelectedFeeId(fee.id);
    setSelectedProjectKey(fee.projectKey);
    setActiveFeeName(fee.name || 'Main Residence Design Fee');
    setActiveFeeSqm(fee.sqm || 1000);
    setActiveLandscapeSqm(fee.landscapeSqm || 500);
    setFeeType(fee.feeType || 'Signature');
    setFlatBaseFee(fee.flatBaseFee || 50000);
    setFeeStatus(fee.status || 'Draft');
    setFeePaidAmount(fee.paid || 0);

    setIncludeConcept(fee.includeConcept !== undefined ? fee.includeConcept : true);
    setIncludeSchematic(fee.includeSchematic !== undefined ? fee.includeSchematic : true);
    setIncludeFinal(fee.includeFinal !== undefined ? fee.includeFinal : true);
    setIncludeSite(fee.includeSite !== undefined ? fee.includeSite : false);
    setIncludeCommissioning(fee.includeCommissioning !== undefined ? fee.includeCommissioning : false);
    
    setAdjustmentPercent(fee.adjustmentPercent || 0);
    setProcurementDiscountActive(fee.procurementDiscountActive || false);
    
    if (fee.milestones && fee.milestones.length > 0) {
      setMilestones(fee.milestones.map(m => ({
        label: m.label,
        percent: m.percent,
        invoicedAmount: m.invoicedAmount || 0,
        paidAmount: m.paidAmount || 0,
        invoiceRef: m.invoiceRef || '',
        isBilled: m.isBilled !== undefined ? m.isBilled : (!!m.invoiceRef || (m.invoicedAmount || 0) > 0)
      })));
    } else {
      setMilestones([
        { label: 'Deposit / Commitment Fee', percent: 30, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false },
        { label: 'Concept Design Approval', percent: 30, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false },
        { label: 'Schematic Layout Approval', percent: 20, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false },
        { label: 'Final Delivery & Sign-off', percent: 20, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false }
      ]);
    }

    const proj = projects[fee.projectKey] || {};
    setClientCompany(proj.client || '');
    setClientContact(proj.client || '');
    setProjectFullName(proj.name || '');
    setProjectTier(proj.offering || 'Signature');
    setTargetMargin(proj.targetMargin || 39);
    setActualMargin(fee.margin || 39);
    setPmName(proj.pm || 'Dani');
    setWorkspaceSubTab('calculator');
    setShowCalculatorBuilder(false);
  };

  useEffect(() => {
    if (location.state?.projectKey) {
      setProjectFilterKey(location.state.projectKey);
    }
    if (location.state?.openFeeId) {
      const targetFee = allFees.find(f => f.id === location.state.openFeeId);
      if (targetFee) {
        handleOpenWorkspace(targetFee);
      }
    }
  }, [location.state, allFees]);

  // Filter design fees by Date Preset/Range and Lead Draft toggle
  const dateFilteredFees = useMemo(() => {
    return allFees.filter(f => {
      if (!includeLeadDrafts && f.is_lead) return false;
      return isDateInRange(f.date || f.projectStart);
    });
  }, [allFees, startDate, endDate, includeLeadDrafts]);

  // Dynamic KPI Metrics calculations (All, Pending, Active, Complete)
  const kpis = useMemo(() => {
    const getGroupMetrics = (groupList) => {
      const value = groupList.reduce((sum, f) => sum + (f.feeValue || 0), 0);
      const paid = groupList.reduce((sum, f) => sum + (f.paid || 0), 0);
      const outstanding = Math.max(0, value - paid);
      return {
        qty: groupList.length,
        value,
        paid,
        outstanding
      };
    };

    const allGroup = dateFilteredFees;
    const pendingGroup = dateFilteredFees.filter(f => f.status === 'Draft' || f.status === 'In Review');
    const activeGroup = dateFilteredFees.filter(f => f.status === 'Approved' && (f.outstanding || 0) > 0);
    const completeGroup = dateFilteredFees.filter(f => f.status === 'Approved' && (f.outstanding || 0) <= 0);

    return {
      all: getGroupMetrics(allGroup),
      pending: getGroupMetrics(pendingGroup),
      active: getGroupMetrics(activeGroup),
      complete: getGroupMetrics(completeGroup)
    };
  }, [dateFilteredFees]);

  const filteredFees = useMemo(() => {
    const q = debouncedSearchQuery.toLowerCase().trim();
    return dateFilteredFees.filter(f => {
      const matchesSearch = !q ||
        f.id.toLowerCase().includes(q) ||
        f.projectName.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q);
        
      const matchesStatus = filterStatus === 'All' || f.status === filterStatus;
      const matchesProject = projectFilterKey === 'All' || f.projectKey === projectFilterKey;
      
      // KPI interactive filter matching
      let matchesKpi = true;
      if (activeKpiFilter === 'all') {
        matchesKpi = true;
      } else if (activeKpiFilter === 'pending') {
        matchesKpi = f.status === 'Draft' || f.status === 'In Review';
      } else if (activeKpiFilter === 'active') {
        matchesKpi = f.status === 'Approved' && (f.outstanding || 0) > 0;
      } else if (activeKpiFilter === 'complete') {
        matchesKpi = f.status === 'Approved' && (f.outstanding || 0) <= 0;
      }

      return matchesSearch && matchesStatus && matchesProject && matchesKpi;
    });
  }, [dateFilteredFees, debouncedSearchQuery, filterStatus, projectFilterKey, activeKpiFilter]);

  // Aggregate metrics
  const stats = useMemo(() => {
    const totalCount = allFees.length;
    const totalValue = allFees.reduce((sum, f) => sum + (f.feeValue || 0), 0);
    const totalPaid = allFees.reduce((sum, f) => sum + (f.paid || 0), 0);
    const totalOutstanding = totalValue - totalPaid;
    const avgMargin = totalCount > 0 
      ? Math.round(allFees.reduce((sum, f) => sum + (f.margin || 18), 0) / totalCount)
      : 18;

    return {
      totalCount,
      totalValue,
      totalPaid,
      totalOutstanding,
      avgMargin
    };
  }, [allFees]);

  // Dynamic rates setup
  const FEE_PRESETS = {
    Signature: {
      name: 'Signature (ZAR Sqm)',
      type: 'sqm',
      currency: 'ZAR',
      symbol: 'R',
      description: 'Premium multi-tier sqm-based design rate card.',
      rates: {
        ExperientialLiving: { concept: 180, schematic: 144, final: 117 },
        SecondaryLiving: { concept: 105, schematic: 84, final: 68.25 },
        NonExperiential: { concept: 30, schematic: 24, final: 19.50 },
        ExperientialLandscape: { concept: 140, schematic: 112, final: 91 },
        SecondaryLandscape: { concept: 55, schematic: 44, final: 35.75 }
      },
      siteSupportBase: 15000,
      commissioningBase: 8000
    },
    ModusProjects: {
      name: 'Modus Projects (ZAR Sqm)',
      type: 'sqm',
      currency: 'ZAR',
      symbol: 'R',
      description: 'Budget-optimized sqm-based design rate card.',
      rates: {
        ExperientialLiving: { concept: 126, schematic: 100.8, final: 81.9 },
        SecondaryLiving: { concept: 73.5, schematic: 58.8, final: 47.78 },
        NonExperiential: { concept: 21, schematic: 16.8, final: 13.65 },
        ExperientialLandscape: { concept: 98, schematic: 78.4, final: 63.7 },
        SecondaryLandscape: { concept: 38.5, schematic: 30.8, final: 25.03 }
      },
      siteSupportBase: 10000,
      commissioningBase: 5000
    },
    InternationalPortfolio: {
      name: 'International (USD Flat)',
      type: 'flat',
      currency: 'USD',
      symbol: '$',
      description: 'Flat fee billed in USD for international clients.',
      baseFee: 12500,
      stagesRatio: {
        concept: 0.3,
        schematic: 0.3,
        final: 0.2,
        site: 0.1,
        commissioning: 0.1
      }
    },
    CustomZAR: {
      name: 'Custom Flat (ZAR)',
      type: 'flat-custom',
      currency: 'ZAR',
      symbol: 'R',
      description: 'Customizable flat fee in ZAR.',
      baseFee: 50000,
      stagesRatio: {
        concept: 0.3,
        schematic: 0.3,
        final: 0.2,
        site: 0.1,
        commissioning: 0.1
      }
    },
    CustomUSD: {
      name: 'Custom Flat (USD)',
      type: 'flat-custom',
      currency: 'USD',
      symbol: '$',
      description: 'Customizable flat fee in USD.',
      baseFee: 5000,
      stagesRatio: {
        concept: 0.3,
        schematic: 0.3,
        final: 0.2,
        site: 0.1,
        commissioning: 0.1
      }
    }
  };

  const [feeType, setFeeType] = useState('Signature');
  const [activeLandscapeSqm, setActiveLandscapeSqm] = useState(500);
  const [flatBaseFee, setFlatBaseFee] = useState(50000);
  const [includeSite, setIncludeSite] = useState(false);
  const [includeCommissioning, setIncludeCommissioning] = useState(false);
  const [adjustmentPercent, setAdjustmentPercent] = useState(0);
  const [procurementDiscountActive, setProcurementDiscountActive] = useState(false);
  const [rightPanelTab, setRightPanelTab] = useState('proposal'); // 'proposal' | 'statement' | 'invoice'
  const [activePreviewInvoiceId, setActivePreviewInvoiceId] = useState('');
  const [milestones, setMilestones] = useState([
    { label: 'Deposit / Commitment Fee', percent: 30, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false },
    { label: 'Concept Design Approval', percent: 30, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false },
    { label: 'Schematic Layout Approval', percent: 20, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false },
    { label: 'Final Delivery & Sign-off', percent: 20, invoicedAmount: 0, paidAmount: 0, invoiceRef: '', isBilled: false }
  ]);

  // Dynamic calculation block for the fee statement builder
  const calculatorBreakdown = useMemo(() => {
    const preset = FEE_PRESETS[feeType] || FEE_PRESETS.Signature;
    const isSqm = preset.type === 'sqm';
    const symbol = preset.symbol;

    let conceptSum = 0;
    let schematicSum = 0;
    let finalSum = 0;
    let siteSum = 0;
    let commSum = 0;

    let expLiving = 0;
    let secLiving = 0;
    let nonExp = 0;
    let expLandscape = 0;
    let secLandscape = 0;

    if (isSqm) {
      const interiorSqm = Number(activeFeeSqm) || 0;
      const landscapeSqm = Number(activeLandscapeSqm) || 0;

      // Splits
      expLiving = Math.round(interiorSqm * 0.3);
      secLiving = Math.round(interiorSqm * 0.6);
      nonExp = Math.round(interiorSqm * 0.1);

      expLandscape = Math.round(landscapeSqm * 0.4);
      secLandscape = Math.round(landscapeSqm * 0.6);

      const rates = preset.rates;

      if (includeConcept) {
        conceptSum = 
          (expLiving * rates.ExperientialLiving.concept) +
          (secLiving * rates.SecondaryLiving.concept) +
          (nonExp * rates.NonExperiential.concept) +
          (expLandscape * rates.ExperientialLandscape.concept) +
          (secLandscape * rates.SecondaryLandscape.concept);
      }

      if (includeSchematic) {
        schematicSum = 
          (expLiving * rates.ExperientialLiving.schematic) +
          (secLiving * rates.SecondaryLiving.schematic) +
          (nonExp * rates.NonExperiential.schematic) +
          (expLandscape * rates.ExperientialLandscape.schematic) +
          (secLandscape * rates.SecondaryLandscape.schematic);
      }

      if (includeFinal) {
        finalSum = 
          (expLiving * rates.ExperientialLiving.final) +
          (secLiving * rates.SecondaryLiving.final) +
          (nonExp * rates.NonExperiential.final) +
          (expLandscape * rates.ExperientialLandscape.final) +
          (secLandscape * rates.SecondaryLandscape.final);
      }

      if (includeSite) {
        siteSum = preset.siteSupportBase || 0;
      }
      if (includeCommissioning) {
        commSum = preset.commissioningBase || 0;
      }
    } else {
      // Flat fee types
      const base = preset.type === 'flat-custom' ? Number(flatBaseFee) || 0 : preset.baseFee;
      const ratios = preset.stagesRatio;

      if (includeConcept) conceptSum = base * ratios.concept;
      if (includeSchematic) schematicSum = base * ratios.schematic;
      if (includeFinal) finalSum = base * ratios.final;
      if (includeSite) siteSum = base * ratios.site;
      if (includeCommissioning) commSum = base * ratios.commissioning;
    }

    const subTotal = conceptSum + schematicSum + finalSum + siteSum + commSum;
    const modifierAmount = (subTotal * (Number(adjustmentPercent) || 0)) / 100;
    const standardTotal = subTotal + modifierAmount;

    // Reduced total (applying standard 15% discount if product supply is procured from 1-to-1)
    const discountAmount = standardTotal * 0.15;
    const reducedTotal = standardTotal - discountAmount;

    // Output final total (depends on whether the discount checkbox is active, or if we want to sync standard total)
    const finalTotal = standardTotal;

    return {
      expLiving,
      secLiving,
      nonExp,
      expLandscape,
      secLandscape,
      conceptSum: Math.round(conceptSum),
      schematicSum: Math.round(schematicSum),
      finalSum: Math.round(finalSum),
      siteSum: Math.round(siteSum),
      commSum: Math.round(commSum),
      subTotal: roundCents(subTotal),
      modifierAmount: roundCents(modifierAmount),
      standardTotal: roundCents(standardTotal),
      reducedTotal: roundCents(reducedTotal),
      finalTotal: roundCents(finalTotal),
      symbol,
      preset
    };
  }, [
    feeType, activeFeeSqm, activeLandscapeSqm, flatBaseFee,
    includeConcept, includeSchematic, includeFinal, includeSite, includeCommissioning,
    adjustmentPercent
  ]);

  const syncGlobalInvoice = (invoiceId, amountVal, milestoneName) => {
    if (!invoiceId) return;
    const exists = invoices.some(inv => inv.id.trim().toLowerCase() === invoiceId.trim().toLowerCase());
    if (!exists) {
      const newInvoice = {
        id: invoiceId,
        project: projectFullName || 'Upper Primrose',
        client: clientCompany || 'Sarah Venter',
        amount: `${calculatorBreakdown.symbol} ${amountVal.toLocaleString()}`,
        due: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }),
        issued: new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }),
        status: 'Unpaid',
        paid: false,
        description: `Design Fee Milestone: ${milestoneName || 'Stage Payment'}`
      };
      addInvoice(newInvoice);
    }
  };

  const handleRaiseInvoice = (idx) => {
    const m = milestones[idx];
    if (!m.invoiceRef || !m.invoiceRef.trim()) {
      alert("Please enter the Invoice ID from your accounting system first.");
      return;
    }

    const totalBase = procurementDiscountActive ? calculatorBreakdown.reducedTotal : calculatorBreakdown.standardTotal;
    const milestoneVal = Math.round((totalBase * m.percent) / 100);
    const invoiceId = m.invoiceRef.trim();

    // Check if this invoice ID is already used globally
    const alreadyExists = invoices.some(inv => inv.id.trim().toLowerCase() === invoiceId.toLowerCase());
    if (alreadyExists) {
      alert(`Invoice ID "${invoiceId}" already exists in the system. Linking this milestone to the existing invoice.`);
    } else {
      const newInvoice = {
        id: invoiceId,
        project: projectFullName || 'Upper Primrose',
        client: clientCompany || 'Sarah Venter',
        amount: `${calculatorBreakdown.symbol} ${milestoneVal.toLocaleString()}`,
        due: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }),
        issued: new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }),
        status: 'Unpaid',
        paid: false,
        description: `Design Fee Milestone: ${m.label}`
      };
      addInvoice(newInvoice);
      alert(`Success: Created and linked global invoice "${invoiceId}" for ${calculatorBreakdown.symbol} ${milestoneVal.toLocaleString()}!`);
    }

    // Update milestone state
    const next = [...milestones];
    next[idx].invoiceRef = invoiceId;
    next[idx].invoicedAmount = milestoneVal;
    next[idx].isBilled = true;
    setMilestones(next);

    // Switch to the invoice tab so they can see the invoice immediately
    setActivePreviewInvoiceId(invoiceId);
    setRightPanelTab('invoice');
  };

  const handleSaveFeeWorkspace = (feeData = {}) => {
    const targetProjectKey = feeData.projectKey || selectedProjectKey;
    const proj = projects[targetProjectKey] || (selectedProjectKey ? projects[selectedProjectKey] : null);
    
    if (!proj) {
      alert('Design Fee Saved Successfully!');
      setSelectedFeeId(null);
      return;
    }

    const newCalculatedValue = feeData.feeValue || 0;
    const totalPaidAmount = (milestones || []).reduce((sum, m) => sum + (Number(m.paidAmount) || 0), 0);
    const balanceOutstanding = Math.max(0, newCalculatedValue - totalPaidAmount);

    const existingFees = proj.designFees || [];
    let updatedFees = [];

    const feeObj = {
      id: selectedFeeId || `df-${Date.now()}`,
      name: feeData.feeName || 'Design Fee Proposal',
      quoteBy: feeData.quoteBy || '1-to-1 Rep',
      selectedContactId: feeData.selectedContactId || '',
      contactPerson: feeData.contactPerson || proj.client,
      companyName: feeData.companyName || proj.client,
      billingDetails: feeData.billingDetails || '',
      proposalType: feeData.proposalType || 'Signature',
      sqm: feeData.livingArea || 1000,
      landscapeSqm: feeData.landscapeArea || 500,
      expLiving: feeData.expLiving,
      secLiving: feeData.secLiving,
      nonExpLiving: feeData.nonExpLiving,
      expLand: feeData.expLand,
      secLand: feeData.secLand,
      sigConsult: feeData.sigConsult,
      conceptDesign: feeData.conceptDesign,
      schematicDesign: feeData.schematicDesign,
      finalDesign: feeData.finalDesign,
      archFittings: feeData.archFittings,
      siteSupport: feeData.siteSupport,
      siteSupportQty: feeData.siteSupportQty,
      commissioning: feeData.commissioning,
      commissioningQty: feeData.commissioningQty,
      sigDepositPercent: feeData.sigDepositPercent,
      designIncreasePercent: feeData.designIncreasePercent,
      productIncreasePercent: feeData.productIncreasePercent,
      feeValue: newCalculatedValue,
      deposit: feeData.deposit || 0,
      fittings: feeData.fittings || 0,
      paid: totalPaidAmount,
      outstanding: balanceOutstanding,
      status: 'Active',
      dateCreated: new Date().toISOString().split('T')[0]
    };

    if (selectedFeeId && existingFees.some(f => f.id === selectedFeeId)) {
      updatedFees = existingFees.map(f => f.id === selectedFeeId ? { ...f, ...feeObj } : f);
    } else {
      updatedFees = [...existingFees, feeObj];
    }

    // Update in-memory and trigger backend SQL PUT /api/projects/{key}
    updateProject(targetProjectKey, {
      designFees: updatedFees
    });

    alert(`Design Fee "${feeData.feeName || 'Proposal'}" successfully saved & synced to ${proj.name || targetProjectKey}!`);
    // Keep user in the workspace with saved fee ID selected
    setSelectedFeeId(feeObj.id);
  };

  const activeFeeObject = useMemo(() => {
    if (selectedFeeId === null) return null;
    return Object.values(projects)
      .flatMap(p => p.designFees || [])
      .find(f => f.id === selectedFeeId);
  }, [projects, selectedFeeId]);

  return (
    <div className="animation-fade-in" style={{ width: '100%', maxWidth: '1600px', margin: '0 auto', padding: '0 4px' }}>
      
      {/* HEADER BANNER */}
      {selectedFeeId === null ? (
        <div style={{ width: '100%' }}>
          {/* PAGE HEADER (Matches ProjectList / OrdersPage / LeadsPage) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>
                {getModuleName('design', 'Design')} Fees & Deliverables
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#64748b' }}>
                Central Design Fee Calculator, milestone billing & deliverables workspace.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: '8px', padding: '3px', border: '1px solid #cbd5e1' }}>
                {[
                  { id: 'table', label: 'Table' },
                  { id: 'board', label: 'Stage Board' },
                ].map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMainViewTab(t.id)}
                    style={{
                      padding: '5px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer',
                      fontSize: '12px', fontWeight: 700,
                      background: mainViewTab === t.id ? '#0f172a' : 'transparent',
                      color: mainViewTab === t.id ? '#fff' : '#475569',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', background: '#f8fafc', borderRadius: '6px', padding: '2px', border: '1px solid #e2e8f0' }}>
                {['All Time', 'Last Week', 'Last 30 Days', 'Financial Year'].map(preset => (
                  <button
                    key={preset}
                    onClick={() => applyPreset(preset)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '4px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      background: datePreset === preset ? '#ffffff' : 'transparent',
                      color: datePreset === preset ? '#0f172a' : '#64748b',
                      boxShadow: datePreset === preset ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
                    }}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: '122px', padding: '4px 8px', fontSize: '11.5px', height: '32px' }}
                  value={startDate}
                  onChange={e => { setStartDate(e.target.value); setDatePreset('Custom'); }}
                />
                <span style={{ fontSize: '11px', color: '#64748b' }}>to</span>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: '122px', padding: '4px 8px', fontSize: '11.5px', height: '32px' }}
                  value={endDate}
                  onChange={e => { setEndDate(e.target.value); setDatePreset('Custom'); }}
                />
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowCreateModal(true)}
              >
                <Plus size={14} /> Create Design Fee
              </button>
            </div>
          </div>

          {mainViewTab === 'board' ? (
            <DesignBoardView
              fees={filteredFees}
              stages={designStages}
              onOpenFee={handleOpenWorkspace}
              onMoveStage={handleMoveDesignStage}
            />
          ) : (
            <>
          {/* KPI STATS GRID (Matches ProjectList / LeadsPage exact white card style) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '18px' }}>
            {[
              { id: 'all', label: 'ALL DESIGN FEES', data: kpis.all, icon: Layers, iconColor: '#2563eb' },
              { id: 'pending', label: 'PENDING DESIGN', data: kpis.pending, icon: Clock, iconColor: '#d97706' },
              { id: 'active', label: 'ACTIVE DESIGN', data: kpis.active, icon: Play, iconColor: '#16a34a' },
              { id: 'complete', label: 'COMPLETE DESIGN', data: kpis.complete, icon: CheckCircle, iconColor: '#64748b' },
            ].map(card => {
              const Icon = card.icon;
              const isSelected = activeKpiFilter === card.id;
              return (
                <div
                  key={card.id}
                  className="clickable"
                  onClick={() => setActiveKpiFilter(isSelected ? null : card.id)}
                  style={{
                    background: '#ffffff',
                    padding: '16px 18px',
                    borderRadius: '12px',
                    border: isSelected ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
                    boxShadow: isSelected ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>
                      {card.label}
                    </span>
                    <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={14} color={card.iconColor} />
                    </div>
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                    R {formatNum2(card.data.value)}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{card.data.qty} fees • Paid: R {formatNum2(card.data.paid)}</span>
                    <span>Out: R {formatNum2(card.data.outstanding)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* INTEGRATED DESIGN FEE DIRECTORY CARD */}
          <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)' }}>
            {/* TIER 1: TOP FILTER TOOLBAR */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '300px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-tertiary)' }} />
                  <input 
                    type="search"
                    placeholder="Search DF#, project, or design fee title..."
                    className="form-control"
                    style={{ paddingLeft: '32px', fontSize: '13px', height: '34px' }}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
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
                  value={filterStatus === 'All' ? 'All Statuses' : filterStatus}
                  onChange={val => setFilterStatus(val === 'All Statuses' ? 'All' : val)}
                  options={['Draft', 'In Review', 'Approved', 'Cancelled']}
                  allLabel="All Statuses"
                  width="145px"
                />

                <select
                  className="form-control"
                  style={{ width: '200px', height: '34px', fontSize: '12.5px' }}
                  value={projectFilterKey}
                  onChange={e => setProjectFilterKey(e.target.value)}
                >
                  <option value="All">All Linked Projects</option>
                  {Object.values(projects).filter(p => !p.isLeadProject && !String(p.key || '').startsWith('lead-')).map(p => (
                    <option key={p.key} value={p.key}>{p.name}</option>
                  ))}
                </select>

                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748b', cursor: 'pointer', userSelect: 'none' }}>
                  <input type="checkbox" checked={includeLeadDrafts} onChange={e => setIncludeLeadDrafts(e.target.checked)} />
                  Include Lead Drafts
                </label>
              </div>

              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Showing <strong>{filteredFees.length}</strong> design fees
              </div>
            </div>

            {/* FULL-BLEED TABLE */}
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ margin: 0, fontSize: '12.5px' }}>
                <thead>
                  <tr>
                    <th>DF#</th>
                    <th>Design Fee Name</th>
                    <th>Project Name</th>
                    <th>Client Name</th>
                    <th style={{ textAlign: 'right' }}>Design Value Ex. VAT</th>
                    <th style={{ textAlign: 'right' }}>Amount Paid</th>
                    <th style={{ textAlign: 'right' }}>Amount Outstanding</th>
                    <th>Design Stage</th>
                    <th>Designer</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFees.map(f => (
                    <tr key={f.id} className="clickable" onClick={() => handleOpenWorkspace(f)}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => handleOpenWorkspace(f)}>{f.id}</span>
                          {isAdmin && (
                            <button
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '2px 5px', height: '20px', fontSize: '9.5px' }}
                              title="Link / Shift Project or Client"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLinkModalItem(f);
                                setLinkClient(f.projectClient || '');
                                setLinkProjectKey(f.projectKey || '');
                              }}
                            >
                              <Layers size={10} /> Link
                            </button>
                          )}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, color: '#0f172a' }}>{f.name}</td>
                      <td style={{ fontWeight: 500, color: '#2563eb', cursor: 'pointer', textDecoration: 'underline' }} onClick={(e) => { e.stopPropagation(); navigate(`/projects/${f.projectKey}`); }}>{f.projectName}</td>
                      <td style={{ color: '#2563eb', cursor: 'pointer', textDecoration: 'underline' }} onClick={(e) => { e.stopPropagation(); navigate('/crm', { state: { selectedClientName: f.projectClient } }); }}>{f.projectClient}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600, fontFamily: 'monospace', color: '#0f172a' }}>
                        R {formatNum2((f.feeValue || 0))}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, fontFamily: 'monospace', color: '#16a34a' }}>
                        R {formatNum2((f.paid || 0))}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, fontFamily: 'monospace', color: (f.outstanding || 0) > 0 ? '#d97706' : '#64748b' }}>
                        R {formatNum2((f.outstanding || 0))}
                      </td>
                      <td>
                        {(() => {
                          const dp = (f.fee_json || f.feeJson || {}).design_progress || {};
                          const stObj = designStages.find(s => s.id === dp.current_stage) || designStages[0];
                          const totalD = (stObj?.deliverables || []).length;
                          const doneD = (dp.completed_deliverables || []).filter(d => (stObj?.deliverables || []).includes(d)).length;
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'flex-start' }}>
                              <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: '#f1f5f9', color: '#0f172a', whiteSpace: 'nowrap' }}>
                                {stObj ? stObj.label : '1. Brief & Concept'}
                              </span>
                              {totalD > 0 && (
                                <span style={{ fontSize: '10px', color: doneD === totalD ? '#059669' : '#64748b', fontWeight: 600 }}>
                                  {doneD}/{totalD} deliverables
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td style={{ fontSize: '12px', color: '#475569' }}>
                        {((f.fee_json || f.feeJson || {}).design_progress || {}).designer_name || f.projectPm || '—'}
                      </td>
                      <td>
                        <span className={`badge ${statusColor[f.status] || 'b-default'}`}>{f.status}</span>
                      </td>
                      <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                        {f.status !== 'Cancelled' && (
                          <button 
                            className="btn btn-ghost btn-sm" 
                            style={{ color: '#dc2626', borderColor: '#fecaca' }}
                            onClick={() => setCancelModalItem({
                              feeId: f.id,
                              projectKey: f.projectKey,
                              clientName: f.projectClient
                            })}
                          >
                            <TrendingDown size={13} /> Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredFees.length === 0 && (
                    <tr>
                      <td colSpan={11} style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                        No active design fees found within range.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <CollapsibleAlertSidebar 
            module="design" 
            onNavigate={(path, state) => {
              if (path === '/design' && state?.selectedProjectKey) {
                setSelectedProjectKey(state.selectedProjectKey);
                const proj = projects[state.selectedProjectKey];
                if (proj && proj.designFees && proj.designFees.length > 0) {
                  setSelectedFeeId(proj.designFees[0].id);
                }
              } else {
                navigate(path, { state });
              }
            }}
            isCollapsed={isSidebarCollapsed}
            onToggle={() => setIsSidebarCollapsed(prev => !prev)}
          />
            </>
          )}
        </div>
      ) : (
        /* UNIFIED DESIGN WORKSPACE */
        <div style={{ width: '100%', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button 
                className="btn btn-ghost btn-sm" 
                style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}
                onClick={() => setSelectedFeeId(null)}
              >
                <ArrowLeft size={14} /> Back to Ledger
              </button>
              {(location.state?.fromLeadId || activeFeeObject?.is_lead) && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#2563eb', borderColor: '#bfdbfe', background: '#eff6ff', fontWeight: 600 }}
                  onClick={() => navigate('/leads', { state: { openLeadId: location.state?.fromLeadId || activeFeeObject?.lead_id } })}
                >
                  <ArrowLeft size={14} /> Back to Lead
                </button>
              )}
            </div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
              {activeFeeObject?.fee_ref || activeFeeObject?.id} — {activeFeeObject?.name || activeFeeName || 'Design Workspace'}
            </h2>
          </div>

          {/* WORKSPACE KPI STRIP (Matches Orders Workspace) */}
          {(() => {
            const feeExVat = Number(activeFeeObject?.fee_value ?? activeFeeObject?.feeValue ?? 0);
            const feeInclVat = feeExVat * 1.15;
            const paidVal = Number(activeFeeObject?.paid ?? 0);
            const outVal = Math.max(0, feeInclVat - paidVal);
            const fj = activeFeeObject?.fee_json || activeFeeObject?.feeJson || {};
            const estProd = Number(fj.estimated_product_value || fj.product_est || 0);
            return (
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px',
                background: 'rgba(255,255,255,0.85)', padding: '10px 14px', borderRadius: '8px',
                border: '1px solid #e2e8f0', marginBottom: '12px'
              }}>
                <div>
                  <span style={{ fontSize: '9.5px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Status</span>
                  <span className={`badge ${statusColor[activeFeeObject?.status] || 'b-default'}`} style={{ marginTop: '3px', display: 'inline-block' }}>
                    {activeFeeObject?.status || 'Draft'}
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: '9.5px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Fee Ex. VAT</span>
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(feeExVat)}</span>
                </div>
                <div>
                  <span style={{ fontSize: '9.5px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Incl. 15% VAT</span>
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(feeInclVat)}</span>
                </div>
                <div>
                  <span style={{ fontSize: '9.5px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Paid</span>
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#16a34a', fontFamily: 'monospace' }}>R {formatNum2(paidVal)}</span>
                </div>
                <div>
                  <span style={{ fontSize: '9.5px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Outstanding</span>
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: outVal > 0 ? '#d97706' : '#64748b', fontFamily: 'monospace' }}>R {formatNum2(outVal)}</span>
                </div>
                <div>
                  <span style={{ fontSize: '9.5px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Est. Product Order</span>
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#2563eb', fontFamily: 'monospace' }}>R {formatNum2(estProd)}</span>
                </div>
              </div>
            );
          })()}

          {/* 5-TAB DESIGN WORKSPACE BAR */}
          <div style={{ display: 'flex', gap: '4px', marginBottom: '16px', background: '#f8fafc', padding: '4px', borderRadius: '8px', border: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
            {[
              { id: 'fee', label: 'Fee & Milestones' },
              { id: 'stages', label: 'Design Stages & Deliverables' },
              { id: 'docs', label: 'Docs & Preview' },
              { id: 'drive', label: 'Drive & Drawings' },
              { id: 'orders', label: 'Linked Orders' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                className="btn btn-sm"
                onClick={() => setDesignSubTab(tab.id)}
                style={{
                  borderRadius: '6px', border: 'none', padding: '6px 14px', fontSize: '12px',
                  background: designSubTab === tab.id ? '#0f172a' : 'transparent',
                  color: designSubTab === tab.id ? '#ffffff' : '#64748b',
                  fontWeight: designSubTab === tab.id ? 600 : 500,
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {designSubTab === 'fee' && (
            <DesignFeeBuilder 
              isLocked={false} 
              projectId={selectedProjectKey}
              initialLivingArea={activeFeeSqm || 1000}
              initialLandscapeArea={activeLandscapeSqm || 500}
              initialFeeSnapshot={activeFeeObject}
              updateFee={(feeData) => {
                handleSaveFeeWorkspace(feeData);
              }} 
            />
          )}

          {designSubTab === 'stages' && (
            <DesignStagesPanel
              feeRef={activeFeeObject?.fee_ref || activeFeeObject?.id}
              projectKey={selectedProjectKey}
              onStatusUpdated={refreshProjects}
            />
          )}

          {designSubTab === 'docs' && (
            <DesignDocsPreviewPanel
              fee={activeFeeObject}
              project={projects[selectedProjectKey]}
              clientName={projects[selectedProjectKey]?.client || ''}
            />
          )}

          {designSubTab === 'drive' && (
            <DriveFileExplorer
              scope="design"
              designId={activeFeeObject?.fee_ref || activeFeeObject?.id}
              designRef={activeFeeObject?.fee_ref || activeFeeObject?.id}
              projectName={projects[selectedProjectKey]?.name || ''}
              clientName={projects[selectedProjectKey]?.client || ''}
            />
          )}

          {designSubTab === 'orders' && (
            <DesignLinkedOrdersPanel
              projectKey={selectedProjectKey}
              projectOrders={projects[selectedProjectKey]?.orders || []}
            />
          )}
        </div>
      )}

      {/* LINK/UNLINK SHIFT PROJECT OR CLIENT MODAL */}
      {linkModalItem && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', overflow: 'hidden', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 700 }}>Link / Shift Design Fee: {linkModalItem.id}</div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setLinkModalItem(null)}>✕</button>
            </div>
            
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Project</label>
                <select 
                  className="form-control" 
                  value={linkProjectKey} 
                  onChange={e => {
                    const nextKey = e.target.value;
                    setLinkProjectKey(nextKey);
                    if (nextKey) {
                      const proj = projects[nextKey];
                      if (proj && proj.client) {
                        setLinkClient(proj.client);
                      }
                    }
                  }}
                >
                  <option value="">-- Client Direct / No Project --</option>
                  {Object.values(projects).filter(p => p.projectType !== 'Client-Direct').map(p => (
                    <option key={p.key} value={p.key}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Client (Contact)</label>
                <select 
                  className="form-control" 
                  value={linkClient} 
                  onChange={e => setLinkClient(e.target.value)}
                >
                  <option value="">-- Select Client --</option>
                  {contacts.map(c => (
                    <option key={c.id} value={c.name}>{c.name} ({c.company || 'Private'})</option>
                  ))}
                </select>
              </div>

              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', background: 'var(--bg-primary)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <strong>Linking Note:</strong> Design fees can be assigned custom clients while remaining linked to their project.
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn" onClick={() => setLinkModalItem(null)}>Cancel</button>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={() => {
                  const targetClient = contacts.find(c => c.name === linkClient) || {};
                  const oldProjectKey = linkModalItem.projectKey;
                  
                  // Compute target project key
                  let newProjectKey = linkProjectKey;
                  if (!newProjectKey) {
                    if (!linkClient) {
                      alert('Please select a client to link to if unlinking from a project.');
                      return;
                    }
                    newProjectKey = `client-${linkClient.toLowerCase().trim().replace(/\s+/g, '-')}`;
                  }
                  
                  moveDesignFee(
                    linkModalItem.id,
                    oldProjectKey,
                    newProjectKey,
                    linkClient,
                    targetClient.company || ''
                  );
                  
                  setLinkModalItem(null);
                  alert(`Successfully shifted design fee ${linkModalItem.id}!`);
                }}
              >
                Save & Link Document
              </button>
            </div>
          </div>
        </div>
      )}

      {cancelModalItem && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="modal" style={{ background: 'var(--bg-primary)', borderRadius: '12px', width: '450px', border: '1px solid var(--border)', boxShadow: '0 8px 32px rgba(0,0,0,0.4)', overflow: 'hidden' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderBottom: '1px solid var(--border)' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Confirm Design Fee Attrition</h3>
              <button className="modal-close" style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', fontSize: '16px' }} onClick={() => setCancelModalItem(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: '16px' }}>
              <div style={{ background: 'rgba(239,68,68,0.03)', border: '1px solid rgba(239,68,68,0.1)', padding: '12px', borderRadius: '6px', fontSize: '12px', marginBottom: '16px', lineHeight: 1.4, color: 'var(--text-secondary)' }}>
                <strong>Post-Mortem Policy:</strong> Before marking this design fee as Cancelled, you must log the exact friction reason. This data feeds directly into our Attrition Analytics to help leadership retain key partnerships.
              </div>
              
              <div className="form-row" style={{ marginBottom: '12px' }}>
                <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>Client Name</label>
                <input className="form-control" readOnly style={{ width: '100%', background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }} value={cancelModalItem.clientName || '—'} />
              </div>

              <div className="form-row" style={{ marginBottom: '12px' }}>
                <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>Attrition Primary Reason</label>
                <select className="form-control" style={{ width: '100%' }} value={lossReason} onChange={e => setLossReason(e.target.value)}>
                  <option value="Price">Price Resistance / Budget caps</option>
                  <option value="PM friction">Project Manager friction / Handoff delays</option>
                  <option value="Competitor">Competitor (cheaper/local packaging)</option>
                  <option value="Other">Other Reason</option>
                </select>
              </div>

              <div className="form-row" style={{ marginBottom: '12px' }}>
                <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>Detailed Post-Mortem Notes</label>
                <textarea 
                  className="form-control" 
                  rows={4} 
                  required
                  style={{ width: '100%', resize: 'none' }}
                  placeholder="Log detail: Why are we losing them? What could we have done differently?"
                  value={lossNotes}
                  onChange={e => setLossNotes(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-footer" style={{ padding: '12px 16px', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--border)' }}>
              <button className="btn" style={{ padding: '6px 12px', fontSize: '12px', cursor: 'pointer' }} onClick={() => setCancelModalItem(null)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                disabled={!lossNotes.trim()}
                style={{ padding: '6px 12px', fontSize: '12px', background: '#ef4444', borderColor: '#ef4444', color: 'white', cursor: 'pointer' }}
                onClick={() => {
                  const { feeId, projectKey, clientName } = cancelModalItem;
                  
                  // 1. Update the design fee status to Cancelled in the specific project
                  const project = projects[projectKey];
                  if (project) {
                    const updatedFees = (project.designFees || []).map(f => {
                      if (f.id === feeId) {
                        return { ...f, status: 'Cancelled' };
                      }
                      return f;
                    });
                    updateProject(projectKey, 'designFees', updatedFees);
                  }

                  // 2. Resolve or log attrition
                  const contact = (contacts || []).find(c => c.name === clientName);
                  const clientId = contact ? contact.id : Date.now();
                  logAttrition(clientId, clientName, lossReason, lossNotes);

                  // 3. Mark client contact as Inactive (Lost)
                  setContacts(prev => prev.map(c => {
                    if (c.name === clientName) {
                      return { 
                        ...c, 
                        status: 'Inactive', 
                        lastContactDate: '2026-05-19', 
                        lastContactSummary: `Post-Mortem: Design fee ${feeId} cancelled due to ${lossReason}` 
                      };
                    }
                    return c;
                  }));
                  
                  // 4. Update the feeStatus state if workspace is currently open for it
                  if (selectedFeeId === feeId) {
                    setFeeStatus('Cancelled');
                  }
                  
                  setCancelModalItem(null);
                  setLossNotes('');
                }}
              >
                Log Post-Mortem & Cancel Design Fee
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW DESIGN FEE MODAL */}
      {showCreateModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', overflow: 'hidden', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 700 }}>Create New Design Fee</div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Design Fee Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Phase 2 Concept Fee"
                  value={newFeeName} 
                  onChange={e => setNewFeeName(e.target.value)} 
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Link to Project</label>
                <select 
                  className="form-control" 
                  value={newFeeProjectKey} 
                  onChange={e => setNewFeeProjectKey(e.target.value)}
                >
                  <option value="">-- Select Project --</option>
                  {Object.values(projects).map(p => (
                    <option key={p.key} value={p.key}>{p.name} ({p.client})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button 
                type="button" 
                className="btn btn-primary"
                disabled={!newFeeName.trim() || !newFeeProjectKey}
                onClick={handleCreateDesignFee}
                style={{ background: 'var(--text-info)', borderColor: 'var(--text-info)', color: '#fff' }}
              >
                Create & Setup Fee
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

