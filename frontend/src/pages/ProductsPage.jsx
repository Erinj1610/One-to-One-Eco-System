import SearchableFilterDropdown from '../components/common/SearchableFilterDropdown';
import { roundCents, formatNum2, formatZAR } from '../utils/currency';
import TableViewOptions from '../components/common/TableViewOptions';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import ProductMasterList from '../components/products/ProductMasterList';
import ProductDetailWorkspace from '../components/products/ProductDetailWorkspace';
import ProductCreateModal from '../components/products/ProductCreateModal';
import ProductRemapModal from '../components/products/ProductRemapModal';
import { API_BASE } from '../api_config';
import { 
  ArrowLeft, Search, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Plus, FileText, Download, ShieldCheck, ShieldAlert, Check, Edit, Mail, Globe, Phone, MapPin, 
  Truck, CreditCard, Clock, Star, TrendingUp, AlertTriangle, Package, Percent, Info, Settings,
  RefreshCw, ExternalLink, ArrowUp, ArrowDown, ArrowUpDown, Lock, Unlock, Eye, EyeOff
} from 'lucide-react';
import * as XLSX from 'xlsx';
import MobileProductsViewer from '../components/mobile/MobileProductsViewer';

// Actual product list parsed from the user's architectural lighting database
const initialProducts = [
  {
    id: 1,
    sku: '28402 9240 FW',
    name: 'Downlight - Entero RD-S 14W 2700K 30° IP20 White',
    family: 'Entero RD-S',
    category: 'Downlight',
    supplier: 'ELDC',
    brand: 'Delta Light',
    unitCost: 2416.37,
    retailPrice: 3835.50,
    tradePrice: 3451.95,
    margin: 37.0,
    markup: '58.73%',
    stock: 100,
    reorderLevel: 100,
    status: 'In Stock',
    leadTime: '6-8 Weeks',
    origin: 'Import',
    color: 'White',
    dimmable: 'Yes',
    dimmingProtocol: 'Driver Dependent',
    driverIncl: 'No',
    lightSourceIncl: 'Yes',
    lightSourceType: 'LED',
    kelvin: '2700K',
    beamAngle: '30°',
    cri: '90',
    ipRating: 'IP20',
    systemPower: 14.0,
    lightingType: 'Architectural',
    cutout: 'Ø76mm',
    driverSpec: '- External or Remote Driver (Check Driver Wetworks)\n- 1 Fitting per Driver\n- Direct Connection\n- Max Distance(Driver>Fitting): 1m away using 0.5mm cable',
    accessories: [
      { code: '28500 0060 B', desc: 'Entero RD-S Mounting Kit' },
      { code: '28500 0050 B', desc: 'Entero S Driver' }
    ],
    costing: {
      supplierSku: '28402 9240 FW',
      supplierUnitCost: 2416.37,
      supplierDiscount: 0,
      landedCost: 2780.00,
      lastUpdated: 'Jan 25, 2026',
      tiers: [
        { name: 'Retail / RRP', retailPrice: 3835.50, discount: 0, netRetail: 3835.50, margin: 37 },
        { name: 'Trade / Partner', retailPrice: 3835.50, discount: 10, netRetail: 3451.95, margin: 22 },
        { name: 'Contract Deal', retailPrice: 3835.50, discount: 15, netRetail: 3260.18, margin: 15 }
      ],
      avgMargin: 37,
      profitPerUnit: 1419.13,
      contactInfo: {
        company: 'ELDC Lighting Distribution',
        website: 'www.eldc.co.za',
        email: 'projects@eldc.co.za',
        phone: '+27 (0) 21 448 8658'
      },
      terms: 'Standard ELDC payment structure: 50% deposit, balance paid in full prior to release.'
    },
    supplierDetails: {
      name: 'ELDC Lighting Distribution',
      contactPerson: 'Alex Venter',
      role: 'Technical Procurement Lead',
      email: 'alex.venter@eldc.co.za',
      phone: '+27 82 458 9011',
      address: '22 Somerset Road, Green Point, Cape Town',
      leadTime: '6-8 Weeks',
      paymentTerms: '50/50 Deposit & COD',
      shippingMethod: 'Sea Freight (LCL)'
    },
    stockHistory: [
      { date: '05 Jun 2026', type: 'Stock In', reference: 'PO-2025-084', qty: '+50', balance: 100, staff: 'Dani' },
      { date: '29 May 2026', type: 'Stock Out', reference: 'SO-2025-142', qty: '-8', balance: 50, staff: 'Martin' },
      { date: '15 May 2026', type: 'Stock In', reference: 'PO-2025-072', qty: '+30', balance: 58, staff: 'Alex' },
      { date: '02 May 2026', type: 'Stock Out', reference: 'SO-2025-119', qty: '-12', balance: 28, staff: 'Sarah' }
    ]
  },
  {
    id: 2,
    sku: '28402 9240 B',
    name: 'Downlight - Entero RD-S 14W 2700K 30° IP20 Black',
    family: 'Entero RD-S',
    category: 'Downlight',
    supplier: 'ELDC',
    brand: 'Delta Light',
    unitCost: 2416.37,
    retailPrice: 3835.50,
    tradePrice: 3451.95,
    margin: 37.0,
    markup: '58.73%',
    stock: 85,
    reorderLevel: 100,
    status: 'Low Stock',
    leadTime: '6-8 Weeks',
    origin: 'Import',
    color: 'Black',
    dimmable: 'Yes',
    dimmingProtocol: 'Driver Dependent',
    driverIncl: 'No',
    lightSourceIncl: 'Yes',
    lightSourceType: 'LED',
    kelvin: '2700K',
    beamAngle: '30°',
    cri: '90',
    ipRating: 'IP20',
    systemPower: 14.0,
    lightingType: 'Architectural',
    cutout: 'Ø76mm',
    driverSpec: '- External or Remote Driver (Check Driver Wetworks)\n- 1 Fitting per Driver\n- Direct Connection\n- Max Distance(Driver>Fitting): 1m away using 0.5mm cable',
    accessories: [
      { code: '28500 0060 B', desc: 'Entero RD-S Mounting Kit' },
      { code: '28500 0050 B', desc: 'Entero S Driver' }
    ],
    costing: {
      supplierSku: '28402 9240 B',
      supplierUnitCost: 2416.37,
      supplierDiscount: 0,
      landedCost: 2780.00,
      lastUpdated: 'Jan 25, 2026',
      tiers: [
        { name: 'Retail / RRP', retailPrice: 3835.50, discount: 0, netRetail: 3835.50, margin: 37 },
        { name: 'Trade / Partner', retailPrice: 3835.50, discount: 10, netRetail: 3451.95, margin: 22 }
      ],
      avgMargin: 37,
      profitPerUnit: 1419.13,
      contactInfo: {
        company: 'ELDC Lighting Distribution',
        website: 'www.eldc.co.za',
        email: 'projects@eldc.co.za',
        phone: '+27 (0) 21 448 8658'
      },
      terms: 'Standard terms.'
    },
    supplierDetails: {
      name: 'ELDC Lighting Distribution',
      contactPerson: 'Alex Venter',
      role: 'Technical Procurement Lead',
      email: 'alex.venter@eldc.co.za',
      phone: '+27 82 458 9011',
      address: '22 Somerset Road, Green Point, Cape Town',
      leadTime: '6-8 Weeks',
      paymentTerms: '50/50 Deposit & COD',
      shippingMethod: 'Sea Freight (LCL)'
    },
    stockHistory: [
      { date: '01 Jun 2026', type: 'Stock In', reference: 'PO-2025-081', qty: '+25', balance: 85, staff: 'Dani' },
      { date: '20 May 2026', type: 'Stock Out', reference: 'SO-2025-139', qty: '-5', balance: 60, staff: 'Martin' }
    ]
  },
  {
    id: 3,
    sku: '28439 9240 FW',
    name: 'Downlight - Entero RD-S X 10W 2700K 30° IP65 White',
    family: 'Entero RD-S X',
    category: 'Downlight',
    supplier: 'ELDC',
    brand: 'Delta Light',
    unitCost: 3930.74,
    retailPrice: 6239.26,
    tradePrice: 5615.33,
    margin: 37.0,
    markup: '58.73%',
    stock: 0,
    reorderLevel: 20,
    status: 'Out of Stock',
    leadTime: '6-8 Weeks',
    origin: 'Import',
    color: 'White',
    dimmable: 'Yes',
    dimmingProtocol: 'Driver Dependent',
    driverIncl: 'No',
    lightSourceIncl: 'Yes',
    lightSourceType: 'LED',
    kelvin: '2700K',
    beamAngle: '30°',
    cri: '90',
    ipRating: 'IP65',
    systemPower: 10.0,
    lightingType: 'Architectural',
    cutout: 'Ø76mm',
    driverSpec: '- External or Remote Driver (Check Driver Wetworks)\n- 1 Fitting per Driver\n- Direct Connection',
    accessories: [
      { code: '28500 0050 B', desc: 'Entero S X Driver' }
    ],
    costing: {
      supplierSku: '28439 9240 FW',
      supplierUnitCost: 3930.74,
      supplierDiscount: 0,
      landedCost: 4520.00,
      lastUpdated: 'Mar 15, 2026',
      tiers: [
        { name: 'Retail / RRP', retailPrice: 6239.26, discount: 0, netRetail: 6239.26, margin: 37 },
        { name: 'Trade / Partner', retailPrice: 6239.26, discount: 10, netRetail: 5615.33, margin: 22 }
      ],
      avgMargin: 37,
      profitPerUnit: 2308.52,
      contactInfo: {
        company: 'ELDC Lighting Distribution',
        website: 'www.eldc.co.za',
        email: 'projects@eldc.co.za',
        phone: '+27 (0) 21 448 8658'
      },
      terms: 'Import indent terms.'
    },
    supplierDetails: {
      name: 'ELDC Lighting Distribution',
      contactPerson: 'Alex Venter',
      role: 'Technical Procurement Lead',
      email: 'alex.venter@eldc.co.za',
      phone: '+27 82 458 9011',
      address: '22 Somerset Road, Green Point, Cape Town',
      leadTime: '6-8 Weeks',
      paymentTerms: '50/50 Deposit & COD',
      shippingMethod: 'Sea Freight (LCL)'
    },
    stockHistory: [
      { date: '10 May 2026', type: 'Stock Out', reference: 'SO-2025-112', qty: '-4', balance: 0, staff: 'Sarah' }
    ]
  },
  {
    id: 4,
    sku: '11525 9220 B-B',
    name: 'Downlight - Dot.com Surface L4 ON 14W 2700K 32° IP20 Black/Black',
    family: 'Dot.com',
    category: 'Downlight',
    supplier: 'ELDC',
    brand: 'Delta Light',
    unitCost: 5699.35,
    retailPrice: 9046.57,
    tradePrice: 8141.91,
    margin: 37.0,
    markup: '58.73%',
    stock: 15,
    reorderLevel: 5,
    status: 'In Stock',
    leadTime: '6-8 Weeks',
    origin: 'Import',
    color: 'Black/Black-Insert',
    dimmable: 'No',
    dimmingProtocol: 'On-Off',
    driverIncl: 'Yes',
    lightSourceIncl: 'Yes',
    lightSourceType: 'LED',
    kelvin: '2700K',
    beamAngle: '32°',
    cri: '90',
    ipRating: 'IP20',
    systemPower: 14.0,
    lightingType: 'Architectural',
    cutout: 'Surface mounted',
    driverSpec: '- Integrated Driver\n- 1 Fitting per Driver\n- Direct 220-240VAC Connection to Driver',
    accessories: [],
    costing: {
      supplierSku: '11525 9220 B-B',
      supplierUnitCost: 5699.35,
      supplierDiscount: 0,
      landedCost: 6554.00,
      lastUpdated: 'Feb 10, 2026',
      tiers: [
        { name: 'Retail / RRP', retailPrice: 9046.57, discount: 0, netRetail: 9046.57, margin: 37 },
        { name: 'Trade / Partner', retailPrice: 9046.57, discount: 10, netRetail: 8141.91, margin: 22 }
      ],
      avgMargin: 37,
      profitPerUnit: 3347.22,
      contactInfo: {
        company: 'ELDC Lighting Distribution',
        website: 'www.eldc.co.za',
        email: 'projects@eldc.co.za',
        phone: '+27 (0) 21 448 8658'
      },
      terms: 'Standard trade guidelines.'
    },
    supplierDetails: {
      name: 'ELDC Lighting Distribution',
      contactPerson: 'Alex Venter',
      role: 'Technical Procurement Lead',
      email: 'alex.venter@eldc.co.za',
      phone: '+27 82 458 9011',
      address: '22 Somerset Road, Green Point, Cape Town',
      leadTime: '6-8 Weeks',
      paymentTerms: '50/50 Deposit & COD',
      shippingMethod: 'Sea Freight (LCL)'
    },
    stockHistory: [
      { date: '12 May 2026', type: 'Stock In', reference: 'PO-2025-068', qty: '+15', balance: 15, staff: 'Alex' }
    ]
  },
  {
    id: 5,
    sku: 'C00467GGMML',
    name: 'Downlight - Portik_R Surface 7.5W 2700K 37° IP65 Grey',
    family: 'Portik_R',
    category: 'Downlight',
    supplier: 'ELDC',
    brand: 'Linea Light',
    unitCost: 1350.32,
    retailPrice: 2143.36,
    tradePrice: 1929.02,
    margin: 37.0,
    markup: '58.73%',
    stock: 40,
    reorderLevel: 25,
    status: 'In Stock',
    leadTime: '6-8 Weeks',
    origin: 'Import',
    color: 'Grey',
    dimmable: 'No',
    dimmingProtocol: 'On-Off',
    driverIncl: 'Yes',
    lightSourceIncl: 'Yes',
    lightSourceType: 'LED',
    kelvin: '2700K',
    beamAngle: '37°',
    cri: '80',
    ipRating: 'IP65',
    systemPower: 7.5,
    lightingType: 'Architectural',
    cutout: 'Surface Mount',
    driverSpec: '- Integrated Driver\n- 1 Fitting per Driver\n- Direct 220-240VAC Connection to Driver',
    accessories: [],
    costing: {
      supplierSku: 'C00467GGMML',
      supplierUnitCost: 1350.32,
      supplierDiscount: 0,
      landedCost: 1550.00,
      lastUpdated: 'Apr 05, 2026',
      tiers: [
        { name: 'Retail / RRP', retailPrice: 2143.36, discount: 0, netRetail: 2143.36, margin: 37 },
        { name: 'Trade / Partner', retailPrice: 2143.36, discount: 10, netRetail: 1929.02, margin: 22 }
      ],
      avgMargin: 37,
      profitPerUnit: 793.04,
      contactInfo: {
        company: 'ELDC Lighting Distribution',
        website: 'www.eldc.co.za',
        email: 'projects@eldc.co.za',
        phone: '+27 (0) 21 448 8658'
      },
      terms: 'Immediate release terms.'
    },
    supplierDetails: {
      name: 'ELDC Lighting Distribution',
      contactPerson: 'Alex Venter',
      role: 'Technical Procurement Lead',
      email: 'alex.venter@eldc.co.za',
      phone: '+27 82 458 9011',
      address: '22 Somerset Road, Green Point, Cape Town',
      leadTime: '6-8 Weeks',
      paymentTerms: '50/50 Deposit & COD',
      shippingMethod: 'Sea Freight (LCL)'
    },
    stockHistory: [
      { date: '18 May 2026', type: 'Stock In', reference: 'PO-2025-075', qty: '+40', balance: 40, staff: 'Dani' }
    ]
  }
];

