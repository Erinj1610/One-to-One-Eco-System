import EmptyStateBanner from '../components/common/EmptyStateBanner';
import { roundCents, formatNum2, formatZAR } from '../utils/currency';
import OneToOneLoader from '../components/common/OneToOneLoader';
import React, { useState, useMemo, useEffect } from 'react';
import SearchableFilterDropdown from '../components/common/SearchableFilterDropdown';
import TableViewOptions from '../components/common/TableViewOptions';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import PipelinePage from './PipelinePage';
import { 
  User, Building2, Briefcase, TrendingUp, ArrowLeft, Mail, Phone, 
  ExternalLink, FileText, CheckCircle, Clock, Search, Bell, 
  MoreVertical, Calendar, DollarSign, MessageSquare, Send, ChevronRight,
  TrendingDown, Star, Filter, Plus, AlertTriangle, ShieldAlert, Heart, Target,
  X, HelpCircle, Activity, Award, Edit3, Users, ClipboardList,
  ArrowUpDown, ArrowUp, ArrowDown, FolderGit, ShoppingBag, Trash2, Check, MapPin
} from 'lucide-react';
import CrmOverviewTab from '../components/crm/CrmOverviewTab';
import CrmProjectsTab from '../components/crm/CrmProjectsTab';
import CrmActivityTab from '../components/crm/CrmActivityTab';
import CrmFinancialsTab from '../components/crm/CrmFinancialsTab';
import CrmEditClientModal from '../components/crm/CrmEditClientModal';
import CollapsibleAlertSidebar from '../components/common/CollapsibleAlertSidebar';
import MobileCrmViewer from '../components/mobile/MobileCrmViewer';
import DriveFileExplorer from '../components/common/DriveFileExplorer';
import { API_BASE } from '../api_config';

// Date anchor and comparison helpers
const getToday = () => new Date();

const getDaysDiff = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return (getToday() - d) / (1000 * 60 * 60 * 24);
};

