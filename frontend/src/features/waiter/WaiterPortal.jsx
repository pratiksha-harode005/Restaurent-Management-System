import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore, DEMO_USERS } from '../../store/store';
import { formatCurrency } from '../../utils/helpers';
const formatRupee = (amount) => `₹${Number(amount || 0).toFixed(2)}`;
import {
  buildReservationMonitoringRows,
  normalizeTableNumber,
  readTableStatusOverrides,
  writeTableStatusOverride,
  TABLE_STATUS_OVERRIDES_KEY
} from '../../utils/tableReservations';
import Input from '../../components/common/Input';
import TopbarDateFilter from '../../components/common/TopbarDateFilter';
import { LiveClockPill, PortalNotificationBell } from '../../components/common/PortalTopbarWidgets';
import FoodTypeSymbol, { resolveDishIsVeg } from '../../components/common/FoodTypeSymbol';
import { DISH_CUSTOMIZATION_OPTIONS, buildCustomizationText } from '../customer/menuCustomization';
import { PUBLIC_MENU_DISHES } from '../public/MenuPage';
import { getOrderNetAmount, getTableAdvanceDeduction, shouldDeductTableAdvance } from '../../utils/tableReservations';
import { computeOrderWaitingPriority, usePriorityNowTick } from '../../utils/orderPriority';
import { 
  Home,
  ArrowUpDown,
  UtensilsCrossed, 
  ClipboardEdit, 
  CreditCard, 
  Receipt, 
  Settings, 
  LogOut, 
  Calendar, 
  Bell, 
  ChevronDown, 
  ChevronLeft,
  ChevronRight, 
  Clock, 
  CheckCircle2, 
  Utensils, 
  LayoutGrid, 
  ChefHat, 
  Check, 
  Eye, 
  Plus, 
  Search, 
  X, 
  Menu, 
  Printer, 
  CheckCheck,
  Send,
  Coffee,
  User as UserIcon,
  Users,
  Layers,
  Star,
  Headphones,
  FileText,
  ShoppingCart,
  Laptop,
  Filter,
  Camera,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Pencil,
  IdCard,
  Building2,
  Upload,
  Trash2
} from 'lucide-react';

const normalizeWaiterName = (value) => {
  const name = String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
  return name === 'rohit sharma' ? 'rohit' : name;
};

const WAITER_WEEKDAY_OPTIONS = ['Tue', 'Wed', 'Thu', 'Fri'];
const WAITER_KITCHEN_STATIONS = [
  'Starter Station',
  'Hot Kitchen',
  'Beverage Station',
  'Italian Kitchen',
  'Grill & Fry Station',
  'Japanese Kitchen',
  'Chinese Wok Station',
  'Bakery & Dessert Station'
];
const WAITER_STATION_BY_ID = {
  'ST-01': 'Hot Kitchen',
  'ST-02': 'Hot Kitchen',
  'ST-03': 'Starter Station',
  'ST-04': 'Grill & Fry Station',
  'ST-05': 'Bakery & Dessert Station',
  'ST-06': 'Beverage Station'
};
const mapWaiterKitchenStation = (stationName) => {
  const value = String(stationName || '').toLowerCase();
  if (value.includes('japan')) return 'Japanese Kitchen';
  if (value.includes('chinese') || value.includes('wok')) return 'Chinese Wok Station';
  if (value.includes('beverage') || value.includes('bar') || value.includes('drink')) return 'Beverage Station';
  if (value.includes('bakery') || value.includes('dessert') || value.includes('pastry') || value.includes('pizza')) return 'Bakery & Dessert Station';
  if (value.includes('grill') || value.includes('fry') || value.includes('rotisserie')) return 'Grill & Fry Station';
  if (value.includes('italian') || value.includes('pasta') || value.includes('risotto')) return 'Italian Kitchen';
  if (value.includes('starter') || value.includes('appetizer') || value.includes('salad') || value.includes('soup')) return 'Starter Station';
  if (value.includes('hot') || value.includes('curry') || value.includes('main') || value.includes('tandoor')) return 'Hot Kitchen';
  return '';
};
const inferWaiterDishStation = (dish, foodMasterItem, stationById) => {
  const assignedStation = dish?.station || dish?.stationName || stationById[dish?.stationId] ||
    foodMasterItem?.station || foodMasterItem?.stationName || stationById[foodMasterItem?.stationId];
  const mappedAssignedStation = mapWaiterKitchenStation(assignedStation);
  if (mappedAssignedStation) return mappedAssignedStation;

  const categoryText = [dish?.category, dish?.subcategory].filter(Boolean).join(' ').toLowerCase();
  const searchText = [dish?.name, dish?.category, dish?.subcategory, ...(Array.isArray(dish?.tags) ? dish.tags : [])]
    .filter(Boolean).join(' ').toLowerCase();
  if (/pizza/.test(String(dish?.name || '').toLowerCase())) return 'Bakery & Dessert Station';
  if (/dessert|bakery|pastry/.test(categoryText)) return 'Bakery & Dessert Station';
  if (/beverage|drink|wine/.test(categoryText)) return 'Beverage Station';
  if (/japanese/.test(categoryText)) return 'Japanese Kitchen';
  if (/chinese/.test(categoryText)) return 'Chinese Wok Station';
  if (/starter|appetizer|salad|soup/.test(categoryText)) return 'Starter Station';
  if (/italian/.test(categoryText)) return 'Italian Kitchen';
  if (/japanese|sushi|aburi|unagi|ikura/.test(searchText)) return 'Japanese Kitchen';
  if (/chinese|wok|bao|dumpling|szechuan|szechuan/.test(searchText)) return 'Chinese Wok Station';
  if (/beverage|drink|wine|coffee|tea|mocktail|espresso|cappuccino/.test(searchText)) return 'Beverage Station';
  if (/dessert|cake|pastry|bakery|gelato|tiramisu|fondant|panna cotta|affogato|pizza|naan|bread/.test(searchText)) return 'Bakery & Dessert Station';
  if (/grill|fried|fry|steak|ribeye|burger|lamb|salmon|roast/.test(searchText)) return 'Grill & Fry Station';
  if (/italian|pasta|risotto|lasagna|carbonara|alfredo|parmigiana/.test(searchText)) return 'Italian Kitchen';
  if (/starter|appetizer|salad|soup|tikka|mushroom|scallop|bao|taco/.test(searchText)) return 'Starter Station';
  return 'Hot Kitchen';
};
const WAITER_WEEKEND_OPTIONS = ['Sat', 'Sun'];
const WAITER_WORKING_DAY_OPTIONS = [...WAITER_WEEKDAY_OPTIONS, ...WAITER_WEEKEND_OPTIONS];
const WAITER_WEEKDAY_TIME_OPTIONS = ['10:00 AM - 03:00 PM', '03:00 PM - 09:00 PM'];
const WAITER_WEEKEND_TIME_OPTIONS = ['09:00 AM - 02:00 PM', '02:00 PM - 10:00 PM'];
const WEEKLY_ASSIGNMENT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const getCurrentWeekKey = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const getScheduledShiftTime = (shift, day) => {
  if (day === 'Sat' || day === 'Sun') {
    return shift === 'Evening' ? WAITER_WEEKEND_TIME_OPTIONS[1] : WAITER_WEEKEND_TIME_OPTIONS[0];
  }
  return shift === 'Evening' ? WAITER_WEEKDAY_TIME_OPTIONS[1] : WAITER_WEEKDAY_TIME_OPTIONS[0];
};

const normalizeWaiterShift = (shift) => {
  const s = String(shift || '');
  if (s === 'Evening' || s === 'Evening_2_10' || s === 'Night' || s === 'Weekend Shift' || s.startsWith('Evening')) return 'Evening';
  return 'Morning';
};

const getWaiterAssignmentSchedule = (entry) => {
  const sourceShift = entry.assignedShift || 'Morning';
  const normalizedShift = normalizeWaiterShift(sourceShift);
  const sourceWeekendShift = entry.weekendShift || (
    entry.weekendTime === '02:00 PM - 10:00 PM' ? 'Evening' :
      entry.weekendTime === '09:00 AM - 02:00 PM' ? 'Morning' : normalizedShift
  );
  const normalizedWeekendShift = normalizeWaiterShift(sourceWeekendShift);
  const fallbackWeekdayTime = normalizedShift === 'Evening' ? '03:00 PM - 09:00 PM' : '10:00 AM - 03:00 PM';
  const fallbackWeekendTime = normalizedWeekendShift === 'Evening' ? '02:00 PM - 10:00 PM' : '09:00 AM - 02:00 PM';
  const wasLegacyMonToSatWeek =
    !entry.workingDays?.includes('Sun') &&
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].every((day) => entry.workingDays?.includes(day));
  const selectedDays = Array.isArray(entry.workingDays)
    ? WAITER_WORKING_DAY_OPTIONS.filter((day) => entry.workingDays.includes(day))
    : [];
  const resolvedDays = wasLegacyMonToSatWeek
    ? [...WAITER_WORKING_DAY_OPTIONS]
    : selectedDays.length ? selectedDays : [...WAITER_WORKING_DAY_OPTIONS];
  return {
    assignedShift: normalizedShift,
    weekendShift: normalizedWeekendShift,
    assignedTime: WAITER_WEEKDAY_TIME_OPTIONS.includes(entry.assignedTime) ? entry.assignedTime : fallbackWeekdayTime,
    weekendTime: fallbackWeekendTime,
    workingDays: resolvedDays
  };
};

const formatAssignedWorkingDays = (table) => {
  if (Array.isArray(table.weeklyScheduleDetails)) {
    const days = table.weeklyScheduleDetails.map((detail) => detail.day);
    return WEEKLY_ASSIGNMENT_DAYS.filter((day) => days.includes(day)).join(', ') || 'No days selected';
  }
  const days = Array.isArray(table.workingDays) ? table.workingDays : [];
  if (days.length === WAITER_WORKING_DAY_OPTIONS.length) return 'Tue - Sun (All 6 Days)';
  return days.length ? days.join(', ') : 'No days selected';
};

const formatWaiterAssignedShiftTimes = (table) => {
  if (Array.isArray(table.weeklyScheduleDetails)) {
    const groups = new Map();
    table.weeklyScheduleDetails.forEach(({ day, shift, time }) => {
      const key = `${shift}|${time}`;
      groups.set(key, [...(groups.get(key) || []), day]);
    });
    return [...groups.entries()].map(([key, days]) => {
      const [shift, time] = key.split('|');
      return `${days.join(', ')} ${shift}: ${time}`;
    }).join(' • ');
  }
  const days = Array.isArray(table.workingDays) ? table.workingDays : [];
  const weekdays = WAITER_WEEKDAY_OPTIONS.filter((day) => days.includes(day));
  const weekend = WAITER_WEEKEND_OPTIONS.filter((day) => days.includes(day));
  const parts = [];
  if (weekdays.length) {
    const label = weekdays.length === WAITER_WEEKDAY_OPTIONS.length ? 'Tue - Fri' : weekdays.join(', ');
    parts.push(`${label} ${table.assignedShift}: ${table.assignedTime}`);
  }
  if (weekend.length) {
    const label = weekend.length === WAITER_WEEKEND_OPTIONS.length ? 'Sat - Sun' : weekend.join(', ');
    parts.push(`${label} ${table.weekendShift}: ${table.weekendTime}`);
  }
  return parts.join(' • ') || table.assignedTime;
};

const formatWaiterAssignedShifts = (table) => {
  if (Array.isArray(table.weeklyScheduleDetails)) {
    const groups = new Map();
    table.weeklyScheduleDetails.forEach(({ day, shift }) => {
      groups.set(shift, [...(groups.get(shift) || []), day]);
    });
    return [...groups.entries()].map(([shift, days]) => `${days.join(', ')} ${shift}`).join(' • ');
  }
  const days = Array.isArray(table.workingDays) ? table.workingDays : [];
  const weekdays = WAITER_WEEKDAY_OPTIONS.filter((day) => days.includes(day));
  const weekend = WAITER_WEEKEND_OPTIONS.filter((day) => days.includes(day));
  const parts = [];
  if (weekdays.length) {
    const label = weekdays.length === WAITER_WEEKDAY_OPTIONS.length ? 'Tue - Fri' : weekdays.join(', ');
    parts.push(`${label} ${table.assignedShift}`);
  }
  if (weekend.length) {
    const label = weekend.length === WAITER_WEEKEND_OPTIONS.length ? 'Sat - Sun' : weekend.join(', ');
    parts.push(`${label} ${table.weekendShift}`);
  }
  return parts.join(' • ') || table.assignedShift;
};

// Custom Bill Icon with Rupee matching Reference Image 1 exactly
const BillReceiptIcon = ({ className = "w-7 h-7" }) => (
  <svg 
    className={className} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <line x1="8" y1="7" x2="11" y2="7" />
    <line x1="8" y1="10" x2="11" y2="10" />
    <line x1="8" y1="13" x2="11" y2="13" />
    <text x="13.5" y="12" fill="currentColor" stroke="none" fontSize="8" fontWeight="bold">₹</text>
  </svg>
);

// Custom Cash Register / POS Icon for Open Bills Card
const CashRegisterIcon = ({ className = "w-6 h-6" }) => (
  <svg 
    className={className} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <rect x="3" y="11" width="18" height="10" rx="2" />
    <path d="M7 11V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4" />
    <circle cx="12" cy="16" r="2" />
    <line x1="8" y1="16" x2="8.01" y2="16" />
    <line x1="16" y1="16" x2="16.01" y2="16" />
  </svg>
);

// Custom Cloche / Food Dome SVG matching Reference Design exactly
const ClocheIcon = ({ className = "w-6 h-6" }) => (
  <svg 
    className={className} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M12 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
    <path d="M12 4v1.5" />
    <path d="M3 17h18a9 9 0 0 0-18 0z" />
    <path d="M2 17.5h20" />
    <path d="M4 20h16" />
  </svg>
);

// Initial 30 Orders matching the user's reference screenshot exactly:
// Served: 12, Ready: 8, Preparing: 6, Pending: 4 -> Total: 30
const INITIAL_MY_ORDERS = [
  {
    id: 'ORD-101',
    tableNo: 'T01',
    customerName: 'Sophia Montgomery',
    orderType: 'Customer Online',
    items: 'Pizza, Burger',
    orderTime: '07:10 PM',
    status: 'Preparing',
    totalAmount: 850,
    itemDetails: [
      { name: 'Wood-Fired Truffle Pizza', qty: 1, price: 550 },
      { name: 'Classic Smash Burger', qty: 1, price: 300 }
    ],
    notes: 'Less spicy, extra napkins'
  },
  {
    id: 'ORD-102',
    tableNo: 'T02',
    customerName: 'Daniel Kim',
    orderType: 'Waiter Added',
    items: 'Pasta, Soup',
    orderTime: '07:20 PM',
    status: 'Ready',
    totalAmount: 820,
    itemDetails: [
      { name: 'Creamy Fettuccine Alfredo', qty: 1, price: 520 },
      { name: 'Wild Mushroom Truffle Soup', qty: 1, price: 300 }
    ],
    notes: 'Serve soup hot before pasta'
  },
  {
    id: 'ORD-103',
    tableNo: 'T03',
    customerName: 'Olivia Wilson',
    orderType: 'Customer Online',
    items: 'Pizza',
    orderTime: '07:25 PM',
    status: 'Completed',
    totalAmount: 450,
    itemDetails: [
      { name: 'Margherita Basil Pizza', qty: 1, price: 450 }
    ],
    notes: 'Window table, birthday dessert later'
  },
  {
    id: 'ORD-104',
    tableNo: 'T04',
    customerName: 'Ava Johnson',
    orderType: 'Waiter Added',
    items: 'Burger, Fries',
    orderTime: '07:30 PM',
    status: 'Pending',
    totalAmount: 620,
    itemDetails: [
      { name: 'Double Bacon Cheddar Burger', qty: 1, price: 440 },
      { name: 'Parmesan Herb Truffle Fries', qty: 1, price: 180 }
    ],
    notes: 'No pickles on burger'
  },
  {
    id: 'ORD-105',
    tableNo: 'T05',
    customerName: 'Ethan Brown',
    orderType: 'Customer Online',
    items: 'Pasta',
    orderTime: '07:35 PM',
    status: 'Preparing',
    totalAmount: 420,
    itemDetails: [
      { name: 'Penne Arbiatta', qty: 1, price: 420 }
    ],
    notes: 'Extra parmesan cheese on side'
  },
  {
    id: 'ORD-106',
    tableNo: 'T06',
    customerName: 'Lucas Smith',
    orderType: 'Customer Online',
    items: 'Steak, Wine',
    orderTime: '06:50 PM',
    status: 'Ready',
    totalAmount: 1450,
    itemDetails: [
      { name: 'Dry-Aged Ribeye', qty: 1, price: 1200 },
      { name: 'House Red Wine', qty: 1, price: 250 }
    ]
  },
  {
    id: 'ORD-107',
    tableNo: 'T01',
    customerName: 'Chloe Bennett',
    orderType: 'Waiter Added',
    items: 'Salad, Mocktail',
    orderTime: '06:40 PM',
    status: 'Completed',
    totalAmount: 520,
    itemDetails: [
      { name: 'Caesar Salad', qty: 1, price: 340 },
      { name: 'Berry Fizz Mocktail', qty: 1, price: 180 }
    ]
  },
  {
    id: 'ORD-108',
    tableNo: 'T07',
    customerName: 'Liam Taylor',
    orderType: 'Customer Online',
    items: 'Tacos, Nachos',
    orderTime: '07:40 PM',
    status: 'Pending',
    totalAmount: 780,
    itemDetails: [
      { name: 'Crispy Fish Tacos', qty: 1, price: 480 },
      { name: 'Loaded Nachos', qty: 1, price: 300 }
    ]
  },
  {
    id: 'ORD-109',
    tableNo: 'T08',
    customerName: 'Emma Watson',
    orderType: 'Waiter Added',
    items: 'Risotto, Tiramisu',
    orderTime: '07:05 PM',
    status: 'Ready',
    totalAmount: 960,
    itemDetails: [
      { name: 'Saffron Risotto', qty: 1, price: 620 },
      { name: 'Classic Tiramisu', qty: 1, price: 340 }
    ]
  },
  {
    id: 'ORD-110',
    tableNo: 'T02',
    customerName: 'Noah Davis',
    orderType: 'Customer Online',
    items: 'Grilled Salmon',
    orderTime: '06:30 PM',
    status: 'Completed',
    totalAmount: 1100,
    itemDetails: [
      { name: 'Atlantic Grilled Salmon', qty: 1, price: 1100 }
    ]
  },
  {
    id: 'ORD-111',
    tableNo: 'T03',
    customerName: 'Mason Miller',
    orderType: 'Customer Online',
    items: 'Chicken Wings, Beer',
    orderTime: '07:45 PM',
    status: 'Pending',
    totalAmount: 690,
    itemDetails: [
      { name: 'BBQ Wings', qty: 1, price: 450 },
      { name: 'Craft IPA', qty: 1, price: 240 }
    ]
  },
  {
    id: 'ORD-112',
    tableNo: 'T04',
    customerName: 'Mia Wilson',
    orderType: 'Waiter Added',
    items: 'Dumplings, Noodles',
    orderTime: '07:12 PM',
    status: 'Preparing',
    totalAmount: 740,
    itemDetails: [
      { name: 'Steamed Dim Sum', qty: 1, price: 380 },
      { name: 'Dan Dan Noodles', qty: 1, price: 360 }
    ]
  },
  {
    id: 'ORD-113',
    tableNo: 'T05',
    customerName: 'James Anderson',
    orderType: 'Customer Online',
    items: 'Lamb Chops',
    orderTime: '07:18 PM',
    status: 'Ready',
    totalAmount: 1350,
    itemDetails: [
      { name: 'Herb Crusted Lamb Chops', qty: 1, price: 1350 }
    ]
  },
  {
    id: 'ORD-114',
    tableNo: 'T06',
    customerName: 'Isabella Garcia',
    orderType: 'Waiter Added',
    items: 'Bruschetta, Lasagna',
    orderTime: '06:25 PM',
    status: 'Completed',
    totalAmount: 890,
    itemDetails: [
      { name: 'Tomato Basil Bruschetta', qty: 1, price: 310 },
      { name: 'Beef Lasagna', qty: 1, price: 580 }
    ]
  },
  {
    id: 'ORD-115',
    tableNo: 'T07',
    customerName: 'Benjamin Martinez',
    orderType: 'Customer Online',
    items: 'Cheesecake, Coffee',
    orderTime: '06:15 PM',
    status: 'Completed',
    totalAmount: 480,
    itemDetails: [
      { name: 'NY Cheesecake', qty: 1, price: 320 },
      { name: 'Cappuccino', qty: 1, price: 160 }
    ]
  },
  {
    id: 'ORD-116',
    tableNo: 'T08',
    customerName: 'Harper Robinson',
    orderType: 'Waiter Added',
    items: 'Sea Bass, Sparkling Water',
    orderTime: '07:22 PM',
    status: 'Preparing',
    totalAmount: 1250,
    itemDetails: [
      { name: 'Pan Seared Sea Bass', qty: 1, price: 1100 },
      { name: 'San Pellegrino', qty: 1, price: 150 }
    ]
  },
  {
    id: 'ORD-117',
    tableNo: 'T01',
    customerName: 'Evelyn Clark',
    orderType: 'Customer Online',
    items: 'Club Sandwich, Ice Tea',
    orderTime: '06:05 PM',
    status: 'Completed',
    totalAmount: 510,
    itemDetails: [
      { name: 'Triple Decker Club', qty: 1, price: 360 },
      { name: 'Peach Ice Tea', qty: 1, price: 150 }
    ]
  },
  {
    id: 'ORD-118',
    tableNo: 'T02',
    customerName: 'Alexander White',
    orderType: 'Waiter Added',
    items: 'Truffle Mac & Cheese',
    orderTime: '07:28 PM',
    status: 'Ready',
    totalAmount: 590,
    itemDetails: [
      { name: 'Truffle Mac & Cheese', qty: 1, price: 590 }
    ]
  },
  {
    id: 'ORD-119',
    tableNo: 'T03',
    customerName: 'Charlotte Harris',
    orderType: 'Customer Online',
    items: 'Avocado Toast, Green Juice',
    orderTime: '05:50 PM',
    status: 'Completed',
    totalAmount: 460,
    itemDetails: [
      { name: 'Sourdough Avocado Toast', qty: 1, price: 320 },
      { name: 'Cold Pressed Green Juice', qty: 1, price: 140 }
    ]
  },
  {
    id: 'ORD-120',
    tableNo: 'T04',
    customerName: 'Henry Lewis',
    orderType: 'Waiter Added',
    items: 'Fish & Chips',
    orderTime: '07:32 PM',
    status: 'Pending',
    totalAmount: 640,
    itemDetails: [
      { name: 'Crispy Beer Battered Fish & Chips', qty: 1, price: 640 }
    ]
  },
  {
    id: 'ORD-121',
    tableNo: 'T05',
    customerName: 'Amelia Walker',
    orderType: 'Customer Online',
    items: 'Prawn Tempura',
    orderTime: '07:15 PM',
    status: 'Ready',
    totalAmount: 720,
    itemDetails: [
      { name: 'Crispy Prawn Tempura', qty: 1, price: 720 }
    ]
  },
  {
    id: 'ORD-122',
    tableNo: 'T06',
    customerName: 'Sebastian Hall',
    orderType: 'Waiter Added',
    items: 'Ribs, Slaw',
    orderTime: '05:40 PM',
    status: 'Completed',
    totalAmount: 1180,
    itemDetails: [
      { name: 'Smoked BBQ Pork Ribs', qty: 1, price: 980 },
      { name: 'House Apple Slaw', qty: 1, price: 200 }
    ]
  },
  {
    id: 'ORD-123',
    tableNo: 'T07',
    customerName: 'Grace Allen',
    orderType: 'Customer Online',
    items: 'Greek Salad',
    orderTime: '05:35 PM',
    status: 'Completed',
    totalAmount: 390,
    itemDetails: [
      { name: 'Classic Greek Feta Salad', qty: 1, price: 390 }
    ]
  },
  {
    id: 'ORD-124',
    tableNo: 'T08',
    customerName: 'Jack Young',
    orderType: 'Waiter Added',
    items: 'Steak Tartare',
    orderTime: '07:19 PM',
    status: 'Ready',
    totalAmount: 850,
    itemDetails: [
      { name: 'Prime Beef Steak Tartare', qty: 1, price: 850 }
    ]
  },
  {
    id: 'ORD-125',
    tableNo: 'T01',
    customerName: 'Zoe King',
    orderType: 'Customer Online',
    items: 'Chocolate Lava Cake',
    orderTime: '05:20 PM',
    status: 'Completed',
    totalAmount: 380,
    itemDetails: [
      { name: 'Molten Lava Cake with Gelato', qty: 1, price: 380 }
    ]
  },
  {
    id: 'ORD-126',
    tableNo: 'T02',
    customerName: 'Samuel Wright',
    orderType: 'Waiter Added',
    items: 'Duck Confit',
    orderTime: '07:24 PM',
    status: 'Preparing',
    totalAmount: 1290,
    itemDetails: [
      { name: 'Slow Cooked Duck Confit', qty: 1, price: 1290 }
    ]
  },
  {
    id: 'ORD-127',
    tableNo: 'T03',
    customerName: 'Ella Scott',
    orderType: 'Customer Online',
    items: 'Lobster Roll',
    orderTime: '07:26 PM',
    status: 'Ready',
    totalAmount: 1490,
    itemDetails: [
      { name: 'Maine Butter Lobster Roll', qty: 1, price: 1490 }
    ]
  },
  {
    id: 'ORD-128',
    tableNo: 'T04',
    customerName: 'William Green',
    orderType: 'Waiter Added',
    items: 'Beef Sliders',
    orderTime: '05:10 PM',
    status: 'Completed',
    totalAmount: 580,
    itemDetails: [
      { name: 'Trio of Wagyu Sliders', qty: 1, price: 580 }
    ]
  },
  {
    id: 'ORD-129',
    tableNo: 'T05',
    customerName: 'Lily Adams',
    orderType: 'Customer Online',
    items: 'Churros, Hot Chocolate',
    orderTime: '05:05 PM',
    status: 'Completed',
    totalAmount: 360,
    itemDetails: [
      { name: 'Cinnamon Sugar Churros', qty: 1, price: 240 },
      { name: 'Thick Belgian Hot Cocoa', qty: 1, price: 120 }
    ]
  },
  {
    id: 'ORD-130',
    tableNo: 'T06',
    customerName: 'David Baker',
    orderType: 'Waiter Added',
    items: 'Espresso Martini',
    orderTime: '05:00 PM',
    status: 'Completed',
    totalAmount: 490,
    itemDetails: [
      { name: 'Signature Espresso Martini', qty: 1, price: 490 }
    ]
  }
];