// Vector Downlight Drawing SVG Components
const ProductImageRenderer = ({ type, color = '#1a202c', width = "100%", height = 240 }) => {
  return (
    <svg width={width} height={height} viewBox="0 0 400 300" style={{ background: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border)' }}>
      {/* Ceiling Profile Line */}
      <line x1="40" y1="80" x2="360" y2="80" stroke="var(--border-strong)" strokeWidth="3" />
      
      {/* Light glow (translucent gradient beam) */}
      <polygon points="200,80 80,260 320,260" fill="url(#pendantBeam)" opacity="0.3" />

      {/* Downlight Fixture (Recessed shape) */}
      <rect x="150" y="50" width="100" height="30" fill="#2d3748" rx="2" />
      <path d="M 140 80 Q 200 85 260 80" fill="none" stroke="#718096" strokeWidth="2" />
      
      {/* Inner Bevel & Reflector */}
      <ellipse cx="200" cy="80" rx="45" ry="10" fill="#1a202c" stroke="#4a5568" strokeWidth="1" />
      <ellipse cx="200" cy="80" rx="35" ry="7" fill="#edf2f7" />
      <circle cx="200" cy="80" r="10" fill="#fff" filter="blur(3px)" /> {/* LED COB Chip */}

      {/* Decorative details */}
      <text x="200" y="275" fill="var(--text-tertiary)" fontSize="10.5" fontWeight="600" textAnchor="middle">RECESSED DOWNLIGHT</text>

      <defs>
        <linearGradient id="pendantBeam" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.8" />
          <stop offset="25%" stopColor="#fefcbf" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#fefcbf" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
};

// Vector CAD Wireframe Downlight Blueprint Component
const ProductCADRenderer = ({ cutout = 'Ø76mm' }) => {
  return (
    <svg width="100%" height={240} viewBox="0 0 240 240" style={{ border: '1.5px dashed var(--border)', borderRadius: '12px', background: 'var(--bg-secondary)' }}>
      {/* Grid Lines */}
      <line x1="30" y1="0" x2="30" y2="240" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
      <line x1="120" y1="0" x2="120" y2="240" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
      <line x1="210" y1="0" x2="210" y2="240" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
      <line x1="0" y1="80" x2="240" y2="80" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
      <line x1="0" y1="160" x2="240" y2="160" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />

      {/* Ceiling Plane */}
      <line x1="20" y1="100" x2="220" y2="100" stroke="var(--text-info)" strokeWidth="1.5" />
      
      {/* Downlight Outline */}
      <rect x="70" y="60" width="100" height="40" fill="none" stroke="var(--text-info)" strokeWidth="1.5" />
      <path d="M 60 100 L 180 100" stroke="var(--text-info)" strokeWidth="2" />
      <ellipse cx="120" cy="100" rx="50" ry="10" fill="none" stroke="var(--text-info)" strokeWidth="1" />
      <circle cx="120" cy="100" r="12" fill="none" stroke="var(--text-tertiary)" strokeWidth="0.75" />

      {/* Spring Clips */}
      <path d="M 70 80 Q 50 60 45 70" fill="none" stroke="var(--text-info)" strokeWidth="1" />
      <path d="M 170 80 Q 190 60 195 70" fill="none" stroke="var(--text-info)" strokeWidth="1" />

      {/* Dimensions Annotations */}
      <line x1="70" y1="130" x2="170" y2="130" stroke="var(--text-warning)" strokeWidth="1" />
      <line x1="70" y1="125" x2="70" y2="135" stroke="var(--text-warning)" strokeWidth="1" />
      <line x1="170" y1="125" x2="170" y2="135" stroke="var(--text-warning)" strokeWidth="1" />
      <text x="120" y="145" fill="var(--text-warning)" fontSize="10" fontWeight="600" textAnchor="middle">Cut-Out: {cutout}</text>

      <line x1="200" y1="60" x2="200" y2="100" stroke="var(--text-warning)" strokeWidth="1" />
      <line x1="195" y1="60" x2="205" y2="60" stroke="var(--text-warning)" strokeWidth="1" />
      <line x1="195" y1="100" x2="205" y2="100" stroke="var(--text-warning)" strokeWidth="1" />
      <text x="212" y="85" fill="var(--text-warning)" fontSize="10" fontWeight="600" textAnchor="start">40 mm</text>
    </svg>
  );
};

// SVG Stock Level Trend Line Chart
const StockTrendChart = ({ chartPoints = [], currentStock = 0 }) => {
  const pointsData = chartPoints && chartPoints.length > 0
    ? chartPoints 
    : [{ date: 'Today', balance: currentStock }];

  const balances = pointsData.map(h => h.balance);
  const dates = pointsData.map(h => h.date);

  const maxVal = Math.max(...balances, 10) * 1.25;
  const chartWidth = 650;
  const chartHeight = 170;
  const paddingX = 45;
  const paddingY = 30;
  
  const points = balances.map((val, idx) => {
    const x = paddingX + (idx * (chartWidth - paddingX * 2)) / (balances.length - 1 || 1);
    const y = chartHeight - paddingY - (val * (chartHeight - paddingY * 2)) / (maxVal || 1);
    return { x, y, val, date: dates[idx] };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = points.length > 0 
    ? `${linePath} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z` 
    : '';

  return (
    <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '18px 24px', marginBottom: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h4 style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <TrendingUp size={15} color="var(--text-info)" /> Inventory Stock Trend History
        </h4>
        <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>Live Palladium ERP stock movement ledger</span>
      </div>
      
      <svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ overflow: 'visible' }}>
        {/* Fill Area Gradient */}
        {areaPath && <path d={areaPath} fill="url(#chartGlow)" />}
        
        {/* Main Line Stroke */}
        {linePath && <path d={linePath} fill="none" stroke="var(--text-info)" strokeWidth="2.5" strokeLinecap="round" />}
        
        {/* Grid lines */}
        <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
        <line x1={paddingX} y1={(chartHeight - paddingY * 2) / 2 + paddingY} x2={chartWidth - paddingX} y2={(chartHeight - paddingY * 2) / 2 + paddingY} stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
        <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} stroke="var(--border)" strokeWidth="0.5" />

        {/* Data Nodes */}
        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="5" fill="var(--bg-primary)" stroke="var(--text-info)" strokeWidth="2" />
            
            {/* Tooltip Qty Badge */}
            <text x={p.x} y={p.y - 12} fill="var(--text-primary)" fontSize="9" fontWeight="700" textAnchor="middle">
              {p.val}
            </text>
            
            {/* Horizontal Timeline Labels */}
            <text x={p.x} y={chartHeight - 8} fill="var(--text-secondary)" fontSize="8.5" textAnchor="middle">
              {p.date}
            </text>
          </g>
        ))}

        <defs>
          <linearGradient id="chartGlow" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--text-info)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--text-info)" stopOpacity="0.0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

