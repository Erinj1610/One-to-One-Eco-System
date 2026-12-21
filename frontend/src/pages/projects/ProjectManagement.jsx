import OneToOneLoader from '../../components/common/OneToOneLoader';
import { roundCents, formatNum2, formatZAR } from '../../utils/currency';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { calculateProjectStageAndProgress } from './ProjectList';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';
import { useResizableTable } from '../../components/common/ResizableTable';
import DesignFeeBuilder from './DesignFeeBuilder';
import TicketLoggerPage from '../TicketLoggerPage';
import MobileProjectDetailView from '../../components/mobile/MobileProjectDetailView';
import DriveFileExplorer from '../../components/common/DriveFileExplorer';
import { API_BASE } from '../../api_config';
import { 
  Lightbulb, ArrowLeft, RefreshCw, Upload, CheckCircle, Clock, Lock, 
  File, FileText, Receipt, Plus, Play, User, Users, ShieldAlert, 
  AlertTriangle, TrendingUp, DollarSign, Calendar, BarChart3, HelpCircle,
  ShoppingBag, ClipboardList, Wallet, Percent, Award, Folder, Download, Trash2,
  Copy, Save, AlertCircle, ChevronRight, ChevronDown, Layers, Ticket
} from 'lucide-react';
import ProjectOverviewTab from '../../components/projects/ProjectOverviewTab';
import ProjectDesignTab from '../../components/projects/ProjectDesignTab';
import ProjectPaymentsTab from '../../components/projects/ProjectPaymentsTab';
import ProjectSummaryTab from '../../components/projects/ProjectSummaryTab';
import ProjectCreateDfModal from '../../components/projects/ProjectCreateDfModal';
import ProjectCreateOrderModal from '../../components/projects/ProjectCreateOrderModal';
import ProjectLinkModal from '../../components/projects/ProjectLinkModal';
import ProjectCreatePmModal from '../../components/projects/ProjectCreatePmModal';
import { computeOrderStageInfo } from '../../utils/workflowStage';

// Philosophy Contexts for the Right Panel
const PHI_ADVISORIES = {
  overview: {
    author: 'Marcus Aurelius (Meditations)',
    quote: '"If you are distressed by anything external, the pain is not due to the thing itself, but to your estimate of it; and this you have the power to revoke at any moment."',
    advice: 'Stoic Administration: Review the core structural attributes. If scope parameters shift, transparently record and re-align in Overview to lock in stable design delivery.'
  },
  design: {
    author: 'Daniel Kahneman (Thinking, Fast and Slow)',
    quote: '"We are confident when we are in the dark, and we behave as if the dark was the only light that ever shined."',
    advice: 'De-Biased Sub-proposals: PMs typically commit to one design fee package. By utilizing multiple sub-fees (concept, revisions, extensions), you protect the portfolio from creep and planning fallacies.'
  },
  orders: {
    author: 'Eliyahu Goldratt (Theory of Constraints)',
    quote: '"An hour lost at the bottleneck is an hour lost for the entire system."',
    advice: 'Logistical Optimization: Track order ETA limits. If product lead times block Stage 4/5 wiring, use alternative supply channels immediately to keep target dates active.'
  },
  summary: {
    author: 'Daniel Kahneman (Thinking, Fast and Slow)',
    quote: '"Nothing in life is as important as you think it is, while you are thinking about it."',
    advice: 'Weighted Statements: PMs often focus on individual line invoicing. Tracking the combined Outstanding value balances visual progress with cashflow realities.'
  }
};

const formatDateForInput = (dateStr) => {
  if (!dateStr || dateStr === '—' || dateStr === 'TBD') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parsed = Date.parse(dateStr);
  if (!isNaN(parsed)) {
    try {
      return new Date(parsed).toISOString().split('T')[0];
    } catch (e) {
      // Ignore
    }
  }
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const day = parts[0].trim().padStart(2, '0');
    const month = parts[1].trim().padStart(2, '0');
    const year = parts[2].trim();
    if (year.length === 4) {
      return `${year}-${month}-${day}`;
    }
  }
  return '';
};