// Initial 18 Bills matching Reference Image 1 exactly:
// Total Bills: 18, Paid Bills: 14, Pending Bills: 4, Open Bills: 6
const INITIAL_BILLS = [
  {
    billNo: 'BIL-001',
    orderId: 'ORD-101',
    tableNo: 'T01',
    customerName: 'Sophia Montgomery',
    totalAmount: 850,
    paymentStatus: 'Paid',
    billTime: '07:35 PM',
    paymentMethod: 'UPI / QR',
    items: [
      { name: 'Wood-Fired Truffle Pizza', qty: 1, price: 550 },
      { name: 'Classic Smash Burger', qty: 1, price: 300 }
    ],
    subtotal: 809.52,
    tax: 40.48
  },
  {
    billNo: 'BIL-002',
    orderId: 'ORD-102',
    tableNo: 'T02',
    customerName: 'Daniel Kim',
    totalAmount: 820,
    paymentStatus: 'Pending',
    billTime: '07:40 PM',
    paymentMethod: 'Cash',
    items: [
      { name: 'Creamy Fettuccine Alfredo', qty: 1, price: 520 },
      { name: 'Wild Mushroom Truffle Soup', qty: 1, price: 300 }
    ],
    subtotal: 780.95,
    tax: 39.05
  },
  {
    billNo: 'BIL-003',
    orderId: 'ORD-103',
    tableNo: 'T03',
    customerName: 'Olivia Wilson',
    totalAmount: 450,
    paymentStatus: 'Paid',
    billTime: '07:45 PM',
    paymentMethod: 'Credit Card',
    items: [
      { name: 'Margherita Basil Pizza', qty: 1, price: 450 }
    ],
    subtotal: 428.57,
    tax: 21.43
  },
  {
    billNo: 'BIL-004',
    orderId: 'ORD-104',
    tableNo: 'T04',
    customerName: 'Ava Johnson',
    totalAmount: 620,
    paymentStatus: 'Open',
    billTime: '07:50 PM',
    paymentMethod: 'Unpaid / Active Table',
    items: [
      { name: 'Double Bacon Cheddar Burger', qty: 1, price: 440 },
      { name: 'Parmesan Herb Truffle Fries', qty: 1, price: 180 }
    ],
    subtotal: 590.48,
    tax: 29.52
  },
  {
    billNo: 'BIL-005',
    orderId: 'ORD-105',
    tableNo: 'T05',
    customerName: 'Ethan Brown',
    totalAmount: 420,
    paymentStatus: 'Pending',
    billTime: '07:55 PM',
    paymentMethod: 'Customer Online',
    items: [
      { name: 'Penne Arbiatta', qty: 1, price: 420 }
    ],
    subtotal: 400.00,
    tax: 20.00
  },
  {
    billNo: 'BIL-006',
    orderId: 'ORD-106',
    tableNo: 'T06',
    customerName: 'Lucas Smith',
    totalAmount: 1450,
    paymentStatus: 'Paid',
    billTime: '07:15 PM',
    paymentMethod: 'Credit Card',
    items: [{ name: 'Dry-Aged Ribeye', qty: 1, price: 1200 }, { name: 'House Red Wine', qty: 1, price: 250 }],
    subtotal: 1380.95,
    tax: 69.05
  },
  {
    billNo: 'BIL-007',
    orderId: 'ORD-107',
    tableNo: 'T01',
    customerName: 'Chloe Bennett',
    totalAmount: 520,
    paymentStatus: 'Paid',
    billTime: '07:05 PM',
    paymentMethod: 'UPI / QR',
    items: [{ name: 'Caesar Salad', qty: 1, price: 340 }, { name: 'Berry Fizz Mocktail', qty: 1, price: 180 }],
    subtotal: 495.24,
    tax: 24.76
  },
  {
    billNo: 'BIL-008',
    orderId: 'ORD-108',
    tableNo: 'T07',
    customerName: 'Liam Taylor',
    totalAmount: 780,
    paymentStatus: 'Pending',
    billTime: '07:58 PM',
    paymentMethod: 'UPI Pending',
    items: [{ name: 'Crispy Fish Tacos', qty: 1, price: 480 }, { name: 'Loaded Nachos', qty: 1, price: 300 }],
    subtotal: 742.86,
    tax: 37.14
  },
  {
    billNo: 'BIL-009',
    orderId: 'ORD-109',
    tableNo: 'T08',
    customerName: 'Emma Watson',
    totalAmount: 960,
    paymentStatus: 'Paid',
    billTime: '07:22 PM',
    paymentMethod: 'Cash',
    items: [{ name: 'Saffron Risotto', qty: 1, price: 620 }, { name: 'Classic Tiramisu', qty: 1, price: 340 }],
    subtotal: 914.29,
    tax: 45.71
  },
  {
    billNo: 'BIL-010',
    orderId: 'ORD-110',
    tableNo: 'T02',
    customerName: 'Noah Davis',
    totalAmount: 1100,
    paymentStatus: 'Paid',
    billTime: '06:55 PM',
    paymentMethod: 'Credit Card',
    items: [{ name: 'Atlantic Grilled Salmon', qty: 1, price: 1100 }],
    subtotal: 1047.62,
    tax: 52.38
  },
  {
    billNo: 'BIL-011',
    orderId: 'ORD-111',
    tableNo: 'T03',
    customerName: 'Mason Miller',
    totalAmount: 690,
    paymentStatus: 'Pending',
    billTime: '08:02 PM',
    paymentMethod: 'Split Bill',
    items: [{ name: 'BBQ Wings', qty: 1, price: 450 }, { name: 'Craft IPA', qty: 1, price: 240 }],
    subtotal: 657.14,
    tax: 32.86
  },
  {
    billNo: 'BIL-012',
    orderId: 'ORD-112',
    tableNo: 'T04',
    customerName: 'Mia Wilson',
    totalAmount: 740,
    paymentStatus: 'Paid',
    billTime: '07:30 PM',
    paymentMethod: 'UPI / QR',
    items: [{ name: 'Steamed Dim Sum', qty: 1, price: 380 }, { name: 'Dan Dan Noodles', qty: 1, price: 360 }],
    subtotal: 704.76,
    tax: 35.24
  },
  {
    billNo: 'BIL-013',
    orderId: 'ORD-113',
    tableNo: 'T05',
    customerName: 'James Anderson',
    totalAmount: 1350,
    paymentStatus: 'Paid',
    billTime: '07:38 PM',
    paymentMethod: 'Credit Card',
    items: [{ name: 'Herb Crusted Lamb Chops', qty: 1, price: 1350 }],
    subtotal: 1285.71,
    tax: 64.29
  },
  {
    billNo: 'BIL-014',
    orderId: 'ORD-114',
    tableNo: 'T06',
    customerName: 'Isabella Garcia',
    totalAmount: 890,
    paymentStatus: 'Paid',
    billTime: '06:45 PM',
    paymentMethod: 'Cash',
    items: [{ name: 'Tomato Basil Bruschetta', qty: 1, price: 310 }, { name: 'Beef Lasagna', qty: 1, price: 580 }],
    subtotal: 847.62,
    tax: 42.38
  },
  {
    billNo: 'BIL-015',
    orderId: 'ORD-115',
    tableNo: 'T07',
    customerName: 'Benjamin Martinez',
    totalAmount: 480,
    paymentStatus: 'Paid',
    billTime: '06:35 PM',
    paymentMethod: 'UPI / QR',
    items: [{ name: 'NY Cheesecake', qty: 1, price: 320 }, { name: 'Cappuccino', qty: 1, price: 160 }],
    subtotal: 457.14,
    tax: 22.86
  },
  {
    billNo: 'BIL-016',
    orderId: 'ORD-116',
    tableNo: 'T08',
    customerName: 'Harper Robinson',
    totalAmount: 1250,
    paymentStatus: 'Paid',
    billTime: '07:42 PM',
    paymentMethod: 'Credit Card',
    items: [{ name: 'Pan Seared Sea Bass', qty: 1, price: 1100 }, { name: 'San Pellegrino', qty: 1, price: 150 }],
    subtotal: 1190.48,
    tax: 59.52
  },
  {
    billNo: 'BIL-017',
    orderId: 'ORD-117',
    tableNo: 'T01',
    customerName: 'Evelyn Clark',
    totalAmount: 510,
    paymentStatus: 'Paid',
    billTime: '06:20 PM',
    paymentMethod: 'UPI / QR',
    items: [{ name: 'Triple Decker Club', qty: 1, price: 360 }, { name: 'Peach Ice Tea', qty: 1, price: 150 }],
    subtotal: 485.71,
    tax: 24.29
  },
  {
    billNo: 'BIL-018',
    orderId: 'ORD-118',
    tableNo: 'T02',
    customerName: 'Alexander White',
    totalAmount: 590,
    paymentStatus: 'Paid',
    billTime: '07:48 PM',
    paymentMethod: 'Credit Card',
    items: [{ name: 'Truffle Mac & Cheese', qty: 1, price: 590 }],
    subtotal: 561.90,
    tax: 28.10
  }
];

// Custom Diner Booth SVG matching Reference Image 2 exactly
const DinerBoothIcon = ({ className = "w-7 h-7" }) => (
  <svg 
    className={className} 
    viewBox="0 0 28 28" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2.2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    {/* High backrest arch with horizontal slit */}
    <path d="M5.5 12V7a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4v5" />
    <path d="M8.5 7.5h11" />
    {/* Rounded side armrests */}
    <path d="M4 11a1.8 1.8 0 0 0-1.8 1.8v1.4a1.8 1.8 0 0 0 1.8 1.8h1.5" />
    <path d="M24 11a1.8 1.8 0 0 1 1.8 1.8v1.4a1.8 1.8 0 0 1-1.8 1.8h-1.5" />
    {/* Bench seat cushion */}
    <rect x="3.5" y="12" width="21" height="4" rx="1.5" />
    {/* 4 legs with outer splay */}
    <path d="M5.5 16l-2 5.5" />
    <path d="M10 16v5.5" />
    <path d="M18 16v5.5" />
    <path d="M22.5 16l2 5.5" />
  </svg>
);

// Custom Dining Chair SVG for Stat Card 1 matching Reference Image 2
const DiningChairIcon = ({ className = "w-6 h-6" }) => (
  <svg 
    className={className} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2.2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M7 4h10a2 2 0 0 1 2 2v6H5V6a2 2 0 0 1 2-2z" />
    <rect x="4" y="12" width="16" height="3" rx="1.2" />
    <path d="M6 15l-1 5" />
    <path d="M9.5 15v5" />
    <path d="M14.5 15v5" />
    <path d="M18 15l1 5" />
  </svg>
);

// Custom Table with Chairs SVG matching Reference Image inside Table Details Drawer
const TableChairsIcon = ({ className = "w-7 h-7" }) => (
  <svg 
    className={className} 
    viewBox="0 0 28 28" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2.2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    {/* Left Chair */}
    <path d="M5 8v12" />
    <path d="M5 14.5h4" />
    <path d="M9 14.5v5.5" />

    {/* Center Table */}
    <path d="M8 10h12" />
    <path d="M14 10v10" />
    <path d="M10.5 20h7" />

    {/* Right Chair */}
    <path d="M23 8v12" />
    <path d="M19 14.5h4" />
    <path d="M19 14.5v5.5" />
  </svg>
);

