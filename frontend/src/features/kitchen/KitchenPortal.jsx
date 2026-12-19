import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/store';
import { getStaff } from '../../api/staff';
import { formatCurrency } from '../../utils/helpers';
import { computeRemainingSeconds, readOrderTimerState, saveOrderTimerState } from '../../utils/kitchenTimerStorage';
import { computeOrderWaitingPriority, usePriorityNowTick } from '../../utils/orderPriority';
import { LiveClockPill, PortalNotificationBell } from '../../components/common/PortalTopbarWidgets';
import { INITIAL_INVENTORY_ITEMS as MANAGER_INITIAL_INVENTORY_ITEMS } from '../manager/tabs/ManagerStockIssuesTab';
const formatRupee = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.round(Number(amount) || 0));
import { jsPDF } from 'jspdf';
import {
  Home,
  Tv,
  Boxes,
  Users,
  User,
  LogOut,
  Calendar,
  Clock,
  ChevronDown,
  ChevronRight,
  Search,
  List,
  BarChart2,
  TrendingUp,
  Bell,
  AlertTriangle,
  MessageSquare,
  Check,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Menu,
  X,
  Flame,
  Timer,
  AlertCircle,
  Printer,
  Plus,
  Filter,
  RefreshCw,
  Sun,
  PauseCircle,
  Eye,
  Camera,
  Mail,
  Phone,
  Briefcase,
  IdCard,
  Building2,
  CalendarDays,
  Sparkles,
  ShieldCheck,
  Utensils,
  LayoutGrid,
  Flag,
  Store,
  ShoppingBasket,
  XCircle,
  Award,
  UploadCloud,
  Send,
  Pause,
  RotateCcw,
  DoorOpen,
  Play,
  Edit2,
  ArrowUpRight,
  Zap,
  Activity,
  ShieldAlert,
  Wrench,
  ChevronsUp,
  ChevronUp,
  Hourglass,
  FileSpreadsheet,
  Download,
  Trash2,
  BarChart3
} from 'lucide-react';

// ==========================================
// CUSTOM SVG ICONS (MATCHING REFERENCE IMAGE 1)
// ==========================================

// Crossed Knife & Fork Icon for Aura Dining Kitchen Logo
const CrossedUtensilsIcon = ({ className = "w-6 h-6 text-white" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M16 2L8.5 11" />
    <path d="M14.5 4.5c1.5-1.5 3.5-1.8 4.8-.5s1 3.3-.5 4.8-3.5 2-5 1.5" />
    <path d="M8 2l7.5 9" />
    <path d="M9.5 4.5C8 3 6 2.7 4.7 4s-1 3.3.5 4.8 3.5 2 5 1.5" />
    <path d="M2.5 21.5l7-7" />
    <path d="M21.5 21.5l-7-7" />
  </svg>
);

// Cloche / Food Cover Dish Icon for Total Orders
const ClocheIcon = ({ className = "w-4.5 h-4.5 text-white" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 4v2" />
    <circle cx="12" cy="4" r="1.5" fill="currentColor" />
    <path d="M4 17h16" />
    <path d="M4 17c0-4.418 3.582-8 8-8s8 3.582 8 8" />
    <path d="M2 19h20" />
  </svg>
);

// Chef Rahul Profile Avatar
const CHEF_AVATAR = "https://images.unsplash.com/photo-1583394293214-28ded15ee548?auto=format&fit=crop&w=300&q=80";

// ==========================================
// INITIAL DATA MATCHING IMAGE 1 EXACTLY
// ==========================================

const INITIAL_LIVE_ORDERS = [
  {
    id: 'ORD-1024',
    time: '03:12 PM',
    tableNo: 'T01',
    source: 'Customer',
    station: 'Main Course',
    priority: 'Medium',
    totalItems: 4,
    status: 'Preparing',
    waiter: 'Julian Vance',
    items: [
      { name: 'Truffle Mushroom Risotto', qty: 2, station: 'Sauté & Pastas', notes: 'Extra parmesan shavings on side' },
      { name: 'Pan-Seared Sea Bass', qty: 1, station: 'Grill & Roasts', notes: 'Gluten-free preference' },
      { name: 'Sparkling San Pellegrino (750ml)', qty: 1, station: 'Cold Station' }
    ]
  },
  {
    id: 'ORD-1025',
    time: '03:14 PM',
    tableNo: 'T03',
    source: 'Waiter',
    station: 'Grill Station',
    priority: 'High',
    totalItems: 3,
    status: 'Pending',
    waiter: 'Rohit Sharma',
    items: [
      { name: 'Dry-Aged Ribeye Steak', qty: 1, station: 'Grill & Roasts', notes: 'Medium-rare, roasted garlic herb butter' },
      { name: 'Rosemary Roasted Baby Potatoes', qty: 1, station: 'Grill & Roasts' },
      { name: 'Vintage Cabernet Sauvignon (Glass)', qty: 1, station: 'Cold Station' }
    ]
  },
  {
    id: 'ORD-1026',
    time: '03:15 PM',
    tableNo: 'T05',
    source: 'Customer',
    station: 'Starter Station',
    priority: 'Normal',
    totalItems: 2,
    status: 'Ready',
    waiter: 'Julian Vance',
    items: [
      { name: 'Handcrafted Margherita Pizza', qty: 1, station: 'Pizzas & Breads', notes: 'Crispy blistered crust' },
      { name: 'Fresh Burrata Caprese Salad', qty: 1, station: 'Salads & Cold Prep' }
    ]
  },
  {
    id: 'ORD-1027',
    time: '03:16 PM',
    tableNo: 'T08',
    source: 'Waiter',
    station: 'Grill Station',
    priority: 'Urgent',
    totalItems: 5,
    status: 'High',
    waiter: 'Priyanka Sen',
    items: [
      { name: 'Slow-Cooked Osso Buco', qty: 2, station: 'Grill & Roasts', notes: 'VIP Table - Priority rush! Guests waiting.' },
      { name: 'Truffle Parmesan Fries with Aioli', qty: 2, station: 'Fry Station' },
      { name: 'Artisan Espresso Tiramisu', qty: 1, station: 'Desserts & Pass' }
    ]
  },
  {
    id: 'ORD-1028',
    time: '03:17 PM',
    tableNo: 'T10',
    source: 'Customer',
    station: 'Main Course',
    priority: 'High',
    totalItems: 6,
    status: 'Pending',
    waiter: 'Julian Vance',
    items: [
      { name: 'Lobster Ravioli in Saffron Cream', qty: 2, station: 'Sauté & Pastas' },
      { name: 'Wood-Fired Garlic Focaccia', qty: 2, station: 'Pizzas & Breads' },
      { name: 'Classic Caesar Salad with Crispy Bacon', qty: 2, station: 'Salads & Cold Prep' }
    ]
  }
];

// Initial Completed Orders Log for Kitchen Performance
const INITIAL_COMPLETED_ORDERS_LOG = [
  { id: 'ORD-1023', table: 'T02', items: 3, waiter: 'Julian Vance', completedAt: '03:08 PM', prepTime: '7 min', onTime: true, station: 'Sauté & Pastas' },
  { id: 'ORD-1022', table: 'T06', items: 5, waiter: 'Rohit Sharma', completedAt: '02:55 PM', prepTime: '9 min', onTime: true, station: 'Grill & Roasts' },
  { id: 'ORD-1021', table: 'T04', items: 2, waiter: 'Priyanka Sen', completedAt: '02:42 PM', prepTime: '6 min', onTime: true, station: 'Pizzas & Breads' },
  { id: 'ORD-1020', table: 'T07', items: 4, waiter: 'Julian Vance', completedAt: '02:30 PM', prepTime: '8 min', onTime: true, station: 'Grill & Roasts' },
  { id: 'ORD-1019', table: 'T01', items: 3, waiter: 'Rohit Sharma', completedAt: '02:15 PM', prepTime: '13 min', onTime: false, station: 'Special Order' },
  { id: 'ORD-1018', table: 'T05', items: 2, waiter: 'Priyanka Sen', completedAt: '01:58 PM', prepTime: '5 min', onTime: true, station: 'Salads & Cold Prep' },
  { id: 'ORD-1017', table: 'T08', items: 6, waiter: 'Julian Vance', completedAt: '01:45 PM', prepTime: '10 min', onTime: true, station: 'Grill & Roasts' },
  { id: 'ORD-1016', table: 'T03', items: 4, waiter: 'Rohit Sharma', completedAt: '01:30 PM', prepTime: '8 min', onTime: true, station: 'Sauté & Pastas' }
];

// Kitchen Display System (KDS) Dataset Matching Image 1 Exactly (32 Orders Total)
const INITIAL_KDS_ORDERS = [
  {
    id: 'ORD-1025',
    time: '01:14 PM',
    tableNo: 'T03',
    customer: 'Veg Biryani',
    dishCount: 8,
    status: 'Preparing',
    timer: '00:02:45',
    customerNote: 'Please ensure food is prepared strictly without peanuts due to severe allergy. Please pack extra paper napkins and send warm water.',
    items: [
      { name: 'Veg Biryani', qty: 2, customization: 'Extra Raita' },
      { name: 'Paneer Butter Masala', qty: 1, customization: 'Less Spicy' },
      { name: 'Masala Raita', qty: 1, customization: '-' },
      { name: 'Butter Naan', qty: 2, customization: 'Extra Butter' },
      { name: 'Tandoori Roti', qty: 1, customization: 'No Butter' },
      { name: 'Dal Tadka', qty: 1, customization: '-' },
      { name: 'Caesar Salad', qty: 1, customization: 'No Onion' },
      { name: 'Gulab Jamun', qty: 1, customization: '-' }
    ]
  },
  {
    id: 'ORD-1026',
    time: '01:13 PM',
    tableNo: 'T05',
    customer: 'Grilled Sandwich',
    dishCount: 1,
    status: 'Accepted',
    timer: '00:08:12',
    customerNote: 'Please toast the sandwich until extra crispy and cut diagonally. Kids are sharing it.',
    items: [
      { name: 'Grilled Sandwich', qty: 1, customization: 'Well Toasted' }
    ]
  },
  {
    id: 'ORD-1027',
    time: '01:12 PM',
    tableNo: 'T08',
    customer: 'Tomato Soup',
    dishCount: 2,
    status: 'Ready',
    timer: '00:14:05',
    customerNote: 'Serve soup steaming hot with garlic croutons packed separately on the side.',
    items: [
      { name: 'Tomato Soup', qty: 2, customization: 'Extra Croutons' }
    ]
  },
  {
    id: 'ORD-1028',
    time: '01:11 PM',
    tableNo: 'T10',
    customer: 'Pasta Alfredo',
    dishCount: 1,
    status: 'Pending',
    timer: '00:00:30',
    customerNote: 'Keep the pasta sauce thick and creamy, no mushrooms please. Extra grated parmesan on top.',
    items: [
      { name: 'Pasta Alfredo', qty: 1, customization: 'Extra Parmesan' }
    ]
  },
  {
    id: 'ORD-1029',
    time: '01:10 PM',
    tableNo: 'T12',
    customer: 'Margherita Pizza',
    dishCount: 10,
    status: 'Preparing',
    timer: '00:05:18',
    customerNote: 'Thin crust on Margherita pizza. Please serve garlic breadsticks hot together with pizza.',
    items: [
      { name: 'Margherita Pizza', qty: 4, customization: 'Crispy Crust' },
      { name: 'Garlic Breadsticks', qty: 3, customization: 'Extra Cheese Dip' },
      { name: 'Mediterranean Salad', qty: 3, customization: 'Dressing on Side' }
    ]
  },
  {
    id: 'ORD-1030',
    time: '01:08 PM',
    tableNo: 'T02',
    customer: 'Chicken Tikka',
    dishCount: 3,
    status: 'Accepted',
    timer: '00:09:40',
    customerNote: 'Chicken Tikka should be well-charred on the edges with fresh lemon wedges.',
    items: [
      { name: 'Chicken Tikka', qty: 2, customization: 'Spicy' },
      { name: 'Mint Chutney', qty: 1, customization: '-' }
    ]
  },
  {
    id: 'ORD-1031',
    time: '01:05 PM',
    tableNo: 'T07',
    customer: 'Mushroom Risotto',
    dishCount: 2,
    status: 'Ready',
    timer: '00:16:15',
    items: [
      { name: 'Mushroom Risotto', qty: 2, customization: 'Truffle Oil' }
    ]
  },
  {
    id: 'ORD-1032',
    time: '01:02 PM',
    tableNo: 'T14',
    customer: 'Paneer Tikka Roll',
    dishCount: 4,
    status: 'Accepted',
    timer: '00:07:22',
    items: [
      { name: 'Paneer Tikka Roll', qty: 4, customization: 'No Mayo' }
    ]
  },
  {
    id: 'ORD-1033',
    time: '01:00 PM',
    tableNo: 'T09',
    customer: 'Hakka Noodles',
    dishCount: 2,
    status: 'Pending',
    timer: '00:00:45',
    items: [
      { name: 'Veg Hakka Noodles', qty: 2, customization: 'Extra Chili Sauce' }
    ]
  },
  {
    id: 'ORD-1034',
    time: '12:58 PM',
    tableNo: 'T01',
    customer: 'Caesar Salad',
    dishCount: 1,
    status: 'Served',
    timer: '00:22:10',
    items: [
      { name: 'Caesar Salad', qty: 1, customization: 'Croutons on side' }
    ]
  },
  {
    id: 'ORD-1035',
    time: '12:55 PM',
    tableNo: 'T04',
    customer: 'Butter Chicken',
    dishCount: 5,
    status: 'Preparing',
    timer: '00:06:10',
    items: [
      { name: 'Butter Chicken', qty: 2, customization: 'Mild' },
      { name: 'Garlic Naan', qty: 3, customization: 'Crispy' }
    ]
  },
  {
    id: 'ORD-1036',
    time: '12:52 PM',
    tableNo: 'T06',
    customer: 'Spring Rolls',
    dishCount: 3,
    status: 'Accepted',
    timer: '00:11:05',
    items: [
      { name: 'Crispy Spring Rolls', qty: 3, customization: 'Sweet Chili Dip' }
    ]
  },
  {
    id: 'ORD-1037',
    time: '12:50 PM',
    tableNo: 'T11',
    customer: 'Farmhouse Pizza',
    dishCount: 2,
    status: 'Pending',
    timer: '00:01:10',
    items: [
      { name: 'Farmhouse Pizza', qty: 2, customization: 'Thin Crust' }
    ]
  },
  {
    id: 'ORD-1038',
    time: '12:47 PM',
    tableNo: 'T15',
    customer: 'Minestrone Soup',
    dishCount: 2,
    status: 'Ready',
    timer: '00:15:30',
    items: [
      { name: 'Minestrone Soup', qty: 2, customization: 'Extra Breadsticks' }
    ]
  },
  {
    id: 'ORD-1039',
    time: '12:45 PM',
    tableNo: 'T16',
    customer: 'Dum Biryani',
    dishCount: 4,
    status: 'Preparing',
    timer: '00:04:55',
    items: [
      { name: 'Dum Biryani', qty: 2, customization: 'Mirchi Ka Salan' },
      { name: 'Cucumber Raita', qty: 2, customization: '-' }
    ]
  },
  {
    id: 'ORD-1040',
    time: '12:42 PM',
    tableNo: 'T18',
    customer: 'Penne Arbiatta',
    dishCount: 3,
    status: 'Accepted',
    timer: '00:08:45',
    items: [
      { name: 'Penne Arbiatta', qty: 3, customization: 'Extra Spicy' }
    ]
  },
  {
    id: 'ORD-1041',
    time: '12:40 PM',
    tableNo: 'T20',
    customer: 'Garlic Prawns',
    dishCount: 2,
    status: 'Preparing',
    timer: '00:03:15',
    items: [
      { name: 'Butter Garlic Prawns', qty: 2, customization: 'Lemon Herb' }
    ]
  },
  {
    id: 'ORD-1042',
    time: '12:38 PM',
    tableNo: 'T13',
    customer: 'Veg Platter',
    dishCount: 6,
    status: 'Pending',
    timer: '00:00:20',
    items: [
      { name: 'Tandoori Veg Platter', qty: 2, customization: 'No Onion' },
      { name: 'Roomali Roti', qty: 4, customization: '-' }
    ]
  },
  {
    id: 'ORD-1043',
    time: '12:35 PM',
    tableNo: 'T22',
    customer: 'Fish and Chips',
    dishCount: 2,
    status: 'Ready',
    timer: '00:18:20',
    items: [
      { name: 'Fish and Chips', qty: 2, customization: 'Tartar Sauce' }
    ]
  },
  {
    id: 'ORD-1044',
    time: '12:32 PM',
    tableNo: 'T25',
    customer: 'Mutton Rogan Josh',
    dishCount: 4,
    status: 'Accepted',
    timer: '00:10:12',
    items: [
      { name: 'Mutton Rogan Josh', qty: 2, customization: 'Rich Gravy' },
      { name: 'Jeera Rice', qty: 2, customization: '-' }
    ]
  },
  {
    id: 'ORD-1045',
    time: '12:30 PM',
    tableNo: 'T21',
    customer: 'Greek Salad',
    dishCount: 2,
    status: 'Preparing',
    timer: '00:04:10',
    items: [
      { name: 'Greek Salad', qty: 2, customization: 'Extra Feta Cheese' }
    ]
  },
  {
    id: 'ORD-1046',
    time: '12:28 PM',
    tableNo: 'T17',
    customer: 'BBQ Chicken Wings',
    dishCount: 3,
    status: 'Accepted',
    timer: '00:09:00',
    items: [
      { name: 'BBQ Chicken Wings', qty: 3, customization: 'Smoky BBQ' }
    ]
  },
  {
    id: 'ORD-1047',
    time: '12:25 PM',
    tableNo: 'T19',
    customer: 'Palak Paneer',
    dishCount: 3,
    status: 'Accepted',
    timer: '00:07:50',
    items: [
      { name: 'Palak Paneer', qty: 1, customization: 'Mild Spice' },
      { name: 'Laccha Paratha', qty: 2, customization: 'Extra Crispy' }
    ]
  },
  {
    id: 'ORD-1048',
    time: '12:22 PM',
    tableNo: 'T23',
    customer: 'Manchurian Dry',
    dishCount: 2,
    status: 'Pending',
    timer: '00:01:00',
    items: [
      { name: 'Veg Manchurian Dry', qty: 2, customization: 'Crispy' }
    ]
  },
  {
    id: 'ORD-1049',
    time: '12:20 PM',
    tableNo: 'T24',
    customer: 'Crispy Corn',
    dishCount: 2,
    status: 'Accepted',
    timer: '00:11:30',
    items: [
      { name: 'Salt & Pepper Crispy Corn', qty: 2, customization: 'Extra Lemon' }
    ]
  },
  {
    id: 'ORD-1050',
    time: '12:18 PM',
    tableNo: 'T26',
    customer: 'Lasagna Rollups',
    dishCount: 2,
    status: 'Preparing',
    timer: '00:05:40',
    items: [
      { name: 'Spinach Ricotta Lasagna', qty: 2, customization: 'Extra Mozzarella' }
    ]
  },
  {
    id: 'ORD-1051',
    time: '12:15 PM',
    tableNo: 'T28',
    customer: 'Tiramisu Dessert',
    dishCount: 2,
    status: 'Ready',
    timer: '00:19:00',
    items: [
      { name: 'Classic Tiramisu', qty: 2, customization: 'Cocoa dusting' }
    ]
  },
  {
    id: 'ORD-1052',
    time: '12:12 PM',
    tableNo: 'T29',
    customer: 'Chocolate Brownie',
    dishCount: 3,
    status: 'Pending',
    timer: '00:00:15',
    items: [
      { name: 'Sizzling Brownie with Ice Cream', qty: 3, customization: 'Warm chocolate fudge' }
    ]
  },
  {
    id: 'ORD-1053',
    time: '12:10 PM',
    tableNo: 'T30',
    customer: 'Chicken Quesadilla',
    dishCount: 2,
    status: 'Accepted',
    timer: '00:08:10',
    items: [
      { name: 'Chicken Quesadilla', qty: 2, customization: 'Sour Cream & Salsa' }
    ]
  },
  {
    id: 'ORD-1054',
    time: '12:08 PM',
    tableNo: 'T31',
    customer: 'Falafel Wrap',
    dishCount: 2,
    status: 'Accepted',
    timer: '00:06:50',
    items: [
      { name: 'Mediterranean Falafel Wrap', qty: 2, customization: 'Tahini sauce' }
    ]
  },
  {
    id: 'ORD-1055',
    time: '12:05 PM',
    tableNo: 'T32',
    customer: 'Burrito Bowl',
    dishCount: 2,
    status: 'Accepted',
    timer: '00:07:15',
    items: [
      { name: 'Mexican Burrito Bowl', qty: 2, customization: 'Guacamole' }
    ]
  },
  {
    id: 'ORD-1056',
    time: '12:00 PM',
    tableNo: 'T33',
    customer: 'Lemon Iced Tea',
    dishCount: 4,
    status: 'Preparing',
    timer: '00:05:00',
    items: [
      { name: 'Fresh Mint Lemon Iced Tea', qty: 4, customization: 'Less Sugar' }
    ]
  }
];

const INITIAL_KITCHEN_ALERTS = [
  {
    id: 'alt-quality',
    category: 'quality',
    title: 'Quality Issues',
    detail: 'Bell Peppers & Baby Spinach (Texture / Freshness Defect)',
    severity: 'danger',
    item: 'Red & Yellow Bell Peppers & Tender Spinach',
    batchNo: 'QC-VEG-9021',
    vendor: 'FreshFarms Agro Pvt Ltd (PO-4482)',
    qty: '8.0 Kg',
    defectReason: 'Excess moisture & softened texture noted during morning receiving check',
    affectedDishes: ['Mediterranean Salad', 'Grilled Veggies', 'Pizza Primavera'],
    status: 'Action Required',
    badgeClass: 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]',
    actionLabel: 'Report Issue'
  },
  {
    id: 'alt-stock-request',
    category: 'stock-request',
    title: 'Stock Request',
    detail: 'Tomato & Refined Oil Requisition (Dispatched to Admin)',
    severity: 'warning',
    item: 'Tomato & Cooking Oil',
    batchNo: 'REQ-STK-441',
    vendor: 'Main Course Station',
    qty: '10.0 Kg Tomato & 5.0L Oil',
    defectReason: 'Daily stock consumption reached threshold for evening prep',
    affectedDishes: ['Butter Chicken Gravy', 'Arrabiata Pasta', 'Crispy Starters'],
    status: 'Action Required',
    badgeClass: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]',
    actionLabel: 'Raise Request'
  },
  {
    id: 'alt-pending-stock',
    category: 'pending-stock',
    title: 'Pending Stock',
    detail: 'Cheese & Fresh Milk (Awaiting Manager Approval)',
    severity: 'warning',
    item: 'Cheese & Whole Cow Milk',
    batchNo: 'PND-STK-809',
    vendor: 'Dairy Fresh Supplies',
    qty: '8.0 Kg Cheese & 10.0L Milk',
    defectReason: 'Stock request submitted, pending final duty manager sign-off',
    affectedDishes: ['Handcrafted Pizzas', 'Cream Sauces', 'Desserts'],
    status: 'Action Required',
    badgeClass: 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]',
    actionLabel: 'Review Stock'
  },
  {
    id: 'alt-delay-order',
    category: 'delay-order',
    title: 'Delayed Orders',
    detail: 'ORD-1030 (Table T02) • Timer Elapsed 00:00:00 (Crossed)',
    severity: 'critical',
    item: 'ORD-1030 (Table T02)',
    batchNo: 'KDS-DLY-1030',
    vendor: 'Main Kitchen Display',
    qty: '3 Dishes Active',
    defectReason: 'Preparation timer crossed limit. Order is delayed on Table T02.',
    affectedDishes: ['Chicken Tikka', 'Mint Chutney'],
    status: 'Action Required',
    badgeClass: 'bg-[#FDE8EC] text-[#BE123C] border-[#FECDD3]',
    actionLabel: 'View Order'
  }
];

const KITCHEN_ALERTS_DATA = INITIAL_KITCHEN_ALERTS;

// Kitchen Stock & Issues Dataset Matching Image 1 Exactly (42 Items Total)
const INITIAL_INVENTORY_ITEMS = [
  { id: 'ING-01', name: 'Tomato', category: 'Vegetables', availableQty: 5.0, unit: 'Kg', minStock: 10.0, status: 'Low Stock' },
  { id: 'ING-02', name: 'Cheese', category: 'Dairy', availableQty: 0.0, unit: 'Kg', minStock: 5.0, status: 'Out of Stock' },
  { id: 'ING-03', name: 'Flour', category: 'Grains', availableQty: 25.0, unit: 'Kg', minStock: 10.0, status: 'Available' },
  { id: 'ING-04', name: 'Onion', category: 'Vegetables', availableQty: 18.0, unit: 'Kg', minStock: 8.0, status: 'Available' },
  { id: 'ING-05', name: 'Green Chilli', category: 'Vegetables', availableQty: 1.5, unit: 'Kg', minStock: 3.0, status: 'Low Stock' },
  { id: 'ING-06', name: 'Milk', category: 'Dairy', availableQty: 0.0, unit: 'Litre', minStock: 10.0, status: 'Out of Stock' },
  { id: 'ING-07', name: 'Garlic', category: 'Vegetables', availableQty: 1.0, unit: 'Kg', minStock: 2.5, status: 'Low Stock' },
  { id: 'ING-08', name: 'Butter', category: 'Dairy', availableQty: 1.8, unit: 'Kg', minStock: 5.0, status: 'Low Stock' },
  { id: 'ING-09', name: 'Fresh Basil', category: 'Produce', availableQty: 0.2, unit: 'Kg', minStock: 1.0, status: 'Low Stock' },
  { id: 'ING-10', name: 'Paneer', category: 'Dairy', availableQty: 0.0, unit: 'Kg', minStock: 4.0, status: 'Out of Stock' },
  { id: 'ING-11', name: 'Potatoes', category: 'Vegetables', availableQty: 40.0, unit: 'Kg', minStock: 15.0, status: 'Available' },
  { id: 'ING-12', name: 'Basmati Rice', category: 'Grains', availableQty: 50.0, unit: 'Kg', minStock: 20.0, status: 'Available' },
  { id: 'ING-13', name: 'Ginger', category: 'Vegetables', availableQty: 6.0, unit: 'Kg', minStock: 3.0, status: 'Available' },
  { id: 'ING-14', name: 'Olive Oil', category: 'Oils', availableQty: 15.0, unit: 'Litre', minStock: 5.0, status: 'Available' },
  { id: 'ING-15', name: 'Salt', category: 'Spices', availableQty: 25.0, unit: 'Kg', minStock: 10.0, status: 'Available' },
  { id: 'ING-16', name: 'Black Pepper', category: 'Spices', availableQty: 4.0, unit: 'Kg', minStock: 2.0, status: 'Available' },
  { id: 'ING-17', name: 'Yogurt', category: 'Dairy', availableQty: 12.0, unit: 'Kg', minStock: 5.0, status: 'Available' },
  { id: 'ING-18', name: 'Fresh Cream', category: 'Dairy', availableQty: 8.0, unit: 'Litre', minStock: 3.0, status: 'Available' },
  { id: 'ING-19', name: 'Chicken Breast', category: 'Meat', availableQty: 20.0, unit: 'Kg', minStock: 8.0, status: 'Available' },
  { id: 'ING-20', name: 'Eggs', category: 'Poultry', availableQty: 120.0, unit: 'Pcs', minStock: 40.0, status: 'Available' },
  { id: 'ING-21', name: 'Penne Pasta', category: 'Grains', availableQty: 15.0, unit: 'Kg', minStock: 5.0, status: 'Available' },
  { id: 'ING-22', name: 'Bread Loaves', category: 'Bakery', availableQty: 24.0, unit: 'Pcs', minStock: 10.0, status: 'Available' },
  { id: 'ING-23', name: 'Cumin Seeds', category: 'Spices', availableQty: 5.0, unit: 'Kg', minStock: 2.0, status: 'Available' },
  { id: 'ING-24', name: 'Turmeric Powder', category: 'Spices', availableQty: 6.0, unit: 'Kg', minStock: 2.0, status: 'Available' },
  { id: 'ING-25', name: 'Red Chilli Powder', category: 'Spices', availableQty: 8.0, unit: 'Kg', minStock: 3.0, status: 'Available' },
  { id: 'ING-26', name: 'Garam Masala', category: 'Spices', availableQty: 4.5, unit: 'Kg', minStock: 1.5, status: 'Available' },
  { id: 'ING-27', name: 'Coriander Leaves', category: 'Vegetables', availableQty: 5.0, unit: 'Kg', minStock: 2.0, status: 'Available' },
  { id: 'ING-28', name: 'Mint Leaves', category: 'Produce', availableQty: 3.0, unit: 'Kg', minStock: 1.0, status: 'Available' },
  { id: 'ING-29', name: 'Bell Peppers', category: 'Vegetables', availableQty: 14.0, unit: 'Kg', minStock: 5.0, status: 'Available' },
  { id: 'ING-30', name: 'Button Mushrooms', category: 'Vegetables', availableQty: 8.0, unit: 'Kg', minStock: 3.0, status: 'Available' },
  { id: 'ING-31', name: 'Soy Sauce', category: 'Condiments', availableQty: 6.0, unit: 'Litre', minStock: 2.0, status: 'Available' },
  { id: 'ING-32', name: 'White Vinegar', category: 'Condiments', availableQty: 10.0, unit: 'Litre', minStock: 3.0, status: 'Available' },
  { id: 'ING-33', name: 'Granulated Sugar', category: 'Dry Pantry', availableQty: 30.0, unit: 'Kg', minStock: 10.0, status: 'Available' },
  { id: 'ING-34', name: 'Green Cardamom', category: 'Spices', availableQty: 2.0, unit: 'Kg', minStock: 0.5, status: 'Available' },
  { id: 'ING-35', name: 'Whole Cloves', category: 'Spices', availableQty: 1.5, unit: 'Kg', minStock: 0.5, status: 'Available' },
  { id: 'ING-36', name: 'Cinnamon Sticks', category: 'Spices', availableQty: 2.5, unit: 'Kg', minStock: 1.0, status: 'Available' },
  { id: 'ING-37', name: 'Cashew Nuts', category: 'Nuts', availableQty: 7.0, unit: 'Kg', minStock: 2.5, status: 'Available' },
  { id: 'ING-38', name: 'Almonds', category: 'Nuts', availableQty: 6.0, unit: 'Kg', minStock: 2.0, status: 'Available' },
  { id: 'ING-39', name: 'Mustard Seeds', category: 'Spices', availableQty: 4.0, unit: 'Kg', minStock: 1.0, status: 'Available' },
  { id: 'ING-40', name: 'Dried Oregano', category: 'Herbs', availableQty: 1.8, unit: 'Kg', minStock: 0.5, status: 'Available' },
  { id: 'ING-41', name: 'Rosemary', category: 'Herbs', availableQty: 1.2, unit: 'Kg', minStock: 0.5, status: 'Available' },
  { id: 'ING-42', name: 'Mayonnaise', category: 'Condiments', availableQty: 9.0, unit: 'Kg', minStock: 3.0, status: 'Available' }
];

// Stock Requests & Issues Dataset (28 Requests Matching User Image Exactly)
export const INITIAL_STOCK_REQUESTS = [
  { id: 'REQ-01', ingredient: 'Cheese', requiredQty: '10.0 Kg', currentStock: '0.0 Kg', priority: 'Urgent', requestedBy: 'Rahul Mehta', status: 'Pending', time: '02:30 PM', department: 'Pizza & Pasta Station', notes: 'Zero stock in walk-in fridge. Required for pizza & pasta dinner service.' },
  { id: 'REQ-02', ingredient: 'Tomato', requiredQty: '20.0 Kg', currentStock: '5.0 Kg', priority: 'High', requestedBy: 'Priya Sharma', status: 'Processing', time: '01:45 PM', department: 'Sauté Station', notes: 'Below minimum threshold. Needed for red sauces and gravies.' },
  { id: 'REQ-03', ingredient: 'Milk', requiredQty: '3.0 L', currentStock: '0.0 L', priority: 'High', requestedBy: 'Amit Verma', status: 'Resolved', time: '11:15 AM', department: 'Beverage & Dessert', notes: 'Urgent batch for iced beverages and dessert prep. Fulfilled by vendor.' },
  { id: 'REQ-04', ingredient: 'Green Chilli', requiredQty: '1.0 Kg', currentStock: '1.5 Kg', priority: 'Medium', requestedBy: 'Sneha Reddy', status: 'Under Review', time: '10:30 AM', department: 'Starter Station', notes: 'Reviewing against evening service guest forecast.' },
  { id: 'REQ-05', ingredient: 'Paneer', requiredQty: '8.0 Kg', currentStock: '0.0 Kg', priority: 'Urgent', requestedBy: 'Sandeep Yadav', status: 'Pending', time: '10:15 AM', department: 'Main Course', notes: 'Fresh cottage cheese required for evening banquet orders.' },
  { id: 'REQ-06', ingredient: 'Butter', requiredQty: '5.0 Kg', currentStock: '1.8 Kg', priority: 'High', requestedBy: 'Priya Sharma', status: 'Processing', time: '09:50 AM', department: 'Bakery & Pastas', notes: 'Unsalted cooking butter for garlic bread and sautéing.' },
  { id: 'REQ-07', ingredient: 'Fresh Basil', requiredQty: '2.0 Kg', currentStock: '0.2 Kg', priority: 'Medium', requestedBy: 'Amit Verma', status: 'Under Review', time: '09:30 AM', department: 'Garnish & Salads', notes: 'Hydroponic sweet basil for caprese and garnishing.' },
  { id: 'REQ-08', ingredient: 'Basmati Rice', requiredQty: '25.0 Kg', currentStock: '50.0 Kg', priority: 'Low', requestedBy: 'Rahul Mehta', status: 'Resolved', time: '09:10 AM', department: 'Biryani & Main Course', notes: 'Regular bulk replenishment.' },
  { id: 'REQ-09', ingredient: 'Garlic', requiredQty: '4.0 Kg', currentStock: '1.0 Kg', priority: 'High', requestedBy: 'Neha Gupta', status: 'Processing', time: '08:45 AM', department: 'Prep Station', notes: 'Peeled garlic cloves for daily paste making.' },
  { id: 'REQ-10', ingredient: 'Potatoes', requiredQty: '30.0 Kg', currentStock: '40.0 Kg', priority: 'Low', requestedBy: 'Sandeep Yadav', status: 'Resolved', time: '08:20 AM', department: 'Fry & Sides', notes: 'Russet potatoes for french fries and mash.' },
  { id: 'REQ-11', ingredient: 'Heavy Cream', requiredQty: '6.0 L', currentStock: '0.5 L', priority: 'Urgent', requestedBy: 'Rahul Mehta', status: 'Pending', time: '08:00 AM', department: 'Dessert & Sauces', notes: '35% dairy cream for Alfredo and mousses.' },
  { id: 'REQ-12', ingredient: 'Olive Oil', requiredQty: '10.0 L', currentStock: '2.0 L', priority: 'High', requestedBy: 'Priya Sharma', status: 'Processing', time: 'Yesterday', department: 'Sauté & Dressing', notes: 'Extra virgin olive oil for cold plates and salads.' },
  { id: 'REQ-13', ingredient: 'Onions', requiredQty: '20.0 Kg', currentStock: '18.0 Kg', priority: 'Low', requestedBy: 'Sneha Reddy', status: 'Resolved', time: 'Yesterday', department: 'Base Gravy', notes: 'Standard red onion replenishment.' },
  { id: 'REQ-14', ingredient: 'Mushroom', requiredQty: '5.0 Kg', currentStock: '0.8 Kg', priority: 'High', requestedBy: 'Amit Verma', status: 'Under Review', time: 'Yesterday', department: 'Pizza & Risotto', notes: 'Button and cremini mushrooms.' },
  { id: 'REQ-15', ingredient: 'Flour (Maida)', requiredQty: '25.0 Kg', currentStock: '25.0 Kg', priority: 'Low', requestedBy: 'Rahul Mehta', status: 'Resolved', time: 'Yesterday', department: 'Bakery', notes: 'Type 00 flour for pizza dough.' },
  { id: 'REQ-16', ingredient: 'Red Capsicum', requiredQty: '3.0 Kg', currentStock: '0.4 Kg', priority: 'Medium', requestedBy: 'Neha Gupta', status: 'Processing', time: 'Yesterday', department: 'Salad Station', notes: 'Bell peppers for salad and sizzlers.' },
  { id: 'REQ-17', ingredient: 'Yellow Capsicum', requiredQty: '3.0 Kg', currentStock: '0.3 Kg', priority: 'Medium', requestedBy: 'Neha Gupta', status: 'Processing', time: 'Yesterday', department: 'Salad Station', notes: 'Bell peppers for pasta bowls.' },
  { id: 'REQ-18', ingredient: 'Coriander Fresh', requiredQty: '2.0 Kg', currentStock: '0.5 Kg', priority: 'Medium', requestedBy: 'Sandeep Yadav', status: 'Resolved', time: '2 days ago', department: 'Garnish', notes: 'Fresh green herb bunch.' },
  { id: 'REQ-19', ingredient: 'Ginger', requiredQty: '3.0 Kg', currentStock: '6.0 Kg', priority: 'Low', requestedBy: 'Amit Verma', status: 'Resolved', time: '2 days ago', department: 'Base Prep', notes: 'Fresh ginger root.' },
  { id: 'REQ-20', ingredient: 'Truffle Oil', requiredQty: '1.0 L', currentStock: '0.1 L', priority: 'Urgent', requestedBy: 'Rahul Mehta', status: 'Under Review', time: '2 days ago', department: 'Specialty Finishing', notes: 'White truffle oil for risottos and gourmet fries.' },
  { id: 'REQ-21', ingredient: 'Parmesan Wedge', requiredQty: '4.0 Kg', currentStock: '0.5 Kg', priority: 'High', requestedBy: 'Priya Sharma', status: 'Processing', time: '2 days ago', department: 'Pasta Station', notes: '24-month aged Parmigiano Reggiano.' },
  { id: 'REQ-22', ingredient: 'Yogurt / Curd', requiredQty: '10.0 Kg', currentStock: '3.0 Kg', priority: 'Medium', requestedBy: 'Sandeep Yadav', status: 'Resolved', time: '3 days ago', department: 'Marinades', notes: 'Thick curd for tandoori prep.' },
  { id: 'REQ-23', ingredient: 'Lemon', requiredQty: '5.0 Kg', currentStock: '1.0 Kg', priority: 'Medium', requestedBy: 'Amit Verma', status: 'Resolved', time: '3 days ago', department: 'Beverage & Pass', notes: 'Fresh yellow lemons.' },
  { id: 'REQ-24', ingredient: 'Cooking Chocolate', requiredQty: '4.0 Kg', currentStock: '0.8 Kg', priority: 'High', requestedBy: 'Neha Gupta', status: 'Processing', time: '3 days ago', department: 'Pastry', notes: '54% dark Belgian chocolate buttons.' },
  { id: 'REQ-25', ingredient: 'Oregano Dry', requiredQty: '1.0 Kg', currentStock: '0.2 Kg', priority: 'Low', requestedBy: 'Rahul Mehta', status: 'Resolved', time: '4 days ago', department: 'Herb Rack', notes: 'Dry aromatic herbs.' },
  { id: 'REQ-26', ingredient: 'Black Pepper Corns', requiredQty: '2.0 Kg', currentStock: '1.2 Kg', priority: 'Low', requestedBy: 'Priya Sharma', status: 'Resolved', time: '4 days ago', department: 'Spice Rack', notes: 'Whole tellicherry black pepper.' },
  { id: 'REQ-27', ingredient: 'Sea Salt Flakes', requiredQty: '5.0 Kg', currentStock: '2.0 Kg', priority: 'Low', requestedBy: 'Sandeep Yadav', status: 'Resolved', time: '5 days ago', department: 'All Stations', notes: 'Flaky finishing sea salt.' },
  { id: 'REQ-28', ingredient: 'Yeast Instant', requiredQty: '1.0 Kg', currentStock: '0.1 Kg', priority: 'Urgent', requestedBy: 'Rahul Mehta', status: 'Resolved', time: '5 days ago', department: 'Bakery', notes: 'Dry active yeast for bread and doughs.' }
];

export const INITIAL_KITCHEN_STAFF = [
  {
    id: 'EMP-1001',
    name: 'Rohit Sharma',
    contact: '+91 98765 43210',
    email: 'rohit.sharma@aura.com',
    designation: 'Head Chef',
    station: 'Hot Kitchen',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Duty',
    joiningDate: '12 Jan 2022',
    experience: '8 Years',
    specialty: 'North Indian & Mughlai Gravies'
  },
  {
    id: 'EMP-1002',
    name: 'Priya Singh',
    contact: '+91 87654 32109',
    email: 'priya.singh@aura.com',
    designation: 'Chef',
    station: 'Starter Station',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Leave',
    joiningDate: '04 Mar 2023',
    experience: '5 Years',
    specialty: 'Tandoor & Continental Appetizers'
  },
  {
    id: 'EMP-1003',
    name: 'Amit Verma',
    contact: '+91 76543 21098',
    email: 'amit.verma@aura.com',
    designation: 'Assistant Chef',
    station: 'Beverage Station',
    shiftName: 'Evening',
    shiftTime: '03:00 PM - 11:00 PM',
    status: 'On Duty',
    joiningDate: '15 Jul 2023',
    experience: '3 Years',
    specialty: 'Artisanal Mocktails & Coffee Brews'
  },
  {
    id: 'EMP-1004',
    name: 'Neha Gupta',
    contact: '+91 65432 10987',
    email: 'neha.gupta@aura.com',
    designation: 'Chef',
    station: 'Bakery & Dessert Station',
    shiftName: 'Evening',
    shiftTime: '03:00 PM - 11:00 PM',
    status: 'Off Duty',
    joiningDate: '20 Sep 2022',
    experience: '6 Years',
    specialty: 'French Pastry & Gourmet Desserts'
  },
  {
    id: 'EMP-1005',
    name: 'Sandeep Yadav',
    contact: '+91 54321 09876',
    email: 'sandeep.yadav@aura.com',
    designation: 'Assistant Chef',
    station: 'Chinese Wok Station',
    shiftName: 'Night',
    shiftTime: '11:00 PM - 07:00 AM',
    status: 'On Duty',
    joiningDate: '10 Feb 2024',
    experience: '4 Years',
    specialty: 'Curry Sauces & Wok Stations'
  },
  {
    id: 'EMP-1006',
    name: 'Kavita Joshi',
    contact: '+91 91234 56780',
    email: 'kavita.joshi@aura.com',
    designation: 'Chef',
    station: 'Chinese Wok Station',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Duty',
    joiningDate: '11 Nov 2023',
    experience: '4 Years',
    specialty: 'Dim Sum & Pan-Asian Starters'
  },
  {
    id: 'EMP-1007',
    name: 'Vikram Malhotra',
    contact: '+91 92345 67891',
    email: 'vikram.malhotra@aura.com',
    designation: 'Senior Chef',
    station: 'Italian Kitchen',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Duty',
    joiningDate: '01 Jun 2021',
    experience: '7 Years',
    specialty: 'Continental & Italian Pastas'
  },
  {
    id: 'EMP-1008',
    name: 'Ananya Roy',
    contact: '+91 93456 78902',
    email: 'ananya.roy@aura.com',
    designation: 'Line Cook',
    station: 'Starter Station',
    shiftName: 'Evening',
    shiftTime: '03:00 PM - 11:00 PM',
    status: 'On Duty',
    joiningDate: '18 Aug 2024',
    experience: '2 Years',
    specialty: 'Salad Dressings & Cold Plates'
  },
  {
    id: 'EMP-1009',
    name: 'Rajesh Mehra',
    contact: '+91 94567 89013',
    email: 'rajesh.mehra@aura.com',
    designation: 'Assistant Chef',
    station: 'Hot Kitchen',
    shiftName: 'Evening',
    shiftTime: '03:00 PM - 11:00 PM',
    status: 'On Duty',
    joiningDate: '05 Jan 2023',
    experience: '3.5 Years',
    specialty: 'Biryanis & Rice Specialties'
  },
  {
    id: 'EMP-1010',
    name: 'Simran Kaur',
    contact: '+91 95678 90124',
    email: 'simran.kaur@aura.com',
    designation: 'Chef',
    station: 'Beverage Station',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Duty',
    joiningDate: '14 May 2023',
    experience: '4 Years',
    specialty: 'Specialty Teas & Smoothies'
  },
  {
    id: 'EMP-1011',
    name: 'Manish Kumar',
    contact: '+91 96789 01235',
    email: 'manish.kumar@aura.com',
    designation: 'Line Cook',
    station: 'Japanese Kitchen',
    shiftName: 'Evening',
    shiftTime: '03:00 PM - 11:00 PM',
    status: 'On Duty',
    joiningDate: '09 Oct 2024',
    experience: '2 Years',
    specialty: 'Frying & Tempura Techniques'
  },
  {
    id: 'EMP-1012',
    name: 'Deepak Patel',
    contact: '+91 97890 12346',
    email: 'deepak.patel@aura.com',
    designation: 'Line Cook',
    station: 'Hot Kitchen',
    shiftName: 'Evening',
    shiftTime: '03:00 PM - 11:00 PM',
    status: 'On Duty',
    joiningDate: '22 Feb 2024',
    experience: '2.5 Years',
    specialty: 'Tandoori Breads & Naan'
  },
  {
    id: 'EMP-1013',
    name: 'Pooja Tiwari',
    contact: '+91 98901 23457',
    email: 'pooja.tiwari@aura.com',
    designation: 'Assistant Chef',
    station: 'Bakery & Dessert Station',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Duty',
    joiningDate: '03 Dec 2023',
    experience: '3 Years',
    specialty: 'Traditional Indian Mithai'
  },
  {
    id: 'EMP-1014',
    name: 'Gaurav Nair',
    contact: '+91 99012 34568',
    email: 'gaurav.nair@aura.com',
    designation: 'Line Cook',
    station: 'Beverage Station',
    shiftName: 'Night',
    shiftTime: '11:00 PM - 07:00 AM',
    status: 'On Duty',
    joiningDate: '19 Apr 2024',
    experience: '1.5 Years',
    specialty: 'Barista & Late Shift Shakes'
  },
  {
    id: 'EMP-1015',
    name: 'Arjun Sen',
    contact: '+91 90123 45679',
    email: 'arjun.sen@aura.com',
    designation: 'Senior Chef',
    station: 'Grill & Fry Station',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Duty',
    joiningDate: '17 Mar 2022',
    experience: '6 Years',
    specialty: 'Seafood & Grilled Steaks'
  },
  {
    id: 'EMP-1016',
    name: 'Meera Chawla',
    contact: '+91 91235 67890',
    email: 'meera.chawla@aura.com',
    designation: 'Chef',
    station: 'Bakery & Dessert Station',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Duty',
    joiningDate: '29 Jun 2023',
    experience: '5 Years',
    specialty: 'Gelato, Mousse & Soufflés'
  },
  {
    id: 'EMP-1017',
    name: 'Karan Saxena',
    contact: '+91 92346 78901',
    email: 'karan.saxena@aura.com',
    designation: 'Line Cook',
    station: 'Starter Station',
    shiftName: 'Night',
    shiftTime: '11:00 PM - 07:00 AM',
    status: 'On Duty',
    joiningDate: '08 Jan 2024',
    experience: '2 Years',
    specialty: 'Night Prep & Finger Foods'
  },
  {
    id: 'EMP-1018',
    name: 'Rohan Bhatia',
    contact: '+91 93457 89012',
    email: 'rohan.bhatia@aura.com',
    designation: 'Assistant Chef',
    station: 'Grill & Fry Station',
    shiftName: 'Night',
    shiftTime: '11:00 PM - 07:00 AM',
    status: 'Off Duty',
    joiningDate: '12 Nov 2023',
    experience: '3 Years',
    specialty: 'Night Sauces & Roast Prep'
  },
  {
    id: 'EMP-1019',
    name: 'Sneha Roy',
    contact: '+91 94568 90123',
    email: 'sneha.roy@aura.com',
    designation: 'Line Cook',
    station: 'Beverage Station',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Leave',
    joiningDate: '01 Feb 2024',
    experience: '1.5 Years',
    specialty: 'Fresh Pressed Juices'
  },
  {
    id: 'EMP-1020',
    name: 'Vikas Deshmukh',
    contact: '+91 95679 01234',
    email: 'vikas.deshmukh@aura.com',
    designation: 'Line Cook',
    station: 'Hot Kitchen',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Duty',
    joiningDate: '25 Aug 2023',
    experience: '2.5 Years',
    specialty: 'Dal Makhani & Slow Simmers'
  },
  {
    id: 'EMP-1021',
    name: 'Tanvi Khanna',
    contact: '+91 96780 12345',
    email: 'tanvi.khanna@aura.com',
    designation: 'Line Cook',
    station: 'Italian Kitchen',
    shiftName: 'Morning',
    shiftTime: '07:00 AM - 03:00 PM',
    status: 'On Duty',
    joiningDate: '14 May 2024',
    experience: '1 Year',
    specialty: 'Bruschettas & Canapés'
  },
  {
    id: 'EMP-1022',
    name: 'Alok Pandey',
    contact: '+91 97891 23456',
    email: 'alok.pandey@aura.com',
    designation: 'Line Cook',
    station: 'Beverage Station',
    shiftName: 'Evening',
    shiftTime: '03:00 PM - 11:00 PM',
    status: 'On Duty',
    joiningDate: '06 Jul 2024',
    experience: '1.5 Years',
    specialty: 'Cold Infusions & Syrups'
  },
  {
    id: 'EMP-1023',
    name: 'Harsh Vardhan',
    contact: '+91 98902 34567',
    email: 'harsh.vardhan@aura.com',
    designation: 'Line Cook',
    station: 'Bakery & Dessert Station',
    shiftName: 'Night',
    shiftTime: '11:00 PM - 07:00 AM',
    status: 'On Duty',
    joiningDate: '11 Mar 2024',
    experience: '2 Years',
    specialty: 'Baking & Sponge Bases'
  },
  {
    id: 'EMP-1024',
    name: 'Anita Das',
    contact: '+91 99013 45678',
    email: 'anita.das@aura.com',
    designation: 'Line Cook',
    station: 'Bakery & Dessert Station',
    shiftName: 'Evening',
    shiftTime: '03:00 PM - 11:00 PM',
    status: 'Off Duty',
    joiningDate: '02 Oct 2023',
    experience: '2 Years',
    specialty: 'Chocolate Tempering & Garnishes'
  }
];

export const KITCHEN_STATION_ASSIGNMENTS = [
  {
    id: 'STN-01',
    station: 'Starter Station',
    assignedWork: 'Starters & Snacks',
    totalStaff: 6,
    onDuty: 5,
    stationKey: 'Starter'
  },
  {
    id: 'STN-02',
    station: 'Main Course Station',
    assignedWork: 'Main Dishes',
    totalStaff: 8,
    onDuty: 7,
    stationKey: 'Main Course'
  },
  {
    id: 'STN-03',
    station: 'Beverage Station',
    assignedWork: 'Drinks & Beverages',
    totalStaff: 5,
    onDuty: 4,
    stationKey: 'Beverage'
  },
  {
    id: 'STN-04',
    station: 'Dessert Station',
    assignedWork: 'Desserts',
    totalStaff: 5,
    onDuty: 4,
    stationKey: 'Dessert'
  }
];

export const STATION_BRIGADES = {
  'Starter': [
    {
      name: 'Rohit Sharma',
      id: 'EMP-1001',
      contact: '+91 98765 43210',
      email: 'rohit.sharma@aura.com',
      designation: 'Head Chef',
      shift: 'Morning',
      status: 'On Duty'
    },
    {
      name: 'Priya Singh',
      id: 'EMP-1002',
      contact: '+91 87654 32109',
      email: 'priya.singh@aura.com',
      designation: 'Chef',
      shift: 'Morning',
      status: 'On Leave'
    },
    {
      name: 'Anjali Mehta',
      id: 'EMP-1006',
      contact: '+91 76543 21098',
      email: 'anjali.mehta@aura.com',
      designation: 'Chef',
      shift: 'Night',
      status: 'On Duty'
    },
    {
      name: 'Amit Shah',
      id: 'EMP-1007',
      contact: '+91 65432 10987',
      email: 'amit.shah@aura.com',
      designation: 'Assistant Chef',
      shift: 'Evening',
      status: 'On Duty'
    },
    {
      name: 'Kavita Rani',
      id: 'EMP-1009',
      contact: '+91 54321 09876',
      email: 'kavita.rani@aura.com',
      designation: 'Assistant Chef',
      shift: 'Morning',
      status: 'On Duty'
    },
    {
      name: 'Deepak Verma',
      id: 'EMP-1011',
      contact: '+91 43210 98765',
      email: 'deepak.verma@aura.com',
      designation: 'Chef',
      shift: 'Evening',
      status: 'On Duty'
    }
  ],
  'Main Course': [
    { name: 'Sandeep Yadav', id: 'EMP-1005', contact: '+91 54321 09876', email: 'sandeep.yadav@aura.com', designation: 'Assistant Chef', shift: 'Night', status: 'On Duty' },
    { name: 'Vikram Malhotra', id: 'EMP-1007', contact: '+91 92345 67891', email: 'vikram.malhotra@aura.com', designation: 'Senior Chef', shift: 'Morning', status: 'On Duty' },
    { name: 'Rajesh Mehra', id: 'EMP-1009', contact: '+91 94567 89013', email: 'rajesh.mehra@aura.com', designation: 'Assistant Chef', shift: 'Evening', status: 'On Duty' },
    { name: 'Deepak Patel', id: 'EMP-1012', contact: '+91 97890 12346', email: 'deepak.patel@aura.com', designation: 'Line Cook', shift: 'Evening', status: 'On Duty' },
    { name: 'Arjun Sen', id: 'EMP-1015', contact: '+91 90123 45679', email: 'arjun.sen@aura.com', designation: 'Senior Chef', shift: 'Morning', status: 'On Duty' },
    { name: 'Rohan Bhatia', id: 'EMP-1018', contact: '+91 93457 89012', email: 'rohan.bhatia@aura.com', designation: 'Assistant Chef', shift: 'Night', status: 'Off Duty' },
    { name: 'Vikas Deshmukh', id: 'EMP-1020', contact: '+91 95679 01234', email: 'vikas.deshmukh@aura.com', designation: 'Line Cook', shift: 'Morning', status: 'On Duty' },
    { name: 'Suresh Raina', id: 'EMP-1025', contact: '+91 96543 21098', email: 'suresh.raina@aura.com', designation: 'Line Cook', shift: 'Morning', status: 'On Duty' }
  ],
  'Beverage': [
    { name: 'Amit Verma', id: 'EMP-1003', contact: '+91 76543 21098', email: 'amit.verma@aura.com', designation: 'Assistant Chef', shift: 'Evening', status: 'On Duty' },
    { name: 'Simran Kaur', id: 'EMP-1010', contact: '+91 95678 90124', email: 'simran.kaur@aura.com', designation: 'Chef', shift: 'Morning', status: 'On Duty' },
    { name: 'Gaurav Nair', id: 'EMP-1014', contact: '+91 99012 34568', email: 'gaurav.nair@aura.com', designation: 'Line Cook', shift: 'Night', status: 'On Duty' },
    { name: 'Sneha Roy', id: 'EMP-1019', contact: '+91 94568 90123', email: 'sneha.roy@aura.com', designation: 'Line Cook', shift: 'Morning', status: 'On Leave' },
    { name: 'Alok Pandey', id: 'EMP-1022', contact: '+91 97891 23456', email: 'alok.pandey@aura.com', designation: 'Line Cook', shift: 'Evening', status: 'On Duty' }
  ],
  'Dessert': [
    { name: 'Neha Gupta', id: 'EMP-1004', contact: '+91 65432 10987', email: 'neha.gupta@aura.com', designation: 'Chef', shift: 'Evening', status: 'Off Duty' },
    { name: 'Pooja Tiwari', id: 'EMP-1013', contact: '+91 98901 23457', email: 'pooja.tiwari@aura.com', designation: 'Assistant Chef', shift: 'Morning', status: 'On Duty' },
    { name: 'Meera Chawla', id: 'EMP-1016', contact: '+91 91235 67890', email: 'meera.chawla@aura.com', designation: 'Chef', shift: 'Morning', status: 'On Duty' },
    { name: 'Harsh Vardhan', id: 'EMP-1023', contact: '+91 98902 34567', email: 'harsh.vardhan@aura.com', designation: 'Line Cook', shift: 'Night', status: 'On Duty' },
    { name: 'Anita Das', id: 'EMP-1024', contact: '+91 99013 45678', email: 'anita.das@aura.com', designation: 'Line Cook', shift: 'Evening', status: 'On Duty' }
  ]
};


// ==========================================
// KITCHEN REPORTS & ANALYTICS DATASET
// Daily, Weekly, Monthly Operations, Prep Times, Delays, Wastage & Stations
// ==========================================

export const INITIAL_KITCHEN_REPORTS = {
  daily: {
    periodLabel: 'Today (26 Nov 2026)',
    summary: {
      totalOrders: 106,
      onTimeOrders: 102,
      delayedOrders: 4,
      onTimeRate: '96.2%',
      avgPrepTime: '11.4 min',
      targetPrepTime: '15.0 min',
      totalWastageKg: '3.2 Kg',
      wastageCost: '₹480',
      totalConsumptionKg: '184.5 Kg',
      stationEfficiency: '96.4%'
    },
    prepDelays: [
      { id: 'ORD-1029', table: 'T12', station: 'Pizzas & Breads', items: 'Margherita Pizza, Garlic Breadsticks', targetMin: 15, actualMin: 18, delayMin: 3, reason: 'Oven load during rush peak', status: 'Delayed' },
      { id: 'ORD-1027', table: 'T08', station: 'Sauté & Pastas', items: 'Tomato Soup, Penne Arbiatta', targetMin: 12, actualMin: 14, delayMin: 2, reason: 'Sauce reheating & cold pass wait', status: 'Delayed' },
      { id: 'ORD-1024', table: 'T01', station: 'Grill & Roasts', items: 'Tandoori Chicken Platter', targetMin: 20, actualMin: 25, delayMin: 5, reason: 'Marination thaw waiting time', status: 'Delayed' },
      { id: 'ORD-1019', table: 'T06', station: 'Fry & Sides', items: 'Crispy Calamari & Truffle Fries', targetMin: 10, actualMin: 13, delayMin: 3, reason: 'Oil temperature re-heating cycle', status: 'Delayed' },
      { id: 'ORD-1028', table: 'T10', station: 'Sauté & Pastas', items: 'Pasta Alfredo with Extra Parmesan', targetMin: 15, actualMin: 11, delayMin: 0, reason: 'None (Standard Flow)', status: 'On-Time' },
      { id: 'ORD-1026', table: 'T05', station: 'Salads & Cold Prep', items: 'Grilled Sandwich, Caesar Salad', targetMin: 10, actualMin: 8, delayMin: 0, reason: 'None (Standard Flow)', status: 'On-Time' },
      { id: 'ORD-1025', table: 'T03', station: 'Main Course', items: 'Veg Biryani, Paneer Butter Masala', targetMin: 18, actualMin: 16, delayMin: 0, reason: 'None (Standard Flow)', status: 'On-Time' }
    ],
    wastage: [
      { id: 'WST-101', date: 'Today, 26 Nov', ingredient: 'Tomato', category: 'Vegetables', qty: '0.8 Kg', estCost: '₹48', reason: 'Softened & bruised skin', station: 'Sauté Station', loggedBy: 'Priya Sharma' },
      { id: 'WST-102', date: 'Today, 26 Nov', ingredient: 'Fresh Milk', category: 'Dairy', qty: '1.0 L', estCost: '₹65', reason: 'Curdled during boiling test', station: 'Beverage & Dessert', loggedBy: 'Amit Verma' },
      { id: 'WST-103', date: 'Today, 26 Nov', ingredient: 'Burger Buns', category: 'Bakery', qty: '0.6 Kg', estCost: '₹55', reason: 'Crushed packaging in transit', station: 'Pizzas & Breads', loggedBy: 'Sandeep Yadav' },
      { id: 'WST-104', date: 'Today, 26 Nov', ingredient: 'Paneer Trim', category: 'Dairy', qty: '0.8 Kg', estCost: '₹312', reason: 'Uneven cube off-cuts', station: 'Main Course', loggedBy: 'Rohit Sharma' }
    ],
    consumption: [
      { id: 'CON-01', ingredient: 'Tomato', category: 'Vegetables', opening: '30.0 Kg', received: '0.0 Kg', consumed: '25.0 Kg', closing: '5.0 Kg', standardReq: '24.0 Kg', variance: '+1.0 Kg', status: 'Normal' },
      { id: 'CON-02', ingredient: 'Cheese (Mozzarella)', category: 'Dairy', opening: '15.0 Kg', received: '0.0 Kg', consumed: '15.0 Kg', closing: '0.0 Kg', standardReq: '13.5 Kg', variance: '+1.5 Kg', status: 'High Usage' },
      { id: 'CON-03', ingredient: 'Flour (Maida)', category: 'Grains', opening: '40.0 Kg', received: '0.0 Kg', consumed: '15.0 Kg', closing: '25.0 Kg', standardReq: '15.0 Kg', variance: '0.0 Kg', status: 'Normal' },
      { id: 'CON-04', ingredient: 'Paneer (Cottage Cheese)', category: 'Dairy', opening: '18.0 Kg', received: '0.0 Kg', consumed: '18.0 Kg', closing: '0.0 Kg', standardReq: '17.0 Kg', variance: '+1.0 Kg', status: 'High Usage' },
      { id: 'CON-05', ingredient: 'Onions', category: 'Vegetables', opening: '45.0 Kg', received: '0.0 Kg', consumed: '27.0 Kg', closing: '18.0 Kg', standardReq: '26.0 Kg', variance: '+1.0 Kg', status: 'Normal' },
      { id: 'CON-06', ingredient: 'Heavy Cooking Cream', category: 'Dairy', opening: '10.0 L', received: '0.0 L', consumed: '9.5 L', closing: '0.5 L', standardReq: '9.0 L', variance: '+0.5 L', status: 'High Usage' },
      { id: 'CON-07', ingredient: 'Basmati Rice', category: 'Grains', opening: '65.0 Kg', received: '0.0 Kg', consumed: '15.0 Kg', closing: '50.0 Kg', standardReq: '15.0 Kg', variance: '0.0 Kg', status: 'Normal' }
    ],
    stations: [
      { station: 'Sauté & Pastas', chef: 'Chef Vikram Malhotra', orders: 42, onTime: 40, delayed: 2, onTimeRate: '95.2%', avgPrep: '11.2 min', targetPrep: '12 min', efficiency: '96%' },
      { station: 'Grill & Roasts', chef: 'Chef Rohit Sharma', orders: 38, onTime: 36, delayed: 2, onTimeRate: '94.7%', avgPrep: '14.5 min', targetPrep: '15 min', efficiency: '94%' },
      { station: 'Pizzas & Breads', chef: 'Chef Sandeep Yadav', orders: 48, onTime: 47, delayed: 1, onTimeRate: '97.9%', avgPrep: '8.8 min', targetPrep: '10 min', efficiency: '98%' },
      { station: 'Salads & Cold Prep', chef: 'Chef Sneha Reddy', orders: 32, onTime: 31, delayed: 1, onTimeRate: '96.8%', avgPrep: '6.2 min', targetPrep: '7 min', efficiency: '97%' },
      { station: 'Fry & Sides', chef: 'Chef Amit Verma', orders: 40, onTime: 39, delayed: 1, onTimeRate: '97.5%', avgPrep: '7.1 min', targetPrep: '8 min', efficiency: '96%' },
      { station: 'Beverage & Dessert', chef: 'Chef Neha Gupta', orders: 26, onTime: 25, delayed: 1, onTimeRate: '96.1%', avgPrep: '5.5 min', targetPrep: '6 min', efficiency: '95%' }
    ]
  },
  weekly: {
    periodLabel: 'This Week (20 Nov - 26 Nov 2026)',
    summary: {
      totalOrders: 742,
      onTimeOrders: 711,
      delayedOrders: 31,
      onTimeRate: '95.8%',
      avgPrepTime: '12.1 min',
      targetPrepTime: '15.0 min',
      totalWastageKg: '18.5 Kg',
      wastageCost: '₹2,650',
      totalConsumptionKg: '1,290.0 Kg',
      stationEfficiency: '95.8%'
    },
    prepDelays: [
      { id: 'ORD-WK-01', table: 'T04', station: 'Grill & Roasts', items: 'Mix Grill Sizzler, Garlic Bread', targetMin: 20, actualMin: 26, delayMin: 6, reason: 'Peak Saturday dinner rush', status: 'Delayed' },
      { id: 'ORD-WK-02', table: 'T11', station: 'Pizzas & Breads', items: 'Thin Crust Farmhouse & Garlic Toast', targetMin: 15, actualMin: 19, delayMin: 4, reason: 'Dual order oven congestion', status: 'Delayed' },
      { id: 'ORD-WK-03', table: 'T02', station: 'Sauté & Pastas', items: 'Fettuccine Alfredo & Ravioli', targetMin: 14, actualMin: 17, delayMin: 3, reason: 'Fresh pasta boil delay', status: 'Delayed' },
      { id: 'ORD-WK-04', table: 'T09', station: 'Fry & Sides', items: 'Crispy Calamari, Masala Fries', targetMin: 10, actualMin: 13, delayMin: 3, reason: 'Simultaneous fry fryer bottleneck', status: 'Delayed' },
      { id: 'ORD-WK-05', table: 'T07', station: 'Beverage & Dessert', items: 'Chocolate Lava Cake with Gelato', targetMin: 12, actualMin: 15, delayMin: 3, reason: 'Baking chamber preheat cycle', status: 'Delayed' }
    ],
    wastage: [
      { id: 'WST-WK-01', date: '21 Nov 2026', ingredient: 'Spinach & Greens', category: 'Vegetables', qty: '2.5 Kg', estCost: '₹180', reason: 'Wilting due to cold room door seal issue', station: 'Salad Station', loggedBy: 'Sneha Reddy' },
      { id: 'WST-WK-02', date: '23 Nov 2026', ingredient: 'Tomato Batch', category: 'Vegetables', qty: '4.2 Kg', estCost: '₹252', reason: 'Bruised batch received from vendor', station: 'Prep Station', loggedBy: 'Rohit Sharma' },
      { id: 'WST-WK-03', date: '24 Nov 2026', ingredient: 'Fresh Heavy Cream', category: 'Dairy', qty: '3.0 L', estCost: '₹620', reason: 'Nearing expiry sour smell', station: 'Dessert Station', loggedBy: 'Neha Gupta' },
      { id: 'WST-WK-04', date: '25 Nov 2026', ingredient: 'Pizza Dough Balls', category: 'Bakery', qty: '3.8 Kg', estCost: '₹340', reason: 'Over-proofed overnight fermentation', station: 'Bakery Station', loggedBy: 'Sandeep Yadav' }
    ],
    consumption: [
      { id: 'CON-WK-01', ingredient: 'Tomato', category: 'Vegetables', opening: '180.0 Kg', received: '150.0 Kg', consumed: '175.0 Kg', closing: '155.0 Kg', standardReq: '170.0 Kg', variance: '+5.0 Kg', status: 'Normal' },
      { id: 'CON-WK-02', ingredient: 'Cheese (Mozzarella)', category: 'Dairy', opening: '95.0 Kg', received: '80.0 Kg', consumed: '88.0 Kg', closing: '87.0 Kg', standardReq: '82.0 Kg', variance: '+6.0 Kg', status: 'High Usage' },
      { id: 'CON-WK-03', ingredient: 'Flour (Maida)', category: 'Grains', opening: '250.0 Kg', received: '200.0 Kg', consumed: '190.0 Kg', closing: '260.0 Kg', standardReq: '190.0 Kg', variance: '0.0 Kg', status: 'Normal' },
      { id: 'CON-WK-04', ingredient: 'Paneer (Cottage Cheese)', category: 'Dairy', opening: '120.0 Kg', received: '100.0 Kg', consumed: '112.0 Kg', closing: '108.0 Kg', standardReq: '105.0 Kg', variance: '+7.0 Kg', status: 'High Usage' },
      { id: 'CON-WK-05', ingredient: 'Onions', category: 'Vegetables', opening: '280.0 Kg', received: '200.0 Kg', consumed: '210.0 Kg', closing: '270.0 Kg', standardReq: '205.0 Kg', variance: '+5.0 Kg', status: 'Normal' },
      { id: 'CON-WK-06', ingredient: 'Heavy Cooking Cream', category: 'Dairy', opening: '65.0 L', received: '50.0 L', consumed: '58.0 L', closing: '57.0 L', standardReq: '54.0 L', variance: '+4.0 L', status: 'High Usage' }
    ],
    stations: [
      { station: 'Sauté & Pastas', chef: 'Chef Vikram Malhotra', orders: 284, onTime: 271, delayed: 13, onTimeRate: '95.4%', avgPrep: '11.8 min', targetPrep: '12 min', efficiency: '96%' },
      { station: 'Grill & Roasts', chef: 'Chef Rohit Sharma', orders: 246, onTime: 232, delayed: 14, onTimeRate: '94.3%', avgPrep: '15.1 min', targetPrep: '15 min', efficiency: '94%' },
      { station: 'Pizzas & Breads', chef: 'Chef Sandeep Yadav', orders: 320, onTime: 312, delayed: 8, onTimeRate: '97.5%', avgPrep: '9.2 min', targetPrep: '10 min', efficiency: '98%' },
      { station: 'Salads & Cold Prep', chef: 'Chef Sneha Reddy', orders: 210, onTime: 204, delayed: 6, onTimeRate: '97.1%', avgPrep: '6.4 min', targetPrep: '7 min', efficiency: '97%' },
      { station: 'Fry & Sides', chef: 'Chef Amit Verma', orders: 275, onTime: 266, delayed: 9, onTimeRate: '96.7%', avgPrep: '7.4 min', targetPrep: '8 min', efficiency: '96%' },
      { station: 'Beverage & Dessert', chef: 'Chef Neha Gupta', orders: 180, onTime: 174, delayed: 6, onTimeRate: '96.7%', avgPrep: '5.8 min', targetPrep: '6 min', efficiency: '95%' }
    ]
  },
  monthly: {
    periodLabel: 'November 2026 (Month-to-Date)',
    summary: {
      totalOrders: 3180,
      onTimeOrders: 3058,
      delayedOrders: 122,
      onTimeRate: '96.1%',
      avgPrepTime: '11.8 min',
      targetPrepTime: '15.0 min',
      totalWastageKg: '64.0 Kg',
      wastageCost: '₹9,200',
      totalConsumptionKg: '5,420.0 Kg',
      stationEfficiency: '96.1%'
    },
    prepDelays: [
      { id: 'ORD-MO-01', table: 'Banquet Hall', station: 'Main Course & Grill', items: 'Banquet Buffet Mains (8 dishes)', targetMin: 25, actualMin: 32, delayMin: 7, reason: 'Guest count exceeded RSVP by 40%', status: 'Delayed' },
      { id: 'ORD-MO-02', table: 'T15', station: 'Sauté & Pastas', items: 'Truffle Mushroom Risotto, Gnocchi', targetMin: 16, actualMin: 21, delayMin: 5, reason: 'Arborio rice stock absorption step', status: 'Delayed' },
      { id: 'ORD-MO-03', table: 'T03', station: 'Pizzas & Breads', items: 'Calzone & Garlic Knots (4x)', targetMin: 14, actualMin: 18, delayMin: 4, reason: 'Stone oven hot-spot rotation', status: 'Delayed' }
    ],
    wastage: [
      { id: 'WST-MO-01', date: '05 Nov 2026', ingredient: 'Exotic Salad Mix', category: 'Vegetables', qty: '8.5 Kg', estCost: '₹1,250', reason: 'Supplier humidity packaging defect', station: 'Cold Station', loggedBy: 'Sneha Reddy' },
      { id: 'WST-MO-02', date: '12 Nov 2026', ingredient: 'Dairy & Creamer', category: 'Dairy', qty: '12.0 L', estCost: '₹1,850', reason: 'Refrigerator sensor glitch overnight', station: 'Store & Chill', loggedBy: 'Amit Verma' },
      { id: 'WST-MO-03', date: '19 Nov 2026', ingredient: 'Sourdough Starter & Dough', category: 'Bakery', qty: '14.0 Kg', estCost: '₹1,400', reason: 'High ambient temperature over-rise', station: 'Bakery', loggedBy: 'Sandeep Yadav' }
    ],
    consumption: [
      { id: 'CON-MO-01', ingredient: 'Tomato', category: 'Vegetables', opening: '200.0 Kg', received: '800.0 Kg', consumed: '720.0 Kg', closing: '280.0 Kg', standardReq: '700.0 Kg', variance: '+20.0 Kg', status: 'Normal' },
      { id: 'CON-MO-02', ingredient: 'Cheese (Mozzarella)', category: 'Dairy', opening: '100.0 Kg', received: '400.0 Kg', consumed: '360.0 Kg', closing: '140.0 Kg', standardReq: '340.0 Kg', variance: '+20.0 Kg', status: 'High Usage' },
      { id: 'CON-MO-03', ingredient: 'Flour (Maida)', category: 'Grains', opening: '300.0 Kg', received: '1,200.0 Kg', consumed: '1,200.0 Kg', closing: '300.0 Kg', standardReq: '1,200.0 Kg', variance: '0.0 Kg', status: 'Normal' },
      { id: 'CON-MO-04', ingredient: 'Paneer (Cottage Cheese)', category: 'Dairy', opening: '150.0 Kg', received: '500.0 Kg', consumed: '450.0 Kg', closing: '200.0 Kg', standardReq: '430.0 Kg', variance: '+20.0 Kg', status: 'High Usage' },
      { id: 'CON-MO-05', ingredient: 'Onions', category: 'Vegetables', opening: '350.0 Kg', received: '900.0 Kg', consumed: '890.0 Kg', closing: '360.0 Kg', standardReq: '880.0 Kg', variance: '+10.0 Kg', status: 'Normal' }
    ],
    stations: [
      { station: 'Sauté & Pastas', chef: 'Chef Vikram Malhotra', orders: 1220, onTime: 1172, delayed: 48, onTimeRate: '96.0%', avgPrep: '11.5 min', targetPrep: '12 min', efficiency: '96%' },
      { station: 'Grill & Roasts', chef: 'Chef Rohit Sharma', orders: 1040, onTime: 988, delayed: 52, onTimeRate: '95.0%', avgPrep: '14.8 min', targetPrep: '15 min', efficiency: '95%' },
      { station: 'Pizzas & Breads', chef: 'Chef Sandeep Yadav', orders: 1380, onTime: 1345, delayed: 35, onTimeRate: '97.4%', avgPrep: '9.0 min', targetPrep: '10 min', efficiency: '98%' },
      { station: 'Salads & Cold Prep', chef: 'Chef Sneha Reddy', orders: 890, onTime: 868, delayed: 22, onTimeRate: '97.5%', avgPrep: '6.3 min', targetPrep: '7 min', efficiency: '97%' },
      { station: 'Fry & Sides', chef: 'Chef Amit Verma', orders: 1150, onTime: 1115, delayed: 35, onTimeRate: '96.9%', avgPrep: '7.2 min', targetPrep: '8 min', efficiency: '96%' },
      { station: 'Beverage & Dessert', chef: 'Chef Neha Gupta', orders: 760, onTime: 738, delayed: 22, onTimeRate: '97.1%', avgPrep: '5.6 min', targetPrep: '6 min', efficiency: '96%' }
    ]
  }
};

export const INITIAL_SAVED_REPORTS = [
  {
    id: 'RPT-2026-D1126',
    title: 'Daily Kitchen Operations & Wastage Audit',
    frequency: 'Daily',
    date: '26 Nov 2026',
    shift: 'Full Day',
    createdBy: 'Chef Rohit Sharma',
    orders: 106,
    delayedOrders: 4,
    delayReason: 'Oven load peak & marination thaw wait',
    avgPrepTime: '11.4 min',
    totalWastage: '3.2 Kg',
    wastageIngredient: 'Tomato (0.8 Kg), Fresh Milk (1.0 L)',
    wastageReason: 'Softened skin & curdled boiling test',
    consumption: '184.5 Kg',
    station: 'Sauté & Pastas',
    stationScore: '96.4%',
    notes: 'Optimal lunch and evening service. Minor 3-min delay on pizza oven during 01:15 PM peak rush.'
  },
  {
    id: 'RPT-2026-W47',
    title: 'Weekly Speed, Wastage & Stock Burn Report',
    frequency: 'Weekly',
    date: '20 Nov - 26 Nov 2026',
    shift: 'Weekly Consolidated',
    createdBy: 'Executive Chef Rahul',
    orders: 742,
    delayedOrders: 31,
    delayReason: 'Weekend dinner rush & fryer queue',
    avgPrepTime: '12.1 min',
    totalWastage: '18.5 Kg',
    wastageIngredient: 'Spinach (2.5 Kg), Tomato Batch (4.2 Kg)',
    wastageReason: 'Cold room seal door issue, transit bruising',
    consumption: '1,290.0 Kg',
    station: 'Pizzas & Breads',
    stationScore: '95.8%',
    notes: 'Pizza & Breads achieved highest on-time rate at 97.9%. Cold room door seal inspected and resealed.'
  },
  {
    id: 'RPT-2026-M11',
    title: 'Monthly Comprehensive Kitchen Performance',
    frequency: 'Monthly',
    date: '01 Nov - 26 Nov 2026',
    shift: 'Monthly Consolidated',
    createdBy: 'Kitchen Management & Head Chef',
    orders: 3180,
    delayedOrders: 122,
    delayReason: 'Banquet headcount surge & rush queues',
    avgPrepTime: '11.8 min',
    totalWastage: '64.0 Kg',
    wastageIngredient: 'Exotic Salad Mix (8.5 Kg), Heavy Cream (12 L)',
    wastageReason: 'Packaging defects, overnight chiller sensor glitch',
    consumption: '5,420.0 Kg',
    station: 'All Stations',
    stationScore: '96.1%',
    notes: 'Overall prep time under standard 15-min SLA. Recipe adherence maintained at 98.2% across stations.'
  }
];

export const KitchenPortal = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('orders-kds');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Central App Store
  const { currentUser, orders: storeOrders = [], bookings = [], updateOrderStatus, cancelOrderItem, logout } = useAppStore();
  const priorityNowTick = usePriorityNowTick(5000);

  // Search filter for Live Orders table (Dashboard)
  const [searchQuery, setSearchQuery] = useState('');

  // Top Navbar Dropdown States & Refs (User Requests 1, 2, 3, 4)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const profileDropdownRef = useRef(null);
  const dateDropdownRef = useRef(null);
  const notifDropdownRef = useRef(null);
  const [staffActiveDropdown, setStaffActiveDropdown] = useState(null); // 'designation' | 'station' | 'status' | null
  const staffFilterRef = useRef(null);

  // Date Range Filtering State (Request 3: Start Date to End Date, End Date is optional)
  const [filterStartDate, setFilterStartDate] = useState('2026-11-24');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [dateFilterApplied, setDateFilterApplied] = useState({
    startDate: '2026-11-24',
    endDate: ''
  });

  // Top Navbar Kitchen Notifications (Request 4)
  const [kitchenNotifications, setKitchenNotifications] = useState([
    {
      id: 'notif-1',
      title: 'Rush Order Placed',
      message: 'Table T08 placed VIP rush order (5 items - Osso Buco).',
      time: '2 mins ago',
      type: 'rush',
      unread: true
    },
    {
      id: 'notif-2',
      title: 'Low Stock Alert: Tomato',
      message: 'Available stock is only 5 Kg. Minimum threshold is 10 Kg.',
      time: '15 mins ago',
      type: 'warning',
      unread: true
    },
    {
      id: 'notif-3',
      title: 'Temperature SLA Check',
      message: 'Cold prep station temperature normal at 3.2°C.',
      time: '45 mins ago',
      type: 'success',
      unread: false
    }
  ]);

  // Close top navbar dropdowns when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(e.target)) {
        setDateDropdownOpen(false);
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
      if (staffFilterRef.current && !staffFilterRef.current.contains(e.target)) {
        setStaffActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Live Orders state (Dashboard)
  const [liveOrders, setLiveOrders] = useState(INITIAL_LIVE_ORDERS);

  // KDS Orders state (Live Orders KDS tab matching Image 1)
  const [kdsOrders, setKdsOrders] = useState(INITIAL_KDS_ORDERS);

  // Sync live backend orders from Neon DB into KDS & Dashboard Live Orders
  useEffect(() => {
    if (!Array.isArray(storeOrders) || storeOrders.length === 0) return;
    const formatOrdTime = (iso) => {
      if (!iso) return 'Just now';
      try {
        return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      } catch {
        return 'Just now';
      }
    };
    const mapped = storeOrders.map((ord) => {
      const itemsArr = Array.isArray(ord.items) ? ord.items : [];
      const dishCount = itemsArr.reduce((sum, it) => sum + (Number(it.qty) || 1), 0);
      const rawStatus = ord.status || 'Placed';
      const kdsStatus = rawStatus === 'Placed' ? 'Pending' : rawStatus;
      return {
        id: ord.id,
        userId: ord.userId,
        customerEmail: ord.customerEmail,
        reservationId: ord.reservationId,
        createdAt: ord.createdAt,
        updatedAt: ord.updatedAt,
        time: formatOrdTime(ord.createdAt),
        tableNo: ord.tableNumber || 'T01',
        customer: ord.customerName || ord.placedBy || 'Customer',
        source: String(ord.placedBy || '').toLowerCase().includes('waiter') ? 'Waiter POS' : 'Customer App',
        dishCount,
        status: kdsStatus,
        customerStatus: rawStatus,
        priority: computeOrderWaitingPriority(ord, Date.now(), bookings, storeOrders),
        station: ord.station || 'Main Course',
        timer: '00:05:00',
        totalAmount: Number(ord.totalAmount) || 0,
        orderCustomization: ord.orderCustomization || '',
        customerNote: ord.customerNote || '',
        items: itemsArr.map((it) => ({
          id: it.id,
          name: it.name,
          qty: Number(it.qty) || 1,
          price: Number(it.price) || 0,
          customization: it.customization || it.customizations || '',
          notes: it.notes || '',
          status: it.status || 'Active',
          cancelReason: it.cancelReason || '',
          station: ord.station || 'Main Course',
        })),
      };
    });
    const liveIds = new Set(mapped.map((m) => m.id));
    setKdsOrders([...mapped, ...INITIAL_KDS_ORDERS.filter((m) => !liveIds.has(m.id))]);
    setLiveOrders([...mapped, ...INITIAL_LIVE_ORDERS.filter((m) => !liveIds.has(m.id))]);
    setSelectedKdsOrder((prev) => {
      if (!prev) return null;
      const updated = mapped.find((m) => m.id === prev.id);
      return updated ? { ...prev, ...updated } : prev;
    });
  }, [storeOrders]);
  const [selectedKdsOrder, setSelectedKdsOrder] = useState(null); // Modal state - initially null, opens when View is clicked
  const [kdsFilter, setKdsFilter] = useState('All');
  const [kdsSearch, setKdsSearch] = useState('');
  const [kdsPerPage, setKdsPerPage] = useState(10);
  const [kdsCurrentPage, setKdsCurrentPage] = useState(1);
  const [kdsTimerSeconds, setKdsTimerSeconds] = useState(1800); // 30 minutes default (1800 seconds)
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  const syncKitchenTimerToStorage = (orderId, isRunning, secondsLeft) => {
    saveOrderTimerState(
      orderId,
      isRunning,
      typeof secondsLeft === 'number' ? secondsLeft : kdsTimerSeconds
    );
  };
  const [isEditingTimer, setIsEditingTimer] = useState(false);
  const [customTimerMinutes, setCustomTimerMinutes] = useState('30');

  // Admin Manual Order Cancellation & Hold State
  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [cancelModalDish, setCancelModalDish] = useState(null);
  const [cancelReasonPreset, setCancelReasonPreset] = useState('Customer Request');
  const [cancelReasonCustom, setCancelReasonCustom] = useState('');
  const [cancelManagerNotification, setCancelManagerNotification] = useState(true);
  const [cancelValidationError, setCancelValidationError] = useState('');
  const [cancelSuccessToast, setCancelSuccessToast] = useState(null);

  useEffect(() => {
    if (!cancelModalOrder && !selectedKdsOrder) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [cancelModalOrder, selectedKdsOrder]);

  // Kitchen Performance State (Dynamic Actions)
  const [completedOrdersCount, setCompletedOrdersCount] = useState(102);
  const [avgPrepTimeMinutes, setAvgPrepTimeMinutes] = useState(8);
  const [onTimeRatePercent, setOnTimeRatePercent] = useState(96);
  const [completedOrdersLog, setCompletedOrdersLog] = useState(INITIAL_COMPLETED_ORDERS_LOG);
  const [activePerformanceModal, setActivePerformanceModal] = useState(null); // 'completed' | 'prepTime' | 'onTime' | 'efficiency' | null
  const [completedSearchQuery, setCompletedSearchQuery] = useState('');

  // Timer interval for real-time cooking countdown timer in Order Details (Default 30 minutes)
  useEffect(() => {
    if (!isTimerRunning) return;
    const timer = setInterval(() => {
      setKdsTimerSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isTimerRunning]);

  // When Preparation Timer crosses or reaches 0, mark status as Delayed in Kitchen & Customer View
  useEffect(() => {
    if (kdsTimerSeconds === 0 && selectedKdsOrder) {
      if (selectedKdsOrder.status !== 'Delayed' && selectedKdsOrder.status !== 'Served' && selectedKdsOrder.status !== 'Completed' && selectedKdsOrder.status !== 'Cancelled') {
        setSelectedKdsOrder(prev => prev ? {
          ...prev,
          originalStatus: prev.originalStatus || prev.status,
          status: 'Delayed',
          customerStatus: 'Delayed'
        } : null);

        setLiveOrders(prev => prev.map(o => o.id === selectedKdsOrder.id ? {
          ...o,
          originalStatus: o.originalStatus || o.status,
          status: 'Delayed',
          customerStatus: 'Delayed'
        } : o));

        setKdsOrders(prev => prev.map(o => o.id === selectedKdsOrder.id ? {
          ...o,
          originalStatus: o.originalStatus || o.status,
          status: 'Delayed',
          customerStatus: 'Delayed'
        } : o));

        if (updateOrderStatus) {
          updateOrderStatus(selectedKdsOrder.id, 'Delayed', 'Kitchen');
        }
      }
    } else if (kdsTimerSeconds > 0 && selectedKdsOrder && selectedKdsOrder.status === 'Delayed') {
      const restored = selectedKdsOrder.originalStatus || 'Preparing';
      setSelectedKdsOrder(prev => prev ? { ...prev, status: restored, customerStatus: restored } : null);
      setLiveOrders(prev => prev.map(o => o.id === selectedKdsOrder.id ? { ...o, status: restored, customerStatus: restored } : o));
      setKdsOrders(prev => prev.map(o => o.id === selectedKdsOrder.id ? { ...o, status: restored, customerStatus: restored } : o));
      if (updateOrderStatus) {
        updateOrderStatus(selectedKdsOrder.id, restored);
      }
    }
  }, [kdsTimerSeconds, selectedKdsOrder?.id]);

  const formatTimer = (totalSec) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleKdsAccept = (orderId) => {
    setIsTimerRunning(true);
    syncKitchenTimerToStorage(orderId, true, kdsTimerSeconds);
    setKdsOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Accepted', customerStatus: 'Preparing' } : o));
    setLiveOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Accepted', customerStatus: 'Preparing' } : o));
    if (selectedKdsOrder?.id === orderId) {
      setSelectedKdsOrder(prev => prev ? { ...prev, status: 'Accepted', customerStatus: 'Preparing' } : null);
    }
    if (updateOrderStatus) {
      updateOrderStatus(orderId, 'Preparing', 'Kitchen');
    }
  };

  const handleKdsMarkReady = (orderId) => {
    setIsTimerRunning(false);
    syncKitchenTimerToStorage(orderId, false, kdsTimerSeconds);
    setKdsOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Ready', customerStatus: 'Ready' } : o));
    setLiveOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Ready', customerStatus: 'Ready' } : o));
    if (selectedKdsOrder?.id === orderId) {
      setSelectedKdsOrder(prev => ({ ...prev, status: 'Ready', customerStatus: 'Ready' }));
    }
    if (updateOrderStatus) {
      updateOrderStatus(orderId, 'Ready', 'Kitchen');
    }
  };

  // Waiter accepts/picks up order from pass -> Marks status as Completed
  const handleKdsMarkCompleted = (orderId) => {
    setIsTimerRunning(false);
    setKdsOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Completed', customerStatus: 'Completed', completedBy: 'Waiter Accepted' } : o));
    setLiveOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Completed', customerStatus: 'Completed', completedBy: 'Waiter Accepted' } : o));
    if (selectedKdsOrder?.id === orderId) {
      setSelectedKdsOrder(prev => prev ? { ...prev, status: 'Completed', customerStatus: 'Completed', completedBy: 'Waiter Accepted' } : null);
    }
    setCompletedOrdersCount(prev => prev + 1);
    const kdsOrder = kdsOrders.find(o => o.id === orderId);
    setCompletedOrdersLog(prev => [
      {
        id: orderId,
        table: kdsOrder?.tableNo || 'T01',
        items: kdsOrder?.dishCount || 2,
        waiter: 'Waiter Julian / Rohit',
        completedAt: 'Just now',
        prepTime: '8 min',
        onTime: true,
        station: 'Main Course'
      },
      ...prev
    ]);
    if (updateOrderStatus) {
      updateOrderStatus(orderId, 'Completed');
    }
  };

  // Admin Manual Order Cancellation Handler (Mandatory reason & Manager Notification)
  const handleInitiateCancel = (order) => {
    setCancelModalOrder(order);
    setCancelModalDish(null);
    setCancelReasonPreset('Customer Request');
    setCancelReasonCustom('');
    setCancelManagerNotification(true);
    setCancelValidationError('');
  };

  const handleInitiateCancelDish = (order, dish) => {
    setCancelModalOrder(order);
    setCancelModalDish(dish);
    setCancelReasonPreset('Out of Ingredients');
    setCancelReasonCustom('');
    setCancelManagerNotification(true);
    setCancelValidationError('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelReasonPreset && !cancelReasonCustom.trim()) {
      setCancelValidationError('Cancellation reason is mandatory. Please select or enter a reason.');
      return;
    }

    const finalReason = cancelReasonCustom.trim()
      ? (cancelReasonPreset ? `${cancelReasonPreset} - ${cancelReasonCustom.trim()}` : cancelReasonCustom.trim())
      : cancelReasonPreset;

    const orderId = cancelModalOrder.id;

    if (cancelModalDish) {
      if (cancelOrderItem && cancelModalDish.id) {
        const res = await cancelOrderItem(orderId, cancelModalDish.id, finalReason, 'Kitchen');
        if (res && !res.ok) {
          setCancelValidationError(res.error || 'Could not cancel this dish. Please try again.');
          return;
        }
      }

      const patchOrderItems = (ord) => {
        if (ord.id !== orderId) return ord;
        const nextItems = (ord.items || []).map((it) =>
          (cancelModalDish.id ? it.id === cancelModalDish.id : it.name === cancelModalDish.name)
            ? { ...it, status: 'Cancelled', cancelReason: finalReason }
            : it
        );
        const nextTotal = nextItems
          .filter((it) => it.status !== 'Cancelled')
          .reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);
        return { ...ord, items: nextItems, totalAmount: nextTotal };
      };

      setKdsOrders((prev) => prev.map(patchOrderItems));
      setLiveOrders((prev) => prev.map(patchOrderItems));
      if (selectedKdsOrder?.id === orderId) {
        setSelectedKdsOrder((prev) => (prev ? patchOrderItems(prev) : null));
      }

      if (cancelManagerNotification) {
        setCancelSuccessToast({
          orderId: `${orderId} (${cancelModalDish.name})`,
          reason: finalReason,
          manager: 'Kuruva Mahesh'
        });
        setTimeout(() => setCancelSuccessToast(null), 5000);
      }

      setCancelModalDish(null);
      setCancelModalOrder(null);
      return;
    }

    // Update in KDS orders
    setKdsOrders(prev => prev.map(o => o.id === orderId ? {
      ...o,
      status: 'Cancelled',
      cancellationReason: finalReason,
      managerNotified: cancelManagerNotification,
      cancelledAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } : o));

    // Update in Live orders if present
    setLiveOrders(prev => prev.map(o => o.id === orderId ? {
      ...o,
      status: 'Cancelled',
      cancellationReason: finalReason,
      managerNotified: cancelManagerNotification
    } : o));

    // Update currently selected KDS order if open in details modal
    if (selectedKdsOrder?.id === orderId) {
      setSelectedKdsOrder(prev => prev ? {
        ...prev,
        status: 'Cancelled',
        cancellationReason: finalReason,
        managerNotified: cancelManagerNotification,
        cancelledAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      } : null);
    }

    setIsTimerRunning(false);

    if (updateOrderStatus) {
      updateOrderStatus(orderId, 'Cancelled');
    }

    // Trigger Manager Notification Alert & Toast
    if (cancelManagerNotification) {
      setCancelSuccessToast({
        orderId,
        reason: finalReason,
        manager: 'Kuruva Mahesh (Duty Manager)',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      setTimeout(() => {
        setCancelSuccessToast(null);
      }, 5000);
    }

    setCancelModalOrder(null);
    setCancelValidationError('');
  };

  // Admin Manual On Hold / Resume Toggle Handler
  const handleKdsToggleHold = (orderId) => {
    const targetOrder = kdsOrders.find(o => o.id === orderId) || selectedKdsOrder;
    const isCurrentlyHold = targetOrder?.status === 'On Hold';
    const nextStatus = isCurrentlyHold ? (targetOrder?.previousStatus || 'Preparing') : 'On Hold';

    setKdsOrders(prev => prev.map(o => o.id === orderId ? {
      ...o,
      previousStatus: isCurrentlyHold ? undefined : o.status,
      status: nextStatus
    } : o));

    setLiveOrders(prev => prev.map(o => o.id === orderId ? {
      ...o,
      previousStatus: isCurrentlyHold ? undefined : o.status,
      status: nextStatus
    } : o));

    if (selectedKdsOrder?.id === orderId) {
      setSelectedKdsOrder(prev => prev ? {
        ...prev,
        previousStatus: isCurrentlyHold ? undefined : prev.status,
        status: nextStatus
      } : null);
    }

    if (nextStatus === 'On Hold') {
      setIsTimerRunning(false);
      syncKitchenTimerToStorage(orderId, false, kdsTimerSeconds);
    } else {
      setIsTimerRunning(true);
      syncKitchenTimerToStorage(orderId, true, kdsTimerSeconds);
    }

    if (updateOrderStatus) {
      updateOrderStatus(orderId, nextStatus);
    }
  };

  // General Admin Manual Status Selector Handler
  const handleKdsManualStatus = (orderId, newStatus) => {
    if (newStatus === 'Cancelled') {
      const order = kdsOrders.find(o => o.id === orderId) || selectedKdsOrder;
      if (order) handleInitiateCancel(order);
      return;
    }
    if (newStatus === 'On Hold') {
      handleKdsToggleHold(orderId);
      return;
    }

    setKdsOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    setLiveOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    if (selectedKdsOrder?.id === orderId) {
      setSelectedKdsOrder(prev => prev ? { ...prev, status: newStatus } : null);
    }
    if (newStatus === 'Ready') {
      handleKdsMarkReady(orderId);
    } else if (newStatus === 'Completed' || newStatus === 'Served') {
      handleKdsMarkCompleted(orderId);
    } else {
      if (newStatus === 'Preparing' || newStatus === 'Accepted') {
        setIsTimerRunning(true);
      }
      if (updateOrderStatus) {
        updateOrderStatus(orderId, newStatus);
      }
    }
  };

  const kdsStatusCounts = useMemo(() => {
    const counts = {
      All: kdsOrders.length,
      Pending: 0,
      Accepted: 0,
      Preparing: 0,
      Ready: 0,
      'On Hold': 0,
      Cancelled: 0,
      Completed: 0,
      Served: 0
    };
    kdsOrders.forEach(o => {
      if (counts[o.status] !== undefined) {
        counts[o.status]++;
      }
    });
    return counts;
  }, [kdsOrders]);

  const kdsFilterTabs = [
    { id: 'All', label: 'All Orders', count: kdsStatusCounts.All, icon: LayoutGrid },
    { id: 'Accepted', label: 'Accepted', count: kdsStatusCounts.Accepted, icon: CheckCircle2 },
    { id: 'Preparing', label: 'Preparing', count: kdsStatusCounts.Preparing, icon: Flame },
    { id: 'Ready', label: 'Ready', count: kdsStatusCounts.Ready, icon: CheckCircle2 },
    { id: 'Served', label: 'Served', count: kdsStatusCounts.Served || 0, icon: CheckCircle2 },
    { id: 'On Hold', label: 'On Hold', count: kdsStatusCounts['On Hold'] || 0, icon: PauseCircle },
    { id: 'Cancelled', label: 'Cancelled', count: kdsStatusCounts.Cancelled || 0, icon: XCircle },
    { id: 'Completed', label: 'Completed', count: kdsStatusCounts.Completed || 0, icon: CheckCircle2 }
  ];

  const [kdsStationFilter, setKdsStationFilter] = useState('All Stations');

  const allFilteredKdsOrders = useMemo(() => {
    return kdsOrders.filter(ord => {
      const matchesStatus = kdsFilter === 'All'
        || ord.status === kdsFilter;
      const ordStation = (ord.station || '').toLowerCase();
      const matchesStation =
        kdsStationFilter === 'All Stations' ||
        (kdsStationFilter === 'Pasta & Sauté'
          ? ordStation.includes('pasta') || ordStation.includes('sauté') || ordStation.includes('saute')
          : ordStation === kdsStationFilter.toLowerCase());
      const q = kdsSearch.toLowerCase().trim();
      const matchesSearch = !q || (
        ord.id.toLowerCase().includes(q) ||
        ord.tableNo.toLowerCase().includes(q) ||
        (ord.customer && ord.customer.toLowerCase().includes(q)) ||
        (ord.items && ord.items.some(it => it.name.toLowerCase().includes(q)))
      );
      return matchesStatus && matchesStation && matchesSearch;
    });
  }, [kdsOrders, kdsFilter, kdsStationFilter, kdsSearch]);

  const totalKdsOrders = allFilteredKdsOrders.length;
  const totalKdsPages = Math.max(1, Math.ceil(totalKdsOrders / kdsPerPage));

  const paginatedKdsOrders = useMemo(() => {
    const start = (kdsCurrentPage - 1) * kdsPerPage;
    return allFilteredKdsOrders.slice(start, start + kdsPerPage);
  }, [allFilteredKdsOrders, kdsCurrentPage, kdsPerPage]);

  // Modal for Viewing Order Details (Dashboard)
  const [selectedOrderModal, setSelectedOrderModal] = useState(null);

  // Quick Alerts State (Ingredient Expiry, Quality Issues, Equipment Failure, Critical Stock)
  const [kitchenAlerts, setKitchenAlerts] = useState(INITIAL_KITCHEN_ALERTS);
  const [activeAlertItem, setActiveAlertItem] = useState(null);
  const [alertActionNotification, setAlertActionNotification] = useState(null);
  const [activeAlertsHistoryModal, setActiveAlertsHistoryModal] = useState(false);
  const [selectedAlertModal, setSelectedAlertModal] = useState(null);
  const [requisitionSuccess, setRequisitionSuccess] = useState(false);
  const [alertsActionLog, setAlertsActionLog] = useState([
    { id: 'log-01', time: '11:15 AM', alert: 'Critical Stock Alerts', action: 'Internal storehouse transfer verified', user: 'Head Chef' },
    { id: 'log-02', time: '09:40 AM', alert: 'Quality Issues', action: 'Morning receiving inspection logged', user: 'Sous Chef' }
  ]);

  const handleExecuteAlertAction = (alertId, actionType, actionTitle, detailMsg) => {
    setAlertActionNotification({
      type: actionType,
      title: actionTitle,
      message: detailMsg
    });

    setKitchenAlerts(prev => prev.map(alt => {
      if (alt.id === alertId) {
        return {
          ...alt,
          status: 'Resolved (' + actionTitle + ')',
          lastAction: actionTitle,
          resolvedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
      }
      return alt;
    }));

    setAlertsActionLog(prev => [
      {
        id: 'log-' + Date.now(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        alert: activeAlertItem?.title || 'Alert',
        action: actionTitle,
        user: 'Chef Mahesh'
      },
      ...prev
    ]);

    setTimeout(() => {
      setAlertActionNotification(null);
      setActiveAlertItem(null);
    }, 1900);
  };

  const handleResetAllAlerts = () => {
    setKitchenAlerts(INITIAL_KITCHEN_ALERTS);
    setAlertActionNotification({
      type: 'reset',
      title: 'Alerts Reset to Active',
      message: 'All 4 alerts have been reset to active state for testing.'
    });
    setTimeout(() => {
      setAlertActionNotification(null);
    }, 1800);
  };

  const [requisitionForm, setRequisitionForm] = useState({
    requestType: 'Restock Requisition',
    quantity: '15',
    unit: 'Kg',
    priority: 'Urgent (Before Service)',
    note: 'Stock for Tomato is currently Low Stock (5 Kg). Please arrange restock for kitchen operations.'
  });

  useEffect(() => {
    if (selectedAlertModal) {
      const detail = selectedAlertModal.detail || '';
      if (detail.includes('Cheese')) {
        setRequisitionForm({
          requestType: 'Restock Requisition',
          quantity: '10',
          unit: 'Kg',
          priority: 'Immediate Rush',
          note: 'Stock for Cheese is currently Out of Stock (0 Kg). Urgent supplier requisition required immediately.'
        });
      } else if (detail.includes('Basil')) {
        setRequisitionForm({
          requestType: 'Restock Requisition',
          quantity: '2',
          unit: 'Kg',
          priority: 'Urgent (Before Service)',
          note: 'Stock for Basil Leaves is currently running short (200g remaining). Please arrange restock for kitchen operations.'
        });
      } else {
        setRequisitionForm({
          requestType: 'Restock Requisition',
          quantity: '15',
          unit: 'Kg',
          priority: 'Urgent (Before Service)',
          note: 'Stock for Tomato is currently Low Stock (5 Kg). Please arrange restock for kitchen operations.'
        });
      }
    }
  }, [selectedAlertModal]);

  // Stock & Issues State (Matching Image 1 Exactly)
  const [inventoryItems, setInventoryItems] = useState(INITIAL_INVENTORY_ITEMS);
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [stockCurrentPage, setStockCurrentPage] = useState(1);
  const stockItemsPerPage = 6;
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [selectedIngredientView, setSelectedIngredientView] = useState(null);
  const [qualityIssuesCount, setQualityIssuesCount] = useState(2);

  // Stock Requests & Issues State (Matching User's Reference Image Exactly)
  const [stockRequests, setStockRequests] = useState(INITIAL_STOCK_REQUESTS);
  const [stockRequestSearch, setStockRequestSearch] = useState('');
  const [stockRequestPage, setStockRequestPage] = useState(1);
  const stockRequestPerPage = 4;
  const [selectedStockRequest, setSelectedStockRequest] = useState(null);

  const filteredStockRequests = useMemo(() => {
    return stockRequests.filter(req => {
      const q = stockRequestSearch.toLowerCase().trim();
      if (!q) return true;
      return (
        req.ingredient.toLowerCase().includes(q) ||
        req.requestedBy.toLowerCase().includes(q) ||
        req.priority.toLowerCase().includes(q) ||
        req.status.toLowerCase().includes(q)
      );
    });
  }, [stockRequests, stockRequestSearch]);

  const totalStockRequestPages = Math.ceil(filteredStockRequests.length / stockRequestPerPage) || 1;

  const currentStockRequests = useMemo(() => {
    const start = (stockRequestPage - 1) * stockRequestPerPage;
    return filteredStockRequests.slice(start, start + stockRequestPerPage);
  }, [filteredStockRequests, stockRequestPage, stockRequestPerPage]);

  // Report Stock Issue Form State
  const [reportForm, setReportForm] = useState({
    issueType: 'Quality Issue',
    ingredientName: 'Tomato',
    availableQty: '10',
    requiredQty: '15',
    description: 'Tomatoes are not fresh, please check.',
    image: null
  });
  const [ingredientDropdownOpen, setIngredientDropdownOpen] = useState(false);
  const [ingredientFilterText, setIngredientFilterText] = useState('');
  const ingredientDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (ingredientDropdownRef.current && !ingredientDropdownRef.current.contains(event.target)) {
        setIngredientDropdownOpen(false);
      }
    };
    if (ingredientDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [ingredientDropdownOpen]);

  // Dedicated Raise Stock Request State (Dispatches directly to Manager & Admin)
  const [raiseStockModalOpen, setRaiseStockModalOpen] = useState(false);
  const [raiseStockForm, setRaiseStockForm] = useState({
    ingredient: 'Tomato',
    requiredQty: '10.0',
    unit: 'Kg',
    currentStock: '5.0',
    priority: 'High',
    requestedBy: 'Chef Rahul',
    department: 'Main Course',
    notes: 'Low stock, required for evening dinner service.'
  });
  const [raiseStockDropdownOpen, setRaiseStockDropdownOpen] = useState(false);
  const [raiseStockSearchText, setRaiseStockSearchText] = useState('');
  const raiseStockDropdownRef = useRef(null);
  const [stockSuccessAlert, setStockSuccessAlert] = useState(null);

  useEffect(() => {
    const handleClickOutsideRaise = (event) => {
      if (raiseStockDropdownRef.current && !raiseStockDropdownRef.current.contains(event.target)) {
        setRaiseStockDropdownOpen(false);
      }
    };
    if (raiseStockDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutsideRaise);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutsideRaise);
    };
  }, [raiseStockDropdownOpen]);

  // Quick Alert Modal Dispatcher matching User's Exact Images:
  // 1. Quality Issues -> Image 2 (Report Stock Issue modal)
  // 2. Stock Request / Pending Stock -> Image 3 (Raise Stock Request modal)
  // 3. Delayed Orders -> Image 4 (Order Details ORD-1025 modal with timer)
  const handleQuickAlertClick = (alt) => {
    if (alt.category === 'quality' || alt.id === 'alt-quality') {
      setReportForm(prev => ({
        ...prev,
        issueType: 'Quality Issue',
        ingredientName: 'Tomato',
        availableQty: '10',
        requiredQty: '15',
        description: 'Tomatoes are not fresh, please check.'
      }));
      setReportModalOpen(true);
    } else if (alt.category === 'stock-request' || alt.id === 'alt-stock-request') {
      setRaiseStockForm(prev => ({
        ...prev,
        ingredient: 'Tomato',
        department: 'Main Course',
        requiredQty: '10.0',
        unit: 'Kg',
        currentStock: '5.0',
        priority: 'High',
        requestedBy: 'Chef Rahul',
        notes: 'Critical for evening service and order fulfillment.'
      }));
      setRaiseStockModalOpen(true);
    } else if (alt.category === 'pending-stock' || alt.id === 'alt-pending-stock') {
      setRaiseStockForm(prev => ({
        ...prev,
        ingredient: 'Cheese',
        department: 'Main Course',
        requiredQty: '8.0',
        unit: 'Kg',
        currentStock: '0.0',
        priority: 'High',
        requestedBy: 'Chef Rahul',
        notes: 'Awaiting manager approval for inventory restock.'
      }));
      setRaiseStockModalOpen(true);
    } else if (alt.category === 'delay-order' || alt.id === 'alt-delay-order' || alt.category === 'delay') {
      const delayedOrderData = {
        id: 'ORD-1030',
        time: '01:08 PM',
        tableNo: 'T02',
        dishCount: 3,
        status: 'Delayed',
        customerStatus: 'Delayed',
        originalStatus: 'Preparing',
        customerNote: 'Chicken Tikka should be well-charred on the edges with fresh lemon wedges.',
        items: [
          { name: 'Chicken Tikka', qty: 2, customization: 'Spicy' },
          { name: 'Mint Chutney', qty: 1, customization: '-' }
        ]
      };
      setSelectedKdsOrder(delayedOrderData);
      setKdsOrders(prev => prev.map(o => o.id === 'ORD-1030' ? { ...o, status: 'Delayed', customerStatus: 'Delayed' } : o));
      setLiveOrders(prev => prev.map(o => o.id === 'ORD-1030' ? { ...o, status: 'Delayed', customerStatus: 'Delayed' } : o));
      setKdsTimerSeconds(0); // 00:00:00 matching image 4 exactly
      setIsTimerRunning(false);
    } else {
      setActiveAlertItem(alt);
    }
  };


  const handleRaiseStockSubmit = (e) => {
    if (e) e.preventDefault();
    const newReq = {
      id: `REQ-${Date.now().toString().slice(-5)}`,
      ingredient: raiseStockForm.ingredient || 'Custom Ingredient',
      requiredQty: `${raiseStockForm.requiredQty || '5.0'} ${raiseStockForm.unit || 'Kg'}`,
      currentStock: `${raiseStockForm.currentStock || '0.0'} ${raiseStockForm.unit || 'Kg'}`,
      priority: raiseStockForm.priority || 'High',
      requestedBy: raiseStockForm.requestedBy || 'Chef Rahul',
      status: 'Pending',
      time: 'Just now',
      department: raiseStockForm.department || 'Main Course',
      notes: raiseStockForm.notes || 'Requisition dispatched directly to Manager & Admin.'
    };
    setStockRequests(prev => [newReq, ...prev]);
    try {
      const existing = JSON.parse(localStorage.getItem('lunar_manager_stock_issues_v2') || '[]');
      const next = [newReq, ...(Array.isArray(existing) ? existing : [])];
      localStorage.setItem('lunar_manager_stock_issues_v2', JSON.stringify(next));
      window.dispatchEvent(new Event('lunar-kitchen-stock-requests-updated'));
    } catch {
      // ignore storage errors
    }
    setRaiseStockModalOpen(false);
    setRaiseStockDropdownOpen(false);
    setCancelModalOrder(null);
    setCancelValidationError('');
    setStockSuccessAlert(`Stock request for ${newReq.ingredient} (${newReq.requiredQty}) successfully sent to Manager & Admin!`);
    setTimeout(() => {
      setStockSuccessAlert(null);
    }, 5000);
  };

  useEffect(() => {
    const syncRequestStatuses = () => {
      try {
        const saved = JSON.parse(localStorage.getItem('lunar_manager_stock_issues_v2') || '[]');
        if (!Array.isArray(saved) || !saved.length) return;
        const byId = new Map(saved.map((r) => [r.id, r.status]));
        setStockRequests((prev) =>
          prev.map((req) => {
            const nextStatus = byId.get(req.id);
            return nextStatus && nextStatus !== req.status ? { ...req, status: nextStatus } : req;
          })
        );
      } catch {
        // ignore storage errors
      }
    };
    const onStorage = (e) => {
      if (!e.key || e.key === 'lunar_manager_stock_issues_v2') syncRequestStatuses();
    };
    window.addEventListener('lunar-manager-stock-requests-updated', syncRequestStatuses);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lunar-manager-stock-requests-updated', syncRequestStatuses);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Ingredient Details & Stock Edit Form State
  const [ingredientEditForm, setIngredientEditForm] = useState({
    id: '',
    name: '',
    category: '',
    availableQty: '',
    minStock: '',
    unit: 'Kg',
    location: 'Walk-in Cooler Shelf A',
    station: 'Main Course',
    notes: ''
  });
  const [ingredientUpdateSuccess, setIngredientUpdateSuccess] = useState(false);

  const handleOpenIngredientDetails = (ingredient) => {
    setSelectedIngredientView(ingredient);
    setIngredientEditForm({
      id: ingredient.id,
      name: ingredient.name,
      category: ingredient.category || 'Vegetables',
      availableQty: String(ingredient.availableQty ?? '0'),
      minStock: String(ingredient.minStock ?? '10'),
      unit: ingredient.unit || 'Kg',
      location: ingredient.location || 'Walk-in Cooler Shelf A',
      station: ingredient.station || 'Main Course',
      notes: ''
    });
    setIngredientUpdateSuccess(false);
  };

  const handleSaveIngredientUpdate = (e) => {
    if (e) e.preventDefault();
    const parsedAvail = parseFloat(ingredientEditForm.availableQty) || 0;
    const parsedMin = parseFloat(ingredientEditForm.minStock) || 0;
    const computedStatus = parsedAvail <= 0 ? 'Out of Stock' : parsedAvail < parsedMin ? 'Low Stock' : 'Available';

    setInventoryItems(prev => prev.map(item => {
      if (item.id === ingredientEditForm.id) {
        return {
          ...item,
          name: ingredientEditForm.name,
          category: ingredientEditForm.category,
          availableQty: isNaN(Number(ingredientEditForm.availableQty)) ? ingredientEditForm.availableQty : Number(ingredientEditForm.availableQty),
          minStock: parsedMin,
          unit: ingredientEditForm.unit,
          location: ingredientEditForm.location,
          station: ingredientEditForm.station,
          status: computedStatus
        };
      }
      return item;
    }));

    setIngredientUpdateSuccess(true);
    setTimeout(() => {
      setSelectedIngredientView(null);
      setIngredientUpdateSuccess(false);
    }, 1200);
  };

  const handleReportFormChange = (field, value) => {
    setReportForm(prev => {
      let finalValue = value;
      if (field === 'availableQty') {
        // User request: Allow alphabets and numbers, max 6 characters
        const filtered = value.replace(/[^a-zA-Z0-9\s.]/g, '');
        finalValue = filtered.slice(0, 6);
      }
      const updated = { ...prev, [field]: finalValue };
      if (field === 'ingredientName') {
        const found = inventoryItems.find(i => i.name === value);
        if (found) {
          updated.availableQty = String(found.availableQty).slice(0, 6);
        }
      }
      return updated;
    });
  };

  const handleReportSubmit = (e) => {
    if (e) e.preventDefault();
    setQualityIssuesCount(prev => prev + 1);

    const ingName = reportForm.ingredientName || 'Custom Ingredient';
    const existingMatch = inventoryItems.find(
      (item) => String(item.name || '').trim().toLowerCase() === String(ingName).trim().toLowerCase()
    );
    const nowIso = new Date().toISOString();
    const newOverviewItem = {
      id: `ING-${Date.now().toString().slice(-4)}`,
      name: ingName,
      category: existingMatch?.category || 'Other',
      availableQty: Number.isFinite(parseFloat(reportForm.availableQty)) ? parseFloat(reportForm.availableQty) : 0,
      minStock: Number.isFinite(parseFloat(reportForm.requiredQty)) ? parseFloat(reportForm.requiredQty) : 0,
      unit: existingMatch?.unit || 'Kg',
      location: existingMatch?.location || 'Walk-in Cooler Shelf A',
      station: existingMatch?.station || 'Main Course',
      createdAt: nowIso,
      reportedIssue: {
        id: `ISS-${Date.now().toString().slice(-5)}`,
        issueType: reportForm.issueType || 'Other',
        ingredient: ingName,
        currentStock: reportForm.availableQty ? `${reportForm.availableQty} ${existingMatch?.unit || 'Kg'}` : '0 Kg',
        requiredQty: reportForm.requiredQty ? `${reportForm.requiredQty} ${existingMatch?.unit || 'Kg'}` : '0 Kg',
        notes: reportForm.description || '—',
        image: reportForm.image || '',
        status: 'Pending',
        createdAt: nowIso,
      },
    };
    setInventoryItems(prev => [newOverviewItem, ...prev]);
    setStockCurrentPage(1);
    const saveToStorage = (issueObj, rowObj) => {
      const existingIssues = JSON.parse(localStorage.getItem('lunar_kitchen_reported_issues_v1') || '[]');
      const nextIssues = [issueObj, ...(Array.isArray(existingIssues) ? existingIssues : [])];
      localStorage.setItem('lunar_kitchen_reported_issues_v1', JSON.stringify(nextIssues));

      const rawStockStr = localStorage.getItem('lunar_manager_stock_items_v2');
      const managerStockRaw = rawStockStr ? JSON.parse(rawStockStr) : MANAGER_INITIAL_INVENTORY_ITEMS;
      if (Array.isArray(managerStockRaw)) {
        localStorage.setItem('lunar_manager_stock_items_v2', JSON.stringify([rowObj, ...managerStockRaw]));
      }
    };
    const managerRow = {
      id: newOverviewItem.id,
      name: newOverviewItem.name,
      category: newOverviewItem.category,
      availableQty: newOverviewItem.availableQty,
      minStock: newOverviewItem.minStock,
      unit: newOverviewItem.unit,
      issueType: newOverviewItem.reportedIssue.issueType || 'Other',
      issueStatus: 'Pending',
      createdAt: nowIso,
      description: newOverviewItem.reportedIssue.notes,
      image: newOverviewItem.reportedIssue.image,
      reportedIssueId: newOverviewItem.reportedIssue.id,
    };
    try {
      saveToStorage(newOverviewItem.reportedIssue, managerRow);
      window.dispatchEvent(new Event('lunar-kitchen-stock-issues-updated'));
      window.dispatchEvent(new CustomEvent('lunar-manager-stock-updated'));
    } catch {
      try {
        // Fallback if large base64 image exceeds localStorage quota
        saveToStorage(
          { ...newOverviewItem.reportedIssue, image: '' },
          { ...managerRow, image: '' }
        );
        window.dispatchEvent(new Event('lunar-kitchen-stock-issues-updated'));
        window.dispatchEvent(new CustomEvent('lunar-manager-stock-updated'));
      } catch {
        // ignore storage errors
      }
    }
    setReportModalOpen(false);
  };

  useEffect(() => {
    const syncResolvedStatus = () => {
      try {
        const saved = JSON.parse(localStorage.getItem('lunar_kitchen_reported_issues_v1') || '[]');
        if (!Array.isArray(saved) || !saved.length) return;
        const statusById = new Map(saved.map((iss) => [iss.id, iss.status]));
        const statusByName = new Map(saved.map((iss) => [String(iss.ingredient || '').trim().toLowerCase(), iss.status]));
        setInventoryItems((prev) =>
          prev.map((item) => {
            if (!item.reportedIssue) return item;
            const nextStatus = statusById.get(item.reportedIssue.id) || statusByName.get(String(item.name || '').trim().toLowerCase());
            return nextStatus && nextStatus !== item.reportedIssue.status
              ? { ...item, reportedIssue: { ...item.reportedIssue, status: nextStatus } }
              : item;
          })
        );
        setSelectedIngredientView((prev) => {
          if (!prev?.reportedIssue) return prev;
          const nextStatus = statusById.get(prev.reportedIssue.id) || statusByName.get(String(prev.name || '').trim().toLowerCase());
          return nextStatus && nextStatus !== prev.reportedIssue.status
            ? { ...prev, reportedIssue: { ...prev.reportedIssue, status: nextStatus } }
            : prev;
        });
      } catch {
        // ignore storage errors
      }
    };
    const onStorage = (e) => {
      if (!e.key || e.key === 'lunar_kitchen_reported_issues_v1') syncResolvedStatus();
    };
    window.addEventListener('lunar-manager-stock-resolved', syncResolvedStatus);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lunar-manager-stock-resolved', syncResolvedStatus);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const stockStats = useMemo(() => {
    const totalRequests = stockRequests.length;
    const pendingStock = stockRequests.filter(r => r.status !== 'Resolved').length;
    const resolvedStock = stockRequests.filter(r => r.status === 'Resolved').length;
    return {
      total: totalRequests,
      stockRequest: totalRequests,
      pendingStock,
      resolvedStock,
      qualityIssues: qualityIssuesCount
    };
  }, [stockRequests, qualityIssuesCount]);

  const filteredStockItems = useMemo(() => {
    return inventoryItems.filter(item => {
      const q = stockSearchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q)
      );
    });
  }, [inventoryItems, stockSearchQuery]);

  const uniqueInventoryOptions = useMemo(() => {
    const seen = new Set();
    return inventoryItems.filter((item) => {
      const key = String(item?.name || '').trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [inventoryItems]);

  const totalStockPages = Math.ceil(filteredStockItems.length / stockItemsPerPage) || 1;
  const currentStockItems = useMemo(() => {
    const start = (stockCurrentPage - 1) * stockItemsPerPage;
    return filteredStockItems.slice(start, start + stockItemsPerPage);
  }, [filteredStockItems, stockCurrentPage, stockItemsPerPage]);

  // Date range formatted label for display
  const displayDateLabel = useMemo(() => {
    if (!dateFilterApplied.startDate) return 'All Dates';
    const formatD = (ds) => {
      if (!ds) return '';
      const d = new Date(ds + 'T00:00:00');
      return isNaN(d.getTime()) ? ds : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    if (dateFilterApplied.endDate && dateFilterApplied.endDate !== dateFilterApplied.startDate) {
      return `${formatD(dateFilterApplied.startDate)} - ${formatD(dateFilterApplied.endDate)}`;
    }
    return formatD(dateFilterApplied.startDate);
  }, [dateFilterApplied]);

  // Dynamic Dashboard Stats based on applied date range (Request 3: Dashboard data changes date-wise)
  const dashboardStats = useMemo(() => {
    const total = kdsOrders.length;
    const pending = kdsOrders.filter((o) => {
      const s = String(o.status || '').toLowerCase();
      const cs = String(o.customerStatus || '').toLowerCase();
      return s === 'pending' || s === 'new' || cs === 'placed';
    }).length;
    const preparing = kdsOrders.filter((o) => {
      const s = String(o.status || '').toLowerCase();
      const cs = String(o.customerStatus || '').toLowerCase();
      return s === 'preparing' || s === 'accepted' || cs === 'preparing';
    }).length;
    const ready = kdsOrders.filter((o) => {
      const s = String(o.status || '').toLowerCase();
      const cs = String(o.customerStatus || '').toLowerCase();
      return s === 'ready' || s === 'completed' || cs === 'ready' || cs === 'completed';
    }).length;
    const delayed = kdsOrders.filter((o) => {
      const s = String(o.status || '').toLowerCase();
      const cs = String(o.customerStatus || '').toLowerCase();
      return s === 'delayed' || s === 'on hold' || cs === 'delayed';
    }).length;
    const cancelled = kdsOrders.filter((o) => {
      const s = String(o.status || '').toLowerCase();
      const cs = String(o.customerStatus || '').toLowerCase();
      return s === 'cancelled' || cs === 'cancelled';
    }).length;
    const trendTotal = Math.max(1, pending + preparing + ready);
    const pendingP = Math.round((pending / trendTotal) * 100);
    const preparingP = Math.round((preparing / trendTotal) * 100);
    const readyP = Math.max(0, 100 - pendingP - preparingP);
    const onTime = total > 0 ? Math.max(0, Math.round(((total - delayed) / total) * 100)) : 100;
    const activeStationsCount = new Set(
      kdsOrders
        .filter((o) => !['completed', 'cancelled'].includes(String(o.status || '').toLowerCase()))
        .map((o) => o.station || 'Main Course')
    ).size || 1;
    const completedPct = total > 0 ? Math.min(100, Math.round((ready / total) * 100)) : 0;

    return {
      totalOrders: total,
      pendingOrders: pending,
      preparingOrders: preparing,
      readyOrders: ready,
      delayedOrders: delayed,
      cancelledOrders: cancelled,
      completedCount: ready,
      completedPct,
      activeStationsCount,
      avgPrepTime: avgPrepTimeMinutes,
      onTimeRate: onTime,
      pendingPct: pendingP,
      preparingPct: preparingP,
      readyPct: readyP
    };
  }, [kdsOrders, avgPrepTimeMinutes]);

  useEffect(() => {
    const openQualityIssues = inventoryItems.filter((i) => i.reportedIssue && i.reportedIssue.status !== 'Resolved');
    const pendingReqs = stockRequests.filter((r) => r.status !== 'Resolved');
    const delayedKds = kdsOrders.filter((o) => {
      const s = String(o.status || '').toLowerCase();
      return s === 'delayed' || s === 'on hold';
    });
    setKitchenAlerts((prev) =>
      prev.map((alt) => {
        if (alt.category === 'quality' || alt.id === 'alt-quality') {
          const latest = openQualityIssues[0];
          const qualityText = latest
            ? `${latest.name} (${latest.reportedIssue.issueType})`
            : 'All ingredient quality checks passed';
          return {
            ...alt,
            item: qualityText,
            detail: qualityText,
            status: openQualityIssues.length > 0 ? 'Action Required' : 'Resolved (All Clear)',
          };
        }
        if (alt.category === 'stock-request' || alt.id === 'alt-stock-request') {
          const latestReq = stockRequests[0];
          const reqText = latestReq
            ? `${latestReq.ingredient} • ${latestReq.requiredQty} (${stockRequests.length} total)`
            : 'No active stock requisitions';
          return {
            ...alt,
            item: reqText,
            detail: reqText,
            status: stockRequests.length > 0 ? 'Action Required' : 'Resolved (All Clear)',
          };
        }
        if (alt.category === 'pending-stock' || alt.id === 'alt-pending-stock') {
          const latestPending = pendingReqs[0];
          const pendingText = latestPending
            ? `${latestPending.ingredient} (${pendingReqs.length} Pending Approval)`
            : 'All Stock Requests Resolved';
          return {
            ...alt,
            item: pendingText,
            detail: pendingText,
            status: pendingReqs.length === 0 ? 'Resolved (All Clear)' : 'Action Required',
          };
        }
        if (alt.category === 'delay-order' || alt.id === 'alt-delay-order' || alt.category === 'delay') {
          const firstDelayed = delayedKds[0];
          const delayText = firstDelayed
            ? `${firstDelayed.id} (Table ${firstDelayed.tableNo}) • ${delayedKds.length} Delayed`
            : 'No delayed orders — all active orders on track';
          return {
            ...alt,
            item: delayText,
            detail: delayText,
            status: delayedKds.length === 0 ? 'Resolved (On Time)' : 'Action Required',
          };
        }
        return alt;
      })
    );
  }, [kdsOrders, stockRequests, inventoryItems]);

  // Filtered Live Orders for Dashboard
  const filteredLiveOrders = useMemo(() => {
    return kdsOrders.filter(ord => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        String(ord.id || '').toLowerCase().includes(q) ||
        String(ord.tableNo || '').toLowerCase().includes(q) ||
        String(ord.source || '').toLowerCase().includes(q) ||
        String(ord.status || '').toLowerCase().includes(q) ||
        (ord.station && ord.station.toLowerCase().includes(q)) ||
        (ord.waiter && ord.waiter.toLowerCase().includes(q))
      );
    });
  }, [kdsOrders, searchQuery]);

  // Handle Order Status Transition (Dashboard)
  const handleUpdateOrderStatus = (orderId, newStatus) => {
    setLiveOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    setKdsOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    if (updateOrderStatus) {
      updateOrderStatus(orderId, newStatus);
    }
    if (selectedOrderModal && selectedOrderModal.id === orderId) {
      setSelectedOrderModal(prev => ({ ...prev, status: newStatus }));
    }
    if (newStatus === 'Ready') {
      setCompletedOrdersCount(prev => prev + 1);
      const foundOrder = liveOrders.find(o => o.id === orderId);
      setCompletedOrdersLog(prev => [
        {
          id: orderId,
          table: foundOrder?.tableNo || 'T01',
          items: foundOrder?.totalItems || 3,
          waiter: foundOrder?.waiter || 'Julian Vance',
          completedAt: 'Just now',
          prepTime: '7 min',
          onTime: true,
          station: foundOrder?.items?.[0]?.station || 'Main Kitchen'
        },
        ...prev
      ]);
    }
    if (updateOrderStatus) {
      updateOrderStatus(orderId, newStatus);
    }
  };

  // ==========================================
  // STAFF & SHIFT STATE (TAB 4 - MATCHING REFERENCE IMAGE)
  // ==========================================
  const [staffList, setStaffList] = useState(INITIAL_KITCHEN_STAFF);

  useEffect(() => {
    let active = true;
    const syncKitchenStaff = async () => {
      try {
        const res = await getStaff();
        if (!active || !res?.ok || !Array.isArray(res.data) || !res.data.length) return;
        const kitchenRows = res.data
          .filter((s) => {
            const role = String(s?.role || '').trim().toLowerCase();
            const dept = String(s?.department || '').trim().toLowerCase();
            return role === 'kitchen' || dept === 'kitchen';
          })
          .map((s) => {
            const rawEmpId = String(s.employeeId || '').trim();
            const formattedEmpId = rawEmpId && rawEmpId.toUpperCase().startsWith('EMP-')
              ? rawEmpId
              : `EMP-${1000 + (Number(rawEmpId || s.id) || 0)}`;
            return {
              id: s.id,
              employeeId: formattedEmpId,
            name: s.name || 'Kitchen Staff',
            contact: s.phone || '—',
            email: s.email || '—',
            designation: s.designation || 'Chef',
            station: s.station || 'Starter Station',
            shiftName: s.shift || 'Morning',
            shiftTime: s.shiftTime || '10:00 AM – 3:00 PM',
            status: s.attendanceStatus || (s.status === 'Inactive' ? 'Off Duty' : 'On Duty'),
            experience: s.experienceTenure || '1 Year',
            joiningDate: s.joined || '—',
              specialty: s.specialty || 'Culinary Operations',
            };
          });
        if (kitchenRows.length) {
          setStaffList(kitchenRows);
        }
      } catch {
        // keep fallback staff list if API unavailable
      }
    };
    syncKitchenStaff();
    const intervalId = window.setInterval(syncKitchenStaff, 2000);
    const onStaffUpdated = () => syncKitchenStaff();
    window.addEventListener('lunar-staff-updated', onStaffUpdated);
    window.addEventListener('storage', onStaffUpdated);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('lunar-staff-updated', onStaffUpdated);
      window.removeEventListener('storage', onStaffUpdated);
    };
  }, []);
  const [stationList, setStationList] = useState(KITCHEN_STATION_ASSIGNMENTS);
  const [staffSearch, setStaffSearch] = useState('');
  const [designationFilter, setDesignationFilter] = useState('All');
  const [stationFilter, setStationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [staffCurrentPage, setStaffCurrentPage] = useState(1);
  const staffPerPage = 5;
  const [selectedStaffMember, setSelectedStaffMember] = useState(null);

  // ==========================================
  // KITCHEN REPORTS & ANALYTICS STATE
  // ==========================================
  const [reportsData, setReportsData] = useState(INITIAL_KITCHEN_REPORTS);
  const [savedReports, setSavedReports] = useState(INITIAL_SAVED_REPORTS);
  const [reportFrequencyFilter, setReportFrequencyFilter] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [reportSubTab, setReportSubTab] = useState('all'); // 'all' | 'prep' | 'wastage' | 'consumption' | 'stations' | 'history'
  const [manualReportModalOpen, setManualReportModalOpen] = useState(false);
  const [reportSuccessAlert, setReportSuccessAlert] = useState('');
  const [selectedReportView, setSelectedReportView] = useState(null);

  // Manual Report Creation Form State
  const [manualReportForm, setManualReportForm] = useState({
    title: '',
    frequency: 'Daily',
    shift: 'Full Day',
    date: new Date().toISOString().slice(0, 10),
    station: 'All Stations',
    avgPrepTime: '11.5',
    delayedOrders: '3',
    delayReason: 'Peak lunch hour station queue & oven bottleneck',
    wastageIngredient: 'Tomato',
    wastageQty: '1.2',
    wastageUnit: 'Kg',
    wastageReason: 'Softened & bruised skin',
    consumedQty: '48.0',
    stationScore: '96',
    notes: 'Service executed efficiently. Minor oven queuing at 01:15 PM resolved quickly.'
  });

  // Current Active Report Data based on Frequency
  const currentReportData = useMemo(() => {
    return reportsData[reportFrequencyFilter] || reportsData.daily;
  }, [reportsData, reportFrequencyFilter]);

  // Auto-calculation functions for Consumption and Station Performance Score based on details above
  const calculateAutoConsumption = (freq, shift, station, wastage = 0) => {
    const stationBase = {
      'All Stations': 185,
      'Sauté & Pastas': 46,
      'Grill & Roasts': 42,
      'Pizzas & Breads': 52,
      'Salads & Cold Prep': 24,
      'Fry & Sides': 36,
      'Beverage & Dessert': 22
    };
    let base = stationBase[station] || 185;
    const shiftMultiplier = {
      'Full Day': 1.0,
      'Morning Shift': 0.45,
      'Evening Shift': 0.55,
      'Night Shift': 0.20
    };
    base *= (shiftMultiplier[shift] || 1.0);
    if (freq === 'Weekly') base *= 7;
    else if (freq === 'Monthly') base *= 28;
    const w = parseFloat(wastage) || 0;
    return (base + (w * 0.5)).toFixed(1);
  };

  const calculateAutoStationScore = (avgPrep, delays) => {
    const prep = parseFloat(avgPrep) || 11.5;
    const d = parseInt(delays, 10) || 0;
    let score = 98.0 - (d * 1.2);
    if (prep > 13) {
      score -= ((prep - 13) * 1.5);
    } else if (prep < 11) {
      score += 0.8;
    }
    score = Math.max(75, Math.min(99.4, score));
    return score.toFixed(1);
  };

  // Automatically recalculate Consumption & Station Score when top details change
  useEffect(() => {
    if (!manualReportModalOpen) return;
    const autoCons = calculateAutoConsumption(
      manualReportForm.frequency,
      manualReportForm.shift,
      manualReportForm.station,
      manualReportForm.wastageQty
    );
    const autoScore = calculateAutoStationScore(
      manualReportForm.avgPrepTime,
      manualReportForm.delayedOrders
    );
    setManualReportForm(prev => ({
      ...prev,
      consumedQty: autoCons,
      stationScore: autoScore
    }));
  }, [
    manualReportForm.frequency,
    manualReportForm.shift,
    manualReportForm.station,
    manualReportForm.avgPrepTime,
    manualReportForm.delayedOrders,
    manualReportForm.wastageQty,
    manualReportModalOpen
  ]);

  // Search and Filter for the Single Reports Table
  const [reportSearchQuery, setReportSearchQuery] = useState('');
  const [reportTablePage, setReportTablePage] = useState(1);
  const reportsPerPage = 6;

  // Filtered reports for the one single table
  const filteredReportsList = useMemo(() => {
    return savedReports.filter(rpt => {
      const matchesFreq = reportFrequencyFilter === 'all' || rpt.frequency.toLowerCase() === reportFrequencyFilter.toLowerCase();
      const q = reportSearchQuery.toLowerCase().trim();
      if (!q) return matchesFreq;
      const matchesSearch = (
        rpt.title.toLowerCase().includes(q) ||
        rpt.id.toLowerCase().includes(q) ||
        rpt.createdBy.toLowerCase().includes(q) ||
        (rpt.station && rpt.station.toLowerCase().includes(q)) ||
        (rpt.wastageIngredient && rpt.wastageIngredient.toLowerCase().includes(q)) ||
        (rpt.delayReason && rpt.delayReason.toLowerCase().includes(q))
      );
      return matchesFreq && matchesSearch;
    });
  }, [savedReports, reportFrequencyFilter, reportSearchQuery]);

  const totalReportPages = Math.ceil(filteredReportsList.length / reportsPerPage) || 1;
  const currentReportsPageItems = useMemo(() => {
    const start = (reportTablePage - 1) * reportsPerPage;
    return filteredReportsList.slice(start, start + reportsPerPage);
  }, [filteredReportsList, reportTablePage, reportsPerPage]);

  // Export Consolidated Report Table to Excel (.csv with UTF-8 BOM)
  const exportKitchenReportToExcel = (frequency = reportFrequencyFilter, specificReport = null) => {
    const recordsToExport = specificReport ? [specificReport] : filteredReportsList;
    const currentDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const currentTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    let csv = '\uFEFF'; // UTF-8 BOM for Excel compatibility

    csv += '========================================================================================================================\r\n';
    csv += 'AURA DINING - KITCHEN OPERATIONS AUDIT REPORT\r\n';
    csv += `Scope / Frequency: ${frequency === 'all' ? 'ALL REPORTS' : frequency.toUpperCase()}\r\n`;
    csv += `Generated On: ${currentDate} at ${currentTime}\r\n`;
    csv += 'Prepared By: Kitchen Management & Operations Portal\r\n';
    csv += '========================================================================================================================\r\n\r\n';

    csv += 'Report ID,Report Title,Frequency,Date,Shift,Audited By,Avg Prep Time,Delayed Orders,Primary Delay Reason,Food Wastage,Wastage Reason,Total Consumption,Station / Scope,Station Score,Chef Audit Notes\r\n';

    recordsToExport.forEach(r => {
      csv += `"${r.id}","${(r.title || '').replace(/"/g, '""')}","${r.frequency}","${r.date}","${r.shift || 'Full Day'}","${(r.createdBy || '').replace(/"/g, '""')}","${r.avgPrepTime || '11.5 min'}","${r.delayedOrders || 0} Orders","${(r.delayReason || '-').replace(/"/g, '""')}","${(r.totalWastage || '0 Kg') + (r.wastageIngredient ? ' (' + r.wastageIngredient + ')' : '')}","${(r.wastageReason || '-').replace(/"/g, '""')}","${r.consumption || '0 Kg'}","${(r.station || 'All Stations').replace(/"/g, '""')}","${r.stationScore || '96%'}","${(r.notes || '-').replace(/"/g, '""')}"\r\n`;
    });

    csv += '\r\n========================================================================================================================\r\n';
    csv += 'END OF AUDIT REPORT - AURA DINING RESTAURANT MANAGEMENT SYSTEM\r\n';

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = specificReport
      ? `${specificReport.id}_${specificReport.title.replace(/[^a-zA-Z0-9]/g, '_')}.csv`
      : `Aura_Kitchen_Reports_${frequency}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Direct PDF Download using pure jsPDF (Robust, Executive Formatted, Zero-Blank Guarantee)
  const exportKitchenReportsToPDF = (frequency = 'all', specificRecords = null) => {
    try {
      // If specificRecords is passed, use that; otherwise export all saved reports in one consolidated multi-page PDF
      const recordsToExport = specificRecords || savedReports;
      if (!recordsToExport || recordsToExport.length === 0) {
        alert('No reports found to download.');
        return;
      }

      // String sanitization helper to guarantee safe ASCII rendering without font corruption
      const sanitize = (val) => {
        if (val === null || val === undefined) return '';
        return String(val)
          .replace(/[\u2014\u2013]/g, '-')
          .replace(/[\u2022\u00B7]/g, '|')
          .replace(/[\u2018\u2019]/g, "'")
          .replace(/[\u201C\u201D]/g, '"')
          .replace(/[éèêë]/gi, 'e')
          .replace(/[₹]/g, 'Rs. ')
          .replace(/[≤]/g, '<=')
          .replace(/[≥]/g, '>=')
          .replace(/[^\x00-\x7F]/g, ' ')
          .trim();
      };

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const currentDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const currentTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

      recordsToExport.forEach((r, idx) => {
        if (idx > 0) {
          doc.addPage();
        }

        // 1. Top Header Banner (Burgundy / Burnt Orange #B5662C)
        doc.setFillColor(181, 102, 44);
        doc.rect(0, 0, 210, 24, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.text('AURA DINING - KITCHEN OPERATIONS AUDIT REPORT', 14, 11);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(240, 230, 225);
        doc.text('Certified Food Production, Wastage, Speed & Station Performance Audit Log', 14, 17);

        // Scope Pill on Top Right
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(158, 6, 38, 12, 2, 2, 'F');
        doc.setTextColor(181, 102, 44);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.text(`${sanitize(r.frequency || 'AUDIT').toUpperCase()} REPORT`, 177, 13.5, { align: 'center' });

        // 2. Report Details Header Box
        doc.setFillColor(248, 244, 242);
        doc.setDrawColor(234, 227, 223);
        doc.roundedRect(14, 28, 182, 20, 2, 2, 'FD');

        doc.setTextColor(60, 48, 49);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(sanitize(r.title || 'Kitchen Operations & Wastage Audit'), 18, 35);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 90, 90);
        doc.text(`Report ID: ${sanitize(r.id)}   |   Timeline: ${sanitize(r.date)}   |   Shift: ${sanitize(r.shift || 'Full Day')}`, 18, 41);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(21, 128, 61);
        doc.text(`Certified Auditor: ${sanitize(r.createdBy || 'Chef Rohit Sharma')}  [VERIFIED AUDIT RECORD]`, 18, 45.5);

        // 3. 4 Detailed Operational Metric Cards (2x2 Grid)
        // Card 1: Prep Speed & Delays (Amber)
        doc.setFillColor(255, 253, 245);
        doc.setDrawColor(253, 230, 138);
        doc.roundedRect(14, 52, 88, 38, 2, 2, 'FD');

        doc.setTextColor(146, 64, 14);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text('1. PREPARATION SPEED & ORDER DELAYS', 18, 58);
        doc.setFontSize(7);
        doc.setTextColor(180, 83, 9);
        doc.text('Target: <= 15m', 98, 58, { align: 'right' });

        doc.setTextColor(60, 48, 49);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.text(sanitize(r.avgPrepTime || '11.4 min'), 18, 68);

        doc.setTextColor(220, 38, 38);
        doc.setFontSize(8);
        doc.text(`Delayed Orders: ${sanitize(r.delayedOrders || 0)} Orders`, 18, 75);

        doc.setTextColor(120, 110, 110);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        const delayReasonText = doc.splitTextToSize(`Reason: ${sanitize(r.delayReason || 'Normal kitchen queue throughput.')}`, 80);
        doc.text(delayReasonText, 18, 81);

        // Card 2: Food Wastage Log (Rose)
        doc.setFillColor(255, 249, 250);
        doc.setDrawColor(254, 205, 211);
        doc.roundedRect(108, 52, 88, 38, 2, 2, 'FD');

        doc.setTextColor(159, 18, 57);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text('2. FOOD WASTAGE AUDIT LOG', 112, 58);
        doc.setFontSize(7);
        doc.setTextColor(190, 24, 93);
        doc.text('Waste Audit', 192, 58, { align: 'right' });

        doc.setTextColor(225, 29, 72);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.text(sanitize(r.totalWastage || '0.0 Kg'), 112, 68);

        doc.setTextColor(60, 48, 49);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        const wasteItemText = doc.splitTextToSize(`Items: ${sanitize(r.wastageIngredient || 'Kitchen prep trimmings')}`, 80);
        doc.text(wasteItemText, 112, 75);

        doc.setTextColor(120, 110, 110);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        const wasteReasonText = doc.splitTextToSize(`Cause: ${sanitize(r.wastageReason || 'Standard trim & inspection.')}`, 80);
        doc.text(wasteReasonText, 112, 82);

        // Card 3: Total Stock Consumption (Blue)
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(191, 219, 254);
        doc.roundedRect(14, 94, 88, 38, 2, 2, 'FD');

        doc.setTextColor(30, 64, 175);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text('3. TOTAL INGREDIENT CONSUMPTION', 18, 100);
        doc.setFontSize(7);
        doc.text('Stock Burn', 98, 100, { align: 'right' });

        doc.setTextColor(30, 64, 175);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.text(sanitize(r.consumption || '0.0 Kg'), 18, 110);

        doc.setTextColor(30, 64, 175);
        doc.setFontSize(8);
        doc.text('Recipe Adherence: 98% Optimal Compliance', 18, 117);

        doc.setTextColor(100, 116, 139);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        doc.text('Reconciled with standard BOM recipes & sales POS.', 18, 124);

        // Card 4: Station Performance (Emerald)
        doc.setFillColor(249, 253, 251);
        doc.setDrawColor(187, 247, 208);
        doc.roundedRect(108, 94, 88, 38, 2, 2, 'FD');

        doc.setTextColor(21, 128, 61);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text('4. STATION PERFORMANCE SCORE', 112, 100);
        doc.setFontSize(7);
        doc.text('Efficiency Score', 192, 100, { align: 'right' });

        doc.setTextColor(21, 128, 61);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.text(sanitize(r.stationScore || '96.0%'), 112, 110);

        doc.setTextColor(60, 48, 49);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.text(`Station Audited: ${sanitize(r.station || 'All Kitchen Stations')}`, 112, 117);

        doc.setTextColor(100, 116, 139);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        doc.text('Quality inspection, ticket throughput & plating verified.', 112, 124);

        // 4. Chef Audit Observations Box
        doc.setFillColor(248, 244, 242);
        doc.setDrawColor(234, 227, 223);
        doc.roundedRect(14, 136, 182, 26, 2, 2, 'FD');

        doc.setTextColor(181, 102, 44);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.text('CHEF AUDIT OBSERVATIONS & SHIFT NOTES:', 18, 142);

        doc.setTextColor(60, 48, 49);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        const notesWrapped = doc.splitTextToSize(`"${sanitize(r.notes || 'Routine kitchen service audit completed. All food safety, speed, and quality benchmarks met.')}"`, 174);
        doc.text(notesWrapped, 18, 148);

        // 5. Audit Compliance Table (Native jsPDF Table - 100% Reliable, Zero Dependency Breakage)
        const tableStartY = 166;
        const colX = [14, 59, 104, 150]; // 14, 14+45, 14+45+45, 14+45+45+46
        const rowHeight = 7.5;

        // Header Row
        doc.setFillColor(181, 102, 44);
        doc.rect(14, tableStartY, 182, rowHeight, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        const headers = ['Audit Area', 'Recorded Metric', 'Target / Tolerance', 'Audit Finding'];
        headers.forEach((h, i) => {
          doc.text(h, colX[i] + 3, tableStartY + 5);
        });

        // Body Rows
        const delayTolerance = r.frequency === 'Weekly' ? '<= 35 Orders / Week' : r.frequency === 'Monthly' ? '<= 150 Orders / Month' : '<= 5 Orders / Shift';
        const delayLimit = r.frequency === 'Weekly' ? 35 : r.frequency === 'Monthly' ? 150 : 10;
        const isCompliantDelay = (parseInt(r.delayedOrders, 10) || 0) <= delayLimit;
        const tableRows = [
          ['Average Prep Time', sanitize(r.avgPrepTime || '11.4 min'), '<= 15.0 min Benchmark', 'PASS - COMPLIANT', true],
          ['Service Delays', `${sanitize(r.delayedOrders || 0)} Orders Delayed`, delayTolerance, !isCompliantDelay ? 'ATTENTION REQUIRED' : 'NORMAL SERVICE', isCompliantDelay],
          ['Food Waste Log', sanitize(r.totalWastage || '0.0 Kg'), '<= 2.5% Prep Limit', 'LOGGED & WEIGHED', true],
          ['Stock Consumption', sanitize(r.consumption || '0.0 Kg'), 'BOM Recipe Concordance', '98% RECONCILED', true],
          ['Station Efficiency', sanitize(r.stationScore || '96.0%'), '>= 90% Passing Score', 'CERTIFIED PASS', true]
        ];

        tableRows.forEach((row, rIdx) => {
          const yPos = tableStartY + rowHeight + (rIdx * rowHeight);
          // Zebra background
          if (rIdx % 2 === 0) {
            doc.setFillColor(255, 255, 255);
          } else {
            doc.setFillColor(249, 246, 244);
          }
          doc.rect(14, yPos, 182, rowHeight, 'F');

          // Bottom border line
          doc.setDrawColor(234, 227, 223);
          doc.line(14, yPos + rowHeight, 196, yPos + rowHeight);

          // Left outer & right outer border
          doc.line(14, yPos, 14, yPos + rowHeight);
          doc.line(196, yPos, 196, yPos + rowHeight);

          // Column separators
          colX.slice(1).forEach(cx => {
            doc.line(cx, yPos, cx, yPos + rowHeight);
          });

          // Text content
          doc.setFont('helvetica', rIdx === 0 ? 'bold' : 'normal');
          doc.setFontSize(7.2);
          doc.setTextColor(60, 48, 49);
          doc.text(row[0], colX[0] + 3, yPos + 5);
          doc.text(row[1], colX[1] + 3, yPos + 5);
          doc.text(row[2], colX[2] + 3, yPos + 5);

          // Finding with color
          doc.setFont('helvetica', 'bold');
          if (row[4]) {
            doc.setTextColor(21, 128, 61); // Green
          } else {
            doc.setTextColor(220, 38, 38); // Red
          }
          doc.text(row[3], colX[3] + 3, yPos + 5);
        });

        // Table outer border
        doc.setDrawColor(181, 102, 44);
        doc.rect(14, tableStartY, 182, rowHeight + (tableRows.length * rowHeight), 'D');

        // 6. Signoff & Signatures
        const finalY = tableStartY + rowHeight + (tableRows.length * rowHeight) + 12;

        doc.setDrawColor(180, 170, 170);
        doc.setLineDashPattern([1.5, 1.5], 0);
        doc.line(18, finalY + 10, 78, finalY + 10);
        doc.line(132, finalY + 10, 192, finalY + 10);
        doc.setLineDashPattern([], 0);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(60, 48, 49);
        doc.text(`Audited By: ${sanitize(r.createdBy || 'Executive Chef')}`, 48, finalY + 14, { align: 'center' });
        doc.text('Approved By: Kuruva Mahesh (General Manager)', 162, finalY + 14, { align: 'center' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(140, 130, 130);
        doc.text('Certified Kitchen Station Supervisor', 48, finalY + 17.5, { align: 'center' });
        doc.text('Operations Management Division', 162, finalY + 17.5, { align: 'center' });

        // Page numbering footer
        doc.setFontSize(7);
        doc.setTextColor(160, 150, 150);
        doc.text(`Aura Dining Kitchen Management Portal  |  Generated: ${currentDate} ${currentTime}`, 14, 290);
        doc.text(`Report ${idx + 1} of ${recordsToExport.length}  (Page ${idx + 1})`, 196, 290, { align: 'right' });
      });

      const filename = specificRecords && specificRecords.length === 1
        ? `${sanitize(specificRecords[0].id)}_${sanitize(specificRecords[0].title || 'Report').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
        : `Aura_Dining_All_Kitchen_Reports_${new Date().toISOString().slice(0, 10)}.pdf`;

      // Dual download strategy: doc.save() with fallback Blob download
      try {
        doc.save(filename);
      } catch (saveErr) {
        console.warn('doc.save failed, falling back to Blob URL download:', saveErr);
        const pdfBlob = doc.output('blob');
        const blobUrl = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
      }
    } catch (globalErr) {
      console.error('Error generating Kitchen Operations PDF Report:', globalErr);
      alert('An error occurred while generating the PDF report. Please try again.');
    }
  };

  // Handle Manual Report Form Submission - adds directly to the ONE table
  const handleSaveManualReport = (e) => {
    if (e) e.preventDefault();
    const newReport = {
      id: `RPT-${Date.now().toString().slice(-6)}`,
      title: manualReportForm.title || `${manualReportForm.frequency} Kitchen Operations Report`,
      frequency: manualReportForm.frequency,
      date: manualReportForm.date,
      shift: manualReportForm.shift,
      createdBy: manualReportForm.createdBy || 'Chef Rahul',
      orders: Math.floor(Math.random() * 40) + 90,
      delayedOrders: parseInt(manualReportForm.delayedOrders, 10) || 0,
      delayReason: manualReportForm.delayReason || 'Normal kitchen queue',
      avgPrepTime: `${manualReportForm.avgPrepTime || '11.5'} min`,
      totalWastage: `${manualReportForm.wastageQty || '0.0'} ${manualReportForm.wastageUnit || 'Kg'}`,
      wastageIngredient: manualReportForm.wastageIngredient || 'Kitchen Prep Off-cuts',
      wastageReason: manualReportForm.wastageReason || 'Standard trim & inspection',
      consumption: `${manualReportForm.consumedQty || '0.0'} Kg`,
      station: manualReportForm.station || 'All Stations',
      stationScore: `${manualReportForm.stationScore || '96'}%`,
      notes: manualReportForm.notes || 'Manually logged by kitchen team for operations audit.'
    };
    setSavedReports(prev => [newReport, ...prev]);
    setManualReportModalOpen(false);
    setReportSuccessAlert(`Kitchen Report "${newReport.title}" created successfully and added to the table! Available for review and Excel download.`);
    setTimeout(() => setReportSuccessAlert(''), 6000);
  };

  const [selectedStationView, setSelectedStationView] = useState(null);

  // Reset all modals whenever switching tabs so no popup opens automatically
  useEffect(() => {
    setReportModalOpen(false);
    setSelectedIngredientView(null);
    setSelectedStaffMember(null);
    setSelectedStationView(null);
    setSelectedKdsOrder(null);
    setSelectedOrderModal(null);
    setActivePerformanceModal(null);
    setSelectedAlertModal(null);
    setActiveAlertItem(null);
    setActiveAlertsHistoryModal(false);
    setAlertActionNotification(null);
    setSelectedStockRequest(null);
    setIngredientDropdownOpen(false);
    setRaiseStockModalOpen(false);
    setRaiseStockDropdownOpen(false);
    setCancelModalOrder(null);
    setCancelValidationError('');
  }, [activeTab]);

  // Lock background page scroll whenever any modal popup is open
  useEffect(() => {
    const isAnyModalOpen = Boolean(
      selectedKdsOrder ||
      cancelModalOrder ||
      selectedOrderModal ||
      activeAlertItem ||
      selectedIngredientView ||
      selectedStaffMember ||
      reportModalOpen ||
      raiseStockModalOpen ||
      activePerformanceModal ||
      activeAlertsHistoryModal ||
      selectedStationView
    );
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [
    selectedKdsOrder,
    cancelModalOrder,
    selectedOrderModal,
    activeAlertItem,
    selectedIngredientView,
    selectedStaffMember,
    reportModalOpen,
    raiseStockModalOpen,
    activePerformanceModal,
    activeAlertsHistoryModal,
    selectedStationView
  ]);

  // Staff Stats matching 24 total, 20 on duty, 2 on leave, 2 off duty
  const staffStats = useMemo(() => {
    const total = staffList.length;
    const onDuty = staffList.filter(s => s.status === 'On Duty').length;
    const onLeave = staffList.filter(s => s.status === 'On Leave').length;
    const offDuty = staffList.filter(s => s.status === 'Off Duty').length;
    return { total, onDuty, onLeave, offDuty };
  }, [staffList]);

  // Filtered Staff List
  const filteredStaffList = useMemo(() => {
    return staffList.filter(staff => {
      const q = staffSearch.toLowerCase().trim();
      const matchesSearch = !q ||
        String(staff.name || '').toLowerCase().includes(q) ||
        String(staff.employeeId || staff.id || '').toLowerCase().includes(q) ||
        staff.contact.toLowerCase().includes(q) ||
        staff.email.toLowerCase().includes(q);

      const matchesDesignation = designationFilter === 'All' || staff.designation === designationFilter;
      const matchesStation = stationFilter === 'All' || staff.station === stationFilter;
      const matchesStatus = statusFilter === 'All' || staff.status === statusFilter;

      return matchesSearch && matchesDesignation && matchesStation && matchesStatus;
    });
  }, [staffList, staffSearch, designationFilter, stationFilter, statusFilter]);

  const totalStaffPages = Math.ceil(filteredStaffList.length / staffPerPage) || 1;
  const currentStaffItems = useMemo(() => {
    const start = (staffCurrentPage - 1) * staffPerPage;
    return filteredStaffList.slice(start, start + staffPerPage);
  }, [filteredStaffList, staffCurrentPage, staffPerPage]);

  const computedStationList = useMemo(() => {
    const STATION_WORK_LABELS = {
      'Starter Station': 'Starters & Snacks',
      'Main Course Station': 'Main Dishes',
      'Hot Kitchen': 'Main Dishes & Curries',
      'Beverage Station': 'Drinks & Beverages',
      'Dessert Station': 'Desserts',
      'Bakery & Dessert Station': 'Desserts & Pastries',
      'Italian Kitchen': 'Pasta, Risotto & Pizzas',
      'Grill & Fry Station': 'Grilled & Fried Items',
      'Japanese Kitchen': 'Sushi & Japanese',
      'Chinese Wok Station': 'Wok & Oriental',
    };
    const byStation = new Map();
    staffList.forEach((staff) => {
      const stationName = String(staff?.station || 'General Station').trim() || 'General Station';
      if (!byStation.has(stationName)) byStation.set(stationName, []);
      byStation.get(stationName).push(staff);
    });
    return Array.from(byStation.entries()).map(([station, members], idx) => ({
      id: `STN-${String(idx + 1).padStart(2, '0')}`,
      station,
      assignedWork: STATION_WORK_LABELS[station] || `${station} Operations`,
      totalStaff: members.length,
      onDuty: members.filter((m) => m.status === 'On Duty').length,
      members,
    }));
  }, [staffList]);

  // Sidebar navigation links (Matching User Reference Image 2 - My Profile removed)
  const sidebarLinks = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'orders-kds', label: 'Orders (KDS)', icon: Tv },
    { id: 'inventory', label: 'Stock & Issues', icon: Boxes },
    { id: 'staff', label: 'Staff & Shift', icon: Users },
    { id: 'reports', label: 'Reports', icon: FileSpreadsheet }
  ];

  // Helper to render Order Status Badge matching Image 1
  const renderOrderStatusBadge = (status) => {
    switch (status) {
      case 'Preparing':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A] whitespace-nowrap shadow-2xs">
            <Flame className="w-3.5 h-3.5 text-[#EA580C] fill-[#EA580C]" />
            <span>Preparing</span>
          </span>
        );
      case 'Accepted':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] whitespace-nowrap shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#0284C7]"></span>
            <span>Accepted</span>
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] whitespace-nowrap shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#0284C7]"></span>
            <span>Pending</span>
          </span>
        );
      case 'Ready':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#7E22CE] border border-[#E9D5FF] whitespace-nowrap shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#7E22CE]"></span>
            <span>Ready</span>
          </span>
        );
      case 'Served':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0] whitespace-nowrap shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
            <span>Served</span>
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] whitespace-nowrap shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>Completed</span>
          </span>
        );
      case 'High':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] whitespace-nowrap shadow-2xs">
            <span className="w-4 h-4 rounded-full bg-[#DC2626] text-white flex items-center justify-center text-[10px] font-bold">!</span>
            <span>High</span>
          </span>
        );
      case 'On Hold':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] whitespace-nowrap shadow-2xs">
            <PauseCircle className="w-3.5 h-3.5 text-[#D97706]" />
            <span>On Hold</span>
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] whitespace-nowrap shadow-2xs">
            <XCircle className="w-3.5 h-3.5 text-[#DC2626]" />
            <span>Cancelled</span>
          </span>
        );
      case 'Delayed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] whitespace-nowrap shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#DC2626] animate-pulse"></span>
            <span>Delayed</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 whitespace-nowrap">
            <span>{status}</span>
          </span>
        );
    }
  };

  // Helper to render Priority Badge matching Stock Requests & Issues Image
  const renderPriorityBadge = (priority) => {
    switch (priority) {
      case 'Urgent':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] whitespace-nowrap shadow-2xs">
            <ChevronsUp className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Urgent</span>
          </span>
        );
      case 'High':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#EF4444] border border-[#FECACA] whitespace-nowrap shadow-2xs">
            <ChevronUp className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>High</span>
          </span>
        );
      case 'Medium':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A] whitespace-nowrap shadow-2xs">
            <span className="font-extrabold text-[11px] leading-none">—</span>
            <span>Medium</span>
          </span>
        );
      case 'Normal':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB] whitespace-nowrap shadow-2xs">
            <span>Normal</span>
          </span>
        );
      case 'Low':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB] whitespace-nowrap shadow-2xs">
            <span>Low</span>
          </span>
        );
    }
  };

  // Helper to render Request Status Badge matching Stock Requests & Issues Image
  const renderRequestStatusBadge = (status) => {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A] whitespace-nowrap shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-[#D97706]" />
            <span>Pending</span>
          </span>
        );
      case 'Processing':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] whitespace-nowrap shadow-2xs">
            <RefreshCw className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>Processing</span>
          </span>
        );
      case 'Resolved':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0] whitespace-nowrap shadow-2xs">
            <Check className="w-3.5 h-3.5 text-[#16A34A] stroke-[2.5]" />
            <span>Resolved</span>
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#3B82F6] border border-[#BFDBFE] whitespace-nowrap shadow-2xs">
            <Hourglass className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Under Review</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 whitespace-nowrap">
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div style={{ fontFamily: "'Hanken Grotesk', sans-serif" }} className="min-h-screen bg-[#FEF9F6] flex font-hanken text-[#3C3031] selection:bg-[#9A4A22] selection:text-white w-full overflow-x-hidden relative">

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ========================================================
          SIDEBAR: ROYAL VELVET DAMSON / CABERNET WINE (EXACT REFERENCE IMAGE 3)
         ======================================================== */}
      <aside
        style={{ backgroundColor: '#5A0D20' }}
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 text-white flex flex-col justify-between transition-transform duration-300 shadow-2xl lg:translate-x-0 border-r border-[#4A0A19] select-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="px-5 pt-7 pb-2">

          {/* Brand Logo & Header: Crossed Utensils + Aura Dining + KITCHEN PORTAL */}
          <div
            className="flex flex-col items-center text-center cursor-pointer group select-none"
            onClick={() => {
              setActiveTab('dashboard');
              setSidebarOpen(false);
            }}
          >
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-xs transition-transform group-hover:scale-110">
              <CrossedUtensilsIcon className="w-5 h-5 text-white" />
            </div>

            <h1 className="font-hanken text-[22px] font-bold text-white tracking-wide leading-tight">
              Aura Dining
            </h1>
            <p className="text-[10px] uppercase font-semibold tracking-[0.22em] text-white/80 mt-1">
              KITCHEN PORTAL
            </p>
          </div>

          {/* Subtle Divider below logo matching Reference Image 3 */}
          <div className="w-full border-t border-white/10 my-5" />

          {/* Navigation Links */}
          <nav className="space-y-2">
            {sidebarLinks.map((item) => {
              const IconComponent = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                    setReportModalOpen(false);
                    setSelectedIngredientView(null);
                    setSelectedStaffMember(null);
                    setSelectedStationView(null);
                    setSelectedKdsOrder(null);
                    setSelectedOrderModal(null);
                  }}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer text-left ${isActive
                    ? 'bg-[#B4652C] text-white shadow-xs font-bold'
                    : 'text-white/90 hover:bg-white/10 hover:text-white'
                    }`}
                >
                  <IconComponent className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-white/90'}`} />
                  <span className="tracking-wide">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Organic Flowing Silk Wave Ribbon (Exact Match to User Reference Wave Image 1) */}
        <div
          className="absolute left-0 right-0 pointer-events-none select-none z-0 overflow-hidden"
          style={{ bottom: '52px', height: '155px' }}
        >
          <img
            src="/sidebar-wave.png"
            alt="Sidebar silk wave"
            className="w-full h-full object-fill pointer-events-none"
          />
        </div>

        {/* Sidebar Bottom: Logout Button (Exact Clean & Sharp Match) */}
        <div className="relative z-10 px-5 pb-6 pt-2">
          <button
            type="button"
            onClick={() => {
              logout?.();
              navigate('/login');
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-white/90 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ========================================================
          MAIN CONTENT AREA
         ======================================================== */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0 w-full overflow-x-hidden">

        {/* Top Navbar Header (Fixed on Scroll) */}
        <header className="px-3.5 sm:px-8 py-2.5 sm:py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-2 fixed top-0 right-0 left-0 lg:left-64 bg-white/95 backdrop-blur-md z-30 border-b border-[#EAE3DF] shadow-2xs">

          {/* Left Title with Hamburger */}
          <div className="order-1 flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(prev => !prev)}
              className="p-1.5 rounded-lg text-[#3C3031] hover:bg-[#F8F4F2] transition-colors cursor-pointer shrink-0"
              title="Toggle Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="font-hanken text-base sm:text-2xl font-bold text-[#3C3031] tracking-tight leading-none truncate">
              {activeTab === 'dashboard' && 'Dashboard'}
              {activeTab === 'orders-kds' && 'Orders (KDS)'}
              {activeTab === 'inventory' && 'Stock & Issues'}
              {activeTab === 'staff' && 'Staff & Shift'}
              {activeTab === 'reports' && 'Kitchen Reports & Analytics'}
            </h2>
          </div>

          {/* Right Header Controls: Date & Clock */}
          <div className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pt-1.5 sm:pt-0 border-t border-[#EAE3DF]/70 sm:border-t-0 shrink-0">

            {/* 1. Date Range Picker Pill & Popup (Request 3: Start Date to End Date, End Date is optional) */}
            <div className="relative" ref={dateDropdownRef}>
              <button
                type="button"
                onClick={() => {
                  setDateDropdownOpen(prev => !prev);
                  setNotificationsOpen(false);
                  setProfileDropdownOpen(false);
                }}
                className="bg-white rounded-full border border-[#EAE3DF] px-2.5 sm:px-4 py-1 sm:py-1.5 text-[11px] sm:text-[13px] text-[#3C3031] font-medium flex items-center gap-1.5 sm:gap-2 shadow-2xs hover:border-[#B5662C] transition-colors cursor-pointer select-none whitespace-nowrap"
                title="Select Date or Date Range"
              >
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#B5662C] shrink-0" />
                <span>{displayDateLabel}</span>
                <ChevronDown className={`w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#817773] shrink-0 transition-transform ${dateDropdownOpen ? 'rotate-180 text-[#B5662C]' : ''}`} />
              </button>

              {dateDropdownOpen && (
                <div className="fixed left-3 right-3 top-24 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 bg-white rounded-2xl border border-[#EAE3DF] shadow-xl p-4 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#EAE3DF]">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#B5662C]" />
                      <span className="font-bold text-sm text-[#3C3031]">Date Filter</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDateDropdownOpen(false)}
                      className="text-[#817773] hover:text-[#3C3031] p-1 rounded-md"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setDateFilterApplied({
                        startDate: filterStartDate,
                        endDate: filterEndDate
                      });
                      setDateDropdownOpen(false);
                    }}
                    className="mt-3 space-y-3"
                  >
                    <div>
                      <label className="block text-[11px] font-bold text-[#3C3031] mb-1">
                        Start Date <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={filterStartDate}
                        onChange={(e) => setFilterStartDate(e.target.value)}
                        className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-1.5 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-bold text-[#3C3031]">
                          End Date
                        </label>
                        <span className="text-[10px] text-[#817773] italic">(Optional)</span>
                      </div>
                      <input
                        type="date"
                        value={filterEndDate}
                        min={filterStartDate || undefined}
                        onChange={(e) => setFilterEndDate(e.target.value)}
                        className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-1.5 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white"
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#EAE3DF]">
                      <button
                        type="button"
                        onClick={() => {
                          setFilterStartDate('2026-11-24');
                          setFilterEndDate('');
                          setDateFilterApplied({ startDate: '2026-11-24', endDate: '' });
                          setDateDropdownOpen(false);
                        }}
                        className="flex-1 py-1.5 px-3 rounded-xl border border-[#EAE3DF] text-[#817773] hover:bg-[#F8F4F2] font-semibold text-xs transition-colors cursor-pointer"
                      >
                        Reset (Today)
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-1.5 px-3 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
                      >
                        Apply Filter
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* 1.5 Live Real-Time Clock Pill */}
            <LiveClockPill iconClassName="text-[#B5662C]" borderClassName="border-[#EAE3DF]" />
          </div>

          {/* Right Header Controls: Notifications & Profile */}
          <div className="order-2 sm:order-3 flex items-center gap-2 sm:gap-3 shrink-0">
            {/* 2. Real-Time Notification Bell with Redirect */}
            <PortalNotificationBell
              role="kitchen"
              title="Kitchen Notifications"
              accentColor="#B5662C"
              badgeBgClass="bg-[#8F1533]"
              buttonClassName="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#EAE3DF] text-[#3C3031] hover:bg-[#F8F4F2]"
              onOpen={() => {
                setDateDropdownOpen(false);
                setProfileDropdownOpen(false);
              }}
              onNavigate={(tab) => {
                if (tab) setActiveTab(tab);
              }}
            />

            {/* 3. User Avatar & Details with Dropdown & Logout (Requests 1 & 2: No profile page, Logout redirect to Login) */}
            <div className="relative" ref={profileDropdownRef}>
              <div
                onClick={() => {
                  setProfileDropdownOpen(prev => !prev);
                  setDateDropdownOpen(false);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1 cursor-pointer select-none group"
                title="Account Menu"
              >
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#541525] text-white flex items-center justify-center font-bold text-xs tracking-wider shrink-0 shadow-2xs group-hover:ring-2 group-hover:ring-[#B5662C] transition-all">
                  KM
                </div>
                <div className="hidden sm:flex flex-col text-left leading-tight">
                  <span className="text-xs sm:text-[13px] font-bold text-[#3C3031] group-hover:text-[#B5662C] transition-colors">
                    Kuruva Mahesh
                  </span>
                  <span className="text-[11px] text-[#817773]">
                    Kitchen
                  </span>
                </div>
                <ChevronDown className={`hidden sm:block w-3.5 h-3.5 text-[#817773] shrink-0 group-hover:text-[#3C3031] transition-transform duration-200 ${profileDropdownOpen ? 'rotate-180 text-[#B5662C]' : ''}`} />
              </div>

              {/* Profile Dropdown with Logout (Request 2) */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-[#EAE3DF] shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 py-2 border-b border-[#EAE3DF] flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#541525] text-white flex items-center justify-center font-bold text-xs shrink-0">
                      KM
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#3C3031] truncate">Kuruva Mahesh</p>
                      <p className="text-[10px] text-[#817773] truncate">Kitchen Department</p>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        logout?.();
                        navigate('/login');
                      }}
                      className="w-full px-4 py-2.5 flex items-center gap-2.5 text-xs text-[#DC2626] hover:bg-[#FEE2E2]/50 font-semibold transition-colors text-left cursor-pointer group"
                    >
                      <LogOut className="w-4 h-4 text-[#DC2626] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* ========================================================
            PAGE CONTENT ROUTING
           ======================================================== */}
        <main className="px-4 sm:px-6 lg:px-8 pt-[108px] sm:pt-[84px] pb-6 sm:pb-8 flex-1 space-y-6 w-full min-w-0">

          {/* ----------------------------------------------------
              TAB 1: KITCHEN DASHBOARD (EXACT IMAGE 1 REPLICA)
             ---------------------------------------------------- */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 w-full min-w-0">

              {/* Welcome Greeting (Matching Lunar Design) */}
              <div>
                <h1 className="font-hanken text-2xl sm:text-[28px] font-bold text-[#3C3031] leading-tight">
                  Welcome Mahesh!
                </h1>
                <p className="text-xs sm:text-[13px] text-[#817773] mt-1">
                  Here's what's happening in the kitchen for <strong className="text-[#3C3031]">{displayDateLabel}</strong>.
                </p>
              </div>

              {/* 1. ROW OF 6 SUMMARY STAT CARDS */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-3.5">

                {/* Stat 1: Total Orders */}
                <div className="bg-white rounded-2xl border border-[#EAE3DF] p-3 sm:p-3.5 shadow-xs flex items-center gap-3 hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-full bg-[#FDE8EC] text-[#E11D48] flex items-center justify-center shrink-0 shadow-xs">
                    <ClipboardList className="w-4.5 h-4.5 text-[#E11D48]" />
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <span className="font-hanken text-2xl font-bold text-[#3C3031] leading-none">{dashboardStats.totalOrders}</span>
                    <span className="text-xs text-[#817773] font-medium mt-1 leading-tight truncate">Total Orders</span>
                  </div>
                </div>

                {/* Stat 2: Pending Orders */}
                <div className="bg-white rounded-2xl border border-[#EAE3DF] p-3 sm:p-3.5 shadow-xs flex items-center gap-3 hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-full bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0 shadow-xs">
                    <Clock className="w-4.5 h-4.5 text-[#0284C7]" />
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <span className="font-hanken text-2xl font-bold text-[#3C3031] leading-none">{dashboardStats.pendingOrders}</span>
                    <span className="text-xs text-[#817773] font-medium mt-1 leading-tight truncate">Pending Orders</span>
                  </div>
                </div>

                {/* Stat 3: Preparing Orders */}
                <div className="bg-white rounded-2xl border border-[#EAE3DF] p-3 sm:p-3.5 shadow-xs flex items-center gap-3 hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-full bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0 shadow-xs">
                    <Flame className="w-4.5 h-4.5 text-[#D97706]" />
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <span className="font-hanken text-2xl font-bold text-[#3C3031] leading-none">{dashboardStats.preparingOrders}</span>
                    <span className="text-xs text-[#817773] font-medium mt-1 leading-tight truncate">Preparing Orders</span>
                  </div>
                </div>

                {/* Stat 4: Ready Orders */}
                <div className="bg-white rounded-2xl border border-[#EAE3DF] p-3 sm:p-3.5 shadow-xs flex items-center gap-3 hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0 shadow-xs">
                    <CheckCircle2 className="w-4.5 h-4.5 text-[#16A34A]" />
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <span className="font-hanken text-2xl font-bold text-[#3C3031] leading-none">{dashboardStats.readyOrders}</span>
                    <span className="text-xs text-[#817773] font-medium mt-1 leading-tight truncate">Ready Orders</span>
                  </div>
                </div>

                {/* Stat 5: Delayed Orders */}
                <div className="bg-white rounded-2xl border border-[#EAE3DF] p-3 sm:p-3.5 shadow-xs flex items-center gap-3 hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0 shadow-xs">
                    <AlertCircle className="w-4.5 h-4.5 text-[#DC2626]" />
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <span className="font-hanken text-2xl font-bold text-[#3C3031] leading-none">{dashboardStats.delayedOrders}</span>
                    <span className="text-xs text-[#817773] font-medium mt-1 leading-tight truncate">Delayed Orders</span>
                  </div>
                </div>

                {/* Stat 6: Cancelled Orders */}
                <div className="bg-white rounded-2xl border border-[#EAE3DF] p-3 sm:p-3.5 shadow-xs flex items-center gap-3 hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0 shadow-xs">
                    <XCircle className="w-4.5 h-4.5 text-[#DC2626]" />
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <span className="font-hanken text-2xl font-bold text-[#3C3031] leading-none">{dashboardStats.cancelledOrders}</span>
                    <span className="text-xs text-[#817773] font-medium mt-1 leading-tight truncate">Cancelled Orders</span>
                  </div>
                </div>

              </div>

              {/* 2. MIDDLE SECTION: 3 CARDS (Kitchen Performance + Order Trend Today + Quick Alerts) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">

                {/* Left Card: Kitchen Performance (~33%, col-span-4) */}
                <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EAE3DF] p-4 sm:p-4.5 shadow-xs flex flex-col justify-between gap-3">

                  {/* Card Header with Status Badge */}
                  <div className="flex items-center justify-between pb-2 border-b border-[#EAE3DF]/70">
                    <div className="flex items-center gap-2">
                      <BarChart2 className="w-4.5 h-4.5 text-[#B5662C]" />
                      <h3 className="font-hanken text-sm sm:text-base font-bold text-[#3C3031] tracking-wide">
                        Kitchen Performance
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePerformanceModal('efficiency')}
                      className="text-[11px] font-bold bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0] px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs transition-colors cursor-pointer select-none"
                      title="View Kitchen Efficiency Breakdown"
                    >
                      <span>● {dashboardStats.onTimeRate}% Efficiency</span>
                      <ArrowUpRight className="w-3 h-3 text-[#15803D]" />
                    </button>
                  </div>

                  {/* 2 Columns inside: On-Time Order Completion Rate & Average Preparation Time */}
                  <div className="grid grid-cols-2 divide-x divide-[#EAE3DF] py-1">

                    {/* Left: On-Time Order Completion Rate (Clickable Action) */}
                    <div
                      onClick={() => setActivePerformanceModal('onTime')}
                      className="flex flex-col items-center justify-center text-center px-2 py-1.5 rounded-xl hover:bg-[#F8F4F2] transition-all cursor-pointer group select-none"
                      title="Click to view On-Time Order Completion Rate report"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#DCFCE7] flex items-center justify-center text-[#16A34A] mb-1.5 shadow-2xs group-hover:scale-105 transition-transform">
                        <CheckCircle2 className="w-5 h-5 text-[#16A34A] stroke-[2.5]" />
                      </div>
                      <span className="font-hanken text-2xl font-bold text-[#16A34A] leading-none group-hover:text-[#15803D] transition-colors">
                        {dashboardStats.onTimeRate}%
                      </span>
                      <p className="text-xs text-[#3C3031] font-bold mt-1 leading-tight">
                        On-Time Order<br />Completion Rate
                      </p>
                      <span className="text-[10px] text-[#16A34A] font-semibold mt-1 flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
                        Target: 90% <ArrowUpRight className="w-2.5 h-2.5" />
                      </span>
                    </div>

                    {/* Right: Average Preparation Time (Static Metric, No Modal) */}
                    <div
                      className="flex flex-col items-center justify-center text-center px-2 py-1.5 rounded-xl select-none"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#FDE8EC] border border-[#FCD2D9] flex items-center justify-center text-[#9A4A22] mb-1.5 shadow-2xs">
                        <Clock className="w-5 h-5 text-[#9A4A22]" />
                      </div>
                      <span className="font-hanken text-2xl font-bold text-[#3C3031] leading-none">
                        {avgPrepTimeMinutes} min
                      </span>
                      <p className="text-xs text-[#3C3031] font-bold mt-1 leading-tight">
                        Average<br />Preparation Time
                      </p>
                      <span className="text-[10px] text-[#817773] font-medium mt-1">
                        Benchmark: &lt; 12 min
                      </span>
                    </div>

                  </div>

                  {/* Bottom: Total Completed Orders Progress Section (Clickable Action) */}
                  <div
                    onClick={() => setActivePerformanceModal('completed')}
                    className="space-y-1.5 pt-2 border-t border-[#EAE3DF]/70 p-2 rounded-xl hover:bg-[#F8F4F2] transition-all cursor-pointer group select-none"
                    title="Click to view Total Completed Orders log"
                  >
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-[#3C3031] font-bold group-hover:text-[#B5662C] transition-colors flex items-center gap-1">
                        Total Completed Orders
                        <ArrowUpRight className="w-3 h-3 text-[#817773] group-hover:text-[#B5662C]" />
                      </span>
                      <span className="font-bold text-[#16A34A]">{dashboardStats.completedCount} <span className="text-[10px] text-[#817773] font-medium">/ {dashboardStats.totalOrders} Orders ({dashboardStats.completedPct}%)</span></span>
                    </div>
                    <div className="w-full bg-[#EAE3DF]/50 rounded-full h-2 overflow-hidden">
                      <div className="bg-[#16A34A] h-full rounded-full transition-all duration-500" style={{ width: `${dashboardStats.completedPct}%` }}></div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#817773] pt-0.5">
                      <span className="font-medium">⚡ Rush Target: &lt; 12 min</span>
                      <span className="font-medium">🍳 {dashboardStats.activeStationsCount} Active Stations</span>
                    </div>
                  </div>

                </div>

                {/* Center Card: Order Trend Today (~33%, col-span-4) */}
                <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EAE3DF] p-4 sm:p-4.5 shadow-xs flex flex-col justify-between gap-3">

                  {/* Card Header with Total Chip */}
                  <div className="flex items-center justify-between pb-2 border-b border-[#EAE3DF]/70">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4.5 h-4.5 text-[#B5662C]" />
                      <h3 className="font-hanken text-sm sm:text-base font-bold text-[#3C3031] tracking-wide">
                        Order Trend Today
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold text-[#B5662C] bg-[#F8F4F2] border border-[#EAE3DF] px-2.5 py-0.5 rounded-full">
                      {dashboardStats.totalOrders} Total Orders
                    </span>
                  </div>

                  {/* Donut Chart and Legend */}
                  <div className="flex items-center justify-center sm:justify-around gap-4 py-1">

                    {/* SVG Vector Donut Chart */}
                    <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 120 120">
                        {/* Background track */}
                        <circle
                          cx="60"
                          cy="60"
                          r="45"
                          className="text-[#F8F4F2]"
                          strokeWidth="18"
                          stroke="currentColor"
                          fill="transparent"
                        />
                        {/* Segment 1: Pending (Burgundy #B5662C) */}
                        <circle
                          cx="60"
                          cy="60"
                          r="45"
                          stroke="#B5662C"
                          strokeWidth="18"
                          fill="transparent"
                          strokeDasharray={`${(dashboardStats.pendingPct / 100) * 282.74} 282.74`}
                          strokeDashoffset="0"
                        />
                        {/* Segment 2: Preparing (Orange #F59E0B) */}
                        <circle
                          cx="60"
                          cy="60"
                          r="45"
                          stroke="#F59E0B"
                          strokeWidth="18"
                          fill="transparent"
                          strokeDasharray={`${(dashboardStats.preparingPct / 100) * 282.74} 282.74`}
                          strokeDashoffset={`-${(dashboardStats.pendingPct / 100) * 282.74}`}
                        />
                        {/* Segment 3: Ready (Emerald #10B981) */}
                        <circle
                          cx="60"
                          cy="60"
                          r="45"
                          stroke="#10B981"
                          strokeWidth="18"
                          fill="transparent"
                          strokeDasharray={`${(dashboardStats.readyPct / 100) * 282.74} 282.74`}
                          strokeDashoffset={`-${((dashboardStats.pendingPct + dashboardStats.preparingPct) / 100) * 282.74}`}
                        />
                      </svg>

                      {/* Center Content */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="font-hanken text-2xl font-bold text-[#3C3031] leading-tight">{dashboardStats.totalOrders}</span>
                        <span className="text-[10px] text-[#817773] font-semibold uppercase tracking-wider">Total</span>
                      </div>
                    </div>

                    {/* Donut Legend with pill cards */}
                    <div className="space-y-2 text-xs flex-1 max-w-[170px]">
                      <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#F8F4F2]/70 border border-[#EAE3DF]/60">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#B5662C] shrink-0"></span>
                          <span className="font-semibold text-[#3C3031]">Pending</span>
                        </div>
                        <span className="text-xs font-bold text-[#B5662C]">{dashboardStats.pendingOrders} <span className="text-[10px] text-[#817773] font-normal">({dashboardStats.pendingPct}%)</span></span>
                      </div>

                      <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#FEF3C7]/40 border border-[#FDE68A]/60">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0"></span>
                          <span className="font-semibold text-[#3C3031]">Preparing</span>
                        </div>
                        <span className="text-xs font-bold text-[#D97706]">{dashboardStats.preparingOrders} <span className="text-[10px] text-[#817773] font-normal">({dashboardStats.preparingPct}%)</span></span>
                      </div>

                      <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#DCFCE7]/40 border border-[#BBF7D0]/60">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shrink-0"></span>
                          <span className="font-semibold text-[#3C3031]">Ready</span>
                        </div>
                        <span className="text-xs font-bold text-[#16A34A]">{dashboardStats.readyOrders} <span className="text-[10px] text-[#817773] font-normal">({dashboardStats.readyPct}%)</span></span>
                      </div>
                    </div>

                  </div>

                  {/* Hourly Peak & Volume Distribution Bar (Eliminates empty whitespace) */}
                  <div className="pt-2 border-t border-[#EAE3DF]/70 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#817773]">
                      <span className="flex items-center gap-1 font-medium">
                        🔥 Peak Volume: <strong className="text-[#3C3031]">01:15 PM</strong>
                      </span>
                      <span className="font-semibold text-[#15803D] flex items-center gap-1">
                        ● Optimal Flow
                      </span>
                    </div>

                    {/* Proportional Mini Progress Segment Bar */}
                    <div className="w-full h-1.5 bg-[#F8F4F2] rounded-full overflow-hidden flex">
                      <div className="bg-[#B5662C] h-full" style={{ width: `${dashboardStats.pendingPct}%` }} title={`Pending: ${dashboardStats.pendingPct}%`}></div>
                      <div className="bg-[#F59E0B] h-full" style={{ width: `${dashboardStats.preparingPct}%` }} title={`Preparing: ${dashboardStats.preparingPct}%`}></div>
                      <div className="bg-[#10B981] h-full" style={{ width: `${dashboardStats.readyPct}%` }} title={`Ready: ${dashboardStats.readyPct}%`}></div>
                    </div>
                  </div>

                </div>

                {/* Right Card: Quick Alerts (~33%, col-span-4) */}
                <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EAE3DF] p-4 sm:p-4.5 shadow-xs flex flex-col justify-between gap-3">

                  {/* Card Header with dynamic count */}
                  <div className="flex items-center justify-between pb-2 border-b border-[#EAE3DF]/70">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4.5 h-4.5 text-[#B5662C]" />
                      <h3 className="font-hanken text-sm sm:text-base font-bold text-[#3C3031] tracking-wide">
                        Quick Alerts
                      </h3>
                    </div>
                    {kitchenAlerts.filter(a => !a.status.includes('Resolved')).length > 0 ? (
                      <span className="text-[11px] font-bold text-[#DC2626] bg-[#FDE8EC] border border-[#FCA5A5] px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] animate-pulse"></span>
                        {kitchenAlerts.filter(a => !a.status.includes('Resolved')).length} Active
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-[#15803D] bg-[#DCFCE7] border border-[#BBF7D0] px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                        <Check className="w-3 h-3 text-[#15803D] stroke-[3]" />
                        All Resolved
                      </span>
                    )}
                  </div>

                  {/* Alert Rows: 4 Distinct Categories Requested */}
                  <div className="space-y-1.5 py-0.5">
                    {kitchenAlerts.map((alt) => {
                      const isResolved = alt.status.includes('Resolved');
                      return (
                        <div
                          key={alt.id}
                          onClick={() => handleQuickAlertClick(alt)}
                          className={`flex items-center justify-between p-2 sm:p-2.2 rounded-xl border transition-all cursor-pointer group ${isResolved
                            ? 'bg-[#F9FAFB] border-stone-200 opacity-60 hover:opacity-100 hover:bg-[#F8F4F2]'
                            : alt.category === 'quality'
                              ? 'bg-[#FEF2F2]/70 border-[#FECACA]/70 hover:bg-[#FEE2E2]/60 hover:border-[#EF4444]'
                              : alt.category === 'stock-request'
                                ? 'bg-[#EFF6FF]/70 border-[#BFDBFE]/70 hover:bg-[#DBEAFE]/60 hover:border-[#3B82F6]'
                                : alt.category === 'pending-stock'
                                  ? 'bg-[#FFFBEB]/70 border-[#FDE68A]/70 hover:bg-[#FEF3C7]/60 hover:border-[#F59E0B]'
                                  : 'bg-[#FFF1F2]/70 border-[#FECDD3]/70 hover:bg-[#FFE4E6]/60 hover:border-[#F43F5E]'
                            }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* Category Icon Badge */}
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${isResolved
                              ? 'bg-stone-200 text-stone-600'
                              : alt.category === 'quality'
                                ? 'bg-[#FEE2E2] text-[#DC2626]'
                                : alt.category === 'stock-request'
                                  ? 'bg-[#DBEAFE] text-[#2563EB]'
                                  : alt.category === 'pending-stock'
                                    ? 'bg-[#FEF3C7] text-[#D97706]'
                                    : 'bg-[#FDE8EC] text-[#BE123C]'
                              }`}>
                              {alt.category === 'quality' && <ShieldAlert className="w-3.5 h-3.5" />}
                              {alt.category === 'stock-request' && <ClipboardList className="w-3.5 h-3.5" />}
                              {alt.category === 'pending-stock' && <Boxes className="w-3.5 h-3.5" />}
                              {alt.category === 'delay-order' && <AlertCircle className="w-3.5 h-3.5" />}
                            </div>

                            {/* Alert Details */}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className={`text-xs font-bold transition-colors truncate ${isResolved ? 'text-stone-600' : 'text-[#3C3031] group-hover:text-[#B5662C]'
                                  }`}>
                                  {alt.title}
                                </p>
                                {isResolved ? (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-700">
                                    Resolved
                                  </span>
                                ) : (
                                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0 ${alt.category === 'quality'
                                    ? 'bg-red-100 text-red-700'
                                    : alt.category === 'stock-request'
                                      ? 'bg-blue-100 text-blue-700'
                                      : alt.category === 'pending-stock'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-rose-100 text-rose-700'
                                    }`}>
                                    Action Required
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#817773] truncate">
                                {alt.detail}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 ml-1.5">
                            <span className="text-[10px] font-bold text-[#B5662C] group-hover:underline hidden sm:inline">
                              Action
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-[#817773] group-hover:translate-x-0.5 group-hover:text-[#B5662C] transition-all" />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom Action Hint & Log Trigger */}
                  <div className="pt-2 border-t border-[#EAE3DF]/70 flex items-center justify-between text-xs text-[#817773]">
                    <span className="flex items-center gap-1 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                      Safety & Stock SLA
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveAlertsHistoryModal(true)}
                      className="text-[#B5662C] font-semibold hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <span>Alerts Log & Reset</span>
                      <ArrowUpRight className="w-3 h-3 text-[#B5662C]" />
                    </button>
                  </div>

                </div>

              </div>

              {/* 3. BOTTOM SECTION: LIVE ORDERS TABLE (EXACT IMAGE 1 REPLICA) */}
              <div className="bg-white rounded-2xl border border-[#EAE3DF] shadow-xs overflow-hidden">

                {/* Solid Deep Burgundy Header Banner with Live Orders & Search */}
                <div className="bg-[#B5662C] px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-white">
                  <div className="flex items-center gap-2.5">
                    <List className="w-5 h-5 text-white shrink-0" />
                    <h3 className="font-hanken text-lg font-bold text-white tracking-wide">
                      Live Orders
                    </h3>
                  </div>

                  {/* Search Bar matching Image 1 */}
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 text-[#817773] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search by Order ID or Table No..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white text-[#3C3031] rounded-full pl-9 pr-4 py-1.5 text-xs border-0 placeholder-[#8C8285] focus:outline-none focus:ring-2 focus:ring-[#D94B68] shadow-inner"
                    />
                  </div>
                </div>

                {/* Table Content */}
                <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-[#E8A5B2] hover:scrollbar-thumb-[#9A4A22] scrollbar-track-[#F8F4F2]">
                  <table className="w-full text-left text-xs sm:text-[13px] border-collapse table-fixed min-w-[880px]">
                    <thead>
                      <tr className="bg-[#EAE3DF]/40 border-b border-[#EAE3DF] text-[#B5662C] font-bold">
                        <th className="w-[11%] py-3.5 px-3.5 whitespace-nowrap text-left">Order ID</th>
                        <th className="w-[11%] py-3.5 px-3.5 whitespace-nowrap text-left">Order Time</th>
                        <th className="w-[9%] py-3.5 px-3.5 whitespace-nowrap text-left">Table No.</th>
                        <th className="w-[11%] py-3.5 px-3.5 whitespace-nowrap text-left">Order Source</th>
                        <th className="w-[11%] py-3.5 px-3.5 whitespace-nowrap text-left">Priority</th>
                        <th className="w-[13%] py-3.5 px-3.5 whitespace-nowrap text-left">Station</th>
                        <th className="w-[10%] py-3.5 px-3 whitespace-nowrap text-center">Total Items</th>
                        <th className="w-[12%] py-3.5 px-3.5 whitespace-nowrap text-left">Status</th>
                        <th className="w-[12%] py-3.5 px-3.5 whitespace-nowrap text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE3DF]">
                      {filteredLiveOrders.length === 0 ? (
                        <tr>
                          <td colSpan="9" className="py-12 text-center text-[#817773] font-medium">
                            No matching live orders found for "{searchQuery}".
                          </td>
                        </tr>
                      ) : (
                        filteredLiveOrders.slice(0, 5).map((ord) => (
                          <tr key={ord.id} className="hover:bg-[#EAE3DF]/20 transition-colors">
                            <td className="w-[11%] py-3.5 px-3.5 font-semibold text-[#3C3031] truncate text-left" title={ord.id}>
                              {ord.id}
                            </td>
                            <td className="w-[11%] py-3.5 px-3.5 text-[#4A4545] whitespace-nowrap text-left">
                              {ord.time}
                            </td>
                            <td className="w-[9%] py-3.5 px-3.5 font-semibold text-[#3C3031] whitespace-nowrap text-left">
                              {ord.tableNo}
                            </td>
                            <td className="w-[11%] py-3.5 px-3.5 text-[#4A4545] truncate text-left" title={ord.source || ord.orderSource || 'Dine-In'}>
                              {ord.source || ord.orderSource || 'Dine-In'}
                            </td>
                            <td className="w-[11%] py-3.5 px-3.5 whitespace-nowrap text-left">
                              {renderPriorityBadge(computeOrderWaitingPriority(ord, priorityNowTick, bookings, storeOrders))}
                            </td>
                            <td className="w-[13%] py-3.5 px-3.5 whitespace-nowrap text-left">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F8F4F2] border border-[#EAE3DF] text-[#B5662C]">
                                {ord.station || (ord.items?.[0]?.station ? ord.items[0].station : 'Main Course')}
                              </span>
                            </td>
                            <td className="w-[10%] py-3.5 px-3 text-center text-[#3C3031] font-semibold whitespace-nowrap">
                              {ord.totalItems ?? ord.dishCount ?? (Array.isArray(ord.items) ? ord.items.reduce((sum, i) => sum + (Number(i.qty) || 1), 0) : 0)}
                            </td>
                            <td className="w-[12%] py-3.5 px-3.5 text-left whitespace-nowrap">
                              <div className="flex items-center justify-start">
                                {renderOrderStatusBadge(ord.status)}
                              </div>
                            </td>
                            <td className="w-[12%] py-3.5 px-3.5 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const kdsMatch = kdsOrders.find(k => k.id === ord.id);
                                    const targetOrd = kdsMatch || {
                                      id: ord.id,
                                      time: ord.time,
                                      tableNo: ord.tableNo,
                                      priority: computeOrderWaitingPriority(ord, priorityNowTick, bookings, storeOrders),
                                      createdAt: ord.createdAt,
                                      updatedAt: ord.updatedAt,
                                      station: ord.station || (ord.items?.[0]?.station ? ord.items[0].station : 'Main Course'),
                                      customer: ord.items?.[0]?.name || 'Guest Order',
                                      dishCount: ord.totalItems || (ord.items ? ord.items.reduce((s, it) => s + (it.qty || 1), 0) : 1),
                                      status: ord.status === 'High' ? 'Preparing' : ord.status,
                                      items: ord.items ? ord.items.map(it => ({
                                        name: it.name,
                                        qty: it.qty,
                                        customization: it.customization || it.notes || '-'
                                      })) : []
                                    };
                                    setSelectedKdsOrder(targetOrd);
                                    setKdsTimerSeconds(1793); // ~ 00:29:53 matching Image 3
                                    const isDone = targetOrd.status === 'Ready' || targetOrd.status === 'Completed' || targetOrd.status === 'Served' || targetOrd.status === 'Cancelled' || targetOrd.status === 'On Hold';
                                    setIsTimerRunning(!isDone);
                                    setIsEditingTimer(false);
                                    setCustomTimerMinutes('30');
                                  }}
                                  className="w-[84px] h-7 bg-[#B5662C] hover:bg-[#9A4A22] text-white rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1 transition-all shadow-xs cursor-pointer select-none"
                                >
                                  <span>View</span>
                                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

              </div>

            </div>
          )}

          {/* ----------------------------------------------------
              TAB 2: KITCHEN DISPLAY SYSTEM (KDS) (EXACT IMAGE 1 REPLICA)
             ---------------------------------------------------- */}
          {activeTab === 'orders-kds' && (
            <div className="w-full min-w-0">

              {/* Single Unified KDS Table Card (Matching Reference Image 4) */}
              <div className="bg-white rounded-2xl border border-[#EAE3DF] shadow-xs overflow-hidden">

                {/* Top Toolbar: Wide Search on LHS extending to Status Filter Dropdown on RHS */}
                <div className="p-4 sm:p-5 border-b border-[#EAE3DF]/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white">
                  {/* Expanded Search Bar */}
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C8285]" />
                    <input
                      type="text"
                      value={kdsSearch}
                      onChange={(e) => {
                        setKdsSearch(e.target.value);
                        setKdsCurrentPage(1);
                      }}
                      placeholder="Search by Order ID, Customer, Table or Phone..."
                      className="w-full bg-[#FAF7F2]/50 hover:bg-white focus:bg-white text-[#3C3031] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm border border-[#EAE3DF] placeholder-[#8C8285] focus:outline-none focus:ring-1 focus:ring-[#B5662C] shadow-2xs transition-all"
                    />
                  </div>

                  {/* Station Filter Dropdown */}
                  <div className="relative shrink-0">
                    <select
                      value={kdsStationFilter}
                      onChange={(e) => {
                        setKdsStationFilter(e.target.value);
                        setKdsCurrentPage(1);
                      }}
                      className="appearance-none bg-white border border-[#EAE3DF] rounded-xl pl-4 pr-10 py-2.5 text-xs sm:text-sm text-[#3C3031] font-semibold shadow-2xs focus:outline-none focus:border-[#B5662C] cursor-pointer min-w-[170px] hover:bg-[#FAF7F2]/60 transition-colors"
                      aria-label="Filter by station"
                    >
                      {[
                        'All Stations',
                        'Main Course',
                        'Grill Station',
                        'Pizza Station',
                        'Pasta & Sauté',
                        'Dessert Station',
                        'Beverage Station'
                      ].map((station) => (
                        <option key={station} value={station}>
                          {station}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#817773] pointer-events-none" />
                  </div>

                  {/* Status Filter Dropdown (Replaces 10-per-page & top pills row, matching Image 4) */}
                  <div className="relative shrink-0">
                    <select
                      value={kdsFilter}
                      onChange={(e) => {
                        setKdsFilter(e.target.value);
                        setKdsCurrentPage(1);
                      }}
                      className="appearance-none bg-white border border-[#EAE3DF] rounded-xl pl-4 pr-10 py-2.5 text-xs sm:text-sm text-[#3C3031] font-semibold shadow-2xs focus:outline-none focus:border-[#B5662C] cursor-pointer min-w-[170px] hover:bg-[#FAF7F2]/60 transition-colors"
                    >
                      {kdsFilterTabs.map(tab => (
                        <option key={tab.id} value={tab.id}>
                          {tab.label} ({tab.count})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#817773] pointer-events-none" />
                  </div>
                </div>

                {/* Orders Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse table-fixed min-w-[1100px]">
                    <thead>
                      <tr className="bg-[#FEFAF8] text-[#500F1D] border-b border-[#EAE3DF] text-xs font-bold select-none">
                        <th className="w-[12%] py-3.5 px-3 font-bold whitespace-nowrap">
                          <span>Order ID</span>
                          <span className="text-[10px] text-[#817773] ml-1">⇅</span>
                        </th>
                        <th className="w-[9%] py-3.5 px-2.5 font-bold whitespace-nowrap">
                          <span>Order Time</span>
                          <span className="text-[10px] text-[#817773] ml-1">⇅</span>
                        </th>
                        <th className="w-[7%] py-3.5 px-2 font-bold whitespace-nowrap">
                          <span>Table</span>
                          <span className="text-[10px] text-[#817773] ml-1">⇅</span>
                        </th>
                        <th className="w-[9%] py-3.5 px-2 font-bold whitespace-nowrap">
                          <span>Priority</span>
                          <span className="text-[10px] text-[#817773] ml-1">⇅</span>
                        </th>
                        <th className="w-[12%] py-3.5 px-2.5 font-bold whitespace-nowrap">
                          <span>Station</span>
                          <span className="text-[10px] text-[#817773] ml-1">⇅</span>
                        </th>
                        <th className="w-[20%] py-3.5 px-2.5 font-bold whitespace-nowrap">
                          <span>Customer / Dishes</span>
                          <span className="text-[10px] text-[#817773] ml-1">⇅</span>
                        </th>
                        <th className="w-[7%] py-3.5 px-2 text-center font-bold whitespace-nowrap">
                          <span>Items</span>
                          <span className="text-[10px] text-[#817773] ml-1">⇅</span>
                        </th>
                        <th className="w-[12%] py-3.5 px-3 font-bold text-left whitespace-nowrap">Status</th>
                        <th className="w-[12%] py-3.5 px-3 font-bold text-center whitespace-nowrap">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE3DF]/60 text-xs">
                      {paginatedKdsOrders.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-12 text-center text-[#817773]">
                            No matching KDS orders found.
                          </td>
                        </tr>
                      ) : (
                        paginatedKdsOrders.map((ord) => {
                          const isPending = ord.status === 'Pending';
                          const isSelected = selectedKdsOrder?.id === ord.id;
                          return (
                            <tr
                              key={ord.id}
                              className={`hover:bg-[#FAF7F2]/60 transition-colors ${isSelected ? 'bg-[#FAF7F2]' : ''}`}
                            >
                              <td className="py-3.5 px-3 font-bold text-[#500F1D] overflow-hidden">
                                <span className="block truncate" title={ord.id}>
                                  {ord.id}
                                </span>
                              </td>
                              <td className="py-3.5 px-2.5 text-[#3C3031] whitespace-nowrap font-medium">
                                {ord.time}
                              </td>
                              <td className="py-3.5 px-2 whitespace-nowrap">
                                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FDF2F4] text-[#991B1B] border border-[#FECDD3]/70">
                                  {ord.tableNo}
                                </span>
                              </td>
                              <td className="py-3.5 px-2 whitespace-nowrap">
                                {renderPriorityBadge(computeOrderWaitingPriority(ord, priorityNowTick, bookings, storeOrders))}
                              </td>
                              <td className="py-3.5 px-2.5 overflow-hidden">
                                <span
                                  className="inline-block max-w-full truncate px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F8F4F2] border border-[#EAE3DF] text-[#B5662C] align-middle"
                                  title={ord.station || (ord.items?.[0]?.station ? ord.items[0].station : ord.dishCount > 4 ? 'Main Course' : 'Sauté & Pastas')}
                                >
                                  {ord.station || (ord.items?.[0]?.station ? ord.items[0].station : ord.dishCount > 4 ? 'Main Course' : 'Sauté & Pastas')}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 text-[#3C3031] font-medium overflow-hidden">
                                {(() => {
                                  const dishSummary = ord.items && ord.items.length > 0
                                    ? ord.items.map(it => it.name).join(', ')
                                    : 'No dishes';
                                  return (
                                    <div className="min-w-0">
                                      <span className="block truncate font-semibold" title={ord.customer || 'Customer'}>{ord.customer || 'Customer'}</span>
                                      <span className="block truncate text-[11px] text-[#817773]" title={dishSummary}>{dishSummary}</span>
                                    </div>
                                  );
                                })()}
                              </td>
                              <td className="py-3.5 px-2 text-center font-bold text-[#3C3031] whitespace-nowrap">
                                {ord.dishCount} Items
                              </td>
                              <td className="py-3.5 px-3 text-left whitespace-nowrap">
                                {renderOrderStatusBadge(ord.status)}
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const savedTimer = readOrderTimerState(ord.id);
                                      const isAcceptedOrPrep = ord.status === 'Preparing' || ord.status === 'Accepted';
                                      const initialSeconds = savedTimer ? computeRemainingSeconds(savedTimer, 1800) : 1800;
                                      const initialRunning = savedTimer
                                        ? (isAcceptedOrPrep ? Boolean(savedTimer.isRunning) : false)
                                        : isAcceptedOrPrep;
                                      setSelectedKdsOrder(ord);
                                      setKdsTimerSeconds(initialSeconds);
                                      setIsTimerRunning(initialRunning);
                                      if (!savedTimer && isAcceptedOrPrep) {
                                        syncKitchenTimerToStorage(ord.id, true, initialSeconds);
                                      }
                                      setIsEditingTimer(false);
                                      setCustomTimerMinutes(String(Math.max(1, Math.round(initialSeconds / 60))));
                                    }}
                                    className="bg-white hover:bg-[#FAF7F2] hover:text-[#B5662C] hover:border-[#B5662C] text-[#3C3031] border border-[#EAE3DF] text-xs font-semibold px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer select-none"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-[#817773]" />
                                    <span>View Details</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* KDS Pagination Footer Matching Reference Image 4 */}
                <div className="p-4 sm:p-5 border-t border-[#EAE3DF] flex flex-col sm:flex-row items-center justify-end gap-3 text-xs sm:text-[13px] text-[#817773] select-none bg-white">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={kdsCurrentPage === 1}
                      onClick={() => setKdsCurrentPage(prev => Math.max(1, prev - 1))}
                      className="w-7 h-7 rounded-md border border-[#EAE3DF] bg-white text-[#3C3031] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8F4F2] transition-colors flex items-center justify-center font-bold cursor-pointer"
                    >
                      ‹
                    </button>
                    {Array.from({ length: totalKdsPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setKdsCurrentPage(page)}
                        className={`w-7 h-7 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${kdsCurrentPage === page
                          ? 'bg-[#500F1D] text-white shadow-xs'
                          : 'border border-[#EAE3DF] bg-white text-[#3C3031] hover:bg-[#F8F4F2]'
                          }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={kdsCurrentPage >= totalKdsPages}
                      onClick={() => setKdsCurrentPage(prev => Math.min(totalKdsPages, prev + 1))}
                      className="w-7 h-7 rounded-md border border-[#EAE3DF] bg-white text-[#3C3031] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8F4F2] transition-colors flex items-center justify-center font-bold cursor-pointer"
                    >
                      ›
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ----------------------------------------------------
              TAB 3: STOCK & ISSUES (EXACT IMAGE 1 REPLICA)
             ---------------------------------------------------- */}
          {activeTab === 'inventory' && (
            <div className="space-y-6 w-full min-w-0">

              {/* Success Alert Banner for Manager & Admin Dispatch */}
              {stockSuccessAlert && (
                <div className="bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] px-5 py-3.5 rounded-2xl flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center gap-3 font-semibold text-xs sm:text-sm">
                    <div className="w-7 h-7 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                    <span>{stockSuccessAlert}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStockSuccessAlert(null)}
                    className="text-[#16A34A] hover:text-[#14532D] p-1 rounded-lg hover:bg-[#BBF7D0]/50 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* 1. ROW OF 4 SUMMARY STAT CARDS */}
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">

                {/* Stat 1: Stock Request */}
                <div className="bg-[#EFF6FF] rounded-2xl border border-[#DBEAFE] p-4 shadow-xs flex items-center gap-3.5 hover:shadow-md transition-shadow">
                  <div className="w-9 h-9 rounded-full bg-[#DBEAFE] border border-[#BFDBFE] flex items-center justify-center shrink-0 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shadow-xs">
                      <ClipboardList className="w-3.5 h-3.5 text-[#2563EB]" />
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-[#817773] font-medium leading-tight">Stock Request</span>
                    <span className="font-hanken text-2xl sm:text-3xl font-bold text-[#1E40AF] mt-0.5 leading-none">
                      {stockStats.stockRequest}
                    </span>
                  </div>
                </div>

                {/* Stat 2: Pending Stock */}
                <div className="bg-[#FFFBEB] rounded-2xl border border-[#FEF3C7] p-4 shadow-xs flex items-center gap-3.5 hover:shadow-md transition-shadow">
                  <div className="w-9 h-9 rounded-full bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center shrink-0 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shadow-xs">
                      <Clock className="w-3.5 h-3.5 text-[#D97706]" />
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-[#817773] font-medium leading-tight">Pending Stock</span>
                    <span className="font-hanken text-2xl sm:text-3xl font-bold text-[#D97706] mt-0.5 leading-none">
                      {stockStats.pendingStock}
                    </span>
                  </div>
                </div>

                {/* Stat 3: Resolved stock */}
                <div className="bg-[#F0FDF4] rounded-2xl border border-[#DCFCE7] p-4 shadow-xs flex items-center gap-3.5 hover:shadow-md transition-shadow">
                  <div className="w-9 h-9 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] flex items-center justify-center shrink-0 shadow-2xs">
                    <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shadow-xs">
                      <Check className="w-3.5 h-3.5 text-[#16A34A] stroke-[3]" />
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-[#817773] font-medium leading-tight">Resolved stock</span>
                    <span className="font-hanken text-2xl sm:text-3xl font-bold text-[#15803D] mt-0.5 leading-none">
                      {stockStats.resolvedStock}
                    </span>
                  </div>
                </div>

                {/* Stat 4: Quality Issues */}
                <div
                  onClick={() => setReportModalOpen(true)}
                  className="bg-[#FAF5FF] rounded-2xl border border-[#F3E8FF] p-4 shadow-xs flex items-center justify-between hover:shadow-md transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#F3E8FF] border border-[#E9D5FF] flex items-center justify-center shrink-0 shadow-2xs">
                      <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shadow-xs">
                        <Award className="w-3.5 h-3.5 text-[#7E22CE]" />
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs text-[#817773] font-medium leading-tight">Quality Issues</span>
                      <span className="font-hanken text-2xl sm:text-3xl font-bold text-[#7E22CE] mt-0.5 leading-none">
                        {stockStats.qualityIssues}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#817773] group-hover:translate-x-1 transition-transform shrink-0" />
                </div>

              </div>

              {/* 2. INGREDIENT STOCK OVERVIEW CARD WITH BURGUNDY BANNER */}
              <div className="bg-white rounded-2xl border border-[#EAE3DF] shadow-xs overflow-hidden">

                {/* Banner Header: Deep Wine Burgundy with Icon, Search & Report Issue Button */}
                <div className="bg-[#B5662C] text-white px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Boxes className="w-5 h-5 text-white" />
                    <h3 className="font-hanken font-bold text-base sm:text-lg tracking-wide text-white">
                      Ingredient Stock Overview
                    </h3>
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto">
                    {/* Search Input */}
                    <div className="relative flex-1 md:w-64">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C8285]" />
                      <input
                        type="text"
                        value={stockSearchQuery}
                        onChange={(e) => {
                          setStockSearchQuery(e.target.value);
                          setStockCurrentPage(1);
                        }}
                        placeholder="Search ingredient..."
                        className="w-full bg-white text-[#3C3031] rounded-full pl-9 pr-4 py-1.5 text-xs placeholder-[#8C8285] focus:outline-none focus:ring-2 focus:ring-[#D94B68] shadow-inner"
                      />
                    </div>

                    {/* Report Issue Button */}
                    <button
                      type="button"
                      onClick={() => setReportModalOpen(true)}
                      className="bg-transparent hover:bg-white/10 text-white border border-white/50 rounded-lg px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer select-none shrink-0"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-white" />
                      <span>Report Issue</span>
                    </button>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse table-fixed min-w-[720px]">
                    <thead>
                      <tr className="bg-[#F8F4F2] text-[#B5662C] border-b border-[#EAE3DF] text-xs sm:text-[13px] font-bold select-none">
                        <th className="w-[24%] py-3.5 px-4 font-bold whitespace-nowrap text-left">Ingredient Name</th>
                        <th className="w-[20%] py-3.5 px-4 font-bold whitespace-nowrap text-left">Category</th>
                        <th className="w-[20%] py-3.5 px-4 font-bold whitespace-nowrap text-center">Available Quantity</th>
                        <th className="w-[20%] py-3.5 px-4 font-bold whitespace-nowrap text-center">Required Quantity</th>
                        <th className="w-[16%] py-3.5 px-4 font-bold text-center whitespace-nowrap">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE3DF]/60 text-xs sm:text-[13px]">
                      {currentStockItems.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-[#817773]">
                            No matching ingredients found.
                          </td>
                        </tr>
                      ) : (
                        currentStockItems.map((item) => {
                          return (
                            <tr key={item.id} className="hover:bg-[#F8F4F2] transition-colors">
                              <td className="w-[24%] py-3.5 px-4 font-bold text-[#3C3031] whitespace-nowrap text-left">
                                {item.name}
                              </td>
                              <td className="w-[20%] py-3.5 px-4 text-[#817773] font-medium whitespace-nowrap text-left">
                                {item.category}
                              </td>
                              <td className="w-[20%] py-3.5 px-4 font-semibold text-[#3C3031] text-center whitespace-nowrap">
                                {typeof item.availableQty === 'number' ? item.availableQty.toFixed(1) : item.availableQty}
                              </td>
                              <td className="w-[20%] py-3.5 px-4 text-[#817773] text-center font-medium whitespace-nowrap">
                                {typeof item.minStock === 'number' ? item.minStock.toFixed(1) : item.minStock}
                              </td>
                              <td className="w-[16%] py-3.5 px-4 whitespace-nowrap text-center">
                                <div className="flex items-center justify-center">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenIngredientDetails(item)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#B5662C] text-[#B5662C] hover:bg-[#B5662C] hover:text-white transition-all text-xs font-bold cursor-pointer shadow-2xs select-none"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>View</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="p-4 border-t border-[#EAE3DF] flex flex-col sm:flex-row items-center justify-end gap-3 text-xs text-[#817773] select-none">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={stockCurrentPage === 1}
                      onClick={() => setStockCurrentPage(prev => Math.max(1, prev - 1))}
                      className="w-7 h-7 rounded-md border border-[#EAE3DF] bg-white flex items-center justify-center text-[#3C3031] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8F4F2] transition-colors"
                    >
                      ‹
                    </button>
                    {Array.from({ length: Math.min(5, totalStockPages) }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setStockCurrentPage(page)}
                        className={`w-7 h-7 rounded-md text-xs font-bold transition-all cursor-pointer ${stockCurrentPage === page
                          ? 'bg-[#B5662C] text-white shadow-xs'
                          : 'border border-[#EAE3DF] bg-white text-[#3C3031] hover:bg-[#F8F4F2]'
                          }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={stockCurrentPage >= totalStockPages}
                      onClick={() => setStockCurrentPage(prev => Math.min(totalStockPages, prev + 1))}
                      className="w-7 h-7 rounded-md border border-[#EAE3DF] bg-white flex items-center justify-center text-[#3C3031] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8F4F2] transition-colors"
                    >
                      ›
                    </button>
                  </div>
                </div>

              </div>

              {/* 3. STOCK REQUESTS & ISSUES CARD (MATCHING USER REFERENCE IMAGE EXACTLY) */}
              <div className="bg-white rounded-2xl border border-[#EAE3DF] shadow-xs overflow-hidden mt-6">

                {/* Banner Header: Warm Brown #B5662C with Icon, Search & Raise Stock Request Button */}
                <div className="bg-[#B5662C] text-white px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ClipboardList className="w-5 h-5 text-white" />
                    <h3 className="font-hanken font-bold text-base sm:text-lg tracking-wide text-white">
                      Stock Requests & Issues
                    </h3>
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto">
                    {/* Search Input */}
                    <div className="relative flex-1 md:w-64">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C8285]" />
                      <input
                        type="text"
                        value={stockRequestSearch}
                        onChange={(e) => {
                          setStockRequestSearch(e.target.value);
                          setStockRequestPage(1);
                        }}
                        placeholder="Search request or ingredient..."
                        className="w-full bg-white text-[#3C3031] rounded-full pl-9 pr-4 py-1.5 text-xs placeholder-[#8C8285] focus:outline-none focus:ring-2 focus:ring-[#D94B68] shadow-inner"
                      />
                    </div>

                    {/* + Raise Stock Request Button (Dispatches to Manager & Admin directly) */}
                    <button
                      type="button"
                      onClick={() => {
                        const defaultItem = inventoryItems[0] || { name: 'Tomato', availableQty: 5.0, unit: 'Kg' };
                        setRaiseStockForm({
                          ingredient: defaultItem.name,
                          requiredQty: '10.0',
                          unit: defaultItem.unit || 'Kg',
                          currentStock: String(defaultItem.availableQty ?? '0.0'),
                          priority: 'High',
                          requestedBy: 'Chef Rahul',
                          department: 'Main Course',
                          notes: ''
                        });
                        setRaiseStockDropdownOpen(false);
                        setRaiseStockSearchText('');
                        setRaiseStockModalOpen(true);
                      }}
                      className="bg-white hover:bg-[#F8F4F2] text-[#B5662C] font-bold text-xs px-4 py-2 rounded-full transition-all flex items-center gap-1.5 shadow-xs whitespace-nowrap cursor-pointer select-none"
                    >
                      <Plus className="w-4 h-4 text-[#B5662C]" />
                      <span>Raise Stock Request</span>
                    </button>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[820px]">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#EAE3DF] text-xs font-semibold text-[#817773]">
                        <th className="py-3.5 px-6 font-semibold whitespace-nowrap">Ingredient</th>
                        <th className="py-3.5 px-6 font-semibold whitespace-nowrap">Required Quantity</th>
                        <th className="py-3.5 px-6 font-semibold whitespace-nowrap">Current Stock</th>
                        <th className="py-3.5 px-6 font-semibold whitespace-nowrap">Priority</th>
                        <th className="py-3.5 px-6 font-semibold whitespace-nowrap">Requested By</th>
                        <th className="py-3.5 px-6 font-semibold whitespace-nowrap">Status</th>
                        <th className="py-3.5 px-6 font-semibold text-center whitespace-nowrap">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-xs sm:text-sm">
                      {currentStockRequests.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-xs text-[#817773]">
                            No stock requests match your search query.
                          </td>
                        </tr>
                      ) : (
                        currentStockRequests.map((req) => (
                          <tr
                            key={req.id}
                            className="hover:bg-[#F8FAFC]/70 transition-colors"
                          >
                            <td className="py-3.5 px-6 font-bold text-sm text-[#1E293B]">
                              {req.ingredient}
                            </td>
                            <td className="py-3.5 px-6 text-sm text-[#475569]">
                              {typeof req.requiredQty === 'number' ? `${req.requiredQty.toFixed(1)} ${req.unit || 'Kg'}` : req.requiredQty}
                            </td>
                            <td className="py-3.5 px-6 text-sm text-[#475569]">
                              {typeof req.currentStock === 'number' ? `${req.currentStock.toFixed(1)} ${req.unit || 'Kg'}` : req.currentStock}
                            </td>
                            <td className="py-3.5 px-6 whitespace-nowrap">
                              {renderPriorityBadge(req.priority)}
                            </td>
                            <td className="py-3.5 px-6 text-sm text-[#475569]">
                              {req.requestedBy}
                            </td>
                            <td className="py-3.5 px-6 whitespace-nowrap">
                              {renderRequestStatusBadge(req.status)}
                            </td>
                            <td className="py-3.5 px-6 whitespace-nowrap text-center">
                              <div className="flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStockRequest(req)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#B5662C] text-[#B5662C] hover:bg-[#B5662C] hover:text-white transition-all text-xs font-bold cursor-pointer shadow-2xs select-none"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="p-4 border-t border-[#EAE3DF] flex flex-col sm:flex-row items-center justify-end gap-3 text-xs text-[#817773] select-none">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={stockRequestPage === 1}
                      onClick={() => setStockRequestPage(prev => Math.max(1, prev - 1))}
                      className="w-7 h-7 rounded-md border border-[#EAE3DF] bg-white flex items-center justify-center text-[#3C3031] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8F4F2] transition-colors"
                    >
                      ‹
                    </button>
                    {Array.from({ length: Math.min(5, totalStockRequestPages) }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setStockRequestPage(page)}
                        className={`w-7 h-7 rounded-md text-xs font-bold transition-all cursor-pointer ${stockRequestPage === page
                          ? 'bg-[#B5662C] text-white shadow-xs'
                          : 'border border-[#EAE3DF] bg-white text-[#3C3031] hover:bg-[#F8F4F2]'
                          }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={stockRequestPage >= totalStockRequestPages}
                      onClick={() => setStockRequestPage(prev => Math.min(totalStockRequestPages, prev + 1))}
                      className="w-7 h-7 rounded-md border border-[#EAE3DF] bg-white flex items-center justify-center text-[#3C3031] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8F4F2] transition-colors"
                    >
                      ›
                    </button>
                  </div>
                </div>

              </div>

              {/* 4. "INGREDIENT DETAILS & STOCK UPDATE" MODAL */}
              {selectedIngredientView && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
                  <div className="bg-white rounded-3xl border border-[#EAE3DF] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">

                    {/* Modal Header */}
                    <div className="bg-[#B5662C] text-white px-6 py-4 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
                          <Boxes className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-hanken font-bold text-base text-white">
                            Ingredient Stock Details
                          </h3>
                          <p className="text-xs text-white/80">
                            {ingredientEditForm.name} • ID: {ingredientEditForm.id}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedIngredientView(null)}
                        className="text-white/80 hover:text-white transition-colors cursor-pointer p-1 rounded-lg hover:bg-white/10"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="overflow-y-auto flex-1">
                      {ingredientUpdateSuccess ? (
                        /* Success Confirmation */
                        <div className="p-8 text-center space-y-4 animate-in fade-in zoom-in duration-200">
                          <div className="w-16 h-16 rounded-full bg-[#DCFCE7] border-4 border-[#BBF7D0] flex items-center justify-center mx-auto text-[#16A34A] shadow-sm">
                            <CheckCircle2 className="w-8 h-8" />
                          </div>
                          <div className="space-y-1">
                            <h4 className="font-hanken text-lg font-bold text-[#3C3031]">
                              Stock Updated Successfully!
                            </h4>
                            <p className="text-xs text-[#817773] max-w-xs mx-auto">
                              Changes for <strong className="text-[#3C3031]">{ingredientEditForm.name}</strong> have been saved to the inventory.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <form onSubmit={handleSaveIngredientUpdate} className="p-6 space-y-4">

                          {/* Ingredient Quick Overview Banner */}
                          <div className="p-4 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF] space-y-2.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[#817773] font-medium">Item Code / ID:</span>
                              <span className="font-mono font-bold text-[#B5662C]">{ingredientEditForm.id}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[#817773] font-medium">Status:</span>
                              <div>
                                {(() => {
                                  const latestIssue = selectedIngredientView?.reportedIssue || stockRequests.find(
                                    (req) => String(req.ingredient || '').trim().toLowerCase() === String(ingredientEditForm.name || '').trim().toLowerCase()
                                  );
                                  const issueStatus = latestIssue?.status || 'Pending';
                                  const isResolved = String(issueStatus).toLowerCase() === 'resolved';
                                  return isResolved ? (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
                                      ✓ Resolved
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                                      {issueStatus}
                                    </span>
                                  );
                                })()}
                              </div>
                            </div>
                            <div className="pt-1.5 border-t border-[#EAE3DF]/80 flex items-center justify-between text-[#817773]">
                              <span>Available: <strong className="text-[#3C3031] font-mono">{ingredientEditForm.availableQty} {ingredientEditForm.unit}</strong></span>
                              <span>Required: <strong className="text-[#3C3031] font-mono">{ingredientEditForm.minStock} {ingredientEditForm.unit}</strong></span>
                            </div>
                          </div>

                          {(() => {
                            const directIssue = selectedIngredientView?.reportedIssue ? [selectedIngredientView.reportedIssue] : [];
                            const matchingIssues = directIssue.length > 0 ? directIssue : stockRequests.filter(
                              (req) => String(req.ingredient || '').trim().toLowerCase() === String(ingredientEditForm.name || '').trim().toLowerCase()
                            );
                            if (!matchingIssues.length) {
                              return (
                                <div className="p-5 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF] text-center text-xs text-[#817773]">
                                  No stock issue reported for <strong className="text-[#3C3031]">{ingredientEditForm.name}</strong> yet.
                                </div>
                              );
                            }
                            return (
                              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                                {matchingIssues.map((issue) => (
                                  <div key={issue.id} className="p-4 rounded-2xl bg-[#FFF8F3] border border-[#F2D5BF] space-y-3 text-xs">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                      <div className="p-2.5 rounded-xl bg-white border border-[#EAE3DF]">
                                        <p className="text-[11px] text-[#817773]">Issue Type</p>
                                        <p className="font-bold text-[#3C3031] mt-0.5">{issue.issueType || issue.priority || 'Other'}</p>
                                      </div>
                                      <div className="p-2.5 rounded-xl bg-white border border-[#EAE3DF]">
                                        <p className="text-[11px] text-[#817773]">Ingredient Name</p>
                                        <p className="font-bold text-[#3C3031] mt-0.5">{issue.ingredient || ingredientEditForm.name}</p>
                                      </div>
                                      <div className="p-2.5 rounded-xl bg-white border border-[#EAE3DF]">
                                        <p className="text-[11px] text-[#817773]">Available Quantity</p>
                                        <p className="font-bold text-[#3C3031] mt-0.5">{issue.currentStock || `${ingredientEditForm.availableQty} ${ingredientEditForm.unit}`}</p>
                                      </div>
                                      <div className="p-2.5 rounded-xl bg-white border border-[#EAE3DF]">
                                        <p className="text-[11px] text-[#817773]">Required Quantity</p>
                                        <p className="font-bold text-[#3C3031] mt-0.5">{issue.requiredQty || `${ingredientEditForm.minStock} ${ingredientEditForm.unit}`}</p>
                                      </div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-white border border-[#EAE3DF]">
                                      <p className="text-[11px] text-[#817773]">Description</p>
                                      <p className="text-[#3C3031] mt-0.5">{issue.notes || '—'}</p>
                                    </div>
                                    {issue.image && (
                                      <div className="p-2.5 rounded-xl bg-white border border-[#EAE3DF] space-y-1">
                                        <p className="text-[11px] text-[#817773]">Uploaded Image URL</p>
                                        <a
                                          href={issue.image}
                                          target="_blank"
                                          rel="noreferrer"
                                          onClick={(e) => {
                                            if (String(issue.image).startsWith('data:')) {
                                              e.preventDefault();
                                              const win = window.open('', '_blank');
                                              if (win) {
                                                win.document.write(`<html><body style="margin:0;display:flex;align-items:center;justify-content:center;background:#111;"><img src="${issue.image}" style="max-width:100%;max-height:100vh;" /></body></html>`);
                                                win.document.close();
                                              }
                                            }
                                          }}
                                          className="block truncate text-[11px] font-semibold text-[#B5662C] underline cursor-pointer"
                                        >
                                          {issue.image}
                                        </a>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            );
                          })()}

                          {false && (<>
                            {/* Form Section Header */}
                            <div className="flex items-center gap-2 pt-1">
                              <span className="h-px bg-[#EAE3DF] flex-1"></span>
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B5662C] px-2.5 bg-[#FDE8EC] rounded-full py-0.5">
                                Update Stock & Parameters
                              </span>
                              <span className="h-px bg-[#EAE3DF] flex-1"></span>
                            </div>

                            {/* Row 1: Ingredient Name & Category */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <div>
                                <label className="block text-xs font-bold text-[#3C3031] mb-1">
                                  Ingredient Name <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={ingredientEditForm.name}
                                  onChange={(e) => setIngredientEditForm(prev => ({ ...prev, name: e.target.value }))}
                                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-[#3C3031] mb-1">
                                  Category <span className="text-[#DC2626]">*</span>
                                </label>
                                <select
                                  value={ingredientEditForm.category}
                                  onChange={(e) => setIngredientEditForm(prev => ({ ...prev, category: e.target.value }))}
                                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-medium focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                                >
                                  <option value="Vegetables">Vegetables</option>
                                  <option value="Dairy">Dairy</option>
                                  <option value="Grains">Grains</option>
                                  <option value="Produce">Produce</option>
                                  <option value="Meat & Poultry">Meat & Poultry</option>
                                  <option value="Spices & Seasoning">Spices & Seasoning</option>
                                  <option value="Bakery">Bakery</option>
                                  <option value="Beverages">Beverages</option>
                                </select>
                              </div>
                            </div>

                            {/* Row 2: Available Quantity, Required Quantity & Unit */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                              <div>
                                <label className="block text-xs font-bold text-[#3C3031] mb-1 flex items-center justify-between">
                                  <span>Available Qty</span>
                                  <span className="text-[10px] text-[#817773] font-normal">Max 6</span>
                                </label>
                                <input
                                  type="text"
                                  maxLength={6}
                                  required
                                  value={ingredientEditForm.availableQty}
                                  onChange={(e) => {
                                    const filtered = e.target.value.replace(/[^a-zA-Z0-9\s.]/g, '').slice(0, 6);
                                    setIngredientEditForm(prev => ({ ...prev, availableQty: filtered }));
                                  }}
                                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-[#3C3031] mb-1">
                                  Required Qty <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                  type="number"
                                  step="any"
                                  min="0"
                                  required
                                  value={ingredientEditForm.minStock}
                                  onChange={(e) => setIngredientEditForm(prev => ({ ...prev, minStock: e.target.value }))}
                                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-[#3C3031] mb-1">
                                  Unit
                                </label>
                                <select
                                  value={ingredientEditForm.unit}
                                  onChange={(e) => setIngredientEditForm(prev => ({ ...prev, unit: e.target.value }))}
                                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-2.5 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                                >
                                  <option value="Kg">Kg</option>
                                  <option value="Litre">Litre</option>
                                  <option value="Grams">Grams</option>
                                  <option value="Packs">Packs</option>
                                  <option value="Units">Units</option>
                                </select>
                              </div>
                            </div>

                            {/* Row 3: Storage Location & Station Assignment */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <div>
                                <label className="block text-xs font-bold text-[#3C3031] mb-1">
                                  Storage Location
                                </label>
                                <input
                                  type="text"
                                  value={ingredientEditForm.location}
                                  onChange={(e) => setIngredientEditForm(prev => ({ ...prev, location: e.target.value }))}
                                  placeholder="Walk-in Cooler Shelf A"
                                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-[#3C3031] mb-1">
                                  Primary Kitchen Station
                                </label>
                                <select
                                  value={ingredientEditForm.station}
                                  onChange={(e) => setIngredientEditForm(prev => ({ ...prev, station: e.target.value }))}
                                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-medium focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                                >
                                  <option value="Main Course">Main Course</option>
                                  <option value="Pizza & Pasta Station">Pizza & Pasta Station</option>
                                  <option value="Starter Station">Starter Station</option>
                                  <option value="Grill & Roasts">Grill & Roasts</option>
                                  <option value="Bakery & Pastas">Bakery & Pastas</option>
                                  <option value="Beverage & Dessert">Beverage & Dessert</option>
                                  <option value="All Stations">All Stations</option>
                                </select>
                              </div>
                            </div>

                            {/* Row 4: Chef Remarks */}
                            <div>
                              <label className="block text-xs font-bold text-[#3C3031] mb-1">
                                Stock Remarks / Inspection Notes
                              </label>
                              <textarea
                                rows={2}
                                value={ingredientEditForm.notes}
                                onChange={(e) => setIngredientEditForm(prev => ({ ...prev, notes: e.target.value }))}
                                placeholder="Notes on freshness, vendor quality, or re-count observations..."
                                className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl p-3 text-xs text-[#3C3031] placeholder-[#817773] focus:outline-none focus:ring-1 focus:ring-[#B5662C] resize-none"
                              />
                            </div>

                          </>)}

                          {/* Modal Actions */}
                          <div className="flex items-center justify-end pt-3 border-t border-[#EAE3DF]">
                            <button
                              type="button"
                              onClick={() => setSelectedIngredientView(null)}
                              className="bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs py-2 px-5 rounded-xl cursor-pointer transition-colors"
                            >
                              Close
                            </button>
                          </div>

                        </form>
                      )}
                    </div>

                  </div>
                </div>
              )}

              {/* 5. "VIEW STOCK REQUEST DETAILS" MODAL */}
              {selectedStockRequest && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
                  <div className="bg-white rounded-3xl border border-[#EAE3DF] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
                    {/* Header */}
                    <div className="bg-[#B5662C] text-white px-6 py-4 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-2.5">
                        <ClipboardList className="w-5 h-5 text-white" />
                        <div>
                          <h3 className="font-hanken font-bold text-base text-white">Stock Request Details</h3>
                          <p className="text-xs text-white/80">{selectedStockRequest.id} • {selectedStockRequest.requestedAt}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedStockRequest(null)}
                        className="text-white/80 hover:text-white transition-colors cursor-pointer p-1"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Content */}
                    <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
                      <div className="p-4 bg-[#F8F4F2] rounded-2xl border border-[#EAE3DF] space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[#817773] font-medium">Ingredient:</span>
                          <span className="font-bold text-[#1E293B] text-base">{selectedStockRequest.ingredient}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#817773] font-medium">Required Quantity:</span>
                          <span className="font-mono font-bold text-[#3C3031]">{typeof selectedStockRequest.requiredQty === 'number' ? `${selectedStockRequest.requiredQty.toFixed(1)} ${selectedStockRequest.unit || 'Kg'}` : selectedStockRequest.requiredQty}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#817773] font-medium">Current In Stock:</span>
                          <span className="font-mono text-[#817773]">{typeof selectedStockRequest.currentStock === 'number' ? `${selectedStockRequest.currentStock.toFixed(1)} ${selectedStockRequest.unit || 'Kg'}` : selectedStockRequest.currentStock}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#817773] font-medium">Priority:</span>
                          <div>{renderPriorityBadge(selectedStockRequest.priority)}</div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#817773] font-medium">Requested By:</span>
                          <span className="font-semibold text-[#3C3031]">{selectedStockRequest.requestedBy}</span>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-[#EAE3DF]/80">
                          <span className="text-[#817773] font-medium">Current Status:</span>
                          <div>{renderRequestStatusBadge(selectedStockRequest.status)}</div>
                        </div>
                      </div>

                      {selectedStockRequest.notes && (
                        <div className="p-3.5 bg-white rounded-xl border border-[#EAE3DF]">
                          <span className="text-xs font-bold text-[#817773] uppercase tracking-wider block mb-1">Notes / Instructions:</span>
                          <p className="text-xs text-[#3C3031] leading-relaxed">{selectedStockRequest.notes}</p>
                        </div>
                      )}

                      {/* Modal Action Buttons */}
                      <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setSelectedStockRequest(null)}
                          className="bg-white hover:bg-[#F8F4F2] text-[#3C3031] border border-[#D1D5DB] font-semibold text-xs py-2 px-5 rounded-xl cursor-pointer transition-colors"
                        >
                          Close
                        </button>
                        {selectedStockRequest.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() => {
                              setStockRequests(prev => prev.map(r => r.id === selectedStockRequest.id ? { ...r, status: 'Resolved' } : r));
                              setSelectedStockRequest(prev => ({ ...prev, status: 'Resolved' }));
                            }}
                            className="bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs py-2 px-5 rounded-xl cursor-pointer transition-colors shadow-xs"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* ----------------------------------------------------
              TAB 4: STAFF & SHIFT (MATCHING REFERENCE IMAGE)
             ---------------------------------------------------- */}
          {activeTab === 'staff' && (
            <div className="space-y-6 w-full min-w-0">

              {/* 1. TOP 4 STAT CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 w-full min-w-0">

                {/* Total Staff (24) */}
                <div className="bg-white rounded-2xl border border-[#EAE3DF] p-4 sm:p-5 shadow-xs flex items-center gap-4 transition-all hover:shadow-md hover:-translate-y-0.5 cursor-default select-none min-h-[96px] min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF] flex items-center justify-center text-[#B5662C] shrink-0 shadow-2xs">
                    <Users className="w-5 h-5 text-[#B5662C]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-semibold text-[#817773] truncate">Total Staff</p>
                    <h3 className="font-hanken text-2xl sm:text-3xl font-bold text-[#3C3031] mt-1 tracking-tight leading-none">
                      {staffStats.total}
                    </h3>
                  </div>
                </div>

                {/* On Duty (20) */}
                <div className="bg-[#F0FDF4] rounded-2xl border border-[#DCFCE7] p-4 sm:p-5 shadow-xs flex items-center gap-4 transition-all hover:shadow-md hover:-translate-y-0.5 cursor-default select-none min-h-[96px] min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#DCFCE7] flex items-center justify-center text-[#16A34A] shrink-0 shadow-2xs">
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-semibold text-[#15803D] truncate">On Duty</p>
                    <h3 className="font-hanken text-2xl sm:text-3xl font-bold text-[#16A34A] mt-1 tracking-tight leading-none">
                      {staffStats.onDuty}
                    </h3>
                  </div>
                </div>

                {/* On Leave (2) */}
                <div className="bg-[#EFF6FF] rounded-2xl border border-[#DBEAFE] p-4 sm:p-5 shadow-xs flex items-center gap-4 transition-all hover:shadow-md hover:-translate-y-0.5 cursor-default select-none min-h-[96px] min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#DBEAFE] flex items-center justify-center text-[#2563EB] shrink-0 shadow-2xs">
                    <PauseCircle className="w-5 h-5 text-[#2563EB]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-semibold text-[#1D4ED8] truncate">On Leave</p>
                    <h3 className="font-hanken text-2xl sm:text-3xl font-bold text-[#2563EB] mt-1 tracking-tight leading-none">
                      {staffStats.onLeave}
                    </h3>
                  </div>
                </div>

                {/* Off Duty (2) */}
                <div className="bg-[#FFF7ED] rounded-2xl border border-[#FFEDD5] p-4 sm:p-5 shadow-xs flex items-center gap-4 transition-all hover:shadow-md hover:-translate-y-0.5 cursor-default select-none min-h-[96px] min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#FFEDD5] flex items-center justify-center text-[#EA580C] shrink-0 shadow-2xs">
                    <DoorOpen className="w-5 h-5 text-[#EA580C]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-semibold text-[#C2410C] truncate">Off Duty</p>
                    <h3 className="font-hanken text-2xl sm:text-3xl font-bold text-[#EA580C] mt-1 tracking-tight leading-none">
                      {staffStats.offDuty}
                    </h3>
                  </div>
                </div>

              </div>

              {/* 2. STAFF DETAILS SECTION */}
              <div className="space-y-3 w-full min-w-0">
                {/* Controls Bar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 w-full min-w-0">
                  {/* Left Burgundy Pill: Staff Details */}
                  <div className="inline-flex items-center gap-2 bg-[#B5662C] text-white px-4 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-xs select-none self-start lg:self-auto shrink-0">
                    <Users className="w-4 h-4 shrink-0" />
                    <span>Staff Details</span>
                  </div>

                  {/* Right Filters & Search */}
                  <div ref={staffFilterRef} className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto min-w-0">
                    {/* Search Input */}
                    <div className="relative flex-1 sm:flex-initial min-w-[200px]">
                      <Search className="w-4 h-4 text-[#817773] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={staffSearch}
                        onChange={(e) => { setStaffSearch(e.target.value); setStaffCurrentPage(1); }}
                        placeholder="Search by Staff Name or Employee ID..."
                        className="pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-[#EAE3DF] rounded-xl text-[#3C3031] placeholder-[#9CA3AF] focus:outline-none focus:border-[#B5662C] w-full sm:w-60 md:w-64 shadow-2xs transition-colors"
                      />
                    </div>

                    {/* Designation Dropdown Button & Menu */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setStaffActiveDropdown(prev => prev === 'designation' ? null : 'designation')}
                        className={`bg-white border rounded-xl pl-3.5 pr-8 py-2 text-xs sm:text-sm font-semibold shadow-2xs cursor-pointer select-none transition-colors relative flex items-center gap-2 ${designationFilter !== 'All'
                          ? 'border-[#B5662C] text-[#B5662C] bg-[#FCF3EB]/40'
                          : 'border-[#EAE3DF] text-[#3C3031] hover:border-[#B5662C]'
                          }`}
                      >
                        <span>{designationFilter === 'All' ? 'Designation' : designationFilter}</span>
                        <ChevronDown className={`w-4 h-4 text-[#817773] absolute right-2.5 top-1/2 -translate-y-1/2 transition-transform duration-150 ${staffActiveDropdown === 'designation' ? 'rotate-180' : ''}`} />
                      </button>

                      {staffActiveDropdown === 'designation' && (
                        <div className="absolute left-0 top-full mt-1.5 w-full min-w-[155px] bg-white border border-[#EAE3DF] rounded-xl shadow-lg z-50 py-1.5 animate-in fade-in zoom-in-95 duration-100">
                          {['Head Chef', 'Senior Chef', 'Chef', 'Assistant Chef', 'Line Cook', 'Cleaner'].map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => {
                                setDesignationFilter(prev => prev === item ? 'All' : item);
                                setStaffCurrentPage(1);
                                setStaffActiveDropdown(null);
                              }}
                              className={`w-full text-left px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors flex items-center justify-between ${designationFilter === item
                                ? 'bg-[#FCF3EB] text-[#B5662C] font-bold'
                                : 'text-[#3C3031] hover:bg-[#F8F4F2] hover:text-[#B5662C]'
                                }`}
                            >
                              <span>{item}</span>
                              {designationFilter === item && <Check className="w-3.5 h-3.5 text-[#B5662C]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Station Dropdown Button & Menu */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setStaffActiveDropdown(prev => prev === 'station' ? null : 'station')}
                        className={`bg-white border rounded-xl pl-3.5 pr-8 py-2 text-xs sm:text-sm font-semibold shadow-2xs cursor-pointer select-none transition-colors relative flex items-center gap-2 ${stationFilter !== 'All'
                          ? 'border-[#B5662C] text-[#B5662C] bg-[#FCF3EB]/40'
                          : 'border-[#EAE3DF] text-[#3C3031] hover:border-[#B5662C]'
                          }`}
                      >
                        <span>{stationFilter === 'All' ? 'Station' : stationFilter}</span>
                        <ChevronDown className={`w-4 h-4 text-[#817773] absolute right-2.5 top-1/2 -translate-y-1/2 transition-transform duration-150 ${staffActiveDropdown === 'station' ? 'rotate-180' : ''}`} />
                      </button>

                      {staffActiveDropdown === 'station' && (
                        <div className="absolute left-0 top-full mt-1.5 w-full min-w-[210px] bg-white border border-[#EAE3DF] rounded-xl shadow-lg z-50 py-1.5 animate-in fade-in zoom-in-95 duration-100">
                          {[
                            'Starter Station',
                            'Hot Kitchen',
                            'Beverage Station',
                            'Italian Kitchen',
                            'Grill & Fry Station',
                            'Japanese Kitchen',
                            'Chinese Wok Station',
                            'Bakery & Dessert Station'
                          ].map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => {
                                setStationFilter(prev => prev === item ? 'All' : item);
                                setStaffCurrentPage(1);
                                setStaffActiveDropdown(null);
                              }}
                              className={`w-full text-left px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors flex items-center justify-between whitespace-nowrap ${stationFilter === item
                                ? 'bg-[#FCF3EB] text-[#B5662C] font-bold'
                                : 'text-[#3C3031] hover:bg-[#F8F4F2] hover:text-[#B5662C]'
                                }`}
                            >
                              <span>{item}</span>
                              {stationFilter === item && <Check className="w-3.5 h-3.5 text-[#B5662C] shrink-0" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Status Dropdown Button & Menu */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setStaffActiveDropdown(prev => prev === 'status' ? null : 'status')}
                        className={`bg-white border rounded-xl pl-3.5 pr-8 py-2 text-xs sm:text-sm font-semibold shadow-2xs cursor-pointer select-none transition-colors relative flex items-center gap-2 ${statusFilter !== 'All'
                          ? 'border-[#B5662C] text-[#B5662C] bg-[#FCF3EB]/40'
                          : 'border-[#EAE3DF] text-[#3C3031] hover:border-[#B5662C]'
                          }`}
                      >
                        <span>{statusFilter === 'All' ? 'Status' : statusFilter}</span>
                        <ChevronDown className={`w-4 h-4 text-[#817773] absolute right-2.5 top-1/2 -translate-y-1/2 transition-transform duration-150 ${staffActiveDropdown === 'status' ? 'rotate-180' : ''}`} />
                      </button>

                      {staffActiveDropdown === 'status' && (
                        <div className="absolute left-0 top-full mt-1.5 w-full min-w-[140px] bg-white border border-[#EAE3DF] rounded-xl shadow-lg z-50 py-1.5 animate-in fade-in zoom-in-95 duration-100">
                          {['On Duty', 'On Leave', 'Off Duty'].map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => {
                                setStatusFilter(prev => prev === item ? 'All' : item);
                                setStaffCurrentPage(1);
                                setStaffActiveDropdown(null);
                              }}
                              className={`w-full text-left px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors flex items-center justify-between ${statusFilter === item
                                ? 'bg-[#FCF3EB] text-[#B5662C] font-bold'
                                : 'text-[#3C3031] hover:bg-[#F8F4F2] hover:text-[#B5662C]'
                                }`}
                            >
                              <span>{item}</span>
                              {statusFilter === item && <Check className="w-3.5 h-3.5 text-[#B5662C]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Reset Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setStaffSearch('');
                        setDesignationFilter('All');
                        setStationFilter('All');
                        setStatusFilter('All');
                        setStaffCurrentPage(1);
                        setStaffActiveDropdown(null);
                      }}
                      className="inline-flex items-center gap-1.5 bg-[#B5662C] hover:bg-[#9A4A22] text-white px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                {/* Staff Details Table Container */}
                <div className="bg-white rounded-2xl border border-[#EAE3DF] shadow-xs overflow-hidden w-full min-w-0">
                  <div className="overflow-x-auto w-full">
                    <table className="w-full border-collapse text-left whitespace-nowrap">
                      {/* Dark Burgundy Header */}
                      <thead>
                        <tr className="bg-[#B5662C] text-white font-bold">
                          <th className="py-3 px-2.5 sm:px-3 font-bold text-xs sm:text-[13px] tracking-wide whitespace-nowrap">Staff Name</th>
                          <th className="py-3 px-2 sm:px-2.5 font-bold text-xs sm:text-[13px] tracking-wide whitespace-nowrap">Employee ID</th>
                          <th className="py-3 px-2.5 sm:px-3 font-bold text-xs sm:text-[13px] tracking-wide whitespace-nowrap">Contact Number</th>
                          <th className="py-3 px-2.5 sm:px-3 font-bold text-xs sm:text-[13px] tracking-wide whitespace-nowrap">Email ID</th>
                          <th className="py-3 px-2 sm:px-2.5 font-bold text-xs sm:text-[13px] tracking-wide whitespace-nowrap">Designation</th>
                          <th className="py-3 px-2 sm:px-2.5 font-bold text-xs sm:text-[13px] tracking-wide whitespace-nowrap">Assigned Station</th>
                          <th className="py-3 px-2 sm:px-2.5 font-bold text-xs sm:text-[13px] tracking-wide whitespace-nowrap">Shift Name</th>
                          <th className="py-3 px-2.5 sm:px-3 font-bold text-xs sm:text-[13px] tracking-wide whitespace-nowrap">Shift Time</th>
                          <th className="py-3 px-2.5 sm:px-3 font-bold text-xs sm:text-[13px] tracking-wide text-center whitespace-nowrap min-w-[115px]">Status</th>
                          <th className="py-3 pl-2.5 pr-6 font-bold text-xs sm:text-[13px] tracking-wide text-center whitespace-nowrap min-w-[100px]">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE3DF]/70">
                        {currentStaffItems.length === 0 ? (
                          <tr>
                            <td colSpan={10} className="py-10 text-center text-xs sm:text-[13px] font-medium text-[#817773]">
                              No staff members found matching the selected filters.
                            </td>
                          </tr>
                        ) : (
                          currentStaffItems.map((staff) => (
                            <tr key={staff.id} className="hover:bg-[#F8F4F2] transition-colors text-[#3C3031]">
                              <td className="py-3.5 px-2.5 sm:px-3 font-bold text-xs sm:text-[13px] text-[#3C3031] whitespace-nowrap">{staff.name}</td>
                              <td className="py-3.5 px-2 sm:px-2.5 font-mono font-bold text-xs sm:text-[13px] text-[#B5662C] whitespace-nowrap">
                                <span className="bg-[#EAE3DF]/50 border border-[#EAE3DF] px-2 py-0.5 rounded-full inline-block">
                                  {staff.employeeId || staff.id}
                                </span>
                              </td>
                              <td className="py-3.5 px-2.5 sm:px-3 font-semibold text-xs sm:text-[13px] text-[#3C3031] whitespace-nowrap">{staff.contact}</td>
                              <td className="py-3.5 px-2.5 sm:px-3 text-xs sm:text-[13px] font-medium text-[#B5662C] whitespace-nowrap">{staff.email}</td>
                              <td className="py-3.5 px-2 sm:px-2.5 font-bold text-xs sm:text-[13px] text-[#3C3031] whitespace-nowrap">{staff.designation}</td>
                              <td className="py-3.5 px-2 sm:px-2.5 font-semibold text-xs sm:text-[13px] text-[#B5662C] whitespace-nowrap">{staff.station}</td>
                              <td className="py-3.5 px-2 sm:px-2.5 font-semibold text-xs sm:text-[13px] text-[#3C3031] whitespace-nowrap">
                                {(() => {
                                  const rawTime = String(staff.shiftTime || '');
                                  if (rawTime.includes('|')) {
                                    const [left = '', right = ''] = rawTime.split('|');
                                    const m1 = left.match(/\(([^)]+)\)/)?.[1] || staff.shiftName;
                                    const m2 = right.match(/\(([^)]+)\)/)?.[1];
                                    return (
                                      <div className="space-y-0.5 leading-snug">
                                        <div>{m1}</div>
                                        {m2 && <div>{m2}</div>}
                                      </div>
                                    );
                                  }
                                  return staff.shiftName;
                                })()}
                              </td>
                              <td className="py-3.5 px-2.5 sm:px-3 font-medium text-xs sm:text-[13px] text-[#817773] whitespace-nowrap">
                                {String(staff.shiftTime || '').includes('|') ? (
                                  <div className="space-y-0.5 leading-snug">
                                    {String(staff.shiftTime).split('|').map((part, idx) => (
                                      <div key={idx}>{part.trim()}</div>
                                    ))}
                                  </div>
                                ) : (
                                  staff.shiftTime
                                )}
                              </td>
                              <td className="py-3.5 px-2.5 sm:px-3 text-center whitespace-nowrap min-w-[115px]">
                                {staff.status === 'On Duty' && (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16A34A] bg-[#DCFCE7]/80 border border-[#BBF7D0] px-2.5 py-1 rounded-full whitespace-nowrap">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
                                    <span>On Duty</span>
                                  </span>
                                )}
                                {staff.status === 'On Leave' && (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1 rounded-full whitespace-nowrap">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]"></span>
                                    <span>On Leave</span>
                                  </span>
                                )}
                                {staff.status === 'Off Duty' && (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B7280] bg-[#F3F4F6] border border-[#E5E7EB] px-2.5 py-1 rounded-full whitespace-nowrap">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#6B7280]"></span>
                                    <span>Off Duty</span>
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 pl-2.5 pr-6 text-center whitespace-nowrap min-w-[100px]">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStaffMember(staff)}
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#B5662C] text-[#B5662C] hover:bg-[#B5662C] hover:text-white transition-all text-xs font-bold cursor-pointer shadow-2xs"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View</span>
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Footer matching reference */}
                  <div className="px-5 py-3.5 border-t border-[#EAE3DF] flex flex-wrap items-center justify-end gap-3 text-xs sm:text-sm text-[#817773] bg-white">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setStaffCurrentPage(p => Math.max(1, p - 1))}
                        disabled={staffCurrentPage === 1}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center border border-[#EAE3DF] text-xs sm:text-sm font-bold cursor-pointer transition-colors ${staffCurrentPage === 1 ? 'opacity-40 cursor-not-allowed text-[#817773]' : 'hover:border-[#B5662C] text-[#3C3031]'
                          }`}
                      >
                        &lt;
                      </button>

                      {Array.from({ length: totalStaffPages }).map((_, idx) => {
                        const pageNum = idx + 1;
                        const isActive = pageNum === staffCurrentPage;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setStaffCurrentPage(pageNum)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs sm:text-sm font-bold transition-colors cursor-pointer ${isActive
                              ? 'bg-[#B5662C] text-white shadow-2xs'
                              : 'border border-[#EAE3DF] text-[#3C3031] hover:border-[#B5662C]'
                              }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setStaffCurrentPage(p => Math.min(totalStaffPages, p + 1))}
                        disabled={staffCurrentPage === totalStaffPages}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center border border-[#EAE3DF] text-xs sm:text-sm font-bold cursor-pointer transition-colors ${staffCurrentPage === totalStaffPages ? 'opacity-40 cursor-not-allowed text-[#817773]' : 'hover:border-[#B5662C] text-[#3C3031]'
                          }`}
                      >
                        &gt;
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. STATION ASSIGNMENT OVERVIEW SECTION */}
              <div className="space-y-3 pt-2 w-full min-w-0">
                {/* Header Burgundy Pill */}
                <div className="inline-flex items-center gap-2 bg-[#B5662C] text-white px-4 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-xs select-none">
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Station Assignment Overview</span>
                </div>

                {/* Station Table */}
                <div className="bg-white rounded-2xl border border-[#EAE3DF] shadow-xs overflow-hidden w-full min-w-0">
                  <div className="overflow-x-auto w-full">
                    <table className="w-full border-collapse text-left whitespace-nowrap">
                      {/* Dark Burgundy Header */}
                      <thead>
                        <tr className="bg-[#B5662C] text-white font-bold">
                          <th className="py-3 px-4 sm:px-6 text-center font-bold text-xs sm:text-[13px] tracking-wide">Station</th>
                          <th className="py-3 px-4 sm:px-6 text-center font-bold text-xs sm:text-[13px] tracking-wide">Assigned Work</th>
                          <th className="py-3 px-4 sm:px-6 text-center font-bold text-xs sm:text-[13px] tracking-wide">Total Staff</th>
                          <th className="py-3 px-4 sm:px-6 text-center font-bold text-xs sm:text-[13px] tracking-wide">On Duty</th>
                          <th className="py-3 pl-4 pr-6 text-center font-bold text-xs sm:text-[13px] tracking-wide">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE3DF]/70">
                        {computedStationList.map((stn) => (
                          <tr key={stn.id} className="hover:bg-[#F8F4F2] transition-colors text-[#3C3031]">
                            <td className="py-3.5 px-4 sm:px-6 text-center font-bold text-xs sm:text-[13px] text-[#3C3031]">{stn.station}</td>
                            <td className="py-3.5 px-4 sm:px-6 text-center font-semibold text-xs sm:text-[13px] text-[#3C3031]">{stn.assignedWork}</td>
                            <td className="py-3.5 px-4 sm:px-6 text-center font-bold text-xs sm:text-[13px] text-[#3C3031]">{stn.totalStaff}</td>
                            <td className="py-3.5 px-4 sm:px-6 text-center font-bold text-xs sm:text-[13px] text-[#16A34A]">{stn.onDuty}</td>
                            <td className="py-3.5 pl-4 pr-6 text-center">
                              <button
                                type="button"
                                onClick={() => setSelectedStationView(stn)}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#B5662C] text-[#B5662C] hover:bg-[#B5662C] hover:text-white transition-colors text-xs font-bold cursor-pointer shadow-2xs"
                              >
                                <Users className="w-3.5 h-3.5" />
                                <span>View Staff</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* 4. MODAL: VIEW STAFF MEMBER DETAILS */}
              {selectedStaffMember && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                  <div className="bg-white rounded-3xl border border-[#EAE3DF] shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">

                    {/* Modal Header */}
                    <div className="bg-[#B5662C] text-white px-6 py-4 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Users className="w-5 h-5 text-[#EAE3DF]" />
                        <h3 className="font-hanken font-bold text-lg sm:text-xl">
                          Staff Details - {selectedStaffMember.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedStaffMember(null)}
                        className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Modal Content */}
                    <div className="p-6 sm:p-7 space-y-5">

                      {/* Top Summary Card */}
                      <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF]">
                        <div>
                          <h4 className="font-hanken text-xl sm:text-2xl font-bold text-[#3C3031]">{selectedStaffMember.name}</h4>
                          <p className="text-sm sm:text-[15px] text-[#B5662C] font-bold mt-1">{selectedStaffMember.designation} • {selectedStaffMember.station}</p>
                          <p className="text-xs sm:text-sm font-mono text-[#817773] font-semibold mt-1 bg-white/80 px-2.5 py-0.5 rounded-full inline-block border border-[#EAE3DF]">{selectedStaffMember.employeeId || selectedStaffMember.id}</p>
                        </div>
                        <span className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold border ${selectedStaffMember.status === 'On Duty'
                          ? 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]'
                          : selectedStaffMember.status === 'On Leave'
                            ? 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]'
                            : 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]'
                          }`}>
                          ● {selectedStaffMember.status}
                        </span>
                      </div>

                      {/* Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF]">
                          <p className="text-[#817773] text-xs sm:text-sm font-medium">Contact Number</p>
                          <p className="text-[#3C3031] text-sm sm:text-base font-bold mt-1">{selectedStaffMember.contact}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF]">
                          <p className="text-[#817773] text-xs sm:text-sm font-medium">Email Address</p>
                          <p className="text-[#B5662C] text-sm sm:text-base font-bold mt-1 break-all">{selectedStaffMember.email}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF]">
                          <p className="text-[#817773] text-xs sm:text-sm font-medium">Shift Schedule</p>
                          {String(selectedStaffMember.shiftTime || '').includes('|') ? (
                            <div className="text-[#3C3031] text-sm sm:text-base font-bold mt-1 space-y-0.5">
                              {String(selectedStaffMember.shiftTime).split('|').map((part, idx) => (
                                <div key={idx}>{part.trim()}</div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[#3C3031] text-sm sm:text-base font-bold mt-1">{selectedStaffMember.shiftName} ({selectedStaffMember.shiftTime})</p>
                          )}
                        </div>
                        <div className="p-4 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF]">
                          <p className="text-[#817773] text-xs sm:text-sm font-medium">Assigned Station</p>
                          <p className="text-[#3C3031] text-sm sm:text-base font-bold mt-1">{selectedStaffMember.station}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF]">
                          <p className="text-[#817773] text-xs sm:text-sm font-medium">Culinary Specialty</p>
                          <p className="text-[#3C3031] text-sm sm:text-base font-bold mt-1">{selectedStaffMember.specialty}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF]">
                          <p className="text-[#817773] text-xs sm:text-sm font-medium">Experience & Tenancy</p>
                          <p className="text-[#3C3031] text-sm sm:text-base font-bold mt-1">{selectedStaffMember.experience} (Joined {selectedStaffMember.joiningDate})</p>
                        </div>
                      </div>

                      {/* Modal Footer */}
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedStaffMember(null)}
                          className="px-6 py-2.5 rounded-xl bg-[#B5662C] text-white text-sm sm:text-base font-bold hover:bg-[#9A4A22] transition-colors cursor-pointer shadow-xs"
                        >
                          Close Details
                        </button>
                      </div>

                    </div>
                  </div>
                </div>
              )}

              {/* 5. MODAL: VIEW STATION STAFF BRIGADE (EXACT MATCH TO REFERENCE IMAGE 1 & 2) */}
              {selectedStationView && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                  <div className="bg-white rounded-3xl border border-[#EAE3DF] shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in duration-200">

                    {/* Header: Dark Burgundy (#B5662C) */}
                    <div className="bg-[#B5662C] text-white px-6 py-4 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Building2 className="w-5 h-5 text-[#EAE3DF]" />
                        <h3 className="font-hanken font-bold text-base sm:text-lg">
                          {selectedStationView.station} — Assigned Brigade
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedStationView(null)}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Content */}
                    <div className="p-6 space-y-4">

                      {/* Station Info Banner (Matching Image 2) */}
                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F8F4F2] border border-[#EAE3DF]">
                        <div>
                          <p className="text-xs text-[#817773] font-medium">Assigned Section</p>
                          <h4 className="font-hanken text-lg font-bold text-[#3C3031]">{selectedStationView.assignedWork}</h4>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[#FDE8EC] text-[#B5662C] border border-[#FCD2D9]">
                            Total: {selectedStationView.totalStaff} Staff
                          </span>
                          <span className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                            On Duty: {selectedStationView.onDuty}
                          </span>
                        </div>
                      </div>

                      {/* Station Staff List Table matching Image 1 exactly */}
                      <div className="border border-[#EAE3DF] rounded-2xl overflow-hidden shadow-2xs">
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs sm:text-[13px] text-left whitespace-nowrap border-collapse">
                            {/* Burgundy Header with Diamond Sort Indicators */}
                            <thead>
                              <tr className="bg-[#B5662C] text-white font-bold text-xs sm:text-[13px]">
                                <th className="py-3 px-4">
                                  <div className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                    <span>Staff Name</span>
                                    <span className="text-[10px] opacity-75">❖</span>
                                  </div>
                                </th>
                                <th className="py-3 px-4">
                                  <div className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                    <span>Employee ID</span>
                                    <span className="text-[10px] opacity-75">❖</span>
                                  </div>
                                </th>
                                <th className="py-3 px-4">
                                  <div className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                    <span>Contact Number</span>
                                    <span className="text-[10px] opacity-75">❖</span>
                                  </div>
                                </th>
                                <th className="py-3 px-4">
                                  <div className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                    <span>Email ID</span>
                                    <span className="text-[10px] opacity-75">❖</span>
                                  </div>
                                </th>
                                <th className="py-3 px-4">
                                  <div className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                    <span>Designation</span>
                                    <span className="text-[10px] opacity-75">❖</span>
                                  </div>
                                </th>
                                <th className="py-3 px-4">
                                  <div className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                    <span>Shift</span>
                                    <span className="text-[10px] opacity-75">❖</span>
                                  </div>
                                </th>
                                <th className="py-3 px-4">
                                  <div className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                    <span>Status</span>
                                    <span className="text-[10px] opacity-75">❖</span>
                                  </div>
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EAE3DF]/70">
                              {(selectedStationView.members || STATION_BRIGADES[selectedStationView.stationKey] || []).map((member) => (
                                <tr key={member.id} className="hover:bg-[#F8F4F2] transition-colors">
                                  <td className="py-3 px-4 font-semibold text-[#3C3031]">{member.name}</td>
                                  <td className="py-3 px-4 font-medium text-[#3C3031] font-mono">{member.employeeId || member.id}</td>
                                  <td className="py-3 px-4 font-medium text-[#3C3031]">{member.contact}</td>
                                  <td className="py-3 px-4 text-[#1D4ED8] font-medium">{member.email}</td>
                                  <td className="py-3 px-4 text-[#3C3031] font-medium">{member.designation}</td>
                                  <td className="py-3 px-4 text-[#3C3031] whitespace-nowrap">
                                    {(() => {
                                      const rawTime = String(member.shiftTime || '');
                                      if (rawTime.includes('|')) {
                                        const [left = '', right = ''] = rawTime.split('|');
                                        const s1 = left.match(/\(([^)]+)\)/)?.[1] || member.shift || member.shiftName || 'Morning';
                                        const s2 = right.match(/\(([^)]+)\)/)?.[1];
                                        return (
                                          <div className="space-y-0.5 leading-snug">
                                            <div>{s1}(Tue-Fri)</div>
                                            {s2 && <div>{s2}(Sat-Sun)</div>}
                                          </div>
                                        );
                                      }
                                      return member.shift || member.shiftName;
                                    })()}
                                  </td>
                                  <td className="py-3 px-4">
                                    {member.status === 'On Duty' && (
                                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]">
                                        <span className="w-2 h-2 rounded-full bg-[#16A34A]"></span>
                                        <span>On Duty</span>
                                      </span>
                                    )}
                                    {member.status === 'On Leave' && (
                                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                                        <span className="w-2 h-2 rounded-full bg-[#2563EB]"></span>
                                        <span>On Leave</span>
                                      </span>
                                    )}
                                    {member.status === 'Off Duty' && (
                                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3F4F6] text-[#6B7280]">
                                        <span className="w-2 h-2 rounded-full bg-[#6B7280]"></span>
                                        <span>Off Duty</span>
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Modal Footer (Close Button matching Image 2) */}
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedStationView(null)}
                          className="px-6 py-2 rounded-xl bg-[#B5662C] text-white text-xs font-semibold hover:bg-[#9A4A22] transition-colors cursor-pointer shadow-xs"
                        >
                          Close
                        </button>
                      </div>

                    </div>
                  </div>
                </div>
              )}

            </div>
          )}


          {/* ----------------------------------------------------
              TAB 5: KITCHEN REPORTS & ANALYTICS
              Daily, Weekly, Monthly Preparation Time, Delays, Wastage,
              Ingredient Consumption & Station Performance
             ---------------------------------------------------- */}
          {activeTab === 'reports' && (
            <div className="space-y-6 w-full min-w-0">

              {/* Success Notification Alert */}
              {reportSuccessAlert && (
                <div className="bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] px-5 py-3.5 rounded-2xl flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
                    <span className="font-semibold text-xs sm:text-sm">{reportSuccessAlert}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportSuccessAlert('')}
                    className="text-[#16A34A] hover:text-[#14532D] p-1 rounded-lg hover:bg-[#BBF7D0]/50 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* TOP BANNER CARD: Title on LHS, All Action Controls on RHS in a single clean row */}
              <div className="bg-white rounded-2xl border border-[#EAE3DF] p-5 sm:p-6 shadow-xs flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FCF3EB] border border-[#EAE3DF] flex items-center justify-center text-[#B5662C] shadow-2xs shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-hanken text-lg sm:text-xl font-bold text-[#3C3031] leading-tight">
                      Kitchen Operations Reports & Analytics
                    </h2>
                    <p className="text-xs text-[#817773] mt-0.5">
                      Consolidated audit reports for prep speed, delays, food wastage, consumption & station performance.
                    </p>
                  </div>
                </div>

                {/* Right Hand Side (RHS) Controls Row */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-start xl:justify-end gap-2.5 w-full xl:w-auto shrink-0">
                  {/* Frequency Filter Pills */}
                  <div className="bg-[#F8F4F2] p-1 rounded-xl border border-[#EAE3DF] flex items-center gap-1 text-xs font-semibold select-none shrink-0">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'daily', label: 'Daily' },
                      { id: 'weekly', label: 'Weekly' },
                      { id: 'monthly', label: 'Monthly' }
                    ].map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setReportFrequencyFilter(tab.id);
                          setReportTablePage(1);
                        }}
                        className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer font-bold ${reportFrequencyFilter === tab.id
                          ? 'bg-[#B5662C] text-white shadow-xs'
                          : 'text-[#817773] hover:text-[#3C3031] hover:bg-white/60'
                          }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Create Kitchen Report Button */}
                  <button
                    type="button"
                    onClick={() => setManualReportModalOpen(true)}
                    className="bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer select-none shrink-0"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Create Report</span>
                  </button>
                </div>
              </div>

              {/* THE ONE CONSOLIDATED TABLE CARD */}
              <div className="bg-white rounded-2xl border border-[#EAE3DF] shadow-xs overflow-hidden">

                {/* Table Header Banner in Burnt Orange / Burgundy */}
                <div className="bg-[#B5662C] text-white px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <FileSpreadsheet className="w-5 h-5 text-white shrink-0" />
                    <div>
                      <h3 className="font-hanken font-bold text-base tracking-wide text-white">
                        Kitchen Operations Audit Reports ({reportFrequencyFilter.toUpperCase()})
                      </h3>
                      <p className="text-xs text-white/80">
                        Showing {filteredReportsList.length} consolidated reports. Click 'View' for complete audit details.
                      </p>
                    </div>
                  </div>

                  {/* Search Input & Download PDF on RHS */}
                  <div className="flex items-center gap-2.5 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C8285]" />
                      <input
                        type="text"
                        value={reportSearchQuery}
                        onChange={(e) => {
                          setReportSearchQuery(e.target.value);
                          setReportTablePage(1);
                        }}
                        placeholder="Search report, chef, station..."
                        className="w-full bg-white text-[#3C3031] rounded-full pl-9 pr-4 py-1.5 text-xs placeholder-[#8C8285] focus:outline-none focus:ring-2 focus:ring-[#D94B68] shadow-inner"
                      />
                      {reportSearchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setReportSearchQuery('');
                            setReportTablePage(1);
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Download PDF Button on RHS of Search Bar - Exports ALL reports across multiple pages in one PDF */}
                    <button
                      type="button"
                      onClick={() => exportKitchenReportsToPDF('all', savedReports)}
                      className="bg-white hover:bg-[#F8F4F2] text-[#B5662C] hover:text-[#9A4A22] font-bold text-xs px-3.5 py-1.5 rounded-full transition-all shadow-xs flex items-center gap-1.5 cursor-pointer select-none shrink-0 border border-white/40"
                      title="Download all kitchen reports in one multi-page PDF"
                    >
                      <Download className="w-4 h-4 stroke-[2.5] text-[#B5662C]" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>

                {/* Clean, Neat, Properly Formatted Table with Limited Information */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[1050px]">
                    <thead>
                      <tr className="border-b border-[#EAE3DF] bg-[#FAF7F5] text-xs font-bold text-[#817773] select-none">
                        <th className="py-3.5 px-5 whitespace-nowrap">Report ID</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Report Title</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Frequency</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Date & Shift</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Prep Time</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Delayed Orders</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Food Wastage</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Consumption</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Station Score</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Audited By</th>
                        <th className="py-3.5 px-5 text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-xs sm:text-sm">
                      {currentReportsPageItems.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="py-12 text-center text-xs text-[#817773]">
                            <FileSpreadsheet className="w-8 h-8 text-[#B5662C]/40 mx-auto mb-2" />
                            <p className="font-semibold text-sm text-[#3C3031]">No reports found</p>
                            <p className="mt-1">Click "+ Create Report" to log a new kitchen operations audit.</p>
                          </td>
                        </tr>
                      ) : (
                        currentReportsPageItems.map((rpt) => (
                          <tr key={rpt.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                            {/* 1. Report ID */}
                            <td className="py-3.5 px-5 whitespace-nowrap">
                              <span className="font-mono text-xs font-bold bg-[#F1F5F9] text-[#334155] border border-[#E2E8F0] px-2 py-1 rounded-md">
                                {rpt.id}
                              </span>
                            </td>

                            {/* 2. Report Title */}
                            <td className="py-3.5 px-4">
                              <span className="font-bold text-sm text-[#1E293B] block max-w-[220px] truncate" title={rpt.title}>
                                {rpt.title}
                              </span>
                            </td>

                            {/* 3. Frequency */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${rpt.frequency === 'Daily'
                                ? 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]'
                                : rpt.frequency === 'Weekly'
                                  ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#DBEAFE]'
                                  : 'bg-[#F3E8FF] text-[#7E22CE] border border-[#E9D5FF]'
                                }`}>
                                {rpt.frequency}
                              </span>
                            </td>

                            {/* 4. Date & Shift */}
                            <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#3C3031]">
                              <span className="font-medium">{rpt.date}</span>
                              <span className="text-[#817773] ml-1.5">• {rpt.shift || 'Full Day'}</span>
                            </td>

                            {/* 5. Prep Time */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="font-bold text-[#3C3031] text-xs sm:text-sm">
                                {rpt.avgPrepTime}
                              </span>
                            </td>

                            {/* 6. Delayed Orders */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {parseInt(rpt.delayedOrders, 10) > 0 ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>{rpt.delayedOrders} Orders</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                  <span>0 Delays</span>
                                </span>
                              )}
                            </td>

                            {/* 7. Food Wastage */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="font-bold text-[#E11D48] text-xs sm:text-sm">
                                {rpt.totalWastage}
                              </span>
                            </td>

                            {/* 8. Consumption */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="font-bold text-[#1E40AF] text-xs sm:text-sm">
                                {rpt.consumption}
                              </span>
                            </td>

                            {/* 9. Station Score */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>{rpt.stationScore}</span>
                              </span>
                            </td>

                            {/* 10. Audited By */}
                            <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-[#3C3031]">
                              {rpt.createdBy}
                            </td>

                            {/* 11. Actions */}
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedReportView(rpt)}
                                  className="text-[#B5662C] hover:text-white border border-[#B5662C] hover:bg-[#B5662C] text-xs font-bold px-3 py-1 rounded-lg transition-colors cursor-pointer shadow-2xs"
                                  title="View complete report audit summary"
                                >
                                  View
                                </button>
                                <button
                                  type="button"
                                  onClick={() => exportKitchenReportsToPDF(rpt.frequency.toLowerCase(), [rpt])}
                                  className="bg-[#B5662C] hover:bg-[#9A4A22] text-white text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                  title="Download this report as PDF"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>PDF</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="p-4 border-t border-[#EAE3DF] flex flex-col sm:flex-row items-center justify-end gap-3 text-xs text-[#817773] select-none">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={reportTablePage === 1}
                      onClick={() => setReportTablePage(prev => Math.max(1, prev - 1))}
                      className="w-7 h-7 rounded-md border border-[#EAE3DF] bg-white flex items-center justify-center text-[#3C3031] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8F4F2] transition-colors"
                    >
                      ‹
                    </button>
                    {Array.from({ length: totalReportPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setReportTablePage(page)}
                        className={`w-7 h-7 rounded-md text-xs font-semibold transition-colors ${reportTablePage === page
                          ? 'bg-[#B5662C] text-white font-bold'
                          : 'border border-[#EAE3DF] bg-white text-[#3C3031] hover:bg-[#F8F4F2]'
                          }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={reportTablePage === totalReportPages}
                      onClick={() => setReportTablePage(prev => Math.min(totalReportPages, prev + 1))}
                      className="w-7 h-7 rounded-md border border-[#EAE3DF] bg-white flex items-center justify-center text-[#3C3031] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8F4F2] transition-colors"
                    >
                      ›
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

        </main>
      </div>

      {/* ========================================================
          MODAL 1: VIEW ORDER DETAILS (FROM LIVE ORDERS TABLE)
         ======================================================== */}
      {selectedOrderModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedOrderModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full border border-[#EAE3DF] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#B5662C] px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5 font-hanken text-lg font-bold tracking-wide">
                <ClocheIcon className="w-5 h-5 text-white" />
                <span>Order Details — {selectedOrderModal.id}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderModal(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">

              {/* Order Info Summary */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F8F4F2] border border-[#EAE3DF] text-xs">
                <div>
                  <span className="text-[#817773]">Table Number:</span>
                  <p className="font-bold text-sm text-[#3C3031] mt-0.5">Table {selectedOrderModal.tableNo}</p>
                </div>
                <div>
                  <span className="text-[#817773]">Order Time:</span>
                  <p className="font-bold text-sm text-[#3C3031] mt-0.5">{selectedOrderModal.time}</p>
                </div>
                <div>
                  <span className="text-[#817773]">Source:</span>
                  <p className="font-semibold text-[#3C3031] mt-0.5">{selectedOrderModal.source}</p>
                </div>
                <div>
                  <span className="text-[#817773]">Assigned Waiter:</span>
                  <p className="font-semibold text-[#3C3031] mt-0.5">{selectedOrderModal.waiter}</p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-[#B5662C] uppercase tracking-wider">
                  Ordered Dishes & Special Notes:
                </h4>
                <ul className="divide-y divide-[#EAE3DF] border border-[#EAE3DF] rounded-xl overflow-hidden">
                  {selectedOrderModal.items.map((it, idx) => (
                    <li key={idx} className="p-3 bg-white flex flex-col justify-between text-xs sm:text-sm">
                      <div className="flex justify-between font-bold text-[#3C3031]">
                        <span>{it.qty} × {it.name}</span>
                        <span className="text-xs font-semibold text-[#B5662C]">{it.station || 'Main Kitchen'}</span>
                      </div>
                      {it.notes && (
                        <p className="text-xs text-[#C2410C] font-semibold mt-1 bg-[#FFEDD5]/60 p-1.5 rounded-md border border-[#FED7AA]">
                          Note: {it.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action Buttons to update status */}
              <div className="pt-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[#817773]">Current Status:</span>
                  {renderOrderStatusBadge(selectedOrderModal.status)}
                </div>

                <div className="flex gap-2">
                  {selectedOrderModal.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateOrderStatus(selectedOrderModal.id, 'Preparing')}
                      className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      Start Cooking
                    </button>
                  )}
                  {selectedOrderModal.status === 'Preparing' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateOrderStatus(selectedOrderModal.id, 'Ready')}
                      className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      Mark Ready at Pass
                    </button>
                  )}
                  {selectedOrderModal.status === 'High' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateOrderStatus(selectedOrderModal.id, 'Preparing')}
                      className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      Rush Priority Cooking
                    </button>
                  )}
                  {selectedOrderModal.status === 'Ready' && (
                    <span className="text-xs font-bold text-emerald-800 bg-[#DCFCE7] px-3 py-1.5 rounded-xl border border-[#BBF7D0]">
                      Ready for Table Delivery
                    </span>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          KITCHEN PERFORMANCE MODALS (ACTION PERFORMING)
         ======================================================== */}

      {/* 1. MODAL: TOTAL COMPLETED ORDERS LOG */}
      {activePerformanceModal === 'completed' && (
        <div
          className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setActivePerformanceModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full border border-[#EAE3DF] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#B5662C] px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#EAE3DF]" />
                <div>
                  <h3 className="font-hanken font-bold text-base sm:text-lg">
                    Total Completed Orders — Service Log
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Real-time tracking of orders prepared and delivered today
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePerformanceModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              {/* Top 3 Stat Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] text-center">
                  <p className="text-xs text-[#15803D] font-semibold">Total Completed</p>
                  <h4 className="font-hanken text-2xl font-bold text-[#16A34A] mt-0.5">{completedOrdersCount}</h4>
                  <span className="text-[10px] text-[#15803D] font-medium">100% Chef Verified</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] text-center">
                  <p className="text-xs text-[#1D4ED8] font-semibold">On-Time Orders</p>
                  <h4 className="font-hanken text-2xl font-bold text-[#2563EB] mt-0.5">{onTimeRatePercent}%</h4>
                  <span className="text-[10px] text-[#1D4ED8] font-medium">SLA Target &gt; 90%</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FFF7ED] border border-[#FFEDD5] text-center">
                  <p className="text-xs text-[#C2410C] font-semibold">Avg. Prep Speed</p>
                  <h4 className="font-hanken text-2xl font-bold text-[#EA580C] mt-0.5">{avgPrepTimeMinutes} min</h4>
                  <span className="text-[10px] text-[#C2410C] font-medium">⚡ 4 min faster</span>
                </div>
              </div>

              {/* Action Simulation: Complete Next Live Order */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8F4F2] border border-[#EAE3DF]">
                <div className="text-xs">
                  <span className="font-bold text-[#3C3031]">Live Action Test:</span>{' '}
                  <span className="text-[#817773]">Simulate completing a live order to see counters update</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const sampleId = `ORD-${Math.floor(1030 + Math.random() * 50)}`;
                    const sampleTable = `T0${Math.floor(1 + Math.random() * 9)}`;
                    setCompletedOrdersCount(prev => prev + 1);
                    setCompletedOrdersLog(prev => [
                      {
                        id: sampleId,
                        table: sampleTable,
                        items: Math.floor(2 + Math.random() * 4),
                        waiter: 'Chef Rahul',
                        completedAt: 'Just now',
                        prepTime: `${Math.floor(6 + Math.random() * 4)} min`,
                        onTime: true,
                        station: 'Main Course'
                      },
                      ...prev
                    ]);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition-all shadow-xs cursor-pointer select-none"
                >
                  + Complete Order (+1)
                </button>
              </div>

              {/* Completed Orders Table */}
              <div className="border border-[#EAE3DF] rounded-2xl overflow-hidden shadow-2xs">
                <div className="overflow-x-auto max-h-64">
                  <table className="w-full text-xs text-left whitespace-nowrap border-collapse">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#B5662C] text-white font-bold">
                        <th className="py-2.5 px-3.5">Order ID</th>
                        <th className="py-2.5 px-3">Table</th>
                        <th className="py-2.5 px-3">Dishes</th>
                        <th className="py-2.5 px-3">Station</th>
                        <th className="py-2.5 px-3">Completed At</th>
                        <th className="py-2.5 px-3">Prep Time</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE3DF]/70">
                      {completedOrdersLog.map((ord, idx) => (
                        <tr key={idx} className="hover:bg-[#F8F4F2] transition-colors">
                          <td className="py-2.5 px-3.5 font-bold text-[#3C3031]">{ord.id}</td>
                          <td className="py-2.5 px-3 font-semibold text-[#B5662C]">{ord.table}</td>
                          <td className="py-2.5 px-3 text-[#3C3031]">{ord.items} items</td>
                          <td className="py-2.5 px-3 text-[#817773]">{ord.station}</td>
                          <td className="py-2.5 px-3 text-[#817773]">{ord.completedAt}</td>
                          <td className="py-2.5 px-3 font-semibold text-[#3C3031]">{ord.prepTime}</td>
                          <td className="py-2.5 px-3 text-center">
                            {ord.onTime ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                                ● On-Time
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                                ● Delayed
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActivePerformanceModal(null)}
                  className="px-5 py-2 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                >
                  Close Log
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. MODAL: ON-TIME ORDER COMPLETION RATE ANALYTICS */}
      {activePerformanceModal === 'onTime' && (
        <div
          className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setActivePerformanceModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full border border-[#EAE3DF] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#B5662C] px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <BarChart2 className="w-5 h-5 text-[#EAE3DF]" />
                <div>
                  <h3 className="font-hanken font-bold text-base sm:text-lg">
                    On-Time Order Completion Rate — SLA Report
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Comprehensive compliance against kitchen service delivery targets
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePerformanceModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              {/* Main Progress Metric */}
              <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] space-y-2">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs font-semibold text-[#15803D]">On-Time Order Completion Rate</p>
                    <h4 className="font-hanken text-3xl font-bold text-[#16A34A] mt-0.5">{onTimeRatePercent}%</h4>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                    SLA Grade: A+
                  </span>
                </div>
                <div className="w-full bg-[#BBF7D0]/60 rounded-full h-2.5 overflow-hidden">
                  <div className="bg-[#16A34A] h-full rounded-full transition-all duration-500" style={{ width: `${onTimeRatePercent}%` }}></div>
                </div>
                <div className="flex justify-between text-[11px] text-[#15803D] font-medium pt-0.5">
                  <span>Current: {onTimeRatePercent}%</span>
                  <span>Minimum Target SLA: 90%</span>
                </div>
              </div>

              {/* Order Count Breakdown */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F8F4F2] border border-[#EAE3DF]">
                  <p className="text-[#817773] font-medium">On-Time Orders</p>
                  <p className="text-xl font-bold text-[#16A34A] mt-1">98 Orders</p>
                  <p className="text-[11px] text-[#817773] mt-0.5">Delivered within SLA (&lt; 12 min)</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F4F2] border border-[#EAE3DF]">
                  <p className="text-[#817773] font-medium">Delayed Orders</p>
                  <p className="text-xl font-bold text-[#DC2626] mt-1">4 Orders</p>
                  <p className="text-[11px] text-[#817773] mt-0.5">Exceeded SLA threshold (&gt; 12 min)</p>
                </div>
              </div>

              {/* Delay Analysis */}
              <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs space-y-1.5 text-[#92400E]">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                  <span>Delay Root Cause Analysis (4 Orders)</span>
                </p>
                <p className="text-[11px] pl-5">• 2 Orders: Special customer allergy / VIP custom preparation requirement.</p>
                <p className="text-[11px] pl-5">• 2 Orders: High volume surge during 01:15 PM lunch rush.</p>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActivePerformanceModal(null)}
                  className="px-5 py-2 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                >
                  Close SLA Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. MODAL: KITCHEN EFFICIENCY OVERVIEW (94%) */}
      {activePerformanceModal === 'efficiency' && (
        <div
          className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setActivePerformanceModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full border border-[#EAE3DF] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#B5662C] px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-[#EAE3DF]" />
                <div>
                  <h3 className="font-hanken font-bold text-base sm:text-lg">
                    Kitchen Efficiency Index — 94%
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Comprehensive operational score for Aura Dining Kitchen
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePerformanceModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] text-center">
                  <p className="text-xs font-semibold text-[#15803D]">Total Completed</p>
                  <h4 className="font-hanken text-xl font-bold text-[#16A34A] mt-0.5">{completedOrdersCount} Orders</h4>
                </div>
                <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] text-center">
                  <p className="text-xs font-semibold text-[#15803D]">On-Time Rate</p>
                  <h4 className="font-hanken text-xl font-bold text-[#16A34A] mt-0.5">{onTimeRatePercent}%</h4>
                </div>
                <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] text-center">
                  <p className="text-xs font-semibold text-[#15803D]">Average Prep Time</p>
                  <h4 className="font-hanken text-xl font-bold text-[#16A34A] mt-0.5">{avgPrepTimeMinutes} min</h4>
                </div>
                <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] text-center">
                  <p className="text-xs font-semibold text-[#15803D]">Active Stations</p>
                  <h4 className="font-hanken text-xl font-bold text-[#16A34A] mt-0.5">4 Stations</h4>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8F4F2] border border-[#EAE3DF] text-xs text-[#817773] space-y-1">
                <p className="font-bold text-[#3C3031]">Kitchen Health Status: Optimal</p>
                <p>All cook stations are synchronized with zero bottlenecks. Order pass handoffs are functioning at peak efficiency.</p>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActivePerformanceModal(null)}
                  className="px-5 py-2 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                >
                  Close Overview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 2: QUICK ALERT INTERACTIVE ACTIONS MODAL (4 CATEGORIES)
         ======================================================== */}
      {activeAlertItem && (() => {
        const alt = activeAlertItem;
        const isResolved = alt.status.includes('Resolved');

        return (
          <div
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
            onClick={() => {
              setActiveAlertItem(null);
              setAlertActionNotification(null);
            }}
          >
            <div
              className="bg-white rounded-3xl max-w-lg w-full border border-[#EAE3DF] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-[#B5662C] text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center text-white shrink-0">
                    {alt.category === 'expiry' && <Clock className="w-4.5 h-4.5 text-white" />}
                    {alt.category === 'quality' && <ShieldAlert className="w-4.5 h-4.5 text-white" />}
                    {alt.category === 'equipment' && <Wrench className="w-4.5 h-4.5 text-white" />}
                    {alt.category === 'critical-stock' && <Boxes className="w-4.5 h-4.5 text-white" />}
                  </div>
                  <div>
                    <h3 className="font-hanken text-base sm:text-lg font-bold text-white tracking-wide">
                      {alt.title}
                    </h3>
                    <p className="text-[11px] text-white/80">
                      Quick Alert Operational Action & Status
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveAlertItem(null);
                    setAlertActionNotification(null);
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 sm:p-6 space-y-4">

                {alertActionNotification ? (
                  <div className="p-6 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] text-center space-y-2.5 animate-in zoom-in-95 duration-150">
                    <div className="w-12 h-12 rounded-full bg-[#16A34A] text-white flex items-center justify-center mx-auto shadow-xs">
                      <Check className="w-6 h-6 stroke-[3]" />
                    </div>
                    <p className="font-bold text-[#15803D] text-base">
                      {alertActionNotification.title}
                    </p>
                    <p className="text-xs text-[#166534]">
                      {alertActionNotification.message}
                    </p>
                    <div className="pt-2">
                      <span className="text-[11px] font-semibold text-[#15803D] bg-white/80 px-3 py-1 rounded-full border border-[#BBF7D0]">
                        ✓ Alert Status Updated Successfully
                      </span>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Status Ribbon */}
                    <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8F4F2] border border-[#EAE3DF]">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#817773] font-medium">Alert Status:</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isResolved
                          ? 'bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]'
                          : alt.category === 'equipment' || alt.category === 'critical-stock'
                            ? 'bg-[#FDE8EC] text-[#DC2626] border border-[#FECDD3]'
                            : 'bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]'
                          }`}>
                          {alt.status}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#817773] font-semibold">Priority: High</span>
                    </div>

                    {/* Specific Details Cards by Category */}
                    {alt.category === 'expiry' && (
                      <div className="bg-[#FFFBFB] border border-[#EAE3DF] rounded-2xl p-4 space-y-2.5 text-xs sm:text-[13px]">
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Expiring Item:</span>
                          <span className="font-bold text-[#3C3031]">{alt.item}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Batch Number:</span>
                          <span className="font-mono font-bold text-[#B5662C]">{alt.batchNo}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Available Quantity:</span>
                          <span className="font-bold text-[#3C3031]">{alt.qty}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Expiry Deadline:</span>
                          <span className="font-bold text-red-600 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {alt.expiryTime}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Storage Location:</span>
                          <span className="font-semibold text-[#3C3031]">{alt.storage}</span>
                        </div>
                        <div className="pt-2 border-t border-[#EAE3DF]/80">
                          <span className="text-[11px] font-semibold text-[#817773] block mb-1">Affected Menu Recipes:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {alt.affectedDishes.map((dish, i) => (
                              <span key={i} className="text-[11px] font-bold bg-[#F8F4F2] border border-[#EAE3DF] text-[#3C3031] px-2 py-0.5 rounded-lg">
                                {dish}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {alt.category === 'quality' && (
                      <div className="bg-[#FFFBFB] border border-[#EAE3DF] rounded-2xl p-4 space-y-2.5 text-xs sm:text-[13px]">
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Flagged Item:</span>
                          <span className="font-bold text-[#3C3031]">{alt.item}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Batch / Vendor:</span>
                          <span className="font-semibold text-[#3C3031]">{alt.vendor}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Quantity Affected:</span>
                          <span className="font-bold text-[#DC2626]">{alt.qty}</span>
                        </div>
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-[#817773] font-medium shrink-0">Quality Defect:</span>
                          <span className="font-semibold text-right text-[#991B1B]">{alt.defectReason}</span>
                        </div>
                        <div className="pt-2 border-t border-[#EAE3DF]/80">
                          <span className="text-[11px] font-semibold text-[#817773] block mb-1">Affected Stations & Dishes:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {alt.affectedDishes.map((dish, i) => (
                              <span key={i} className="text-[11px] font-bold bg-[#F8F4F2] border border-[#EAE3DF] text-[#3C3031] px-2 py-0.5 rounded-lg">
                                {dish}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {alt.category === 'equipment' && (
                      <div className="bg-[#FFFBFB] border border-[#EAE3DF] rounded-2xl p-4 space-y-2.5 text-xs sm:text-[13px]">
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Appliance:</span>
                          <span className="font-bold text-[#3C3031]">{alt.item}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Equipment ID & Station:</span>
                          <span className="font-bold text-[#7E22CE]">{alt.equipmentId} ({alt.station})</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Diagnostic Error Code:</span>
                          <span className="font-mono font-bold text-[#DC2626] bg-red-50 px-2 py-0.5 rounded border border-red-200">
                            {alt.faultCode}
                          </span>
                        </div>
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-[#817773] font-medium shrink-0">Operational Impact:</span>
                          <span className="font-semibold text-right text-[#3C3031]">{alt.impact}</span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] pt-1">
                          <span className="text-[#817773] font-medium">Service Contractor:</span>
                          <span className="font-semibold text-[#B5662C]">{alt.technicianContact}</span>
                        </div>
                      </div>
                    )}

                    {alt.category === 'critical-stock' && (
                      <div className="bg-[#FFFBFB] border border-[#EAE3DF] rounded-2xl p-4 space-y-2.5 text-xs sm:text-[13px]">
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Critical Stock Items:</span>
                          <span className="font-bold text-[#3C3031]">{alt.item}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Current Reserve vs Min:</span>
                          <span className="font-bold text-[#DC2626]">{alt.qty}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[#817773] font-medium">Exhaustion Clock:</span>
                          <span className="font-bold text-[#DC2626] flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {alt.runoutEstimate}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-[#EAE3DF]/80">
                          <span className="text-[11px] font-semibold text-[#817773] block mb-1">Impacted High-Velocity Dishes:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {alt.affectedDishes.map((dish, i) => (
                              <span key={i} className="text-[11px] font-bold bg-[#F8F4F2] border border-[#EAE3DF] text-[#3C3031] px-2 py-0.5 rounded-lg">
                                {dish}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Action Selector Header */}
                    <div className="relative my-3 flex items-center justify-center">
                      <div className="w-full border-t border-[#EAE3DF]"></div>
                      <span className="absolute bg-[#FDF2F3] text-[#B5662C] text-[10px] sm:text-[11px] font-bold px-3 py-0.5 rounded-full border border-[#FCE7E8] tracking-wider uppercase">
                        PERFORM OPERATIONAL ACTION
                      </span>
                    </div>

                    {/* Interactive Action Buttons per Category */}
                    <div className="space-y-2.5">
                      {alt.category === 'expiry' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'prioritize',
                              'Fast-Tracked to Prep',
                              'Batch BAT-EXP-8842 prioritized for afternoon sauce prep. Cook line notified!'
                            )}
                            className="w-full p-3 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] border border-[#F59E0B]/40 font-bold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-2xs group"
                          >
                            <span className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-[#D97706]" />
                              <span>1. Prioritize in Today's Prep (Fast-Track)</span>
                            </span>
                            <span className="text-[11px] text-[#B45309] font-semibold group-hover:translate-x-0.5 transition-transform">Execute &rarr;</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'waste',
                              'Logged as Waste & Disposed',
                              '4.5 Litres logged as kitchen spoilage. Kitchen Inventory & Admin notified.'
                            )}
                            className="w-full p-3 rounded-xl bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 font-semibold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-2xs group"
                          >
                            <span className="flex items-center gap-2">
                              <XCircle className="w-4 h-4 text-stone-500" />
                              <span>2. Log Waste & Safely Dispose (4.5L)</span>
                            </span>
                            <span className="text-[11px] text-stone-500 font-semibold group-hover:translate-x-0.5 transition-transform">Execute &rarr;</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'requisition',
                              'Replacement Requisition Sent',
                              'Urgent fresh dairy requisition (10 Litres) dispatched to Manager & Admin.'
                            )}
                            className="w-full p-3 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-xs group"
                          >
                            <span className="flex items-center gap-2">
                              <Send className="w-4 h-4 text-white" />
                              <span>3. Send Replacement Requisition to Manager</span>
                            </span>
                            <span className="text-[11px] text-white/90 font-semibold group-hover:translate-x-0.5 transition-transform">Send &rarr;</span>
                          </button>
                        </>
                      )}

                      {alt.category === 'quality' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'reject',
                              'Vendor Replacement Claim Sent',
                              'Vendor Claim #QC-CLAIM-9021 logged. Replacement delivery requested from FreshFarms Agro.'
                            )}
                            className="w-full p-3 rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] border border-[#EF4444]/40 font-bold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-2xs group"
                          >
                            <span className="flex items-center gap-2">
                              <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
                              <span>1. Reject Batch & Auto-Claim Replacement</span>
                            </span>
                            <span className="text-[11px] text-[#B91C1C] font-semibold group-hover:translate-x-0.5 transition-transform">Execute &rarr;</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'quarantine',
                              'Defective Stock Quarantined',
                              '8.0 Kg defective produce moved to quarantine isolation. Station access locked.'
                            )}
                            className="w-full p-3 rounded-xl bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 font-semibold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-2xs group"
                          >
                            <span className="flex items-center gap-2">
                              <PauseCircle className="w-4 h-4 text-stone-500" />
                              <span>2. Quarantine & Discard Sub-standard Produce</span>
                            </span>
                            <span className="text-[11px] text-stone-500 font-semibold group-hover:translate-x-0.5 transition-transform">Execute &rarr;</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'backup',
                              'Approved Backup Batch Deployed',
                              '8.0 Kg backup bell peppers deployed to Salad & Pizza station from Reserve.'
                            )}
                            className="w-full p-3 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-xs group"
                          >
                            <span className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-white" />
                              <span>3. Deploy Approved Backup Batch to Station</span>
                            </span>
                            <span className="text-[11px] text-white/90 font-semibold group-hover:translate-x-0.5 transition-transform">Deploy &rarr;</span>
                          </button>
                        </>
                      )}

                      {alt.category === 'equipment' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'maintenance',
                              'Technician Dispatched (ETA: 20m)',
                              'Work Order #MNT-4091 assigned to Apex Commercial Kitchen Service. Technician en route.'
                            )}
                            className="w-full p-3 rounded-xl bg-[#F3E8FF] hover:bg-[#E9D5FF] text-[#6B21A8] border border-[#A855F7]/40 font-bold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-2xs group"
                          >
                            <span className="flex items-center gap-2">
                              <Wrench className="w-4 h-4 text-[#7E22CE]" />
                              <span>1. Dispatch Emergency Maintenance (Ticket #4091)</span>
                            </span>
                            <span className="text-[11px] text-[#7E22CE] font-semibold group-hover:translate-x-0.5 transition-transform">Dispatch &rarr;</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'reroute',
                              'Switched to Backup Fryer',
                              'Station fry orders rerouted to Backup Induction Fryer #1. Cooking flow active.'
                            )}
                            className="w-full p-3 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-xs group"
                          >
                            <span className="flex items-center gap-2">
                              <RotateCcw className="w-4 h-4 text-white" />
                              <span>2. Switch Station to Backup Fryer #1</span>
                            </span>
                            <span className="text-[11px] text-white/90 font-semibold group-hover:translate-x-0.5 transition-transform">Switch &rarr;</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'repair',
                              'Online & Operational',
                              'Thermal sensor calibrated and tested. Deep Fryer #2 marked operational!'
                            )}
                            className="w-full p-3 rounded-xl bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 font-semibold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-2xs group"
                          >
                            <span className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />
                              <span>3. Mark Repaired & Reset Sensor Online</span>
                            </span>
                            <span className="text-[11px] text-stone-500 font-semibold group-hover:translate-x-0.5 transition-transform">Reset &rarr;</span>
                          </button>
                        </>
                      )}

                      {alt.category === 'critical-stock' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'emergency_requisition',
                              'Emergency Requisition Dispatched',
                              'High-priority urgent requisition dispatched to Admin & Purchasing Manager.'
                            )}
                            className="w-full p-3 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-xs group"
                          >
                            <span className="flex items-center gap-2">
                              <Send className="w-4 h-4 text-white" />
                              <span>1. Send Instant Emergency Requisition (Admin & Manager)</span>
                            </span>
                            <span className="text-[11px] text-white/90 font-semibold group-hover:translate-x-0.5 transition-transform">Send &rarr;</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'transfer',
                              'Restocked via Storehouse Transfer',
                              '10L Oil & 5Kg Tomato Paste transferred from Central Storehouse reserve.'
                            )}
                            className="w-full p-3 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] border border-[#F59E0B]/40 font-bold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-2xs group"
                          >
                            <span className="flex items-center gap-2">
                              <Boxes className="w-4 h-4 text-[#D97706]" />
                              <span>2. Internal Transfer from Central Storehouse</span>
                            </span>
                            <span className="text-[11px] text-[#B45309] font-semibold group-hover:translate-x-0.5 transition-transform">Transfer &rarr;</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExecuteAlertAction(
                              alt.id,
                              'menu_86',
                              'POS & Waiters Notified',
                              'POS and Waiter terminals warned of limited oil/paste for affected items.'
                            )}
                            className="w-full p-3 rounded-xl bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 font-semibold text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer shadow-2xs group"
                          >
                            <span className="flex items-center gap-2">
                              <AlertCircle className="w-4 h-4 text-amber-600" />
                              <span>3. Temporary Menu 86 (Alert POS & Waiters)</span>
                            </span>
                            <span className="text-[11px] text-stone-500 font-semibold group-hover:translate-x-0.5 transition-transform">Notify &rarr;</span>
                          </button>
                        </>
                      )}
                    </div>

                    {/* Modal Footer Close */}
                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveAlertItem(null);
                          setAlertActionNotification(null);
                        }}
                        className="px-6 py-2 rounded-xl border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 font-semibold text-xs transition-colors cursor-pointer"
                      >
                        Cancel / Close
                      </button>
                    </div>
                  </>
                )}

              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================
          MODAL: ALERTS LOG, AUDIT TRAIL & RESET MODAL
         ======================================================== */}
      {activeAlertsHistoryModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setActiveAlertsHistoryModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full border border-[#EAE3DF] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#B5662C] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Bell className="w-5 h-5 text-white" />
                <div>
                  <h3 className="font-hanken text-base sm:text-lg font-bold text-white tracking-wide">
                    Quick Alerts Center & Operational Log
                  </h3>
                  <p className="text-[11px] text-white/80">
                    Live status of all 4 kitchen alert systems, SLA compliance & actions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveAlertsHistoryModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Summary Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-[#F8F4F2] border border-[#EAE3DF] text-center">
                  <p className="text-[11px] text-[#817773] font-semibold">Total Alerts</p>
                  <p className="text-xl font-bold text-[#3C3031] mt-0.5">4</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FDE8EC] border border-[#FECDD3] text-center">
                  <p className="text-[11px] text-[#991B1B] font-semibold">Active</p>
                  <p className="text-xl font-bold text-[#DC2626] mt-0.5">
                    {kitchenAlerts.filter(a => !a.status.includes('Resolved')).length}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] text-center">
                  <p className="text-[11px] text-[#166534] font-semibold">Resolved</p>
                  <p className="text-xl font-bold text-[#16A34A] mt-0.5">
                    {kitchenAlerts.filter(a => a.status.includes('Resolved')).length}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-center">
                  <p className="text-[11px] text-[#92400E] font-semibold">SLA Health</p>
                  <p className="text-xl font-bold text-[#D97706] mt-0.5">100%</p>
                </div>
              </div>

              {/* All 4 Alerts Live Overview Table */}
              <div className="border border-[#EAE3DF] rounded-2xl overflow-hidden">
                <div className="bg-[#F8F4F2] px-4 py-2.5 border-b border-[#EAE3DF] flex items-center justify-between">
                  <span className="text-xs font-bold text-[#3C3031]">4 Monitored Alert Systems</span>
                  <span className="text-[11px] text-[#817773]">Click any row to execute action</span>
                </div>
                <div className="divide-y divide-[#EAE3DF]">
                  {kitchenAlerts.map((alt) => {
                    const isResolved = alt.status.includes('Resolved');
                    return (
                      <div
                        key={alt.id}
                        onClick={() => {
                          setActiveAlertsHistoryModal(false);
                          handleQuickAlertClick(alt);
                        }}
                        className="p-3 flex items-center justify-between hover:bg-[#F8F4F2] cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${alt.category === 'quality' ? 'bg-[#FEE2E2] text-[#DC2626]' :
                            alt.category === 'stock-request' ? 'bg-[#DBEAFE] text-[#2563EB]' :
                              alt.category === 'pending-stock' ? 'bg-[#FEF3C7] text-[#D97706]' :
                                'bg-[#FDE8EC] text-[#BE123C]'
                            }`}>
                            {alt.category === 'quality' && <ShieldAlert className="w-4 h-4" />}
                            {alt.category === 'stock-request' && <ClipboardList className="w-4 h-4" />}
                            {alt.category === 'pending-stock' && <Boxes className="w-4 h-4" />}
                            {alt.category === 'delay-order' && <AlertCircle className="w-4 h-4" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#3C3031]">{alt.title}</p>
                            <p className="text-[11px] text-[#817773]">{alt.detail}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isResolved
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-amber-100 text-amber-800'
                            }`}>
                            {alt.status}
                          </span>
                          <ChevronRight className="w-4 h-4 text-stone-400" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Actions Audit Log */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#3C3031] block">Recent Kitchen Action Audit Log</span>
                <div className="space-y-1.5">
                  {alertsActionLog.map((log) => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-[#F8F4F2] border border-[#EAE3DF] flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        <span className="font-bold text-[#3C3031]">{log.alert}:</span>
                        <span className="text-[#817773]">{log.action}</span>
                      </div>
                      <div className="text-[11px] text-[#817773] flex items-center gap-2 shrink-0">
                        <span>{log.user}</span>
                        <span>•</span>
                        <span>{log.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Test / Reset Control */}
              <div className="pt-2 border-t border-[#EAE3DF] flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleResetAllAlerts}
                  className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Reset all 4 alerts to active state for test demonstrations"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>↺ Reset All Alerts to Active (Test Mode)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveAlertsHistoryModal(false)}
                  className="px-5 py-2 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
                >
                  Close Log Center
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3.0 DEDICATED "RAISE STOCK REQUEST TO MANAGER & ADMIN" MODAL */}
      {raiseStockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-[#EAE3DF] shadow-2xl w-full max-w-xl overflow-visible animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">

            {/* Modal Header */}
            <div className="bg-[#B5662C] text-white px-6 py-4 flex items-center justify-between rounded-t-3xl shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
                  <ClipboardList className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-hanken font-bold text-base sm:text-lg text-white">
                    Raise Stock Request
                  </h3>
                  <p className="text-xs text-white/80">
                    Dispatches requisition directly to Kitchen Manager & Admin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRaiseStockModalOpen(false);
                  setRaiseStockDropdownOpen(false);
                }}
                className="text-white/80 hover:text-white transition-colors cursor-pointer p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleRaiseStockSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">

              {/* Row 1: Ingredient Name (Searchable dropdown) & Kitchen Station */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Ingredient Name with Custom Dropdown */}
                <div className="relative" ref={raiseStockDropdownRef}>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                    Ingredient <span className="text-[#DC2626]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setRaiseStockDropdownOpen(prev => !prev);
                      setRaiseStockSearchText('');
                    }}
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold flex items-center justify-between focus:outline-none focus:ring-1 focus:ring-[#B5662C] hover:bg-[#F3ECE8] transition-colors cursor-pointer text-left shadow-2xs"
                  >
                    <span className="truncate">{raiseStockForm.ingredient || 'Select Ingredient'}</span>
                    <ChevronDown className={`w-4 h-4 text-[#8C8285] transition-transform duration-200 ${raiseStockDropdownOpen ? 'rotate-180 text-[#B5662C]' : ''}`} />
                  </button>

                  {raiseStockDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-[#EAE3DF] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                      <div className="p-2 border-b border-[#EAE3DF] bg-[#F8F4F2]">
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8C8285]" />
                          <input
                            type="text"
                            autoFocus
                            value={raiseStockSearchText}
                            onChange={(e) => setRaiseStockSearchText(e.target.value)}
                            placeholder="Search ingredient..."
                            className="w-full bg-white text-[#3C3031] rounded-lg pl-8 pr-3 py-1 text-xs placeholder-[#8C8285] focus:outline-none focus:ring-1 focus:ring-[#B5662C] border border-[#EAE3DF]"
                          />
                        </div>
                      </div>
                      <div className="max-h-48 overflow-y-auto divide-y divide-[#F1F5F9] text-xs">
                        {uniqueInventoryOptions
                          .filter(item => item.name.toLowerCase().includes(raiseStockSearchText.toLowerCase().trim()))
                          .length === 0 ? (
                          <div className="py-3 px-3 text-center text-[#817773] text-xs">
                            No ingredient found
                          </div>
                        ) : (
                          uniqueInventoryOptions
                            .filter(item => item.name.toLowerCase().includes(raiseStockSearchText.toLowerCase().trim()))
                            .map(item => {
                              const isSelected = raiseStockForm.ingredient === item.name;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    setRaiseStockForm(prev => ({
                                      ...prev,
                                      ingredient: item.name,
                                      currentStock: String(item.availableQty || '0.0'),
                                      unit: item.unit || 'Kg'
                                    }));
                                    setRaiseStockDropdownOpen(false);
                                    setRaiseStockSearchText('');
                                  }}
                                  className={`w-full px-3 py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${isSelected
                                    ? 'bg-[#B5662C]/10 text-[#B5662C] font-bold'
                                    : 'text-[#3C3031] hover:bg-[#F8F4F2]'
                                    }`}
                                >
                                  <div className="flex flex-col">
                                    <span className="font-semibold">{item.name}</span>
                                    <span className="text-[10px] text-[#817773] font-normal">{item.category} • In Stock: {item.availableQty} {item.unit}</span>
                                  </div>
                                  {isSelected && (
                                    <Check className="w-4 h-4 text-[#B5662C] stroke-[2.5]" />
                                  )}
                                </button>
                              );
                            })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Kitchen Station / Department */}
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                    Kitchen Station <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    value={raiseStockForm.department}
                    onChange={(e) => setRaiseStockForm(prev => ({ ...prev, department: e.target.value }))}
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-medium focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                  >
                    <option value="Main Course">Main Course</option>
                    <option value="Pizza & Pasta Station">Pizza & Pasta Station</option>
                    <option value="Starter Station">Starter Station</option>
                    <option value="Grill & Roasts">Grill & Roasts</option>
                    <option value="Bakery & Pastas">Bakery & Pastas</option>
                    <option value="Beverage & Dessert">Beverage & Dessert</option>
                    <option value="Salad & Cold Prep">Salad & Cold Prep</option>
                    <option value="All Stations">All Stations</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Required Quantity with Unit & Current Stock */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Required Quantity with Unit */}
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                    Required Quantity <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      required
                      value={raiseStockForm.requiredQty}
                      onChange={(e) => setRaiseStockForm(prev => ({ ...prev, requiredQty: e.target.value }))}
                      placeholder="10.0"
                      className="flex-1 bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                    />
                    <select
                      value={raiseStockForm.unit}
                      onChange={(e) => setRaiseStockForm(prev => ({ ...prev, unit: e.target.value }))}
                      className="w-24 bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-2.5 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                    >
                      <option value="Kg">Kg</option>
                      <option value="Litre">Litre</option>
                      <option value="Grams">Grams</option>
                      <option value="Packs">Packs</option>
                      <option value="Units">Units</option>
                    </select>
                  </div>
                </div>

                {/* Current Stock */}
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5 flex items-center justify-between">
                    <span>Current Stock</span>
                    <span className="text-[10px] text-[#817773] font-normal">Max 6 chars</span>
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={raiseStockForm.currentStock}
                    onChange={(e) => {
                      const filtered = e.target.value.replace(/[^0-9.]/g, '').slice(0, 6);
                      setRaiseStockForm(prev => ({ ...prev, currentStock: filtered }));
                    }}
                    placeholder="5.0"
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                  />
                </div>
              </div>

              {/* Row 3: Priority Selector Pills & Requested By */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                    Priority Level <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { value: 'Urgent', label: 'Urgent', icon: ChevronsUp, activeClass: 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA] ring-2 ring-[#DC2626]/30' },
                      { value: 'High', label: 'High', icon: ChevronUp, activeClass: 'bg-[#FEE2E2] text-[#EF4444] border-[#FECACA] ring-2 ring-[#EF4444]/30' },
                      { value: 'Medium', label: 'Medium', icon: null, activeClass: 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A] ring-2 ring-[#D97706]/30' },
                      { value: 'Low', label: 'Low', icon: null, activeClass: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB] ring-2 ring-gray-400/30' }
                    ].map((p) => {
                      const isSelected = raiseStockForm.priority === p.value;
                      const IconComponent = p.icon;
                      return (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => setRaiseStockForm(prev => ({ ...prev, priority: p.value }))}
                          className={`py-2 px-1 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${isSelected
                            ? p.activeClass
                            : 'bg-[#F8F4F2] text-[#817773] border-[#EAE3DF] hover:bg-white'
                            }`}
                        >
                          {IconComponent && <IconComponent className="w-3 h-3 stroke-[2.5]" />}
                          {p.value === 'Medium' && <span className="font-extrabold leading-none">—</span>}
                          <span>{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                    Requested By <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={raiseStockForm.requestedBy}
                    onChange={(e) => setRaiseStockForm(prev => ({ ...prev, requestedBy: e.target.value }))}
                    placeholder="Chef Rahul"
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                  />
                </div>
              </div>

              {/* Row 4: Reason / Instructions for Manager & Admin */}
              <div>
                <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                  Reason / Instructions for Manager & Admin <span className="text-[#DC2626]">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={raiseStockForm.notes}
                  onChange={(e) => setRaiseStockForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Why is this stock required? (e.g. Critical for evening banquet orders)..."
                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl p-3 text-xs text-[#3C3031] placeholder-[#817773] focus:outline-none focus:ring-1 focus:ring-[#B5662C] resize-none"
                />
              </div>

              {/* Modal Footer Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EAE3DF]">
                <button
                  type="button"
                  onClick={() => {
                    setRaiseStockModalOpen(false);
                    setRaiseStockDropdownOpen(false);
                  }}
                  className="bg-white hover:bg-[#F8F4F2] text-[#3C3031] border border-[#D1D5DB] font-semibold text-xs py-2 px-5 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs sm:text-sm py-2 px-6 rounded-xl flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Request</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* 3. "REPORT STOCK ISSUE" MODAL (MATCHING IMAGE 1 EXACTLY) */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-[#EAE3DF] shadow-2xl w-full max-w-lg overflow-visible animate-in zoom-in-95 duration-200">

            {/* Modal Header */}
            <div className="bg-[#B5662C] text-white px-6 py-3.5 flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-white" />
                <h3 className="font-hanken font-bold text-base text-white">Report Stock Issue</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReportModalOpen(false);
                  setIngredientDropdownOpen(false);
                }}
                className="text-white/80 hover:text-white transition-colors cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleReportSubmit} className="p-6 space-y-4">

              {/* Row 1: Issue Type & Ingredient Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                    Issue Type <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    value={reportForm.issueType}
                    onChange={(e) => handleReportFormChange('issueType', e.target.value)}
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-medium focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                  >
                    <option value="Quality Issue">Quality Issue</option>
                    <option value="Expired / Spoilage">Expired / Spoilage</option>
                    <option value="Shortage / Missing">Shortage / Missing</option>
                    <option value="Damaged Packaging">Damaged Packaging</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Custom Dropdown for Ingredient Name to prevent overlap & overflow */}
                <div className="relative" ref={ingredientDropdownRef}>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                    Ingredient Name <span className="text-[#DC2626]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIngredientDropdownOpen(prev => !prev);
                      setIngredientFilterText('');
                    }}
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold flex items-center justify-between focus:outline-none focus:ring-1 focus:ring-[#B5662C] hover:bg-[#F3ECE8] transition-colors cursor-pointer text-left shadow-2xs"
                  >
                    <span className="truncate">{reportForm.ingredientName || 'Select Ingredient'}</span>
                    <ChevronDown className={`w-4 h-4 text-[#8C8285] transition-transform duration-200 ${ingredientDropdownOpen ? 'rotate-180 text-[#B5662C]' : ''}`} />
                  </button>

                  {ingredientDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-[#EAE3DF] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                      {/* Search filter inside dropdown */}
                      <div className="p-2 border-b border-[#EAE3DF] bg-[#F8F4F2]">
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8C8285]" />
                          <input
                            type="text"
                            autoFocus
                            value={ingredientFilterText}
                            onChange={(e) => setIngredientFilterText(e.target.value)}
                            placeholder="Search ingredient..."
                            className="w-full bg-white text-[#3C3031] rounded-lg pl-8 pr-3 py-1 text-xs placeholder-[#8C8285] focus:outline-none focus:ring-1 focus:ring-[#B5662C] border border-[#EAE3DF]"
                          />
                        </div>
                      </div>

                      {/* Scrollable list constrained to max-h-48 (no overlap!) */}
                      <div className="max-h-48 overflow-y-auto divide-y divide-[#F1F5F9] text-xs">
                        {uniqueInventoryOptions
                          .filter(item => item.name.toLowerCase().includes(ingredientFilterText.toLowerCase().trim()))
                          .length === 0 ? (
                          <div className="py-3 px-3 text-center text-[#817773] text-xs">
                            No ingredient found
                          </div>
                        ) : (
                          uniqueInventoryOptions
                            .filter(item => item.name.toLowerCase().includes(ingredientFilterText.toLowerCase().trim()))
                            .map(item => {
                              const isSelected = reportForm.ingredientName === item.name;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    handleReportFormChange('ingredientName', item.name);
                                    setIngredientDropdownOpen(false);
                                    setIngredientFilterText('');
                                  }}
                                  className={`w-full px-3 py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${isSelected
                                    ? 'bg-[#B5662C]/10 text-[#B5662C] font-bold'
                                    : 'text-[#3C3031] hover:bg-[#F8F4F2]'
                                    }`}
                                >
                                  <div className="flex flex-col">
                                    <span className="font-semibold">{item.name}</span>
                                    <span className="text-[10px] text-[#817773] font-normal">{item.category} • Avail: {item.availableQty} {item.unit || 'Kg'}</span>
                                  </div>
                                  {isSelected && (
                                    <Check className="w-4 h-4 text-[#B5662C] stroke-[2.5]" />
                                  )}
                                </button>
                              );
                            })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Row 2: Available Quantity & Required Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5 flex items-center justify-between">
                    <span>Available Quantity</span>
                    <span className="text-[10px] text-[#817773] font-normal">Max 6 chars (alphanumeric)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={reportForm.availableQty}
                    onChange={(e) => handleReportFormChange('availableQty', e.target.value)}
                    placeholder="e.g. 10 kg"
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                    Required Quantity
                  </label>
                  <input
                    type="number"
                    value={reportForm.requiredQty}
                    onChange={(e) => handleReportFormChange('requiredQty', e.target.value)}
                    placeholder="15"
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-2 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-1 focus:ring-[#B5662C]"
                  />
                </div>
              </div>

              {/* Row 3: Description */}
              <div>
                <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                  Description <span className="text-[#DC2626]">*</span>
                </label>
                <textarea
                  rows={3}
                  value={reportForm.description}
                  onChange={(e) => handleReportFormChange('description', e.target.value)}
                  placeholder="Tomatoes are not fresh, please check."
                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl p-3 text-xs text-[#3C3031] placeholder-[#817773] focus:outline-none focus:ring-1 focus:ring-[#B5662C] resize-none"
                />
              </div>

              {/* Row 4: Upload Image (Optional) */}
              <div>
                <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                  Upload Image <span className="text-[#817773] font-normal">(Optional)</span>
                </label>
                {reportForm.image ? (
                  <div className="relative border border-[#EAE3DF] rounded-xl p-3 bg-[#FFF9F9] flex items-center gap-3">
                    <img src={reportForm.image} alt="Preview" className="w-16 h-16 rounded-lg object-cover border border-[#EAE3DF]" />
                    <div className="flex-1 min-w-0 text-xs">
                      <p className="font-semibold text-[#3C3031] truncate">Image attached</p>
                      <p className="text-[11px] text-[#817773] truncate">{reportForm.image.slice(0, 60)}...</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleReportFormChange('image', '')}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#DC2626] bg-[#FEE2E2] hover:bg-[#FECACA] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer?.files?.[0];
                      if (!file || !file.type.startsWith('image/')) return;
                      const reader = new FileReader();
                      reader.onload = () => handleReportFormChange('image', String(reader.result || ''));
                      reader.readAsDataURL(file);
                    }}
                    className="block border-2 border-dashed border-[#EAE3DF] rounded-xl p-4 text-center text-xs text-[#817773] bg-[#FFF9F9] hover:bg-[#F8F4F2] transition-colors cursor-pointer group"
                  >
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => handleReportFormChange('image', String(reader.result || ''));
                        reader.readAsDataURL(file);
                      }}
                    />
                    <UploadCloud className="w-6 h-6 mx-auto text-[#B5662C] mb-1 group-hover:scale-110 transition-transform" />
                    <p>
                      Drag & drop image here or <span className="text-[#B5662C] underline font-semibold">Browse</span>
                    </p>
                  </label>
                )}
              </div>

              {/* Modal Footer Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EAE3DF]">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="bg-white hover:bg-[#F8F4F2] text-[#3C3031] border border-[#D1D5DB] font-semibold text-xs py-2 px-5 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs py-2 px-5 rounded-xl flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Report</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 3: KDS ORDER DETAILS MODAL (STREAMLINED UI, NO DUPLICATE BUTTONS)
         ======================================================== */}
      {selectedKdsOrder && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-hidden overscroll-none animate-in fade-in duration-200"
          onClick={() => setSelectedKdsOrder(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full border border-[#EAE3DF] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[88vh] animate-in zoom-in-95 duration-150 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header: Deep Wine Burgundy with Title & Close Icon */}
            <div className="shrink-0 bg-[#B5662C] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-hanken font-bold text-base sm:text-lg tracking-wide text-white">
                Order Details - {selectedKdsOrder.id}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedKdsOrder(null)}
                className="text-white/80 hover:text-white transition-colors cursor-pointer p-1 rounded-lg hover:bg-white/10"
                title="Close Details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Metadata Summary Row: Table No, Order Time, Total Dishes, Status */}
            <div className="shrink-0 px-6 py-3.5 border-b border-[#EAE3DF] grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#FEFAF8]">
              {/* Table No. */}
              <div className="flex items-center gap-3">
                <Store className="w-5 h-5 text-[#B5662C] shrink-0" />
                <div>
                  <p className="text-[11px] text-[#817773] font-medium leading-none">Table No.</p>
                  <p className="font-bold text-base text-[#3C3031] mt-1.5 leading-none">{selectedKdsOrder.tableNo}</p>
                </div>
              </div>

              {/* Order Time */}
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#B5662C] shrink-0" />
                <div>
                  <p className="text-[11px] text-[#817773] font-medium leading-none">Order Time</p>
                  <p className="font-bold text-base text-[#3C3031] mt-1.5 leading-none">{selectedKdsOrder.time}</p>
                </div>
              </div>

              {/* Total Dishes */}
              <div className="flex items-center gap-3">
                <Utensils className="w-5 h-5 text-[#B5662C] shrink-0" />
                <div>
                  <p className="text-[11px] text-[#817773] font-medium leading-none">Total Dishes</p>
                  <p className="font-bold text-base text-[#3C3031] mt-1.5 leading-none">{selectedKdsOrder.dishCount || (selectedKdsOrder.items ? selectedKdsOrder.items.length : 0)}</p>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#B5662C] shrink-0" />
                <div>
                  <p className="text-[11px] text-[#817773] font-medium leading-none">Status</p>
                  <div className="mt-1">{renderOrderStatusBadge(selectedKdsOrder.status)}</div>
                </div>
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <User className="w-5 h-5 text-[#B5662C] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-[#817773] font-medium leading-none">Customer</p>
                  <p className="font-bold text-sm text-[#3C3031] mt-1.5 truncate" title={selectedKdsOrder.customer}>{selectedKdsOrder.customer || 'Customer'}</p>
                </div>
              </div>

              <div className="flex flex-col items-start gap-1.5">
                <p className="text-[11px] text-[#817773] font-medium leading-none">Priority</p>
                {renderPriorityBadge(computeOrderWaitingPriority(selectedKdsOrder, priorityNowTick, bookings, storeOrders))}
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <ChefHat className="w-5 h-5 text-[#B5662C] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-[#817773] font-medium leading-none">Station</p>
                  <p className="font-bold text-sm text-[#3C3031] mt-1.5 truncate">{selectedKdsOrder.station || 'Main Course'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <ShoppingBasket className="w-5 h-5 text-[#B5662C] shrink-0" />
                <div>
                  <p className="text-[11px] text-[#817773] font-medium leading-none">Total Amount</p>
                  <p className="font-bold text-sm text-[#3C3031] mt-1.5 leading-none">{formatRupee(selectedKdsOrder.totalAmount || 0)}</p>
                </div>
              </div>
            </div>

            {/* Main Content Grid: Left Dish Table + Right Kitchen Display Details (Scrollable Body) */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white">

              {/* Left Column: Dish Table & Customer Message Comment Box */}
              <div className="lg:col-span-7 flex flex-col space-y-4">
                <div className="border border-[#EAE3DF] rounded-xl overflow-hidden bg-white shadow-2xs max-h-[250px] overflow-y-auto">
                  <table className="w-full text-xs sm:text-[13px]">
                    <thead className="sticky top-0 bg-[#F8F4F2] z-10 shadow-2xs">
                      <tr className="bg-[#F8F4F2] text-[#3C3031] font-bold border-b border-[#EAE3DF] text-xs sm:text-[13px]">
                        <th className="py-2.5 px-4 text-left font-bold">Dish Name</th>
                        <th className="py-2.5 px-4 text-center font-bold">Quantity</th>
                        <th className="py-2.5 px-4 text-left font-bold">Customization</th>
                        <th className="py-2.5 px-3 text-center font-bold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE3DF]/40">
                      {selectedKdsOrder.items && selectedKdsOrder.items.map((it, idx) => {
                        const isDishCancelled = String(it.status || '').toLowerCase() === 'cancelled';
                        const canCancelDish = !isDishCancelled && !['Completed', 'Served', 'Cancelled'].includes(selectedKdsOrder.status);
                        return (
                          <tr key={it.id || idx} className={`transition-colors ${isDishCancelled ? 'bg-[#FEF2F2]/60' : 'hover:bg-[#FFF5F3]/50'}`}>
                            <td className="py-2.5 px-4 font-semibold text-[#3C3031] text-xs sm:text-[13px]">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className={isDishCancelled ? 'line-through text-[#9CA3AF]' : ''}>{it.name}</span>
                                {isDishCancelled && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                                    Cancelled
                                  </span>
                                )}
                              </div>
                              {isDishCancelled && it.cancelReason && (
                                <p className="text-[11px] font-medium text-[#B91C1C] mt-0.5">
                                  Reason: {it.cancelReason}
                                </p>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-center font-bold text-[#3C3031] text-xs sm:text-[13px]">{it.qty}</td>
                            <td className="py-2.5 px-4 text-[#817773] font-medium text-xs sm:text-[13px]">
                              {Array.from(
                                new Map(
                                  [it.customization, it.customizations, it.notes]
                                    .flatMap((v) => String(v || '').split('•'))
                                    .map((s) => s.trim())
                                    .filter((s) => s && s !== '-' && s.toLowerCase() !== 'standard' && !s.toLowerCase().startsWith('customer qr order for table'))
                                    .map((s) => [s.toLowerCase(), s])
                                ).values()
                              ).join(' • ') || '-'}
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              {isDishCancelled ? (
                                <span className="text-[11px] font-semibold text-[#DC2626]">Cancelled</span>
                              ) : canCancelDish ? (
                                <button
                                  type="button"
                                  onClick={() => handleInitiateCancelDish(selectedKdsOrder, it)}
                                  className="px-2.5 py-1 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] text-[11px] font-bold cursor-pointer transition-colors"
                                >
                                  Cancel
                                </button>
                              ) : (
                                <span className="text-[11px] text-[#817773]">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {selectedKdsOrder.orderCustomization && (
                  <div className="rounded-xl border border-[#E9D5FF] bg-[#FBF7FF] p-3.5 shadow-2xs space-y-2">
                    <div className="flex items-center gap-2 text-[#6B21A8] font-bold text-xs sm:text-[13px]">
                      <Sparkles className="w-4 h-4" />
                      <span>Customization &amp; Food Preferences</span>
                    </div>
                    <div className="bg-white/90 rounded-lg p-3 border border-[#E9D5FF]/70 shadow-2xs">
                      <p className="text-xs text-[#3C3031] leading-relaxed font-medium">{selectedKdsOrder.orderCustomization}</p>
                    </div>
                  </div>
                )}

                {/* Customer Message Comment Box */}
                <div className="rounded-xl border border-[#FDE68A] bg-[#FFFDF5] p-3.5 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#92400E] font-bold text-xs sm:text-[13px]">
                      <MessageSquare className="w-4 h-4 text-[#D97706]" />
                      <span>Customer Special Instructions & Notes</span>
                    </div>
                    <span className="text-[10px] font-semibold bg-[#FEF3C7] text-[#B45309] px-2.5 py-0.5 rounded-full border border-[#FDE68A]">
                      Table {selectedKdsOrder.tableNo}
                    </span>
                  </div>
                  <div className="bg-white/90 rounded-lg p-3 border border-[#FDE68A]/70 shadow-2xs">
                    <p className="text-xs text-[#3C3031] leading-relaxed font-medium">
                      {selectedKdsOrder.customerNote || 'No customer special instructions provided.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Kitchen Display Details */}
              <div className="lg:col-span-5 flex flex-col justify-between space-y-4 pl-0 lg:pl-3">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[#B5662C] font-bold text-sm">
                    <Clock className="w-4 h-4 text-[#B5662C]" />
                    <span>Kitchen Display Details</span>
                  </div>

                  {/* Preparation Timer (Default: 30 Minutes) */}
                  <div className="py-2.5 border-b border-[#EAE3DF]/70 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-[#817773] font-medium">Preparation Timer</span>
                        <button
                          type="button"
                          onClick={() => setIsEditingTimer(prev => !prev)}
                          className="text-[#817773] hover:text-[#B5662C] transition-colors p-1 rounded-md hover:bg-[#F8F4F2] cursor-pointer"
                          title="Edit preparation timer duration"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Timer Display & Play/Pause Button or Inline Edit Input */}
                      <div className="flex items-center gap-2">
                        {isEditingTimer ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const mins = parseInt(customTimerMinutes, 10);
                              if (!isNaN(mins) && mins > 0) {
                                const nextSec = mins * 60;
                                setKdsTimerSeconds(nextSec);
                                setIsTimerRunning(true);
                                syncKitchenTimerToStorage(selectedKdsOrder.id, true, nextSec);
                              }
                              setIsEditingTimer(false);
                            }}
                            className="flex items-center gap-1.5 animate-in fade-in"
                          >
                            <input
                              type="number"
                              min="1"
                              max="180"
                              value={customTimerMinutes}
                              onChange={(e) => setCustomTimerMinutes(e.target.value)}
                              className="w-16 px-2 py-1 text-xs border border-[#B5662C] rounded-md font-mono font-bold text-[#3C3031] focus:outline-none focus:ring-1 focus:ring-[#B5662C] text-center bg-white shadow-2xs"
                              placeholder="min"
                              autoFocus
                            />
                            <span className="text-xs font-semibold text-[#817773]">min</span>
                            <button
                              type="submit"
                              className="px-2.5 py-1 bg-[#B5662C] hover:bg-[#9A4A22] text-white text-[11px] font-bold rounded-md shadow-2xs transition-colors cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsEditingTimer(false)}
                              className="px-1.5 py-1 text-[#817773] hover:text-[#3C3031] text-[11px] rounded-md transition-colors cursor-pointer"
                            >
                              ✕
                            </button>
                          </form>
                        ) : (
                          <>
                            <span
                              className={`font-mono text-2xl sm:text-3xl font-extrabold tracking-wider transition-colors select-none ${kdsTimerSeconds === 0
                                ? 'text-[#DC2626] animate-pulse'
                                : (selectedKdsOrder.status === 'Ready' || selectedKdsOrder.status === 'Completed' || selectedKdsOrder.status === 'Served')
                                  ? 'text-[#15803D]'
                                  : kdsTimerSeconds <= 300
                                    ? 'text-[#EA580C]'
                                    : 'text-[#3C3031]'
                                }`}
                            >
                              {formatTimer(kdsTimerSeconds)}
                            </span>

                            {!(selectedKdsOrder.status === 'Ready' || selectedKdsOrder.status === 'Completed' || selectedKdsOrder.status === 'Served') ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (selectedKdsOrder.status === 'Pending' || selectedKdsOrder.status === 'Placed') {
                                    return;
                                  }
                                  setIsTimerRunning((r) => {
                                    const next = !r;
                                    syncKitchenTimerToStorage(selectedKdsOrder.id, next, kdsTimerSeconds);
                                    return next;
                                  });
                                }}
                                disabled={selectedKdsOrder.status === 'Pending' || selectedKdsOrder.status === 'Placed'}
                                className={`w-7 h-7 rounded-lg bg-[#F8F4F2] text-[#B5662C] flex items-center justify-center transition-colors shadow-2xs shrink-0 ${selectedKdsOrder.status === 'Pending' || selectedKdsOrder.status === 'Placed'
                                  ? 'opacity-50 cursor-not-allowed'
                                  : 'hover:bg-[#EAE3DF] cursor-pointer'
                                  }`}
                                title={
                                  selectedKdsOrder.status === 'Pending' || selectedKdsOrder.status === 'Placed'
                                    ? 'Accept order first to start timer'
                                    : isTimerRunning
                                      ? 'Pause Timer'
                                      : 'Resume Timer'
                                }
                              >
                                {isTimerRunning ? <Pause className="w-3.5 h-3.5 fill-[#B5662C]" /> : <Play className="w-3.5 h-3.5 fill-[#B5662C]" />}
                              </button>
                            ) : (
                              <span
                                className="px-2 py-0.5 rounded-md bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] text-[10px] font-bold tracking-wide select-none"
                                title="Timer stopped automatically because order is Ready/Completed"
                              >
                                STOPPED
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Quick Steppers: -5m, +5m, Reset 30m, Cross Timer (Delay) */}
                    <div className="flex items-center justify-between pt-0.5 text-xs flex-wrap gap-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            const nextSec = Math.max(60, kdsTimerSeconds - 300);
                            setKdsTimerSeconds(nextSec);
                            syncKitchenTimerToStorage(selectedKdsOrder.id, isTimerRunning, nextSec);
                          }}
                          className="px-2 py-0.5 rounded-md bg-[#F8F4F2] border border-[#EAE3DF] text-[#B5662C] font-semibold hover:bg-[#EAE3DF] transition-colors cursor-pointer text-[11px]"
                          title="Subtract 5 minutes"
                        >
                          -5m
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextSec = kdsTimerSeconds + 300;
                            setKdsTimerSeconds(nextSec);
                            syncKitchenTimerToStorage(selectedKdsOrder.id, isTimerRunning, nextSec);
                          }}
                          className="px-2 py-0.5 rounded-md bg-[#F8F4F2] border border-[#EAE3DF] text-[#B5662C] font-semibold hover:bg-[#EAE3DF] transition-colors cursor-pointer text-[11px]"
                          title="Add 5 minutes"
                        >
                          +5m
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setKdsTimerSeconds(1800);
                            setIsTimerRunning(true);
                            syncKitchenTimerToStorage(selectedKdsOrder.id, true, 1800);
                          }}
                          className="px-2 py-0.5 rounded-md bg-white border border-[#EAE3DF] text-[#817773] hover:text-[#B5662C] hover:border-[#B5662C] transition-colors cursor-pointer text-[11px] flex items-center gap-1"
                          title="Reset to 30 minutes default"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>30m Def</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setKdsTimerSeconds(0);
                            setIsTimerRunning(false);
                            syncKitchenTimerToStorage(selectedKdsOrder.id, false, 0);
                          }}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 shadow-2xs ${kdsTimerSeconds === 0
                            ? 'bg-[#DC2626] text-white border border-[#DC2626]'
                            : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                            }`}
                          title="Cross timer (Set to 00:00:00) to trigger Delayed status"
                        >
                          {kdsTimerSeconds === 0 ? null : <AlertTriangle className="w-3 h-3 text-red-600 shrink-0" />}
                          <span>Cross Timer (Delay)</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Order Status Display (Kitchen View) */}
                  <div className="py-2.5 border-b border-[#EAE3DF]/70 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#817773] font-medium">Order Status (Kitchen View)</span>
                      <div>{renderOrderStatusBadge(selectedKdsOrder.status)}</div>
                    </div>

                    {/* Customer Portal Status (Dynamically mirrors status: Delayed when time crosses, Ready, Completed, etc.) */}
                    <div className="flex items-center justify-between text-xs px-3.5 py-2.5 rounded-xl bg-[#FAF8F7] border border-[#EAE3DF]">
                      <div className="flex items-center gap-1.5 text-xs text-[#3C3031] font-semibold">
                        <Eye className="w-3.5 h-3.5 text-[#B5662C]" />
                        <span>Customer Portal Status:</span>
                      </div>
                      {selectedKdsOrder.status === 'Delayed' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
                          <span>Delayed (Customer Alerted)</span>
                        </span>
                      ) : selectedKdsOrder.status === 'Ready' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#F3E8FF] text-[#7E22CE] border border-[#D8B4FE]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#7E22CE]"></span>
                          <span>Ready for Pickup</span>
                        </span>
                      ) : (selectedKdsOrder.status === 'Completed' || selectedKdsOrder.status === 'Served') ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]"></span>
                          <span>Completed / Delivered</span>
                        </span>
                      ) : selectedKdsOrder.status === 'On Hold' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]"></span>
                          <span>On Hold</span>
                        </span>
                      ) : selectedKdsOrder.status === 'Cancelled' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
                          <span>Cancelled</span>
                        </span>
                      ) : selectedKdsOrder.status === 'Pending' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]"></span>
                          <span>Pending Acceptance</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
                          <span>Preparing</span>
                        </span>
                      )}
                    </div>

                    {/* On Hold Banner Alert */}
                    {selectedKdsOrder.status === 'On Hold' && (
                      <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2.5 animate-in fade-in duration-200">
                        <PauseCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-xs text-[#B45309]">Order is Currently On Hold</p>
                          <p className="text-[11px] text-[#92400E] mt-0.5 leading-relaxed">
                            Preparation paused by kitchen. Click "Resume Prep" below to continue.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Cancelled Banner Alert with Manager Notification confirmation */}
                    {selectedKdsOrder.status === 'Cancelled' && (
                      <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-start gap-2.5 animate-in fade-in duration-200">
                        <XCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-xs text-[#DC2626]">Order Cancelled</p>
                            <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold border border-red-200">
                              Manager Notified
                            </span>
                          </div>
                          <p className="text-[11px] text-[#B91C1C] mt-1 leading-relaxed">
                            <strong>Reason:</strong> {selectedKdsOrder.cancellationReason || 'Cancelled by admin request'}
                          </p>
                          <p className="text-[10px] text-[#817773] mt-0.5">
                            Duty Manager (Kuruva Mahesh) & Waiter have been alerted.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Overdue Alert Banner if Timer is Crossed */}
                    {selectedKdsOrder.status === 'Delayed' && (
                      <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-start gap-2.5 animate-in fade-in duration-200">
                        <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-xs text-[#DC2626]">Preparation Timer Crossed (Delay Alert)</p>
                          <p className="text-[11px] text-[#B91C1C] mt-0.5 leading-relaxed">
                            Timer has elapsed. Order status is marked as <strong>Delayed</strong> for both Kitchen display and Customer tracking.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Ready Alert Banner */}
                    {selectedKdsOrder.status === 'Ready' && (
                      <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534] flex items-start gap-2.5 animate-in fade-in duration-200">
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-xs text-[#15803D]">Order is Ready at Pass</p>
                          <p className="text-[11px] text-[#166534] mt-0.5 leading-relaxed">
                            Food is plated. Waiter can accept & deliver the order to complete it.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Completed Banner */}
                    {(selectedKdsOrder.status === 'Completed' || selectedKdsOrder.status === 'Served') && (
                      <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534] flex items-start gap-2.5 animate-in fade-in duration-200">
                        <Check className="w-4 h-4 text-[#16A34A] stroke-[3] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-xs text-[#15803D]">Order Completed & Delivered</p>
                          <p className="text-[11px] text-[#166534] mt-0.5 leading-relaxed">
                            {selectedKdsOrder.completedBy ? `Accepted by ${selectedKdsOrder.completedBy}.` : 'Delivered by waiter to table.'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

            </div>

            {/* Modal Footer Action Buttons - Close on LHS, Actions on RHS */}
            <div className="shrink-0 p-4 sm:p-5 border-t border-[#EAE3DF] bg-[#FAF8F7] flex items-center justify-between gap-3 flex-wrap">
              {/* LHS: Close Button */}
              <button
                type="button"
                onClick={() => setSelectedKdsOrder(null)}
                className="bg-white hover:bg-[#F8F4F2] text-[#817773] hover:text-[#3C3031] border border-[#EAE3DF] font-semibold text-xs sm:text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer select-none shadow-2xs"
              >
                <Eye className="w-4 h-4" />
                <span>Close</span>
              </button>

              {/* RHS: Action Buttons */}
              <div className="flex items-center gap-2.5 flex-wrap">
                {selectedKdsOrder.status === 'Ready' ? (
                  <span className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#F3E8FF] text-[#7E22CE] border border-[#E9D5FF] flex items-center gap-1.5 select-none shadow-2xs">
                    <Clock className="w-3.5 h-3.5 text-[#7E22CE]" />
                    <span>Ready at Pass (Awaiting Waiter Pickup)</span>
                  </span>
                ) : (selectedKdsOrder.status === 'Completed' || selectedKdsOrder.status === 'Served') ? (
                  <div className="flex items-center gap-2 text-xs font-bold text-[#15803D] bg-[#DCFCE7] px-3.5 py-2 rounded-xl border border-[#BBF7D0] shadow-2xs select-none">
                    <Check className="w-4 h-4 stroke-[3] text-[#16A34A]" />
                    <span>Order Completed (Delivered by Waiter)</span>
                  </div>
                ) : selectedKdsOrder.status === 'On Hold' ? (
                  <button
                    type="button"
                    onClick={() => handleKdsToggleHold(selectedKdsOrder.id)}
                    className="bg-[#15803D] hover:bg-[#166534] text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Resume Prep</span>
                  </button>
                ) : selectedKdsOrder.status === 'Cancelled' ? (
                  <button
                    type="button"
                    onClick={() => handleKdsManualStatus(selectedKdsOrder.id, 'Preparing')}
                    className="bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reopen / Resume Order</span>
                  </button>
                ) : selectedKdsOrder.status === 'Pending' ? (
                  /* For Pending orders: First ACCEPT ORDER, then Mark Ready */
                  <button
                    type="button"
                    onClick={() => handleKdsAccept(selectedKdsOrder.id)}
                    className="bg-[#15803D] hover:bg-[#166534] text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer select-none"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Accept Order</span>
                  </button>
                ) : (
                  /* For Accepted, Preparing, Delayed: Mark Ready, On Hold */
                  <>
                    <button
                      type="button"
                      onClick={() => handleKdsMarkReady(selectedKdsOrder.id)}
                      className="bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer select-none"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Mark Ready</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleKdsToggleHold(selectedKdsOrder.id)}
                      className="bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#B45309] border border-[#FDE68A] font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer select-none"
                    >
                      <PauseCircle className="w-4 h-4" />
                      <span>On Hold</span>
                    </button>
                  </>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4: CANCEL ORDER MODAL (MANDATORY REASON & MANAGER NOTIFICATION)
         ======================================================== */}
      {cancelModalOrder && (
        <div
          className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden overscroll-contain animate-in fade-in duration-200"
          onClick={() => {
            setCancelModalDish(null);
            setCancelModalOrder(null);
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col border border-[#FECACA] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[#DC2626] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-white" />
                <h3 className="font-hanken font-bold text-base sm:text-lg tracking-wide text-white">
                  {cancelModalDish ? `Cancel Dish – ${cancelModalDish.name}` : `Cancel Order – ${cancelModalOrder.id}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCancelModalDish(null);
                  setCancelModalOrder(null);
                }}
                className="text-white/80 hover:text-white transition-colors cursor-pointer p-1 rounded-lg hover:bg-white/10"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 bg-white overflow-y-auto overscroll-contain flex-1">
              {/* Order Info Summary */}
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-between text-xs">
                <div>
                  <span className="text-[#817773] font-medium">Table: </span>
                  <strong className="text-[#3C3031]">{cancelModalOrder.tableNo}</strong>
                  <span className="text-[#817773] font-medium ml-3">Dishes: </span>
                  <strong className="text-[#3C3031]">{cancelModalOrder.dishCount}</strong>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-[#DC2626] border border-[#FECACA]">
                  Kitchen KDS
                </span>
              </div>

              {/* Validation Error Alert if empty */}
              {cancelValidationError && (
                <div className="p-3 rounded-xl bg-red-100 border border-red-300 text-xs font-semibold text-red-800 flex items-center gap-2 animate-shake">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{cancelValidationError}</span>
                </div>
              )}

              {/* 1. Mandatory Reason Selection (Presets) */}
              <div>
                <label className="block text-xs font-bold text-[#3C3031] mb-2">
                  Select Cancellation Reason <span className="text-[#DC2626]">* (Mandatory)</span>
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    'Customer Request',
                    'Out of Ingredients',
                    'Kitchen Overload',
                    'Equipment Breakdown',
                    'Duplicate / Mistake Order',
                    'Other Reason'
                  ].map((preset) => {
                    const isSelected = cancelReasonPreset === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setCancelReasonPreset(preset);
                          setCancelValidationError('');
                        }}
                        className={`px-3 py-2 rounded-xl text-left font-semibold border transition-all cursor-pointer text-xs ${isSelected
                          ? 'bg-[#FEF2F2] border-[#DC2626] text-[#DC2626] shadow-2xs ring-1 ring-[#DC2626]'
                          : 'bg-white border-[#EAE3DF] text-[#3C3031] hover:bg-[#F8F4F2]'
                          }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Additional Reason Details / Explanation */}
              <div>
                <label className="block text-xs font-bold text-[#3C3031] mb-1.5">
                  Reason Details & Audit Note <span className="text-[#DC2626]">*</span>
                </label>
                <textarea
                  rows={3}
                  value={cancelReasonCustom}
                  onChange={(e) => {
                    setCancelReasonCustom(e.target.value);
                    if (cancelValidationError) setCancelValidationError('');
                  }}
                  placeholder="Explain why this order was cancelled (Required for kitchen audit)..."
                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl p-3 text-xs text-[#3C3031] placeholder-[#8C8285] focus:outline-none focus:ring-1 focus:ring-[#DC2626] focus:bg-white resize-none"
                />
              </div>

              {/* 3. Manager Notification Requirement */}
              <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={cancelManagerNotification}
                    onChange={(e) => setCancelManagerNotification(e.target.checked)}
                    className="mt-0.5 rounded border-gray-300 text-[#D97706] focus:ring-[#D97706] cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold text-[#92400E]">
                      Notify Duty Manager & Waiter immediately (Required)
                    </span>
                    <p className="text-[11px] text-[#B45309] mt-0.5 leading-relaxed">
                      Instant cancellation alert and audio tone will be dispatched to Duty Manager <strong>Kuruva Mahesh</strong> and table server.
                    </p>
                  </div>
                </label>
              </div>

              {/* Action Buttons: Keep Order (Back) on LHS, Confirm Cancellation on RHS */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCancelModalOrder(null)}
                  className="bg-white hover:bg-[#F8F4F2] text-[#817773] hover:text-[#3C3031] border border-[#EAE3DF] font-semibold text-xs sm:text-sm py-2.5 px-5 rounded-xl transition-colors cursor-pointer select-none shadow-2xs"
                >
                  Keep Order (Back)
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  className="bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer select-none"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Confirm Cancellation</span>
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          FLOATING MANAGER NOTIFICATION TOAST
         ======================================================== */}
      {cancelSuccessToast && (
        <div className="fixed top-6 right-6 z-[120] max-w-sm w-full bg-white rounded-2xl border border-red-200 shadow-2xl p-4 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-red-600 animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-red-700">Manager Notified: Order Cancelled</p>
                <button
                  type="button"
                  onClick={() => setCancelSuccessToast(null)}
                  className="text-gray-400 hover:text-gray-600 p-0.5 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs font-semibold text-[#3C3031] mt-0.5">
                {cancelSuccessToast.orderId} was cancelled
              </p>
              <p className="text-[11px] text-[#817773] mt-0.5 truncate">
                Reason: {cancelSuccessToast.reason}
              </p>
              <div className="mt-2 flex items-center gap-2 text-[10px] text-green-700 font-semibold bg-green-50 px-2 py-0.5 rounded-md border border-green-200">
                <CheckCircle2 className="w-3 h-3 text-green-600" />
                <span>Alert sent to {cancelSuccessToast.manager}</span>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* ========================================================
          MODAL: MANUAL REPORT CREATOR
          Allows Kitchen Staff to manually generate & save reports
         ======================================================== */}
      {manualReportModalOpen && (
        <div
          className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setManualReportModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full border border-[#EAE3DF] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[#B5662C] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-white" />
                <div>
                  <h3 className="font-hanken font-bold text-base sm:text-lg tracking-wide text-white">
                    Create Custom Kitchen Report (Manual Log)
                  </h3>
                  <p className="text-xs text-white/80">
                    Log preparation times, delayed orders, food wastage, and station metrics.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setManualReportModalOpen(false)}
                className="text-white/80 hover:text-white transition-colors cursor-pointer p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveManualReport} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">

              {/* Title & Frequency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1">
                    Report Title <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={manualReportForm.title}
                    onChange={(e) => setManualReportForm({ ...manualReportForm, title: e.target.value })}
                    placeholder="e.g. Evening Rush & Wastage Audit"
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3.5 py-2 text-xs text-[#3C3031] focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1">
                    Report Frequency <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    value={manualReportForm.frequency}
                    onChange={(e) => setManualReportForm({ ...manualReportForm, frequency: e.target.value })}
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3.5 py-2 text-xs text-[#3C3031] focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white cursor-pointer"
                  >
                    <option value="Daily">Daily Report</option>
                    <option value="Weekly">Weekly Report</option>
                    <option value="Monthly">Monthly Report</option>
                  </select>
                </div>
              </div>

              {/* Date & Shift */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1">
                    Report Date <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={manualReportForm.date}
                    onChange={(e) => setManualReportForm({ ...manualReportForm, date: e.target.value })}
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3.5 py-2 text-xs text-[#3C3031] focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1">
                    Kitchen Shift / Timeframe
                  </label>
                  <select
                    value={manualReportForm.shift}
                    onChange={(e) => setManualReportForm({ ...manualReportForm, shift: e.target.value })}
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3.5 py-2 text-xs text-[#3C3031] focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white cursor-pointer"
                  >
                    <option value="Full Day">Full Day (Consolidated)</option>
                    <option value="Morning Shift">Morning Shift (07:00 AM - 03:00 PM)</option>
                    <option value="Evening Shift">Evening Shift (03:00 PM - 11:00 PM)</option>
                    <option value="Night Shift">Night Shift (11:00 PM - 07:00 AM)</option>
                  </select>
                </div>
              </div>

              {/* Station & Audited By */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1">
                    Kitchen Station / Department
                  </label>
                  <select
                    value={manualReportForm.station || 'All Stations'}
                    onChange={(e) => setManualReportForm({ ...manualReportForm, station: e.target.value })}
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3.5 py-2 text-xs text-[#3C3031] focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white cursor-pointer"
                  >
                    <option value="All Stations">All Stations (Consolidated)</option>
                    <option value="Sauté & Pastas">Sauté & Pastas</option>
                    <option value="Grill & Roasts">Grill & Roasts</option>
                    <option value="Pizzas & Breads">Pizzas & Breads</option>
                    <option value="Salads & Cold Prep">Salads & Cold Prep</option>
                    <option value="Fry & Sides">Fry & Sides</option>
                    <option value="Beverage & Dessert">Beverage & Dessert</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3C3031] mb-1">
                    Audited / Logged By
                  </label>
                  <input
                    type="text"
                    value={manualReportForm.createdBy || 'Chef Rahul'}
                    onChange={(e) => setManualReportForm({ ...manualReportForm, createdBy: e.target.value })}
                    placeholder="e.g. Chef Rahul"
                    className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3.5 py-2 text-xs text-[#3C3031] focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white"
                  />
                </div>
              </div>

              {/* 1. Preparation Time & Delayed Orders */}
              <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FEF3C7] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
                  <Clock className="w-4 h-4 text-[#D97706]" />
                  <span>1. Preparation Time & Delays Metrics</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#3C3031] mb-1">Average Prep Time (Minutes)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={manualReportForm.avgPrepTime}
                      onChange={(e) => setManualReportForm({ ...manualReportForm, avgPrepTime: e.target.value })}
                      placeholder="e.g. 11.5"
                      className="w-full bg-white border border-[#EAE3DF] rounded-lg px-3 py-1.5 text-xs text-[#3C3031]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3C3031] mb-1">Delayed Orders Count</label>
                    <input
                      type="number"
                      value={manualReportForm.delayedOrders}
                      onChange={(e) => setManualReportForm({ ...manualReportForm, delayedOrders: e.target.value })}
                      placeholder="e.g. 3"
                      className="w-full bg-white border border-[#EAE3DF] rounded-lg px-3 py-1.5 text-xs text-[#3C3031]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#3C3031] mb-1">Primary Delay Reason</label>
                  <input
                    type="text"
                    value={manualReportForm.delayReason}
                    onChange={(e) => setManualReportForm({ ...manualReportForm, delayReason: e.target.value })}
                    placeholder="e.g. Oven queue at peak lunch service"
                    className="w-full bg-white border border-[#EAE3DF] rounded-lg px-3 py-1.5 text-xs text-[#3C3031]"
                  />
                </div>
              </div>

              {/* 2. Wastage & Spoilage Log */}
              <div className="p-3.5 rounded-xl bg-[#FFF1F2] border border-[#FFE4E6] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#9F1239]">
                  <Trash2 className="w-4 h-4 text-[#E11D48]" />
                  <span>2. Food Wastage & Spoilage Audit</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#3C3031] mb-1">Wasted Ingredient</label>
                    <input
                      type="text"
                      value={manualReportForm.wastageIngredient}
                      onChange={(e) => setManualReportForm({ ...manualReportForm, wastageIngredient: e.target.value })}
                      placeholder="e.g. Tomato"
                      className="w-full bg-white border border-[#EAE3DF] rounded-lg px-3 py-1.5 text-xs text-[#3C3031]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3C3031] mb-1">Wasted Quantity</label>
                    <input
                      type="number"
                      step="0.1"
                      value={manualReportForm.wastageQty}
                      onChange={(e) => setManualReportForm({ ...manualReportForm, wastageQty: e.target.value })}
                      placeholder="e.g. 1.2"
                      className="w-full bg-white border border-[#EAE3DF] rounded-lg px-3 py-1.5 text-xs text-[#3C3031]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3C3031] mb-1">Unit</label>
                    <select
                      value={manualReportForm.wastageUnit}
                      onChange={(e) => setManualReportForm({ ...manualReportForm, wastageUnit: e.target.value })}
                      className="w-full bg-white border border-[#EAE3DF] rounded-lg px-3 py-1.5 text-xs text-[#3C3031]"
                    >
                      <option value="Kg">Kg</option>
                      <option value="L">Litre (L)</option>
                      <option value="Portions">Portions</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#3C3031] mb-1">Wastage Reason</label>
                  <input
                    type="text"
                    value={manualReportForm.wastageReason}
                    onChange={(e) => setManualReportForm({ ...manualReportForm, wastageReason: e.target.value })}
                    placeholder="e.g. Softened texture, trim off-cuts"
                    className="w-full bg-white border border-[#EAE3DF] rounded-lg px-3 py-1.5 text-xs text-[#3C3031]"
                  />
                </div>
              </div>

              {/* 3. Ingredient Consumption & Station Performance (Auto-Calculated based on above inputs) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#1E40AF]">
                      <Boxes className="w-4 h-4 text-[#2563EB]" />
                      <span>3. Total Consumption</span>
                    </div>
                    <span className="text-[10px] font-bold bg-[#DBEAFE] text-[#1E40AF] px-2 py-0.5 rounded-full flex items-center gap-1">
                      <span>✨ Auto-Calculated</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-semibold text-[#3C3031]">
                      Consumed Quantity (Kg)
                    </label>
                    <span className="text-[10px] text-[#64748B]">Auto from Station & Shift</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      value={manualReportForm.consumedQty}
                      onChange={(e) => setManualReportForm({ ...manualReportForm, consumedQty: e.target.value })}
                      className="w-full bg-white border border-[#BFDBFE] font-bold text-sm text-[#1E40AF] rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#64748B]">Kg</span>
                  </div>
                  <p className="text-[10px] text-[#64748B] italic">
                    Derived from {manualReportForm.station || 'All Stations'} ({manualReportForm.shift || 'Full Day'}).
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#15803D]">
                      <Activity className="w-4 h-4 text-[#16A34A]" />
                      <span>4. Station Performance Score</span>
                    </div>
                    <span className="text-[10px] font-bold bg-[#DCFCE7] text-[#15803D] px-2 py-0.5 rounded-full flex items-center gap-1">
                      <span>✨ Auto-Calculated</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-semibold text-[#3C3031]">
                      Efficiency Score (%)
                    </label>
                    <span className="text-[10px] text-[#64748B]">Auto from Speed & Delays</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="50"
                      max="100"
                      step="0.1"
                      value={manualReportForm.stationScore}
                      onChange={(e) => setManualReportForm({ ...manualReportForm, stationScore: e.target.value })}
                      className="w-full bg-white border border-[#BBF7D0] font-bold text-sm text-[#15803D] rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#16A34A]"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#64748B]">%</span>
                  </div>
                  <p className="text-[10px] text-[#64748B] italic">
                    Auto-computed based on {manualReportForm.avgPrepTime || '11.5'}m prep speed & {manualReportForm.delayedOrders || '0'} delays.
                  </p>
                </div>
              </div>

              {/* Chef Notes */}
              <div>
                <label className="block text-xs font-bold text-[#3C3031] mb-1">
                  Chef Observations & Audit Notes
                </label>
                <textarea
                  rows={2}
                  value={manualReportForm.notes}
                  onChange={(e) => setManualReportForm({ ...manualReportForm, notes: e.target.value })}
                  placeholder="Service observations, recipe adherence, equipment notes..."
                  className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl p-3 text-xs text-[#3C3031] focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#EAE3DF]">
                <button
                  type="button"
                  onClick={() => setManualReportModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#817773] hover:text-[#3C3031] hover:bg-[#F8F4F2] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs py-2.5 px-6 rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Save & Generate Report</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: REPORT DETAIL VIEW
          Inspect any saved report and export to Excel
         ======================================================== */}
      {selectedReportView && (
        <div
          className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setSelectedReportView(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full border border-[#EAE3DF] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#B5662C] to-[#92421B] text-white px-6 py-4 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/20">
                  <FileSpreadsheet className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-hanken font-bold text-base text-white leading-tight">
                    {selectedReportView.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-xs text-white/85 font-medium">
                    <span className="font-mono bg-black/20 px-1.5 py-0.5 rounded text-[10px] tracking-wide border border-white/10">
                      {selectedReportView.id}
                    </span>
                    <span>•</span>
                    <span>{selectedReportView.date}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReportView(null)}
                className="text-white/80 hover:text-white transition-colors cursor-pointer p-1.5 rounded-lg hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs max-h-[82vh] overflow-y-auto">
              {/* Header Metadata Pill Bar */}
              <div className="flex items-center justify-between bg-[#F8F4F2] p-3 rounded-xl border border-[#EAE3DF]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#EAE3DF] flex items-center justify-center text-[#B5662C] shadow-2xs">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[#817773] block text-[10px] uppercase font-bold tracking-wider">Audit Timeline</span>
                    <strong className="text-[#3C3031] text-xs">{selectedReportView.date}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-[#FCF3EB] text-[#B5662C] border border-[#F3DFC9] font-bold px-2.5 py-1 rounded-full text-xs shadow-2xs">
                    {selectedReportView.frequency} Report
                  </span>
                  <span className="bg-white text-[#5C5051] border border-[#EAE3DF] font-semibold px-2.5 py-1 rounded-full text-xs shadow-2xs">
                    {selectedReportView.shift || 'Full Day'}
                  </span>
                </div>
              </div>

              {/* 4 Detail Metric Cards Grid */}
              <div className="grid grid-cols-2 gap-3.5">
                {/* Card 1: Prep Speed & Delays */}
                <div className="p-3.5 rounded-xl bg-[#FFFDF7] border border-[#FDE68A] shadow-2xs flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-bold text-[#92400E] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#D97706]" />
                        Prep Speed & Delays
                      </span>
                      <span className="text-[10px] font-medium text-[#B45309] bg-[#FEF3C7] px-1.5 py-0.5 rounded border border-[#FDE68A]">
                        ≤ 15m Target
                      </span>
                    </div>
                    <div className="text-xl font-extrabold text-[#3C3031] font-hanken tracking-tight">
                      {selectedReportView.avgPrepTime}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#FEF3C7]/90 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#817773]">Delayed Orders:</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[11px] bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] px-1.5 py-0.5 rounded">
                        <AlertTriangle className="w-3 h-3" />
                        {selectedReportView.delayedOrders} Orders
                      </span>
                    </div>
                    {selectedReportView.delayReason && (
                      <p className="text-[10px] text-[#817773] bg-[#FEF3C7]/50 p-1.5 rounded border border-[#FDE68A]/60 italic leading-snug">
                        <strong className="font-semibold not-italic text-[#92400E]">Reason: </strong>
                        {selectedReportView.delayReason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card 2: Food Wastage Log */}
                <div className="p-3.5 rounded-xl bg-[#FFF9FA] border border-[#FECDD3] shadow-2xs flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-bold text-[#9F1239] flex items-center gap-1.5">
                        <Trash2 className="w-3.5 h-3.5 text-[#E11D48]" />
                        Food Wastage Log
                      </span>
                      <span className="text-[10px] font-medium text-[#BE123C] bg-[#FFE4E6] px-1.5 py-0.5 rounded border border-[#FECDD3]">
                        Waste Audit
                      </span>
                    </div>
                    <div className="text-xl font-extrabold text-[#E11D48] font-hanken tracking-tight">
                      {selectedReportView.totalWastage}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#FFE4E6]/90 space-y-1.5">
                    {selectedReportView.wastageIngredient && (
                      <div className="text-xs text-[#3C3031] font-semibold flex items-center gap-1.5 truncate" title={selectedReportView.wastageIngredient}>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48] shrink-0"></span>
                        <span className="truncate">{selectedReportView.wastageIngredient}</span>
                      </div>
                    )}
                    {selectedReportView.wastageReason && (
                      <p className="text-[10px] text-[#817773] bg-[#FFE4E6]/50 p-1.5 rounded border border-[#FECDD3]/60 italic leading-snug">
                        <strong className="font-semibold not-italic text-[#9F1239]">Cause: </strong>
                        {selectedReportView.wastageReason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card 3: Total Consumption */}
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#BFDBFE] shadow-2xs flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-bold text-[#1E40AF] flex items-center gap-1.5">
                        <Boxes className="w-3.5 h-3.5 text-[#2563EB]" />
                        Total Consumption
                      </span>
                      <span className="text-[10px] font-medium text-[#1E40AF] bg-[#DBEAFE] px-1.5 py-0.5 rounded border border-[#BFDBFE]">
                        Stock Burn
                      </span>
                    </div>
                    <div className="text-xl font-extrabold text-[#1E40AF] font-hanken tracking-tight">
                      {selectedReportView.consumption}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#DBEAFE]/90 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#817773] text-[11px]">Recipe Adherence:</span>
                      <span className="font-bold text-[#1E40AF] text-[11px] bg-blue-100/70 border border-blue-200 px-1.5 py-0.5 rounded">
                        98% Optimal
                      </span>
                    </div>
                    <p className="text-[10px] text-[#64748B] italic">Usage reconciled against menu BOM recipes</p>
                  </div>
                </div>

                {/* Card 4: Station Performance */}
                <div className="p-3.5 rounded-xl bg-[#F9FDFB] border border-[#BBF7D0] shadow-2xs flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-bold text-[#15803D] flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-[#16A34A]" />
                        Station Performance
                      </span>
                      <span className="text-[10px] font-medium text-[#15803D] bg-[#DCFCE7] px-1.5 py-0.5 rounded border border-[#BBF7D0]">
                        Audit Score
                      </span>
                    </div>
                    <div className="text-xl font-extrabold text-[#15803D] font-hanken tracking-tight">
                      {selectedReportView.stationScore}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#DCFCE7]/90 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#817773] text-[11px]">Station Audited:</span>
                      <span className="font-semibold text-[#15803D] text-[11px] bg-emerald-100/70 border border-emerald-200 px-1.5 py-0.5 rounded truncate max-w-[120px]">
                        {selectedReportView.station || 'All Stations'}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#64748B] italic">Throughput speed & plating quality checks</p>
                  </div>
                </div>
              </div>

              {/* Auditor Certification & Chef Notes */}
              <div className="p-4 rounded-xl bg-[#F8F4F2] border border-[#EAE3DF] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#FCF3EB] border border-[#F3DFC9] flex items-center justify-center text-[#B5662C] shadow-2xs">
                      <ChefHat className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[#817773] text-[10px] uppercase font-bold tracking-wider block">Audited & Certified By</span>
                      <strong className="text-[#3C3031] text-xs">{selectedReportView.createdBy}</strong>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D] bg-[#DCFCE7] border border-[#BBF7D0] px-2.5 py-0.5 rounded-full shadow-2xs">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Certified Audit
                  </span>
                </div>

                {selectedReportView.notes && (
                  <div className="pt-2.5 border-t border-[#EAE3DF]">
                    <div className="flex items-center gap-1.5 mb-1 text-[#817773] font-bold text-[11px]">
                      <MessageSquare className="w-3.5 h-3.5 text-[#B5662C]" />
                      <span>Chef Audit Observations & Shift Notes:</span>
                    </div>
                    <p className="text-[#3C3031] text-xs leading-relaxed bg-white p-3 rounded-xl border border-[#EAE3DF] shadow-2xs font-normal">
                      "{selectedReportView.notes}"
                    </p>
                  </div>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    exportKitchenReportsToPDF(selectedReportView.frequency.toLowerCase(), [selectedReportView]);
                  }}
                  className="flex-1 bg-[#B5662C] hover:bg-[#9A4A22] text-white font-bold text-xs py-2.5 px-3.5 rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:shadow-sm"
                >
                  <Download className="w-4 h-4 stroke-[2.5]" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportKitchenReportToExcel(selectedReportView.frequency.toLowerCase(), selectedReportView);
                  }}
                  className="bg-[#107C41] hover:bg-[#0E6C38] text-white font-bold text-xs py-2.5 px-3.5 rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:shadow-sm"
                >
                  <Download className="w-4 h-4 stroke-[2.5]" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReportView(null)}
                  className="bg-white hover:bg-[#F8F4F2] text-[#5C5051] hover:text-[#3C3031] border border-[#EAE3DF] font-semibold text-xs py-2.5 px-4 rounded-xl transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default KitchenPortal;