export default function ProjectManagement() {
  const params = useParams();
  const id = params.id ? decodeURIComponent(params.id) : (params['*'] ? decodeURIComponent(params['*']) : undefined);
  const navigate = useNavigate();
  const location = useLocation();
  const { isStoreLoading, projects, updateProject, saveDraftProject, deleteProject, contacts, moveOrder, moveDesignFee, projectManagers, setProjectManagers, alertSettings } = useStore();
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  const uniqueContacts = useMemo(() => {
    const seen = new Set();
    return (contacts || []).filter(c => {
      if (!c || !c.name) return false;
      const key = c.name.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [contacts]);

  // Link/Unlink shifting modal states
  const [linkModalItem, setLinkModalItem] = useState(null);
  const [linkClient, setLinkClient] = useState('');
  const [linkProjectKey, setLinkProjectKey] = useState('');

  const { widths: designWidths, onResizeStart: onDesignResizeStart } = useResizableTable('pm_design_subfees', {
    ref: 100,
    title: 250,
    sqm: 100,
    value: 150,
    paid: 120,
    outstanding: 150,
    margin: 100,
    status: 90
  }, ['ref', 'title', 'sqm', 'value', 'paid', 'outstanding', 'margin', 'status']);

  const { widths: ordersWidths, onResizeStart: onOrdersResizeStart } = useResizableTable('pm_orders_pipeline', {
    ref: 110,
    name: 160,
    project: 140,
    client: 130,
    pm: 120,
    margin: 80,
    value: 130,
    paid: 110,
    outstanding: 130,
    status: 90,
    paymentStatus: 110
  }, ['ref', 'name', 'project', 'client', 'pm', 'margin', 'value', 'paid', 'outstanding', 'status', 'paymentStatus']);


  useEffect(() => {
    if (location.state) {
      if (location.state.activeTab) {
        setActiveTab(location.state.activeTab);
      }
      if (location.state.selectedDesignFeeId) {
        setSelectedDesignFeeId(location.state.selectedDesignFeeId);
      }
    }
  }, [location.state]);

  const p = projects[id] || Object.values(projects || {}).find(
    proj => proj && ((proj.id && String(proj.id) === String(id)) || (proj.key && proj.key.toLowerCase() === String(id).toLowerCase()))
  );
  const initializedProjectIdRef = useRef(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [saveStatus, setSaveStatus] = useState(''); // '', 'saving', 'saved', 'error'
  const [overviewForm, setOverviewForm] = useState({
    name: '',
    client: '',
    clientCompany: '',
    clientEmail: '',
    clientPhone: '',
    projectType: 'Design & Orders',
    pm: 'Dani',
    start: '',
    deadline: '',
    sqm: '',
    targetMargin: 39,
    delay: 'None',
    architectName: '',
    architectCompany: '',
    architectEmail: '',
    architectPhone: '',
    contractorName: '',
    contractorCompany: '',
    contractorEmail: '',
    contractorPhone: '',
    billingName: '',
    billingEmail: '',
    billingPhone: '',
    billingDetails: '',
    deliveryAddress: '',
    contactsList: null
  });

  useEffect(() => {
    if (p) {
      // Only initialize overviewForm if we switched projects or haven't initialized yet
      if (initializedProjectIdRef.current !== id) {
        initializedProjectIdRef.current = id;
        const isDraftName = p.name && (p.name.startsWith('new-project') || p.name === id);
        const clientName = p.client || p.client_name || '';
        const matchedContact = (contacts || []).find(
          c => c && ((c.name || '').toLowerCase() === clientName.toLowerCase() || (c.company || '').toLowerCase() === clientName.toLowerCase())
        );
        const firstOrder = (p.orders && p.orders[0]) || {};

        setOverviewForm({
          name: isDraftName ? '' : (p.name || ''),
          client: clientName,
          clientCompany: p.clientCompany || matchedContact?.company || firstOrder.clientCompany || '',
          clientEmail: p.clientEmail || matchedContact?.email || firstOrder.clientEmail || '',
          clientPhone: p.clientPhone || matchedContact?.phone || firstOrder.clientPhone || '',
          projectType: p.projectType || 'Design & Orders',
          pm: p.pm || 'Dani',
          start: formatDateForInput(p.start) || new Date().toISOString().split('T')[0],
          deadline: formatDateForInput(p.deadline),
          sqm: p.sqm || '',
          targetMargin: p.targetMargin || alertSettings?.defaultTargetMargin || 39,
          delay: p.delay || 'None',
          architectName: p.architectName || '',
          architectCompany: p.architectCompany || '',
          architectEmail: p.architectEmail || '',
          architectPhone: p.architectPhone || '',
          contractorName: p.contractorName || firstOrder.contractor || '',
          contractorCompany: p.contractorCompany || '',
          contractorEmail: p.contractorEmail || '',
          contractorPhone: p.contractorPhone || firstOrder.contractorPhone || '',
          billingName: p.billingName || '',
          billingEmail: p.billingEmail || '',
          billingPhone: p.billingPhone || '',
          billingDetails: p.billingDetails || firstOrder.billingDetails || '',
          deliveryAddress: p.deliveryAddress || firstOrder.deliveryAddress || '',
          contactsList: Array.isArray(p.contactsList) ? p.contactsList : null
        });
      }
    }
  }, [id, p, contacts, alertSettings]);

  const handleSaveOverview = async () => {
    if (!p) return;
    const isDraft = p.isDraft || id.startsWith('new-project');

    if (isDraft) {
      const trimmedName = overviewForm.name?.trim();
      const trimmedClient = overviewForm.client?.trim();

      if (!trimmedName) {
        alert("Please enter a Project Name to save!");
        return;
      }
      if (!trimmedClient) {
        alert("Please enter a Client Name to save!");
        return;
      }

      try {
        setIsSavingDraft(true);
        setSaveStatus('saving');
        const finalKey = await saveDraftProject(id, {
          ...overviewForm,
          name: trimmedName,
          client: trimmedClient,
          client_name: trimmedClient,
          pm: overviewForm.pm || 'Dani',
          pm_name: overviewForm.pm || 'Dani',
          sqm: overviewForm.sqm || '1,000',
          targetMargin: overviewForm.targetMargin || 39,
          actualMargin: overviewForm.targetMargin || 39,
          projectType: overviewForm.projectType || 'Design & Orders',
          start: overviewForm.start || new Date().toISOString().split('T')[0],
          deadline: overviewForm.deadline || 'TBD',
          status: 'On track',
          stage: 'Pending'
        });

        setSaveStatus('saved');
        if (finalKey && finalKey !== id) {
          initializedProjectIdRef.current = finalKey;
          navigate(`/projects/${finalKey}`, { replace: true });
        }
        setIsSavingDraft(false);
        setTimeout(() => setSaveStatus(''), 3000);
      } catch (err) {
        console.error("Error saving draft project:", err);
        setSaveStatus('error');
        setIsSavingDraft(false);
        alert(`Save failed: ${err.message || 'Could not commit to database'}`);
      }
    } else {
      try {
        setSaveStatus('saving');
        await updateProject(id, {
          ...overviewForm,
          client: overviewForm.client,
          client_name: overviewForm.client,
          pm_name: overviewForm.pm
        });
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus(''), 3000);
      } catch (err) {
        console.error("Error saving project:", err);
        setSaveStatus('error');
        alert(`Save failed: ${err.message || 'Could not commit to database'}`);
      }
    }
  };

  const { stage: computedStage, progressPct: computedProgress } = useMemo(() => {
    if (!p) return { stage: 'Stage 1', progressPct: 0 };
    return calculateProjectStageAndProgress(p);
  }, [p]);

  const userContact = useMemo(() => {
    if (isAdmin) return null;
    return contacts.find(c => c.email?.toLowerCase() === user?.email?.toLowerCase());
  }, [contacts, user, isAdmin]);

  const designFees = useMemo(() => {
    const list = p?.designFees || [];
    if (isAdmin) return list;
    return list.filter(df => {
      const matchEmail = df.clientEmail?.toLowerCase() === user?.email?.toLowerCase();
      const matchName = df.projectClient?.toLowerCase() === userContact?.name?.toLowerCase();
      return matchEmail || matchName;
    });
  }, [p?.designFees, isAdmin, user, userContact]);

  const orders = useMemo(() => {
    const list = p?.orders || [];
    const mapped = list.map(o => {
      // Calculate progress percentages dynamically
      let totalQtyForProc = 0;
      let totalProcQty = 0;
      let totalQtyForInv = 0;
      let totalInvQty = 0;
      let totalQtyForDel = 0;
      let totalDelQty = 0;

      const itemsList = o.itemsList || [];
      itemsList.filter(item => !item.is_credit && !item.isCredit).forEach(item => {
        const q = Number(item.qty) || 0;
        const isService = (item.itemType || item.item_type) === 'Service';
        const invoiced = item.invoiceQty !== undefined ? item.invoiceQty : 0;

        if (isService) {
          totalQtyForInv += q;
          totalInvQty += Number(invoiced) || 0;
          return;
        }

        totalQtyForProc += q;
        totalQtyForInv += q;
        totalQtyForDel += q;

        const received = item.receivedQty !== undefined ? item.receivedQty : 0;
        const delivered = item.deliveryQty !== undefined ? item.deliveryQty : 0;
        const stockStatus = item.stockStatus !== undefined ? item.stockStatus : '';
        const stockOnHand = item.stockOnHand !== undefined ? item.stockOnHand : (item.stock_on_hand !== undefined ? item.stock_on_hand : 0);

        const effectiveProc = stockStatus === 'All Stock on Hand' 
          ? q 
          : stockStatus === 'Partial Stock on Hand'
            ? Math.min(q, (Number(received) || 0) + (Number(stockOnHand) || 0))
            : (Number(received) || 0);

        totalProcQty += effectiveProc;
        totalInvQty += Number(invoiced) || 0;
        totalDelQty += Number(delivered) || 0;
      });

      const procPct = totalQtyForProc > 0 ? Math.round((totalProcQty / totalQtyForProc) * 100) : 100;
      const invPct = totalQtyForInv > 0 ? Math.round((totalInvQty / totalQtyForInv) * 100) : 0;
      const delPct = totalQtyForDel > 0 ? Math.round((totalDelQty / totalQtyForDel) * 100) : 100;

      const totalPaidVal = Number(o.paid) || 0;
      const totalRetailVal = Number(o.value) || 0;
      const valueInclVat = totalRetailVal * 1.15;
      let paymentStatus = 'Unpaid';
      if (totalPaidVal > 0) {
        if (totalPaidVal >= valueInclVat - 1) {
          paymentStatus = 'Fully Paid';
        } else {
          paymentStatus = 'Partially Paid';
        }
      }

      // Dynamic Overhanging Order Status computation
      let computedStatus = o.status; 
      if (o.status !== 'Draft' && o.status !== 'Cancelled') {
        const isFullyPaid = paymentStatus === 'Fully Paid';
        if (totalPaidVal === 0 && procPct === 0 && delPct === 0) {
          computedStatus = 'Pending';
        } else if (procPct === 100 && invPct === 100 && delPct === 100 && isFullyPaid) {
          computedStatus = 'Complete';
        } else {
          computedStatus = 'Ongoing';
        }
      }

      return {
        ...o,
        paymentStatus,
        status: computedStatus
      };
    });
    if (isAdmin) return mapped;
    return mapped.filter(o => {
      const matchEmail = o.clientEmail?.toLowerCase() === user?.email?.toLowerCase();
      const matchName = o.clientContact?.toLowerCase() === userContact?.name?.toLowerCase();
      return matchEmail || matchName;
    });
  }, [p?.orders, isAdmin, user, userContact]);

  // Selected Design Fee for costing inside Design Fee Builder
  const [selectedDesignFeeId, setSelectedDesignFeeId] = useState(null);
  
  // Inner Sub-tab for active design fee (Costing vs Deliverables & Files)
  const [activeDfSubTab, setActiveDfSubTab] = useState('costing');

  // Reset inner sub-tab when switching design fee items
  useEffect(() => {
    setActiveDfSubTab('costing');
  }, [selectedDesignFeeId]);

  // Selected Order for detailed spreadsheet editing
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [activeOrderItems, setActiveOrderItems] = useState([]);
  const [orderDiscount, setOrderDiscount] = useState(0);

  // Default Order specification items from their Google Sheet Template
  const DEFAULT_ORDER_ITEMS = useMemo(() => [
    {
      id: 'I-1',
      qty: 4,
      type: 'DL-01A',
      code: '28402 9240 W',
      description: 'Downlight - Entero RD-S 14W 2700K 30° White',
      clientDescription: 'Downlight - 14W 2700K 30° LED IP20 White',
      floor: 'Ground',
      area: 'Passage Way',
      dimming: 'Non-dim',
      brand: 'Delta Light',
      supplier: 'ELDC',
      unitCost: 2238.63,
      unitTrade: 2695.00,
      unitRetail: 2995.00,
      selection: 'Selection',
      stockStatus: 'Ordered'
    },
    {
      id: 'I-2',
      qty: 8,
      type: 'DL-01A',
      code: 'TA8-WWW',
      description: 'Downlight - Club Series TA8 GU10 White',
      clientDescription: 'Downlight - GU10/Module IP20 White',
      floor: 'Ground',
      area: 'Suite 04',
      dimming: 'Phase',
      brand: 'NEKO',
      supplier: 'ELDC',
      unitCost: 243.64,
      unitTrade: 295.00,
      unitRetail: 395.00,
      selection: 'Selection',
      stockStatus: 'Ordered'
    },
    {
      id: 'I-3',
      qty: 17,
      type: 'DL-01A.1',
      code: '86901.3',
      description: 'Lampholder - GU10 230V Conversion Kit',
      clientDescription: 'Lampholder - GU10 230V Conversion Kit Incl. Earth with Nylon Sleeve',
      floor: 'NA',
      area: 'NA',
      dimming: 'Non-dim',
      brand: 'Spazio',
      supplier: 'Spazio',
      unitCost: 9.95,
      unitTrade: 12.00,
      unitRetail: 15.00,
      selection: 'Non-Selection',
      stockStatus: 'In Stock'
    },
    {
      id: 'I-4',
      qty: 17,
      type: 'DL-01A.2',
      code: 'LA.42059030',
      description: 'Lamp - Classic 230V GU10 5W 36° Clear',
      clientDescription: 'Lamp - Classic 230V GU10 5W 36° 3000K Clear',
      floor: 'NA',
      area: 'NA',
      dimming: 'Non-dim',
      brand: 'Spazio',
      supplier: 'Spazio',
      unitCost: 60.55,
      unitTrade: 80.00,
      unitRetail: 90.00,
      selection: 'Non-Selection',
      stockStatus: 'In Stock'
    }
  ], []);

  const activeOrder = orders.find(o => o.id === selectedOrderId);

  // Sync selected order contents to state
  useEffect(() => {
    if (activeOrder) {
      setActiveOrderItems(activeOrder.itemsList || DEFAULT_ORDER_ITEMS);
      setOrderDiscount(activeOrder.discount || 0);
    } else {
      setActiveOrderItems([]);
      setOrderDiscount(0);
    }
  }, [selectedOrderId, activeOrder, DEFAULT_ORDER_ITEMS]);

  // Form state for uploading a file specifically linked to a design fee
  const [dfFileForm, setDfFileForm] = useState({ name: '', category: 'Concept Sketch' });

  // Initialize selected design fee once project loads
  useEffect(() => {
    if (p && p.designFees && p.designFees.length > 0 && !selectedDesignFeeId) {
      setSelectedDesignFeeId(p.designFees[0].id);
    }
  }, [p, selectedDesignFeeId]);

  // Modals & Forms States
  const [showCreateDfModal, setShowCreateDfModal] = useState(false);
  const [newDfForm, setNewDfForm] = useState({ name: '', sqm: '', feeValue: '' });

  const [showCreateOrderModal, setShowCreateOrderModal] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({
    supplier: 'Modus Lighting',
    items: '',
    value: '',
    paid: '',
    status: 'Pending',
    eta: ''
  });

  const [showDocUploadModal, setShowDocUploadModal] = useState(false);
  const [targetDocStage, setTargetDocStage] = useState('Stage 1');
  const [docForm, setDocForm] = useState({ name: '', category: 'Design', visibility: 'Client visible' });
  const [showCreatePMModal, setShowCreatePMModal] = useState(false);
  const [newPMForm, setNewPMForm] = useState({ name: '', email: '', phone: '' });

  // Selected Design Fee detailed data
  const activeDesignFee = designFees.find(df => df.id === selectedDesignFeeId);

  // 1. LIVE CONSOLIDATED STATEMENTS (Calculated on-the-fly)
  const totalDesignVal = designFees.reduce((sum, d) => sum + (d.feeValue || 0), 0);
  const totalDesignPaid = designFees.reduce((sum, d) => sum + (d.paid || 0), 0);
  const totalDesignOutstanding = designFees.reduce((sum, d) => {
    const val = Number(d.feeValue) || 0;
    const paid = Number(d.paid) || 0;
    return sum + (Number(d.outstanding) > 0 ? Number(d.outstanding) : Math.max(0, val - paid));
  }, 0);

  // Sub-order functionality disabled pre-launch (underlying DB schema preserved)
  const isOrderSub = () => false;

  const masterOrders = useMemo(() => {
    const nonSubs = orders.filter(o => !isOrderSub(o));
    return nonSubs.length > 0 ? nonSubs : orders;
  }, [orders]);

  const [expandedMasterOrders, setExpandedMasterOrders] = useState(new Set());
  const [workflowAlertByPo, setWorkflowAlertByPo] = useState({});
  useEffect(() => {
    fetch(`${API_BASE}/api/order-workflow/summary`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d?.by_po) setWorkflowAlertByPo(d.by_po); })
      .catch(() => {});
  }, []);

  const toggleExpandMaster = (masterId, e) => {
    if (e) e.stopPropagation();
    setExpandedMasterOrders(prev => {
      const next = new Set(prev);
      if (next.has(masterId)) next.delete(masterId);
      else next.add(masterId);
      return next;
    });
  };

  const subOrdersByParent = useMemo(() => {
    const map = {};
    orders.forEach(ord => {
      if (isOrderSub(ord)) {
        const parentKey = ord.parent_po_number || ord.parentPoNumber || (String(ord.id).includes('-') ? String(ord.id).replace(/-\d{1,2}$/, '') : ord.id);
        if (!map[parentKey]) map[parentKey] = [];
        map[parentKey].push(ord);
      }
    });
    return map;
  }, [orders]);

  // Master orders sum prevents double counting child sub-orders
  const totalOrderVal = masterOrders.reduce((sum, o) => sum + (o.value || 0), 0);
  const totalOrderPaid = masterOrders.reduce((sum, o) => sum + (o.paid || 0), 0);
  const totalOrderOutstanding = masterOrders.reduce((sum, o) => {
    const val = Number(o.value) || 0;
    const paid = Number(o.paid) || 0;
    return sum + (Number(o.outstanding) > 0 ? Number(o.outstanding) : Math.max(0, val - paid));
  }, 0);

  // Combined totals
  const grandContractValue = totalDesignVal + totalOrderVal;
  const grandPaidValue = totalDesignPaid + totalOrderPaid;
  const grandOutstandingValue = Math.max(0, grandContractValue - grandPaidValue);

  // Deletion locks
  const hasDesignFees = designFees.length > 0;
  const hasOrders = orders.length > 0;
  const hasFiles = p?.designFees?.some(df => df.files && df.files.length > 0) || (Array.isArray(p?.files) && p.files.length > 0);
  const isLockedForDeletion = hasDesignFees || hasOrders || hasFiles;

  const handleDeleteProject = () => {
    if (!isAdmin) {
      alert("Admin Lock: Only administrators can delete projects.");
      return;
    }
    if (isLockedForDeletion) {
      alert("Deletion Blocked: This project contains active design fees, orders, or files and cannot be deleted.");
      return;
    }
    if (confirm("Are you sure you want to permanently delete this project?")) {
      deleteProject(id);
      alert("Project deleted successfully.");
      navigate('/projects');
    }
  };

  // Dynamic Blended Profit Margin (computed solely on the hardware/product orders, excluding design fees)
  // Dynamic Blended Profit Margin (computed solely on the hardware/product orders, excluding design fees)
  const blendedMargin = useMemo(() => {
    if (!p) return 18;
    if (masterOrders.length === 0) return p?.targetMargin || 18;
    
    const totalOrderVal = masterOrders.reduce((sum, o) => sum + (o.value || 0), 0);
    if (totalOrderVal === 0) return p?.targetMargin || 18;

    const orderCost = masterOrders.reduce((sum, o) => {
      // If we have actual itemized costValue, use it! Otherwise assume 20% margin (80% cost price)
      return sum + (o.costValue !== undefined ? o.costValue : (o.value * 0.8));
    }, 0);

    return Math.round(((totalOrderVal - orderCost) / totalOrderVal) * 100);
  }, [masterOrders, p?.targetMargin]);

  // Sync blended margin back to database store when calculated (skip on drafts or during active saves)
  useEffect(() => {
    if (p && !p.isDraft && !id.startsWith('new-project') && saveStatus !== 'saving' && !isSavingDraft && blendedMargin !== p?.actualMargin) {
      updateProject(id, 'actualMargin', blendedMargin);
    }
  }, [blendedMargin, p?.actualMargin, p?.isDraft, id, saveStatus, isSavingDraft]);

  // Sync dynamic summarized project status based on orders (skip on drafts or during active saves)
  useEffect(() => {
    if (!p || p.isDraft || id.startsWith('new-project') || saveStatus === 'saving' || isSavingDraft) return;

    let computedStatus = 'Pending';
    if (orders.length > 0) {
      const statuses = orders.map(o => (o.status || 'Pending').trim().toLowerCase());
      const allCancelled = statuses.every(s => s === 'cancelled');
      const allComplete = statuses.every(s => s === 'complete');
      const allDraft = statuses.every(s => s === 'draft');
      const hasOngoing = statuses.some(s => s === 'ongoing' || s === 'processing' || s === 'complete');

      if (allCancelled) {
        computedStatus = 'Cancelled';
      } else if (allComplete) {
        computedStatus = 'Complete';
      } else if (hasOngoing) {
        computedStatus = 'Ongoing';
      } else if (allDraft) {
        computedStatus = 'Draft';
      } else {
        computedStatus = 'Pending';
      }
    }

    if (p?.status !== computedStatus) {
      updateProject(id, 'status', computedStatus);
    }
  }, [id, p?.status, p?.isDraft, orders, saveStatus, isSavingDraft]);

  if (!p) {
    if (isStoreLoading) {
      return (
        <div style={{ height: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <OneToOneLoader size="xl" text="Loading project details..." />
        </div>
      );
    }
    if (isSavingDraft) {
      return (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Finalizing & Creating Project...
          </div>
          <p style={{ fontSize: '13px' }}>
            Saving project details to database and transitioning...
          </p>
        </div>
      );
    }
    if (id === '[object Promise]' || id === 'undefined' || !id) {
      setTimeout(() => navigate('/projects'), 50);
      return <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>Redirecting to Projects...</div>;
    }
    return (
      <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
        <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
          Project Not Found
        </div>
        <p style={{ fontSize: '13px', marginBottom: '20px' }}>
          The requested project "{id}" could not be found.
        </p>
        <button 
          className="btn btn-primary" 
          onClick={() => navigate('/projects')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={16} /> Back to Project List
        </button>
      </div>
    );
  }

  // Create new Design Fee Sub-project
  const handleCreateDesignFee = (e) => {
    e.preventDefault();
    if (!newDfForm.name) return;

    const newFeeVal = 0; // Costing sheets will determine feeValue on Save & Sync!
    const newFee = {
      id: `DF-${id.toUpperCase()}-${Date.now().toString().slice(-4)}`,
      name: newDfForm.name,
      sqm: Number(newDfForm.sqm) || 995,
      feeValue: newFeeVal,
      paid: 0,
      outstanding: newFeeVal,
      margin: p.targetMargin || 39,
      status: 'Draft',
      proposalPdf: '',
      files: [] // Initialize with empty files array!
    };

    const updatedFees = [...designFees, newFee];
    updateProject(id, 'designFees', updatedFees);
    setSelectedDesignFeeId(newFee.id);
    setShowCreateDfModal(false);
    setNewDfForm({ name: '', sqm: '', feeValue: '' });
  };

  // Add document/file specifically linked to the active design fee sub-project
  const handleAddFileToDesignFee = (fileName, category) => {
    if (!fileName || !selectedDesignFeeId) return;
    const newFileObj = {
      id: `F-DF-${Date.now().toString().slice(-4)}`,
      name: fileName.trim(),
      category: category || 'Concept Sketch',
      date: new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }),
      size: `${(Math.random() * 8 + 1).toFixed(1)} MB`
    };
    
    const updatedFees = designFees.map(df => {
      if (df.id === selectedDesignFeeId) {
        return {
          ...df,
          files: [...(df.files || []), newFileObj]
        };
      }
      return df;
    });
    
    updateProject(id, 'designFees', updatedFees);
  };

  // Delete file/document from the active design fee sub-project
  const handleRemoveFileFromDesignFee = (fileId) => {
    if (!selectedDesignFeeId) return;
    
    const updatedFees = designFees.map(df => {
      if (df.id === selectedDesignFeeId) {
        return {
          ...df,
          files: (df.files || []).filter(f => f.id !== fileId)
        };
      }
      return df;
    });
    
    updateProject(id, 'designFees', updatedFees);
  };

  // Sync calculations from active DesignFeeBuilder cost calculator
  const handleUpdateActiveDesignFee = ({ feeValue, deposit, fittings, livingArea, landscapeArea, sigConsult }) => {
    if (!selectedDesignFeeId) return;

    const proposalDocName = `DFP-${id.toUpperCase()}-${activeDesignFee.name.toLowerCase().replace(/\s+/g, '-')}.pdf`;

    const updatedFees = designFees.map(df => {
      if (df.id === selectedDesignFeeId) {
        return {
          ...df,
          feeValue: feeValue,
          sqm: livingArea || df.sqm,
          outstanding: Math.max(0, feeValue - (df.paid || 0)),
          proposalPdf: proposalDocName,
          margin: sigConsult ? 22 : (p.targetMargin || 39),
          status: 'Approved'
        };
      }
      return df;
    });

    updateProject(id, 'designFees', updatedFees);
    alert(`Sub-project Costing synced!\n- Design Fee "${activeDesignFee.name}" updated successfully.\n- Saved proposal file: "${proposalDocName}".`);
  };

  // Create new Product Order
  const handleCreateProductOrder = async () => {
    const newOrderId = `PO-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
    const contact = (contacts || []).find(c => c.name === p.client || c.company === p.client) || {};
    const newOrder = {
      id: newOrderId,
      supplier: 'Made by 1-to-1',
      items: 0,
      value: 0,
      paid: 0,
      outstanding: 0,
      status: 'Pending',
      eta: '—',
      client: p.client || '',
      client_name: p.client || '',
      clientCompany: contact.company || p.client || '',
      client_company: contact.company || p.client || '',
      clientContact: contact.name || p.client || '',
      client_contact: contact.name || p.client || '',
      clientPhone: contact.phone || '',
      client_phone: contact.phone || '',
      clientEmail: contact.email || '',
      client_email: contact.email || '',
      itemsList: []
    };

    const updatedOrders = [...orders, newOrder];
    await updateProject(id, 'orders', updatedOrders);
    navigate('/orders', { state: { projectKey: p.key || id, openOrderId: newOrderId } });
  };

  // Update a single cell in the active order spreadsheet state
  const handleUpdateSpreadsheetCell = (rowId, field, val) => {
    let finalVal = val;
    if (['qty', 'unitCost', 'unitTrade', 'unitRetail'].includes(field)) {
      finalVal = val === '' ? '' : Number(val) || 0;
    }
    setActiveOrderItems(prev => prev.map(item => {
      if (item.id === rowId) {
        return { ...item, [field]: finalVal };
      }
      return item;
    }));
  };

  // Add a new blank row to the spreadsheet spec sheet
  const handleAddSpreadsheetRow = () => {
    const newRow = {
      id: `I-NEW-${Date.now()}`,
      qty: 1,
      type: 'NEW-FIXTURE',
      code: '',
      description: 'New lighting fixture line item',
      clientDescription: 'New lighting fixture line item',
      floor: 'Ground',
      area: 'Area',
      dimming: 'Non-dim',
      brand: 'Standard',
      supplier: 'Standard',
      unitCost: 0,
      unitTrade: 0,
      unitRetail: 0,
      selection: 'Selection',
      stockStatus: 'Ordered'
    };
    setActiveOrderItems(prev => [...prev, newRow]);
  };

  // Duplicate an existing spreadsheet row
  const handleDuplicateSpreadsheetRow = (row) => {
    const duplicatedRow = {
      ...row,
      id: `I-DUP-${Date.now()}`,
      code: row.code ? `${row.code} (Copy)` : ''
    };
    setActiveOrderItems(prev => [...prev, duplicatedRow]);
  };

  // Delete a row from the spreadsheet spec sheet
  const handleDeleteSpreadsheetRow = (rowId) => {
    setActiveOrderItems(prev => prev.filter(item => item.id !== rowId));
  };

  // Save the entire spec sheet back to the project order context
  const handleSaveOrderSpreadsheet = () => {
    if (!selectedOrderId) return;
    
    // Sum retail ex VAT and cost ex VAT
    const rawRetailTotal = activeOrderItems.reduce((sum, item) => sum + ((Number(item.qty) || 0) * (Number(item.unitRetail) || 0)), 0);
    const totalCostTotal = activeOrderItems.reduce((sum, item) => sum + ((Number(item.qty) || 0) * (Number(item.unitCost) || 0)), 0);
    
    // Apply discount
    const discountedValue = Math.max(0, rawRetailTotal * (1 - (Number(orderDiscount) || 0) / 100));
    
    const updatedOrders = orders.map(o => {
      if (o.id === selectedOrderId) {
        return {
          ...o,
          items: activeOrderItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0),
          value: roundCents(discountedValue),
          outstanding: Math.max(0, roundCents(discountedValue) - (o.paid || 0)),
          itemsList: activeOrderItems,
          discount: Number(orderDiscount) || 0,
          costValue: roundCents(totalCostTotal)
        };
      }
      return o;
    });

    updateProject(id, 'orders', updatedOrders);
    setSelectedOrderId(null);
    alert(`Order Spreadsheet Brain Synced!\n- Billed Value: R ${formatNum2(discountedValue)}\n- Total Cost: R ${formatNum2(totalCostTotal)}\n- Recalculated dynamic project blended margins.`);
  };

  // Toggle order status directly from Summary/Statement
  const handleUpdateOrderStatus = (orderId, newStatus) => {
    const updatedOrders = orders.map(o => {
      if (o.id === orderId) {
        return { ...o, status: newStatus };
      }
      return o;
    });
    updateProject(id, 'orders', updatedOrders);
  };

  // Toggle order payment updates
  const handleUpdateOrderPaid = (orderId, newPaidValue) => {
    const updatedOrders = orders.map(o => {
      if (o.id === orderId) {
        const val = o.value || 0;
        return { ...o, paid: newPaidValue, outstanding: Math.max(0, val - newPaidValue) };
      }
      return o;
    });
    updateProject(id, 'orders', updatedOrders);
  };

  // Context-specific sidebar philosophy details
  const sidebarAdvice = PHI_ADVISORIES[activeTab] || PHI_ADVISORIES.overview;

  if (isMobile) {
    return (
      <div className="animation-fade-in" style={{ width: '100%', maxWidth: '100%' }}>
        <MobileProjectDetailView project={p} onBack={() => navigate('/projects')} />
      </div>
    );
  }

  return (
    <div className="animation-fade-in" style={{ width: '100%', maxWidth: '1600px', margin: '0 auto', padding: '0 4px' }}>
      
      <button className="back-btn" onClick={() => navigate('/projects')} style={{ marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
        <ArrowLeft size={14} /> Back to Projects Directory
      </button>

      {/* Hero Header Card */}
      {/* Hero Header Card */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '20px 24px',
        marginBottom: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
        display: 'grid',
        gridTemplateColumns: '1.4fr 1.3fr',
        gap: '24px',
        alignItems: 'center'
      }}>
        {/* Left side: Project Info, Client, PM, badges */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}>
              {p.name || 'Untitled Project'}
            </span>
            <span style={{ 
              fontSize: '11px', 
              padding: '2px 8px', 
              fontWeight: 600, 
              borderRadius: '6px',
              background: p.status === 'Complete' ? '#f1f5f9' : p.status === 'Ongoing' ? '#f8fafc' : '#fef3c7',
              color: p.status === 'Complete' ? '#0f172a' : p.status === 'Ongoing' ? '#0f172a' : '#b45309',
              border: '1px solid #e2e8f0'
            }}>
              {p.status}
            </span>
            <span style={{ 
              fontSize: '11px', 
              padding: '2px 8px', 
              fontWeight: 600, 
              borderRadius: '6px',
              background: '#f1f5f9',
              color: '#475569',
              border: '1px solid #e2e8f0'
            }}>
              {p.stage || 'Stage 1'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div 
              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#64748b', cursor: p.client && p.client !== '—' ? 'pointer' : 'default' }}
              onClick={() => {
                if (p.client && p.client !== '—') {
                  navigate('/crm', { state: { selectedClientName: p.client } });
                }
              }}
              title={p.client && p.client !== '—' ? `Open ${p.client} in CRM` : ''}
            >
              <User size={13} style={{ color: '#64748b' }} />
              <span>Client: <strong style={{ color: '#0f172a' }}>{p.client || '—'}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#64748b' }}>
              <Users size={13} style={{ color: '#64748b' }} />
              <span>PM: <strong style={{ color: '#0f172a' }}>{p.pm}</strong></span>
            </div>
            {p.sqm && p.sqm !== '—' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#64748b' }}>
                <Award size={13} style={{ color: '#64748b' }} />
                <span>Scope: <strong style={{ color: '#0f172a' }}>{p.sqm} m²</strong></span>
              </div>
            )}
          </div>
        </div>

        {/* Right side: Vitals Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px', background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
          <div style={{ textAlign: 'center', borderRight: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Status</span>
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#0f172a', display: 'block', marginTop: '2px' }}>{p.status}</span>
          </div>
          <div style={{ textAlign: 'center', borderRight: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Orders</span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>{orders.length}</span>
          </div>
          <div style={{ textAlign: 'center', borderRight: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Value</span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>R {formatNum2(grandContractValue)}</span>
          </div>
          <div style={{ textAlign: 'center', borderRight: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Paid</span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>R {formatNum2(grandPaidValue)}</span>
          </div>
          <div style={{ textAlign: 'center', borderRight: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Balance</span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: grandOutstandingValue > 0 ? '#b45309' : '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>
              R {formatNum2(grandOutstandingValue)}
            </span>
          </div>
          <div style={{ textAlign: 'center' }}>
            <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Margin</span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>
              {p.isDraft || orders.length === 0 ? '—' : `${blendedMargin}%`}
            </span>
          </div>
        </div>
      </div>
      {/* Segmented Tab Navigation Switcher */}
      <div style={{
        display: 'flex',
        background: '#f8fafc',
        padding: '3px',
        borderRadius: '10px',
        border: '1px solid #e2e8f0',
        marginBottom: '20px',
        gap: '4px'
      }}>
        {[
          { id: 'overview', label: '1. Overview (Project Info)', icon: <ClipboardList size={14} />, disabled: false },
          { id: 'design', label: '2. Design Section (Sub-fees)', icon: <Award size={14} />, disabled: p.isDraft },
          { id: 'orders', label: '3. Orders Section', icon: <ShoppingBag size={14} />, disabled: p.isDraft },
          { id: 'summary', label: '4. Summary (Statement Overview)', icon: <Layers size={14} />, disabled: p.isDraft },
          { id: 'documents', label: '5. Documents (G-Drive Portal)', icon: <Folder size={14} />, disabled: p.isDraft },
          { id: 'tickets', label: '6. Tickets & Snags', icon: <Ticket size={14} />, disabled: p.isDraft },
          { id: 'payments', label: 'Payments Ledger', icon: <Wallet size={14} />, disabled: p.isDraft }
        ].map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && setActiveTab(tab.id)}
              disabled={tab.disabled}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '8px 12px',
                fontSize: '12px',
                cursor: tab.disabled ? 'not-allowed' : 'pointer',
                color: tab.disabled ? '#94a3b8' : isActive ? '#ffffff' : '#64748b',
                opacity: tab.disabled ? 0.4 : 1,
                border: 'none',
                borderRadius: '6px',
                background: isActive ? '#0f172a' : 'transparent',
                boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                fontFamily: 'inherit',
                fontWeight: 600,
                transition: 'all 0.15s ease'
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
      {/* Main Active Tab Workspace Card Container */}
      <div className="card" style={{ border: '1.5px solid var(--border)', boxShadow: '0 4px 20px rgba(0,0,0,0.01)', background: 'var(--bg-primary)', overflow: 'visible' }}>
        <div className="card-body" style={{ padding: '24px' }}>
          
          {/* SECTION 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <ProjectOverviewTab
          blendedMargin={blendedMargin}
          computedProgress={computedProgress}
          computedStage={computedStage}
          contacts={contacts}
          grandContractValue={grandContractValue}
          handleDeleteProject={handleDeleteProject}
          handleSaveOverview={handleSaveOverview}
          id={id}
          isLockedForDeletion={isLockedForDeletion}
          isSavingDraft={isSavingDraft}
          overviewForm={overviewForm}
          p={p}
          projectManagers={projectManagers}
          saveStatus={saveStatus}
          setOverviewForm={setOverviewForm}
          setShowCreatePMModal={setShowCreatePMModal}
          uniqueContacts={uniqueContacts}
        />
      )}
            {/* SECTION 2: DESIGN SECTION (Mirror of standalone DesignPage) */}
      {activeTab === 'design' && (
        <ProjectDesignTab
          designFees={designFees}
          designWidths={designWidths}
          isAdmin={isAdmin}
          navigate={navigate}
          onDesignResizeStart={onDesignResizeStart}
          p={p}
          setLinkClient={setLinkClient}
          setLinkModalItem={setLinkModalItem}
          setLinkProjectKey={setLinkProjectKey}
          setShowCreateDfModal={setShowCreateDfModal}
        />
      )}
 
             {/* SECTION 3: ORDERS SECTION (Shortcut to Dedicated Workspace) */}
             {activeTab === 'orders' && (
               <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                 {/* PROJECT ORDERS SUMMARY VITALS CARD */}
                 <div className="card" style={{ border: '1.5px solid var(--border)' }}>
                   <div className="card-body" style={{ padding: '20px' }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                       <h3 style={{ margin: 0, fontSize: '15px', color: 'white', fontWeight: 600 }}>
                         Active Quotations & BOQs for {p.name}
                       </h3>
                       <button className="btn btn-primary btn-sm" onClick={handleCreateProductOrder} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                         <Plus size={14} /> Create Order
                       </button>
                     </div>
 
                     {orders.length === 0 ? (
                       <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-tertiary)' }}>
                         No orders or quotations have been created for this project yet. Click above to get started.
                       </div>
                     ) : (
                       <div style={{ overflowX: 'auto' }}>
                         <table className="table" style={{ margin: 0, tableLayout: 'fixed', width: '100%', fontSize: '12.5px' }}>
                           <thead>
                             <tr>
                               <th style={{ width: ordersWidths.ref, position: 'relative' }}>
                                 Order ID
                                 <div className="resize-handle" onMouseDown={e => onOrdersResizeStart('ref', e)} />
                               </th>
                               <th style={{ width: ordersWidths.name, position: 'relative' }}>
                                 Order Name
                                 <div className="resize-handle" onMouseDown={e => onOrdersResizeStart('name', e)} />
                               </th>
                               <th style={{ width: ordersWidths.project, position: 'relative' }}>
                                 Linked Project
                                 <div className="resize-handle" onMouseDown={e => onOrdersResizeStart('project', e)} />
                               </th>
                               <th style={{ width: ordersWidths.client, position: 'relative' }}>
                                 Client
                                 <div className="resize-handle" onMouseDown={e => onOrdersResizeStart('client', e)} />
                               </th>
                               <th style={{ width: ordersWidths.pm, position: 'relative' }}>
                                 Project Manager
                                 <div className="resize-handle" onMouseDown={e => onOrdersResizeStart('pm', e)} />
                               </th>
                               <th style={{ width: ordersWidths.margin, position: 'relative' }}>
                                 Order Margin
                                 <div className="resize-handle" onMouseDown={e => onOrdersResizeStart('margin', e)} />
                               </th>
                               <th style={{ width: ordersWidths.value, position: 'relative' }}>
                                 Order Value
                                 <div className="resize-handle" onMouseDown={e => onOrdersResizeStart('value', e)} />
                               </th>
                               <th style={{ width: ordersWidths.paid, position: 'relative' }}>
                                 Amount Paid
                                 <div className="resize-handle" onMouseDown={e => onOrdersResizeStart('paid', e)} />
                               </th>
                               <th style={{ width: ordersWidths.outstanding, position: 'relative' }}>
                                 Balance Outstanding
                                 <div className="resize-handle" onMouseDown={e => onOrdersResizeStart('outstanding', e)} />
                               </th>
                               <th style={{ width: ordersWidths.status, position: 'relative' }}>
                                 Order Status
                               </th>
                               <th style={{ width: ordersWidths.paymentStatus, position: 'relative' }}>
                                 Payment Status
                               </th>
                               <th style={{ position: 'relative', whiteSpace: 'nowrap' }}>
                                 Process Stage
                               </th>
                             </tr>
                           </thead>
                           <tbody>
                             {masterOrders.map(o => {
                               const cost = o.costValue || 0;
                               const retail = o.value || 0;
                               const paidVal = o.paid || 0;
                               const outVal = Number(o.outstanding) > 0 ? Number(o.outstanding) : Math.max(0, retail - paidVal);
                               const margin = retail > 0 ? Math.round(((retail - cost) / retail) * 100) : 0;
                               const isLowMargin = margin < (p.targetMargin || 39);
                               const childSubs = subOrdersByParent[o.id] || subOrdersByParent[o.po_number] || [];
                               const hasChildSubs = childSubs.length > 0;
                               const isExpanded = expandedMasterOrders.has(o.id);

                               return (
                                 <React.Fragment key={o.id}>
                                   <tr style={{ background: hasChildSubs ? 'rgba(59, 130, 246, 0.02)' : 'transparent' }}>
                                     <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                                       <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                         {hasChildSubs && (
                                           <button
                                             type="button"
                                             className="btn btn-ghost btn-sm"
                                             style={{ padding: 0, height: '20px', width: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: isExpanded ? 'var(--text-primary)' : 'var(--text-tertiary)', background: 'transparent' }}
                                             onClick={(e) => toggleExpandMaster(o.id, e)}
                                             title={isExpanded ? "Collapse Sub-Orders" : `Expand ${childSubs.length} Sub-Orders`}
                                           >
                                             <ChevronRight size={12} style={{ transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s ease' }} />
                                           </button>
                                         )}
                                         <button 
                                           className="btn-link"
                                           style={{ 
                                             background: 'none', 
                                             border: 'none', 
                                             padding: 0, 
                                             fontFamily: 'inherit', 
                                             fontWeight: 'inherit', 
                                             color: 'var(--text-info)', 
                                             cursor: 'pointer',
                                             textDecoration: 'underline'
                                           }}
                                           onClick={() => navigate('/orders', { state: { projectKey: p.key, openOrderId: o.id } })}
                                         >
                                           {o.id}
                                         </button>
                                         {hasChildSubs && (
                                           <span style={{ fontSize: '9.5px', padding: '1px 6px', borderRadius: '3px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                                             Master · {childSubs.length} {childSubs.length === 1 ? 'Phase' : 'Phases'}
                                           </span>
                                         )}
                                         {isAdmin && (
                                           <button
                                             className="btn btn-ghost btn-sm"
                                             style={{ padding: '2px 4px', height: '20px', border: '1px solid var(--border)', fontSize: '9px', display: 'inline-flex', alignItems: 'center', gap: '2px', background: 'var(--bg-secondary)' }}
                                             title="Link / Shift Project or Client"
                                             onClick={(e) => {
                                               e.stopPropagation();
                                               setLinkModalItem(o);
                                               setLinkClient(o.projectClient || o.clientContact || '');
                                               setLinkProjectKey(o.projectKey || '');
                                             }}
                                           >
                                             <Layers size={10} /> Link
                                           </button>
                                         )}
                                       </div>
                                     </td>
                                     <td style={{ fontWeight: 600 }}>{o.quote_name || 'General Spec'}</td>
                                     <td style={{ fontWeight: 600, color: 'var(--text-info)', cursor: 'pointer', textDecoration: 'underline' }} onClick={(e) => { e.stopPropagation(); navigate(`/projects/${o.projectKey || p.key}`); }}>{o.projectName || p.name}</td>
                                     <td style={{ color: 'var(--text-info)', cursor: 'pointer', textDecoration: 'underline' }} onClick={(e) => { e.stopPropagation(); navigate('/crm', { state: { selectedClientName: (o.projectClient || p.client) } }); }}>{(o.projectClient || p.client) || '—'}</td>
                                     <td style={{ color: 'var(--text-secondary)' }}>{o.projectPm || p.pm || '—'}</td>
                                     <td style={{ fontWeight: 700, color: isLowMargin ? 'var(--text-danger)' : 'var(--text-success)' }}>
                                       {margin}% {isLowMargin && <AlertTriangle size={12} style={{ display: 'inline', marginLeft: '3px' }} />}
                                     </td>
                                     <td style={{ fontWeight: 600 }}>R {formatNum2(retail)}</td>
                                     <td>R {formatNum2(paidVal)}</td>
                                     <td style={{ color: outVal > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontWeight: 600 }}>
                                       R {formatNum2(outVal)}
                                     </td>
                                     <td>
                                       <span className={`badge ${o.status === 'Complete' ? 'b-success' : o.status === 'Ongoing' || o.status === 'Processing' ? 'b-info' : o.status === 'Pending' ? 'b-warning' : 'b-default'}`}>
                                         {o.status}
                                       </span>
                                     </td>
                                     <td>
                                       <span className={`badge ${
                                         o.paymentStatus === 'Fully Paid' ? 'b-success' : o.paymentStatus === 'Partially Paid' ? 'b-warning' : 'b-danger'
                                       }`}>{o.paymentStatus}</span>
                                     </td>
                                     <td>
                                       {(() => {
                                         const st = computeOrderStageInfo(o, workflowAlertByPo);
                                         return (
                                           <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
                                             <span style={{
                                               fontSize: '10.5px', fontWeight: 700, padding: '2px 7px', borderRadius: '999px',
                                               background: st.bg, color: st.color, whiteSpace: 'nowrap'
                                             }}>
                                               {st.short}
                                             </span>
                                             {st.alert && (
                                               <span
                                                 title={st.alert.latest_reason || 'Open Send-Back / Alert'}
                                                 style={{
                                                   fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px',
                                                   background: st.alert.latest_type === 'SPEC_CHANGE_ALERT' ? '#fef2f2' : '#fffbeb',
                                                   color: st.alert.latest_type === 'SPEC_CHANGE_ALERT' ? '#b91c1c' : '#b45309',
                                                   border: st.alert.latest_type === 'SPEC_CHANGE_ALERT' ? '1px solid #fecaca' : '1px solid #fde68a',
                                                   whiteSpace: 'nowrap'
                                                 }}
                                               >
                                                 ↩ {st.alert.departments?.join(', ') || 'Alert'} ({st.alert.open_count})
                                               </span>
                                             )}
                                           </div>
                                         );
                                       })()}
                                     </td>
                                   </tr>
                                   {hasChildSubs && isExpanded && childSubs.map(sub => {
                                     const subCost = sub.costValue || 0;
                                     const subRetail = sub.value || 0;
                                     const subPaid = sub.paid || 0;
                                     const subOut = Number(sub.outstanding) > 0 ? Number(sub.outstanding) : Math.max(0, subRetail - subPaid);
                                     const subMargin = subRetail > 0 ? Math.round(((subRetail - subCost) / subRetail) * 100) : 0;
                                     return (
                                       <tr key={sub.id} style={{ background: 'rgba(255, 255, 255, 0.015)' }}>
                                         <td style={{ fontFamily: 'monospace', fontWeight: 600, paddingLeft: '28px' }}>
                                           <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                             <span style={{ color: 'var(--text-tertiary)', fontSize: '11px', userSelect: 'none' }}>↳</span>
                                             <button 
                                               className="btn-link"
                                               style={{ 
                                                 background: 'none', 
                                                 border: 'none', 
                                                 padding: 0, 
                                                 fontFamily: 'inherit', 
                                                 fontWeight: 'inherit', 
                                                 color: 'var(--text-secondary)', 
                                                 cursor: 'pointer',
                                                 textDecoration: 'underline'
                                               }}
                                               onClick={() => navigate('/orders', { state: { projectKey: p.key, openOrderId: sub.id } })}
                                             >
                                               {sub.id}
                                             </button>
                                             <span className="badge" style={{ fontSize: '9px', padding: '1px 5px', background: 'rgba(139, 92, 246, 0.15)', color: 'var(--text-secondary)', fontWeight: 700, borderRadius: '4px' }}>
                                               {sub.phase_name || sub.phaseName || `Phase ${sub.sub_order_index || 1}`}
                                             </span>
                                           </div>
                                         </td>
                                         <td style={{ fontWeight: 600 }}>{sub.quote_name || 'Phase Scope'}</td>
                                         <td style={{ color: 'var(--text-secondary)' }}>{sub.projectName || p.name}</td>
                                         <td style={{ color: 'var(--text-secondary)' }}>{(sub.projectClient || p.client) || '—'}</td>
                                         <td style={{ color: 'var(--text-secondary)' }}>{sub.projectPm || p.pm || '—'}</td>
                                         <td style={{ fontWeight: 700, color: subMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)' }}>
                                           {subMargin}%
                                         </td>
                                         <td style={{ fontWeight: 600 }}>R {formatNum2(subRetail)}</td>
                                         <td>R {formatNum2(subPaid)}</td>
                                         <td style={{ color: subOut > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontWeight: 600 }}>
                                           R {formatNum2(subOut)}
                                         </td>
                                         <td>
                                           <span className={`badge ${sub.status === 'Complete' ? 'b-success' : sub.status === 'Ongoing' || sub.status === 'Processing' ? 'b-info' : sub.status === 'Pending' ? 'b-warning' : 'b-default'}`}>
                                             {sub.status || 'Draft'}
                                           </span>
                                         </td>
                                         <td>
                                           <span className={`badge ${
                                             sub.paymentStatus === 'Fully Paid' ? 'b-success' : sub.paymentStatus === 'Partially Paid' ? 'b-warning' : 'b-danger'
                                           }`}>{sub.paymentStatus || 'Unpaid'}</span>
                                         </td>
                                       </tr>
                                     );
                                   })}
                                 </React.Fragment>
                               );
                             })}
                           </tbody>
                           <tfoot>
                             <tr style={{ background: 'var(--bg-secondary)', borderTop: '2px solid var(--border)', fontWeight: 700, fontSize: '12px' }}>
                               <td colSpan={6} style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '11px' }}>
                                 TOTAL ({masterOrders.length} {masterOrders.length === 1 ? 'Master Order' : 'Master Orders'}{orders.length > masterOrders.length ? ` • ${orders.length - masterOrders.length} Phases` : ''})
                               </td>
                               <td style={{ color: 'var(--text-primary)' }}>R {formatNum2(totalOrderVal)}</td>
                               <td style={{ color: 'var(--text-success)' }}>R {formatNum2(totalOrderPaid)}</td>
                               <td style={{ color: totalOrderOutstanding > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)' }}>R {formatNum2(totalOrderOutstanding)}</td>
                               <td colSpan={2} />
                             </tr>
                           </tfoot>
                         </table>
                       </div>
                     )}
                   </div>
                 </div>
               </div>
             )}

            {/* SECTION: PAYMENTS LEDGER (Project-wide payments consolidation) */}
      {activeTab === 'payments' && (
        <ProjectPaymentsTab
          grandContractValue={grandContractValue}
          grandPaidValue={grandPaidValue}
          id={id}
          navigate={navigate}
          orders={orders}
          p={p}
          totalDesignPaid={totalDesignPaid}
          totalDesignVal={totalDesignVal}
          totalOrderPaid={totalOrderPaid}
          totalOrderVal={totalOrderVal}
        />
      )}

            {/* SECTION 4: SUMMARY (Statement Overview Balance Sheet) */}
      {activeTab === 'summary' && (
        <ProjectSummaryTab
          blendedMargin={blendedMargin}
          designFees={designFees}
          grandContractValue={grandContractValue}
          grandOutstandingValue={grandOutstandingValue}
          grandPaidValue={grandPaidValue}
          id={id}
          navigate={navigate}
          orders={orders}
          p={p}
          totalDesignPaid={totalDesignPaid}
          totalDesignVal={totalDesignVal}
          totalOrderPaid={totalOrderPaid}
          totalOrderVal={totalOrderVal}
        />
      )}

            {/* SECTION 5: DOCUMENTS (G-Drive Portal) */}
            {activeTab === 'documents' && (
              <div className="animation-fade-in" style={{ padding: '8px 4px' }}>
                <DriveFileExplorer 
                  projectId={p?.id || id}
                  projectName={p?.name || ''}
                  clientName={p?.client_name || p?.client || ''}
                />
              </div>
            )}

            {/* SECTION 6: TICKETS & SNAG LIST */}
            {activeTab === 'tickets' && (
              <div className="animation-fade-in" style={{ padding: '16px 10px' }}>
                <TicketLoggerPage
                  initialProjectId={p?.id || id}
                  initialProjectName={p?.name || ''}
                  embedded={true}
                />
              </div>
            )}

        </div>
      </div>

      {/* CREATE DESIGN FEE MODAL */}
      {showCreateDfModal && (
        <ProjectCreateDfModal
          handleCreateDesignFee={handleCreateDesignFee}
          newDfForm={newDfForm}
          setNewDfForm={setNewDfForm}
          setShowCreateDfModal={setShowCreateDfModal}
        />
      )}

      {/* CREATE PRODUCT ORDER MODAL */}
      {showCreateOrderModal && (
        <ProjectCreateOrderModal
          handleCreateProductOrder={handleCreateProductOrder}
          newOrderForm={newOrderForm}
          setNewOrderForm={setNewOrderForm}
          setShowCreateOrderModal={setShowCreateOrderModal}
        />
      )}

      {/* LINK/UNLINK SHIFT PROJECT OR CLIENT MODAL */}
      {linkModalItem && (
        <ProjectLinkModal
          contacts={contacts}
          linkClient={linkClient}
          linkModalItem={linkModalItem}
          linkProjectKey={linkProjectKey}
          moveDesignFee={moveDesignFee}
          moveOrder={moveOrder}
          orders={orders}
          p={p}
          projects={projects}
          setLinkClient={setLinkClient}
          setLinkModalItem={setLinkModalItem}
          setLinkProjectKey={setLinkProjectKey}
          uniqueContacts={uniqueContacts}
        />
      )}

      {/* CREATE PROJECT MANAGER MODAL */}
      {showCreatePMModal && (
        <ProjectCreatePmModal
          id={id}
          newPMForm={newPMForm}
          setNewPMForm={setNewPMForm}
          setProjectManagers={setProjectManagers}
          setShowCreatePMModal={setShowCreatePMModal}
          updateProject={updateProject}
        />
      )}

    </div>
  );
}
