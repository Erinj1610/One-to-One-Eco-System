import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { useStore } from '../context/StoreContext';
import { API_BASE } from '../api_config';
import { formatZAR } from '../utils/currency';
import WeeklyReportsWorkspace from '../components/reports/WeeklyReportsWorkspace';
import { 
  TrendingUp, TrendingDown, DollarSign, Package, AlertCircle, 
  CheckCircle, FileText, BarChart2, Plus, ArrowUpRight, ArrowDownRight, Settings,
  ChevronDown, ChevronUp, ChevronLeft, ChevronRight, X, FolderOpen, Calendar, ShieldCheck, Save, Users, Edit3, Trash2,
  ArrowUpDown, ArrowUp, ArrowDown, Download, FileSpreadsheet, Layers
} from 'lucide-react';
import ReportsSalesKpiTab from '../components/reports/ReportsSalesKpiTab';
import ReportsBudgetManagerTab from '../components/reports/ReportsBudgetManagerTab';
import ReportsDrilldownModal from '../components/reports/ReportsDrilldownModal';

const MONTHS_LIST = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// Baseline fallback config if database settings are empty
const DEFAULT_BUDGETS_CONFIG = {
  "2026-2027": {
    divisions: [
      'MODUS PROFESSIONAL ( Ryan )',
      'MOOD STORES',
      'MODUS PROJECTS ( Dani )',
      'PROJECTS (Dani own)',
      'MODUS SIGNATURE ( Thando )',
      'MADE ( Jon-Peer)',
      'LUXELINE',
      'INTERNAL - Office',
      'UNALLOCATED / UNASSIGNED'
    ],
    budgetsKPI1: {
      'MODUS PROFESSIONAL ( Ryan )': [1020000, 1020000, 1020000, 1020000, 1020000, 1020000, 1020000, 1020000, 1020000, 1020000, 1020000, 1020000],
      'MOOD STORES': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      'MODUS PROJECTS ( Dani )': [1200000, 1200000, 1200000, 1200000, 1200000, 1200000, 1200000, 1200000, 1200000, 1200000, 1200000, 1200000],
      'PROJECTS (Dani own)': [400000, 400000, 400000, 400000, 400000, 400000, 400000, 400000, 400000, 400000, 400000, 400000],
      'MODUS SIGNATURE ( Thando )': [37500, 37500, 37500, 37500, 37500, 37500, 37500, 37500, 37500, 37500, 37500, 37500],
      'MADE ( Jon-Peer)': [120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000],
      'LUXELINE': [120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000, 120000],
      'INTERNAL - Office': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      'UNALLOCATED / UNASSIGNED': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    },
    targetsKPI2: {
      'MODUS PROFESSIONAL ( Ryan )': 3400381.18,
      'MOOD STORES': 0.00,
      'MODUS PROJECTS ( Dani )': 3155386.31,
      'PROJECTS (Dani own)': 2641586.56,
      'MODUS SIGNATURE ( Thando )': 0.00,
      'MADE ( Jon-Peer)': 2832.66,
      'LUXELINE': 400000.00,
      'INTERNAL - Office': 76269.45
    },
    targetsKPI3: {
      'MODUS PROFESSIONAL ( Ryan )': 3031966.55,
      'MOOD STORES': 0.00,
      'MODUS PROJECTS ( Dani )': 1823997.81,
      'PROJECTS (Dani own)': 2567090.19,
      'MODUS SIGNATURE ( Thando )': -1176583.38,
      'MADE ( Jon-Peer)': -413834.01,
      'LUXELINE': 400000.00,
      'INTERNAL - Office': 76269.45
    },
    budgetsKPI4: {
      'MODUS PROFESSIONAL ( Ryan )': 17000000.00,
      'MOOD STORES': 0.00,
      'MODUS PROJECTS ( Dani )': 16000000.00,
      'PROJECTS (Dani own)': 4000000.00,
      'MODUS SIGNATURE ( Thando )': 2500000.00,
      'MADE ( Jon-Peer)': 2000000.00,
      'LUXELINE': 1000000.00,
      'INTERNAL - Office': 0.00
    },
    targetsKPI5: {
      'MODUS PROFESSIONAL ( Ryan )': 7769000.00,
      'MOOD STORES': 0.00,
      'MODUS PROJECTS ( Dani )': 6480000.00,
      'PROJECTS (Dani own)': 3160000.00,
      'MODUS SIGNATURE ( Thando )': 0.00,
      'MADE ( Jon-Peer)': 0.00,
      'LUXELINE': 0.00,
      'INTERNAL - Office': 0.00
    },
    targetsKPI6: {
      deadstock: 500000.00,
      consignment: 1000000.00,
      normal: 500000.00,
      led: 500000.00
    },
    targetsKPI7: {
      enquiries: 1.00,
      faults: 5.00,
      siteVisits: 2.00
    }
  }
};

// Helper: Safely resolve 12-month budget array for a division (with backward-compatibility)
const getMonthlyBudgets = (fyConfig, div) => {
  if (!fyConfig || !fyConfig.budgetsKPI1) return Array(12).fill(0);
  const raw = fyConfig.budgetsKPI1[div];
  if (Array.isArray(raw)) {
    const res = Array(12).fill(0);
    for (let i = 0; i < Math.min(raw.length, 12); i++) {
      res[i] = Number(raw[i]) || 0;
    }
    return res;
  }
  if (raw && typeof raw === 'object' && 'monthly' in raw) {
    return Array(12).fill(Number(raw.monthly) || 0);
  }
  if (typeof raw === 'number') {
    return Array(12).fill(raw);
  }
  return Array(12).fill(0);
};

// Helper: Get FY month labels and metadata (March to February)
const getFyMonthLabels = (fyStr = '2026-2027') => {
  const parts = String(fyStr || '2026-2027').split('-');
  const y1 = parseInt(parts[0]) || 2026;
  const y2 = parseInt(parts[1]) || (y1 + 1);
  return [
    { idx: 0, name: 'March', short: 'Mar', year: y1, label: `Mar '${String(y1).slice(2)}` },
    { idx: 1, name: 'April', short: 'Apr', year: y1, label: `Apr '${String(y1).slice(2)}` },
    { idx: 2, name: 'May', short: 'May', year: y1, label: `May '${String(y1).slice(2)}` },
    { idx: 3, name: 'June', short: 'Jun', year: y1, label: `Jun '${String(y1).slice(2)}` },
    { idx: 4, name: 'July', short: 'Jul', year: y1, label: `Jul '${String(y1).slice(2)}` },
    { idx: 5, name: 'August', short: 'Aug', year: y1, label: `Aug '${String(y1).slice(2)}` },
    { idx: 6, name: 'September', short: 'Sep', year: y1, label: `Sep '${String(y1).slice(2)}` },
    { idx: 7, name: 'October', short: 'Oct', year: y1, label: `Oct '${String(y1).slice(2)}` },
    { idx: 8, name: 'November', short: 'Nov', year: y1, label: `Nov '${String(y1).slice(2)}` },
    { idx: 9, name: 'December', short: 'Dec', year: y1, label: `Dec '${String(y1).slice(2)}` },
    { idx: 10, name: 'January', short: 'Jan', year: y2, label: `Jan '${String(y2).slice(2)}` },
    { idx: 11, name: 'February', short: 'Feb', year: y2, label: `Feb '${String(y2).slice(2)}` }
  ];
};