export const WaiterPortal = () => {
  const navigate = useNavigate();
  // Default to 'dashboard' tab on login
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef(null);

  // Close profile dropdown when clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };
    if (profileDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileDropdownOpen]);

  // Search & Filter for My Tables page
  const [tableFilter, setTableFilter] = useState('All Tables');
  const [tableSectionFilter, setTableSectionFilter] = useState('All Sections');
  const [searchTableQuery, setSearchTableQuery] = useState('');
  const [openTableDropdown, setOpenTableDropdown] = useState(null); // 'tables' | 'progress' | 'sections' | null
  const tableFilterControlsRef = useRef(null);

  useEffect(() => {
    if (!openTableDropdown) return;
    const handleOutsideTableFilter = (event) => {
      if (tableFilterControlsRef.current && !tableFilterControlsRef.current.contains(event.target)) {
        setOpenTableDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideTableFilter);
    document.addEventListener('touchstart', handleOutsideTableFilter);
    return () => {
      document.removeEventListener('mousedown', handleOutsideTableFilter);
      document.removeEventListener('touchstart', handleOutsideTableFilter);
    };
  }, [openTableDropdown]);

  // Selected Table (T02 highlighted matching Reference Image 1; details drawer opens on click)
  const [selectedTableId, setSelectedTableId] = useState(2);
  const [isSideDrawerOpen, setIsSideDrawerOpen] = useState(false);
  const [assignedTablesModalOpen, setAssignedTablesModalOpen] = useState(false);
  const [waiterAssignmentTick, setWaiterAssignmentTick] = useState(0);
  const [tableStatusOverrides, setTableStatusOverrides] = useState(readTableStatusOverrides);

  useEffect(() => {
    const syncTableOverrides = () => setTableStatusOverrides(readTableStatusOverrides());
    const onStorageOverrides = (e) => {
      if (!e.key || e.key === TABLE_STATUS_OVERRIDES_KEY) syncTableOverrides();
    };
    window.addEventListener('lunar-table-status-updated', syncTableOverrides);
    window.addEventListener('storage', onStorageOverrides);
    return () => {
      window.removeEventListener('lunar-table-status-updated', syncTableOverrides);
      window.removeEventListener('storage', onStorageOverrides);
    };
  }, []);

  useEffect(() => {
    const handleSyncAssignments = () => setWaiterAssignmentTick((t) => t + 1);
    window.addEventListener('lunar-waiter-assignments-updated', handleSyncAssignments);
    window.addEventListener('storage', handleSyncAssignments);
    return () => {
      window.removeEventListener('lunar-waiter-assignments-updated', handleSyncAssignments);
      window.removeEventListener('storage', handleSyncAssignments);
    };
  }, []);

  // States for My Orders Page (Reference Screenshot)
  const [myOrdersList, setMyOrdersList] = useState(INITIAL_MY_ORDERS);
  const [myOrdersStatusFilter, setMyOrdersStatusFilter] = useState('All Orders');
  const [myOrdersSearchQuery, setMyOrdersSearchQuery] = useState('');
  const [myOrdersTableFilter, setMyOrdersTableFilter] = useState('All');
  const [tableFilterDropdownOpen, setTableFilterDropdownOpen] = useState(false);
  const [sortColumn, setSortColumn] = useState(null);
  const [sortOrder, setSortOrder] = useState('asc');
  const [selectedViewOrder, setSelectedViewOrder] = useState(null);

  // Sort handler for My Orders
  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortOrder('asc');
    }
  };

  // Status updater for My Orders
  const handleUpdateMyOrderStatus = async (orderId, newStatus) => {
    setMyOrdersList(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status: newStatus,
          ...(newStatus === 'Completed' ? { paymentStatus: 'Paid' } : {})
        };
      }
      return o;
    }));
    if (selectedViewOrder && selectedViewOrder.id === orderId) {
      setSelectedViewOrder(prev => ({
        ...prev,
        status: newStatus,
        ...(newStatus === 'Completed' ? { paymentStatus: 'Paid' } : {})
      }));
    }
    if (typeof updateOrderStatus === 'function') {
      const res = await updateOrderStatus(orderId, newStatus, 'Waiter');
      if (res && res.ok === false) {
        alert(res.error || 'Could not update order status.');
        refreshOrders?.();
        return;
      }
      if (res?.order) {
        const syncedStatus = res.order.status === 'Placed' ? 'Pending' : (res.order.status || newStatus);
        setSelectedViewOrder(prev => (prev && prev.id === orderId ? { ...prev, status: syncedStatus, paymentStatus: res.order.paymentStatus || prev.paymentStatus } : prev));
      }
    }
  };

  // Helpers for Station, Priority and Items count matching reference format
  const getOrderStation = (order) => {
    if (!order) return 'Main Kitchen';
    if (order.station) return order.station;
    const itemsLower = (order.items || '').toLowerCase();
    if (itemsLower.includes('pizza')) return 'Pizza Station';
    if (itemsLower.includes('burger') || itemsLower.includes('grill') || itemsLower.includes('fries') || itemsLower.includes('steak')) return 'Grill Station';
    if (itemsLower.includes('dessert') || itemsLower.includes('cake') || itemsLower.includes('tiramisu')) return 'Dessert Station';
    if (itemsLower.includes('drink') || itemsLower.includes('beverage') || itemsLower.includes('wine') || itemsLower.includes('mocktail') || itemsLower.includes('coffee') || itemsLower.includes('tea')) return 'Beverage Station';
    if (itemsLower.includes('salad') || itemsLower.includes('soup') || itemsLower.includes('starter') || itemsLower.includes('tacos') || itemsLower.includes('nachos')) return 'Starter Station';
    return 'Main Kitchen';
  };

  const getOrderPriority = (order) => computeOrderWaitingPriority(order, priorityNowTick, bookings, orders);

  const getOrderItemsCount = (order) => {
    if (!order) return 1;
    if (order.itemDetails && order.itemDetails.length > 0) {
      return order.itemDetails.reduce((sum, item) => sum + (item.qty || 1), 0);
    }
    if (order.items) {
      return order.items.split(',').filter(Boolean).length || 1;
    }
    return 1;
  };

  // Exact Counts for Stat Cards: Completed (12), Ready (8), Preparing (6), Pending (4), Total (30)
  const myOrdersCounts = useMemo(() => {
    const served = myOrdersList.filter(o => o.status === 'Completed').length;
    const ready = myOrdersList.filter(o => o.status === 'Ready').length;
    const preparing = myOrdersList.filter(o => o.status === 'Preparing').length;
    const pending = myOrdersList.filter(o => o.status === 'Pending').length;
    const total = myOrdersList.length;
    return { served, ready, preparing, pending, total };
  }, [myOrdersList]);

  // Filtered & Sorted orders for My Orders table
  const filteredAndSortedMyOrders = useMemo(() => {
    return myOrdersList
      .filter(order => {
        // Status filter
        if (myOrdersStatusFilter !== 'All Orders' && order.status.toLowerCase() !== myOrdersStatusFilter.toLowerCase()) {
          return false;
        }
        // Table filter
        if (myOrdersTableFilter !== 'All' && order.tableNo !== myOrdersTableFilter) {
          return false;
        }
        // Search query
        if (myOrdersSearchQuery.trim()) {
          const q = myOrdersSearchQuery.toLowerCase();
          const matchesId = order.id.toLowerCase().includes(q);
          const matchesCustomer = order.customerName.toLowerCase().includes(q);
          const matchesItems = order.items.toLowerCase().includes(q);
          const matchesTable = order.tableNo.toLowerCase().includes(q);
          const matchesStation = getOrderStation(order).toLowerCase().includes(q);
          const matchesPriority = getOrderPriority(order).toLowerCase().includes(q);
          if (!matchesId && !matchesCustomer && !matchesItems && !matchesTable && !matchesStation && !matchesPriority) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (!sortColumn) return 0;
        let valA, valB;
        if (sortColumn === 'priority') {
          valA = getOrderPriority(a);
          valB = getOrderPriority(b);
        } else if (sortColumn === 'station') {
          valA = getOrderStation(a);
          valB = getOrderStation(b);
        } else if (sortColumn === 'items') {
          valA = getOrderItemsCount(a);
          valB = getOrderItemsCount(b);
        } else if (sortColumn === 'totalAmount') {
          valA = Number(a.totalAmount) || 0;
          valB = Number(b.totalAmount) || 0;
        } else {
          valA = a[sortColumn];
          valB = b[sortColumn];
        }

        if (typeof valA === 'string') {
          valA = valA.toLowerCase();
          valB = valB.toLowerCase();
        }

        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
  }, [myOrdersList, myOrdersStatusFilter, myOrdersTableFilter, myOrdersSearchQuery, sortColumn, sortOrder]);

  // Pagination for My Orders (Defaults to 5 items per page matching design)
  const [myOrdersPage, setMyOrdersPage] = useState(1);
  const [myOrdersPerPage, setMyOrdersPerPage] = useState(5);
  const totalMyOrdersPages = Math.ceil(filteredAndSortedMyOrders.length / myOrdersPerPage) || 1;
  const paginatedMyOrders = useMemo(() => {
    const start = (myOrdersPage - 1) * myOrdersPerPage;
    return filteredAndSortedMyOrders.slice(start, start + myOrdersPerPage);
  }, [filteredAndSortedMyOrders, myOrdersPage, myOrdersPerPage]);

  // States for Billing & Requests Page (Exact Reference Image 1)
  const [billsList, setBillsList] = useState(INITIAL_BILLS);
  const [billingSearchQuery, setBillingSearchQuery] = useState('');
  const [billingStatusFilter, setBillingStatusFilter] = useState('All');
  const [billingFilterDropdownOpen, setBillingFilterDropdownOpen] = useState(false);
  const [selectedBillModal, setSelectedBillModal] = useState(null);
  const [newBillModalOpen, setNewBillModalOpen] = useState(false);
  const [newBillData, setNewBillData] = useState({
    tableNo: 'T01',
    customerName: '',
    amount: '',
    paymentStatus: 'Pending',
    paymentMethod: 'UPI / QR'
  });

  // Pagination for Billing & Requests (Defaults to 5 items per page matching design)
  const [billingPage, setBillingPage] = useState(1);
  const [billingPerPage, setBillingPerPage] = useState(5);

  // Handler to update bill payment status
  const handleUpdateBillStatus = (billNo, newStatus) => {
    const targetBill = billsList.find((b) => b.billNo === billNo);
    const shouldSetCash =
      newStatus === 'Paid' &&
      (!targetBill?.paymentMethod ||
        ['Pending', 'Not Specified', 'Card / Waiter Settled'].includes(targetBill.paymentMethod));
    const nextMethod = shouldSetCash ? 'Cash' : targetBill?.paymentMethod;

    setBillsList(prev => prev.map(b => {
      if (b.billNo === billNo) {
        return {
          ...b,
          paymentStatus: newStatus,
          ...(nextMethod ? { paymentMethod: nextMethod } : {})
        };
      }
      return b;
    }));
    if (selectedBillModal && selectedBillModal.billNo === billNo) {
      setSelectedBillModal(prev => ({
        ...prev,
        paymentStatus: newStatus,
        ...(nextMethod ? { paymentMethod: nextMethod } : {})
      }));
    }
    if (newStatus === 'Paid' && targetBill?.orderId && submitOrderPayment) {
      const storeOrd = (Array.isArray(orders) ? orders : []).find((o) => String(o.id) === String(targetBill.orderId));
      const alreadyPaidInStore =
        storeOrd && String(storeOrd.paymentStatus || '').toLowerCase() === 'paid';
      if (!alreadyPaidInStore) {
        submitOrderPayment({
          orderId: targetBill.orderId,
          tableNumber: targetBill.tableNo || 'T01',
          amount: Number(targetBill.totalAmount || storeOrd?.totalAmount || 0),
          method: nextMethod || 'Cash',
          transactionId: `WAITER-CASH-${targetBill.orderId}-${Date.now()}`,
          customerName: targetBill.customerName || storeOrd?.customerName || 'Guest',
          actorRole: 'Waiter'
        });
      }
    }
  };

  // Handler to create new bill
  const handleCreateNewBill = (e) => {
    e.preventDefault();
    const cleanAmount = Number(newBillData.amount) || 500;
    const nextNum = billsList.length + 1;
    const formattedBillNo = `BIL-${nextNum < 10 ? '00' : nextNum < 100 ? '0' : ''}${nextNum}`;
    const formattedOrderId = `ORD-${Math.floor(100 + Math.random() * 900)}`;
    const newBill = {
      billNo: formattedBillNo,
      orderId: formattedOrderId,
      tableNo: newBillData.tableNo || 'T01',
      customerName: newBillData.customerName || `Guest (${newBillData.tableNo || 'T01'})`,
      totalAmount: cleanAmount,
      paymentStatus: newBillData.paymentStatus || 'Pending',
      billTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      paymentMethod: newBillData.paymentMethod || 'UPI / QR',
      items: [
        { name: 'Dining Service', qty: 1, price: cleanAmount }
      ],
      subtotal: Number((cleanAmount * 0.95).toFixed(2)),
      tax: Number((cleanAmount * 0.05).toFixed(2))
    };

    setBillsList(prev => [newBill, ...prev]);
    setNewBillModalOpen(false);
    setNewBillData({
      tableNo: 'T01',
      customerName: '',
      amount: '',
      paymentStatus: 'Pending',
      paymentMethod: 'UPI / QR'
    });
    alert(`Bill ${formattedBillNo} created successfully!`);
  };

  // Stat metrics for Billing: Total (18), Paid (14), Pending (4), Open (6) matching Image 1
  const billingCounts = useMemo(() => {
    const total = billsList.length;
    const paid = billsList.filter(b => b.paymentStatus === 'Paid').length;
    const pending = billsList.filter(b => b.paymentStatus === 'Pending').length;
    const open = 6;
    return { total, paid, pending, open };
  }, [billsList]);

  // Filtered bills for Table
  const filteredBills = useMemo(() => {
    return billsList.filter(bill => {
      if (billingStatusFilter !== 'All' && bill.paymentStatus.toLowerCase() !== billingStatusFilter.toLowerCase()) {
        return false;
      }
      if (billingSearchQuery.trim()) {
        const q = billingSearchQuery.toLowerCase();
        const matchesBillNo = bill.billNo.toLowerCase().includes(q);
        const matchesCustomer = bill.customerName.toLowerCase().includes(q);
        const matchesOrder = bill.orderId.toLowerCase().includes(q);
        const matchesTable = bill.tableNo.toLowerCase().includes(q);
        if (!matchesBillNo && !matchesCustomer && !matchesOrder && !matchesTable) {
          return false;
        }
      }
      return true;
    });
  }, [billsList, billingStatusFilter, billingSearchQuery]);

  const totalBillingPages = Math.ceil(filteredBills.length / billingPerPage) || 1;
  const paginatedBills = useMemo(() => {
    const start = (billingPage - 1) * billingPerPage;
    return filteredBills.slice(start, start + billingPerPage);
  }, [filteredBills, billingPage, billingPerPage]);

  // Profile and Avatar Configuration
  const DEFAULT_AVATAR = "/images/rohit-avatar.jpg";
  const FALLBACK_AVATAR = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%23541525'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%23FFFFFF'/%3E%3Cpath d='M22 84 C22 66, 35 58, 50 58 C65 58, 78 66, 78 84 Z' fill='%23FFFFFF'/%3E%3C/svg%3E";

  const PRESET_AVATARS = [
    { id: 'av1', label: 'Rohit Sharma (Default)', url: '/images/rohit-avatar.jpg' },
    { id: 'av2', label: 'Default Silhouette', url: FALLBACK_AVATAR },
    { id: 'av3', label: 'Professional Host', url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80' },
    { id: 'av4', label: 'Executive Service', url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80' },
    { id: 'av5', label: 'Modern Waiter', url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80' },
    { id: 'av6', label: 'Floor Specialist', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80' }
  ];

  const fileInputRef = useRef(null);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoSuccessMsg, setPhotoSuccessMsg] = useState('');

  // Profile Data state matching Reference Image 1 exactly (with localStorage sync)
  const [profileData, setProfileData] = useState(() => {
    let savedData = null;
    try {
      const stored = localStorage.getItem('waiter_profile_data');
      if (stored) {
        savedData = JSON.parse(stored);
        // Purge obsolete buggy unsplash avatar if previously saved
        if (savedData?.avatar && savedData.avatar.includes('photo-1500648767791-00dcc994a43e')) {
          savedData.avatar = null;
        }
      }
    } catch (e) {}
    
    let savedAvatar = null;
    try {
      savedAvatar = localStorage.getItem('waiter_profile_avatar');
      // Purge obsolete buggy unsplash avatar if previously saved
      if (savedAvatar && savedAvatar.includes('photo-1500648767791-00dcc994a43e')) {
        savedAvatar = null;
        localStorage.removeItem('waiter_profile_avatar');
      }
    } catch (e) {}

    return {
      name: savedData?.name || 'Rohit Sharma',
      role: savedData?.role || 'Waiter',
      email: savedData?.email || 'rohit.sharma@lunar.com',
      phone: savedData?.phone || '+91 98765 43210',
      location: savedData?.location || 'Mumbai, India',
      gender: savedData?.gender || 'Male',
      dob: savedData?.dob || '15 Apr 1998',
      employeeId: savedData?.employeeId || 'EMP-001',
      department: savedData?.department || 'Service',
      joiningDate: savedData?.joiningDate || '10 Jan 2025',
      avatar: savedAvatar || savedData?.avatar || DEFAULT_AVATAR
    };
  });

  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState(() => ({ ...profileData }));

  const updateProfileAvatar = (newAvatarUrl) => {
    setProfileData(prev => {
      const updated = { ...prev, avatar: newAvatarUrl };
      try {
        localStorage.setItem('waiter_profile_data', JSON.stringify(updated));
        localStorage.setItem('waiter_profile_avatar', newAvatarUrl);
      } catch (e) {}
      return updated;
    });
    setEditProfileForm(prev => ({ ...prev, avatar: newAvatarUrl }));
    setPhotoSuccessMsg('Photo updated successfully!');
    setTimeout(() => setPhotoSuccessMsg(''), 2500);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (JPEG, PNG, WEBP, etc.)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image file size must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const dataUrl = uploadEvent.target.result;
      updateProfileAvatar(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeletePhoto = () => {
    // If currently displaying custom photo or preset, reset back to Rohit Sharma default
    // If already displaying Rohit's photo, remove to default silhouette
    const targetAvatar = (profileData.avatar === DEFAULT_AVATAR) ? FALLBACK_AVATAR : DEFAULT_AVATAR;

    setProfileData(prev => {
      const updated = { ...prev, avatar: targetAvatar };
      try {
        localStorage.setItem('waiter_profile_data', JSON.stringify(updated));
        localStorage.setItem('waiter_profile_avatar', targetAvatar);
      } catch (e) {}
      return updated;
    });
    setEditProfileForm(prev => ({ ...prev, avatar: targetAvatar }));
    setPhotoSuccessMsg(targetAvatar === FALLBACK_AVATAR ? 'Photo removed (using default avatar)' : 'Photo reset to Rohit Sharma default');
    setTimeout(() => setPhotoSuccessMsg(''), 2500);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const cleanName = String(editProfileForm.name || '').trim();
    const cleanEmail = String(editProfileForm.email || '').trim();
    const cleanPhone = String(editProfileForm.phone || '').replace(/\D/g, '');
    const cleanDob = String(editProfileForm.dob || '').trim();

    if (!cleanName || !/^[A-Za-z\s]+$/.test(cleanName)) {
      alert('Full Name must contain alphabets only.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.com$/i.test(cleanEmail)) {
      alert('Email Address must be in valid email format ending with .com');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      alert('Phone Number must be exactly 10 digits.');
      return;
    }
    if (cleanDob && !/^\d{2}\s(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s\d{4}$/.test(cleanDob)) {
      alert('Date of Birth must be in "18 Aug 1998" format.');
      return;
    }

    const updated = {
      ...editProfileForm,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      dob: cleanDob
    };
    setProfileData(updated);
    try {
      localStorage.setItem('waiter_profile_data', JSON.stringify(updated));
      localStorage.setItem('waiter_profile_avatar', updated.avatar);
    } catch (e) {}
    setEditProfileModalOpen(false);
    alert('Profile updated successfully!');
  };

  const { 
    tables, 
    sessions, 
    bookings = [],
    orders, 
    payments = [],
    menuItems, 
    submitWaiterOrder,
    submitOrderPayment,
    updateOrderStatus,
    updateTableStatus,
    refreshOrders,
    currentUser,
    logout
  } = useAppStore();
  const priorityNowTick = usePriorityNowTick(5000);

  // Sync Completed orders into Waiter Billing & Requests list in real time
  useEffect(() => {
    if (!Array.isArray(orders) || orders.length === 0) return;
    const completedOrders = orders.filter((o) => String(o.status || '').toLowerCase() === 'completed');
    if (completedOrders.length === 0) return;

    const liveBills = completedOrders.map((ord) => {
      const itemsArr = Array.isArray(ord.items) ? ord.items : [];
      const matchedPayment = Array.isArray(payments)
        ? payments.find((p) => p.orderId && String(p.orderId) === String(ord.id)) ||
          payments.find((p) => ord.reservationId && p.reservationId && String(p.reservationId) === String(ord.reservationId))
        : null;
      const matchedBooking = Array.isArray(bookings)
        ? bookings.find(
            (b) =>
              (ord.reservationId && b.id === ord.reservationId) ||
              (ord.tableNumber && (b.tableNo === ord.tableNumber || b.table === ord.tableNumber))
          )
        : null;
      const netAmount = getOrderNetAmount(ord.totalAmount, ord.status, ord.tableNumber || 'T01', tables, { order: ord, bookings });
      const subtotal = Number((netAmount / 1.05).toFixed(2));
      const tax = Number((netAmount - subtotal).toFixed(2));
      const dt = ord.updatedAt || ord.createdAt;
      let billTime = 'Just now';
      try {
        if (dt) billTime = new Date(dt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      } catch {}
      const rawMethod = matchedPayment?.method || ord.paymentMethod || '';
      const method = !rawMethod || rawMethod === 'Card / Waiter Settled' || rawMethod === 'Not Specified' ? 'Cash' : rawMethod;

      return {
        billNo: matchedPayment?.id || `BIL-${String(ord.id || '').replace(/[^0-9]/g, '') || ord.id}`,
        orderId: ord.id,
        tableNo: ord.tableNumber || 'T01',
        customerName: ord.customerName || matchedBooking?.customerName || 'Guest',
        totalAmount: netAmount,
        paymentStatus: 'Paid',
        billTime,
        paymentMethod: method,
        items: itemsArr.map((it) => ({
          name: it.name,
          qty: Number(it.qty) || 1,
          price: Number(it.price) || 0
        })),
        subtotal,
        tax
      };
    });

    setBillsList((prev) => {
      const liveOrderIds = new Set(liveBills.map((b) => b.orderId));
      const liveBillNos = new Set(liveBills.map((b) => b.billNo));
      const remaining = prev.filter((b) => !liveOrderIds.has(b.orderId) && !liveBillNos.has(b.billNo));
      return [...liveBills, ...remaining];
    });
  }, [orders, payments, bookings, tables]);

  const waiterProfile = currentUser || DEMO_USERS.waiter;

  // Sync live backend orders from Neon DB into Waiter My Orders list
  useEffect(() => {
    if (!Array.isArray(orders) || orders.length === 0) return;
    const formatOrdTime = (iso) => {
      if (!iso) return 'Just now';
      try {
        return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      } catch {
        return 'Just now';
      }
    };
    const mapped = orders.map((ord) => {
      const itemsArr = Array.isArray(ord.items) ? ord.items : [];
      const rawStatus = ord.status || 'Placed';
      const waiterStatus = rawStatus === 'Placed' ? 'Pending' : rawStatus;
      return {
        id: ord.id,
        userId: ord.userId,
        customerEmail: ord.customerEmail,
        reservationId: ord.reservationId,
        createdAt: ord.createdAt,
        updatedAt: ord.updatedAt,
        tableNo: ord.tableNumber || 'T01',
        customerName: ord.customerName || (ord.placedBy === 'Waiter' ? `Table ${ord.tableNumber || 'T01'} Guest` : (ord.placedBy || 'Customer')),
        placedBy: ord.placedBy || '',
        orderType: ord.placedBy === 'Waiter' ? 'Waiter Added' : 'Customer Online',
        items: itemsArr.map((it) => it.name).join(', ') || 'Order Items',
        orderTime: formatOrdTime(ord.createdAt),
        status: waiterStatus,
        paymentStatus: ord.paymentStatus || 'Pending',
        priority: computeOrderWaitingPriority(ord, Date.now(), bookings, orders),
        station: ord.station || 'Main Course',
        orderCustomization: ord.orderCustomization || '',
        totalAmount: Number(ord.totalAmount) || 0,
        itemDetails: itemsArr.map((it) => ({
          id: it.id,
          name: it.name,
          qty: Number(it.qty) || 1,
          price: Number(it.price) || 0,
          customization: it.customization || it.customizations || '',
          notes: it.notes || '',
          status: it.status || 'Active',
          cancelReason: it.cancelReason || ''
        })),
        notes: String(ord.customerNote || ord.note || '').trim()
      };
    });
    const liveIds = new Set(mapped.map((m) => m.id));
    setMyOrdersList([...mapped, ...INITIAL_MY_ORDERS.filter((m) => !liveIds.has(m.id))]);
    setSelectedViewOrder((prev) => {
      if (!prev) return null;
      const updated = mapped.find((m) => m.id === prev.id);
      return updated ? { ...prev, ...updated } : prev;
    });
    setSelectedViewOrder((prev) => {
      if (!prev) return null;
      const updated = mapped.find((m) => m.id === prev.id);
      return updated ? { ...prev, ...updated } : prev;
    });
  }, [orders]);

  // Exact 9 Tables Data matching Reference Image 1 (synced with Manager assignments)
  const rawAssigned9TablesData = useMemo(() => {
    const storeTablesByNo = new Map(
      (Array.isArray(tables) ? tables : []).map((t) => [
        normalizeTableNumber(t.number || t.table_number || t.id),
        t
      ])
    );
    const defaultCapacities = {
      T01: 4, T02: 4, T03: 2, T04: 6, T05: 4, T06: 2, T07: 4, T08: 4,
      T09: 2, T10: 6, T11: 2, T12: 4, T13: 4, T14: 2, T15: 6, T16: 4
    };
    const baseTables = Array.from({ length: 16 }, (_, idx) => {
      const num = idx + 1;
      const tableNo = `T${String(num).padStart(2, '0')}`;
      const storeTbl = storeTablesByNo.get(tableNo);
      const capacity = Number(storeTbl?.capacity || defaultCapacities[tableNo] || 4);
      const rawSection = storeTbl?.diningType || storeTbl?.section || storeTbl?.area || (num === 4 || num >= 13 ? 'Outdoor' : 'Indoor');
      const section = String(rawSection).toLowerCase().includes('outdoor') ? 'Outdoor' : 'Indoor';
      return {
        id: num,
        tableNo,
        number: num,
        status: 'Available',
        stage: 'Available',
        seats: `${capacity} Seats`,
        capacity,
        floor: 'Floor 1',
        section
      };
    });

    const reservationRowsByNumber = new Map(
      buildReservationMonitoringRows(bookings).map((row) => [row.id, row])
    );
    const attachReservationData = (table) => {
      const normNo = normalizeTableNumber(table.tableNo);
      const reservationRow = reservationRowsByNumber.get(normNo);
      const sharedOverride = readTableStatusOverrides()[normNo];
      if (!reservationRow || reservationRow.bookingId === 'Open') {
        if (sharedOverride) {
          return {
            ...table,
            status: sharedOverride,
            stage: sharedOverride,
            customer: { name: 'No Active Guest', guests: `${table.capacity || 4} Seats` },
            bookingId: 'Open',
            reservationId: 'Available'
          };
        }
        return table;
      }

      const trueCapacity = Number(reservationRow.baseCapacity || table.capacity || 4);
      return {
        ...table,
        capacity: trueCapacity,
        status: reservationRow.status,
        stage: reservationRow.status,
        seats: reservationRow.guestCount
          ? `${reservationRow.guestCount} / ${trueCapacity} Guests`
          : `${trueCapacity} Seats`,
        customer: {
          ...table.customer,
          name: reservationRow.guestName,
          guests: reservationRow.guestCount
            ? `${reservationRow.guestCount} People`
            : table.customer?.guests || `${table.capacity} People`
        },
        reservationTime: reservationRow.bookingTime || '',
        bookingDate: reservationRow.bookingDate,
        bookingDuration: reservationRow.bookingDuration || '2 Hours',
        bookingCreatedAt: reservationRow.bookingCreatedAt || '',
        bookingId: reservationRow.bookingId,
        reservationId: reservationRow.reservationId,
        specialRequests: reservationRow.specialRequests,
        serviceRequests: '',
        isReservationDriven: true
      };
    };
    const tablesWithReservations = baseTables.map(attachReservationData);

    try {
      const savedWeeklyAssignments = localStorage.getItem('lunar_weekly_table_assignments_v1');
      if (savedWeeklyAssignments) {
        const weeklySchedule = JSON.parse(savedWeeklyAssignments);
        if (weeklySchedule && typeof weeklySchedule === 'object') {
          const activeWeek = (weeklySchedule.activeWeekKey && weeklySchedule.weeks?.[weeklySchedule.activeWeekKey])
            ? weeklySchedule.weeks[weeklySchedule.activeWeekKey]
            : (weeklySchedule.weeks?.[getCurrentWeekKey()] || {});
          let offDays = ['Mon'];
          try {
            const savedOff = JSON.parse(localStorage.getItem('lunar_restaurant_off_days_v1') || 'null');
            if (Array.isArray(savedOff)) offDays = savedOff;
          } catch {
            offDays = ['Mon'];
          }
          const metadata = weeklySchedule.tables || {};
          const baseByTableNumber = new Map(tablesWithReservations.map((table) => [
            normalizeTableNumber(table.tableNo), table
          ]));
          const tableNumbers = new Set([
            ...Object.keys(metadata),
            ...Object.keys(weeklySchedule.patterns || {}),
            ...Object.keys(activeWeek),
            ...baseByTableNumber.keys()
          ].map(normalizeTableNumber));
          const isAssignedToCurrentWaiter = (assignedWaiter) =>
            assignedWaiter && normalizeWaiterName(assignedWaiter) === normalizeWaiterName(profileData.name);
          const scheduledTables = [];

          tableNumbers.forEach((tableNumber) => {
            const tablePattern = weeklySchedule.patterns?.[tableNumber] || {};
            const weekOverrides = activeWeek?.[tableNumber] || {};
            const weeklyScheduleDetails = WEEKLY_ASSIGNMENT_DAYS.flatMap((day) => {
              if (offDays.includes(day)) return [];
              const assignment = Object.prototype.hasOwnProperty.call(weekOverrides, day)
                ? weekOverrides[day]
                : (Object.keys(activeWeek).length > 0 ? null : tablePattern[day]);
              if (!assignment || !isAssignedToCurrentWaiter(assignment.waiter)) return [];
              const shift = normalizeWaiterShift(assignment.shift);
              return [{ day, shift, time: getScheduledShiftTime(shift, day), waiter: assignment.waiter }];
            });
            if (!weeklyScheduleDetails.length) return;

            const tableInfo = metadata[tableNumber] || {};
            const baseTable = baseByTableNumber.get(tableNumber);
            const weekdayDetail = weeklyScheduleDetails.find(({ day }) => day !== 'Sat' && day !== 'Sun');
            const weekendDetail = weeklyScheduleDetails.find(({ day }) => day === 'Sat' || day === 'Sun');
            const capacity = Number(baseTable?.capacity || tableInfo.capacity || 4);
            const numericId = parseInt(String(tableNumber).replace(/\D/g, ''), 10) || 1;
            scheduledTables.push(attachReservationData({
              ...(baseTable || {}),
              id: baseTable?.id || numericId,
              tableNo: tableNumber,
              number: numericId,
              status: 'Available',
              stage: 'Available',
              capacity,
              seats: `${capacity} Seats`,
              floor: baseTable?.floor || 'Floor 1',
              section: tableInfo.section || baseTable?.section || 'Indoor',
              assignedWaiter: weeklyScheduleDetails[0].waiter,
              assignedShift: weekdayDetail?.shift || weekendDetail?.shift || 'Morning',
              weekendShift: weekendDetail?.shift || weekdayDetail?.shift || 'Morning',
              assignedTime: weekdayDetail?.time || '10:00 AM - 03:00 PM',
              weekendTime: weekendDetail?.time || '09:00 AM - 02:00 PM',
              workingDays: weeklyScheduleDetails.map(({ day }) => day),
              weeklyScheduleDetails
            }));
          });

          return scheduledTables.sort((a, b) => {
            const tA = a.bookingCreatedAt ? new Date(a.bookingCreatedAt).getTime() || 0 : 0;
            const tB = b.bookingCreatedAt ? new Date(b.bookingCreatedAt).getTime() || 0 : 0;
            if (tB !== tA) return tB - tA;
            return a.number - b.number;
          });
        }
      }

      const savedAssignments = localStorage.getItem('lunar_table_waiter_assignments_v1');
      if (savedAssignments) {
        const assignmentMap = JSON.parse(savedAssignments);
        if (assignmentMap && typeof assignmentMap === 'object') {
          const isAssignedToCurrentWaiter = (assignedWaiter) =>
            assignedWaiter && assignedWaiter !== 'Unassigned' &&
            normalizeWaiterName(assignedWaiter) === normalizeWaiterName(profileData.name);
          const baseFiltered = tablesWithReservations.filter((t) => {
            const entry = assignmentMap[t.tableNo];
            return entry && isAssignedToCurrentWaiter(entry.assignedWaiter);
          }).map((table) => {
            const entry = assignmentMap[table.tableNo];
            const assignedCapacity = Number(entry.capacity || table.capacity || 4);
            return attachReservationData({
              ...table,
              capacity: assignedCapacity,
              seats: `${assignedCapacity} Seats`,
              section: entry.section === 'Private Dining' ? 'Indoor' : entry.section || table.section,
              status: 'Available',
              stage: 'Available',
              assignedWaiter: entry.assignedWaiter,
              ...getWaiterAssignmentSchedule(entry)
            });
          });
          const baseNos = new Set(baseFiltered.map((t) => t.tableNo));
          const extraAssigned = Object.values(assignmentMap)
            .filter((entry) => entry && isAssignedToCurrentWaiter(entry.assignedWaiter) && !baseNos.has(normalizeTableNumber(entry.number)))
            .map((entry) => {
              const numericId = parseInt(String(entry.number || '').replace(/\D/g, ''), 10) || Date.now();
              return attachReservationData({
                id: numericId,
                tableNo: entry.number,
                number: numericId,
                status: 'Available',
                stage: 'Available',
                seats: `${entry.capacity || 4} Seats`,
                capacity: Number(entry.capacity || 4),
                floor: 'Floor 1',
                section: entry.section === 'Private Dining' ? 'Indoor' : entry.section || 'Indoor',
                assignedWaiter: entry.assignedWaiter,
                ...getWaiterAssignmentSchedule(entry)
              });
            });
          return [...baseFiltered, ...extraAssigned].sort((a, b) => a.number - b.number);
        }
      }
    } catch {
      // Ignore storage errors and return defaults
    }

    return normalizeWaiterName(profileData.name) === 'rohit'
      ? tablesWithReservations.map((table) => ({
          ...table,
          assignedWaiter: 'Rohit',
          assignedShift: 'Morning',
          weekendShift: 'Morning',
          assignedTime: '10:00 AM - 03:00 PM',
          weekendTime: '09:00 AM - 02:00 PM',
          workingDays: [...WAITER_WORKING_DAY_OPTIONS]
        }))
      : [];
  }, [waiterAssignmentTick, bookings, tables, profileData.name]);

  const assigned9TablesData = useMemo(() => {
    const dNow = new Date();
    const todayKey = `${dNow.getFullYear()}-${String(dNow.getMonth() + 1).padStart(2, '0')}-${String(dNow.getDate()).padStart(2, '0')}`;
    return rawAssigned9TablesData.map((table) => {
      const overrideStatus = tableStatusOverrides[table.tableNo];
      if (overrideStatus) {
        return {
          ...table,
          status: overrideStatus,
          stage: overrideStatus,
          seats: overrideStatus === 'Available' ? `${table.capacity || 4} Seats` : table.seats
        };
      }
      const normTable = normalizeTableNumber(table.tableNo);
      const activeOrder = (orders || []).find((o) => {
        const oTable = normalizeTableNumber(o.tableNumber || o.table);
        const st = String(o.status || '').toLowerCase();
        if (oTable !== normTable) return false;
        if (!['placed', 'pending', 'preparing', 'on hold', 'delayed', 'ready', 'served'].includes(st)) return false;
        const rawDate = o.updatedAt || o.createdAt;
        if (rawDate) {
          const od = new Date(rawDate);
          if (!Number.isNaN(od.getTime())) {
            const ok = `${od.getFullYear()}-${String(od.getMonth() + 1).padStart(2, '0')}-${String(od.getDate()).padStart(2, '0')}`;
            if (ok < todayKey) return false;
          }
        }
        return true;
      });
      if (activeOrder) {
        const orderCustomerName =
          activeOrder.customerName ||
          (activeOrder.placedBy && !String(activeOrder.placedBy).toLowerCase().startsWith('waiter')
            ? String(activeOrder.placedBy).replace(/^Customer\s*\((.*)\)$/i, '$1').trim()
            : '');
        return {
          ...table,
          status: 'Occupied',
          stage: activeOrder.status || 'Placed',
          customer: table.customer || (orderCustomerName ? {
            name: orderCustomerName,
            guests: `${table.capacity || 4} People`
          } : undefined)
        };
      }
      return table;
    });
  }, [rawAssigned9TablesData, tableStatusOverrides, orders]);

  const assignedTableStats = useMemo(() => ({
    total: assigned9TablesData.length,
    available: assigned9TablesData.filter((table) => table.status === 'Available').length,
    occupied: assigned9TablesData.filter((table) => table.status === 'Occupied').length,
    reserved: assigned9TablesData.filter((table) => table.status === 'Reserved').length
  }), [assigned9TablesData]);

  // Filtered tables based on Search, Table Status & Section
  const filteredAssignedTables = useMemo(() => {
    return assigned9TablesData.filter(t => {
      // Search matching
      if (searchTableQuery.trim() !== '') {
        const query = searchTableQuery.toLowerCase();
        const matchesNo = t.tableNo.toLowerCase().includes(query);
        const matchesStatus = t.status.toLowerCase().includes(query);
        const matchesCust = t.customer?.name?.toLowerCase().includes(query);
        if (!matchesNo && !matchesStatus && !matchesCust) return false;
      }

      // Status dropdown filter
      if (tableFilter !== 'All Tables' && t.status !== tableFilter) return false;

      // Section dropdown filter
      if (tableSectionFilter !== 'All Sections' && (t.section || 'Indoor') !== tableSectionFilter) {
        return false;
      }

      return true;
    });
  }, [assigned9TablesData, tableFilter, tableSectionFilter, searchTableQuery]);

  // Current active table selected for Right Drawer
  const activeSideTable = useMemo(() => {
    return assigned9TablesData.find(t => t.id === selectedTableId) || assigned9TablesData[1];
  }, [assigned9TablesData, selectedTableId]);

  // Real-time Upcoming Orders from live myOrdersList
  const referenceUpcomingOrders = useMemo(() => {
    const activeFirst = [...myOrdersList].sort((a, b) => {
      const aDone = ['completed', 'cancelled'].includes(String(a.status || '').toLowerCase());
      const bDone = ['completed', 'cancelled'].includes(String(b.status || '').toLowerCase());
      if (aDone !== bDone) return aDone ? 1 : -1;
      return 0;
    });
    return activeFirst.slice(0, 5).map((ord) => {
      const count = Array.isArray(ord.itemDetails) && ord.itemDetails.length > 0
        ? ord.itemDetails.reduce((sum, it) => sum + (Number(it.qty) || 1), 0)
        : 1;
      return {
        ...ord,
        id: ord.id,
        tableNo: ord.tableNo || 'T01',
        items: `${count} ${count === 1 ? 'Item' : 'Items'}`,
        status: ord.status || 'Pending',
        time: ord.orderTime || 'Just now'
      };
    });
  }, [myOrdersList]);

  // Order taking state & modal
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [selectedTableNumber, setSelectedTableNumber] = useState(2);
  const [selectedMenuItems, setSelectedMenuItems] = useState([]);
  const [orderIdDraft, setOrderIdDraft] = useState('');
  const [orderTimeDraft, setOrderTimeDraft] = useState('');
  const [orderCustomerName, setOrderCustomerName] = useState('');
  const [orderReservationId, setOrderReservationId] = useState('');
  const [orderPriority, setOrderPriority] = useState('Normal');
  const [orderStation, setOrderStation] = useState('Hot Kitchen');
  const [isExistingCustomerOrder, setIsExistingCustomerOrder] = useState(false);
  const [existingOrderStatusDraft, setExistingOrderStatusDraft] = useState('');
  const [openCustomizationForItem, setOpenCustomizationForItem] = useState(null);
  const [customizingWaiterDish, setCustomizingWaiterDish] = useState(null);
  const [waiterCustomDropdownOpen, setWaiterCustomDropdownOpen] = useState(false);
  const [orderCustomization, setOrderCustomization] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderSubmitError, setOrderSubmitError] = useState('');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');

  const stationMenuItems = useMemo(() => {
    let foodMaster = [];
    let storedStations = [];
    try {
      const storedFood = JSON.parse(localStorage.getItem('lunar_food_master') || '[]');
      const storedStationList = JSON.parse(localStorage.getItem('lunar_kitchen_stations') || '[]');
      foodMaster = Array.isArray(storedFood) ? storedFood : [];
      storedStations = Array.isArray(storedStationList) ? storedStationList : [];
    } catch {
      foodMaster = [];
      storedStations = [];
    }

    const stationById = {
      ...WAITER_STATION_BY_ID,
      ...Object.fromEntries(storedStations.map((station) => [station.id, station.name]))
    };
    const masterByName = new Map(foodMaster.map((item) => [String(item.name || '').trim().toLowerCase(), item]));
    const combinedDishes = [];
    const seenNames = new Set();
    [...(Array.isArray(menuItems) ? menuItems : []), ...PUBLIC_MENU_DISHES].forEach((item) => {
      const key = String(item?.name || '').trim().toLowerCase();
      if (!key || seenNames.has(key)) return;
      seenNames.add(key);
      combinedDishes.push(item);
    });

    return combinedDishes
      .filter((item) => item.available !== false && item.isAvailable !== false && item.status !== 'Temporarily Unavailable')
      .map((item) => {
        const masterItem = masterByName.get(String(item.name || '').trim().toLowerCase());
        return {
          ...item,
          price: Number(item.price) || 0,
          veg: resolveDishIsVeg(item.name, item.veg ?? item.isVeg ?? masterItem?.isVeg),
          kitchenStation: inferWaiterDishStation(item, masterItem, stationById)
        };
      })
      .filter((item) => item.kitchenStation === orderStation)
      .filter((item) => {
        const query = menuSearch.trim().toLowerCase();
        return !query || [item.name, item.category, item.description]
          .filter(Boolean).some((value) => String(value).toLowerCase().includes(query));
      });
  }, [menuItems, orderStation, menuSearch]);

  // Table details / bill modal
  const [viewSessionModal, setViewSessionModal] = useState(null);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);

  // Status Filter for Order Management
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');

  const getPendingCustomerOrderForTable = (table, tableNumber) => {
    const tableNo = normalizeTableNumber(table?.tableNo || tableNumber);
    const tableRecord = tables.find((entry) => Number(entry.number) === Number(tableNumber));
    const activeSession = sessions.find((session) => (
      Number(session.tableNumber) === Number(tableNumber) && session.status === 'Active'
    ));
    const sessionId = tableRecord?.activeSessionId || activeSession?.sessionId || '';
    const reservationId = table?.isReservationDriven && table.reservationId && table.reservationId !== 'Available'
      ? String(table.reservationId)
      : '';
    const customerName = String(table?.customer?.name || '').trim().toLowerCase();
    const activeTableOrders = (Array.isArray(orders) ? orders : [])
      .filter((order) => normalizeTableNumber(order.tableNumber) === tableNo)
      .filter((order) => {
        const st = String(order.status || '').toLowerCase();
        const pSt = String(order.paymentStatus || '').toLowerCase();
        return !['cancelled', 'rejected', 'completed'].includes(st) && pSt !== 'paid';
      })
      .sort((a, b) => Date.parse(b.updatedAt || b.createdAt || 0) - Date.parse(a.updatedAt || a.createdAt || 0));

    return activeTableOrders.find((order) => reservationId && String(order.reservationId || '') === reservationId)
      || activeTableOrders.find((order) => sessionId && String(order.sessionId || '') === String(sessionId))
      || activeTableOrders.find((order) => customerName && String(order.customerName || '').trim().toLowerCase() === customerName)
      || activeTableOrders[0]
      || null;
  };

  const orderItemsFromSavedOrder = (order) => (Array.isArray(order?.items) ? order.items : []).map((item, index) => {
    const savedCustomization = String(item.customization || item.customizations || '');
    const matchedPreset = DISH_CUSTOMIZATION_OPTIONS.find((option) => (
      option.value !== 'Standard' && savedCustomization.startsWith(option.value)
    ));
    const customizationPreset = matchedPreset?.value || 'Standard';
    const customNote = matchedPreset
      ? savedCustomization.slice(matchedPreset.value.length).replace(/^[\W_]+/u, '').trim()
      : savedCustomization;
    const extraPrice = matchedPreset?.extraPrice || 0;
    const savedPrice = Number(item.price) || 0;
    return {
      ...item,
      id: `saved-${item.id || index}-${index}`,
      basePrice: Math.max(0, savedPrice - extraPrice),
      price: savedPrice,
      qty: Math.max(1, Number(item.qty) || 1),
      veg: resolveDishIsVeg(item.name, item.veg),
      customizationPreset,
      customNote,
      customization: savedCustomization,
      notes: item.notes || ''
    };
  });

  const loadTakeOrderForTable = (table, selectedNumber) => {
    const tableNumber = Number(selectedNumber || table?.number || selectedTableNumber) || 1;
    const tableNo = table?.tableNo || `T${String(tableNumber).padStart(2, '0')}`;
    const hasReservation = Boolean(table?.isReservationDriven && table.reservationId && table.reservationId !== 'Available');
    const existingOrder = getPendingCustomerOrderForTable(table, tableNumber);
    const buildShortTableOrderId = (tbl) => {
      const base = `ORD-${tbl}`;
      const existingIds = new Set((orders || []).map((o) => String(o?.id || '').toUpperCase()));
      if (!existingIds.has(base.toUpperCase())) return base;
      let counter = 2;
      while (existingIds.has(`${base}-${counter}`.toUpperCase())) {
        counter += 1;
      }
      return `${base}-${counter}`;
    };
    const stationFromOrder = mapWaiterKitchenStation(existingOrder?.station)
      || inferWaiterDishStation(existingOrder?.items?.[0] || {}, null, WAITER_STATION_BY_ID);
    const savedTime = existingOrder?.createdAt
      ? new Date(existingOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : (existingOrder?.time || '');

    setSelectedTableNumber(tableNumber);
    setOrderIdDraft(existingOrder?.id || buildShortTableOrderId(tableNo));
    setOrderTimeDraft(savedTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    setOrderCustomerName(existingOrder?.customerName || (hasReservation ? table.customer?.name || '' : ''));
    setOrderReservationId(existingOrder?.reservationId || (hasReservation ? table.reservationId : ''));
    setOrderPriority(['Normal', 'High', 'Urgent'].includes(existingOrder?.priority) ? existingOrder.priority : 'Normal');
    setOrderStation(stationFromOrder);
    setIsExistingCustomerOrder(Boolean(existingOrder));
    setExistingOrderStatusDraft(existingOrder?.status || '');
    setSelectedMenuItems(orderItemsFromSavedOrder(existingOrder));
    setOrderCustomization(existingOrder?.orderCustomization || '');
    setOrderNotes(existingOrder?.customerNote || '');
    setOpenCustomizationForItem(null);
    setOrderSubmitError('');
    setMenuSearch('');
  };

  const openTakeOrderModal = (table = assigned9TablesData.find((item) => item.number === Number(selectedTableNumber))) => {
    loadTakeOrderForTable(table, table?.number || selectedTableNumber);
    setOrderModalOpen(true);
  };

  const handleOrderTargetTableChange = (tableNumber) => {
    const nextTable = assigned9TablesData.find((table) => table.number === Number(tableNumber));
    loadTakeOrderForTable(nextTable, tableNumber);
  };

  // Handle Logout (Navigates to Login page)
  const handleLogout = () => {
    if (logout) logout();
    navigate('/login');
  };

  // Open Dish Customization card (matching Customer Menu page)
  const handleOpenWaiterDishCustomizer = (item) => {
    setCustomizingWaiterDish({
      ...item,
      basePrice: Number(item.price) || 0,
      qty: 1,
      veg: resolveDishIsVeg(item.name, item.veg ?? item.isVeg),
      customizationPreset: 'Standard',
      customNote: ''
    });
    setWaiterCustomDropdownOpen(false);
  };

  const handleConfirmWaiterDish = () => {
    if (!customizingWaiterDish) return;
    const preset = DISH_CUSTOMIZATION_OPTIONS.find((option) => option.value === customizingWaiterDish.customizationPreset) || DISH_CUSTOMIZATION_OPTIONS[0];
    const trimmedNote = String(customizingWaiterDish.customNote || '').trim();
    const qty = Math.max(1, Number(customizingWaiterDish.qty) || 1);
    const unitPrice = (Number(customizingWaiterDish.basePrice ?? customizingWaiterDish.price) || 0) + preset.extraPrice;
    const customizationText = buildCustomizationText(preset.value, trimmedNote);

    setSelectedMenuItems((prev) => {
      const existing = prev.find(
        (i) =>
          String(i.name).toLowerCase() === String(customizingWaiterDish.name).toLowerCase() &&
          (i.customizationPreset || 'Standard') === preset.value &&
          String(i.customNote || '').trim() === trimmedNote
      );
      if (existing) {
        return prev.map((i) => (i.id === existing.id ? { ...i, qty: i.qty + qty } : i));
      }
      const hasIdCollision = prev.some((i) => i.id === customizingWaiterDish.id);
      return [
        ...prev,
        {
          ...customizingWaiterDish,
          id: hasIdCollision ? `${customizingWaiterDish.id}-${Date.now()}` : customizingWaiterDish.id,
          basePrice: Number(customizingWaiterDish.basePrice ?? customizingWaiterDish.price) || 0,
          price: unitPrice,
          qty,
          veg: resolveDishIsVeg(customizingWaiterDish.name, customizingWaiterDish.veg ?? customizingWaiterDish.isVeg),
          customizationPreset: preset.value,
          customNote: trimmedNote,
          customization: customizationText,
          notes: trimmedNote
        }
      ];
    });
    setWaiterCustomDropdownOpen(false);
    setCustomizingWaiterDish(null);
  };

  // Add item to ticket
  const handleAddDish = (item) => {
    setSelectedMenuItems(prev => {
      const existing = prev.find(i => i.id === item.id || String(i.name).toLowerCase() === String(item.name).toLowerCase());
      if (existing) {
        return prev.map(i => i.id === existing.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, {
        ...item,
        id: item.id,
        basePrice: Number(item.price) || 0,
        price: Number(item.price) || 0,
        qty: 1,
        veg: resolveDishIsVeg(item.name, item.veg ?? item.isVeg),
        customizationPreset: 'Standard',
        customNote: '',
        customization: '',
        notes: ''
      }];
    });
  };

  const handleUpdateItemQty = (id, delta) => {
    setSelectedMenuItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.qty + delta;
        return newQty > 0 ? { ...item, qty: newQty } : null;
      }
      return item;
    }).filter(Boolean));
  };

  const handleUpdateItemCustomization = (id, customizationPreset) => {
    const preset = DISH_CUSTOMIZATION_OPTIONS.find((option) => option.value === customizationPreset) || DISH_CUSTOMIZATION_OPTIONS[0];
    setSelectedMenuItems((previous) => previous.map((item) => {
      if (item.id !== id) return item;
      const basePrice = Number(item.basePrice ?? item.price) || 0;
      return {
        ...item,
        customizationPreset: preset.value,
        price: basePrice + preset.extraPrice,
        customization: buildCustomizationText(preset.value, item.customNote)
      };
    }));
    setOpenCustomizationForItem(null);
  };

  const handleUpdateItemCustomNote = (id, customNote) => {
    setSelectedMenuItems((previous) => previous.map((item) => (
      item.id === id
        ? { ...item, customNote, customization: buildCustomizationText(item.customizationPreset, customNote) }
        : item
    )));
  };

  // Save the complete waiter ticket through the API before reporting success.
  const handleCreateOrderSubmit = async (e) => {
    e.preventDefault();
    if (selectedMenuItems.length === 0) {
      setOrderSubmitError('Add at least one dish to the order ticket.');
      return;
    }
    if (!orderCustomerName.trim()) {
      setOrderSubmitError('Enter the customer name before sending the order.');
      return;
    }

    const tableObj = tables.find((table) => table.number === Number(selectedTableNumber));
    const activeSession = sessions.find((session) => (
      Number(session.tableNumber) === Number(selectedTableNumber) && session.status === 'Active'
    ));
    const targetSessionId = tableObj?.activeSessionId || activeSession?.sessionId || '';
    const cleanNum = Number(selectedTableNumber);
    const tableNoFormatted = cleanNum < 10 ? `T0${cleanNum}` : `T${cleanNum}`;
    const itemsSummary = selectedMenuItems.map(m => m.name).join(', ');
    const totalCalc = selectedMenuItems.reduce((s, it) => s + (it.price * it.qty), 0);
    const idempotencyKey = `waiter-${orderIdDraft}`;

    setIsSubmittingOrder(true);
    setOrderSubmitError('');
    let response;
    try {
      response = await submitWaiterOrder({
        id: orderIdDraft,
        kotId: `KOT-${orderIdDraft.slice(-10)}`,
        sessionId: targetSessionId,
        tableNumber: tableNoFormatted,
        reservationId: orderReservationId,
        customerName: orderCustomerName.trim(),
        waiter: waiterProfile.name,
        priority: orderPriority,
        station: orderStation,
        orderCustomization: orderCustomization.trim(),
        customerNote: orderNotes.trim(),
        idempotencyKey,
        existingOrderId: isExistingCustomerOrder ? orderIdDraft : '',
        items: selectedMenuItems.map((item) => ({
          id: item.id,
          name: item.name,
          category: item.category || '',
          price: Number(item.price) || 0,
          qty: Math.max(1, Number(item.qty) || 1),
          veg: item.veg !== false,
          customization: item.customization || '',
          notes: item.notes || ''
        }))
      });
    } catch (error) {
      setIsSubmittingOrder(false);
      setOrderSubmitError(error?.message || 'The order could not be saved. Please retry.');
      return;
    }

    setIsSubmittingOrder(false);
    if (!response?.ok || !response.order) {
      setOrderSubmitError(response?.error || 'The order could not be saved. Please retry.');
      return;
    }

    const savedOrder = response.order;
    const savedItems = Array.isArray(savedOrder.items) ? savedOrder.items : [];

    // Prepend to My Orders list so new orders appear immediately
    const newMyOrder = {
      id: savedOrder.id,
      tableNo: savedOrder.tableNumber || tableNoFormatted,
      customerName: savedOrder.customerName || orderCustomerName.trim(),
      orderType: savedOrder.placedBy || (isExistingCustomerOrder ? 'Customer / Waiter' : 'Waiter Added'),
      items: savedItems.map((item) => item.name).join(', ') || itemsSummary,
      orderTime: savedOrder.createdAt
        ? new Date(savedOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : orderTimeDraft,
      status: savedOrder.status || 'Pending',
      priority: savedOrder.priority || orderPriority,
      station: savedOrder.station || orderStation,
      totalAmount: Number(savedOrder.totalAmount) || totalCalc,
      itemDetails: savedItems.map((item) => ({
        name: item.name,
        qty: Number(item.qty) || 1,
        price: Number(item.price) || 0,
        customization: item.customization || '',
        notes: item.notes || ''
      })),
      notes: [savedOrder.orderCustomization, savedOrder.customerNote].filter(Boolean).join(' • ')
    };

    setMyOrdersList((prev) =>
      prev.some((o) => o.id === savedOrder.id)
        ? prev.map((o) => (o.id === savedOrder.id ? { ...o, ...newMyOrder } : o))
        : [newMyOrder, ...prev]
    );
    refreshOrders?.();
    setSelectedMenuItems([]);
    setOrderCustomization('');
    setOrderNotes('');
    setOrderModalOpen(false);
    alert(`Order #${savedOrder.id} saved and sent to the Kitchen for Table ${tableNoFormatted}.`);
  };

  // Sidebar navigation items:
  // Dashboard, My Tables, My Order, Billing & Requests, My Profile
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'tables', label: 'My Tables', icon: UtensilsCrossed },
    { id: 'my-orders', label: 'My Order', icon: ShoppingCart },
    { id: 'billing', label: 'Billing & Requests', icon: Receipt },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
  ];

  const handleNavClick = (item) => {
    setActiveTab(item.id);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF5F0] flex font-sans text-[#2D2528] selection:bg-[#F5C242] selection:text-[#2E120A]">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-[#2D2528]/60 z-40 lg:hidden backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR: #4A0E17 Wine Red Background with Reception-style Centered Header & Active Pill */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#4A0E17] text-white flex flex-col justify-between transition-transform duration-300 shadow-2xl lg:translate-x-0 overflow-hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="relative z-10 px-5 pt-7 pb-2">
          {/* Brand Header: Centered Leaf Emblem + Lunar + WAITER PORTAL */}
          <div 
            className="flex flex-col items-center text-center cursor-pointer group select-none"
            onClick={() => {
              setActiveTab('dashboard');
              setSidebarOpen(false);
            }}
          >
            <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-xs transition-transform group-hover:scale-110">
              <svg 
                className="w-5 h-5 text-[#F5C242]" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </div>
            <h1 className="font-serif text-[22px] font-bold text-white tracking-wide leading-tight">
              Lunar
            </h1>
            <p className="text-[10px] uppercase font-semibold tracking-[0.25em] text-white/90 mt-1">
              WAITER PORTAL
            </p>
          </div>

          {/* Thin Divider under Brand Header */}
          <div className="border-t border-white/20 mt-4 mb-4 w-full" />

          {/* Navigation Links */}
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id || (item.id === 'profile' && activeTab === 'settings');

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-[14.5px] transition-all text-left cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-white via-white to-[#FCE8EB] text-[#4A0E17] font-bold shadow-md shadow-black/10'
                      : 'text-white/95 hover:bg-white/10 hover:text-white font-medium'
                  }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-[#4A0E17]' : 'text-white'}`} />
                  <span className="tracking-wide">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom: Thin Divider & Logout */}
        <div className="relative z-10 px-5 pb-6 pt-0">
          <div className="border-t border-white/20 mb-3.5 w-full" />
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-[15px] font-semibold text-white hover:bg-white/10 transition-colors text-left cursor-pointer"
          >
            <LogOut className="w-5 h-5 shrink-0 text-white" />
            <span className="tracking-wide font-bold">Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 min-w-0 lg:pl-64 flex flex-col min-h-screen overflow-x-clip">
        
        {/* TOP HEADER: CRISP LUXURY WHITE NAVBAR (MATCHING REFERENCE UI + HANKEN GROTESK) */}
        <header className="bg-white border-b border-[#FAE0E1] px-3.5 sm:px-8 py-2.5 sm:py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-2 sticky top-0 z-30 shadow-2xs w-full min-w-0 font-['Hanken_Grotesk'] font-hanken">
          {/* Left Greeting */}
          <div className="order-1 flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 sm:p-2 rounded-xl bg-white border border-[#FAE0E1] text-[#2D2528] shadow-xs cursor-pointer hover:bg-[#F0EDE8] transition-colors shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="font-hanken text-base sm:text-2xl font-bold tracking-tight text-[#8F1533] truncate">
                {activeTab === 'profile' || activeTab === 'settings'
                  ? 'My Profile'
                  : activeTab === 'billing'
                  ? 'Billing & Requests'
                  : activeTab === 'my-orders'
                  ? 'My Order'
                  : activeTab === 'tables'
                  ? 'My Tables'
                  : 'Dashboard'}
              </h2>
              <p className="hidden sm:block font-hanken text-xs text-[#7A6E71] mt-0.5 truncate">
                {activeTab === 'profile' || activeTab === 'settings'
                  ? "Manage your profile and account details."
                  : activeTab === 'billing'
                  ? "Manage billing and view payment details."
                  : activeTab === 'my-orders'
                  ? "Manage your orders and serve your customers."
                  : activeTab === 'tables' 
                  ? "Here's your assigned tables for today." 
                  : "Quick overview of today's activity."}
              </p>
            </div>
          </div>

          {/* Date Pill & Time Pill */}
          <div className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pt-1.5 sm:pt-0 border-t border-[#FAE0E1]/70 sm:border-t-0 shrink-0">
            {/* Date Range Filter Pill & Popup */}
            <TopbarDateFilter
              onOpen={() => {
                setNotificationsOpen(false);
                setProfileDropdownOpen(false);
              }}
            />

            {/* Live Real-Time Clock Pill */}
            <LiveClockPill iconClassName="text-[#D94B68]" borderClassName="border-[#FAE0E1]" />
          </div>

          {/* Notification Bell & User Badge */}
          <div className="order-2 sm:order-3 flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Real-Time Notification Bell with Redirect */}
            <PortalNotificationBell
              role="waiter"
              title="Floor Notifications"
              accentColor="#D94B68"
              badgeBgClass="bg-red-600"
              buttonClassName="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#FAE0E1] text-[#2D2528] hover:bg-[#F0EDE8]"
              onOpen={() => setProfileDropdownOpen(false)}
              onNavigate={(tab) => {
                if (tab) setActiveTab(tab);
              }}
            />

            {/* Profile Pill with Dropdown (My Profile & Logout) */}
            <div className="relative" ref={profileDropdownRef}>
              <button 
                type="button"
                onClick={() => setProfileDropdownOpen(prev => !prev)}
                className="bg-white border border-[#FAE0E1] shadow-xs p-0.5 sm:pl-1.5 sm:pr-3 sm:py-1 rounded-full flex items-center gap-2 cursor-pointer hover:bg-[#F0EDE8] transition-colors focus:outline-hidden"
                aria-expanded={profileDropdownOpen}
                aria-haspopup="true"
                title="Profile Menu"
              >
                <img
                  src={profileData.avatar}
                  alt={profileData.name}
                  onError={(e) => { e.target.src = FALLBACK_AVATAR; }}
                  className="w-7 h-7 rounded-full object-cover border border-[#EFE5DE]"
                />
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-[#2D2528] leading-tight">
                    {profileData.name ? profileData.name.split(' ')[0] : 'Rohit'}
                  </p>
                  <p className="text-[10px] text-[#7A6E71] leading-none">
                    {profileData.role || 'Waiter'}
                  </p>
                </div>
                <ChevronDown className={`hidden sm:block w-3.5 h-3.5 text-[#7A6E71] ml-1 transition-transform duration-200 ${profileDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Profile Dropdown Menu */}
              {profileDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-[#EFE5DE] shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  {/* Dropdown Header with Avatar & Name */}
                  <div className="px-3.5 py-2 border-b border-[#F4EDE8] flex items-center gap-2.5">
                    <img
                      src={profileData.avatar}
                      alt={profileData.name}
                      onError={(e) => { e.target.src = FALLBACK_AVATAR; }}
                      className="w-8 h-8 rounded-full object-cover border border-[#EFE5DE] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#2D2528] truncate leading-tight">
                        {profileData.name || 'Rohit Sharma'}
                      </p>
                      <p className="text-[10px] text-[#7A6E71] truncate">
                        {profileData.role || 'Waiter'}
                      </p>
                    </div>
                  </div>

                  {/* Dropdown Menu Items */}
                  <div className="py-1">
                    {/* My Profile */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('profile');
                        setProfileDropdownOpen(false);
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 text-xs text-[#2D2528] hover:bg-[#FAF7F5] hover:text-[#541525] font-semibold transition-colors text-left cursor-pointer group"
                    >
                      <UserIcon className="w-4 h-4 text-[#7A6E71] group-hover:text-[#541525] transition-colors" />
                      <span>My Profile</span>
                    </button>

                    {/* Logout */}
                    <button
                      type="button"
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        handleLogout();
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 text-xs text-red-600 hover:bg-red-50 font-semibold transition-colors text-left cursor-pointer group"
                    >
                      <LogOut className="w-4 h-4 text-red-600 group-hover:scale-105 transition-transform" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* MAIN BODY CONTENT */}
        <main className="px-4 sm:px-8 py-6 flex-1 w-full min-w-0 max-w-[1600px]">

          {/* TAB: MY ORDERS (EXACT REFERENCE DESIGN FROM USER SCREENSHOT) */}
          {activeTab === 'my-orders' && (
            <div className="space-y-6">
              {/* Top Metric Stat Cards (5 Cards with smooth hover animation, non-clickable) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
                
                {/* Card 1: Completed Orders */}
                <div className="bg-[#FFF0F3] border border-[#FDE2E4] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="w-9 h-9 rounded-full bg-[#FFD6DC] flex items-center justify-center text-[#7B1F34] shrink-0">
                    <ClocheIcon className="w-4.5 h-4.5 text-[#7B1F34]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#7A6E71] font-medium leading-tight">Completed Orders</p>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] mt-0.5 leading-tight">
                      {myOrdersCounts.served}
                    </p>
                  </div>
                </div>

                {/* Card 2: Ready Orders */}
                <div className="bg-[#F0FDF4] border border-[#DCFCE7] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="w-9 h-9 rounded-full bg-[#22C55E] flex items-center justify-center text-white shrink-0 shadow-xs">
                    <Check className="w-4.5 h-4.5 stroke-[3]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#7A6E71] font-medium leading-tight">Ready Orders</p>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] mt-0.5 leading-tight">
                      {myOrdersCounts.ready}
                    </p>
                  </div>
                </div>

                {/* Card 3: Preparing Orders */}
                <div className="bg-[#FFF7ED] border border-[#FFEDD5] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="w-9 h-9 rounded-full bg-[#EA580C] flex items-center justify-center text-white shrink-0 shadow-xs">
                    <ChefHat className="w-4.5 h-4.5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-[#7A6E71] font-medium leading-tight">Preparing Orders</p>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] mt-0.5 leading-tight">
                      {myOrdersCounts.preparing}
                    </p>
                  </div>
                </div>

                {/* Card 4: Pending Orders */}
                <div className="bg-[#FAF5FF] border border-[#EDE9FE] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="w-9 h-9 rounded-full bg-[#EDE9FE] flex items-center justify-center text-[#7C3AED] shrink-0">
                    <Clock className="w-4.5 h-4.5 stroke-[2.5]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#7A6E71] font-medium leading-tight">Pending Orders</p>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] mt-0.5 leading-tight">
                      {myOrdersCounts.pending}
                    </p>
                  </div>
                </div>

                {/* Card 5: Total Orders (Solid Maroon) */}
                <div className="bg-[#541525] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 text-white shadow-xs col-span-2 sm:col-span-1 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-white shrink-0">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-white/80 font-medium leading-tight">Total Orders</p>
                    <p className="text-xl sm:text-2xl font-bold text-white mt-0.5 leading-tight">
                      {myOrdersCounts.total}
                    </p>
                  </div>
                </div>

              </div>

              {/* 3. Filter & Controls Bar */}
              <div className="flex flex-wrap justify-between items-center gap-3">
                
                {/* Status Filter Tabs (Pills) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {['All Orders', 'Pending', 'Preparing', 'Ready', 'Served', 'Completed'].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => {
                        setMyOrdersStatusFilter(status);
                        setMyOrdersPage(1);
                      }}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        myOrdersStatusFilter === status
                          ? 'bg-[#541525] text-white shadow-xs font-bold'
                          : 'bg-white text-[#7A6E71] border border-[#EFE5DE] hover:bg-[#FAF7F5] hover:text-[#2D2528]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                {/* Right Controls: Search, Table Filter Dropdown, Add New Order */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  
                  {/* Search Input */}
                  <div className="relative flex-1 sm:w-52 xl:w-56">
                    <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9E9093]" />
                    <input
                      type="text"
                      value={myOrdersSearchQuery}
                      onChange={(e) => {
                        setMyOrdersSearchQuery(e.target.value);
                        setMyOrdersPage(1);
                      }}
                      placeholder="Search Order ID or Customer..."
                      className="w-full pl-9 pr-3 py-2 rounded-full bg-white border border-[#EFE5DE] text-xs text-[#2D2528] placeholder:text-[#9E9093] focus:outline-none focus:ring-2 focus:ring-[#541525]/20 focus:border-[#541525] shadow-2xs"
                    />
                  </div>

                  {/* All Tables Dropdown */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setTableFilterDropdownOpen(!tableFilterDropdownOpen)}
                      className="px-3.5 py-2 rounded-full bg-white border border-[#EFE5DE] text-xs font-semibold text-[#2D2528] flex items-center gap-1.5 whitespace-nowrap hover:bg-[#FAF7F5] transition-colors shadow-2xs cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-[#7A6E71]" />
                      <span>{myOrdersTableFilter === 'All' ? 'All Tables' : myOrdersTableFilter}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#7A6E71]" />
                    </button>

                    {tableFilterDropdownOpen && (
                      <div className="absolute right-0 mt-1.5 w-44 max-h-64 overflow-y-auto bg-white rounded-xl border border-[#EFE5DE] shadow-xl py-1.5 z-30">
                        {['All', ...Array.from({ length: 16 }, (_, idx) => `T${String(idx + 1).padStart(2, '0')}`)].map(tbl => (
                          <button
                            key={tbl}
                            type="button"
                            onClick={() => {
                              setMyOrdersTableFilter(tbl);
                              setTableFilterDropdownOpen(false);
                              setMyOrdersPage(1);
                            }}
                            className={`w-full text-left px-3.5 py-1.5 text-xs font-medium hover:bg-[#FAF5F0] transition-colors flex items-center justify-between cursor-pointer ${
                              myOrdersTableFilter === tbl ? 'font-bold text-[#541525] bg-[#FAF5F0]' : 'text-[#2D2528]'
                            }`}
                          >
                            <span>{tbl === 'All' ? 'All Tables' : `Table ${tbl}`}</span>
                            {myOrdersTableFilter === tbl && <Check className="w-3.5 h-3.5 text-[#541525]" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                </div>

              </div>

              {/* 4. Orders Table (Exact Reference Styling Matching Image) */}
              <div className="bg-white rounded-2xl border border-[#EFE5DE] shadow-xs overflow-hidden">
                <div className="overflow-x-auto no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF7F5] border-y border-[#F4EDE8] text-[#541525] text-xs font-bold select-none">
                        {/* 1. Order ID */}
                        <th 
                          onClick={() => handleSort('id')} 
                          className="py-3.5 px-3 font-bold cursor-pointer hover:bg-[#F2ECE6] transition-colors whitespace-nowrap text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Order ID</span>
                            <ArrowUpDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0" />
                          </div>
                        </th>

                        {/* 2. Order Time */}
                        <th 
                          onClick={() => handleSort('orderTime')} 
                          className="py-3.5 px-3 font-bold cursor-pointer hover:bg-[#F2ECE6] transition-colors whitespace-nowrap text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Order Time</span>
                            <ArrowUpDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0" />
                          </div>
                        </th>

                        {/* 3. Table */}
                        <th 
                          onClick={() => handleSort('tableNo')} 
                          className="py-3.5 px-3 font-bold cursor-pointer hover:bg-[#F2ECE6] transition-colors whitespace-nowrap text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Table</span>
                            <ArrowUpDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0" />
                          </div>
                        </th>

                        {/* 4. Priority */}
                        <th 
                          onClick={() => handleSort('priority')} 
                          className="py-3.5 px-3 font-bold cursor-pointer hover:bg-[#F2ECE6] transition-colors whitespace-nowrap text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Priority</span>
                            <ArrowUpDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0" />
                          </div>
                        </th>

                        {/* 5. Station */}
                        <th 
                          onClick={() => handleSort('station')} 
                          className="py-3.5 px-3 font-bold cursor-pointer hover:bg-[#F2ECE6] transition-colors whitespace-nowrap text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Station</span>
                            <ArrowUpDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0" />
                          </div>
                        </th>

                        {/* 6. Customer / Dishes */}
                        <th 
                          onClick={() => handleSort('customerName')} 
                          className="py-3.5 px-3 font-bold cursor-pointer hover:bg-[#F2ECE6] transition-colors whitespace-nowrap text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Customer / Dishes</span>
                            <ArrowUpDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0" />
                          </div>
                        </th>

                        {/* 7. Items */}
                        <th 
                          onClick={() => handleSort('items')} 
                          className="py-3.5 px-3 font-bold cursor-pointer hover:bg-[#F2ECE6] transition-colors whitespace-nowrap text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Items</span>
                            <ArrowUpDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0" />
                          </div>
                        </th>

                        {/* 8. Total Amount (Kept as explicitly requested) */}
                        <th 
                          onClick={() => handleSort('totalAmount')} 
                          className="py-3.5 px-3 font-bold cursor-pointer hover:bg-[#F2ECE6] transition-colors whitespace-nowrap text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Total Amount</span>
                            <ArrowUpDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0" />
                          </div>
                        </th>

                        {/* 9. Status (No sort arrow in reference image) */}
                        <th className="py-3.5 px-3 font-bold whitespace-nowrap text-left">
                          Status
                        </th>

                        {/* 10. Action (No sort arrow in reference image) */}
                        <th className="py-3.5 px-3 font-bold text-center whitespace-nowrap">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4EDE8] text-xs text-[#2D2528]">
                      {filteredAndSortedMyOrders.length === 0 ? (
                        <tr>
                          <td colSpan="10" className="py-12 text-center text-[#7A6E71]">
                            <p className="text-sm font-semibold">No orders found matching your filters.</p>
                            <p className="text-xs mt-1">Try resetting the status tab or searching for another keyword.</p>
                          </td>
                        </tr>
                      ) : (
                        paginatedMyOrders.map((ord) => {
                          const priority = getOrderPriority(ord);
                          const station = getOrderStation(ord);
                          const itemsCount = getOrderItemsCount(ord);
                          return (
                            <tr 
                              key={ord.id}
                              className="hover:bg-[#FAF7F5] transition-colors"
                            >
                              {/* 1. Order ID */}
                              <td className="py-3.5 px-3 font-bold text-[#2D2528] whitespace-nowrap">
                                <span className="block max-w-[110px] truncate" title={ord.id}>
                                  {ord.id}
                                </span>
                              </td>

                              {/* 2. Order Time */}
                              <td className="py-3.5 px-3 text-[#2D2528] whitespace-nowrap text-xs font-medium">
                                {ord.orderTime}
                              </td>

                              {/* 3. Table */}
                              <td className="py-3.5 px-3 font-bold text-[#2D2528] whitespace-nowrap">
                                Table {ord.tableNo.replace(/^Table\s*/i, '')}
                              </td>

                              {/* 4. Priority */}
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                {priority === 'Urgent' ? (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]">
                                    Urgent
                                  </span>
                                ) : priority === 'High' ? (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FFEDD5] text-[#C2410C] border border-[#FED7AA]">
                                    High
                                  </span>
                                ) : priority === 'Medium' ? (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
                                    Medium
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]">
                                    Normal
                                  </span>
                                )}
                              </td>

                              {/* 5. Station */}
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <span className="inline-flex items-center max-w-[115px] truncate px-2.5 py-0.5 rounded-lg text-xs font-medium bg-[#FAF5F0] text-[#541525] border border-[#EFE5DE]" title={station}>
                                  {station}
                                </span>
                              </td>

                              {/* 6. Customer / Dishes */}
                              <td className="py-3.5 px-3 max-w-[190px]">
                                <div className="font-bold text-[#2D2528] leading-tight truncate max-w-[170px]" title={ord.customerName}>
                                  {ord.customerName}
                                </div>
                                <div className="text-[11px] text-[#7A6E71] truncate max-w-[180px] mt-0.5 font-normal" title={ord.items}>
                                  {ord.items}
                                </div>
                              </td>

                              {/* 7. Items */}
                              <td className="py-3.5 px-3 font-semibold text-[#2D2528] whitespace-nowrap">
                                {itemsCount} {itemsCount === 1 ? 'Item' : 'Items'}
                              </td>

                              {/* 8. Total Amount (Kept as explicitly requested) */}
                              <td className="py-3.5 px-3 font-bold text-[#541525] whitespace-nowrap">
                                ₹{getOrderNetAmount(ord.totalAmount, ord.status, ord.tableNo, tables, { order: ord, bookings }).toLocaleString('en-IN')}
                              </td>

                              {/* 9. Status */}
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                {ord.status === 'Preparing' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFEDD5] text-[#C2410C]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C]"></span>
                                    Preparing
                                  </span>
                                ) : ord.status === 'Ready' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EDE9FE] text-[#6D28D9]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]"></span>
                                    Ready
                                  </span>
                                ) : ord.status === 'Served' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#D1FAE5] text-[#059669]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>
                                    Served
                                  </span>
                                ) : ord.status === 'On Hold' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
                                    On Hold
                                  </span>
                                ) : ord.status === 'Delayed' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
                                    Delayed
                                  </span>
                                ) : ord.status === 'Completed' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
                                    Completed
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#B91C1C]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
                                    {ord.status || 'Pending'}
                                  </span>
                                )}
                              </td>

                              {/* 10. Action */}
                              <td className="py-3.5 px-3 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedViewOrder(ord)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#541525]/30 text-[#541525] bg-white hover:bg-[#541525] hover:text-white transition-all text-xs font-semibold shadow-2xs cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls for My Orders */}
                <div className="border-t border-[#F4EDE8] px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-end gap-3 bg-white">
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMyOrdersPage(p => Math.max(1, p - 1))}
                      disabled={myOrdersPage === 1}
                      className="px-3 py-1.5 rounded-lg border border-[#EFE5DE] text-xs font-semibold text-[#2D2528] hover:bg-[#FAF7F5] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalMyOrdersPages }, (_, i) => i + 1).map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setMyOrdersPage(num)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            myOrdersPage === num
                              ? 'bg-[#541525] text-white shadow-xs'
                              : 'bg-white text-[#7A6E71] border border-[#EFE5DE] hover:bg-[#FAF7F5] hover:text-[#2D2528]'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setMyOrdersPage(p => Math.min(totalMyOrdersPages, p + 1))}
                      disabled={myOrdersPage === totalMyOrdersPages}
                      className="px-3 py-1.5 rounded-lg border border-[#EFE5DE] text-xs font-semibold text-[#2D2528] hover:bg-[#FAF7F5] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB: MY TABLES (EXACT REFERENCE DESIGN FROM IMAGE 1) */}
          {activeTab === 'tables' && (
            <div className="flex flex-col lg:flex-row items-start gap-5">
              
              {/* LEFT SIDE: Stat Cards, Search & 4 Dropdown Filters, 3x3 Tables Grid */}
              <div className="flex-1 w-full min-w-0 space-y-4">
                
                {/* 1. 4 Summary Stat Cards Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  
                  {/* 1: My Assigned Tables */}
                  <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#EFE6DE] shadow-xs flex items-center gap-3.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-default">
                    <div className="w-10 h-10 rounded-full bg-[#FCE8EB] flex items-center justify-center shrink-0">
                      <DinerBoothIcon className="w-4.5 h-4.5 text-[#7B1F34]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#6C5A59] font-medium leading-tight">My Assigned Tables</p>
                      <p className="text-xl sm:text-2xl font-bold text-[#4A1525] leading-tight mt-0.5">{assignedTableStats.total}</p>
                    </div>
                  </div>

                  {/* 2: Available */}
                  <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#EFE6DE] shadow-xs flex items-center gap-3.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-default">
                    <div className="w-10 h-10 rounded-full bg-[#DCFCE7] flex items-center justify-center shrink-0">
                      <Check className="w-4.5 h-4.5 text-emerald-600 stroke-[3]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#6C5A59] font-medium leading-tight">Available</p>
                      <p className="text-xl sm:text-2xl font-bold text-[#15803D] leading-tight mt-0.5">{assignedTableStats.available}</p>
                    </div>
                  </div>

                  {/* 3: Occupied */}
                  <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#EFE6DE] shadow-xs flex items-center gap-3.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-default">
                    <div className="w-10 h-10 rounded-full bg-[#FCE8EB] flex items-center justify-center shrink-0">
                      <Users className="w-4.5 h-4.5 text-[#7B1F34]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#6C5A59] font-medium leading-tight">Occupied</p>
                      <p className="text-xl sm:text-2xl font-bold text-[#7B1F34] leading-tight mt-0.5">{assignedTableStats.occupied}</p>
                    </div>
                  </div>

                  {/* 4: Reserved */}
                  <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#EFE6DE] shadow-xs flex items-center gap-3.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-default">
                    <div className="w-10 h-10 rounded-full bg-[#FEF3C7] flex items-center justify-center shrink-0">
                      <Calendar className="w-4.5 h-4.5 text-[#D97706]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#6C5A59] font-medium leading-tight">Reserved</p>
                      <p className="text-xl sm:text-2xl font-bold text-[#D97706] leading-tight mt-0.5">{assignedTableStats.reserved}</p>
                    </div>
                  </div>
                </div>

                {/* 3. Search & 4 Filter Dropdowns Row */}
                <div ref={tableFilterControlsRef} className="flex flex-wrap xl:flex-nowrap items-center gap-2.5">
                  {/* Search Input */}
                  <div className="relative flex-1 min-w-[190px]">
                    <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A6E71]" />
                    <input
                      type="text"
                      placeholder="Search table number..."
                      value={searchTableQuery}
                      onChange={(e) => setSearchTableQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-[#EFE6DE] rounded-xl text-xs text-[#33151C] placeholder-[#8C8285] focus:outline-none focus:ring-1 focus:ring-[#7B1F34] shadow-2xs"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setAssignedTablesModalOpen(true)}
                    aria-haspopup="dialog"
                    className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl border border-[#7B1F34] bg-[#7B1F34] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#5B1123]"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    My Assigned Tables
                    <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px]">{assignedTableStats.total}</span>
                  </button>

                  {/* Dropdown 1: All Tables */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setOpenTableDropdown(openTableDropdown === 'tables' ? null : 'tables')}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer select-none shadow-2xs ${
                        tableFilter !== 'All Tables'
                          ? 'bg-[#FDF2F4] border-[#7B1F34]/40 text-[#5B1123]'
                          : 'bg-white border-[#EFE6DE] text-[#33151C] hover:bg-[#FAF5F0]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 text-[#5B1123] shrink-0" />
                      <span>{tableFilter}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#7A6E71] shrink-0" />
                    </button>
                    {openTableDropdown === 'tables' && (
                      <div className="absolute left-0 top-full mt-1.5 w-44 bg-white border border-[#EFE6DE] rounded-2xl shadow-xl z-30 py-1.5 text-xs text-[#33151C]">
                        {['All Tables', 'Available', 'Occupied', 'Cleaning'].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setTableFilter(opt);
                              setOpenTableDropdown(null);
                            }}
                            className={`w-full text-left px-3.5 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer flex items-center justify-between ${
                              tableFilter === opt ? 'bg-[#FDF2F4] text-[#5B1123] font-bold' : ''
                            }`}
                          >
                            <span>{opt}</span>
                            {tableFilter === opt && <Check className="w-3.5 h-3.5 text-[#5B1123]" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Dropdown 2: All Sections */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setOpenTableDropdown(openTableDropdown === 'sections' ? null : 'sections')}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer select-none shadow-2xs ${
                        tableSectionFilter !== 'All Sections'
                          ? 'bg-[#FDF2F4] border-[#7B1F34]/40 text-[#5B1123]'
                          : 'bg-white border-[#EFE6DE] text-[#33151C] hover:bg-[#FAF5F0]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 text-[#5B1123] shrink-0" />
                      <span>{tableSectionFilter}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#7A6E71] shrink-0" />
                    </button>
                    {openTableDropdown === 'sections' && (
                      <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-44 bg-white border border-[#EFE6DE] rounded-2xl shadow-xl z-30 py-1.5 text-xs text-[#33151C]">
                        {['All Sections', 'Indoor', 'Outdoor'].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setTableSectionFilter(opt);
                              setOpenTableDropdown(null);
                            }}
                            className={`w-full text-left px-3.5 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer flex items-center justify-between ${
                              tableSectionFilter === opt ? 'bg-[#FDF2F4] text-[#5B1123] font-bold' : ''
                            }`}
                          >
                            <span>{opt}</span>
                            {tableSectionFilter === opt && <Check className="w-3.5 h-3.5 text-[#5B1123]" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 4. 3x3 Tables Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredAssignedTables.map((t) => {
                    const isAvailable = t.status === 'Available';
                    const isOccupied = t.status === 'Occupied';
                    const isReserved = t.status === 'Reserved';
                    const isCleaning = t.status === 'Cleaning';
                    const isSelected = selectedTableId === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => {
                          setSelectedTableId(t.id);
                          setIsSideDrawerOpen(true);
                        }}
                        className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer group hover:shadow-md flex flex-col justify-between min-h-[126px] ${
                          isSelected
                            ? 'border-[#E7D5D9] shadow-sm'
                            : 'border-[#EFE6DE] hover:border-[#D9C8BF]'
                        }`}
                      >
                        {/* Top Section: Icon + Table Number & Status Badge + Right Chevron */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              isAvailable ? 'bg-[#DCFCE7] text-[#15803D]' :
                              isOccupied ? 'bg-[#FCE8EB] text-[#991B1B]' :
                              isCleaning ? 'bg-[#E0F2FE] text-[#0369A1]' :
                              'bg-[#FEF3C7] text-[#B45309]'
                            }`}>
                              <DinerBoothIcon className="w-5 h-5" />
                            </div>

                            <div className="min-w-0">
                              <h4 className="font-bold text-base text-[#33151C] leading-tight truncate">
                                {t.tableNo}
                              </h4>

                              {/* Status Pill Badge */}
                              <div className="mt-1">
                                {isAvailable && (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#166534]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                                    Available
                                  </span>
                                )}
                                {isOccupied && (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FCE8EB] text-[#B91C1C]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
                                    Occupied
                                  </span>
                                )}
                                {isCleaning && (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E0F2FE] text-[#0369A1]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7]"></span>
                                    Cleaning
                                  </span>
                                )}
                                {isReserved && (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#B45309]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                                    Reserved
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Top-Right Chevron */}
                          <div className={`shrink-0 flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'w-7 h-7 rounded-full bg-[#FCE8EB] text-[#5B1123]'
                              : 'w-6 h-6 text-[#6C5A59] group-hover:text-[#5B1123]'
                          }`}>
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </div>

                        {/* Bottom Section: Seat Count / Reserved Time */}
                        <div className="mt-4 space-y-2 pl-[54px]">
                          <p className="text-xs text-[#6C5A59] flex items-center gap-1.5 font-medium">
                            <Users className="w-3.5 h-3.5 text-[#7A6E71]" />
                            <span>{t.seats}</span>
                          </p>

                          {isReserved && t.reservationTime && (
                            <p className="text-xs text-[#6C5A59] flex items-center gap-1.5 font-medium">
                              <Calendar className="w-3.5 h-3.5 text-[#7A6E71]" />
                              <span>{t.reservationTime}</span>
                            </p>
                          )}

                        </div>
                      </div>
                    );
                  })}

                  {filteredAssignedTables.length === 0 && (
                    <div className="col-span-full bg-white rounded-2xl border border-[#EFE6DE] p-10 text-center text-xs text-[#6C5A59] font-medium">
                      {assigned9TablesData.length === 0
                        ? `No tables are currently assigned to ${profileData.name}.`
                        : 'No assigned tables match the selected search or filter criteria.'}
                    </div>
                  )}
                </div>

              </div>

              {assignedTablesModalOpen && (
                <div
                  className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2D2528]/55 p-4 backdrop-blur-xs"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) setAssignedTablesModalOpen(false);
                  }}
                >
                  <section
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="my-assigned-tables-title"
                    className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-3xl border border-[#EFE6DE] bg-white shadow-2xl"
                  >
                    <header className="flex items-center justify-between gap-4 bg-[#541525] px-5 py-4 text-white sm:px-7">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
                          <Layers className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h2 id="my-assigned-tables-title" className="truncate text-lg font-bold sm:text-xl">My Assigned Tables</h2>
                          <p className="mt-0.5 text-xs text-white/75">Manager assignments for {profileData.name}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{assignedTableStats.total} tables</span>
                        <button type="button" aria-label="Close assigned tables" onClick={() => setAssignedTablesModalOpen(false)} className="rounded-full p-1.5 text-white/85 transition-colors hover:bg-white/15 hover:text-white">
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    </header>

                    <div className="max-h-[calc(90vh-72px)] space-y-4 overflow-y-auto p-4 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F2D8DE] bg-[#FDF5F6] px-4 py-3 sm:px-5">
                        <div>
                          <p className="text-xs font-medium text-[#7A6E71]">Assigned waiter</p>
                          <p className="mt-0.5 text-sm font-bold text-[#33151C]">{profileData.name}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#7A6E71]">Tables assigned</p>
                          <p className="mt-0.5 text-sm font-bold text-[#8F1533]">{assignedTableStats.total} {assignedTableStats.total === 1 ? 'table' : 'tables'}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#7A6E71]">Shift details</p>
                          <p className="mt-0.5 text-sm font-bold text-[#33151C]">Shown for each table</p>
                        </div>
                      </div>

                      {assigned9TablesData.length > 0 ? (
                        <div className="overflow-x-auto rounded-2xl border border-[#EFE6DE]">
                          <table className="w-full min-w-[850px] border-collapse text-left text-xs">
                            <thead>
                              <tr className="bg-[#FDF2F4] font-bold uppercase tracking-wide text-[#5B1123]">
                                <th className="px-4 py-3.5">Table</th>
                                <th className="px-4 py-3.5">Section</th>
                                <th className="px-4 py-3.5">Capacity</th>
                                <th className="px-4 py-3.5">Status</th>
                                <th className="px-4 py-3.5">Work Shift</th>
                                <th className="px-4 py-3.5">Shift Time</th>
                                <th className="px-4 py-3.5">Working Days</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EFE6DE] text-[#33151C]">
                              {assigned9TablesData.map((table) => (
                                <tr key={table.tableNo} className="hover:bg-[#FAF5F0]/70">
                                  <td className="whitespace-nowrap px-4 py-3.5 font-bold text-[#5B1123]">{table.tableNo}</td>
                                  <td className="whitespace-nowrap px-4 py-3.5">{table.section || 'Indoor'}</td>
                                  <td className="whitespace-nowrap px-4 py-3.5">{table.capacity} seats</td>
                                  <td className="whitespace-nowrap px-4 py-3.5">
                                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${table.status === 'Occupied' ? 'bg-[#FCE8EB] text-[#B91C1C]' : table.status === 'Reserved' ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#DCFCE7] text-[#15803D]'}`}>
                                      {table.status}
                                    </span>
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-3.5 font-semibold">
                                    {(() => {
                                      const raw = formatWaiterAssignedShifts(table);
                                      if (raw.includes(' • ')) {
                                        return raw.split(' • ').map((part, idx) => (
                                          <div key={idx} className={idx > 0 ? 'mt-0.5 text-xs text-[#6C5A59]' : ''}>{part}</div>
                                        ));
                                      }
                                      const satIdx = raw.indexOf('Sat');
                                      if (satIdx > 0) {
                                        const weekdays = raw.slice(0, satIdx).replace(/,\s*$/, '');
                                        const weekend = raw.slice(satIdx);
                                        return (
                                          <>
                                            <div>{weekdays}</div>
                                            <div className="mt-0.5 text-xs text-[#6C5A59]">{weekend}</div>
                                          </>
                                        );
                                      }
                                      return raw;
                                    })()}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-3.5">
                                    {formatWaiterAssignedShiftTimes(table).split(' • ').map((part, idx) => (
                                      <div key={idx} className={idx > 0 ? 'mt-0.5 text-xs text-[#6C5A59]' : ''}>{part}</div>
                                    ))}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-3.5">{formatAssignedWorkingDays(table)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-[#E7D5D9] bg-[#FFFAFA] px-5 py-12 text-center">
                          <Layers className="mx-auto h-8 w-8 text-[#8F1533]/70" />
                          <p className="mt-3 text-sm font-semibold text-[#33151C]">No tables are assigned to you yet.</p>
                          <p className="mt-1 text-xs text-[#7A6E71]">Your table assignments will appear here after the manager assigns them.</p>
                        </div>
                      )}

                      <div className="flex justify-end pt-1">
                        <button type="button" onClick={() => setAssignedTablesModalOpen(false)} className="rounded-xl bg-[#541525] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3D0F1B]">
                          Done
                        </button>
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* CENTERED MODAL: Table Details Card (opens in the middle when clicking a table card) */}
              {isSideDrawerOpen && activeSideTable && (
                <div
                  className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
                  onClick={() => setIsSideDrawerOpen(false)}
                >
                  <div
                    className="bg-white rounded-3xl border border-[#EFE6DE] shadow-2xl max-w-2xl w-full overflow-hidden animate-in zoom-in-95 duration-150"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Dark Burgundy Header */}
                    <div className="bg-[#541525] text-white px-6 py-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                          <DinerBoothIcon className="w-4.5 h-4.5 text-white" />
                        </div>
                        <h3 className="font-bold text-lg tracking-tight text-white">
                          Table {activeSideTable.tableNo}
                        </h3>
                        <span
                          className={`text-xs font-semibold px-3 py-0.5 rounded-full inline-flex items-center gap-1.5 ${
                            activeSideTable.status === 'Available'
                              ? 'bg-emerald-500/25 text-emerald-100'
                              : activeSideTable.status === 'Occupied'
                              ? 'bg-[#991B1B] text-white'
                              : activeSideTable.status === 'Cleaning'
                              ? 'bg-sky-500/25 text-sky-100'
                              : 'bg-amber-500/30 text-amber-100'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              activeSideTable.status === 'Available'
                                ? 'bg-emerald-300'
                                : activeSideTable.status === 'Occupied'
                                ? 'bg-rose-300'
                                : activeSideTable.status === 'Cleaning'
                                ? 'bg-sky-300'
                                : 'bg-amber-300'
                            }`}
                          />
                          {activeSideTable.status}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsSideDrawerOpen(false)}
                        className="w-8 h-8 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
                        aria-label="Close details"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Modal Body */}
                    <div className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto bg-white">
                      {/* Section 1: Dining Section & Seat Capacity Strip */}
                      <div className="rounded-xl border border-[#EFE6DE] px-4 py-3 flex items-center justify-between bg-[#FAF8F6]/70">
                        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#33151C]">
                          <DinerBoothIcon className="w-4 h-4 text-[#541525]" />
                          <span>{activeSideTable.section || 'Indoor'} Dining</span>
                        </div>
                        <div className="h-5 w-px bg-[#EFE6DE]" />
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#33151C]">
                          <Users className="w-4 h-4 text-[#541525]" />
                          <span>{activeSideTable.seats || `${activeSideTable.capacity} Seats`}</span>
                        </div>
                      </div>

                      {activeSideTable.status === 'Available' ? (
                        <div className="bg-emerald-50/70 rounded-2xl p-5 border border-emerald-200/70 text-center space-y-2">
                          <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                            <CheckCircle2 className="w-6 h-6" />
                          </div>
                          <h4 className="font-bold text-sm text-emerald-900">Table Vacant & Ready</h4>
                          <p className="text-xs text-emerald-700 leading-relaxed max-w-md mx-auto">
                            This table is cleaned, reset, and available for immediate walk-in guest seating.
                          </p>
                        </div>
                      ) : (
                        <>
                          {/* Section 2: Customer Details */}
                          <div className="rounded-2xl p-4 border border-[#EFE6DE] space-y-3 bg-white">
                            <div className="flex items-center gap-2 text-[#541525] font-bold text-xs sm:text-sm">
                              <UserIcon className="w-4 h-4" />
                              <span>Customer Details</span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-[#FCE8EB] text-[#7B1F34] font-bold text-xs flex items-center justify-center shrink-0">
                                  {(activeSideTable.customer?.name || 'Daniel Kim')
                                    .split(' ')
                                    .map((n) => n[0])
                                    .join('')}
                                </div>
                                <div>
                                  <h5 className="font-bold text-sm text-[#33151C]">
                                    {activeSideTable.customer?.name || 'Daniel Kim'}
                                  </h5>
                                  <p className="text-xs text-[#6C5A59]">
                                    {activeSideTable.customer?.guests || '2 Guests'}
                                  </p>
                                  {activeSideTable.isReservationDriven && (
                                    <p className="mt-1 text-xs font-semibold text-[#8F1533]">
                                      Booking ID: {activeSideTable.bookingId}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {(activeSideTable.seatingTime || activeSideTable.reservationTime) && (
                                <div className="flex flex-col items-end gap-1.5">
                                  <span className="px-3 py-1 rounded-full bg-[#FDF2F4] border border-[#F5D8DE] text-[#541525] text-xs font-medium inline-flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>
                                      {activeSideTable.isReservationDriven || activeSideTable.status === 'Reserved'
                                        ? `Reserved at ${activeSideTable.reservationTime || activeSideTable.seatingTime}`
                                        : `Seated at ${activeSideTable.seatingTime}`}
                                    </span>
                                  </span>
                                  <span className="px-3 py-1 rounded-full bg-[#FAF4F0] border border-[#EFE6DE] text-[#541525] text-xs font-medium inline-flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>Booking Duration: {activeSideTable.bookingDuration || activeSideTable.duration || '2 Hours'}</span>
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Section 3: Special Request */}
                          <div className="grid grid-cols-1 gap-3">
                            <div className="bg-[#FEF9ED] rounded-2xl p-3.5 border border-[#FDE68A]">
                              <div className="flex items-center gap-1.5 text-[#92400E] font-bold text-xs mb-1">
                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                                <span>Special Request</span>
                              </div>
                              <p className="text-[#78350F] text-xs font-medium">
                                {activeSideTable.specialRequests || 'No special requests'}
                              </p>
                            </div>
                          </div>
                        </>
                      )}

                      {/* Section 4: Change Table Status */}
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-[#33151C] mb-2.5">
                          Change Table Status:
                        </h4>
                        <div className="grid grid-cols-3 gap-2.5">
                          {['Available', 'Occupied', 'Cleaning'].map((status) => {
                            const isSelected = activeSideTable.status === status;
                            return (
                              <button
                                key={status}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => {
                                  const nextOverrides = writeTableStatusOverride(activeSideTable.tableNo, status);
                                  setTableStatusOverrides(nextOverrides);
                                  updateTableStatus?.(activeSideTable.number || activeSideTable.id, status);
                                }}
                                className={`py-2.5 px-3 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#AC1F3D] border-[#AC1F3D] text-white shadow-xs'
                                    : 'border-[#F2D8DE] bg-white text-[#33151C] hover:bg-[#FDF5F6]'
                                }`}
                              >
                                {status}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Section 5: Primary Full-Width Action Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsSideDrawerOpen(false);
                          openTakeOrderModal(activeSideTable);
                        }}
                        className="w-full py-3 px-4 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                      >
                        <UtensilsCrossed className="w-4 h-4" />
                        <span>Take Order</span>
                      </button>

                      {/* Section 6: Bottom 2 Action Cards */}
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setIsSideDrawerOpen(false);
                            setActiveTab('my-orders');
                          }}
                          className="py-3 px-2 bg-white border border-[#EFE6DE] text-[#33151C] hover:bg-[#FAF5F0] hover:border-[#D9C8BF] rounded-xl text-xs font-bold transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <FileText className="w-4 h-4 text-[#541525]" />
                          <span>View Orders</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const activeSession = sessions.find(
                              (s) => s.tableNumber === activeSideTable.number && s.status === 'Active'
                            ) || {
                              sessionId: `00000${activeSideTable.number}`,
                              tableNumber: activeSideTable.number,
                              guestName: activeSideTable.customer?.name || 'Daniel Kim',
                              checkInTime: activeSideTable.seatingTime || '07:15 PM',
                              subtotal: 94.00,
                              tax: 8.46,
                              serviceCharge: 9.40,
                              total: 111.86
                            };
                            setIsSideDrawerOpen(false);
                            setViewSessionModal(activeSession);
                          }}
                          className="py-3 px-2 bg-white border border-[#EFE6DE] text-[#33151C] hover:bg-[#FAF5F0] hover:border-[#D9C8BF] rounded-xl text-xs font-bold transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <Receipt className="w-4 h-4 text-[#541525]" />
                          <span>View Billing</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* 4 Metric Cards Row (Non-clickable, smooth hover animation) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#F0E6DE] shadow-xs flex items-center gap-4 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-[#D9C8BF] cursor-default">
                  <div className="w-10 h-10 rounded-full bg-[#FCE8EB] flex items-center justify-center shrink-0">
                    <DinerBoothIcon className="w-5 h-5 text-[#7B1F34]" />
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] leading-none mb-1">{assignedTableStats.total}</p>
                    <p className="text-xs text-[#7A6E71] font-medium">Assigned Tables</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#F0E6DE] shadow-xs flex items-center gap-4 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-[#D9C8BF] cursor-default">
                  <div className="w-10 h-10 rounded-full bg-[#FCE8EB] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-[#7B1F34]" />
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] leading-none mb-1">{myOrdersCounts.pending}</p>
                    <p className="text-xs text-[#7A6E71] font-medium">Pending Orders</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#F0E6DE] shadow-xs flex items-center gap-4 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-[#D9C8BF] cursor-default">
                  <div className="w-10 h-10 rounded-full bg-[#FCE8EB] flex items-center justify-center shrink-0">
                    <div className="w-5 h-5 rounded-full bg-[#7B1F34] flex items-center justify-center text-white">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] leading-none mb-1">{myOrdersCounts.ready}</p>
                    <p className="text-xs text-[#7A6E71] font-medium">Ready Orders</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#F0E6DE] shadow-xs flex items-center gap-4 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-[#D9C8BF] cursor-default">
                  <div className="w-10 h-10 rounded-full bg-[#FCE8EB] flex items-center justify-center shrink-0">
                    <Utensils className="w-5 h-5 text-[#7B1F34]" />
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] leading-none mb-1">{myOrdersCounts.total}</p>
                    <p className="text-xs text-[#7A6E71] font-medium">Total Orders Today</p>
                  </div>
                </div>
              </div>

              {/* Quick Actions Section */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2">
                  <span className="text-[#2D2528] text-base font-bold">⚡</span>
                  <h3 className="font-bold text-base text-[#2D2528]">Quick Actions</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div 
                    onClick={() => setActiveTab('tables')}
                    className="bg-white rounded-2xl p-4 sm:p-5 border border-[#F0E6DE] shadow-xs flex items-center justify-between hover:shadow-md transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5">
                      <LayoutGrid className="w-6 h-6 text-[#7B1F34] shrink-0" />
                      <div>
                        <p className="font-bold text-sm text-[#2D2528] group-hover:text-[#7B1F34] transition-colors">View Tables</p>
                        <p className="text-xs text-[#7A6E71] mt-0.5">Check table layout</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#B8A8A5] group-hover:text-[#7B1F34] transition-colors" />
                  </div>

                  <div 
                    onClick={() => {
                      setActiveTab('my-orders');
                    }}
                    className="bg-white rounded-2xl p-4 sm:p-5 border border-[#F0E6DE] shadow-xs flex items-center justify-between hover:shadow-md transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5">
                      <ShoppingCart className="w-6 h-6 text-[#7B1F34] shrink-0" />
                      <div>
                        <p className="font-bold text-sm text-[#2D2528] group-hover:text-[#7B1F34] transition-colors">My Orders</p>
                        <p className="text-xs text-[#7A6E71] mt-0.5">Browse menu & add</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#B8A8A5] group-hover:text-[#7B1F34] transition-colors" />
                  </div>

                  <div 
                    onClick={() => {
                      setActiveTab('my-orders');
                      setMyOrdersStatusFilter('All Orders');
                    }}
                    className="bg-white rounded-2xl p-4 sm:p-5 border border-[#F0E6DE] shadow-xs flex items-center justify-between hover:shadow-md transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5">
                      <svg className="w-6 h-6 text-[#7B1F34] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="16" rx="2" />
                        <line x1="7" y1="8" x2="17" y2="8" />
                        <line x1="7" y1="12" x2="17" y2="12" />
                        <line x1="7" y1="16" x2="13" y2="16" />
                      </svg>
                      <div>
                        <p className="font-bold text-sm text-[#2D2528] group-hover:text-[#7B1F34] transition-colors">Track Order</p>
                        <p className="text-xs text-[#7A6E71] mt-0.5">Check order status</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#B8A8A5] group-hover:text-[#7B1F34] transition-colors" />
                  </div>

                  <div 
                    onClick={() => setActiveTab('billing')}
                    className="bg-white rounded-2xl p-4 sm:p-5 border border-[#F0E6DE] shadow-xs flex items-center justify-between hover:shadow-md transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5">
                      <Receipt className="w-6 h-6 text-[#7B1F34] shrink-0" />
                      <div>
                        <p className="font-bold text-sm text-[#2D2528] group-hover:text-[#7B1F34] transition-colors">Billing & Requests</p>
                        <p className="text-xs text-[#7A6E71] mt-0.5">Generate bill or request</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#B8A8A5] group-hover:text-[#7B1F34] transition-colors" />
                  </div>
                </div>
              </div>

              {/* Upcoming Orders Section */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <svg className="w-5 h-5 text-[#2D2528]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="8" y1="6" x2="21" y2="6" strokeLinecap="round" />
                      <line x1="8" y1="12" x2="21" y2="12" strokeLinecap="round" />
                      <line x1="8" y1="18" x2="21" y2="18" strokeLinecap="round" />
                      <circle cx="3.5" cy="6" r="1.5" fill="currentColor" />
                      <circle cx="3.5" cy="12" r="1.5" fill="currentColor" />
                      <circle cx="3.5" cy="18" r="1.5" fill="currentColor" />
                    </svg>
                    <h3 className="font-serif text-lg font-bold text-[#2D2528]">Upcoming Orders</h3>
                  </div>
                  <button 
                    onClick={() => {
                      setActiveTab('my-orders');
                      setMyOrdersStatusFilter('All Orders');
                    }}
                    className="rounded-full border border-[#D9C8BF] px-3.5 py-1 text-xs font-semibold text-[#4A1525] hover:bg-white transition-colors cursor-pointer"
                  >
                    View All ({myOrdersList.length})
                  </button>
                </div>

                <div className="bg-white rounded-2xl border border-[#F0E6DE] shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#FAF6F2] border-b border-[#F4EDE8] text-xs font-semibold text-[#7A6E71]">
                          <th className="py-3.5 px-6 font-semibold">Order ID</th>
                          <th className="py-3.5 px-6 font-semibold">Table No.</th>
                          <th className="py-3.5 px-6 font-semibold">Items</th>
                          <th className="py-3.5 px-6 font-semibold">Status</th>
                          <th className="py-3.5 px-6 font-semibold">Time</th>
                          <th className="py-3.5 px-6 w-12"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F7EFE9] text-sm">
                        {referenceUpcomingOrders.map((ord, idx) => (
                          <tr 
                            key={idx}
                            onClick={() => {
                              setSelectedOrderDetails(ord);
                            }}
                            className="hover:bg-[#FAF6F2] transition-colors cursor-pointer group"
                          >
                            <td className="py-4 px-6 font-bold text-[#2D2528]">{ord.id}</td>
                            <td className="py-4 px-6 font-bold text-[#2D2528]">{ord.tableNo}</td>
                            <td className="py-4 px-6 text-[#2D2528] text-xs sm:text-sm font-medium">{ord.items}</td>
                            <td className="py-4 px-6">
                              {ord.status === 'Preparing' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#92400E]">
                                  <ChefHat className="w-3.5 h-3.5 text-[#92400E]" />
                                  Preparing
                                </span>
                              ) : ord.status === 'Ready' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#166534]">
                                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 flex items-center justify-center text-white">
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                  Ready
                                </span>
                              ) : ord.status === 'Served' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#6B21A8]">
                                  <Eye className="w-3.5 h-3.5 text-[#6B21A8]" />
                                  Served
                                </span>
                              ) : ord.status === 'Completed' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#047857]">
                                  <Check className="w-3.5 h-3.5 text-[#047857]" />
                                  Completed
                                </span>
                              ) : ord.status === 'On Hold' || ord.status === 'Delayed' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFEDD5] text-[#9A3412]">
                                  <Clock className="w-3.5 h-3.5 text-[#9A3412]" />
                                  {ord.status}
                                </span>
                              ) : ord.status === 'Cancelled' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFE4E6] text-[#9F1239]">
                                  <X className="w-3.5 h-3.5 text-[#9F1239]" />
                                  Cancelled
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3F4F6] text-[#374151]">
                                  <Clock className="w-3.5 h-3.5 text-[#6B7280]" />
                                  {ord.status || 'Pending'}
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-6 text-xs text-[#7A6E71]">{ord.time}</td>
                            <td className="py-4 px-6 text-right">
                              <ChevronRight className="w-4 h-4 text-[#E57373] group-hover:translate-x-0.5 transition-transform inline-block" />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: ORDER TRACKING */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-[#F0E6DE] shadow-xs">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#4A1525]">Order Tracking & Kitchen Live Pass</h3>
                  <p className="text-xs text-[#7A6E71]">
                    Track prep timeline: Accepted → Preparing → Ready for Delivery → Served
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {['All', 'Ready to Serve', 'Preparing', 'Served'].map(st => (
                    <button
                      key={st}
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        orderStatusFilter === st
                          ? 'bg-[#7B1F34] text-white shadow-xs'
                          : 'bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#F0E6DE]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <button
                    onClick={() => openTakeOrderModal()}
                    className="px-3.5 py-1.5 bg-[#F5C242] text-[#2E120A] rounded-full text-xs font-bold hover:bg-[#f3b524] shadow-xs ml-2 cursor-pointer"
                  >
                    + New Order
                  </button>
                </div>
              </div>

              {/* Order Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {orders
                  .filter(o => {
                    if (orderStatusFilter === 'All') return true;
                    if (orderStatusFilter === 'Ready to Serve') return o.status === 'Ready to Serve' || o.status === 'Ready';
                    return o.status === orderStatusFilter;
                  })
                  .map((order) => {
                    const isReady = order.status === 'Ready to Serve' || order.status === 'Ready';
                    const isServed = order.status === 'Served';

                    return (
                      <div
                        key={order.id}
                        className={`rounded-2xl p-5 border flex flex-col justify-between space-y-4 shadow-xs transition-all ${
                          isReady ? 'bg-amber-50/70 border-amber-300' :
                          isServed ? 'bg-white border-[#F0E6DE] opacity-85' :
                          'bg-white border-[#F0E6DE]'
                        }`}
                      >
                        <div>
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-[#7B1F34] bg-[#FAF6F2] px-2 py-0.5 rounded border border-[#EFE5DE]">
                                  {order.id}
                                </span>
                                <span className="font-mono text-[10px] text-[#7A6E71]">
                                  {order.kotId}
                                </span>
                              </div>
                              <h4 className="font-serif font-bold text-xl text-[#2D2528] mt-1.5">
                                Table {order.tableNumber}
                              </h4>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              isReady ? 'bg-[#DCFCE7] text-[#166534] animate-pulse' :
                              order.status === 'Preparing' ? 'bg-[#FEF3C7] text-[#92400E]' :
                              isServed ? 'bg-[#F3E8FF] text-[#6B21A8]' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {order.status}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center justify-between text-xs text-[#7A6E71] border-b border-[#F4EDE8] pb-2">
                            <span>Session: <strong className="text-[#2D2528]">#{order.sessionId}</strong></span>
                            <span>Time: <strong className="text-[#2D2528]">{order.time || 'Just now'}</strong></span>
                          </div>

                          <div className="mt-3 space-y-1.5 text-xs">
                            <p className="font-bold text-[#7A6E71] uppercase tracking-wider text-[10px]">Ordered Dishes:</p>
                            <ul className="space-y-1">
                              {order.items.map((item, idx) => (
                                <li key={idx} className="flex justify-between items-center py-0.5">
                                  <span className="font-semibold text-[#2D2528]">{item.qty} × {item.name}</span>
                                  <span className="font-mono text-[#7A6E71]">{formatCurrency(item.price * item.qty)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#F4EDE8]">
                          {isReady ? (
                            <button
                              onClick={() => handleMarkServed(order.id)}
                              className="w-full py-2 bg-[#7B1F34] text-white rounded-xl text-xs font-bold hover:bg-[#541525] transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Check className="w-4 h-4" /> Pick Up & Mark Served
                            </button>
                          ) : isServed ? (
                            <div className="flex items-center justify-center gap-1 text-xs font-bold text-emerald-700 py-1">
                              <CheckCheck className="w-4 h-4" /> Delivered to Table
                            </div>
                          ) : (
                            <div className="flex items-center justify-between text-xs text-[#7A6E71]">
                              <span className="flex items-center gap-1 text-amber-700 font-medium">
                                <Clock className="w-3.5 h-3.5" /> In kitchen prep
                              </span>
                              <span>Punched by {order.placedBy || 'Waiter'}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* TAB 4: BILLING & REQUESTS (EXACT REFERENCE DESIGN FROM IMAGE 1) */}
          {activeTab === 'billing' && (
            <div className="space-y-6">
              {/* Top Metric Stat Cards (4 Cards with smooth hover animation, non-clickable) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
                
                {/* Card 1: Total Bills */}
                <div className="bg-[#FFF0F3] border border-[#FDE2E4] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="w-9 h-9 rounded-xl bg-[#FFD6DC] flex items-center justify-center text-[#7B1F34] shrink-0">
                    <FileText className="w-4.5 h-4.5 text-[#7B1F34]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#7A6E71] font-medium leading-tight">Total Bills</p>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] mt-0.5 leading-tight">
                      {billingCounts.total}
                    </p>
                  </div>
                </div>

                {/* Card 2: Paid Bills */}
                <div className="bg-[#F0FDF4] border border-[#DCFCE7] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="w-9 h-9 rounded-full bg-[#22C55E] flex items-center justify-center text-white shrink-0 shadow-xs">
                    <Check className="w-4.5 h-4.5 stroke-[3]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#7A6E71] font-medium leading-tight">Paid Bills</p>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] mt-0.5 leading-tight">
                      {billingCounts.paid}
                    </p>
                  </div>
                </div>

                {/* Card 3: Pending Bills */}
                <div className="bg-[#FFF7ED] border border-[#FFEDD5] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="w-9 h-9 rounded-full bg-[#FFEDD5] border-2 border-[#EA580C] flex items-center justify-center text-[#EA580C] shrink-0">
                    <Clock className="w-4.5 h-4.5 stroke-[2.5]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#7A6E71] font-medium leading-tight">Pending Bills</p>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] mt-0.5 leading-tight">
                      {billingCounts.pending}
                    </p>
                  </div>
                </div>

                {/* Card 4: Open Bills */}
                <div className="bg-[#FAF5FF] border border-[#EDE9FE] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="w-9 h-9 rounded-full bg-[#EDE9FE] flex items-center justify-center text-[#7C3AED] shrink-0">
                    <CashRegisterIcon className="w-4.5 h-4.5 text-[#7C3AED]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#7A6E71] font-medium leading-tight">Open Bills</p>
                    <p className="text-xl sm:text-2xl font-bold text-[#2D2528] mt-0.5 leading-tight">
                      {billingCounts.open}
                    </p>
                  </div>
                </div>

              </div>

              {/* 3. Search and Action Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                
                {/* Search Input */}
                <div className="relative flex-1 max-w-xl">
                  <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#9E9093]" />
                  <input
                    type="text"
                    value={billingSearchQuery}
                    onChange={(e) => {
                      setBillingSearchQuery(e.target.value);
                      setBillingPage(1);
                    }}
                    placeholder="Search by Bill No. or Customer Name..."
                    className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-[#EFE5DE] text-xs sm:text-sm text-[#2D2528] placeholder:text-[#9E9093] focus:outline-none focus:ring-2 focus:ring-[#541525]/20 focus:border-[#541525] shadow-2xs"
                  />
                </div>

                {/* Right Controls: Filter Dropdown & Add New Bill */}
                <div className="flex items-center gap-3 self-end sm:self-auto">
                  
                  {/* Filter Dropdown */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setBillingFilterDropdownOpen(!billingFilterDropdownOpen)}
                      className="px-4 py-2.5 rounded-full bg-white border border-[#EFE5DE] text-xs sm:text-sm font-semibold text-[#2D2528] flex items-center gap-2 hover:bg-[#FAF7F5] transition-colors shadow-2xs cursor-pointer"
                    >
                      <Filter className="w-4 h-4 text-[#7A6E71]" />
                      <span>{billingStatusFilter === 'All' ? 'Filter' : `Filter: ${billingStatusFilter}`}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#7A6E71]" />
                    </button>

                    {billingFilterDropdownOpen && (
                      <div className="absolute right-0 mt-1.5 w-40 bg-white rounded-xl border border-[#EFE5DE] shadow-xl py-1.5 z-30">
                        {['All', 'Paid', 'Pending'].map(st => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setBillingStatusFilter(st);
                              setBillingFilterDropdownOpen(false);
                              setBillingPage(1);
                            }}
                            className={`w-full text-left px-3.5 py-1.5 text-xs font-medium hover:bg-[#FAF5F0] transition-colors flex items-center justify-between cursor-pointer ${
                              billingStatusFilter === st ? 'font-bold text-[#541525] bg-[#FAF5F0]' : 'text-[#2D2528]'
                            }`}
                          >
                            <span>{st === 'All' ? 'All Bills' : st}</span>
                            {billingStatusFilter === st && <Check className="w-3.5 h-3.5 text-[#541525]" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* 4. Billing Table (Exact Reference Styling from Image 1) */}
              <div className="bg-white rounded-2xl border border-[#EFE5DE] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed text-left border-collapse min-w-[920px]">
                    <thead>
                      <tr className="bg-[#541525] text-white text-xs font-semibold tracking-wider">
                        <th className="w-[15%] py-3.5 pl-5 pr-3 font-semibold whitespace-nowrap">Bill No.</th>
                        <th className="w-[14%] py-3.5 px-3 font-semibold whitespace-nowrap">Order ID</th>
                        <th className="w-[9%] py-3.5 px-3 font-semibold whitespace-nowrap">Table No.</th>
                        <th className="w-[15%] py-3.5 px-3 font-semibold whitespace-nowrap">Customer Name</th>
                        <th className="w-[12%] py-3.5 px-3 font-semibold whitespace-nowrap">Total Amount</th>
                        <th className="w-[12%] py-3.5 px-3 font-semibold whitespace-nowrap">Payment Status</th>
                        <th className="w-[12%] py-3.5 px-3 font-semibold whitespace-nowrap">Payment Method</th>
                        <th className="w-[11%] py-3.5 pl-3 pr-5 font-semibold text-center whitespace-nowrap">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4EDE8] text-xs text-[#2D2528]">
                      {filteredBills.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="py-12 text-center text-[#7A6E71]">
                            <p className="text-sm font-semibold">No bills found matching your search.</p>
                            <p className="text-xs mt-1">Try resetting the filter or searching for another keyword.</p>
                          </td>
                        </tr>
                      ) : (
                        paginatedBills.map((bill) => (
                          <tr 
                            key={bill.billNo}
                            className="hover:bg-[#FAF7F5] transition-colors"
                          >
                            {/* Bill No. */}
                            <td className="py-3.5 pl-5 pr-3 font-bold text-[#2D2528] truncate" title={bill.billNo}>
                              {bill.billNo}
                            </td>

                            {/* Order ID */}
                            <td className="py-3.5 px-3 font-medium text-[#2D2528] truncate" title={bill.orderId}>
                              {bill.orderId}
                            </td>

                            {/* Table No. */}
                            <td className="py-3.5 px-3 font-medium text-[#2D2528] truncate" title={bill.tableNo}>
                              {bill.tableNo}
                            </td>

                            {/* Customer Name */}
                            <td className="py-3.5 px-3 font-medium text-[#2D2528] truncate" title={bill.customerName}>
                              {bill.customerName}
                            </td>

                            {/* Total Amount */}
                            <td className="py-3.5 px-3 font-bold text-[#2D2528] whitespace-nowrap">
                              ₹{bill.totalAmount}
                            </td>

                            {/* Payment Status */}
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              {bill.paymentStatus === 'Paid' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]">
                                  <span className="w-2 h-2 rounded-full bg-[#16A34A]"></span>
                                  Paid
                                </span>
                              ) : bill.paymentStatus === 'Pending' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFEDD5] text-[#C2410C]">
                                  <span className="w-2 h-2 rounded-full bg-[#EA580C]"></span>
                                  Pending
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EDE9FE] text-[#6D28D9]">
                                  <span className="w-2 h-2 rounded-full bg-[#7C3AED]"></span>
                                  Open
                                </span>
                              )}
                            </td>

                            {/* Payment Method */}
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              {(() => {
                                const raw = (bill.paymentMethod || '').toLowerCase();
                                const method = raw.includes('card')
                                  ? 'Card'
                                  : raw.includes('upi') || raw.includes('online')
                                    ? 'UPI'
                                    : 'Cash';
                                const badgeClass =
                                  method === 'UPI'
                                    ? 'bg-[#FDF0F3] text-[#8B1E3F] border-[#F5D8DE]'
                                    : method === 'Card'
                                      ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                                      : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
                                return (
                                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${badgeClass}`}>
                                    {method}
                                  </span>
                                );
                              })()}
                            </td>

                            {/* Action: View Bill */}
                            <td className="py-3.5 pl-3 pr-5 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setSelectedBillModal(bill)}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#541525]/30 text-[#541525] bg-white hover:bg-[#541525] hover:text-white transition-all text-xs font-semibold shadow-2xs cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 shrink-0" />
                                <span>View Bill</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls for Billing & Requests */}
                <div className="border-t border-[#F4EDE8] px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-end gap-3 bg-white">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBillingPage(p => Math.max(1, p - 1))}
                      disabled={billingPage === 1}
                      className="px-3 py-1.5 rounded-lg border border-[#EFE5DE] text-xs font-semibold text-[#2D2528] hover:bg-[#FAF7F5] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalBillingPages }, (_, i) => i + 1).map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setBillingPage(num)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            billingPage === num
                              ? 'bg-[#541525] text-white shadow-xs'
                              : 'bg-white text-[#7A6E71] border border-[#EFE5DE] hover:bg-[#FAF7F5] hover:text-[#2D2528]'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setBillingPage(p => Math.min(totalBillingPages, p + 1))}
                      disabled={billingPage === totalBillingPages}
                      className="px-3 py-1.5 rounded-lg border border-[#EFE5DE] text-xs font-semibold text-[#2D2528] hover:bg-[#FAF7F5] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 5: MY PROFILE */}
          {(activeTab === 'profile' || activeTab === 'settings') && (
            <div className="w-full space-y-6">
              {/* Hero Profile Card */}
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#F0E6DE] shadow-xs relative">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start md:items-center gap-6">
                    {/* Avatar with Camera Icon */}
                    <div className="relative shrink-0">
                      <img
                        src={profileData.avatar}
                        alt={profileData.name}
                        onError={(e) => { e.target.src = FALLBACK_AVATAR; }}
                        className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover shadow-xs border-2 border-[#FAF5F0]"
                      />
                      <button
                        type="button"
                        onClick={() => setPhotoModalOpen(true)}
                        className="absolute bottom-1 right-1 p-2 rounded-full bg-[#541525] hover:bg-[#3D0F1B] text-white shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95"
                        title="Upload, change or remove photo"
                      >
                        <Camera className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Basic Info */}
                    <div className="text-center sm:text-left space-y-2">
                      <h2 className="text-2xl sm:text-[26px] font-bold text-[#1F191B] tracking-tight">
                        {profileData.name}
                      </h2>
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FDECEF] text-[#8F1D35]">
                          <UtensilsCrossed className="w-3.5 h-3.5" />
                          <span>{profileData.role}</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-[#2D2528] pt-1 font-normal">
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-[#8F1D35]" />
                          <span>{profileData.email}</span>
                        </div>
                        <span className="text-[#E5D9D2] hidden sm:inline">|</span>
                        <div className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-[#8F1D35]" />
                          <span>{profileData.phone}</span>
                        </div>
                        <span className="text-[#E5D9D2] hidden sm:inline">|</span>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#8F1D35]" />
                          <span>{profileData.location}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Edit Profile Button */}
                  <button
                    onClick={() => {
                      setEditProfileForm({ ...profileData });
                      setEditProfileModalOpen(true);
                    }}
                    className="self-center md:self-start px-5 py-2 rounded-full border border-[#8F1D35] text-[#8F1D35] hover:bg-[#FDECEF] text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs transition-colors shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Profile</span>
                  </button>
                </div>
              </div>

              {/* Two Info Columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Personal Information */}
                <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#F0E6DE] shadow-xs space-y-4">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#F4EDE8]">
                    <div className="w-9 h-9 rounded-full bg-[#541525] text-white flex items-center justify-center shadow-xs">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-base text-[#1F191B]">Personal Information</h3>
                  </div>

                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <UserIcon className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Full Name</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.name}</span>
                    </div>

                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Mail className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Email Address</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.email}</span>
                    </div>

                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Phone className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Phone Number</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.phone}</span>
                    </div>

                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Users className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Gender</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.gender}</span>
                    </div>

                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Calendar className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Date of Birth</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.dob}</span>
                    </div>
                  </div>
                </div>

                {/* Work Details */}
                <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#F0E6DE] shadow-xs space-y-4">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#F4EDE8]">
                    <div className="w-9 h-9 rounded-full bg-[#541525] text-white flex items-center justify-center shadow-xs">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-base text-[#1F191B]">Work Details</h3>
                  </div>

                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <IdCard className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Employee ID</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.employeeId}</span>
                    </div>

                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <UserIcon className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Role</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.role}</span>
                    </div>

                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Building2 className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Department</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.department}</span>
                    </div>

                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Calendar className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Joining Date</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.joiningDate}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Logout Banner */}
              <div className="bg-[#FFF0F2] rounded-2xl p-4 sm:p-5 border border-[#FCD7DE] shadow-xs flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFE4E8] text-[#8F1D35] flex items-center justify-center shadow-xs">
                    <LogOut className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#541525] text-base leading-tight">Logout</h4>
                    <p className="text-xs text-[#7A6E71] font-normal mt-0.5">Sign out from your account</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="px-6 py-2.5 rounded-full bg-[#541525] hover:bg-[#3D0F1B] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* TAKE ORDER MODAL */}
      {orderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full border border-[#F0E6DE] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            
            <div className="flex justify-between items-center border-b border-[#F4EDE8] px-5 sm:px-6 pt-5 sm:pt-6 pb-4 shrink-0">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Floor POS Ticket</span>
                <h3 className="font-hanken text-2xl font-bold tracking-tight text-[#4A1525]">
                  Take Order for Table T{String(selectedTableNumber).padStart(2, '0')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOrderModalOpen(false)}
                className="p-2 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#F0E6DE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrderSubmit} className="space-y-5 px-5 sm:px-6 py-5 overflow-y-auto flex-1">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Target Table</label>
                  <select
                    value={selectedTableNumber}
                    onChange={(e) => handleOrderTargetTableChange(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#F0E6DE] bg-white text-xs font-bold text-[#2D2528] outline-hidden focus:outline-none focus:border-[#7B1F34] focus:ring-1 focus:ring-[#7B1F34]"
                  >
                    {assigned9TablesData.map(t => (
                      <option key={t.id} value={t.number}>
                        {t.tableNo} ({t.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Search Menu Dishes</label>
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-3 text-[#7A6E71]" />
                    <input
                      type="text"
                      placeholder={`Search ${orderStation} dishes...`}
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      className="w-full pl-9 p-2 rounded-xl border border-[#F0E6DE] text-xs outline-hidden focus:outline-none focus:border-[#7B1F34] focus:ring-1 focus:ring-[#7B1F34]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-xl border border-[#F0E6DE] bg-[#FFFCFA] p-4">
                <div>
                  <label htmlFor="waiter-customer-order-id" className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Customer Order ID</label>
                  <input id="waiter-customer-order-id" value={orderIdDraft} readOnly className="w-full p-2.5 rounded-xl border border-[#F0E6DE] bg-[#FAF6F2] text-xs font-bold text-[#7B1F34] outline-hidden focus:outline-none" />
                  {isExistingCustomerOrder && <p className="mt-1 text-[10px] font-medium text-emerald-700">Linked to the customer's saved order</p>}
                </div>
                <div>
                  <label htmlFor="waiter-order-time" className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Order Time</label>
                  <input id="waiter-order-time" value={orderTimeDraft} readOnly className="w-full p-2.5 rounded-xl border border-[#F0E6DE] bg-[#FAF6F2] text-xs font-semibold text-[#2D2528] outline-hidden focus:outline-none" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Status</span>
                  <div className="w-full p-2.5 rounded-xl border border-[#F0E6DE] bg-[#FAF6F2] text-xs font-semibold text-[#7B1F34]">
                    {isExistingCustomerOrder
                      ? `${existingOrderStatusDraft || 'Active'} - Add to Existing Order`
                      : 'Pending - Send to Kitchen'}
                  </div>
                </div>
                <div>
                  <label htmlFor="waiter-order-customer" className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Customer Name</label>
                  <input
                    id="waiter-order-customer"
                    type="text"
                    required
                    placeholder="Enter customer name"
                    value={orderCustomerName}
                    onChange={(event) => setOrderCustomerName(event.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#F0E6DE] bg-white text-xs font-semibold text-[#2D2528] outline-hidden focus:outline-none focus:border-[#7B1F34] focus:ring-1 focus:ring-[#7B1F34]"
                  />
                </div>
                <div>
                  <label htmlFor="waiter-order-priority" className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Priority</label>
                  <select id="waiter-order-priority" value={orderPriority} onChange={(event) => setOrderPriority(event.target.value)} className="w-full p-2.5 rounded-xl border border-[#F0E6DE] bg-white text-xs font-semibold text-[#2D2528] outline-hidden focus:outline-none focus:border-[#7B1F34] focus:ring-1 focus:ring-[#7B1F34]">
                    {['Normal', 'High', 'Urgent'].map((priority) => <option key={priority} value={priority}>{priority}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="waiter-order-station" className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Kitchen Station</label>
                  <select id="waiter-order-station" value={orderStation} onChange={(event) => { setOrderStation(event.target.value); setMenuSearch(''); }} className="w-full p-2.5 rounded-xl border border-[#F0E6DE] bg-white text-xs font-semibold text-[#2D2528] outline-hidden focus:outline-none focus:border-[#7B1F34] focus:ring-1 focus:ring-[#7B1F34]">
                    {WAITER_KITCHEN_STATIONS.map((station) => <option key={station} value={station}>{station}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-[#7A6E71] block">Select Dishes for {orderStation}</label>
                <div className="max-h-52 overflow-y-auto space-y-2 divide-y divide-[#F4EDE8] p-3 rounded-xl border border-[#F0E6DE] bg-[#FAF6F2]/50">
                  {stationMenuItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleOpenWaiterDishCustomizer(item)}
                      className="pt-2 first:pt-0 flex items-center justify-between gap-3 text-xs cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FoodTypeSymbol isVeg={item.veg} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#2D2528] group-hover:text-[#7B1F34] transition-colors">{item.name}</p>
                          <p className="truncate text-[#7A6E71]">{formatRupee(item.price)} - {item.category || orderStation}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleOpenWaiterDishCustomizer(item);
                        }}
                        className="shrink-0 px-3 py-1 rounded-lg bg-[#7B1F34] text-white font-bold text-xs hover:bg-[#541525] transition-colors cursor-pointer"
                      >
                        + Add
                      </button>
                    </div>
                  ))}
                  {stationMenuItems.length === 0 && (
                    <p className="py-5 text-center text-xs text-[#7A6E71]">
                      No available dishes are assigned to {orderStation}.
                    </p>
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-[#EADFD6] bg-white shadow-xs overflow-hidden">
                <div className="bg-[#FAF6F2] px-4 py-3 border-b border-[#F0E6DE] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-xs text-[#4A1525] uppercase tracking-wider">
                    Current Order Ticket ({selectedMenuItems.reduce((sum, item) => sum + (Number(item.qty) || 1), 0)} items)
                  </span>
                  <span className="inline-flex items-center rounded-full bg-[#4C1824] px-3 py-1 font-mono font-bold text-xs text-white">
                    Total Amount: {formatRupee(
                      selectedMenuItems.reduce((s, it) => s + (it.price * it.qty), 0)
                    )}
                  </span>
                </div>

                {selectedMenuItems.length === 0 ? (
                  <p className="p-4 text-center text-xs text-[#7A6E71] italic">
                    No dishes added yet. Click any dish above to customize &amp; add.
                  </p>
                ) : (
                  <div className="p-3 space-y-2.5 max-h-56 overflow-y-auto">
                    {selectedMenuItems.map((item) => {
                      const presetLabel =
                        DISH_CUSTOMIZATION_OPTIONS.find((option) => option.value === item.customizationPreset)?.label ||
                        'Standard (No extra cost)';
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#F0E6DE] bg-[#FDFBF9] px-3.5 py-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <FoodTypeSymbol isVeg={resolveDishIsVeg(item.name, item.veg)} size="sm" />
                              <span className="font-bold text-xs text-[#2D2528] truncate">{item.name}</span>
                              <span className="text-[11px] font-mono text-[#7A6E71] shrink-0">
                                ({formatRupee(item.price)})
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 pl-5">
                              <span className="inline-flex items-center rounded-md bg-[#F4EDE8] px-2 py-0.5 text-[10px] font-semibold text-[#541525]">
                                {presetLabel}
                              </span>
                              {item.customNote && (
                                <span className="inline-flex items-center rounded-md bg-amber-50 border border-amber-200/70 px-2 py-0.5 text-[10px] font-medium text-amber-900 truncate max-w-[220px]">
                                  Note: {item.customNote}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2.5 shrink-0">
                            <div className="flex items-center gap-1.5 rounded-full border border-[#EADBCC] bg-white px-2 py-0.5">
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQty(item.id, -1)}
                                className="w-5 h-5 rounded-full font-bold text-xs text-[#4C1824] flex items-center justify-center hover:bg-[#FAF6F2] cursor-pointer"
                                aria-label={`Decrease quantity for ${item.name}`}
                              >
                                -
                              </button>
                              <span className="font-mono font-bold text-xs w-4 text-center text-[#2D2528]">{item.qty}</span>
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQty(item.id, 1)}
                                className="w-5 h-5 rounded-full font-bold text-xs text-[#4C1824] flex items-center justify-center hover:bg-[#FAF6F2] cursor-pointer"
                                aria-label={`Increase quantity for ${item.name}`}
                              >
                                +
                              </button>
                            </div>
                            <span className="font-mono font-bold text-xs text-[#4C1824] min-w-[68px] text-right">
                              {formatRupee(item.price * item.qty)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateItemQty(item.id, -item.qty)}
                              className="p-1 rounded-lg text-[#7A6E71] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              aria-label={`Remove ${item.name}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="waiter-order-customer-notes" className="text-xs font-bold uppercase text-[#7A6E71]">Customer Special Instructions &amp; Notes</label>
                <textarea
                  id="waiter-order-customer-notes"
                  rows={2}
                  placeholder="Enter the customer's special instructions, allergies, or notes..."
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-[#F0E6DE] outline-hidden focus:outline-none focus:border-[#7B1F34] focus:ring-1 focus:ring-[#7B1F34]"
                ></textarea>
              </div>

              {orderSubmitError && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700">{orderSubmitError}</p>
              )}

              <button
                type="submit"
                disabled={isSubmittingOrder}
                className="w-full py-3 bg-[#7B1F34] text-white rounded-xl text-xs font-bold hover:bg-[#541525] shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:cursor-wait disabled:opacity-70"
              >
                <Send className="w-4 h-4" /> {isSubmittingOrder ? 'Saving Order...' : 'Send Ticket Directly to Kitchen (KDS)'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DISH CUSTOMIZATION MODAL (MATCHING CUSTOMER MENU PAGE) */}
      {customizingWaiterDish && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            setWaiterCustomDropdownOpen(false);
            setCustomizingWaiterDish(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#FDFBF7] shadow-2xl border border-[#F0E6DE] overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="bg-[#4C1824] px-6 py-4 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-amber-300">
                  <FoodTypeSymbol isVeg={customizingWaiterDish.veg} size="sm" />
                  <span>Dish Customization</span>
                </div>
                <h3 className="mt-1 font-serif text-xl font-bold truncate">{customizingWaiterDish.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setWaiterCustomDropdownOpen(false);
                  setCustomizingWaiterDish(null);
                }}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                aria-label="Close dish customization"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {(() => {
                const selectedOption =
                  DISH_CUSTOMIZATION_OPTIONS.find((option) => option.value === customizingWaiterDish.customizationPreset) ||
                  DISH_CUSTOMIZATION_OPTIONS[0];
                const unitPrice = (Number(customizingWaiterDish.basePrice ?? customizingWaiterDish.price) || 0) + selectedOption.extraPrice;
                const totalDishPrice = unitPrice * (Number(customizingWaiterDish.qty) || 1);

                return (
                  <>
                    <div className="flex items-center justify-between rounded-2xl bg-white border border-[#F0E6DE] px-4 py-3">
                      <div>
                        <p className="text-[11px] font-medium text-[#7A6E71]">Dish Price</p>
                        <p className="font-mono text-lg font-bold text-[#4C1824]">{formatRupee(unitPrice)}</p>
                      </div>
                      <div className="flex items-center gap-3 rounded-full border border-[#F0E6DE] bg-[#FAF6F2] px-3 py-1">
                        <button
                          type="button"
                          onClick={() =>
                            setCustomizingWaiterDish((prev) => ({ ...prev, qty: Math.max(1, (prev.qty || 1) - 1) }))
                          }
                          className="w-6 h-6 flex items-center justify-center font-bold text-[#4C1824] hover:opacity-75 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono text-xs font-bold text-[#2D2528]">{customizingWaiterDish.qty || 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCustomizingWaiterDish((prev) => ({ ...prev, qty: (prev.qty || 1) + 1 }))
                          }
                          className="w-6 h-6 flex items-center justify-center font-bold text-[#4C1824] hover:opacity-75 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#4C1824] mb-1.5">Customization Option</label>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setWaiterCustomDropdownOpen((prev) => !prev)}
                          className="w-full flex items-center justify-between rounded-xl border-2 border-[#4C1824]/70 bg-white px-3.5 py-2.5 text-sm font-medium text-[#2D2528] focus:outline-none cursor-pointer"
                        >
                          <span>{selectedOption.label}</span>
                          <ChevronDown className={`w-4 h-4 text-[#7A6E71] transition-transform ${waiterCustomDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {waiterCustomDropdownOpen && (
                          <div className="absolute left-0 right-0 mt-1.5 z-20 rounded-xl border border-[#F0E6DE] bg-white shadow-xl overflow-hidden py-1">
                            {DISH_CUSTOMIZATION_OPTIONS.map((option) => (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                  setCustomizingWaiterDish((prev) => ({ ...prev, customizationPreset: option.value }));
                                  setWaiterCustomDropdownOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-2 text-sm flex items-center justify-between transition-colors cursor-pointer ${
                                  option.value === selectedOption.value
                                    ? 'bg-[#7B1F34] text-white font-semibold'
                                    : 'text-[#2D2528] hover:bg-[#FAF6F2]'
                                }`}
                              >
                                <span>{option.label}</span>
                                {option.extraPrice > 0 && <span className="text-xs opacity-90">+{formatRupee(option.extraPrice)}</span>}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#4C1824] mb-1.5">Special Instructions / Custom Note</label>
                      <textarea
                        rows={3}
                        maxLength={120}
                        value={customizingWaiterDish.customNote || ''}
                        onChange={(event) =>
                          setCustomizingWaiterDish((prev) => ({ ...prev, customNote: event.target.value }))
                        }
                        placeholder="Write manually (e.g. less oil, extra crispy, serve hot)..."
                        className="w-full rounded-xl border border-[#F0E6DE] bg-white px-3.5 py-2.5 text-sm text-[#2D2528] placeholder-[#7A6E71]/70 focus:outline-none focus:ring-2 focus:ring-[#7B1F34]"
                      />
                    </div>

                    <div className="pt-2 flex items-center gap-3 border-t border-[#F0E6DE]">
                      <button
                        type="button"
                        onClick={() => {
                          setWaiterCustomDropdownOpen(false);
                          setCustomizingWaiterDish(null);
                        }}
                        className="px-5 py-2.5 rounded-full border border-[#F0E6DE] bg-white text-xs font-bold text-[#7A6E71] hover:bg-[#FAF6F2] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmWaiterDish}
                        className="flex-1 py-2.5 px-5 rounded-full bg-[#4C1824] text-white text-sm font-bold hover:bg-[#3A111B] shadow-md flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Add Dish</span>
                        <span className="text-amber-300">• {formatRupee(totalDishPrice)}</span>
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* VIEW SESSION BILL MODAL */}
      {viewSessionModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#F0E6DE] shadow-2xl space-y-5">
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Dining Session Bill</span>
                <h3 className="font-serif text-2xl font-bold text-[#4A1525]">
                  Table T0{viewSessionModal.tableNumber}
                </h3>
              </div>
              <button
                onClick={() => setViewSessionModal(null)}
                className="p-2 rounded-xl bg-[#FAF6F2] text-[#7A6E71] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#7A6E71]">Session ID:</span>
                <span className="font-mono font-bold text-[#2D2528]">#{viewSessionModal.sessionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A6E71]">Guest Name:</span>
                <span className="font-bold text-[#2D2528]">{viewSessionModal.guestName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A6E71]">Seated At:</span>
                <span className="text-[#2D2528]">{viewSessionModal.checkInTime || '19:15'}</span>
              </div>

              <div className="pt-3 border-t border-[#F4EDE8] space-y-1.5">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-mono font-bold">{formatCurrency(viewSessionModal.subtotal || 0)}</span>
                </div>
                <div className="flex justify-between text-[#7A6E71]">
                  <span>Tax (9%):</span>
                  <span className="font-mono">{formatCurrency(viewSessionModal.tax || 0)}</span>
                </div>
                <div className="flex justify-between text-[#7A6E71]">
                  <span>Service Charge (10%):</span>
                  <span className="font-mono">{formatCurrency(viewSessionModal.serviceCharge || 0)}</span>
                </div>
                <div className="flex justify-between font-serif text-base font-bold text-[#2D2528] pt-2 border-t border-[#F4EDE8]">
                  <span>Total Due:</span>
                  <span className="text-[#7B1F34] font-bold">{formatCurrency(viewSessionModal.total || 0)}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => alert(`Printing check for Table T0${viewSessionModal.tableNumber}...`)}
                className="flex-1 py-2 border border-[#D9C8BF] rounded-xl text-xs font-bold text-[#4A1525] hover:bg-[#FAF5F0] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print Check
              </button>
              <button
                onClick={() => setViewSessionModal(null)}
                className="flex-1 py-2 bg-[#7B1F34] text-white rounded-xl text-xs font-bold hover:bg-[#541525] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW ORDER DETAILS MODAL */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#F0E6DE] shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-[#7B1F34]">{selectedOrderDetails.id}</span>
                <h3 className="font-serif text-xl font-bold text-[#2D2528]">
                  Table {selectedOrderDetails.tableNo} Order Details
                </h3>
              </div>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1.5 rounded-lg bg-[#FAF6F2] text-[#7A6E71] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#7A6E71]">Status:</span>
                <span className="font-bold text-[#7B1F34]">{selectedOrderDetails.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A6E71]">Time:</span>
                <span className="text-[#2D2528]">{selectedOrderDetails.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A6E71]">Items:</span>
                <span className="font-bold text-[#2D2528]">{selectedOrderDetails.items}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#F4EDE8] flex gap-2">
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="w-full py-2 bg-[#FAF6F2] text-[#2D2528] rounded-xl text-xs font-bold hover:bg-[#F0E6DE] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MY ORDER DETAILS MODAL */}
      {selectedViewOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#EFE5DE] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-[#F4EDE8] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#541525] bg-[#FAF5F0] px-2.5 py-0.5 rounded-lg border border-[#EFE5DE]">
                    {selectedViewOrder.id}
                  </span>
                  <span className="text-xs font-bold text-[#541525] bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    Table {selectedViewOrder.tableNo}
                  </span>
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                    getOrderPriority(selectedViewOrder) === 'Urgent' ? 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]' :
                    getOrderPriority(selectedViewOrder) === 'High' ? 'bg-[#FFEDD5] text-[#C2410C] border-[#FED7AA]' :
                    getOrderPriority(selectedViewOrder) === 'Medium' ? 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]' :
                    'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]'
                  }`}>
                    {getOrderPriority(selectedViewOrder)} Priority
                  </span>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-lg bg-[#FAF5F0] text-[#541525] border border-[#EFE5DE]">
                    {getOrderStation(selectedViewOrder)}
                  </span>
                </div>
                <h3 className="font-serif text-2xl font-bold text-[#2D2528] mt-1.5">
                  {selectedViewOrder.customerName}
                </h3>
                <p className="text-xs text-[#7A6E71] flex items-center gap-2 mt-0.5">
                  <span>Placed: {selectedViewOrder.orderTime}</span>
                  <span>•</span>
                  <span>{selectedViewOrder.orderType}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedViewOrder(null)}
                className="p-1.5 rounded-xl bg-[#FAF7F5] text-[#7A6E71] hover:bg-[#EFE5DE] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Status Updater */}
            <div className="bg-[#FAF7F5] p-3.5 rounded-xl border border-[#EFE5DE] space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#7A6E71] font-semibold">Current Status:</span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  selectedViewOrder.status === 'Preparing' ? 'bg-[#FFEDD5] text-[#C2410C]' :
                  selectedViewOrder.status === 'On Hold' ? 'bg-[#FEF3C7] text-[#B45309]' :
                  selectedViewOrder.status === 'Ready' ? 'bg-[#EDE9FE] text-[#6D28D9]' :
                  selectedViewOrder.status === 'Served' ? 'bg-[#D1FAE5] text-[#059669]' :
                  selectedViewOrder.status === 'Completed' ? 'bg-[#DCFCE7] text-[#15803D]' :
                  'bg-[#FEE2E2] text-[#B91C1C]'
                }`}>
                  {selectedViewOrder.status}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
                <span className="text-[11px] text-[#7A6E71] font-medium mr-0.5 whitespace-nowrap shrink-0">Update to:</span>
                {['Pending', 'Preparing', 'Ready', 'Served', 'Completed'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateMyOrderStatus(selectedViewOrder.id, st)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedViewOrder.status === st
                        ? 'bg-[#541525] text-white shadow-xs'
                        : 'bg-white text-[#7A6E71] border border-[#EFE5DE] hover:bg-[#FAF5F0]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Ordered Dishes */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">
                Ordered Dishes
              </p>
              <div className="divide-y divide-[#F4EDE8] border border-[#EFE5DE] rounded-xl max-h-[126px] overflow-y-auto bg-white">
                {selectedViewOrder.itemDetails && selectedViewOrder.itemDetails.length > 0 ? (
                  selectedViewOrder.itemDetails.map((it, idx) => {
                    const isDishCancelled = String(it.status || '').toLowerCase() === 'cancelled';
                    return (
                      <div key={idx} className={`p-3 flex justify-between items-center text-xs ${isDishCancelled ? 'bg-[#FEF2F2]/60' : 'bg-white'}`}>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className={`font-bold ${isDishCancelled ? 'line-through text-[#9CA3AF]' : 'text-[#2D2528]'}`}>
                              {it.qty || 1} × {it.name}
                            </p>
                            {isDishCancelled && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                                Cancelled
                              </span>
                            )}
                          </div>
                          {isDishCancelled && it.cancelReason && (
                            <p className="text-[11px] font-medium text-[#B91C1C] mt-0.5">Reason: {it.cancelReason}</p>
                          )}
                          {it.notes && (
                            <p className="text-[11px] text-amber-700 italic mt-0.5">Note: {it.notes}</p>
                          )}
                        </div>
                        <span className={`font-bold font-mono ${isDishCancelled ? 'line-through text-[#9CA3AF]' : 'text-[#541525]'}`}>
                          ₹{isDishCancelled ? 0 : it.price * (it.qty || 1)}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-3 bg-white flex justify-between items-center text-xs">
                    <span className="font-medium text-[#2D2528]">{selectedViewOrder.items}</span>
                    <span className="font-bold font-mono text-[#541525]">₹{selectedViewOrder.totalAmount}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Notes / Special Requests */}
            {selectedViewOrder.notes && (
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs">
                <span className="font-bold text-amber-900 block mb-0.5">Guest Notes:</span>
                <p className="text-amber-800">{selectedViewOrder.notes}</p>
              </div>
            )}

            {/* Bill Total & Actions */}
            {(() => {
              const hasAdvanceDeduction = shouldDeductTableAdvance(selectedViewOrder, bookings);
              const { seats: tableSeats, deduction: advanceDeduction } = getTableAdvanceDeduction(
                selectedViewOrder.tableNo || selectedViewOrder.tableNumber,
                tables
              );
              const isCompletedOrder = selectedViewOrder.status === 'Completed';
              const displayTotal = getOrderNetAmount(
                selectedViewOrder.totalAmount,
                selectedViewOrder.status,
                selectedViewOrder.tableNo || selectedViewOrder.tableNumber,
                tables,
                { order: selectedViewOrder, bookings }
              );

              return (
                <div className="pt-3 border-t border-[#F4EDE8] flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-[#7A6E71] block">Total Amount</span>
                    <span className="text-xl font-bold font-mono text-[#2D2528]">
                      ₹{displayTotal}
                    </span>
                    {isCompletedOrder && hasAdvanceDeduction && (
                      <span className="block text-[11px] font-medium text-emerald-700 mt-0.5">
                        Advance Deducted: -₹{advanceDeduction} ({tableSeats} Chair Table)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    alert(`Printing Kitchen Order Ticket for ${selectedViewOrder.id} (Table ${selectedViewOrder.tableNo})...`);
                  }}
                  className="px-4 py-2 bg-white border border-[#541525] text-[#541525] rounded-xl text-xs font-bold hover:bg-[#FAF5F0] transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print KOT</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedViewOrder(null)}
                  className="px-5 py-2 bg-[#541525] text-white rounded-xl text-xs font-bold hover:bg-[#43101D] transition-colors shadow-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
              );
            })()}

          </div>
        </div>
      )}

      {/* VIEW BILL MODAL (Matching Reference Image 1) */}
      {selectedBillModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 border border-[#EFE5DE] shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-[#F4EDE8] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#541525] bg-[#FAF5F0] px-2.5 py-0.5 rounded-lg border border-[#EFE5DE]">
                    {selectedBillModal.billNo}
                  </span>
                  <span className="text-xs font-bold text-[#541525] bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    Table {selectedBillModal.tableNo}
                  </span>
                  <span className="text-xs font-mono text-[#7A6E71] bg-gray-100 px-2 py-0.5 rounded">
                    {selectedBillModal.orderId}
                  </span>
                </div>
                <h3 className="font-serif text-2xl font-bold text-[#2D2528] mt-1.5">
                  {selectedBillModal.customerName}
                </h3>
                <p className="text-xs text-[#7A6E71] mt-0.5">
                  Generated at {selectedBillModal.billTime} • Payment via {selectedBillModal.paymentMethod}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBillModal(null)}
                className="p-1.5 rounded-xl bg-[#FAF7F5] text-[#7A6E71] hover:bg-[#EFE5DE] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Payment Status Quick Update */}
            <div className="bg-[#FAF7F5] p-3.5 rounded-xl border border-[#EFE5DE] space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#7A6E71] font-semibold">Current Payment Status:</span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  selectedBillModal.paymentStatus === 'Paid' ? 'bg-[#DCFCE7] text-[#15803D]' :
                  selectedBillModal.paymentStatus === 'Pending' ? 'bg-[#FFEDD5] text-[#C2410C]' :
                  'bg-[#EDE9FE] text-[#6D28D9]'
                }`}>
                  {selectedBillModal.paymentStatus}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] text-[#7A6E71] font-medium mr-1">Change to:</span>
                {['Paid', 'Pending', 'Open'].map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateBillStatus(selectedBillModal.billNo, st)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      selectedBillModal.paymentStatus === st
                        ? 'bg-[#541525] text-white shadow-xs'
                        : 'bg-white text-[#7A6E71] border border-[#EFE5DE] hover:bg-[#FAF5F0]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Items Breakdown */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">
                Billed Items
              </p>
              <div className="divide-y divide-[#F4EDE8] border border-[#EFE5DE] rounded-xl max-h-40 overflow-y-auto bg-white">
                {selectedBillModal.items && selectedBillModal.items.length > 0 ? (
                  selectedBillModal.items.map((it, idx) => (
                    <div key={idx} className="p-3 bg-white flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-[#2D2528]">{it.qty || 1} × {it.name}</p>
                      </div>
                      <span className="font-bold font-mono text-[#541525]">
                        ₹{it.price * (it.qty || 1)}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-3 bg-white flex justify-between items-center text-xs">
                    <span className="font-medium text-[#2D2528]">Dining Order Service</span>
                    <span className="font-bold font-mono text-[#541525]">₹{selectedBillModal.totalAmount}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Summary calculation */}
            <div className="p-3.5 bg-[#FAF7F5] rounded-xl border border-[#EFE5DE] space-y-1.5 text-xs">
              <div className="flex justify-between text-[#7A6E71]">
                <span>Items Subtotal:</span>
                <span className="font-mono">₹{selectedBillModal.subtotal || (selectedBillModal.totalAmount * 0.95).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#7A6E71]">
                <span>Taxes & GST (5%):</span>
                <span className="font-mono">₹{selectedBillModal.tax || (selectedBillModal.totalAmount * 0.05).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-serif text-base font-bold text-[#2D2528] pt-2 border-t border-[#EFE5DE]">
                <span>Grand Total:</span>
                <span className="text-[#541525]">₹{selectedBillModal.totalAmount}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-[#F4EDE8] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  alert(`Printing Official Tax Receipt for Bill ${selectedBillModal.billNo}...`);
                }}
                className="px-4 py-2 bg-white border border-[#541525] text-[#541525] rounded-xl text-xs font-bold hover:bg-[#FAF5F0] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Bill</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedBillModal(null)}
                className="px-5 py-2 bg-[#541525] text-white rounded-xl text-xs font-bold hover:bg-[#43101D] transition-colors shadow-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD NEW BILL MODAL */}
      {newBillModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#EFE5DE] shadow-2xl space-y-5">
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">New Bill Generation</span>
                <h3 className="font-serif text-2xl font-bold text-[#541525]">Add New Bill</h3>
              </div>
              <button
                type="button"
                onClick={() => setNewBillModalOpen(false)}
                className="p-1.5 rounded-xl bg-[#FAF7F5] text-[#7A6E71] hover:bg-[#EFE5DE] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewBill} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Target Table</label>
                <select
                  value={newBillData.tableNo}
                  onChange={(e) => setNewBillData({ ...newBillData, tableNo: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-bold text-[#2D2528] focus:ring-2 focus:ring-[#541525]"
                >
                  {['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08'].map(tbl => (
                    <option key={tbl} value={tbl}>Table {tbl}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Customer / Guest Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={newBillData.customerName}
                  onChange={(e) => setNewBillData({ ...newBillData, customerName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs focus:ring-2 focus:ring-[#541525]"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Total Bill Amount (₹)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 750"
                  value={newBillData.amount}
                  onChange={(e) => setNewBillData({ ...newBillData, amount: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-bold text-[#2D2528] focus:ring-2 focus:ring-[#541525]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Payment Status</label>
                  <select
                    value={newBillData.paymentStatus}
                    onChange={(e) => setNewBillData({ ...newBillData, paymentStatus: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold focus:ring-2 focus:ring-[#541525]"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Open">Open</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Payment Method</label>
                  <select
                    value={newBillData.paymentMethod}
                    onChange={(e) => setNewBillData({ ...newBillData, paymentMethod: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold focus:ring-2 focus:ring-[#541525]"
                  >
                    <option value="UPI / QR">UPI / QR</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Customer Online">Customer Online</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#541525] hover:bg-[#43101D] text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors mt-2"
              >
                <Plus className="w-4 h-4" /> Generate & Record Bill
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PHOTO MANAGEMENT MODAL (Upload / Change / Delete Avatar) */}
      <input 
        type="file" 
        ref={fileInputRef} 
        accept="image/*" 
        onChange={handlePhotoUpload} 
        className="hidden" 
      />

      {photoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#F0E6DE] shadow-2xl space-y-5 animate-fade-in">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Profile Picture</span>
                <h3 className="font-serif text-2xl font-bold text-[#541525]">
                  Manage Photo
                </h3>
              </div>
              <button
                onClick={() => {
                  setPhotoModalOpen(false);
                  setPhotoSuccessMsg('');
                }}
                className="p-2 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#F0E6DE] cursor-pointer transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Avatar Preview */}
            <div className="flex flex-col items-center justify-center py-2 text-center">
              <div className="relative group">
                <img
                  src={profileData.avatar}
                  alt={profileData.name}
                  onError={(e) => { e.target.src = FALLBACK_AVATAR; }}
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-[#FAF5F0] shadow-md transition-transform group-hover:scale-102"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 rounded-full bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  title="Click to choose a file"
                >
                  <Camera className="w-6 h-6 mb-1" />
                  <span className="text-[11px] font-semibold">Change Photo</span>
                </button>
              </div>

              <h4 className="mt-3 text-base font-bold text-[#1F191B]">
                {profileData.name}
              </h4>
              <p className="text-xs text-[#7A6E71]">
                {profileData.role} • {profileData.department}
              </p>

              {photoSuccessMsg && (
                <div className="mt-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5 shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{photoSuccessMsg}</span>
                </div>
              )}
            </div>

            {/* Actions: Upload New & Delete/Remove */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-4 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-98"
              >
                <Upload className="w-4 h-4" />
                <span>Upload New</span>
              </button>

              <button
                type="button"
                onClick={handleDeletePhoto}
                className="w-full py-2.5 px-4 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-98"
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove Photo</span>
              </button>
            </div>

            {/* Quick Preset Avatars */}
            <div className="pt-3 border-t border-[#F4EDE8] space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#7A6E71] uppercase tracking-wider">
                  Or Pick a Preset Avatar:
                </p>
                <span className="text-[10px] text-[#A89A95]">Click to apply</span>
              </div>
              <div className="grid grid-cols-6 gap-2 pt-1">
                {PRESET_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => updateProfileAvatar(av.url)}
                    title={av.label}
                    className={`p-1 rounded-full border-2 transition-all cursor-pointer hover:scale-105 active:scale-95 ${
                      profileData.avatar === av.url
                        ? 'border-[#541525] shadow-md ring-2 ring-[#541525]/20 bg-[#FAF5F0]'
                        : 'border-transparent hover:border-[#D1C2BA]'
                    }`}
                  >
                    <img
                      src={av.url}
                      alt={av.label}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Footer Done */}
            <div className="pt-3 border-t border-[#F4EDE8] flex items-center justify-between">
              <span className="text-[11px] text-[#A89A95]">
                PNG, JPG or WEBP up to 5MB
              </span>
              <button
                type="button"
                onClick={() => {
                  setPhotoModalOpen(false);
                  setPhotoSuccessMsg('');
                }}
                className="px-5 py-2 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {editProfileModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#F0E6DE] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Profile Settings</span>
                <h3 className="font-serif text-2xl font-bold text-[#541525]">
                  Edit Profile
                </h3>
              </div>
              <button
                onClick={() => setEditProfileModalOpen(false)}
                className="p-2 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#F0E6DE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editProfileForm.name}
                  onChange={(e) =>
                    setEditProfileForm({
                      ...editProfileForm,
                      name: e.target.value.replace(/[^A-Za-z\s]/g, '')
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="10-digit number"
                    value={String(editProfileForm.phone || '').replace(/\D/g, '').slice(0, 10)}
                    onChange={(e) =>
                      setEditProfileForm({
                        ...editProfileForm,
                        phone: e.target.value.replace(/\D/g, '').slice(0, 10)
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={editProfileForm.email}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\s/g, '').replace(/(\.com).*$/i, '$1');
                      setEditProfileForm({ ...editProfileForm, email: val });
                    }}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Location / City</label>
                  <input
                    type="text"
                    required
                    value={editProfileForm.location}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, location: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Gender</label>
                  <select
                    value={editProfileForm.gender}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, gender: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Date of Birth</label>
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="e.g. 18 Aug 1998"
                    value={editProfileForm.dob}
                    onChange={(e) =>
                      setEditProfileForm({
                        ...editProfileForm,
                        dob: e.target.value.replace(/[^0-9A-Za-z\s]/g, '').slice(0, 11)
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Avatar Image URL</label>
                  <input
                    type="text"
                    value={editProfileForm.avatar}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, avatar: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F4EDE8]">
                <button
                  type="button"
                  onClick={() => setEditProfileModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold text-[#7A6E71] hover:bg-[#FAF6F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-colors"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default WaiterPortal;