export default function CrmPage() {
  const { 
    contacts, 
    setContacts, 
    updateClient,
    addClient,
    deleteClient,
    refreshClients,
    projects, 
    attritionLogs, 
    logAttrition,
    addProject,
    getModuleName,
    isStoreLoading
  } = useStore();
  const { user, userProfile } = useAuth();
  const currentStaffName = useMemo(() => {
    if (userProfile?.name) return userProfile.name;
    if (user?.displayName) return user.displayName;
    if (user?.name) return user.name;
    if (user?.email) {
      const localPart = user.email.split('@')[0];
      return localPart.replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }
    return 'Staff';
  }, [user, userProfile]);

  const navigate = useNavigate();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Dynamic client types state
  const [clientTypes, setClientTypes] = useState([
    { label: 'Architect', value: 'Architect', metadata_json: { color: 'info' } },
    { label: 'Developer', value: 'Developer', metadata_json: { color: 'success' } },
    { label: 'Interior', value: 'Interior', metadata_json: { color: 'warning' } },
    { label: 'Private', value: 'Private', metadata_json: { color: 'default' } }
  ]);

  useEffect(() => {
    fetch(`${API_BASE}/api/lookups/?category=client_type`)
      .then(res => {
        if (res.ok) return res.json();
        throw new Error('Failed to fetch client types');
      })
      .then(data => {
        if (data && data.length > 0) {
          setClientTypes(data);
        }
      })
      .catch(err => console.error("Error loading dynamic client types:", err));
  }, []);

  const typeColors = {};
  clientTypes.forEach(t => {
    typeColors[t.value] = `b-${t.metadata_json?.color || 'default'}`;
  });

  // Page States
  const [selectedClient, setSelectedClient] = useState(null);

  // Deduplicated list of clients strictly from Cloud SQL contacts
  const combinedContacts = useMemo(() => {
    const seenIds = new Set();
    const seenNames = new Set();
    const uniqueList = [];

    (contacts || []).forEach(c => {
      if (!c) return;
      const cId = String(c.id);
      const cName = (c.name || '').trim().toLowerCase();
      if (!seenIds.has(cId) && !seenNames.has(cName)) {
        seenIds.add(cId);
        if (cName) seenNames.add(cName);
        uniqueList.push(c);
      }
    });

    return uniqueList;
  }, [contacts]);

  useEffect(() => {
    if (location.state?.selectedClientId) {
      const target = combinedContacts.find(c => c.id === location.state.selectedClientId || String(c.id) === String(location.state.selectedClientId));
      if (target) setSelectedClient(target);
    } else if (location.state?.selectedClientName) {
      const target = combinedContacts.find(c => (c.name || '').toLowerCase() === (location.state.selectedClientName || '').toLowerCase());
      if (target) setSelectedClient(target);
    }
  }, [location.state, combinedContacts]);

  // Table View Options (Density & Column Toggles)
  const [tableDensity, setTableDensity] = useState(() => {
    return localStorage.getItem('crm_table_density') || 'comfortable';
  });
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const saved = localStorage.getItem('crm_visible_columns');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleToggleColumn = (colId, isVisible) => {
    setVisibleColumns(prev => {
      const updated = { ...prev, [colId]: isVisible };
      localStorage.setItem('crm_visible_columns', JSON.stringify(updated));
      return updated;
    });
  };

  const handleChangeDensity = (newDensity) => {
    setTableDensity(newDensity);
    localStorage.setItem('crm_table_density', newDensity);
  };

  const CRM_TABLE_COLUMNS = useMemo(() => [
    { id: 'clientName', label: 'Client Name', locked: true },
    { id: 'projects', label: 'Projects (Lifetime)' },
    { id: 'revenue', label: 'Lifetime Revenue' },
    { id: 'status', label: 'Status' },
    { id: 'currentProject', label: 'Current Project' },
    { id: 'lastProject', label: 'Last Completed Project' },
    { id: 'lastDate', label: 'Last Completed Date' }
  ], []);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 180);
    return () => clearTimeout(timer);
  }, [search]);

  const [filterType, setFilterType] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed_crm') === 'true';
  });
  const [activeTab, setActiveTab] = useState('overview');
  const [form, setForm] = useState({ name: '', company: '', type: 'Architect', email: '', phone: '' });

  // Edit Client Profile States
  const [isEditingClient, setIsEditingClient] = useState(false);
  const [editClientData, setEditClientData] = useState(null);

  // Client Projects table sort states
  const [projSortField, setProjSortField] = useState('name');
  const [projSortDirection, setProjSortDirection] = useState('asc');

  // Project tab date filters
  const [projDatePreset, setProjDatePreset] = useState('all');
  const [projStartDate, setProjStartDate] = useState('');
  const [projEndDate, setProjEndDate] = useState('');

  const handleProjSort = (field) => {
    if (projSortField === field) {
      setProjSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setProjSortField(field);
      setProjSortDirection('asc');
    }
  };

  const renderProjSortIcon = (field) => {
    if (projSortField !== field) return <ArrowUpDown size={12} style={{ marginLeft: '4px', opacity: 0.5 }} />;
    return projSortDirection === 'asc' 
      ? <ArrowUp size={12} style={{ marginLeft: '4px', color: 'var(--text-info)' }} />
      : <ArrowDown size={12} style={{ marginLeft: '4px', color: 'var(--text-info)' }} />;
  };

  // Activity Log States
  const [newActivityText, setNewActivityText] = useState('');
  const [newActivityType, setNewActivityType] = useState('Call');
  const [activityFilterType, setActivityFilterType] = useState('All');
  const [editingActivityId, setEditingActivityId] = useState(null);
  const [editingActivityText, setEditingActivityText] = useState('');
  const [editingActivityType, setEditingActivityType] = useState('Note');
  const [clientActivities, setClientActivities] = useState([]);

  useEffect(() => {
    if (selectedClient) {
      setEditClientData({
        name: selectedClient.name || '',
        company: selectedClient.company || '',
        type: selectedClient.type || 'Private',
        email: selectedClient.email || '',
        phone: selectedClient.phone || '',
        statedGoal: selectedClient.statedGoal || '',
        nps: selectedClient.nps || '',
        totalValue: selectedClient.totalValue || 0,
        annualRevenue: selectedClient.annualRevenue || 0
      });
      // Load activities from contact record
      setClientActivities(selectedClient.activities || []);
      setNewActivityText('');
      setEditingActivityId(null);
    }
  }, [selectedClient?.id]);

  const handleSaveClient = async () => {
    if (!editClientData.name.trim()) {
      showToast("Client name is required!");
      return;
    }
    const payload = {
      name: editClientData.name.trim(),
      company: editClientData.company || editClientData.name.trim(),
      type: editClientData.type || 'Private',
      email: editClientData.email || '',
      phone: editClientData.phone || '',
      statedGoal: editClientData.statedGoal || '',
      nps: editClientData.nps !== '' && editClientData.nps !== null ? Number(editClientData.nps) : null,
      totalValue: Number(editClientData.totalValue || 0),
      annualRevenue: Number(editClientData.annualRevenue || 0)
    };

    if (selectedClient) {
      if (updateClient) {
        await updateClient(selectedClient.id, payload);
      }
      setSelectedClient(prev => ({ ...prev, ...payload }));
    }
    setIsEditingClient(false);
    showToast("Client profile updated successfully!");
  };

  // Global Date Filters (Pipeline Aligned)
  const [datePreset, setDatePreset] = useState('All Time'); // 'All Time', 'Last Week', 'Last 30 Days', 'Financial Year', 'Custom'
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  // Pagination / Full List Toggle State
  const [showAllClients, setShowAllClients] = useState(false);

  // Clickable KPI Modals
  const [kpiModal, setKpiModal] = useState(null); // { title: string, clientIds: number[] }
  const [activeKpiFilter, setActiveKpiFilter] = useState(null); // null, 'total', 'active', 'vip', 'inactive', 'lost'
  const [finDatePreset, setFinDatePreset] = useState('All');
  const [finStartDate, setFinStartDate] = useState('');
  const [finEndDate, setFinEndDate] = useState('');

  // Custom Interactive States for Behavioral Prompts and Post-Mortems
  const [toasts, setToasts] = useState([]);
  const [resolvedAlerts, setResolvedAlerts] = useState([]);
  const [activeNudge, setActiveNudge] = useState(null); // { type: 'reciprocity' | 'consistency', client }
  const [nudgeSubject, setNudgeSubject] = useState('');
  const [nudgeBody, setNudgeBody] = useState('');
  const [postMortemClient, setPostMortemClient] = useState(null); // client metadata for pop-up gate
  const [lossReason, setLossReason] = useState('Price');
  const [lossNotes, setLossNotes] = useState('');

  // Toast Helper
  const showToast = (message) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Date filter range calculation
  const dateFilterRange = useMemo(() => {
    const now = getToday();
    let start = null;
    let end = null;
    if (datePreset === 'Last Week') {
      start = new Date(now);
      start.setDate(now.getDate() - 7);
      end = now;
    } else if (datePreset === 'Last 30 Days') {
      start = new Date(now);
      start.setDate(now.getDate() - 30);
      end = now;
    } else if (datePreset === 'Financial Year') {
      const yr = now.getMonth() >= 2 ? now.getFullYear() : now.getFullYear() - 1;
      start = new Date(yr, 2, 1);
      end = new Date(yr + 1, 1, 28, 23, 59, 59);
    } else if (datePreset === 'Custom') {
      start = customStart ? new Date(customStart) : null;
      end = customEnd ? new Date(customEnd + 'T23:59:59') : null;
    }
    return { start, end };
  }, [datePreset, customStart, customEnd]);

  // Dynamic Contact Enrichment & YoY Spend calculations
  const clientData = useMemo(() => {
    const now = getToday();
    const fyStartYear = now.getMonth() >= 2 ? now.getFullYear() : now.getFullYear() - 1;
    const fyStart = new Date(fyStartYear, 2, 1);

    const allProjectsList = Object.values(projects || {});

    return combinedContacts.map(c => {
      const cNameLower = (c.name || '').trim().toLowerCase();
      const cCompanyLower = (c.company || '').trim().toLowerCase();

      const matchesThisClient = (val) => {
        if (!val) return false;
        const vLower = String(val).trim().toLowerCase();
        return (cNameLower && vLower === cNameLower) || (cCompanyLower && vLower === cCompanyLower);
      };

      // Find all projects linked to this client via project.client, designFees, or orders
      const clientProjectsList = allProjectsList.filter(p => {
        if (matchesThisClient(p.client)) return true;
        const hasFee = (p.designFees || []).some(df => matchesThisClient(df.companyName) || matchesThisClient(df.contactPerson) || matchesThisClient(df.client) || matchesThisClient(df.company));
        const hasOrd = (p.orders || []).some(o => matchesThisClient(o.client) || matchesThisClient(o.clientCompany) || matchesThisClient(o.clientContact) || matchesThisClient(o.companyName));
        return hasFee || hasOrd;
      });
      
      // Calculate active projects and details
      const activeProjectObj = clientProjectsList.find(p => p.complete !== 'Complete' && p.status !== 'Complete');
      const activeProjectName = activeProjectObj ? activeProjectObj.name : '—';
      
      // Find completed projects
      const completedProjectsList = clientProjectsList
        .filter(p => p.complete === 'Complete' || p.status === 'Complete')
        .sort((a, b) => new Date(b.completedDate || b.start || 0) - new Date(a.completedDate || a.start || 0));
      
      const lastCompletedProjectObj = completedProjectsList[0];
      const lastCompletedProjectName = lastCompletedProjectObj ? lastCompletedProjectObj.name : '—';
      const lastCompletedProjectDate = lastCompletedProjectObj ? (lastCompletedProjectObj.completedDate || lastCompletedProjectObj.deadline || '—') : '—';

      // True Spend Calculations across Orders + Design Fees
      let dynamicLtv = 0;
      let dynamicYtd = 0;
      let latestActivityDateStr = c.lastProjectDate || c.lastContactDate || '';

      clientProjectsList.forEach(p => {
        const pStart = p.start && p.start !== '—' ? new Date(p.start) : null;
        if (pStart && !isNaN(pStart.getTime())) {
          if (!latestActivityDateStr || pStart > new Date(latestActivityDateStr)) {
            latestActivityDateStr = p.start;
          }
        }

        // Sum scoped design fees
        (p.designFees || []).forEach(df => {
          if (matchesThisClient(p.client) || matchesThisClient(df.companyName) || matchesThisClient(df.contactPerson) || matchesThisClient(df.client) || matchesThisClient(df.company)) {
            const feeVal = Number(df.feeValue || 0);
            dynamicLtv += feeVal;
            const dfDate = df.date ? new Date(df.date) : pStart;
            if (dfDate && !isNaN(dfDate.getTime()) && dfDate >= fyStart) {
              dynamicYtd += feeVal;
            }
          }
        });

        // Sum scoped product orders (filter out sub-orders to prevent double counting with master order)
        (p.orders || []).forEach(o => {
          const isSub = o.is_sub_order === true || o.isSubOrder === true || (o.parent_po_number && String(o.parent_po_number).trim() !== String(o.id).trim()) || /-\d{3,}-\d{1,2}$/.test(String(o.id || ''));
          if (isSub) return;
          if (matchesThisClient(p.client) || matchesThisClient(o.client) || matchesThisClient(o.clientCompany) || matchesThisClient(o.clientContact) || matchesThisClient(o.companyName)) {
            const ordVal = Number(o.value || 0);
            dynamicLtv += ordVal;
            const oDateStr = o.orderDate || o.pfDate || o.quotationSentDate || (o.payments && o.payments[0]?.date) || p.start;
            const oDate = oDateStr && oDateStr !== '—' ? new Date(oDateStr) : pStart;
            if (oDate && !isNaN(oDate.getTime())) {
              if (!latestActivityDateStr || oDate > new Date(latestActivityDateStr)) {
                latestActivityDateStr = oDateStr;
              }
              if (oDate >= fyStart) {
                dynamicYtd += ordVal;
              }
            } else if (!oDate && activeProjectObj) {
              // If active project order has no explicit date, count in current YTD
              dynamicYtd += ordVal;
            }
          }
        });
      });

      const calculatedLtv = dynamicLtv > 0 ? roundCents(dynamicLtv) : Number(c.lifetimeRevenue || c.totalValue || 0);
      const calculatedYtd = dynamicYtd > 0 ? roundCents(dynamicYtd) : Number(c.annualRevenue || 0);

      // Filter by Date Range if active
      let passDateFilter = true;
      const { start, end } = dateFilterRange;
      if (start || end) {
        const refDateStr = latestActivityDateStr || c.lastContactDate || c.lastProjectDate || c.dateStarted;
        const contactActiveDate = refDateStr ? new Date(refDateStr) : null;
        if (!contactActiveDate || isNaN(contactActiveDate.getTime())) {
          passDateFilter = false;
        } else {
          if (start && contactActiveDate < start) passDateFilter = false;
          if (end && contactActiveDate > end) passDateFilter = false;
        }
      }

      // HEALTH SCORE TRAFFIC LIGHT LOGIC
      // Green (Active): Explicitly has an active project OR active status with recent activity
      // Yellow (Dormant): Has completed projects, none currently active
      // Red (Inactive / Churned): Explicitly marked 'Inactive' or 0 projects and dormant > 12 months
      const hasActiveProject = Boolean(activeProjectObj);
      const lastProjDiff = getDaysDiff(latestActivityDateStr || c.lastProjectDate);
      const lastContactDiff = getDaysDiff(c.lastContactDate);

      let health = 'Green';
      if (c.status === 'Inactive') {
        health = 'Red';
      } else if (hasActiveProject) {
        health = 'Green';
      } else if (clientProjectsList.length > 0) {
        health = (lastProjDiff !== null && lastProjDiff <= 180) ? 'Green' : 'Yellow';
      } else {
        health = (lastContactDiff !== null && lastContactDiff <= 180) ? 'Green' : 'Yellow';
      }

      return {
        ...c,
        projects: clientProjectsList.length,
        lifetimeRevenue: calculatedLtv,
        totalValue: calculatedLtv,
        annualRevenue: calculatedYtd,
        health,
        hasActiveProject,
        activeProjectName,
        lastCompletedProjectName,
        lastCompletedProjectDate,
        lastProjDiff: lastProjDiff ?? 999,
        lastContactDiff: lastContactDiff ?? 999,
        passDateFilter,
        projectsList: clientProjectsList
      };
    }).sort((a, b) => (b.totalValue - a.totalValue) || (b.projects - a.projects) || a.name.localeCompare(b.name));
  }, [combinedContacts, projects, dateFilterRange]);

  // Apply filters for Search, Category, and Dates
  const filteredClients = useMemo(() => {
    const q = debouncedSearch.toLowerCase().trim();
    return clientData.filter(c => {
      const matchSearch = !q || (c.name || '').toLowerCase().includes(q) || (c.company || '').toLowerCase().includes(q) || (c.activeProjectName || '').toLowerCase().includes(q);
      const matchType = filterType === 'All' || c.type === filterType;
      return matchSearch && matchType && c.passDateFilter;
    });
  }, [clientData, debouncedSearch, filterType]);

  // Segmented calculations for Top KPI Cards (Clickable)
  const funnels = useMemo(() => {
    const totalCount = filteredClients.length;
    const activeClients = filteredClients.filter(c => c.status !== 'Inactive' && c.hasActiveProject);
    const vipClients = filteredClients.filter(c => c.status !== 'Inactive' && (c.projects >= 3 || c.totalValue >= 500000));
    const inactiveClients = filteredClients.filter(c => c.status !== 'Inactive' && !c.hasActiveProject);
    const lostClients = filteredClients.filter(c => c.status === 'Inactive');
    const topRevenueClients = [...filteredClients].sort((a, b) => b.totalValue - a.totalValue).slice(0, 5);

    return {
      totalCount,
      activeClients,
      vipClients,
      inactiveClients,
      lostClients,
      topRevenueClients
    };
  }, [filteredClients]);

  // ATTRITION ANALYTICS COMPUTATION
  const attritionStats = useMemo(() => {
    const total = (attritionLogs || []).length;
    if (total === 0) return { total: 0, price: 0, friction: 0, competitor: 0, other: 0 };
    
    const price = attritionLogs.filter(l => l.reason === 'Price').length;
    const friction = attritionLogs.filter(l => l.reason === 'PM friction').length;
    const competitor = attritionLogs.filter(l => l.reason === 'Competitor').length;
    const other = attritionLogs.filter(l => l.reason === 'Other').length;

    return {
      total,
      price: Math.round((price / total) * 100),
      friction: Math.round((friction / total) * 100),
      competitor: Math.round((competitor / total) * 100),
      other: Math.round((other / total) * 100)
    };
  }, [attritionLogs]);

  // Filter by active KPI card
  const kpiFilteredClients = useMemo(() => {
    if (!activeKpiFilter || activeKpiFilter === 'total') return filteredClients;
    if (activeKpiFilter === 'active') {
      return filteredClients.filter(c => c.status !== 'Inactive' && c.hasActiveProject);
    }
    if (activeKpiFilter === 'vip') {
      return filteredClients.filter(c => c.status !== 'Inactive' && (c.projects >= 3 || c.totalValue >= 500000));
    }
    if (activeKpiFilter === 'inactive') {
      return filteredClients.filter(c => c.status !== 'Inactive' && !c.hasActiveProject);
    }
    if (activeKpiFilter === 'lost') {
      return filteredClients.filter(c => c.status === 'Inactive');
    }
    return filteredClients;
  }, [filteredClients, activeKpiFilter]);

  // Directory Pagination
  const pageSize = 25;
  const directoryDisplayList = useMemo(() => {
    if (showAllClients) return kpiFilteredClients;
    return kpiFilteredClients.slice(0, pageSize);
  }, [kpiFilteredClients, showAllClients]);

  // Interactive Action Nudge and Churn Resolvers
  const handleResolveAlert = async (clientId, touchpointText) => {
    const todayIso = getToday().toISOString().split('T')[0];
    setResolvedAlerts(prev => [...prev, clientId]);
    if (updateClient && clientId) {
      await updateClient(clientId, {
        lastContactDate: todayIso,
        lastContactSummary: touchpointText,
        status: 'Active'
      });
    }
  };

  const openReciprocityNudge = (client) => {
    setNudgeSubject(`Follow-up & Lighting Portfolio Update for ${client.company || client.name}`);
    setNudgeBody(`Hi ${client.name.split(' ')[0]},\n\nI hope you are doing well!\n\nWe wanted to check in and share our latest architectural lighting specifications and project portfolio updates with you.\n\nLet us know if you have any upcoming projects where we can assist with lighting design or BOQ schedules.\n\nBest regards,\n1-to-1 Lighting Design`);
    setActiveNudge({ type: 'reciprocity', client });
  };

  const openConsistencyNudge = (client) => {
    setNudgeSubject(`Check-in: ${client.company || client.name} Upcoming Projects`);
    setNudgeBody(`Hi ${client.name.split(' ')[0]},\n\nI hope everything is going well on your end.\n\nFollowing up on your goal (${client.statedGoal}), we wanted to check in on your upcoming project timeline so we can align our design and specification capacity ahead of time.\n\nBest regards,\n1-to-1 Lighting Design`);
    setActiveNudge({ type: 'consistency', client });
  };

  const handleSendNudge = () => {
    if (!activeNudge) return;
    const { client, type } = activeNudge;
    const logText = type === 'reciprocity' 
      ? 'Sent portfolio & specification update (Retention Follow-up)'
      : `Check-in regarding stated goal: "${client.statedGoal}"`;

    handleResolveAlert(client.id, logText);
    setActiveNudge(null);
    showToast(`Follow-up logged for ${client.name}!`);
  };

  const handleConfirmLoss = async () => {
    if (!postMortemClient) return;
    const todayIso = getToday().toISOString().split('T')[0];
    logAttrition(postMortemClient.id, postMortemClient.name, lossReason, lossNotes);
    const updatePayload = {
      status: 'Inactive',
      lastContactDate: todayIso,
      lastContactSummary: `Post-Mortem: Marked inactive due to ${lossReason}`
    };
    if (updateClient && postMortemClient.id) {
      await updateClient(postMortemClient.id, updatePayload);
    }
    showToast(`Post-Mortem logged successfully. ${postMortemClient.name} is now marked Inactive.`);
    setPostMortemClient(null);
    setLossNotes('');
  };

  const addContact = async () => {
    if (!form.name || !form.name.trim()) return;
    const todayIso = getToday().toISOString().split('T')[0];
    const newClientPayload = {
      ...form,
      name: form.name.trim(),
      company: form.company || form.name.trim(),
      status: 'Active',
      lastProjectDate: null,
      lastContactDate: todayIso,
      lastContactSummary: 'Added new account profile to CRM',
      statedGoal: '',
      annualRevenue: 0,
      lifetimeRevenue: 0,
      orderGapMonths: null,
      nps: null,
      dateStarted: todayIso,
      avgPaymentDelayDays: null,
      activities: []
    };
    if (addClient) {
      const created = await addClient(newClientPayload);
      if (created) {
        setSelectedClient(created);
      }
    }
    setForm({ name: '', company: '', type: 'Architect', email: '', phone: '' });
    setShowModal(false);
    showToast('New client successfully created!');
  };

  // Render health color badge helper
  const renderHealthBadge = (health) => {
    const config = {
      Green: { bg: 'rgba(34,197,94,0.1)', color: '#22c55e', text: 'Active' },
      Yellow: { bg: 'rgba(234,179,8,0.1)', color: '#eab308', text: 'Dormant' },
      Red: { bg: 'rgba(239,68,68,0.1)', color: '#ef4444', text: 'Inactive' }
    };
    const c = config[health] || config.Green;
    return (
      <span style={{ 
        display: 'inline-flex', 
        alignItems: 'center', 
        gap: '6px', 
        padding: '4px 8px', 
        borderRadius: '12px', 
        fontSize: '11px', 
        fontWeight: 600, 
        background: c.bg, 
        color: c.color 
      }}>
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: c.color }}></span>
        {c.text}
      </span>
    );
  };

  const clientProjects = useMemo(() => {
    if (!selectedClient) return [];
    const clientNameLower = (selectedClient.name || '').toLowerCase();
    const clientCompanyLower = (selectedClient.company || '').toLowerCase();

    const matchesClient = (cName) => {
      if (!cName) return false;
      const lower = String(cName).toLowerCase();
      return lower === clientNameLower || (clientCompanyLower && lower === clientCompanyLower);
    };

    let rawList = Object.values(projects).filter(p => {
      if (matchesClient(p.client)) return true;
      const hasLinkedFee = (p.designFees || []).some(df => matchesClient(df.companyName) || matchesClient(df.contactPerson) || matchesClient(df.client));
      const hasLinkedOrder = (p.orders || []).some(o => matchesClient(o.supplier) || matchesClient(o.client) || matchesClient(o.companyName));
      return hasLinkedFee || hasLinkedOrder;
    }).map(p => {
      // Scope design fees and orders strictly for this client
      const scopedFees = (p.designFees || []).filter(df => 
        matchesClient(p.client) || matchesClient(df.companyName) || matchesClient(df.contactPerson) || matchesClient(df.client)
      );
      const scopedOrders = (p.orders || []).filter(o => 
        matchesClient(p.client) || matchesClient(o.supplier) || matchesClient(o.client) || matchesClient(o.companyName)
      );

      return {
        ...p,
        scopedDesignFees: scopedFees,
        scopedOrders: scopedOrders
      };
    });

    // Apply date range filters based on start date
    if (projDatePreset === 'week') {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      rawList = rawList.filter(p => p.start && new Date(p.start) >= oneWeekAgo);
    } else if (projDatePreset === 'month') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      rawList = rawList.filter(p => p.start && new Date(p.start) >= thirtyDaysAgo);
    } else if (projDatePreset === 'fy') {
      const now = new Date();
      const currentYear = now.getFullYear();
      const fyStart = now.getMonth() >= 2 ? new Date(currentYear, 2, 1) : new Date(currentYear - 1, 2, 1);
      const fyEnd = now.getMonth() >= 2 ? new Date(currentYear + 1, 1, 28) : new Date(currentYear, 1, 28);
      rawList = rawList.filter(p => {
        if (!p.start) return false;
        const d = new Date(p.start);
        return d >= fyStart && d <= fyEnd;
      });
    } else if (projDatePreset === 'custom') {
      if (projStartDate) {
        rawList = rawList.filter(p => p.start && new Date(p.start) >= new Date(projStartDate));
      }
      if (projEndDate) {
        rawList = rawList.filter(p => p.start && new Date(p.start) <= new Date(projEndDate + 'T23:59:59'));
      }
    }

    if (!projSortField) return rawList;
    const stagesList = ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Snags', 'Complete'];

    const getVal = (p, field) => {
      switch (field) {
        case 'name':
          return (p.name || '').toLowerCase();
        case 'client':
          return (p.client || '').toLowerCase();
        case 'projectType':
          return (p.projectType || '').toLowerCase();
        case 'designFees':
          return p.scopedDesignFees?.length || 0;
        case 'orders':
          return p.scopedOrders?.length || 0;
        case 'stage': {
          const idx = stagesList.indexOf(p.stage);
          return idx === -1 ? 0 : idx;
        }
        case 'margin': {
          let totalValue = p.feeValue || 0;
          let actualMargin = p.actualMargin || 18;
          if (p.scopedDesignFees && p.scopedOrders) {
            const dfVal = p.scopedDesignFees.reduce((sum, d) => sum + (d.feeValue || 0), 0);
            const masterOrders = p.scopedOrders.filter(o => !o.is_sub_order && !o.isSubOrder && !/-\d{3,}-\d{1,2}$/.test(String(o.id || '')));
            const ordsToSum = masterOrders.length > 0 ? masterOrders : p.scopedOrders;
            const poVal = ordsToSum.reduce((sum, o) => sum + (o.value || 0), 0);
            totalValue = dfVal + poVal;
            const totalCost = p.scopedDesignFees.reduce((sum, d) => sum + (d.feeValue * (1 - (d.margin || 18)/100)), 0) +
                              ordsToSum.reduce((sum, o) => sum + (o.value * 0.8), 0);
            actualMargin = totalValue > 0 ? Math.round(((totalValue - totalCost) / totalValue) * 100) : 18;
          }
          return actualMargin;
        }
        case 'status':
          return (p.status || '').toLowerCase();
        case 'outstanding': {
          let totalValue = 0;
          let totalOutstanding = 0;
          if (p.scopedDesignFees && p.scopedOrders) {
            const dfVal = p.scopedDesignFees.reduce((sum, d) => sum + (d.feeValue || 0), 0);
            const dfPaid = p.scopedDesignFees.reduce((sum, d) => sum + (d.paid || 0), 0);
            const masterOrders = p.scopedOrders.filter(o => !o.is_sub_order && !o.isSubOrder && !/-\d{3,}-\d{1,2}$/.test(String(o.id || '')));
            const ordsToSum = masterOrders.length > 0 ? masterOrders : p.scopedOrders;
            const poVal = ordsToSum.reduce((sum, o) => sum + (o.value || 0), 0);
            const poPaid = ordsToSum.reduce((sum, o) => sum + (o.paid || 0), 0);
            totalValue = dfVal + poVal;
            totalOutstanding = Math.max(0, totalValue - (dfPaid + poPaid));
          }
          return totalOutstanding;
        }
        default:
          return '';
      }
    };

    return [...rawList].sort((a, b) => {
      const valA = getVal(a, projSortField);
      const valB = getVal(b, projSortField);

      if (valA < valB) return projSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return projSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [projects, selectedClient, projSortField, projSortDirection, projDatePreset, projStartDate, projEndDate]);

  const velocityRhythm = useMemo(() => {
    if (!clientProjects || clientProjects.length <= 1) {
      return '—';
    }

    const dates = clientProjects
      .map(p => p.start ? new Date(p.start) : null)
      .filter(d => d && !isNaN(d.getTime()))
      .sort((a, b) => a - b);
    
    if (dates.length <= 1) {
      return '—';
    }

    let totalDiffMonths = 0;
    for (let i = 1; i < dates.length; i++) {
      const diffTime = Math.abs(dates[i] - dates[i-1]);
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      totalDiffMonths += (diffDays / 30.4);
    }
    const avgGap = Math.max(1, Math.round(totalDiffMonths / (dates.length - 1)));
    return `Averages every ${avgGap} ${avgGap === 1 ? 'month' : 'months'}`;
  }, [clientProjects]);

  const dateStartedDisplay = useMemo(() => {
    if (!selectedClient) return '';
    const projectDates = clientProjects
      .map(p => p.start ? new Date(p.start) : null)
      .filter(d => d && !isNaN(d.getTime()))
      .sort((a, b) => a - b);
    
    if (projectDates.length > 0) {
      return projectDates[0].toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    
    if (selectedClient.dateStarted && selectedClient.dateStarted !== '2026-05-19') {
      try {
        return new Date(selectedClient.dateStarted).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
      } catch (e) {
        return selectedClient.dateStarted;
      }
    }
    return 'No date registered';
  }, [clientProjects, selectedClient]);

  const lastContactDisplay = useMemo(() => {
    if (!selectedClient) return '';
    if (selectedClient.activities && selectedClient.activities.length > 0) {
      const sortedActs = [...selectedClient.activities].sort((a, b) => new Date(b.date) - new Date(a.date));
      const latest = sortedActs[0];
      return `${latest.date} - ${latest.text}`;
    }
    if (selectedClient.lastContactDate && selectedClient.lastContactDate !== '2026-05-19') {
      return `${selectedClient.lastContactDate} - ${selectedClient.lastContactSummary || 'Contact touchpoint'}`;
    }
    return '—';
  }, [selectedClient]);



  // GLOBAL VIEW
  if (!selectedClient) {
    if (isMobile) {
      return (
        <div className="animation-fade-in" style={{ width: '100%', maxWidth: '100%' }}>
          <MobileCrmViewer contacts={contacts} projects={projects} onRefresh={refreshClients} />
        </div>
      );
    }

    return (
      <div className="animation-fade-in" style={{ display: 'grid', gridTemplateColumns: isSidebarCollapsed ? '1fr 50px' : '1fr 340px', gap: '24px', alignItems: 'start' }}>
        <div style={{ minWidth: 0, position: 'relative' }}>
        {/* Success Toasts container */}
        <div style={{ position: 'fixed', top: '20px', right: '20px', zIndex: 1000, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {toasts.map(t => (
            <div key={t.id} className="animation-fade-in" style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)', padding: '12px 24px', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle size={16} color="var(--text-success)" />
              {t.message}
            </div>
          ))}
        </div>

        {/* Title & Filter Bar Header */}
          {/* Title & Filter Bar Header */}
          <div style={{ background: 'transparent', marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <span style={{ 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    padding: '3px 8px', 
                    borderRadius: '4px', 
                    fontSize: '11px', 
                    fontWeight: 700, 
                    letterSpacing: '0.08em', 
                    textTransform: 'uppercase', 
                    background: '#f1f5f9', 
                    color: '#475569', 
                    border: '1px solid #e2e8f0' 
                  }}>
                    CRM SUITE
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                    Client directory, retention analytics, and relationship management
                  </span>
                </div>
                <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}>
                  {getModuleName('crm', 'CRM')} Directory Hub
                </h1>
              </div>

              {/* Date Filters & Custom Range */}
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '10px', 
                flexWrap: 'wrap',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '6px 10px',
                boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
              }}>
                <div style={{ display: 'flex', background: '#f8fafc', borderRadius: '6px', padding: '2px', border: '1px solid #e2e8f0', gap: '3px' }}>
                  {['All Time', 'Last Week', 'Last 30 Days', 'Financial Year'].map(preset => {
                    const isActive = datePreset === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        style={{ 
                          border: 'none', 
                          background: isActive ? '#0f172a' : 'transparent', 
                          color: isActive ? '#ffffff' : '#64748b', 
                          fontSize: '11.5px', 
                          padding: '4px 10px',
                          borderRadius: '4px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                        onClick={() => setDatePreset(preset)}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="date"
                    className="form-control"
                    style={{ width: '125px', height: '28px', padding: '2px 8px', fontSize: '11px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#0f172a' }}
                    value={customStart}
                    onChange={e => { setCustomStart(e.target.value); setDatePreset('Custom'); }}
                  />
                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>to</span>
                  <input
                    type="date"
                    className="form-control"
                    style={{ width: '125px', height: '28px', padding: '2px 8px', fontSize: '11px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#0f172a' }}
                    value={customEnd}
                    onChange={e => { setCustomEnd(e.target.value); setDatePreset('Custom'); }}
                  />
                </div>
              </div>
            </div>
          </div>        {/* Clickable Intelligent KPI Funnel Cards (FLUID PROPORTIONAL) */}
          {/* Clickable Intelligent KPI Funnel Cards (Modern Architectural Grid) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px', marginBottom: '20px' }}>
            {/* Total Clients */}
            <div
              className="clickable"
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'total' ? null : 'total')}
              style={{
                background: '#ffffff',
                padding: '16px 18px',
                borderRadius: '12px',
                border: activeKpiFilter === 'total' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
                boxShadow: activeKpiFilter === 'total' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>
                  TOTAL DIRECTORY
                </span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Building2 size={14} color="#0f172a" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                {funnels.totalCount} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>clients</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                {funnels.activeClients.length} active · {funnels.inactiveClients.length} dormant
              </div>
            </div>

            {/* Active in Pipeline */}
            <div
              className="clickable"
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'active' ? null : 'active')}
              style={{
                background: '#ffffff',
                padding: '16px 18px',
                borderRadius: '12px',
                border: activeKpiFilter === 'active' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
                boxShadow: activeKpiFilter === 'active' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>
                  ACTIVE CLIENTS
                </span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <TrendingUp size={14} color="#2563eb" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                {funnels.activeClients.length} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>accounts</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                R {formatNum2(funnels.activeClients.reduce((a,c)=>a+(c.totalValue||0),0))} aggregate LTV
              </div>
            </div>

            {/* VIP Tier */}
            <div
              className="clickable"
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'vip' ? null : 'vip')}
              style={{
                background: '#ffffff',
                padding: '16px 18px',
                borderRadius: '12px',
                border: activeKpiFilter === 'vip' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
                boxShadow: activeKpiFilter === 'vip' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>
                  VIP KEY ACCOUNTS
                </span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Award size={14} color="#d97706" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                {funnels.vipClients.length} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>partners</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                Premier architectural accounts
              </div>
            </div>

            {/* Inactive Clients */}
            <div
              className="clickable"
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'inactive' ? null : 'inactive')}
              style={{
                background: '#ffffff',
                padding: '16px 18px',
                borderRadius: '12px',
                border: activeKpiFilter === 'inactive' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
                boxShadow: activeKpiFilter === 'inactive' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>
                  INACTIVE ACCOUNTS
                </span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={14} color="#64748b" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                {funnels.inactiveClients.length} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>dormant</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                Clients without active projects
              </div>
            </div>

            {/* Lost Clients */}
            <div
              className="clickable"
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'lost' ? null : 'lost')}
              style={{
                background: '#ffffff',
                padding: '16px 18px',
                borderRadius: '12px',
                border: activeKpiFilter === 'lost' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
                boxShadow: activeKpiFilter === 'lost' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>
                  LOST OPPORTUNITIES
                </span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={14} color="#dc2626" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#dc2626', fontFamily: 'monospace' }}>
                {funnels.lostClients.length} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>lost</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                Lost quote portfolio opportunities
              </div>
            </div>
          </div>        <div className="crm-grid" style={{ marginTop: '20px' }}>
          {/* Main List */}
          <div>
            <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)' }}>
              
              {/* TIER 1: TOP FILTER TOOLBAR */}
              <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)', letterSpacing: '0.02em' }}>
                  Client Directory Database
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {activeKpiFilter && (
                    <button 
                      className="btn btn-sm btn-ghost" 
                      onClick={() => setActiveKpiFilter(null)}
                      style={{ fontSize: '11px', color: 'var(--text-danger)', display: 'flex', alignItems: 'center', gap: '4px', border: 'none', background: 'none', cursor: 'pointer' }}
                    >
                      Clear Metric Filter ({activeKpiFilter})
                    </button>
                  )}
                  <SearchableFilterDropdown
                    value={filterType}
                    onChange={setFilterType}
                    options={clientTypes.map(t => ({ value: t.value, label: t.label }))}
                    allLabel="All Categories"
                    width="150px"
                  />
                  <div style={{ position: 'relative' }}>
                    <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                    <input type="search" className="form-control" style={{ width: '220px', paddingLeft: '32px' }} placeholder="Search clients or projects..." value={search} onChange={e => setSearch(e.target.value)} />
                  </div>
                  <TableViewOptions 
                    storageKey="crm"
                    columns={CRM_TABLE_COLUMNS}
                    visibleColumns={visibleColumns}
                    onToggleColumn={handleToggleColumn}
                    density={tableDensity}
                    onChangeDensity={handleChangeDensity}
                  />
                  <button className="btn btn-sm" style={{ background: "#0f172a", color: "#ffffff", border: "1px solid #0f172a", height: "32px", padding: "0 16px", borderRadius: "8px", fontWeight: 600, fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "6px" }} onClick={() => setShowModal(true)}><Plus size={14} /> New Contact</button>
                </div>
              </div>

              {/* TIER 2: FULL-BLEED LEDGER TABLE */}
              <div style={{ overflowX: 'auto', maxHeight: '68vh', position: 'relative' }}>
                <table className={`table ${tableDensity === 'compact' ? 'density-compact' : ''}`} style={{ margin: 0, width: '100%', fontSize: tableDensity === 'compact' ? '11.5px' : '12.5px', borderCollapse: 'collapse' }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: '#f8fafc' }}>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '10px 14px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b', whiteSpace: 'nowrap' }}>Client Name</th>
                      {visibleColumns.projects !== false && (
                        <th style={{ padding: '10px 14px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b', whiteSpace: 'nowrap', textAlign: 'center' }}>Projects (Lifetime)</th>
                      )}
                      {visibleColumns.revenue !== false && (
                        <th style={{ padding: '10px 14px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b', whiteSpace: 'nowrap' }}>Lifetime Revenue</th>
                      )}
                      {visibleColumns.status !== false && (
                        <th style={{ padding: '10px 14px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b', whiteSpace: 'nowrap' }}>Status</th>
                      )}
                      {visibleColumns.currentProject !== false && (
                        <th style={{ padding: '10px 14px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b', whiteSpace: 'nowrap' }}>Current Project</th>
                      )}
                      {visibleColumns.lastProject !== false && (
                        <th style={{ padding: '10px 14px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b', whiteSpace: 'nowrap' }}>Last Completed Project</th>
                      )}
                      {visibleColumns.lastDate !== false && (
                        <th style={{ padding: '10px 14px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b', whiteSpace: 'nowrap' }}>Last Completed Date</th>
                      )}
                    </tr>
                  </thead>                <tbody>
                  {directoryDisplayList.map(c => (
                    <tr key={c.id} className="clickable hover-row" onClick={() => setSelectedClient(c)}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="av" style={{ background: c.health === 'Green' ? 'var(--bg-success)' : c.health === 'Yellow' ? 'var(--bg-warning)' : 'var(--bg-danger)', color: c.health === 'Green' ? '#22c55e' : c.health === 'Yellow' ? '#eab308' : '#ef4444', fontWeight: 700 }}>
                            {c.name.substring(0,2).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{c.company} • <span className={`badge ${typeColors[c.type] || 'b-default'}`} style={{ padding: '0px 4px', fontSize: '9px' }}>{c.type}</span></div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, textAlign: 'center' }}>{c.projects}</td>
                      <td style={{ fontWeight: 600 }}>R {formatNum2((c.lifetimeRevenue || 0))}</td>
                      <td>{renderHealthBadge(c.health)}</td>
                      <td 
                        style={{ 
                          fontWeight: 500, 
                          color: c.activeProjectName !== '—' ? 'var(--text-info)' : 'var(--text-secondary)',
                          cursor: c.activeProjectName !== '—' ? 'pointer' : 'default'
                        }}
                        onClick={(e) => {
                          if (c.activeProjectName !== '—') {
                            e.stopPropagation();
                            const proj = Object.values(projects).find(pr => pr.name === c.activeProjectName);
                            if (proj) navigate(`/projects/${proj.key || proj.id || proj.name.toLowerCase().replace(/\s+/g, '-')}`);
                          }
                        }}
                      >
                        {c.activeProjectName}
                      </td>
                      <td
                        style={{
                          fontWeight: 500,
                          color: c.lastCompletedProjectName !== '—' ? 'var(--text-info)' : 'var(--text-secondary)',
                          cursor: c.lastCompletedProjectName !== '—' ? 'pointer' : 'default'
                        }}
                        onClick={(e) => {
                          if (c.lastCompletedProjectName !== '—') {
                            e.stopPropagation();
                            const proj = Object.values(projects).find(pr => pr.name === c.lastCompletedProjectName);
                            if (proj) navigate(`/projects/${proj.key}`);
                          }
                        }}
                      >
                        {c.lastCompletedProjectName}
                      </td>
                      <td>{c.lastCompletedProjectDate !== '—' ? new Date(c.lastCompletedProjectDate).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                    </tr>
                  ))}
                  {isStoreLoading && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '48px' }}>
                        <OneToOneLoader size="lg" text="Loading client directory..." />
                      </td>
                    </tr>
                  )}
                  {!isStoreLoading && directoryDisplayList.length === 0 && (
                    <EmptyStateBanner
                      colSpan={7}
                      title="No clients found in directory"
                      subtitle="No client accounts match your current search query or active tags."
                      onClear={() => { setSearch(''); }}
                      clearLabel="Clear search"
                    />
                  )}
                </tbody>
              </table>

              </div>

              {/* TIER 3: INTEGRATED FOOTER */}
              <div style={{ padding: '11px 20px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                  Showing {directoryDisplayList.length} of {kpiFilteredClients.length} clients
                </span>
                {kpiFilteredClients.length > pageSize && (
                  <button 
                    className="btn" 
                    style={{ padding: '4px 12px', fontSize: '11px' }}
                    onClick={() => setShowAllClients(!showAllClients)}
                  >
                    {showAllClients ? `Show Top ${pageSize}` : `View All (${kpiFilteredClients.length})`}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div>
            <div className="crm-sidebar-section">
              <div className="section-label">Top Clients by Revenue</div>
              <div className="card">
                <div className="card-body" style={{ padding: '8px 0' }}>
                  {clientData.filter(c => c.totalValue > 0).slice(0, 6).map((c, i) => (
                    <div key={c.id} className="hr-row clickable" style={{ padding: '12px 16px' }} onClick={() => setSelectedClient(c)}>
                      <div className="av" style={{ background: i === 0 ? 'var(--bg-warning)' : 'var(--bg-secondary)', color: i === 0 ? 'var(--text-warning)' : 'var(--text-primary)' }}>{i + 1}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{c.projects} {c.projects === 1 ? 'project' : 'projects'}</div>
                      </div>
                      <div style={{ textAlign: 'right', fontWeight: 600, fontSize: '13px', flexShrink: 0 }}>R {(c.totalValue / 1000).toFixed(0)}k</div>
                    </div>
                  ))}
                  {clientData.filter(c => c.totalValue > 0).length === 0 && (
                    <div style={{ padding: '16px', fontSize: '12px', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                      No client revenue recorded yet.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {attritionStats.total > 0 && (
              <div className="crm-sidebar-section" style={{ marginTop: '20px' }}>
                <div className="section-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Attrition Analytics</span>
                  <span className="badge b-danger" style={{ fontSize: '9px', fontWeight: 600 }}>{attritionStats.total} Logged</span>
                </div>
                <div className="card">
                  <div className="card-body" style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px', fontWeight: 600 }}>
                          <span>Price Resistance</span>
                          <span>{attritionStats.price}%</span>
                        </div>
                        <div style={{ height: '8px', background: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${attritionStats.price}%`, background: '#ef4444', borderRadius: '4px', transition: 'width 0.5s ease' }}></div>
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px', fontWeight: 600 }}>
                          <span>PM Hand-off Friction</span>
                          <span>{attritionStats.friction}%</span>
                        </div>
                        <div style={{ height: '8px', background: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${attritionStats.friction}%`, background: '#eab308', borderRadius: '4px', transition: 'width 0.5s ease' }}></div>
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px', fontWeight: 600 }}>
                          <span>Competitor Offers</span>
                          <span>{attritionStats.competitor}%</span>
                        </div>
                        <div style={{ height: '8px', background: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${attritionStats.competitor}%`, background: 'var(--text-info)', borderRadius: '4px', transition: 'width 0.5s ease' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

        {/* Nudge Email Composer Modal */}
        {activeNudge && (
          <div className="modal-bg active" onClick={() => setActiveNudge(null)}>
            <div className="modal" style={{ width: '550px' }} onClick={e => e.stopPropagation()}>
              <div className="modal-head">
                <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Mail size={16} />
                  <span>Drafting Follow-up</span>
                </div>
                <button className="modal-close" onClick={() => setActiveNudge(null)}>✕</button>
              </div>
              <div className="modal-body" style={{ padding: '16px' }}>
                <div className="form-row">
                  <label className="form-label" style={{ fontWeight: 600 }}>Recipient</label>
                  <input className="form-control" readOnly value={`${activeNudge.client.name} <${activeNudge.client.email}>`} />
                </div>
                <div className="form-row">
                  <label className="form-label" style={{ fontWeight: 600 }}>Subject</label>
                  <input className="form-control" value={nudgeSubject} onChange={e => setNudgeSubject(e.target.value)} />
                </div>
                <div className="form-row">
                  <label className="form-label" style={{ fontWeight: 600 }}>Email Body</label>
                  <textarea 
                    className="form-control" 
                    rows={8} 
                    style={{ fontFamily: 'inherit', fontSize: '13px', lineHeight: 1.5, resize: 'vertical' }}
                    value={nudgeBody}
                    onChange={e => setNudgeBody(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn" onClick={() => setActiveNudge(null)}>Cancel</button>
                <button 
                  className="btn btn-primary" 
                  onClick={handleSendNudge}
                >
                  <Send size={12} style={{ marginRight: '6px' }} />
                  Log Follow-up
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mandatory Loss Post-Mortem Gate Modal */}
        {postMortemClient && (
          <div className="modal-bg active" onClick={() => setPostMortemClient(null)}>
            <div className="modal" style={{ width: '480px' }} onClick={e => e.stopPropagation()}>
              <div className="modal-head" style={{ borderBottom: '1px solid rgba(239,68,68,0.1)' }}>
                <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444' }}>
                  <ShieldAlert size={16} />
                  <span>Mandatory Loss Post-Mortem</span>
                </div>
                <button className="modal-close" onClick={() => setPostMortemClient(null)}>✕</button>
              </div>
              <div className="modal-body" style={{ padding: '16px' }}>
                <div style={{ background: 'rgba(239,68,68,0.03)', border: '1px solid rgba(239,68,68,0.1)', padding: '12px', borderRadius: '6px', fontSize: '12px', marginBottom: '16px', lineHeight: 1.4 }}>
                  <strong>Post-Mortem Policy:</strong> Before marking a client profile as Inactive/Churned, you must log the exact friction reason.
                </div>
                
                <div className="form-row">
                  <label className="form-label" style={{ fontWeight: 600 }}>Client Name</label>
                  <input className="form-control" readOnly value={postMortemClient.name} />
                </div>

                <div className="form-row">
                  <label className="form-label" style={{ fontWeight: 600 }}>Attrition Primary Reason</label>
                  <select className="form-control" value={lossReason} onChange={e => setLossReason(e.target.value)}>
                    <option value="Price">Price Resistance / Budget caps</option>
                    <option value="PM friction">Project Manager friction / Handoff delays</option>
                    <option value="Competitor">Competitor (cheaper/local packaging)</option>
                    <option value="Other">Other Reason</option>
                  </select>
                </div>

                <div className="form-row">
                  <label className="form-label" style={{ fontWeight: 600 }}>Detailed Post-Mortem Notes</label>
                  <textarea 
                    className="form-control" 
                    rows={4} 
                    required
                    placeholder="Log detail: Why are we losing them? What could we have done differently?"
                    value={lossNotes}
                    onChange={e => setLossNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn" onClick={() => setPostMortemClient(null)}>Cancel</button>
                <button 
                  className="btn btn-primary" 
                  disabled={!lossNotes.trim()}
                  style={{ background: '#ef4444', borderColor: '#ef4444' }}
                  onClick={handleConfirmLoss}
                >
                  Log Post-Mortem & Churn
                </button>
              </div>
            </div>
          </div>
        )}

        {/* New Client Modal */}
        {showModal && (
          <div className="modal-bg active" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-head"><div className="modal-title">New contact</div><button className="modal-close" onClick={() => setShowModal(false)}>✕</button></div>
              <div className="modal-body">
                <div className="row-2">
                  <div className="form-row"><label className="form-label">Full name *</label><input className="form-control" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} /></div>
                  <div className="form-row"><label className="form-label">Company</label><input className="form-control" value={form.company} onChange={e => setForm(f => ({...f, company: e.target.value}))} /></div>
                </div>
                <div className="form-row"><label className="form-label">Type</label>
                  <select className="form-control" value={form.type} onChange={e => setForm(f => ({...f, type: e.target.value}))}>
                    {clientTypes.map(t => (
                      <option key={t.id || t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div className="row-2">
                  <div className="form-row"><label className="form-label">Email</label><input className="form-control" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} /></div>
                  <div className="form-row"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))} /></div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={addContact}>Add contact</button>
              </div>
            </div>
          </div>
        )}
      <CollapsibleAlertSidebar 
        module="crm" 
        onNavigate={(path, state) => {
          if (path === '/crm' && state?.selectedClientId) {
            const target = contacts.find(c => c.id === state.selectedClientId);
            if (target) setSelectedClient(target);
          } else {
            navigate(path, { state });
          }
        }}
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(prev => !prev)}
      />
    </div>
    );
  }

  // INDIVIDUAL DRILL-DOWN CLIENT PROFILE


  // Spend calculations for selectedClient
  const currentContact = clientData.find(c => c.id === selectedClient.id) || selectedClient;
  const clientLtv = currentContact.totalValue || 0;
  const clientYtd = currentContact.annualRevenue || 0;
  const client2025Spend = clientLtv - clientYtd;

  return (
    <>
      <div className="animation-fade-in" style={{ position: 'relative' }}>
      {/* Dynamic Nudges Toast panel */}
      <div style={{ position: 'fixed', top: '20px', right: '20px', zIndex: 1000, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {toasts.map(t => (
          <div key={t.id} style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)', padding: '12px 24px', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle size={16} color="var(--text-success)" />
            {t.message}
          </div>
        ))}
      </div>

      <button className="back-btn" onClick={() => setSelectedClient(null)}>
        <ArrowLeft size={14} /> Back to CRM
      </button>

      <div className="detail-header" style={{ marginBottom: '20px' }}>
        <div className="av-lg" style={{ width: '80px', height: '80px', fontSize: '32px', background: 'var(--bg-secondary)', borderRadius: '16px' }}>{currentContact.name.substring(0,2).toUpperCase()}</div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 700 }}>{currentContact.name}</h1>
            <span className={`badge ${typeColors[currentContact.type]}`} style={{ padding: '4px 12px' }}>{currentContact.type}</span>
            
            <button 
              className="btn btn-secondary" 
              style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '6px', 
                padding: '4px 10px', 
                fontSize: '11px', 
                height: '24px', 
                cursor: 'pointer' 
              }}
              onClick={() => setIsEditingClient(true)}
            >
              <Edit3 size={11} /> Edit Profile
            </button>
          </div>
          <div style={{ display: 'flex', gap: '24px', marginTop: '12px', color: 'var(--text-secondary)', fontSize: '14px', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={16} color="var(--text-tertiary)" /> {currentContact.company || currentContact.name}
            </span>
            {currentContact.email ? (
              <a href={`mailto:${currentContact.email}`} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-info)', textDecoration: 'none', fontWeight: 500 }}>
                <Mail size={16} color="var(--text-info)" /> {currentContact.email}
              </a>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-tertiary)' }}>
                <Mail size={16} color="var(--text-tertiary)" /> No email set
              </span>
            )}
            {currentContact.phone ? (
              <a href={`tel:${currentContact.phone}`} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-info)', textDecoration: 'none', fontWeight: 500 }}>
                <Phone size={16} color="var(--text-info)" /> {currentContact.phone}
              </a>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-tertiary)' }}>
                <Phone size={16} color="var(--text-tertiary)" /> No phone set
              </span>
            )}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>Lifetime Value</div>
          <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--text-primary)' }}>R {formatNum2(clientLtv)}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="tabs" style={{ borderBottom: 'none', padding: '0 8px' }}>
          {['overview', 'projects', 'files', 'activity', 'financials'].map(tab => (
            <button key={tab} className={`tab-btn ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
              {tab === 'activity' ? 'Activity Log' : tab === 'files' ? '📁 Drive & Files' : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="animation-fade-in">
        
        {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <CrmOverviewTab
          client2025Spend={client2025Spend}
          clientLtv={clientLtv}
          clientYtd={clientYtd}
          currentContact={currentContact}
          dateStartedDisplay={dateStartedDisplay}
          lastContactDisplay={lastContactDisplay}
          navigate={navigate}
          projects={projects}
          renderHealthBadge={renderHealthBadge}
          setIsEditingClient={setIsEditingClient}
          velocityRhythm={velocityRhythm}
        />
      )}

        {/* TAB 2: PROJECTS */}
      {activeTab === 'projects' && (
        <CrmProjectsTab
          addProject={addProject}
          clientProjects={clientProjects}
          handleProjSort={handleProjSort}
          navigate={navigate}
          projDatePreset={projDatePreset}
          projEndDate={projEndDate}
          projStartDate={projStartDate}
          renderProjSortIcon={renderProjSortIcon}
          selectedClient={selectedClient}
          setProjDatePreset={setProjDatePreset}
          setProjEndDate={setProjEndDate}
          setProjStartDate={setProjStartDate}
        />
      )}

        {/* TAB: DRIVE & FILES SCOPED TO THIS CLIENT */}
        {activeTab === 'files' && (
          <div className="animation-fade-in" style={{ minHeight: '620px' }}>
            <DriveFileExplorer
              scope="client"
              clientId={selectedClient.id}
              clientName={selectedClient.name}
            />
          </div>
        )}

        {/* TAB 4: ACTIVITY LOG */}
      {activeTab === 'activity' && (
        <CrmActivityTab
          activityFilterType={activityFilterType}
          clientActivities={clientActivities}
          clientProjects={clientProjects}
          currentStaffName={currentStaffName}
          editingActivityId={editingActivityId}
          editingActivityText={editingActivityText}
          editingActivityType={editingActivityType}
          newActivityText={newActivityText}
          newActivityType={newActivityType}
          selectedClient={selectedClient}
          setActivityFilterType={setActivityFilterType}
          setClientActivities={setClientActivities}
          setEditingActivityId={setEditingActivityId}
          setEditingActivityText={setEditingActivityText}
          setEditingActivityType={setEditingActivityType}
          setNewActivityText={setNewActivityText}
          setNewActivityType={setNewActivityType}
          setSelectedClient={setSelectedClient}
          showToast={showToast}
          updateClient={updateClient}
        />
      )}

        {/* TAB 4: FINANCIALS */}
      {activeTab === 'financials' && (
        <CrmFinancialsTab
          clientProjects={clientProjects}
          finDatePreset={finDatePreset}
          finEndDate={finEndDate}
          finStartDate={finStartDate}
          getToday={getToday}
          navigate={navigate}
          setFinDatePreset={setFinDatePreset}
          setFinEndDate={setFinEndDate}
          setFinStartDate={setFinStartDate}
        />
      )}
      </div>
    </div>

      {isEditingClient && editClientData && (
        <CrmEditClientModal
          clientLtv={clientLtv}
          clientTypes={clientTypes}
          clientYtd={clientYtd}
          currentContact={currentContact}
          deleteClient={deleteClient}
          editClientData={editClientData}
          handleSaveClient={handleSaveClient}
          selectedClient={selectedClient}
          setEditClientData={setEditClientData}
          setIsEditingClient={setIsEditingClient}
          setSelectedClient={setSelectedClient}
        />
      )}
  </>
);
}