export default function ProductsPage() {
  const { getModuleName } = useStore();
  const { isAdmin, user } = useAuth();
  const [showSupplierCost, setShowSupplierCost] = useState(false);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Product list state
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const PAGE_SIZE = 100;

  // KPI summary (from lightweight endpoint)
  const [summary, setSummary] = useState({ total: 0, low_stock: 0, out_of_stock: 0 });

  const [selectedSku, setSelectedSku] = useState(null);
  const [activeTab, setActiveTab] = useState('specs');

  // Read-only / edit mode for detail view
  const [isEditing, setIsEditing] = useState(false);

  // Linked Accessories & Drivers states
  const [accessoriesList, setAccessoriesList] = useState([]);
  const [isLoadingAccessories, setIsLoadingAccessories] = useState(false);
  const [newAccessoryId, setNewAccessoryId] = useState('');
  const [newAccessoryType, setNewAccessoryType] = useState('Required Driver');

  const mapProduct = (p) => {
    // PM Cost defaults to internal_cost if set, else cost_price
    const pmCost = p.internal_cost !== undefined && p.internal_cost !== null && p.internal_cost > 0 
      ? p.internal_cost 
      : (p.cost_price || 0.0);
    const suppCost = p.supplier_cost !== undefined && p.supplier_cost !== null 
      ? p.supplier_cost 
      : (p.cost_price || 0.0);
    const calculatedMargin = p.retail_price > 0 ? Math.round(((p.retail_price - pmCost) / p.retail_price) * 100) : 37;

    return {
      ...p,
      unitCost: pmCost,
      internalCost: pmCost,
      supplierCost: suppCost,
      retailPrice: p.retail_price || 0.0,
      tradePrice: p.trade_price || 0.0,
      stock: p.stock_level || 0,
      reorderLevel: p.reorder_level || 100,
      status: p.status || (p.is_active === false ? 'Inactive' : 'Active'),
      is_active: p.is_active !== undefined ? p.is_active : p.status !== 'Inactive',
      supplier_details_json: p.supplier_details_json || [],
      costing: p.costing || {
        supplierSku: p.sku,
        supplierUnitCost: suppCost,
        supplierDiscount: 0,
        landedCost: roundCents((suppCost || pmCost || 0.0) * 1.15),
        lastUpdated: 'Jan 25, 2026',
        tiers: [
          { name: 'Retail / RRP', retailPrice: p.retail_price || 0.0, discount: 0, netRetail: p.retail_price || 0.0, margin: calculatedMargin },
          { name: 'Trade / Partner', retailPrice: p.retail_price || 0.0, discount: 10, netRetail: p.trade_price || 0.0, margin: calculatedMargin - 5 }
        ],
        avgMargin: calculatedMargin,
        profitPerUnit: (p.retail_price || 0.0) - pmCost,
        contactInfo: { company: p.brand || 'Supplier', website: 'www.supplierportal.co.za', email: 'orders@supplierportal.co.za', phone: '+27 (0) 11 000 0000' },
        terms: 'Payment terms subject to credit application approval.'
      },
      supplierDetails: p.supplierDetails || {
        name: p.brand || 'Supplier', contactPerson: 'Account Team', role: 'Supplier Support Representative',
        email: 'info@supplier.co.za', phone: '+27 11 000 0000', address: 'Supplier Corporate Business Park, JHB',
        leadTime: p.lead_time || '6-8 Weeks', paymentTerms: 'COD', shippingMethod: 'Road Freight'
      },
      stockHistory: p.stockHistory || [
        { date: '05 Jun 2026', type: 'Stock In', reference: 'Initial Stock Count', qty: `+${p.stock_level || 0}`, balance: p.stock_level || 0, staff: 'Dani' }
      ]
    };
  };

  // Dynamic Filter Options from Database
  const [filterOptions, setFilterOptions] = useState({
    categories: [],
    suppliers: [],
    brands: [],
    families: []
  });

  const fetchFilterOptions = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/products/filter-options`);
      if (res.ok) {
        const data = await res.json();
        setFilterOptions({
          categories: data.categories || [],
          suppliers: data.suppliers || [],
          brands: data.brands || [],
          families: data.families || []
        });
      }
    } catch (err) {
      console.error('Error fetching filter options:', err);
    }
  };

  // Sorting States (mirrored from Orders module)
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' | 'desc'

  const handleSort = (field) => {
    let newDir = 'asc';
    if (sortField === field) {
      newDir = sortDirection === 'asc' ? 'desc' : 'asc';
      setSortDirection(newDir);
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1);
    fetchPage({
      page: 1,
      q: searchQuery,
      cat: categoryFilter,
      sup: supplierFilter,
      sort_by: field,
      sort_dir: newDir
    });
  };

  const renderSortIcon = (field) => {
    if (sortField !== field) {
      return <ArrowUpDown size={12} style={{ marginLeft: '4px', opacity: 0.4 }} />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={12} style={{ marginLeft: '4px', color: 'var(--primary)' }} />
    ) : (
      <ArrowDown size={12} style={{ marginLeft: '4px', color: 'var(--primary)' }} />
    );
  };

  // Fetch a single page from backend with server-side filtering and sorting
  const fetchPage = async ({ 
    page = 1, 
    q = searchQuery, 
    cat = categoryFilter, 
    sup = supplierFilter, 
    sort_by = sortField, 
    sort_dir = sortDirection,
    palladium_status = activeFilterTab === 'pending_palladium' ? 'PENDING_PALLADIUM' : undefined,
    status = activeFilterTab === 'low_stock' ? 'low stock' : activeFilterTab === 'out_of_stock' ? 'out of stock' : undefined
  } = {}) => {
    setIsLoadingProducts(true);
    try {
      const offset = (page - 1) * PAGE_SIZE;
      const params = new URLSearchParams({ limit: PAGE_SIZE, offset });
      if (q) params.set('q', q);
      if (cat && cat !== 'All Categories') params.set('category', cat);
      if (sup && sup !== 'All Suppliers') params.set('supplier', sup);
      if (palladium_status) params.set('palladium_status', palladium_status);
      if (status) params.set('status', status);
      if (sort_by) {
        params.set('sort_by', sort_by);
        params.set('sort_dir', sort_dir || 'asc');
      }
      const res = await fetch(`${API_BASE}/api/products/?${params}`);
      if (res.ok) {
        const data = await res.json();
        setProducts((data.items || []).map(mapProduct));
        setTotalCount(data.total || 0);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const [palladiumStatus, setPalladiumStatus] = useState(null);
  const [isSyncingPalladium, setIsSyncingPalladium] = useState(false);
  const isSyncActive = isSyncingPalladium || Boolean(palladiumStatus?.is_syncing);
  const prevSyncingRef = useRef(false);

  // Fetch lightweight KPI summary counts
  const fetchSummary = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/products/summary`);
      if (res.ok) setSummary(await res.json());
    } catch (_) {}
  };

  const fetchPalladiumStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/palladium/status`);
      if (res.ok) setPalladiumStatus(await res.json());
    } catch (_) {}
  };

  const handleTriggerPalladiumSync = async () => {
    setIsSyncingPalladium(true);
    triggerToast("⚡ Initiating unified master sync (Palladium ERP + Google Sheets + Inbox routing)...");
    try {
      const res = await fetch(`${API_BASE}/api/palladium/sync`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.status === 'in_progress') {
          triggerToast(`⏳ ${data.message || 'Synchronization is actively running in background...'}`);
        } else {
          triggerToast(`🎉 ${data.message || 'Master sync completed successfully!'}`);
          fetchPage({ page: 1, q: searchQuery, cat: categoryFilter, sup: supplierFilter, sort_by: sortField, sort_dir: sortDirection });
          fetchSummary();
          fetchFilterOptions();
          fetchSpecsSheetInfo();
        }
      } else {
        triggerToast(`⚠️ Sync Notice: ${data.detail || 'Failed to trigger sync.'}`);
      }
    } catch (e) {
      triggerToast(`⚠️ Sync Connection Error: ${e.message}`);
    } finally {
      await fetchPalladiumStatus();
      setIsSyncingPalladium(false);
    }
  };

  // Backwards-compat alias used by import handler
  const fetchProducts = () => {
    fetchPage({ page: currentPage, q: searchQuery, cat: categoryFilter, sup: supplierFilter, sort_by: sortField, sort_dir: sortDirection });
    fetchSummary();
    fetchPalladiumStatus();
    fetchFilterOptions();
  };

  useEffect(() => {
    fetchSummary();
    fetchPalladiumStatus();
    fetchFilterOptions();
    fetchPage({ page: 1, q: '', cat: 'All Categories', sup: 'All Suppliers', sort_by: 'name', sort_dir: 'asc' });
  }, []);

  // Adaptive sync polling: 2 seconds when actively syncing, 30 seconds when idle
  useEffect(() => {
    const intervalTime = isSyncActive ? 2000 : 30000;
    const statusTimer = setInterval(() => {
      fetchPalladiumStatus();
    }, intervalTime);
    return () => clearInterval(statusTimer);
  }, [isSyncActive]);

  // When background sync transitions from running to finished, automatically refresh table & data
  useEffect(() => {
    if (prevSyncingRef.current && !isSyncActive) {
      fetchPage({ page: currentPage, q: searchQuery, cat: categoryFilter, sup: supplierFilter, sort_by: sortField, sort_dir: sortDirection });
      fetchSummary();
      fetchFilterOptions();
      fetchSpecsSheetInfo();
      triggerToast("🎉 Master synchronization completed! All products & Google Sheets refreshed.");
    }
    prevSyncingRef.current = isSyncActive;
  }, [isSyncActive]);

  // Workspace Local Editing States
  const [editingStatus, setEditingStatus] = useState('In Stock');
  const [editingStock, setEditingStock] = useState(0);
  const [formFields, setFormFields] = useState({});

  // Product Manager Bulk Edit Grid Mode toggle
  const [isBulkGridMode, setIsBulkGridMode] = useState(false);

  // Product Manager Live Grid Edits State (track dirty cells before committing to Cloud SQL)
  const [gridEdits, setGridEdits] = useState({}); // { [productId]: { field: newValue } }

  // 1. Bulk Re-Pricing Modal State
  const [showBulkRepricingModal, setShowBulkRepricingModal] = useState(false);
  const [bulkSupplier, setBulkSupplier] = useState('All Suppliers');
  const [bulkCategory, setBulkCategory] = useState('All Categories');
  const [bulkCostShift, setBulkCostShift] = useState(0.0);
  const [bulkRetailShift, setBulkRetailShift] = useState(0.0);

  // 2. Audit Trail State
  const [auditLogs, setAuditLogs] = useState([]);
  const [isLoadingAuditLogs, setIsLoadingAuditLogs] = useState(false);

  // 3. Stock History State (Live from Palladium)
  const [stockHistoryData, setStockHistoryData] = useState(null);
  const [isLoadingStockHistory, setIsLoadingStockHistory] = useState(false);

  const fetchStockHistory = async (sku) => {
    if (!sku) return;
    setIsLoadingStockHistory(true);
    try {
      const res = await fetch(`${API_BASE}/api/palladium/products/${encodeURIComponent(sku)}/stock-history`);
      if (res.ok) {
        const data = await res.json();
        setStockHistoryData(data);
      } else {
        setStockHistoryData(null);
      }
    } catch (err) {
      console.error('Failed to fetch stock history:', err);
      setStockHistoryData(null);
    } finally {
      setIsLoadingStockHistory(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history' && selectedSku) {
      fetchStockHistory(selectedSku);
    }
  }, [activeTab, selectedSku]);

  // 4. Google Sheets Specifications Master State
  const [specsSheetInfo, setSpecsSheetInfo] = useState({ configured: false, spreadsheet_url: '', last_synced_at: '' });
  const [isSyncingSheetSpecs, setIsSyncingSheetSpecs] = useState(false);
  const [isGeneratingSheet, setIsGeneratingSheet] = useState(false);

  const fetchSpecsSheetInfo = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/products/specs-sheet-info`);
      if (res.ok) {
        const data = await res.json();
        setSpecsSheetInfo(data);
      }
    } catch (e) {
      console.error("Failed to fetch specs sheet info", e);
    }
  };

  const handleGenerateSpecsSheet = async () => {
    setIsGeneratingSheet(true);
    triggerToast("Generating Master Product Specifications Google Sheet in Google Drive...");
    try {
      const res = await fetch(`${API_BASE}/api/products/generate-specs-sheet`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        triggerToast("🎉 Google Sheet created and populated successfully in Drive!");
        setSpecsSheetInfo(data);
        if (data.spreadsheet_url) {
          window.open(data.spreadsheet_url, '_blank');
        }
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`Sheet Generation Error: ${err.detail || 'Failed to generate sheet'}`);
      }
    } catch (e) {
      alert(`Connection error: ${e.message}`);
    } finally {
      setIsGeneratingSheet(false);
    }
  };

  const handleSyncSheetSpecs = async () => {
    setIsSyncingSheetSpecs(true);
    triggerToast("Synchronizing specifications & images from Google Sheet...");
    try {
      const res = await fetch(`${API_BASE}/api/products/sync-sheet-specs`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        triggerToast(`🎉 ${data.message || 'Specifications synchronized successfully!'}`);
        fetchPage({ page: currentPage, q: searchQuery, cat: categoryFilter, sup: supplierFilter, sort_by: sortField, sort_dir: sortDirection });
        fetchSpecsSheetInfo();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`Sheet Sync Notice: ${err.detail || 'Failed to sync with Google Sheet'}`);
      }
    } catch (e) {
      alert(`Connection error: ${e.message}`);
    } finally {
      setIsSyncingSheetSpecs(false);
    }
  };

  useEffect(() => {
    fetchSpecsSheetInfo();
  }, []);

  // 5. Excel Import Progress Modal State
  const [importProgress, setImportProgress] = useState({
    isImporting: false,
    totalRows: 0,
    processedRows: 0,
    added: 0,
    updated: 0
  });

  const fetchAuditLogs = async (prodId) => {
    if (!prodId) return;
    setIsLoadingAuditLogs(true);
    try {
      const res = await fetch(`${API_BASE}/api/products/${prodId}/audit-logs`);
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data);
      }
    } catch (e) {
      console.error('Error fetching audit logs:', e);
    } finally {
      setIsLoadingAuditLogs(false);
    }
  };

  const fetchAccessories = async (prodId) => {
    if (!prodId) return;
    setIsLoadingAccessories(true);
    try {
      const res = await fetch(`${API_BASE}/api/products/${prodId}/accessories`);
      if (res.ok) {
        const data = await res.json();
        setAccessoriesList(data);
      }
    } catch (e) {
      console.error('Error fetching accessories:', e);
    } finally {
      setIsLoadingAccessories(false);
    }
  };

  const handleAddAccessory = async (parentProdId) => {
    if (!newAccessoryId) return;
    try {
      const res = await fetch(`${API_BASE}/api/products/${parentProdId}/accessories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessory_product_id: parseInt(newAccessoryId),
          relationship_type: newAccessoryType
        })
      });
      if (res.ok) {
        const data = await res.json();
        triggerToast(data.message);
        setNewAccessoryId('');
        fetchAccessories(parentProdId);
      } else {
        alert('Could not link accessory.');
      }
    } catch (e) {
      alert('Error adding accessory: ' + e.message);
    }
  };

  const handleRemoveAccessory = async (parentProdId, linkId) => {
    try {
      const res = await fetch(`${API_BASE}/api/products/${parentProdId}/accessories/${linkId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        triggerToast('Unlinked accessory successfully.');
        fetchAccessories(parentProdId);
      }
    } catch (e) {
      alert('Error unlinking accessory: ' + e.message);
    }
  };

  const handleExecuteBulkRepricing = async () => {
    if (bulkCostShift === 0 && bulkRetailShift === 0) {
      alert("Please enter a percentage shift for cost or retail price.");
      return;
    }
    if (!(await window.otoConfirm(`Are you sure you want to apply a ${bulkCostShift}% cost shift and ${bulkRetailShift}% retail shift for '${bulkSupplier}' / '${bulkCategory}'? This will update all matching products in Cloud SQL.`, { title: "Apply Repricing Shift", confirmText: "Apply Shift" }))) return;

    try {
      triggerToast("Executing bulk re-pricing in Cloud SQL...");
      const res = await fetch(`${API_BASE}/api/products/bulk-repricing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplier_name: bulkSupplier,
          category: bulkCategory,
          cost_percent_shift: parseFloat(bulkCostShift) || 0.0,
          retail_percent_shift: parseFloat(bulkRetailShift) || 0.0,
          updated_by_name: (typeof currentUser !== 'undefined' && currentUser?.name) ? currentUser.name : "Product Manager"
        })
      });
      if (res.ok) {
        const data = await res.json();
        triggerToast(data.message);
        setShowBulkRepricingModal(false);
        fetchPage({ page: currentPage, q: searchQuery, cat: categoryFilter, sup: supplierFilter, sort_by: sortField, sort_dir: sortDirection });
        fetchSummary();
      } else {
        const err = await res.json();
        alert("Bulk re-pricing failed: " + (err.detail || "Server error"));
      }
    } catch (e) {
      alert("Network error: " + e.message);
    }
  };

  const handleGridCellChange = (productId, field, value) => {
    setGridEdits(prev => ({
      ...prev,
      [productId]: {
        ...(prev[productId] || {}),
        [field]: value
      }
    }));
  };

  const handleCommitGridEdits = async () => {
    const dirtyIds = Object.keys(gridEdits);
    if (dirtyIds.length === 0) {
      triggerToast("No pending grid edits to commit.");
      return;
    }

    try {
      triggerToast(`Submitting atomic batch transaction for ${dirtyIds.length} product(s)...`);
      
      const updates = dirtyIds.map(id => {
        const prod = products.find(p => String(p.id) === String(id)) || {};
        return {
          id: parseInt(id),
          sku: prod.sku,
          changes: gridEdits[id] || {}
        };
      });

      const payload = {
        updated_by_name: (typeof currentUser !== 'undefined' && currentUser?.name) ? currentUser.name : "Product Manager",
        updates: updates
      };

      const res = await fetch(`${API_BASE}/api/products/batch-update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const result = await res.json();
        setGridEdits({});
        triggerToast(`Batch Success: Updated ${result.updated_count} product(s) & wrote ${result.audit_logs_written} audit log entries.`);
        fetchPage({ page: currentPage, q: searchQuery, cat: categoryFilter, sup: supplierFilter, sort_by: sortField, sort_dir: sortDirection });
        fetchSummary();
      } else {
        const err = await res.json();
        alert(`❌ BATCH TRANSACTION ROLLED BACK:\n\n${err.detail || "Validation or database error"}`);
      }
    } catch (e) {
      alert("Network error during batch commit: " + e.message);
    }
  };

  // Master Catalog View Presets ('commercial', 'technical', 'inventory', 'full')
  const [viewMode, setViewMode] = useState('commercial');

  // Bulk Selection State & Actions
  const [selectedProductIds, setSelectedProductIds] = useState([]);

  const handleToggleSelect = (id, e) => {
    e.stopPropagation();
    setSelectedProductIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedProductIds(products.map(p => p.id));
    } else {
      setSelectedProductIds([]);
    }
  };

  const handleBulkArchive = async () => {
    if (selectedProductIds.length === 0) return;
    if (!(await window.otoConfirm(`Are you sure you want to safely archive ${selectedProductIds.length} selected product(s) as Discontinued?`, { title: "Archive Products", confirmText: "Archive" }))) return;

    try {
      triggerToast(`Archiving ${selectedProductIds.length} products...`);
      for (const id of selectedProductIds) {
        await fetch(`${API_BASE}/api/products/${id}`, { method: 'DELETE' });
      }
      setSelectedProductIds([]);
      triggerToast(`Bulk operation complete! Selected products set to Discontinued.`);
      fetchPage({ page: currentPage, q: searchQuery, cat: categoryFilter, sup: supplierFilter, sort_by: sortField, sort_dir: sortDirection });
      fetchSummary();
    } catch (err) {
      alert("Bulk archive error: " + err.message);
    }
  };

  // Filters State — changes trigger a new server fetch
  const [activeFilterTab, setActiveFilterTab] = useState('all'); // 'all' | 'pending_palladium' | 'low_stock' | 'out_of_stock'
  // Table View Options (Density & Column Toggles)
  const [tableDensity, setTableDensity] = useState(() => {
    return localStorage.getItem('products_table_density') || 'comfortable';
  });
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const saved = localStorage.getItem('products_visible_columns');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleToggleColumn = (colId, isVisible) => {
    setVisibleColumns(prev => {
      const updated = { ...prev, [colId]: isVisible };
      localStorage.setItem('products_visible_columns', JSON.stringify(updated));
      return updated;
    });
  };

  const handleChangeDensity = (newDensity) => {
    setTableDensity(newDensity);
    localStorage.setItem('products_table_density', newDensity);
  };

  const PRODUCTS_TABLE_COLUMNS = useMemo(() => [
    { id: 'image', label: 'Image' },
    { id: 'sku', label: 'SKU', locked: true },
    { id: 'name', label: 'Description / Product', locked: true },
    { id: 'category', label: 'Category' },
    { id: 'family', label: 'Family' },
    { id: 'brand', label: 'Brand' },
    { id: 'supplier', label: 'Supplier' },
    { id: 'cost', label: 'Cost Price' },
    { id: 'retail', label: 'RRP Price' },
    { id: 'stock', label: 'Stock Qty' }
  ], []);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [supplierFilter, setSupplierFilter] = useState('All Suppliers');
  const [datePreset, setDatePreset] = useState('All Time');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Re-fetch when search or filters change (debounced via useEffect)
  const searchRef = React.useRef(null);
  useEffect(() => {
    clearTimeout(searchRef.current);
    searchRef.current = setTimeout(() => {
      setCurrentPage(1);
      fetchPage({ 
        page: 1, 
        q: searchQuery, 
        cat: categoryFilter, 
        sup: supplierFilter, 
        sort_by: sortField, 
        sort_dir: sortDirection,
        palladium_status: activeFilterTab === 'pending_palladium' ? 'PENDING_PALLADIUM' : undefined,
        status: activeFilterTab === 'low_stock' ? 'low stock' : activeFilterTab === 'out_of_stock' ? 'out of stock' : undefined
      });
    }, 350);
  }, [searchQuery, categoryFilter, supplierFilter, activeFilterTab]);

  // Toast System
  const [toast, setToast] = useState({ show: false, message: '' });

  // Create Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Downlight');
  const [newSupplier, setNewSupplier] = useState('ELDC');
  const [newBrand, setNewBrand] = useState('Delta Light');
  const [newUnitCost, setNewUnitCost] = useState('');
  const [newRetailPrice, setNewRetailPrice] = useState('');
  const [newStock, setNewStock] = useState('50');
  const [newReorder, setNewReorder] = useState('100');
  const [newCreatedByName, setNewCreatedByName] = useState('');
  const [newSourceRef, setNewSourceRef] = useState('');
  const [newPendingNotes, setNewPendingNotes] = useState('');
  const [newIsPendingPalladium, setNewIsPendingPalladium] = useState(true);

  // Remap SKU Modal State
  const [showRemapModal, setShowRemapModal] = useState(false);
  const [remapTargetProduct, setRemapTargetProduct] = useState(null);
  const [remapNewSku, setRemapNewSku] = useState('');
  const [isRemapping, setIsRemapping] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);

  // Trigger temporary Toast
  const triggerToast = (msg) => {
    setToast({ show: true, message: msg });
    setTimeout(() => {
      setToast({ show: false, message: '' });
    }, 3000);
  };

  // Get currently selected product details
  const activeProduct = useMemo(() => {
    return products.find(p => p.sku === selectedSku) || null;
  }, [products, selectedSku]);

  // Synchronize editing variables when SKU changes
  useEffect(() => {
    setIsEditing(false); // always open new products in read-only mode
    if (activeProduct) {
      setEditingStatus(activeProduct.status);
      setEditingStock(activeProduct.stock);
      setFormFields({
        name: activeProduct.name || '',
        brand: activeProduct.brand || '',
        sku: activeProduct.sku || '',
        family: activeProduct.family || '',
        category: activeProduct.category || '',
        lead_time: activeProduct.leadTime || activeProduct.lead_time || '',
        origin: activeProduct.origin || '',
        color: activeProduct.color || '',
        dimmable: activeProduct.dimmable || '',
        dimming_protocol: activeProduct.dimmingProtocol || activeProduct.dimming_protocol || '',
        driver_incl: activeProduct.driverIncl || activeProduct.driver_incl || '',
        light_source_incl: activeProduct.lightSourceIncl || activeProduct.light_source_incl || '',
        light_source_type: activeProduct.lightSourceType || activeProduct.light_source_type || '',
        kelvin: activeProduct.kelvin || '',
        beam_angle: activeProduct.beamAngle || activeProduct.beam_angle || '',
        cri: activeProduct.cri || '',
        ip_rating: activeProduct.ipRating || activeProduct.ip_rating || '',
        system_power: activeProduct.systemPower || activeProduct.system_power || 0,
        lighting_type: activeProduct.lightingType || activeProduct.lighting_type || '',
        cutout: activeProduct.cutout || '',
        driver_spec: activeProduct.driverSpec || activeProduct.driver_spec || '',
        fitting_type: activeProduct.fitting_type || '',
        consignment: activeProduct.consignment || '',
        selection: activeProduct.selection || '',
        first_fix: activeProduct.first_fix || '',
        red_list: activeProduct.red_list || '',
        markup: activeProduct.markup || '',
        recommended_retail_price: activeProduct.recommended_retail_price || activeProduct.retailPrice || 0,
        internal_cost: activeProduct.internal_cost || activeProduct.unitCost || 0,
        supplier_name: activeProduct.supplier_name || activeProduct.supplier || '',
        local_or_import: activeProduct.local_or_import || '',
        driver_location: activeProduct.driver_location || '',
        fittings_per_driver: activeProduct.fittings_per_driver || '',
        driver_connection_type: activeProduct.driver_connection_type || '',
        driver_max_cable: activeProduct.driver_max_cable || '',
        qr: activeProduct.qr || '',
        qr_link: activeProduct.qr_link || '',
        client_code: activeProduct.client_code || '',
        one_to_one_code: activeProduct.one_to_one_code || '',
        foh_code_description: activeProduct.foh_code_description || '',
        client_description: activeProduct.client_description || '',
        wetworks: activeProduct.wetworks || '',
        image_url: activeProduct.image_url || activeProduct.image || '',
        technical_image_url: activeProduct.technical_image_url || '',
        status: activeProduct.status || 'Active',
      });
      // Automatically fetch live stock history from Palladium for the active product
      fetchStockHistory(activeProduct.sku);
    }
  }, [activeProduct]);

  // Date Filter Preset Logic
  const handleDatePresetChange = (preset) => {
    setDatePreset(preset);
    const today = new Date();
    const formatDate = (d) => d.toISOString().split('T')[0];

    if (preset === 'All Time') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'Today') {
      const formatted = formatDate(today);
      setStartDate(formatted);
      setEndDate(formatted);
    } else if (preset === 'This Week' || preset === 'Last Week') {
      const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      setStartDate(formatDate(lastWeek));
      setEndDate(formatDate(today));
    } else if (preset === 'This Month') {
      const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      setStartDate(formatDate(firstDayOfMonth));
      setEndDate(formatDate(new Date()));
    } else if (preset === 'Last 30 Days') {
      const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
      setStartDate(formatDate(lastMonth));
      setEndDate(formatDate(today));
    }
  };

  // Sort Logic for Products Module (mirrored from Orders module)
  const sortedProducts = useMemo(() => {
    if (!sortField) return products;

    const getVal = (item, field) => {
      switch (field) {
        case 'image':
          return (item.image || item.image_url) ? 1 : 0;
        case 'sku':
          return (item.sku || '').toLowerCase();
        case 'name':
        case 'description':
          return (item.name || '').toLowerCase();
        case 'family':
          return (item.family || '').toLowerCase();
        case 'brand':
          return (item.brand || '').toLowerCase();
        case 'supplier':
          return (item.supplier || item.supplier_name || '').toLowerCase();
        case 'unit_cost':
        case 'unitCost':
          return Number(item.unitCost ?? item.cost_price ?? 0) || 0;
        case 'supplier_cost':
        case 'supplierCost':
          return Number(item.supplierCost ?? item.supplier_cost ?? item.cost_price ?? 0) || 0;
        case 'retail_price':
        case 'retailPrice':
          return Number(item.retailPrice ?? item.recommended_retail_price ?? item.retail_price ?? 0) || 0;
        case 'stock':
        case 'stock_qty':
          return Number(item.stock ?? item.stock_level ?? 0) || 0;
        default:
          return (item[field] || '').toString().toLowerCase();
      }
    };

    return [...products].sort((a, b) => {
      const valA = getVal(a, sortField);
      const valB = getVal(b, sortField);

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [products, sortField, sortDirection]);

  // Products already filtered server-side; expose sorted list
  const filteredProducts = sortedProducts;

  // Aggregate stats — use global database summary across all 6,367+ products
  const kpis = useMemo(() => {
    const totalSku = summary.total || totalCount;
    const lowStock = summary.low_stock || 0;
    const outStock = summary.out_of_stock || 0;
    const pendingPalladium = summary.pending_palladium || 0;
    const avgMargin = summary.avg_margin_pct !== undefined ? summary.avg_margin_pct : 37;
    const totalVal = summary.total_valuation !== undefined ? summary.total_valuation : 0;
    const totalMargin = summary.total_margin_val !== undefined ? summary.total_margin_val : 0;
    const totalUnits = summary.total_units !== undefined ? summary.total_units : 0;
    return { totalSku, lowStock, outStock, pendingPalladium, avgMargin, totalVal, totalMargin, totalUnits };
  }, [summary, totalCount]);

  // Commit changes from Workspace Engine (Save button trigger)
  const handleCommitChanges = async () => {
    if (!activeProduct) return;
    
    const qty = editingStock;

    const payload = {
      name: formFields.name,
      brand: formFields.brand,
      sku: formFields.sku,
      cost_price: parseFloat(formFields.cost_price) || 0.0,
      retail_price: parseFloat(formFields.recommended_retail_price) || 0.0,
      trade_price: parseFloat(formFields.trade_price) || 0.0,
      stock_level: qty,
      reorder_level: parseInt(formFields.reorder_level) || 100,
      supplier_id: activeProduct.supplier_id,
      family: formFields.family,
      category: formFields.category,
      lead_time: formFields.lead_time,
      origin: formFields.origin,
      color: formFields.color,
      dimmable: formFields.dimmable,
      dimming_protocol: formFields.dimming_protocol,
      driver_incl: formFields.driver_incl,
      light_source_incl: formFields.light_source_incl,
      light_source_type: formFields.light_source_type,
      kelvin: formFields.kelvin,
      beam_angle: formFields.beam_angle,
      cri: formFields.cri,
      ip_rating: formFields.ip_rating,
      system_power: parseFloat(formFields.system_power) || 0.0,
      lighting_type: formFields.lighting_type,
      cutout: formFields.cutout,
      driver_spec: formFields.driver_spec,
      one_to_one_code: formFields.one_to_one_code,
      foh_code_description: formFields.foh_code_description,
      client_description: formFields.client_description,
      fitting_type: formFields.fitting_type,
      consignment: formFields.consignment,
      selection: formFields.selection,
      first_fix: formFields.first_fix,
      red_list: formFields.red_list,
      markup: formFields.markup,
      recommended_retail_price: parseFloat(formFields.recommended_retail_price) || 0.0,
      local_or_import: formFields.local_or_import,
      wetworks: formFields.wetworks,
      image_url: formFields.image_url,
      technical_image_url: formFields.technical_image_url,
      qr: formFields.qr,
      qr_link: formFields.qr_link,
      client_code: activeProduct.client_code
    };

    try {
      const res = await fetch(`${API_BASE}/api/products/${activeProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        triggerToast(`Changes saved for ${activeProduct.sku}!`);
        setIsEditing(false);
        fetchProducts();
      } else {
        alert("Failed to commit changes to backend database");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateProduct = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newSku || !newName || !newUnitCost || !newRetailPrice) {
      alert("Please fill in all required fields (SKU, Name, Unit Cost, Retail Price).");
      return;
    }

    const costVal = parseFloat(newUnitCost) || 0;
    const retailVal = parseFloat(newRetailPrice) || 0;
    const stockVal = parseInt(newStock) || 0;
    const reorderVal = parseInt(newReorder) || 0;

    const newProd = {
      sku: newSku.trim(),
      name: newName.trim(),
      category: newCategory,
      brand: newBrand,
      supplier_name: newSupplier.trim() || undefined,
      cost_price: costVal,
      retail_price: retailVal,
      trade_price: roundCents(retailVal * 0.9),
      stock_level: stockVal,
      reorder_level: reorderVal,
      family: newBrand,
      lead_time: '6-8 Weeks',
      origin: 'Import',
      color: 'White',
      dimmable: 'Yes',
      dimming_protocol: 'Driver Dependent',
      driver_incl: 'No',
      light_source_incl: 'Yes',
      light_source_type: 'LED',
      kelvin: '2700K',
      beam_angle: '30°',
      cri: '90',
      ip_rating: 'IP20',
      system_power: 14.0,
      lighting_type: 'Architectural',
      cutout: 'Ø76mm',
      driver_spec: '- External or Remote Driver\n- Direct Connection',
      palladium_status: newIsPendingPalladium ? 'PENDING_PALLADIUM' : 'VERIFIED',
      created_by_name: newCreatedByName.trim() || undefined,
      source_reference: newSourceRef.trim() || undefined,
      pending_notes: newPendingNotes.trim() || undefined
    };

    try {
      const res = await fetch(`${API_BASE}/api/products/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProd)
      });
      if (res.ok) {
        triggerToast(`Product SKU ${newSku} created successfully! ${newIsPendingPalladium ? 'Queued for Palladium verification.' : ''}`);
        setShowCreateModal(false);
        setNewSku('');
        setNewName('');
        setNewUnitCost('');
        setNewRetailPrice('');
        setNewStock('50');
        setNewReorder('100');
        setNewCreatedByName('');
        setNewSourceRef('');
        setNewPendingNotes('');
        setNewIsPendingPalladium(true);
        fetchProducts();
        fetchSummary();
      } else {
        const errData = await res.json();
        alert(`Error: ${errData.detail || 'Could not create product'}`);
      }
    } catch (err) {
      console.error(err);
      alert("Error creating product: " + err.message);
    }
  };

  const handleVerifyInPalladium = async (productId, sku) => {
    setVerifyingId(productId);
    triggerToast(`Verifying SKU '${sku}' in Palladium ERP (Read-Only)...`);
    try {
      const res = await fetch(`${API_BASE}/api/products/${productId}/verify-palladium`, {
        method: 'POST'
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(`🎉 ${data.message || 'Verified in Palladium ERP!'}`);
        fetchProducts();
        fetchSummary();
      } else {
        alert(`❌ Verification Failed:\n\n${data.detail || 'SKU not found in Palladium ERP.'}`);
      }
    } catch (err) {
      alert(`Network error during Palladium verification: ${err.message}`);
    } finally {
      setVerifyingId(null);
    }
  };

  const handleExecuteRemapSku = async () => {
    if (!remapTargetProduct || !remapNewSku.trim()) {
      alert("Please enter the new Palladium SKU code.");
      return;
    }
    const targetSkuClean = remapNewSku.trim();
    const oldTargetSku = remapTargetProduct.sku;
    setIsRemapping(true);
    try {
      const res = await fetch(`${API_BASE}/api/products/${remapTargetProduct.id}/remap-palladium-sku`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_sku: targetSkuClean })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(`🎉 ${data.message}`);
        if (selectedSku === oldTargetSku) {
          setSelectedSku(targetSkuClean);
        }
        setShowRemapModal(false);
        setRemapTargetProduct(null);
        setRemapNewSku('');
        fetchProducts();
        fetchSummary();
      } else {
        alert(`❌ Remapping Error:\n\n${data.detail || 'Failed to remap SKU'}`);
      }
    } catch (err) {
      alert(`Network error during SKU remapping: ${err.message}`);
    } finally {
      setIsRemapping(false);
    }
  };

  const handleUploadFile = async (productId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch(`${API_BASE}/api/products/${productId}/upload`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        triggerToast("Document uploaded successfully!");
        fetchProducts();
      } else {
        alert("Failed to upload document");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Upload a product image or technical image directly onto the product record
  const handleUploadImage = async (productId, file, fileCategory) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('file_category', fileCategory);
    try {
      const res = await fetch(`${API_BASE}/api/products/${productId}/upload-image`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        triggerToast(fileCategory === 'product_image' ? 'Product image updated!' : 'Technical image updated!');
        fetchProducts();
      } else {
        alert('Failed to upload image');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteFile = async (productId, fileId) => {
    if (!(await window.otoConfirm("Are you sure you want to delete this document?"))) return;
    try {
      const res = await fetch(`${API_BASE}/api/products/${productId}/files/${fileId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        triggerToast("Document deleted successfully!");
        fetchProducts();
      } else {
        alert("Failed to delete document");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportTemplateExcel = async () => {
    try {
      triggerToast("Fetching full database from server for Excel export...");
      
      let allProducts = products;
      try {
        const res = await fetch(`${API_BASE}/api/products?limit=10000`);
        if (res.ok) {
          const data = await res.json();
          allProducts = Array.isArray(data) ? data : (data.items || data.products || products);
        }
      } catch (fErr) {
        console.warn("Could not fetch unlimited products list, using current page state", fErr);
      }

      const sampleRow = {
        "id": 1,
        "name": "Downlight - Entero RD-S 14W 2700K 30° IP20 White",
        "brand": "Delta Light",
        "sku": "28402 9240 FW",
        "cost_price": 2416.37,
        "trade_price": 3451.95,
        "retail_price": 3835.50,
        "stock_level": 100,
        "supplier_id": 1,
        "family": "Entero RD-S",
        "category": "Downlight",
        "reorder_level": 100,
        "lead_time": "6-8 Weeks",
        "origin": "Import",
        "color": "White",
        "dimmable": "Yes",
        "dimming_protocol": "Driver Dependent",
        "driver_incl": "No",
        "light_source_incl": "Yes",
        "light_source_type": "LED",
        "kelvin": "2700K",
        "beam_angle": "30°",
        "cri": "90",
        "ip_rating": "IP20",
        "system_power": 14.0,
        "lighting_type": "Architectural",
        "cutout": "Ø76mm",
        "driver_spec": "- External or Remote Driver",
        "one_to_one_code": "1:1-ENT-RDS",
        "foh_code_description": "Front of House Entero S Description",
        "client_description": "Entero RD-S Downlight White",
        "fitting_type": "Recessed Downlight",
        "consignment": "No",
        "selection": "Primary Selection",
        "first_fix": "First Fix",
        "red_list": "No",
        "markup": "58.73%",
        "recommended_retail_price": 3835.50,
        "qr": "QR-CODE",
        "qr_link": "https://example.com/qr",
        "client_code": "CLIENT-1002",
        "image_url": "",
        "technical_image_url": "",
        "internal_cost": 2200.00,
        "supplier_name": "ELDC",
        "local_or_import": "Import",
        "driver_location": "Remote",
        "fittings_per_driver": "1 Fitting per Driver",
        "driver_connection_type": "Series",
        "driver_max_cable": "1m away using 0.5mm cable"
      };

      // Dynamically extract ALL keys present across products returned by SQL
      const dynamicHeaderSet = new Set();
      const rows = allProducts.length > 0 ? allProducts.map(p => {
        const rowObj = {};
        for (const [k, v] of Object.entries(p)) {
          if (k === 'files' || k === 'supplier') continue;
          dynamicHeaderSet.add(k);
          rowObj[k] = v !== null && v !== undefined ? v : "";
        }
        return rowObj;
      }) : [sampleRow];

      const headers = dynamicHeaderSet.size > 0 ? Array.from(dynamicHeaderSet) : Object.keys(sampleRow);

      const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Product_Database");
      XLSX.writeFile(workbook, `Product_Database_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
      triggerToast(`Export complete! Exported ${rows.length} product(s).`);
    } catch (err) {
      console.error(err);
      alert("Failed to export product template: " + err.message);
    }
  };

  const handleBulkImportExcel = async (e) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    e.target.value = '';

    // Parse locally first to validate
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = evt.target.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json(worksheet);

        if (rawRows.length === 0) {
          alert("Selected Excel sheet contains no data.");
          return;
        }

        // Smart Column Header Normalization Map (Supports both user Excel format and Portal API format)
        const headerMap = {
          "sku": "sku",
          "description": "name",
          "name": "name",
          "client description": "client_description",
          "client_description": "client_description",
          "fitting type": "fitting_type",
          "fitting_type": "fitting_type",
          "lighting type": "lighting_type",
          "lighting_type": "lighting_type",
          "family/range": "family",
          "family": "family",
          "cost": "cost_price",
          "cost_price": "cost_price",
          "internal cost": "internal_cost",
          "internal_cost": "internal_cost",
          "mark-up": "markup",
          "markup": "markup",
          "trade": "trade_price",
          "trade_price": "trade_price",
          "retail": "retail_price",
          "retail_price": "retail_price",
          "brand": "brand",
          "supplier": "supplier_name",
          "supplier_name": "supplier_name",
          "lead times": "lead_time",
          "lead_time": "lead_time",
          "local / import": "local_or_import",
          "local_or_import": "local_or_import",
          "one to one code": "one_to_one_code",
          "one_to_one_code": "one_to_one_code",
          "product colour": "color",
          "color": "color",
          "dimmable": "dimmable",
          "dimming protocol": "dimming_protocol",
          "dimming_protocol": "dimming_protocol",
          "driver incl.": "driver_incl",
          "driver_incl": "driver_incl",
          "light source incl.": "light_source_incl",
          "light_source_incl": "light_source_incl",
          "light source type": "light_source_type",
          "light_source_type": "light_source_type",
          "kelvin": "kelvin",
          "beam angle": "beam_angle",
          "beam_angle": "beam_angle",
          "cri": "cri",
          "ip": "ip_rating",
          "ip_rating": "ip_rating",
          "system power": "system_power",
          "system_power": "system_power",
          "cut-out/mounting procedure": "cutout",
          "cutout": "cutout",
          "driver location": "driver_location",
          "driver_location": "driver_location",
          "qty of fittings per driver": "fittings_per_driver",
          "fittings_per_driver": "fittings_per_driver",
          "series or parallel connection": "driver_connection_type",
          "driver_connection_type": "driver_connection_type",
          "max cable length and gauge": "driver_max_cable",
          "driver_max_cable": "driver_max_cable",
          "consignment": "consignment",
          "first fix": "first_fix",
          "first_fix": "first_fix",
          "red list": "red_list",
          "red_list": "red_list",
          "qr": "qr",
          "qr link": "qr_link",
          "qr_link": "qr_link",
          "selection/non-selection": "selection",
          "selection": "selection",
          "rrp": "recommended_retail_price",
          "recommended_retail_price": "recommended_retail_price"
        };

        // Normalise: SKU and all text fields must be strings (Excel reads numeric SKUs as numbers)
        const numericFields = new Set(['cost_price','internal_cost','trade_price','retail_price','stock_level','reorder_level','system_power','recommended_retail_price']);
        const rows = rawRows.map(row => {
          const out = {};
          for (const [k, v] of Object.entries(row)) {
            const cleanKey = String(k).trim().toLowerCase();
            const targetKey = headerMap[cleanKey] || cleanKey.replace(/[^a-z0-9_]/g, '_');

            if (numericFields.has(targetKey)) {
              const numVal = parseFloat(v);
              out[targetKey] = !isNaN(numVal) ? numVal : 0;
            } else {
              out[targetKey] = v !== undefined && v !== null ? String(v).trim() : '';
            }
          }
          return out;
        });

        triggerToast(`Importing ${rows.length} product(s)...`);

        setImportProgress({
          isImporting: true,
          totalRows: rows.length,
          processedRows: 0,
          added: 0,
          updated: 0
        });

        // Send each row in chunks of 50 to avoid large payload / timeout issues
        const CHUNK = 50;
        let totalAdded = 0;
        let totalUpdated = 0;
        let failed = false;

        for (let i = 0; i < rows.length; i += CHUNK) {
          const chunk = rows.slice(i, i + CHUNK);
          try {
            const res = await fetch(`${API_BASE}/api/products/reconcile-products-bulk`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ products: chunk })
            });

            if (res.ok) {
              const result = await res.json();
              totalAdded += result.added || 0;
              totalUpdated += result.updated || 0;
              
              setImportProgress({
                isImporting: true,
                totalRows: rows.length,
                processedRows: Math.min(i + CHUNK, rows.length),
                added: totalAdded,
                updated: totalUpdated
              });
            } else {
              let detail = 'Server error';
              try { const errData = await res.json(); detail = errData.detail || detail; } catch (_) {}
              alert(`Import failed on rows ${i+1}–${i+chunk.length}: ${detail}`);
              failed = true;
              break;
            }
          } catch (fetchErr) {
            console.error('Chunk fetch error:', fetchErr);
            alert(`Network error on rows ${i+1}–${i+chunk.length}: ${fetchErr.message}\n\nCheck your connection and try again.`);
            failed = true;
            break;
          }
        }

        setImportProgress(prev => ({ ...prev, isImporting: false }));

        if (!failed) {
          triggerToast(`Import complete! Added: ${totalAdded}, Updated: ${totalUpdated}`);
          fetchPage({ page: 1, q: searchQuery, cat: categoryFilter });
          fetchSummary();
        }

      } catch (err) {
        console.error('Excel parse error:', err);
        alert("Failed to read Excel file: " + err.message);
      }
    };
    reader.readAsBinaryString(file);
  };

  const stockBadgeClass = (statusStr) => {
    if (!statusStr) return 'b-default';
    const s = statusStr.toLowerCase();
    if (s.includes('in stock')) return 'b-success';
    if (s.includes('low')) return 'b-warning';
    if (s.includes('out of stock')) return 'b-danger';
    if (s.includes('discontinued') || s.includes('archived')) return 'b-secondary';
    return 'b-default';
  };

  if (isMobile) {
    return (
      <div className="animation-fade-in" style={{ width: '100%', maxWidth: '100%' }}>
        <MobileProductsViewer items={products} />
      </div>
    );
  }

  return (
    <div className="animation-fade-in" style={{ width: '100%', maxWidth: '1600px', margin: '0 auto', padding: '0 4px' }}>
      
      {/* TOAST NOTIFICATION POPUP */}
      {toast.show && (
        <div style={{ position: 'fixed', bottom: '24px', right: '24px', background: 'var(--text-primary)', color: 'var(--bg-primary)', padding: '12px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: 'var(--shadow-lg)', zIndex: 1000, transition: 'all 0.3s ease' }}>
          <ShieldCheck size={18} color="var(--text-info)" /> {toast.message}
        </div>
      )}

      {selectedSku === null ? (
        <ProductMasterList
          PAGE_SIZE={PAGE_SIZE}
          PRODUCTS_TABLE_COLUMNS={PRODUCTS_TABLE_COLUMNS}
          activeFilterTab={activeFilterTab}
          categoryFilter={categoryFilter}
          currentPage={currentPage}
          datePreset={datePreset}
          endDate={endDate}
          fetchPage={fetchPage}
          filterOptions={filterOptions}
          filteredProducts={filteredProducts}
          getModuleName={getModuleName}
          gridEdits={gridEdits}
          handleChangeDensity={handleChangeDensity}
          handleDatePresetChange={handleDatePresetChange}
          handleExportTemplateExcel={handleExportTemplateExcel}
          handleSelectAll={handleSelectAll}
          handleSort={handleSort}
          handleToggleColumn={handleToggleColumn}
          handleToggleSelect={handleToggleSelect}
          handleTriggerPalladiumSync={handleTriggerPalladiumSync}
          handleVerifyInPalladium={handleVerifyInPalladium}
          isAdmin={isAdmin}
          isBulkGridMode={isBulkGridMode}
          isLoadingProducts={isLoadingProducts}
          isSyncActive={isSyncActive}
          kpis={kpis}
          palladiumStatus={palladiumStatus}
          products={products}
          renderSortIcon={renderSortIcon}
          searchQuery={searchQuery}
          selectedProductIds={selectedProductIds}
          setActiveFilterTab={setActiveFilterTab}
          setCategoryFilter={setCategoryFilter}
          setCurrentPage={setCurrentPage}
          setDatePreset={setDatePreset}
          setEndDate={setEndDate}
          setRemapNewSku={setRemapNewSku}
          setRemapTargetProduct={setRemapTargetProduct}
          setSearchQuery={setSearchQuery}
          setSelectedSku={setSelectedSku}
          setShowCreateModal={setShowCreateModal}
          setShowRemapModal={setShowRemapModal}
          setShowSupplierCost={setShowSupplierCost}
          setStartDate={setStartDate}
          setSupplierFilter={setSupplierFilter}
          showSupplierCost={showSupplierCost}
          sortDirection={sortDirection}
          sortField={sortField}
          startDate={startDate}
          supplierFilter={supplierFilter}
          tableDensity={tableDensity}
          totalCount={totalCount}
          verifyingId={verifyingId}
          visibleColumns={visibleColumns}
        />
      ) : (
        <ProductDetailWorkspace
          StockTrendChart={StockTrendChart}
          accessoriesList={accessoriesList}
          activeProduct={activeProduct}
          activeTab={activeTab}
          fetchAccessories={fetchAccessories}
          fetchStockHistory={fetchStockHistory}
          handleGenerateSpecsSheet={handleGenerateSpecsSheet}
          handleSyncSheetSpecs={handleSyncSheetSpecs}
          isAdmin={isAdmin}
          isGeneratingSheet={isGeneratingSheet}
          isLoadingAccessories={isLoadingAccessories}
          isLoadingStockHistory={isLoadingStockHistory}
          isSyncingSheetSpecs={isSyncingSheetSpecs}
          setActiveTab={setActiveTab}
          setSelectedSku={setSelectedSku}
          specsSheetInfo={specsSheetInfo}
          stockHistoryData={stockHistoryData}
        />
      )}
      {/* ========================================================= */}
      {/* MODAL: CREATE NEW PRODUCT (ON THE FLY / AD-HOC)           */}
      {/* ========================================================= */}
      {showCreateModal && (
        <ProductCreateModal
          filterOptions={filterOptions}
          handleCreateProduct={handleCreateProduct}
          newBrand={newBrand}
          newCategory={newCategory}
          newCreatedByName={newCreatedByName}
          newIsPendingPalladium={newIsPendingPalladium}
          newName={newName}
          newPendingNotes={newPendingNotes}
          newRetailPrice={newRetailPrice}
          newSku={newSku}
          newSourceRef={newSourceRef}
          newStock={newStock}
          newSupplier={newSupplier}
          newUnitCost={newUnitCost}
          setNewBrand={setNewBrand}
          setNewCategory={setNewCategory}
          setNewCreatedByName={setNewCreatedByName}
          setNewIsPendingPalladium={setNewIsPendingPalladium}
          setNewName={setNewName}
          setNewPendingNotes={setNewPendingNotes}
          setNewRetailPrice={setNewRetailPrice}
          setNewSku={setNewSku}
          setNewSourceRef={setNewSourceRef}
          setNewStock={setNewStock}
          setNewSupplier={setNewSupplier}
          setNewUnitCost={setNewUnitCost}
          setShowCreateModal={setShowCreateModal}
        />
      )}

      {/* ========================================================= */}
      {/* MODAL: REMAP PALLADIUM SKU & VERIFY                       */}
      {/* ========================================================= */}
      {showRemapModal && remapTargetProduct && (
        <ProductRemapModal
          handleExecuteRemapSku={handleExecuteRemapSku}
          isRemapping={isRemapping}
          remapNewSku={remapNewSku}
          remapTargetProduct={remapTargetProduct}
          setRemapNewSku={setRemapNewSku}
          setRemapTargetProduct={setRemapTargetProduct}
          setShowRemapModal={setShowRemapModal}
        />
      )}
    </div>
  );
}