export default function ReportsPage() {
  const navigate = useNavigate();
  const { projects } = useStore();
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Selection States
  const [activeReport, setActiveReport] = useState('sales_kpi'); // 'sales_kpi', 'budget_manager', 'operational_kpis', 'stock_valuation'
  const [selectedPeriodKey, setSelectedPeriodKey] = useState('6_2026'); // July 2026
  const [collapsedTables, setCollapsedTables] = useState({ kpi1: false, kpi2: false, kpi3: false, kpi4: false, stock: false });
  const [drilldownModal, setDrilldownModal] = useState({ isOpen: false, title: '', subtitle: '', items: [] });

  // Persistent budget settings loading
  const [budgetsConfig, setBudgetsConfig] = useState(null);
  const [isLoadingBudgets, setIsLoadingBudgets] = useState(true);

  // Budget Manager Active Editing States
  const [mgmtFy, setMgmtFy] = useState('2026-2027');
  const [newDivisionName, setNewDivisionName] = useState('');
  const [expandedDivisions, setExpandedDivisions] = useState({});
  const toggleDivisionExpand = (div) => setExpandedDivisions(prev => ({ ...prev, [div]: !prev[div] }));

  // Drilldown Modal Sort State
  const [drilldownSortField, setDrilldownSortField] = useState(null);
  const [drilldownSortDirection, setDrilldownSortDirection] = useState('asc'); // 'asc' | 'desc'

  const handleDrilldownSort = (field) => {
    if (drilldownSortField === field) {
      setDrilldownSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setDrilldownSortField(field);
      setDrilldownSortDirection('asc');
    }
  };

  const renderDrilldownSortIcon = (field) => {
    if (drilldownSortField !== field) return <ArrowUpDown size={12} style={{ marginLeft: '4px', opacity: 0.4 }} />;
    return drilldownSortDirection === 'asc' 
      ? <ArrowUp size={12} style={{ marginLeft: '4px', color: '#3b82f6' }} />
      : <ArrowDown size={12} style={{ marginLeft: '4px', color: '#3b82f6' }} />;
  };

  const sortedDrilldownItems = React.useMemo(() => {
    const items = drilldownModal.items || [];
    if (!drilldownSortField) return items;

    return [...items].sort((a, b) => {
      let valA = a[drilldownSortField] ?? '';
      let valB = b[drilldownSortField] ?? '';

      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return drilldownSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return drilldownSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [drilldownModal.items, drilldownSortField, drilldownSortDirection]);

  const handleExportDrilldownToExcel = () => {
    if (!sortedDrilldownItems || sortedDrilldownItems.length === 0) return;

    const rows = sortedDrilldownItems.map(item => {
      const isCred = item.isCredit || item.value < 0;
      let formattedDate = item.date || 'N/A';
      if (formattedDate && formattedDate.includes('T')) {
        formattedDate = formattedDate.split('T')[0];
      }

      // Extract clean invoice / credit note number if present
      let invNum = item.invoiceNo || '';
      if (!invNum && item.orderId) {
        const match = item.orderId.match(/\((IN-[0-9]+|CN-[0-9]+|CR-[0-9]+)\)/i);
        if (match) {
          invNum = match[1];
        } else if (item.orderId.startsWith('IN-') || item.orderId.startsWith('CN-') || item.orderId.startsWith('CR-')) {
          invNum = item.orderId;
        }
      }

      // Clean order ID
      let cleanOrderId = item.orderId || '';
      if (cleanOrderId.includes('(')) {
        cleanOrderId = cleanOrderId.replace(/\s*\([^)]*\)/g, '').trim();
      }

      return {
        "Invoice / CN #": invNum || '—',
        "Project Name": item.projectName || '',
        "Division": item.division || 'Unassigned',
        "Quote / Order ID": cleanOrderId,
        "Quote / Order Name": item.quote_name || 'General Spec',
        "Date": formattedDate,
        "Document Type": isCred ? 'Credit Note' : (invNum.startsWith('IN-') ? 'Tax Invoice' : (item.docType || 'Order Allocation')),
        "Value (ZAR)": Number(Number(item.value || 0).toFixed(2))
      };
    });

    const totalVal = sortedDrilldownItems.reduce((s, it) => s + (Number(it.value) || 0), 0);
    rows.push({
      "Invoice / CN #": "",
      "Project Name": "TOTAL NET VALUE",
      "Division": "",
      "Quote / Order ID": "",
      "Quote / Order Name": "",
      "Date": "",
      "Document Type": "",
      "Value (ZAR)": Number(totalVal.toFixed(2))
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);

    worksheet['!cols'] = [
      { wch: 18 }, // Invoice / CN # (Dedicated first column for easy matching)
      { wch: 28 }, // Project Name
      { wch: 28 }, // Division
      { wch: 32 }, // Quote / Order ID
      { wch: 36 }, // Quote Name
      { wch: 15 }, // Date
      { wch: 18 }, // Document Type
      { wch: 20 }  // Value (ZAR)
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Drilldown_Extract");

    const cleanTitle = (drilldownModal.title || 'Drilldown').replace(/[^a-zA-Z0-9_-]/g, '_');
    const cleanSub = (drilldownModal.subtitle || 'Report').replace(/[^a-zA-Z0-9_-]/g, '_');
    const todayStr = new Date().toISOString().split('T')[0];
    const fileName = `${cleanTitle}_${cleanSub}_${todayStr}.xlsx`;

    XLSX.writeFile(workbook, fileName);
  };

  // Load budgets config from db and delivery notes for KPI 5
  const [deliveryNotes, setDeliveryNotes] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/settings/budgetsConfig`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.value) {
          setBudgetsConfig(data.value);
        } else {
          setBudgetsConfig(DEFAULT_BUDGETS_CONFIG);
        }
        setIsLoadingBudgets(false);
      })
      .catch(() => {
        setBudgetsConfig(DEFAULT_BUDGETS_CONFIG);
        setIsLoadingBudgets(false);
      });

    fetch(`${API_BASE}/api/logistics/delivery-notes`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setDeliveryNotes(Array.isArray(data) ? data : []);
      })
      .catch(err => console.error("Error fetching delivery notes for KPI 5:", err));
  }, []);

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (drilldownModal.isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [drilldownModal.isOpen]);

  const saveBudgetsConfig = (newConfig) => {
    setBudgetsConfig(newConfig);
    fetch(`${API_BASE}/api/settings/budgetsConfig`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: newConfig })
    }).catch(err => console.error('Error saving budgetsConfig:', err));
  };

  const toggleCollapse = (tableKey) => {
    setCollapsedTables(prev => ({ ...prev, [tableKey]: !prev[tableKey] }));
  };

  const [selectedMonthIdx, selectedYear] = selectedPeriodKey.split('_').map(Number);
  const selectedMonthName = MONTHS_LIST[selectedMonthIdx];

  // Financial Year Selector (March - February logic)
  const getFinancialYearForPeriod = (mIdx, yr) => {
    return mIdx >= 2 ? `${yr}-${yr + 1}` : `${yr - 1}-${yr}`;
  };

  const currentFinancialYear = getFinancialYearForPeriod(selectedMonthIdx, selectedYear);

  // Financial Year chronological month sequence (March = 0, ..., February = 11)
  const getFyMonthSequenceVal = (mIdx) => {
    return mIdx >= 2 ? mIdx - 2 : mIdx + 10;
  };

  const selectedSeqIndex = getFyMonthSequenceVal(selectedMonthIdx);

  // Generate dynamic rolling 4 months based on selected month & year
  const getRolling4Months = (startMonthIdx, startYear) => {
    const list = [];
    for (let i = 0; i < 4; i++) {
      const totalMonths = startMonthIdx + i;
      const idx = totalMonths % 12;
      const yearOffset = Math.floor(totalMonths / 12);
      list.push({
        label: `${MONTHS_LIST[idx]} ${startYear + yearOffset}`,
        monthName: MONTHS_LIST[idx],
        monthIdx: idx,
        year: startYear + yearOffset
      });
    }
    return list;
  };

  const rollingMonths = getRolling4Months(selectedMonthIdx, selectedYear);

  // Retrieve Active Financial Year Config from db settings, fallback to baseline
  const activeFyConfig = budgetsConfig && budgetsConfig[currentFinancialYear] 
    ? budgetsConfig[currentFinancialYear] 
    : (DEFAULT_BUDGETS_CONFIG[currentFinancialYear] || {
        divisions: DEFAULT_BUDGETS_CONFIG["2026-2027"].divisions,
        budgetsKPI1: {},
        targetsKPI2: {},
        targetsKPI3: {},
        budgetsKPI4: {}
      });

  const activeDivisionsList = activeFyConfig.divisions || [];

  // PM Name to Division auto-mapper helper
  const mapPmToDivision = (pmName = '', projName = '', oneOneRep = '', salesRep = '') => {
    const name = `${pmName} ${oneOneRep} ${salesRep}`.trim().toLowerCase();
    const proj = (projName || '').trim().toLowerCase();

    // Check for internal / office
    if (name.includes('internal') || name.includes('office') || proj.includes('internal') || proj.includes('office') || proj.includes('decorex') || proj.includes('head office')) {
      return 'INTERNAL - Office';
    }
    
    if (name.includes('ryan')) return 'MODUS PROFESSIONAL ( Ryan )';
    if (name.includes('thando')) return 'MODUS SIGNATURE ( Thando )';
    if (name.includes('peer') || name.includes('jon') || name.includes('made')) return 'MADE ( Jon-Peer)';
    if (name.includes('luxe')) return 'LUXELINE';
    if (name.includes('dani') || name.includes('daniel')) {
      if (proj.includes('own') || proj.includes('personal')) {
        return 'PROJECTS (Dani own)';
      }
      return 'MODUS PROJECTS ( Dani )';
    }
    if (name.includes('mood') || proj.includes('store')) return 'MOOD STORES';

    // Match keywords in project name or offering type if PM is generic
    if (proj.includes('professional')) return 'MODUS PROFESSIONAL ( Ryan )';
    if (proj.includes('signature')) return 'MODUS SIGNATURE ( Thando )';
    if (proj.includes('made')) return 'MADE ( Jon-Peer)';
    if (proj.includes('luxe')) return 'LUXELINE';
    if (proj.includes('mood') || proj.includes('store')) return 'MOOD STORES';

    // Unallocated fallback row so unassigned orders are clearly visible
    return 'UNALLOCATED / UNASSIGNED';
  };

  const getOrderDivision = (order, proj) => {
    if (order.division && order.division !== 'Auto-Detect (PM Name)' && order.division !== 'UNALLOCATED / UNASSIGNED') {
      return order.division;
    }
    if (proj.division && proj.division !== 'Auto-Detect (PM Name)' && proj.division !== 'UNALLOCATED / UNASSIGNED') {
      return proj.division;
    }
    
    const pm = order.pmName || order.pm_name || order.pm || order['PM NAME'] || order['PM'] || order.salesRep || order.sales_rep || order['Sales Rep'] || order['SALES REP'] || proj.pm || proj.pmName || '';
    const rep = order.oneOneRep || order.one_to_one_rep || order['One One Rep'] || '';
    const pName = proj.name || proj.projectName || order.projectFullName || order.projectName || '';
    
    return mapPmToDivision(pm, pName, rep, order.salesRep || order.sales_rep || order['Sales Rep'] || '');
  };

  // Helper: Calculate deposit % and ex-vat deposit value following OrdersPage business rules
  const getOrderDepositInfo = (order, orderValue) => {
    const rawVal = Number(orderValue) || 0;
    // Check order-level depositPercentage
    let pct = null;
    if (order.depositPercentage !== undefined && order.depositPercentage !== null && order.depositPercentage !== '') {
      pct = Number(order.depositPercentage);
    } else if (order.deposit_percentage !== undefined && order.deposit_percentage !== null && order.deposit_percentage !== '') {
      pct = Number(order.deposit_percentage);
    }
    // Default rule: If Gross Incl. VAT < 10,000 -> 100%, else 70%
    if (pct === null || isNaN(pct)) {
      const grossInclVat = rawVal * 1.15;
      pct = (grossInclVat < 10000 && grossInclVat > 0) ? 100 : 70;
    }
    const depositVal = rawVal * (pct / 100);
    return { depositPercent: pct, depositValue: depositVal };
  };

  const parseDateString = (rawDate) => {
    if (!rawDate) return null;

    // Format 1: DD/MM/YYYY or D/M/YYYY
    if (typeof rawDate === 'string' && rawDate.includes('/')) {
      const dateParts = rawDate.split('/');
      if (dateParts.length === 3) {
        const monthIndex = parseInt(dateParts[1], 10) - 1;
        const year = parseInt(dateParts[2], 10);
        if (!isNaN(monthIndex) && !isNaN(year) && monthIndex >= 0 && monthIndex < 12) {
          return { monthName: MONTHS_LIST[monthIndex], year: year || 2026, monthIdx: monthIndex };
        }
      }
    }

    // Format 2: YYYY-MM (e.g. 2026-10)
    if (typeof rawDate === 'string' && /^\d{4}-\d{2}$/.test(rawDate.trim())) {
      const parts = rawDate.trim().split('-');
      const year = parseInt(parts[0], 10);
      const monthIdx = parseInt(parts[1], 10) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        return { monthName: MONTHS_LIST[monthIdx], year, monthIdx };
      }
    }

    // Format 3: Month YYYY or Mon YYYY (e.g. October 2026 or Oct 2026)
    if (typeof rawDate === 'string') {
      const trimmed = rawDate.trim();
      for (let m = 0; m < 12; m++) {
        const fullM = MONTHS_LIST[m];
        const shortM = fullM.slice(0, 3);
        const matchFull = new RegExp(`^${fullM}\\s+(\\d{4})$`, 'i').exec(trimmed);
        if (matchFull) {
          return { monthName: fullM, year: parseInt(matchFull[1], 10), monthIdx: m };
        }
        const matchShort = new RegExp(`^${shortM}\\s+(\\d{4})$`, 'i').exec(trimmed);
        if (matchShort) {
          return { monthName: fullM, year: parseInt(matchShort[1], 10), monthIdx: m };
        }
      }
    }

    // Format 4: YYYY-MM-DD or ISO string
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) {
      const monthIdx = d.getMonth();
      const year = d.getFullYear();
      return { monthName: MONTHS_LIST[monthIdx], year, monthIdx };
    }

    return null;
  };

  const getOrderMonthAndYear = (order, targetField = 'invoice') => {
    // If checking invoice date, search for Date INV first
    if (targetField === 'invoice') {
      let invDate = order.invoiceDate || order.dateInv || order.date_inv;
      
      // Check line items if order-level invoice date is missing
      if (!invDate && order.itemsList) {
        const itemWithInv = order.itemsList.find(it => it.invoiceDate || it.invoiceRef || (it.invoiceHistory && it.invoiceHistory[0]));
        if (itemWithInv) {
          const hist = itemWithInv.invoiceHistory && itemWithInv.invoiceHistory[0];
          invDate = itemWithInv.invoiceDate || (hist ? hist.date : null);
        }
      }

      if (!invDate && order.clientInvoices && order.clientInvoices.length > 0) {
        invDate = order.clientInvoices[0].date;
      }

      const parsedInv = parseDateString(invDate);
      if (parsedInv) return parsedInv;
    }

    // Fallback to order date
    const rawOrderDate = order.orderDate || order.order_date || order.date || order.created_at;
    const parsedOrder = parseDateString(rawOrderDate);
    if (parsedOrder) return parsedOrder;

    return { monthName: 'July', year: 2026, monthIdx: 6 };
  };

  // Helper to check if an order/item has a valid invoice reference and date (ignoring historical [LEGACY] baselines)
  const hasValidInvoiceRefAndDate = (order) => {
    // Order level invoice ref
    const ordRef = String(order.invoiceRef || order.invoice_ref || '').trim().toUpperCase();
    if (ordRef && !ordRef.includes('[LEGACY]')) {
      return true;
    }
    if (order.clientInvoices && order.clientInvoices.some(cinv => {
      const cRef = String(cinv.id || cinv.ref || '').trim().toUpperCase();
      return cRef && !cRef.includes('[LEGACY]');
    })) {
      return true;
    }
    // Item level invoice ref
    if (order.itemsList && order.itemsList.some(it => {
      const itRef = String(it.invoiceRef || '').trim().toUpperCase();
      if (itRef && !itRef.includes('[LEGACY]')) return true;
      if (it.invoiceHistory && it.invoiceHistory.some(h => {
        const hRef = String(h.ref || h.id || '').trim().toUpperCase();
        return hRef && !hRef.includes('[LEGACY]');
      })) return true;
      return false;
    })) {
      return true;
    }
    return false;
  };

  const formatZar = (val) => {
    if (val === undefined || val === null) return 'R 0.00';
    return formatZAR(val);
  };

  const getVarianceColor = (val, invert = false) => {
    if (val === 0) return 'var(--text-secondary)';
    const isGood = invert ? val < 0 : val > 0;
    return isGood ? '#10b981' : '#f43f5e';
  };

  const sumAwaitingStockTotal = (row) => ((row && row.allTotal !== undefined) ? row.allTotal : (((row && row.col0) || 0) + ((row && row.col1) || 0) + ((row && row.col2) || 0) + ((row && row.col3) || 0)));
  const sumPipelineTotal = (row) => ((row && row.col0) || 0) + ((row && row.col1) || 0) + ((row && row.col2) || 0) + ((row && row.col3) || 0);
  const sumAnnualTotal = (row) => ((row && row.invoiced) || 0) + ((row && row.toInvoice) || 0) + ((row && row.pipeline) || 0) + ((row && row.tbc) || 0);

  // Initialize Aggregated KPI Models
  const dynamicInvoiced = {};
  const dynamicAwaiting = {};
  const dynamicPipeline = {};
  const dynamicAnnual = {};
  const dynamicDelivered = {};

  const prevMonthIdx = selectedMonthIdx === 0 ? 11 : selectedMonthIdx - 1;
  const prevMonthYear = selectedMonthIdx === 0 ? selectedYear - 1 : selectedYear;
  const prevMonthName = MONTHS_LIST[prevMonthIdx];

  activeDivisionsList.forEach(div => {
    const monthlyBudgets = getMonthlyBudgets(activeFyConfig, div);
    const currentMonthBudget = monthlyBudgets[selectedSeqIndex] || 0;
    const computedYtdBudget = monthlyBudgets.slice(0, selectedSeqIndex + 1).reduce((s, b) => s + (Number(b) || 0), 0);
    const fullYearAnnualBudget = monthlyBudgets.reduce((s, b) => s + (Number(b) || 0), 0);
    const baselineKPI5 = (activeFyConfig.targetsKPI5 && activeFyConfig.targetsKPI5[div]) || 0;

    dynamicInvoiced[div] = { actual: 0, budget: currentMonthBudget, ytdActual: 0, ytdBudget: computedYtdBudget };
    dynamicAwaiting[div] = { col0: 0, col1: 0, col2: 0, col3: 0, allTotal: 0, target: 0 };
    dynamicPipeline[div] = { col0: 0, col1: 0, col2: 0, col3: 0, target: 0 };
    dynamicAnnual[div] = { invoiced: 0, toInvoice: 0, pipeline: 0, tbc: 0, budget: fullYearAnnualBudget };
    dynamicDelivered[div] = { 
      prevQty: 0, prevValue: 0, 
      selectedQty: 0, selectedValue: 0, 
      ytdQty: 0, ytdValue: 0, 
      target: baselineKPI5, 
      ordersPrevSet: new Set(),
      ordersSelectedSet: new Set(),
      ordersYtdSet: new Set()
    };
  });

  // Calculate Order Aggregations
  Object.values(projects || {}).forEach(proj => {
    const orders = proj.orders || [];
    orders.forEach(order => {
      const div = getOrderDivision(order, proj);
      if (!dynamicInvoiced[div]) return;

      const orderValue = order.value || (order.itemsList || []).reduce((s, item) => s + ((item.qty || 0) * (item.unitRetail || 0)), 0);
      
      // Process item-level and clientInvoices-level invoice entries
      const itemsList = order.itemsList || [];
      const clientInvoices = (order.clientInvoices || []).filter(cinv => {
        const idStr = String(cinv.id || cinv.ref || '').toUpperCase();
        return !cinv.is_credit && !idStr.startsWith('CN-') && !idStr.startsWith('CR-') && !idStr.includes('[LEGACY]');
      });
      
      let processedInvoicedTotal = 0;

      // 1. If authentic clientInvoices exist on the order, calculate from clientInvoices
      if (clientInvoices.length > 0) {
        clientInvoices.forEach(cinv => {
          const cRef = cinv.id || cinv.ref || order.invoiceRef;
          if (String(cRef || '').toUpperCase().includes('[LEGACY]')) return;
          const cDate = cinv.date || order.invoiceDate;
          const cVal = Number(cinv.totalValue ?? cinv.value ?? cinv.amount ?? ((cinv.items || []).reduce((s, it) => s + ((Number(it.qtyAction) || Number(it.qty) || 0) * (Number(it.rate) || Number(it.unitPrice) || Number(it.unitRetail) || Number(it.unitCost) || 0)), 0))) || 0;
          if (cRef && cDate && cVal > 0) {
            const parsedDate = parseDateString(cDate);
            if (parsedDate) {
              processedInvoicedTotal += cVal;
              const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
              const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);

              if (invMonth === selectedMonthName && invYear === selectedYear) {
                dynamicInvoiced[div].actual += cVal;
              }
              if (invFy === currentFinancialYear) {
                const invSeqVal = getFyMonthSequenceVal(invMonthIdx);
                if (invSeqVal <= selectedSeqIndex) {
                  dynamicInvoiced[div].ytdActual += cVal;
                }
                dynamicAnnual[div].invoiced += cVal;
              }
            }
          }
        });
      } else {
        // 2. Iterate over line items and their invoiceHistory (strictly ignoring [LEGACY] baselines)
        itemsList.forEach(item => {
          const iHist = Array.isArray(item.invoiceHistory) ? item.invoiceHistory.filter(h => {
            const refStr = String(h.id || h.ref || '').toUpperCase();
            return !refStr.startsWith('CN-') && !refStr.startsWith('CR-') && !refStr.includes('[LEGACY]');
          }) : [];
          if (iHist.length > 0) {
            iHist.forEach(h => {
              const hRef = h.ref || item.invoiceRef;
              if (String(hRef || '').toUpperCase().includes('[LEGACY]')) return;
              const hDate = h.date || item.invoiceDate;
              const hVal = Number(h.total ?? ((Number(h.qty) || 0) * (Number(h.rate) || Number(h.unitPrice) || Number(item.unitRetail) || 0))) || 0;
              if (hRef && hDate && hVal > 0) {
                const parsedDate = parseDateString(hDate);
                if (parsedDate) {
                  processedInvoicedTotal += hVal;
                  const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
                  const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);

                  if (invMonth === selectedMonthName && invYear === selectedYear) {
                    dynamicInvoiced[div].actual += hVal;
                  }
                  if (invFy === currentFinancialYear) {
                    const invSeqVal = getFyMonthSequenceVal(invMonthIdx);
                    if (invSeqVal <= selectedSeqIndex) {
                      dynamicInvoiced[div].ytdActual += hVal;
                    }
                    dynamicAnnual[div].invoiced += hVal;
                  }
                }
              }
            });
          } else if (item.invoiceRef && !String(item.invoiceRef).toUpperCase().includes('[LEGACY]') && item.invoiceDate && Number(item.invoiceQty) > 0) {
            const itemVal = (Number(item.invoiceQty) || 0) * (Number(item.unitRetail) || 0);
            if (itemVal > 0) {
              const parsedDate = parseDateString(item.invoiceDate);
              if (parsedDate) {
                processedInvoicedTotal += itemVal;
                const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
                const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);

                if (invMonth === selectedMonthName && invYear === selectedYear) {
                  dynamicInvoiced[div].actual += itemVal;
                }
                if (invFy === currentFinancialYear) {
                  const invSeqVal = getFyMonthSequenceVal(invMonthIdx);
                  if (invSeqVal <= selectedSeqIndex) {
                    dynamicInvoiced[div].ytdActual += itemVal;
                  }
                  dynamicAnnual[div].invoiced += itemVal;
                }
              }
            }
          }
        });

        // 3. Fallback to order-level invoiceRef if no item or clientInvoices found (excluding [LEGACY])
        if (processedInvoicedTotal === 0 && order.invoiceRef && !String(order.invoiceRef).toUpperCase().includes('[LEGACY]') && order.invoiceDate) {
          const parsedDate = parseDateString(order.invoiceDate);
          if (parsedDate) {
            processedInvoicedTotal += orderValue;
            const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
            const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);

            if (invMonth === selectedMonthName && invYear === selectedYear) {
              dynamicInvoiced[div].actual += orderValue;
            }
            if (invFy === currentFinancialYear) {
              const invSeqVal = getFyMonthSequenceVal(invMonthIdx);
              if (invSeqVal <= selectedSeqIndex) {
                dynamicInvoiced[div].ytdActual += orderValue;
              }
              dynamicAnnual[div].invoiced += orderValue;
            }
          }
        }
      }

      // 4. Process allocated Credit Notes: correctly offset credited goods with handling/service fees
      const creditNotes = (order.creditNotes && order.creditNotes.length > 0)
        ? order.creditNotes
        : (order.clientInvoices || []).filter(cinv => cinv.is_credit || String(cinv.id).toUpperCase().startsWith('CN-') || String(cinv.id).toUpperCase().startsWith('CR-'));

      creditNotes.forEach(cn => {
        const cnRef = cn.id || cn.ref;
        if (String(cnRef || '').toUpperCase().includes('[LEGACY]')) return;
        const cnDate = cn.date || order.invoiceDate;
        
        // Compute net credit value: Negative totalValue is a credit (reduces sales); Positive is a fee (adds to sales)
        let netCnVal = 0;
        if (cn.totalValue !== undefined && cn.totalValue !== null && !isNaN(Number(cn.totalValue))) {
          netCnVal = Number(cn.totalValue);
        } else if (cn.value !== undefined && cn.value !== null && !isNaN(Number(cn.value))) {
          netCnVal = Number(cn.value);
        } else if (cn.amount !== undefined && cn.amount !== null && !isNaN(Number(cn.amount))) {
          netCnVal = Number(cn.amount);
        } else if (Array.isArray(cn.items) && cn.items.length > 0) {
          netCnVal = cn.items.reduce((s, it) => {
            const itemQty = Number(it.qtyAction) || Number(it.qty) || 0;
            const itemPrice = Number(it.rate) || Number(it.unitPrice) || Number(it.unitRetail) || Number(it.unitCost) || 0;
            return s + (itemQty * itemPrice);
          }, 0);
        }

        if (cnRef && cnDate && Math.abs(netCnVal) > 0.001) {
          const parsedDate = parseDateString(cnDate);
          if (parsedDate) {
            const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
            const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);

            // Note: netCnVal is signed (e.g. -46574.09 for credits, +644.06 for fee net balance)
            // Adding signed netCnVal automatically subtracts credits and adds handling fees
            if (invMonth === selectedMonthName && invYear === selectedYear) {
              dynamicInvoiced[div].actual += netCnVal;
            }
            if (invFy === currentFinancialYear) {
              const invSeqVal = getFyMonthSequenceVal(invMonthIdx);
              if (invSeqVal <= selectedSeqIndex) {
                dynamicInvoiced[div].ytdActual += netCnVal;
              }
              dynamicAnnual[div].invoiced += netCnVal;
            }
          }
        }
      });

      const isEligibleForInvoiced = processedInvoicedTotal > 0;

      const orderDateParsed = getOrderMonthAndYear(order, 'order');
      const { monthName: orderMonth, year: orderYear, monthIdx: orderMonthIdx } = orderDateParsed;
      const orderFy = getFinancialYearForPeriod(orderMonthIdx, orderYear);
      const rollingIdx = rollingMonths.findIndex(rm => rm.monthName === orderMonth && rm.year === orderYear);

      // Pre-Deposit Pipeline Check
      const rawExpectedMonth = order.expected_deposit_month || order.expectedDepositMonth;
      const hasScheduledDepositMonth = rawExpectedMonth && String(rawExpectedMonth).trim().toUpperCase() !== 'TBC' && String(rawExpectedMonth).trim().toUpperCase() !== 'NONE';
      const isUnpaidProspective = (Number(order.paid) || 0) === 0 || order.paymentStatus === 'Unpaid';
      const isPreDepositPipeline = hasScheduledDepositMonth && isUnpaidProspective;

      // KPI 2 (Awaiting Stock / Expected Invoices based on Item ETA):
      // Sum outstanding (un-invoiced) retail values of items in their expected delivery month.
      // Rule: Order must have received payment AND have a purchase order placed with an ETA.
      const hasDepositPaid = (Number(order.paid) || 0) > 0 || (order.depositPaymentDate && String(order.depositPaymentDate).trim() !== '');
      const hasPoPlaced = (Array.isArray(order.purchaseOrders) && order.purchaseOrders.length > 0) ||
        itemsList.some(it => (it.poRef && String(it.poRef).trim() !== '') || (it.po_ref && String(it.po_ref).trim() !== ''));
      const isConfirmedOrder = hasDepositPaid && hasPoPlaced;

      if (order.status !== 'Draft' && order.status && isConfirmedOrder && !isPreDepositPipeline) {
        itemsList.forEach(item => {
          // Total retail value for this item
          const retailVal = (Number(item.qty) || 0) * (Number(item.unitRetail) || 0);
          
          // Value already invoiced
          let itemInvoicedVal = 0;
          const iHist = Array.isArray(item.invoiceHistory) ? item.invoiceHistory : [];
          if (iHist.length > 0) {
            itemInvoicedVal = iHist.reduce((s, h) => s + ((Number(h.qty) || 0) * (Number(h.rate) || Number(item.unitRetail) || 0)), 0);
          } else if (item.invoiceRef && item.invoiceDate) {
            itemInvoicedVal = (Number(item.invoiceQty) || Number(item.qty) || 0) * (Number(item.unitRetail) || 0);
          }

          const outstandingVal = Math.max(0, retailVal - itemInvoicedVal);

          // If item was credited under 'WILL_NOT_REINVOICE' (Cancellation / Refund), that portion is settled and not owed an invoice
          const itemCode = (item.code || '').trim().toUpperCase();
          const itemOneOne = (item.oneOneCode || '').trim().toUpperCase();
          const finalCreditedVal = creditNotes
            .filter(cn => cn.re_invoice_intent !== 'WILL_REINVOICE')
            .flatMap(cn => cn.items || [])
            .filter(it => {
              const c = (it.code || '').trim().toUpperCase();
              return c && (c === itemCode || (itemOneOne && c === itemOneOne));
            })
            .reduce((s, it) => s + Math.abs(Number(it.total ?? ((Number(it.qtyAction) || Number(it.qty) || 0) * (Number(it.unitPrice) || Number(it.unitRetail) || 0)))), 0);

          const finalOutstandingVal = Math.max(0, outstandingVal - finalCreditedVal);

          if (finalOutstandingVal > 0) {
            // Prefer item-level PO ETA first, then general item ETA, then order-level eta, then expected_delivery_date, then order PO date
            const rawExpectedDate = item.po_eta || item.eta || order.eta || order.expected_delivery_date || item.po_date || order.po_date;
            const isInvalidDateStr = !rawExpectedDate || ['—', '-', 'TBD', 'TBC', 'N/A', 'NONE'].includes(String(rawExpectedDate).trim().toUpperCase());
            const parsedExpected = !isInvalidDateStr ? parseDateString(rawExpectedDate) : null;

            // Only include in KPI 2 and Total Pipeline if the item has an ETA
            if (parsedExpected) {
              // Accumulate into all-months pipeline total for KPI 2
              dynamicAwaiting[div].allTotal += finalOutstandingVal;

              const { monthName: expMonth, year: expYear, monthIdx: expMonthIdx } = parsedExpected;
              const expFy = getFinancialYearForPeriod(expMonthIdx, expYear);
              
              const expRollingIdx = rollingMonths.findIndex(rm => rm.monthName === expMonth && rm.year === expYear);
              if (expRollingIdx !== -1) {
                dynamicAwaiting[div][`col${expRollingIdx}`] += finalOutstandingVal;
              }
              if (expFy === currentFinancialYear) {
                dynamicAnnual[div].toInvoice += finalOutstandingVal;
              }
            }
          }
        });
      }

      // KPI 3 & Annual Pipeline: Prospective / Pre-Deposit orders (Awaiting Deposit)
      // Eligible if:
      // (a) Order has an explicit scheduled deposit month (not TBC) and is unpaid / pre-deposit, OR
      // (b) Order is Draft/Pending without paid invoice and without deposit
      const isEligibleForPipeline = isPreDepositPipeline || ((order.status === 'Draft' || !order.status || (order.status === 'Pending' && !isEligibleForInvoiced)) && isUnpaidProspective);
      if (isEligibleForPipeline) {
        const rawExpected = order.expected_deposit_month || order.expectedDepositMonth;
        const isTbc = !rawExpected || String(rawExpected).trim().toUpperCase() === 'TBC' || String(rawExpected).trim().toUpperCase() === 'NONE';
        const { depositValue: projectedDepositVal, depositPercent } = getOrderDepositInfo(order, orderValue);
        
        if (!isTbc) {
          const parsedExpected = parseDateString(rawExpected);
          if (parsedExpected) {
            const { monthName: expMonth, year: expYear, monthIdx: expMonthIdx } = parsedExpected;
            const expFy = getFinancialYearForPeriod(expMonthIdx, expYear);
            const expRollingIdx = rollingMonths.findIndex(rm => rm.monthName === expMonth && rm.year === expYear);
            
            if (expRollingIdx !== -1) {
              dynamicPipeline[div][`col${expRollingIdx}`] += projectedDepositVal;
            }
            if (expFy === currentFinancialYear) {
              dynamicAnnual[div].pipeline += projectedDepositVal;
            }
          }
        } else {
          // Track unallocated / unscheduled pre-deposit pipeline under Annual Blank / TBC (projected deposit value)
          dynamicAnnual[div].tbc += projectedDepositVal;
        }
      }
    });
  });

  // Calculate KPI 5: Orders Delivered (from Logistics Delivery Notes)
  (deliveryNotes || []).forEach(dn => {
    if (!dn) return;
    const rawDate = dn.created_at || dn.date || dn.delivery_date;
    const parsedDate = parseDateString(rawDate);
    if (!parsedDate) return;

    const { monthName: dnMonth, year: dnYear, monthIdx: dnMonthIdx } = parsedDate;
    const dnFy = getFinancialYearForPeriod(dnMonthIdx, dnYear);
    const dnSeqVal = getFyMonthSequenceVal(dnMonthIdx);

    // Find parent order across projects to get order division & value
    let parentOrder = null;
    let parentProj = null;
    const targetOrderId = String(dn.order_id || dn.orderId || '').trim();

    Object.values(projects || {}).forEach(proj => {
      (proj.orders || []).forEach(ord => {
        if (targetOrderId && (String(ord.id) === targetOrderId || String(ord.order_number || '') === targetOrderId || String(ord.pf_number || '') === targetOrderId)) {
          parentOrder = ord;
          parentProj = proj;
        }
      });
    });

    const div = parentOrder && parentProj ? getOrderDivision(parentOrder, parentProj) : 'UNALLOCATED / UNASSIGNED';
    if (!dynamicDelivered[div]) return;

    const orderValExclVat = parentOrder 
      ? (parentOrder.value || (parentOrder.itemsList || []).reduce((s, item) => s + ((item.qty || 0) * (item.unitRetail || 0)), 0))
      : (Number(dn.total_value) || Number(dn.value) || 0);

    const orderKey = targetOrderId || dn.id || `dn_${div}_${dnMonth}_${dnYear}`;

    // Previous Month Delivered
    if (dnMonth === prevMonthName && dnYear === prevMonthYear) {
      if (!dynamicDelivered[div].ordersPrevSet.has(orderKey)) {
        dynamicDelivered[div].ordersPrevSet.add(orderKey);
        dynamicDelivered[div].prevQty += 1;
        dynamicDelivered[div].prevValue += orderValExclVat;
      }
    }

    // Selected Month Delivered
    if (dnMonth === selectedMonthName && dnYear === selectedYear) {
      if (!dynamicDelivered[div].ordersSelectedSet.has(orderKey)) {
        dynamicDelivered[div].ordersSelectedSet.add(orderKey);
        dynamicDelivered[div].selectedQty += 1;
        dynamicDelivered[div].selectedValue += orderValExclVat;
      }
    }

    // YTD Delivered
    if (dnFy === currentFinancialYear && dnSeqVal <= selectedSeqIndex) {
      if (!dynamicDelivered[div].ordersYtdSet.has(orderKey)) {
        dynamicDelivered[div].ordersYtdSet.add(orderKey);
        dynamicDelivered[div].ytdQty += 1;
        dynamicDelivered[div].ytdValue += orderValExclVat;
      }
    }
  });

  // -------------------------------------------------------------
  // CASCADING SHORTFALL TARGETS CALCULATION
  // KPI 1 Deficit -> KPI 2 Target -> KPI 3 Target
  // -------------------------------------------------------------
  Object.keys(dynamicInvoiced).forEach(div => {
    // 1. KPI 1 YTD Variance
    const kpi1Row = dynamicInvoiced[div];
    const kpi1YtdVariance = (kpi1Row?.ytdActual || 0) - (kpi1Row?.ytdBudget || 0);

    // 2. KPI 2 Target: If KPI 1 is behind budget (negative variance), Target is the deficit amount; if on track/ahead, Target is 0
    const kpi2Target = kpi1YtdVariance < 0 ? Math.abs(kpi1YtdVariance) : 0;
    if (dynamicAwaiting[div]) {
      dynamicAwaiting[div].target = kpi2Target;
    }

    // 3. KPI 2 Variance: Total Awaiting Stock minus KPI 2 Target
    const kpi2TotalAwaiting = sumAwaitingStockTotal(dynamicAwaiting[div] || { col0: 0, col1: 0, col2: 0, col3: 0 });
    const kpi2Variance = kpi2TotalAwaiting - kpi2Target;

    // 4. KPI 3 Target: If KPI 2 has a remaining shortfall (negative variance), Target is the remaining deficit amount; if covered, Target is 0
    const kpi3Target = kpi2Variance < 0 ? Math.abs(kpi2Variance) : 0;
    if (dynamicPipeline[div]) {
      dynamicPipeline[div].target = kpi3Target;
    }
  });

  // Trigger drilldown popup details handler
  const triggerDrilldown = (title, division, type, extraFilter = null) => {
    const isAllDivisions = !division || division === 'ALL' || division === 'ALL_DIVISIONS' || division === 'All Divisions' || division === 'Total' || division === 'TOTAL';
    const list = [];
    Object.values(projects || {}).forEach(proj => {
      const orders = proj.orders || [];
      orders.forEach(order => {
        const div = getOrderDivision(order, proj);
        if (!isAllDivisions && div !== division) return;

        const itemsList = order.itemsList || [];
        const orderValue = order.value || itemsList.reduce((s, item) => s + ((item.qty || 0) * (item.unitRetail || 0)), 0);
        
        // Compute precise actual invoiced value from line items / invoice history (excluding [LEGACY])
        const invoicedValue = itemsList.reduce((s, item) => {
          const iHist = Array.isArray(item.invoiceHistory) ? item.invoiceHistory.filter(h => {
            const refStr = String(h.id || h.ref || '').toUpperCase();
            return !refStr.startsWith('CN-') && !refStr.startsWith('CR-') && !refStr.includes('[LEGACY]');
          }) : [];
          if (iHist.length > 0) {
            return s + iHist.reduce((hSum, h) => hSum + ((Number(h.qty) || 0) * (Number(h.rate) || Number(item.unitRetail) || 0)), 0);
          }
          if (item.invoiceRef && !String(item.invoiceRef).toUpperCase().includes('[LEGACY]') && item.invoiceDate) {
            return s + ((Number(item.invoiceQty) || Number(item.qty) || 0) * (Number(item.unitRetail) || 0));
          }
          return s;
        }, 0) || (order.invoiceRef && !String(order.invoiceRef).toUpperCase().includes('[LEGACY]') && order.invoiceDate ? orderValue : 0);

        const orderDateParsed = getOrderMonthAndYear(order, 'order');
        const orderFy = orderDateParsed ? getFinancialYearForPeriod(orderDateParsed.monthIdx, orderDateParsed.year) : null;
        const isEligibleForInvoiced = hasValidInvoiceRefAndDate(order) && invoicedValue > 0;

        // Sales Invoiced (Invoices - Credit Notes)
        if (type === 'invoiced') {
          const clientInvoices = (order.clientInvoices || []).filter(cinv => {
            const idStr = String(cinv.id || cinv.ref || '').toUpperCase();
            return !cinv.is_credit && !idStr.startsWith('CN-') && !idStr.startsWith('CR-') && !idStr.includes('[LEGACY]');
          });
          const creditNotes = (order.creditNotes && order.creditNotes.length > 0)
            ? order.creditNotes
            : (order.clientInvoices || []).filter(cinv => cinv.is_credit || String(cinv.id).toUpperCase().startsWith('CN-') || String(cinv.id).toUpperCase().startsWith('CR-'));
          const invoiceGroupsMap = {};

          if (clientInvoices.length > 0) {
            clientInvoices.forEach(cinv => {
              const cRef = cinv.id || cinv.ref || order.invoiceRef;
              if (String(cRef || '').toUpperCase().includes('[LEGACY]')) return;
              const cDate = cinv.date || order.invoiceDate;
              const cVal = Number(cinv.totalValue ?? cinv.value ?? cinv.amount ?? ((cinv.items || []).reduce((s, it) => s + ((Number(it.qtyAction) || Number(it.qty) || 0) * (Number(it.rate) || Number(it.unitPrice) || Number(it.unitRetail) || Number(it.unitCost) || 0)), 0))) || 0;
              if (cRef && cDate && cVal > 0) {
                const parsedDate = parseDateString(cDate);
                if (parsedDate) {
                  const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
                  const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);
                  let match = false;
                  if (extraFilter === 'ytd') {
                    if (invFy === currentFinancialYear && getFyMonthSequenceVal(invMonthIdx) <= selectedSeqIndex) match = true;
                  } else {
                    if (invMonth === selectedMonthName && invYear === selectedYear) match = true;
                  }
                  if (match) {
                    list.push({ projectName: proj.name, division: div, invoiceNo: cRef, orderId: order.po_number || order.id || 'N/A', quote_name: order.quote_name || 'General Spec', date: cDate, value: cVal, isCredit: false, docType: 'Tax Invoice' });
                  }
                }
              }
            });
          } else {
            itemsList.forEach(item => {
              const iHist = Array.isArray(item.invoiceHistory) ? item.invoiceHistory.filter(h => {
                const refStr = String(h.id || h.ref || '').toUpperCase();
                return !refStr.startsWith('CN-') && !refStr.startsWith('CR-') && !refStr.includes('[LEGACY]');
              }) : [];
              if (iHist.length > 0) {
                iHist.forEach(h => {
                  const hRef = h.ref || item.invoiceRef;
                  if (String(hRef || '').toUpperCase().includes('[LEGACY]')) return;
                  const hDate = h.date || item.invoiceDate;
                  const hVal = Number(h.total ?? ((Number(h.qty) || 0) * (Number(h.rate) || Number(h.unitPrice) || Number(item.unitRetail) || 0))) || 0;
                  if (hRef && hDate && hVal > 0) {
                    const parsedDate = parseDateString(hDate);
                    if (parsedDate) {
                      const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
                      const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);
                      let match = false;
                      if (extraFilter === 'ytd') {
                        if (invFy === currentFinancialYear && getFyMonthSequenceVal(invMonthIdx) <= selectedSeqIndex) match = true;
                      } else {
                        if (invMonth === selectedMonthName && invYear === selectedYear) match = true;
                      }
                      if (match) {
                        const groupKey = `${order.id || 'N/A'}_${hRef}_${hDate}`;
                        if (!invoiceGroupsMap[groupKey]) {
                          invoiceGroupsMap[groupKey] = {
                            projectName: proj.name,
                            division: div,
                            invoiceNo: hRef,
                            orderId: order.po_number || order.id || 'N/A',
                            quote_name: order.quote_name || 'General Spec',
                            date: hDate,
                            value: 0,
                            isCredit: false,
                            docType: 'Tax Invoice'
                          };
                        }
                        invoiceGroupsMap[groupKey].value += hVal;
                      }
                    }
                  }
                });
              } else if (item.invoiceRef && !String(item.invoiceRef).toUpperCase().includes('[LEGACY]') && item.invoiceDate && Number(item.invoiceQty) > 0) {
                const itemVal = (Number(item.invoiceQty) || 0) * (Number(item.unitRetail) || 0);
                if (itemVal > 0) {
                  const parsedDate = parseDateString(item.invoiceDate);
                  if (parsedDate) {
                    const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
                    const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);
                    let match = false;
                    if (extraFilter === 'ytd') {
                      if (invFy === currentFinancialYear && getFyMonthSequenceVal(invMonthIdx) <= selectedSeqIndex) match = true;
                    } else {
                      if (invMonth === selectedMonthName && invYear === selectedYear) match = true;
                    }
                    if (match) {
                      const groupKey = `${order.id || 'N/A'}_${item.invoiceRef}_${item.invoiceDate}`;
                      if (!invoiceGroupsMap[groupKey]) {
                        invoiceGroupsMap[groupKey] = {
                          projectName: proj.name,
                          division: div,
                          invoiceNo: item.invoiceRef,
                          orderId: order.po_number || order.id || 'N/A',
                          quote_name: order.quote_name || 'General Spec',
                          date: item.invoiceDate,
                          value: 0,
                          isCredit: false,
                          docType: 'Tax Invoice'
                        };
                      }
                      invoiceGroupsMap[groupKey].value += itemVal;
                    }
                  }
                }
              }
            });

            if (Object.keys(invoiceGroupsMap).length > 0) {
              Object.values(invoiceGroupsMap).forEach(g => list.push(g));
            } else if (order.invoiceRef && !String(order.invoiceRef).toUpperCase().includes('[LEGACY]') && order.invoiceDate) {
              const parsedDate = parseDateString(order.invoiceDate);
              if (parsedDate) {
                const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
                const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);
                let match = false;
                if (extraFilter === 'ytd') {
                  if (invFy === currentFinancialYear && getFyMonthSequenceVal(invMonthIdx) <= selectedSeqIndex) match = true;
                } else {
                  if (invMonth === selectedMonthName && invYear === selectedYear) match = true;
                }
                if (match) {
                  list.push({ projectName: proj.name, division: div, invoiceNo: order.invoiceRef, orderId: order.po_number || order.id || 'N/A', quote_name: order.quote_name || 'General Spec', date: order.invoiceDate, value: orderValue, isCredit: false, docType: 'Tax Invoice' });
                }
              }
            }
          }

          // Process and include Credit Notes in drilldown
          creditNotes.forEach(cn => {
            const cnRef = cn.id || cn.ref;
            if (String(cnRef || '').toUpperCase().includes('[LEGACY]')) return;
            const cnDate = cn.date || order.invoiceDate;
            
            // Compute signed net credit value
            let netCnVal = 0;
            if (cn.totalValue !== undefined && cn.totalValue !== null && !isNaN(Number(cn.totalValue))) {
              netCnVal = Number(cn.totalValue);
            } else if (cn.value !== undefined && cn.value !== null && !isNaN(Number(cn.value))) {
              netCnVal = Number(cn.value);
            } else if (cn.amount !== undefined && cn.amount !== null && !isNaN(Number(cn.amount))) {
              netCnVal = Number(cn.amount);
            } else if (Array.isArray(cn.items) && cn.items.length > 0) {
              netCnVal = cn.items.reduce((s, it) => {
                const itemQty = Number(it.qtyAction) || Number(it.qty) || 0;
                const itemPrice = Number(it.rate) || Number(it.unitPrice) || Number(it.unitRetail) || Number(it.unitCost) || 0;
                return s + (itemQty * itemPrice);
              }, 0);
            }

            if (cnRef && cnDate && Math.abs(netCnVal) > 0.001) {
              const parsedDate = parseDateString(cnDate);
              if (parsedDate) {
                const { monthName: invMonth, year: invYear, monthIdx: invMonthIdx } = parsedDate;
                const invFy = getFinancialYearForPeriod(invMonthIdx, invYear);
                let match = false;
                if (extraFilter === 'ytd') {
                  if (invFy === currentFinancialYear && getFyMonthSequenceVal(invMonthIdx) <= selectedSeqIndex) match = true;
                } else {
                  if (invMonth === selectedMonthName && invYear === selectedYear) match = true;
                }
                if (match) {
                  const isNetCredit = netCnVal < 0;
                  list.push({ 
                    projectName: proj.name, 
                    division: div, 
                    invoiceNo: cnRef, 
                    orderId: order.po_number || order.id || 'N/A', 
                    quote_name: order.quote_name || 'General Spec', 
                    date: cnDate, 
                    value: netCnVal, 
                    isCredit: isNetCredit, 
                    docType: isNetCredit ? 'Credit Note' : 'CN Service / Fee' 
                  });
                }
              }
            }
          });
        }

        // To Be Invoiced (Awaiting Stock)
        const rawExpectedMonth = order.expected_deposit_month || order.expectedDepositMonth;
        const hasScheduledDepositMonth = rawExpectedMonth && String(rawExpectedMonth).trim().toUpperCase() !== 'TBC' && String(rawExpectedMonth).trim().toUpperCase() !== 'NONE';
        const isUnpaidProspective = (Number(order.paid) || 0) === 0 || order.paymentStatus === 'Unpaid';
        const isPreDepositPipeline = hasScheduledDepositMonth && isUnpaidProspective;

        const hasDepositPaid = (Number(order.paid) || 0) > 0 || (order.depositPaymentDate && String(order.depositPaymentDate).trim() !== '');
        const hasPoPlaced = (Array.isArray(order.purchaseOrders) && order.purchaseOrders.length > 0) ||
          itemsList.some(it => (it.poRef && String(it.poRef).trim() !== '') || (it.po_ref && String(it.po_ref).trim() !== ''));
        const isConfirmedOrder = hasDepositPaid && hasPoPlaced;

        if (type === 'awaiting') {
          if (order.status !== 'Draft' && order.status && isConfirmedOrder && !isPreDepositPipeline) {
            const creditNotes = (order.creditNotes && order.creditNotes.length > 0)
              ? order.creditNotes
              : (order.clientInvoices || []).filter(cinv => cinv.is_credit || String(cinv.id).toUpperCase().startsWith('CN-') || String(cinv.id).toUpperCase().startsWith('CR-'));

            itemsList.forEach(item => {
              const retailVal = (Number(item.qty) || 0) * (Number(item.unitRetail) || 0);
              let itemInvoicedVal = 0;
              const iHist = Array.isArray(item.invoiceHistory) ? item.invoiceHistory : [];
              if (iHist.length > 0) {
                itemInvoicedVal = iHist.reduce((s, h) => s + ((Number(h.qty) || 0) * (Number(h.rate) || Number(item.unitRetail) || 0)), 0);
              } else if (item.invoiceRef && item.invoiceDate) {
                itemInvoicedVal = (Number(item.invoiceQty) || Number(item.qty) || 0) * (Number(item.unitRetail) || 0);
              }
              const outstandingVal = Math.max(0, retailVal - itemInvoicedVal);

              const itemCode = (item.code || '').trim().toUpperCase();
              const itemOneOne = (item.oneOneCode || '').trim().toUpperCase();
              const finalCreditedVal = creditNotes
                .filter(cn => cn.re_invoice_intent !== 'WILL_REINVOICE')
                .flatMap(cn => cn.items || [])
                .filter(it => {
                  const c = (it.code || '').trim().toUpperCase();
                  return c && (c === itemCode || (itemOneOne && c === itemOneOne));
                })
                .reduce((s, it) => s + Math.abs(Number(it.total ?? ((Number(it.qtyAction) || Number(it.qty) || 0) * (Number(it.unitPrice) || Number(it.unitRetail) || 0)))), 0);

              const finalOutstandingVal = Math.max(0, outstandingVal - finalCreditedVal);

              if (finalOutstandingVal > 0) {
                const rawExpectedDate = item.po_eta || item.eta || order.eta || order.expected_delivery_date || item.po_date || order.po_date;
                const isInvalidDateStr = !rawExpectedDate || ['—', '-', 'TBD', 'TBC', 'N/A', 'NONE'].includes(String(rawExpectedDate).trim().toUpperCase());
                const parsedExpected = !isInvalidDateStr ? parseDateString(rawExpectedDate) : null;

                // Only include in KPI 2 drilldown if the item has an ETA
                if (parsedExpected) {
                  const { monthName: expMonth, year: expYear } = parsedExpected;
                  if (extraFilter !== null) {
                    const targetMonth = rollingMonths[extraFilter];
                    if (expMonth === targetMonth.monthName && expYear === targetMonth.year) {
                      list.push({ projectName: proj.name, division: div, orderId: `${order.id || 'N/A'} (Item: ${item.code || 'Hardware'})`, quote_name: order.quote_name || 'General Spec', date: rawExpectedDate, value: finalOutstandingVal, docType: 'Awaiting Stock' });
                    }
                  } else {
                    // Total Pipeline: include all awaiting stock items across all months
                    list.push({ projectName: proj.name, division: div, orderId: `${order.id || 'N/A'} (Item: ${item.code || 'Hardware'})`, quote_name: order.quote_name || 'General Spec', date: rawExpectedDate, value: finalOutstandingVal, docType: 'Awaiting Stock' });
                  }
                }
              }
            });
          }
        }

        // Pipeline Projections (Draft & Prospective orders with Scheduled Expected Deposit Month)
        if (type === 'pipeline') {
          const isEligibleForPipeline = isPreDepositPipeline || ((order.status === 'Draft' || !order.status || (order.status === 'Pending' && !isEligibleForInvoiced)) && isUnpaidProspective);
          if (isEligibleForPipeline) {
            const rawExpected = order.expected_deposit_month || order.expectedDepositMonth;
            const isTbc = !rawExpected || String(rawExpected).trim().toUpperCase() === 'TBC' || String(rawExpected).trim().toUpperCase() === 'NONE';
            const { depositValue: projectedDepositVal, depositPercent } = getOrderDepositInfo(order, orderValue);
            
            if (!isTbc) {
              const parsedExpected = parseDateString(rawExpected);
              if (parsedExpected) {
                const { monthName: expMonth, year: expYear } = parsedExpected;
                if (extraFilter !== null) {
                  const targetMonth = rollingMonths[extraFilter];
                  if (expMonth === targetMonth.monthName && expYear === targetMonth.year) {
                    list.push({ projectName: proj.name, division: div, orderId: order.id || 'N/A', quote_name: order.quote_name || 'General Spec', date: `Exp: ${rawExpected}`, value: projectedDepositVal, docType: `Deposit (${depositPercent}%)` });
                  }
                } else {
                  const inRolling = rollingMonths.some(rm => rm.monthName === expMonth && rm.year === expYear);
                  if (inRolling) {
                    list.push({ projectName: proj.name, division: div, orderId: order.id || 'N/A', quote_name: order.quote_name || 'General Spec', date: `Exp: ${rawExpected}`, value: projectedDepositVal, docType: `Deposit (${depositPercent}%)` });
                  }
                }
              }
            }
          }
        }

        // Annual consolidated totals
        if (type === 'annual') {
          if (orderFy === currentFinancialYear) {
            if (extraFilter === 'invoiced') {
              if (isEligibleForInvoiced) {
                list.push({ projectName: proj.name, division: div, orderId: order.id || 'N/A', quote_name: order.quote_name || 'General Spec', date: order.orderDate || 'N/A', value: invoicedValue, docType: 'Annual Billed' });
              }
            } else if (extraFilter === 'toInvoice' && order.status !== 'Draft' && order.status && isConfirmedOrder && !isPreDepositPipeline) {
              let orderOutstandingTotal = 0;
              itemsList.forEach(item => {
                const rawExpectedDate = item.po_eta || item.eta || order.eta || order.expected_delivery_date || item.po_date || order.po_date;
                const isInvalidDateStr = !rawExpectedDate || ['—', '-', 'TBD', 'TBC', 'N/A', 'NONE'].includes(String(rawExpectedDate).trim().toUpperCase());
                const parsedExpected = !isInvalidDateStr ? parseDateString(rawExpectedDate) : null;
                if (!parsedExpected) return;

                const retailVal = (Number(item.qty) || 0) * (Number(item.unitRetail) || 0);
                let itemInvoicedVal = 0;
                const iHist = Array.isArray(item.invoiceHistory) ? item.invoiceHistory : [];
                if (iHist.length > 0) {
                  itemInvoicedVal = iHist.reduce((s, h) => s + ((Number(h.qty) || 0) * (Number(h.rate) || Number(item.unitRetail) || 0)), 0);
                } else if (item.invoiceRef && item.invoiceDate) {
                  itemInvoicedVal = (Number(item.invoiceQty) || Number(item.qty) || 0) * (Number(item.unitRetail) || 0);
                }
                const outstandingVal = Math.max(0, retailVal - itemInvoicedVal);
                orderOutstandingTotal += outstandingVal;
              });
              if (orderOutstandingTotal > 0) {
                list.push({ projectName: proj.name, division: div, orderId: order.id || 'N/A', quote_name: order.quote_name || 'General Spec', date: order.orderDate || 'N/A', value: orderOutstandingTotal, docType: 'Annual Awaiting' });
              }
            } else if (extraFilter === 'pipeline') {
              const isEligibleForPipeline = isPreDepositPipeline || ((order.status === 'Draft' || !order.status || (order.status === 'Pending' && !isEligibleForInvoiced)) && isUnpaidProspective);
              if (isEligibleForPipeline && hasScheduledDepositMonth) {
                const { depositValue: projectedDepositVal, depositPercent } = getOrderDepositInfo(order, orderValue);
                list.push({ projectName: proj.name, division: div, orderId: order.id || 'N/A', quote_name: order.quote_name || 'General Spec', date: `Exp: ${rawExpectedMonth}`, value: projectedDepositVal, docType: `Annual Deposit (${depositPercent}%)` });
              }
            } else if (extraFilter === 'tbc') {
              const isEligibleForPipeline = isPreDepositPipeline || ((order.status === 'Draft' || !order.status || (order.status === 'Pending' && !isEligibleForInvoiced)) && isUnpaidProspective);
              if (isEligibleForPipeline && !hasScheduledDepositMonth) {
                const { depositValue: projectedDepositVal, depositPercent } = getOrderDepositInfo(order, orderValue);
                list.push({ projectName: proj.name, division: div, orderId: order.id || 'N/A', quote_name: order.quote_name || 'General Spec', date: order.orderDate || 'N/A', value: projectedDepositVal, docType: `Annual TBC Deposit (${depositPercent}%)` });
              }
            }
          }
        }
      });
    });

    setDrilldownModal({
      isOpen: true,
      title: `${title}`,
      subtitle: isAllDivisions ? 'All Divisions Combined (Company Total)' : `Division: ${division}`,
      items: list
    });
  };

  // Generate Selector options (Jan 2024 to Dec 2028)
  const selectorPeriods = [];
  const years = [2024, 2025, 2026, 2027, 2028];
  years.forEach(y => {
    MONTHS_LIST.forEach((m, idx) => {
      selectorPeriods.push({
        key: `${idx}_${y}`,
        label: `${m} ${y}`
      });
    });
  });

  const currentPeriodIdx = selectorPeriods.findIndex(p => p.key === selectedPeriodKey);
  const handlePrevMonth = () => {
    if (currentPeriodIdx > 0) {
      setSelectedPeriodKey(selectorPeriods[currentPeriodIdx - 1].key);
    }
  };
  const handleNextMonth = () => {
    if (currentPeriodIdx < selectorPeriods.length - 1) {
      setSelectedPeriodKey(selectorPeriods[currentPeriodIdx + 1].key);
    }
  };
  const handleCurrentMonth = () => {
    const now = new Date();
    const nowKey = `${now.getMonth()}_${now.getFullYear()}`;
    if (selectorPeriods.some(p => p.key === nowKey)) {
      setSelectedPeriodKey(nowKey);
    }
  };

  // Budget Manager: Edit specific month budget (0..11) for a division
  const handleMonthlyBudgetChange = (division, monthIdx, val) => {
    const num = parseFloat(val) || 0;
    const configCopy = { ...budgetsConfig };
    if (!configCopy[mgmtFy]) {
      configCopy[mgmtFy] = { divisions: [], budgetsKPI1: {} };
    }
    const fyConf = configCopy[mgmtFy];
    if (!fyConf.budgetsKPI1) fyConf.budgetsKPI1 = {};

    const currentArr = getMonthlyBudgets(fyConf, division);
    const updatedArr = [...currentArr];
    updatedArr[monthIdx] = num;
    fyConf.budgetsKPI1[division] = updatedArr;

    setBudgetsConfig(configCopy);
  };

  // Budget Manager: Quick apply flat monthly amount across all 12 months
  const handleApplyFlatMonthly = (division, monthlyVal) => {
    const num = parseFloat(monthlyVal) || 0;
    const configCopy = { ...budgetsConfig };
    if (!configCopy[mgmtFy]) {
      configCopy[mgmtFy] = { divisions: [], budgetsKPI1: {} };
    }
    const fyConf = configCopy[mgmtFy];
    if (!fyConf.budgetsKPI1) fyConf.budgetsKPI1 = {};
    fyConf.budgetsKPI1[division] = Array(12).fill(num);
    setBudgetsConfig(configCopy);
  };

  // Budget Manager: Quick distribute annual total evenly across 12 months (÷12)
  const handleDistributeAnnual = (division, annualVal) => {
    const num = parseFloat(annualVal) || 0;
    const monthly = Math.round((num / 12) * 100) / 100;
    handleApplyFlatMonthly(division, monthly);
  };

  // Budget Manager: Add Team Division
  const addTeamDivision = () => {
    if (!newDivisionName.trim()) return;
    const configCopy = { ...budgetsConfig };
    if (!configCopy[mgmtFy]) {
      configCopy[mgmtFy] = { divisions: [], budgetsKPI1: {} };
    }
    const fyConf = configCopy[mgmtFy];
    if (!fyConf.divisions) fyConf.divisions = [];
    if (fyConf.divisions.includes(newDivisionName.trim())) return;

    const trimmedName = newDivisionName.trim();
    fyConf.divisions.push(trimmedName);
    if (!fyConf.budgetsKPI1) fyConf.budgetsKPI1 = {};
    fyConf.budgetsKPI1[trimmedName] = Array(12).fill(0);

    saveBudgetsConfig(configCopy);
    setNewDivisionName('');
    setExpandedDivisions(prev => ({ ...prev, [trimmedName]: true }));
  };

  // Budget Manager: Delete Division
  const deleteTeamDivision = (division) => {
    const configCopy = { ...budgetsConfig };
    const fyConf = configCopy[mgmtFy];
    if (!fyConf) return;

    fyConf.divisions = (fyConf.divisions || []).filter(d => d !== division);
    if (fyConf.budgetsKPI1) delete fyConf.budgetsKPI1[division];
    if (fyConf.targetsKPI2) delete fyConf.targetsKPI2[division];
    if (fyConf.targetsKPI3) delete fyConf.targetsKPI3[division];
    if (fyConf.budgetsKPI4) delete fyConf.budgetsKPI4[division];

    saveBudgetsConfig(configCopy);
  };

  // Stock Metrics baseline
  const stockValues = [
    { label: 'Deadstock Value (stock > 120days)', current: 883579.86, target: 600000.00 },
    { label: 'Consignment Value (from 3.4mil)', current: 1269328.48, target: 1000000.00 },
    { label: 'Normal Stock Value (< 120days)', current: 232363.07, target: 500000.00 },
    { label: 'LED Stock Value', current: 875851.74, target: 300000.00 },
    { label: 'Stock Value', current: 3261123.14, target: 2400000.00 }
  ];

  if (isLoadingBudgets) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>Loading reports and dynamic budget configurations...</p>
      </div>
    );
  }

  // Active view of editing config
  const mgmtFyConfig = budgetsConfig[mgmtFy] || { divisions: [], budgetsKPI1: {}, targetsKPI2: {}, targetsKPI3: {}, budgetsKPI4: {} };

  return (
    <div className="animation-fade-in" style={{ padding: isMobile ? '12px 14px 40px' : '24px', background: 'var(--bg-primary)', minHeight: '100vh', color: 'var(--text-primary)' }}>
      
      {/* HEADER CONTROLS (Luxury Architectural Studio Header) */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: isMobile ? 'flex-start' : 'center', 
        flexDirection: isMobile ? 'column' : 'row',
        marginBottom: '20px', 
        gap: '16px' 
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b' }}>
              EXECUTIVE INTELLIGENCE & AUDIT
            </span>
          </div>
          <h1 style={{ fontSize: isMobile ? '20px' : '24px', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
            Financial & KPI Reports
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
            {activeReport === 'sales_kpi' && `Financial year: ${currentFinancialYear} (March to February alignment).`}
            {activeReport === 'budget_manager' && 'Manage team divisions, annual limits, and YTD baseline budgets per financial year.'}
            {activeReport === 'operational_kpis' && 'Client faults, site visit reports, and response times tracking.'}
            {activeReport === 'stock_valuation' && 'Deadstock, consignment values, and warehouse performance matrix.'}
            {activeReport === 'weekly_reports' && 'Weekly Open POs, PF Sent, To Be Invoiced, Sales, Pipeline, and Stock reports with Excel export & scheduled team emails.'}
          </p>
        </div>

        {/* TOP VIEW TABS (Segmented Luxury Architectural Control) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '4px',
            boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
            gap: '4px'
          }}>
            {[
              { id: 'sales_kpi', label: 'Sales & KPI Ledger', icon: BarChart2 },
              { id: 'budget_manager', label: 'Budget & Target Manager', icon: Layers },
              { id: 'operational_kpis', label: 'Operational KPIs', icon: CheckCircle },
              { id: 'stock_valuation', label: 'Stock Valuation', icon: Package },
              { id: 'weekly_reports', label: 'Weekly Reports & Emails', icon: FileSpreadsheet }
            ].map(tab => {
              const TabIcon = tab.icon;
              const isActive = activeReport === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveReport(tab.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 14px',
                    borderRadius: '7px',
                    fontSize: '12.5px',
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? '#ffffff' : '#64748b',
                    background: isActive ? '#0f172a' : 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseOver={(e) => {
                    if (!isActive) e.currentTarget.style.color = '#0f172a';
                  }}
                  onMouseOut={(e) => {
                    if (!isActive) e.currentTarget.style.color = '#64748b';
                  }}
                >
                  <TabIcon size={14} style={{ opacity: isActive ? 1 : 0.7 }} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeReport === 'sales_kpi' && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                background: '#ffffff', 
                border: '1px solid #e2e8f0', 
                borderRadius: '10px', 
                padding: '3px 4px', 
                boxShadow: '0 1px 2px rgba(0,0,0,0.02)' 
              }}>
                <button 
                  onClick={handlePrevMonth} 
                  disabled={currentPeriodIdx <= 0}
                  style={{ 
                    height: '30px', 
                    width: '30px', 
                    padding: 0, 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    borderRadius: '6px',
                    border: 'none',
                    background: 'transparent',
                    color: '#475569',
                    cursor: currentPeriodIdx <= 0 ? 'not-allowed' : 'pointer',
                    opacity: currentPeriodIdx <= 0 ? 0.3 : 1
                  }}
                  title="Previous Month"
                >
                  <ChevronLeft size={16} />
                </button>

                <select 
                  value={selectedPeriodKey} 
                  onChange={(e) => setSelectedPeriodKey(e.target.value)} 
                  style={{ 
                    minWidth: '150px', 
                    height: '30px', 
                    background: 'transparent', 
                    border: 'none', 
                    color: '#0f172a', 
                    padding: '0 8px', 
                    fontSize: '12.5px',
                    fontWeight: 700,
                    outline: 'none',
                    cursor: 'pointer',
                    textAlign: 'center'
                  }}
                >
                  {selectorPeriods.map(p => (
                    <option key={p.key} value={p.key}>{p.label}</option>
                  ))}
                </select>

                <button 
                  onClick={handleNextMonth} 
                  disabled={currentPeriodIdx >= selectorPeriods.length - 1}
                  style={{ 
                    height: '30px', 
                    width: '30px', 
                    padding: 0, 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    borderRadius: '6px',
                    border: 'none',
                    background: 'transparent',
                    color: '#475569',
                    cursor: currentPeriodIdx >= selectorPeriods.length - 1 ? 'not-allowed' : 'pointer',
                    opacity: currentPeriodIdx >= selectorPeriods.length - 1 ? 0.3 : 1
                  }}
                  title="Next Month"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <button
                onClick={handleCurrentMonth}
                style={{
                  height: '36px',
                  padding: '0 12px',
                  fontSize: '12px',
                  fontWeight: 600,
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  color: '#0f172a',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
                }}
                title="Jump to Current Month"
              >
                <Calendar size={13} style={{ color: '#64748b' }} />
                <span>Today</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* VIEW 1: SALES & KPI LEDGER ENGINE */}
      {activeReport === 'sales_kpi' && (
        <ReportsSalesKpiTab
          activeDivisionsList={activeDivisionsList}
          collapsedTables={collapsedTables}
          currentFinancialYear={currentFinancialYear}
          dynamicAnnual={dynamicAnnual}
          dynamicAwaiting={dynamicAwaiting}
          dynamicDelivered={dynamicDelivered}
          dynamicInvoiced={dynamicInvoiced}
          dynamicPipeline={dynamicPipeline}
          formatZar={formatZar}
          getVarianceColor={getVarianceColor}
          navigate={navigate}
          prevMonthName={prevMonthName}
          rollingMonths={rollingMonths}
          selectedMonthName={selectedMonthName}
          selectedSeqIndex={selectedSeqIndex}
          selectedYear={selectedYear}
          sumAnnualTotal={sumAnnualTotal}
          sumAwaitingStockTotal={sumAwaitingStockTotal}
          sumPipelineTotal={sumPipelineTotal}
          toggleCollapse={toggleCollapse}
          triggerDrilldown={triggerDrilldown}
        />
      )}

      {/* VIEW 2: BUDGET & TARGET MANAGER (12-MONTH SCHEDULE & CASCADING SHORTFALL ENGINE) */}
      {activeReport === 'budget_manager' && (
        <ReportsBudgetManagerTab
          addTeamDivision={addTeamDivision}
          budgetsConfig={budgetsConfig}
          deleteTeamDivision={deleteTeamDivision}
          expandedDivisions={expandedDivisions}
          formatZar={formatZar}
          getFyMonthLabels={getFyMonthLabels}
          getMonthlyBudgets={getMonthlyBudgets}
          handleApplyFlatMonthly={handleApplyFlatMonthly}
          handleDistributeAnnual={handleDistributeAnnual}
          handleMonthlyBudgetChange={handleMonthlyBudgetChange}
          mgmtFy={mgmtFy}
          mgmtFyConfig={mgmtFyConfig}
          newDivisionName={newDivisionName}
          saveBudgetsConfig={saveBudgetsConfig}
          setBudgetsConfig={setBudgetsConfig}
          setMgmtFy={setMgmtFy}
          setNewDivisionName={setNewDivisionName}
          toggleDivisionExpand={toggleDivisionExpand}
        />
      )}

      {/* VIEW 3: OPERATIONAL KPIS (KPI 7 & KPI 8) */}
      {activeReport === 'operational_kpis' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* KPI 7: ENQUIRIES & AVERAGES */}
          <div style={{ border: '1px solid #e2e8f0', background: '#ffffff', padding: '22px', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 800, borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', color: '#0f172a' }}>
              <CheckCircle style={{ color: '#10b981' }} size={18} /> KPI 7: Enquiries & Operational Averages
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', color: '#475569', textAlign: 'center', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '10px 16px', textAlign: 'left', borderRight: '1px solid #e2e8f0', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>KPI 3</th>
                    <th colSpan={3} style={{ padding: '10px 16px', borderRight: '1px solid #e2e8f0', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Enquiries</th>
                    <th colSpan={3} style={{ padding: '10px 16px', borderRight: '1px solid #e2e8f0', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Faults</th>
                    <th colSpan={3} style={{ padding: '10px 16px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Site Visits</th>
                  </tr>
                  <tr style={{ background: '#ffffff', textAlign: 'right', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '10px 16px', textAlign: 'left' }}>Enquiries Metric</th>
                    <th style={{ padding: '10px 16px' }}>Average Enquiries</th>
                    <th style={{ padding: '10px 16px' }}>Target</th>
                    <th style={{ padding: '10px 16px', borderRight: '1px solid var(--border)' }}>Variance</th>
                    <th style={{ padding: '10px 16px' }}>Average Faults</th>
                    <th style={{ padding: '10px 16px' }}>Target</th>
                    <th style={{ padding: '10px 16px', borderRight: '1px solid var(--border)' }}>Variance</th>
                    <th style={{ padding: '10px 16px' }}>Average Site Visits</th>
                    <th style={{ padding: '10px 16px' }}>Target</th>
                    <th style={{ padding: '10px 16px' }}>Variance</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--border)', fontWeight: 700 }}>
                    <td style={{ padding: '14px 16px' }}>TOTAL</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>1.89</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>1.00</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#ef4444', background: 'rgba(239, 68, 68, 0.15)', borderRight: '1px solid var(--border)' }}>-0.89</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>6.79</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>5.00</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#ef4444', background: 'rgba(239, 68, 68, 0.15)', borderRight: '1px solid var(--border)' }}>-1.79</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>1.37</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>2.00</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#10b981', background: 'rgba(16, 185, 129, 0.15)' }}>0.63</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* KPI 8: FAULTS TRACKER */}
          <div style={{ border: '1px solid #e2e8f0', background: '#ffffff', padding: '22px', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 800, borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', color: '#0f172a' }}>
              <AlertCircle style={{ color: '#f43f5e' }} size={18} /> KPI 8: Client Faults Tracker
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', color: '#475569', textAlign: 'center', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '10px 16px', textAlign: 'left', borderRight: '1px solid #e2e8f0', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>KPI 4</th>
                    <th colSpan={3} style={{ padding: '10px 16px', borderRight: '1px solid #e2e8f0', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{selectedMonthName}</th>
                    <th colSpan={3} style={{ padding: '10px 16px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Year to Date</th>
                  </tr>
                  <tr style={{ background: '#ffffff', textAlign: 'right', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '10px 16px', textAlign: 'left' }}>Fault Status Summary</th>
                    <th style={{ padding: '10px 16px' }}>New Faults</th>
                    <th style={{ padding: '10px 16px' }}>Open Faults</th>
                    <th style={{ padding: '10px 16px', borderRight: '1px solid var(--border)' }}>Closed</th>
                    <th style={{ padding: '10px 16px' }}>Total Faults</th>
                    <th style={{ padding: '10px 16px' }}>Open</th>
                    <th style={{ padding: '10px 16px' }}>Closed</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--border)', fontWeight: 700 }}>
                    <td style={{ padding: '14px 16px' }}>TOTAL</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>7.00</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#f59e0b' }}>7.00</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#10b981', borderRight: '1px solid var(--border)' }}>0.00</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>36.00</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#f59e0b' }}>19.00</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#10b981' }}>17.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* VIEW 4: STOCK VALUATION */}
      {activeReport === 'stock_valuation' && (
        <div style={{ border: '1px solid #e2e8f0', background: '#ffffff', padding: '24px', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', color: '#0f172a' }}>
            <Package style={{ color: '#0f172a' }} size={18} /> Warehouse Stock Valuation Matrix
          </h2>
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Stock Classification Group</th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current Asset Value</th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Limit/Target Baseline</th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Variance</th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Risk Assessment</th>
              </tr>
            </thead>
            <tbody>
              {stockValues.map(stock => {
                const variance = stock.current - stock.target;
                const isNormal = stock.label.includes('Normal');
                const varianceColor = getVarianceColor(variance, !isNormal);
                const hasRisk = !isNormal && variance > 0;
                return (
                  <tr key={stock.label} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '14px 12px', fontWeight: 600 }}>{stock.label}</td>
                    <td>{formatZar(stock.current)}</td>
                    <td>{formatZar(stock.target)}</td>
                    <td style={{ fontWeight: 700, color: varianceColor }}>{formatZar(variance)}</td>
                    <td>
                      <span style={{
                        padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                        background: hasRisk ? 'rgba(244, 63, 94, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                        color: hasRisk ? '#ef4444' : '#10b981'
                      }}>
                        {hasRisk ? 'OVER LIMIT' : 'HEALTHY'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* DRILLDOWN POPUP MODAL (CENTERED VIEWPORT FIXED BACKDROP WITH SOLID CONTRAST BACKGROUND) */}
      {drilldownModal.isOpen && (
        <ReportsDrilldownModal
          drilldownModal={drilldownModal}
          formatZar={formatZar}
          handleDrilldownSort={handleDrilldownSort}
          handleExportDrilldownToExcel={handleExportDrilldownToExcel}
          renderDrilldownSortIcon={renderDrilldownSortIcon}
          setDrilldownModal={setDrilldownModal}
          sortedDrilldownItems={sortedDrilldownItems}
        />
      )}
      
      {activeReport === 'weekly_reports' && (
        <WeeklyReportsWorkspace />
      )}

      {/* Dynamic Keyframes injection for entry animation */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes modalEntry {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}} />
    </div>
  );
}
