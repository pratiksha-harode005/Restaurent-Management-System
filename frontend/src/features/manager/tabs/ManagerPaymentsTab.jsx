import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAppStore } from '../../../store/store';
import { getOrderNetAmount } from '../../../utils/tableReservations';
import DateRangePopover, {
  formatDateRangeLabel,
  matchesDateRange
} from '../../../components/common/DateRangeFilter';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Search,
  ChevronDown,
  RotateCcw,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  IndianRupee,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Calendar,
  Receipt,
  Eye,
  Printer
} from 'lucide-react';

const BILL_ITEMS_BY_ID = {
  'BIL-001': [{ name: 'Wood-Fired Truffle Pizza', qty: 1, price: 550 }, { name: 'Classic Smash Burger', qty: 1, price: 300 }],
  'BIL-002': [{ name: 'Creamy Fettuccine Alfredo', qty: 1, price: 520 }, { name: 'Wild Mushroom Truffle Soup', qty: 1, price: 300 }],
  'BIL-003': [{ name: 'Margherita Basil Pizza', qty: 1, price: 450 }],
  'BIL-004': [{ name: 'Double Bacon Cheddar Burger', qty: 1, price: 440 }, { name: 'Parmesan Herb Truffle Fries', qty: 1, price: 180 }],
  'BIL-005': [{ name: 'Penne Arbiatta', qty: 1, price: 420 }],
  'BIL-006': [{ name: 'Dry-Aged Ribeye', qty: 1, price: 1200 }, { name: 'House Red Wine', qty: 1, price: 250 }],
  'BIL-007': [{ name: 'Caesar Salad', qty: 1, price: 340 }, { name: 'Berry Fizz Mocktail', qty: 1, price: 180 }],
  'BIL-008': [{ name: 'Crispy Fish Tacos', qty: 1, price: 480 }, { name: 'Loaded Nachos', qty: 1, price: 300 }],
  'BIL-009': [{ name: 'Saffron Risotto', qty: 1, price: 620 }, { name: 'Classic Tiramisu', qty: 1, price: 340 }],
  'BIL-010': [{ name: 'Atlantic Grilled Salmon', qty: 1, price: 1100 }],
  'BIL-011': [{ name: 'BBQ Wings', qty: 1, price: 450 }, { name: 'Craft IPA', qty: 1, price: 240 }],
  'BIL-012': [{ name: 'Steamed Dim Sum', qty: 1, price: 380 }, { name: 'Dan Dan Noodles', qty: 1, price: 360 }],
  'BIL-013': [{ name: 'Herb Crusted Lamb Chops', qty: 1, price: 1350 }],
  'BIL-014': [{ name: 'Tomato Basil Bruschetta', qty: 1, price: 310 }, { name: 'Beef Lasagna', qty: 1, price: 580 }],
  'BIL-015': [{ name: 'NY Cheesecake', qty: 1, price: 320 }, { name: 'Cappuccino', qty: 1, price: 160 }],
  'BIL-016': [{ name: 'Pan Seared Sea Bass', qty: 1, price: 1100 }, { name: 'San Pellegrino', qty: 1, price: 150 }],
  'BIL-017': [{ name: 'Triple Decker Club', qty: 1, price: 360 }, { name: 'Peach Ice Tea', qty: 1, price: 150 }],
  'BIL-018': [{ name: 'Truffle Mac & Cheese', qty: 1, price: 590 }]
};

const getBilledItems = (payment) => {
  if (Array.isArray(payment.items) && payment.items.length > 0) return payment.items;
  if (BILL_ITEMS_BY_ID[payment.id]) return BILL_ITEMS_BY_ID[payment.id];
  return [{ name: payment.itemsSummary || 'Order Items', qty: 1, price: payment.amount }];
};

const INITIAL_PAYMENTS = [
  {
    id: 'BIL-001',
    orderId: 'ORD-101',
    tableNo: 'T01',
    customer: 'Sophia Montgomery',
    billTime: '07:35 PM',
    dateTime: '24 Nov 2026 • 07:35 PM',
    dateKey: 'Nov 24, 2026',
    method: 'UPI',
    subtotal: 809.52,
    tax: 40.48,
    amount: 850,
    status: 'Paid',
    itemsSummary: 'Wood-Fired Truffle Pizza (x1), Classic Smash Burger (x1)'
  },
  {
    id: 'BIL-002',
    orderId: 'ORD-102',
    tableNo: 'T02',
    customer: 'Daniel Kim',
    billTime: '07:40 PM',
    dateTime: '24 Nov 2026 • 07:40 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Cash',
    subtotal: 780.95,
    tax: 39.05,
    amount: 820,
    status: 'Pending',
    itemsSummary: 'Creamy Fettuccine Alfredo (x1), Wild Mushroom Truffle Soup (x1)'
  },
  {
    id: 'BIL-003',
    orderId: 'ORD-103',
    tableNo: 'T03',
    customer: 'Olivia Wilson',
    billTime: '07:45 PM',
    dateTime: '24 Nov 2026 • 07:45 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Card',
    subtotal: 428.57,
    tax: 21.43,
    amount: 450,
    status: 'Paid',
    itemsSummary: 'Margherita Basil Pizza (x1)'
  },
  {
    id: 'BIL-004',
    orderId: 'ORD-104',
    tableNo: 'T04',
    customer: 'Ava Johnson',
    billTime: '07:50 PM',
    dateTime: '24 Nov 2026 • 07:50 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Cash',
    subtotal: 590.48,
    tax: 29.52,
    amount: 620,
    status: 'Open',
    itemsSummary: 'Double Bacon Cheddar Burger (x1), Parmesan Herb Truffle Fries (x1)'
  },
  {
    id: 'BIL-005',
    orderId: 'ORD-105',
    tableNo: 'T05',
    customer: 'Ethan Brown',
    billTime: '07:55 PM',
    dateTime: '24 Nov 2026 • 07:55 PM',
    dateKey: 'Nov 24, 2026',
    method: 'UPI',
    subtotal: 400.0,
    tax: 20.0,
    amount: 420,
    status: 'Pending',
    itemsSummary: 'Penne Arbiatta (x1)'
  },
  {
    id: 'BIL-006',
    orderId: 'ORD-106',
    tableNo: 'T06',
    customer: 'Lucas Smith',
    billTime: '07:15 PM',
    dateTime: '24 Nov 2026 • 07:15 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Card',
    subtotal: 1380.95,
    tax: 69.05,
    amount: 1450,
    status: 'Paid',
    itemsSummary: 'Dry-Aged Ribeye (x1), House Red Wine (x1)'
  },
  {
    id: 'BIL-007',
    orderId: 'ORD-107',
    tableNo: 'T01',
    customer: 'Chloe Bennett',
    billTime: '07:05 PM',
    dateTime: '24 Nov 2026 • 07:05 PM',
    dateKey: 'Nov 24, 2026',
    method: 'UPI',
    subtotal: 495.24,
    tax: 24.76,
    amount: 520,
    status: 'Paid',
    itemsSummary: 'Caesar Salad (x1), Berry Fizz Mocktail (x1)'
  },
  {
    id: 'BIL-008',
    orderId: 'ORD-108',
    tableNo: 'T07',
    customer: 'Liam Taylor',
    billTime: '07:58 PM',
    dateTime: '24 Nov 2026 • 07:58 PM',
    dateKey: 'Nov 24, 2026',
    method: 'UPI',
    subtotal: 742.86,
    tax: 37.14,
    amount: 780,
    status: 'Pending',
    itemsSummary: 'Crispy Fish Tacos (x1), Loaded Nachos (x1)'
  },
  {
    id: 'BIL-009',
    orderId: 'ORD-109',
    tableNo: 'T08',
    customer: 'Emma Watson',
    billTime: '07:22 PM',
    dateTime: '24 Nov 2026 • 07:22 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Cash',
    subtotal: 914.29,
    tax: 45.71,
    amount: 960,
    status: 'Paid',
    itemsSummary: 'Saffron Risotto (x1), Classic Tiramisu (x1)'
  },
  {
    id: 'BIL-010',
    orderId: 'ORD-110',
    tableNo: 'T02',
    customer: 'Noah Davis',
    billTime: '06:55 PM',
    dateTime: '24 Nov 2026 • 06:55 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Card',
    subtotal: 1047.62,
    tax: 52.38,
    amount: 1100,
    status: 'Paid',
    itemsSummary: 'Atlantic Grilled Salmon (x1)'
  },
  {
    id: 'BIL-011',
    orderId: 'ORD-111',
    tableNo: 'T03',
    customer: 'Mason Miller',
    billTime: '08:02 PM',
    dateTime: '24 Nov 2026 • 08:02 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Cash',
    subtotal: 657.14,
    tax: 32.86,
    amount: 690,
    status: 'Pending',
    itemsSummary: 'BBQ Wings (x1), Craft IPA (x1)'
  },
  {
    id: 'BIL-012',
    orderId: 'ORD-112',
    tableNo: 'T04',
    customer: 'Mia Wilson',
    billTime: '07:30 PM',
    dateTime: '24 Nov 2026 • 07:30 PM',
    dateKey: 'Nov 24, 2026',
    method: 'UPI',
    subtotal: 704.76,
    tax: 35.24,
    amount: 740,
    status: 'Paid',
    itemsSummary: 'Steamed Dim Sum (x1), Dan Dan Noodles (x1)'
  },
  {
    id: 'BIL-013',
    orderId: 'ORD-113',
    tableNo: 'T05',
    customer: 'James Anderson',
    billTime: '07:38 PM',
    dateTime: '24 Nov 2026 • 07:38 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Card',
    subtotal: 1285.71,
    tax: 64.29,
    amount: 1350,
    status: 'Paid',
    itemsSummary: 'Herb Crusted Lamb Chops (x1)'
  },
  {
    id: 'BIL-014',
    orderId: 'ORD-114',
    tableNo: 'T06',
    customer: 'Isabella Garcia',
    billTime: '06:45 PM',
    dateTime: '24 Nov 2026 • 06:45 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Cash',
    subtotal: 847.62,
    tax: 42.38,
    amount: 890,
    status: 'Paid',
    itemsSummary: 'Tomato Basil Bruschetta (x1), Beef Lasagna (x1)'
  },
  {
    id: 'BIL-015',
    orderId: 'ORD-115',
    tableNo: 'T07',
    customer: 'Benjamin Martinez',
    billTime: '06:35 PM',
    dateTime: '24 Nov 2026 • 06:35 PM',
    dateKey: 'Nov 24, 2026',
    method: 'UPI',
    subtotal: 457.14,
    tax: 22.86,
    amount: 480,
    status: 'Paid',
    itemsSummary: 'NY Cheesecake (x1), Cappuccino (x1)'
  },
  {
    id: 'BIL-016',
    orderId: 'ORD-116',
    tableNo: 'T08',
    customer: 'Harper Robinson',
    billTime: '07:42 PM',
    dateTime: '24 Nov 2026 • 07:42 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Card',
    subtotal: 1190.48,
    tax: 59.52,
    amount: 1250,
    status: 'Paid',
    itemsSummary: 'Pan Seared Sea Bass (x1), San Pellegrino (x1)'
  },
  {
    id: 'BIL-017',
    orderId: 'ORD-117',
    tableNo: 'T01',
    customer: 'Evelyn Clark',
    billTime: '06:20 PM',
    dateTime: '24 Nov 2026 • 06:20 PM',
    dateKey: 'Nov 24, 2026',
    method: 'UPI',
    subtotal: 485.71,
    tax: 24.29,
    amount: 510,
    status: 'Paid',
    itemsSummary: 'Triple Decker Club (x1), Peach Ice Tea (x1)'
  },
  {
    id: 'BIL-018',
    orderId: 'ORD-118',
    tableNo: 'T02',
    customer: 'Alexander White',
    billTime: '07:48 PM',
    dateTime: '24 Nov 2026 • 07:48 PM',
    dateKey: 'Nov 24, 2026',
    method: 'Card',
    subtotal: 561.90,
    tax: 28.10,
    amount: 590,
    status: 'Paid',
    itemsSummary: 'Truffle Mac & Cheese (x1)'
  }
];

const formatINR = (amount) => `₹${Math.round(Number(amount || 0)).toLocaleString('en-IN')}`;
const formatAsciiINR = (amount) => `Rs. ${Math.round(Number(amount || 0)).toLocaleString('en-IN')}`;

export const ManagerPaymentsTab = () => {
  const { orders: storeOrders = [], payments: storePayments = [], bookings = [], tables = [] } = useAppStore();
  const [payments, setPayments] = useState(() => {
    try {
      const saved = localStorage.getItem('lunar_manager_payments_v2');
      return saved ? JSON.parse(saved) : INITIAL_PAYMENTS;
    } catch {
      return INITIAL_PAYMENTS;
    }
  });

  useEffect(() => {
    if (!Array.isArray(storeOrders) || storeOrders.length === 0) return;
    const completedOrders = storeOrders.filter(
      (o) =>
        String(o.status || '').toLowerCase() === 'completed' ||
        String(o.paymentStatus || '').toLowerCase() === 'paid'
    );
    if (completedOrders.length === 0) return;

    const liveRows = completedOrders.map((ord) => {
      const itemsArr = Array.isArray(ord.items) ? ord.items : [];
      const matchedPayment = Array.isArray(storePayments)
        ? storePayments.find((p) => p.orderId && String(p.orderId) === String(ord.id)) ||
          storePayments.find((p) => ord.reservationId && p.reservationId && String(p.reservationId) === String(ord.reservationId))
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
      const rawDt = ord.updatedAt || ord.createdAt;
      let billTime = 'Just now';
      let dateTime = 'Today';
      let dateKey = 'Today';
      try {
        if (rawDt) {
          const d = new Date(rawDt);
          billTime = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
          const dPart = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
          dateTime = `${dPart} • ${billTime}`;
          dateKey = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
        }
      } catch {}
      const rawMethod = matchedPayment?.method || ord.paymentMethod || matchedBooking?.paymentMethod || '';
      const method = normalizePaymentMethod(rawMethod);

      return {
        id: matchedPayment?.id || `BIL-${String(ord.id || '').replace(/[^0-9]/g, '') || ord.id}`,
        orderId: ord.id,
        tableNo: ord.tableNumber || 'T01',
        customer: ord.customerName || matchedBooking?.customerName || 'Guest',
        billTime,
        dateTime,
        dateKey,
        method,
        subtotal,
        tax,
        amount: netAmount,
        status: 'Paid',
        items: itemsArr.map((it) => ({
          name: it.name,
          qty: Number(it.qty) || 1,
          price: Number(it.price) || 0
        })),
        itemsSummary: itemsArr.map((it) => `${it.name} (x${Number(it.qty) || 1})`).join(', ') || 'Order Items'
      };
    });

    setPayments((prev) => {
      const liveOrderIds = new Set(liveRows.map((r) => r.orderId));
      const liveIds = new Set(liveRows.map((r) => r.id));
      const remaining = prev.filter((p) => !liveOrderIds.has(p.orderId) && !liveIds.has(p.id));
      return [...liveRows, ...remaining];
    });
  }, [storeOrders, storePayments, bookings, tables]);

  useEffect(() => {
    try {
      localStorage.setItem('lunar_manager_payments_v2', JSON.stringify(payments));
    } catch {
      // ignore storage quota errors
    }
  }, [payments]);

  const normalizePaymentMethod = (raw) => {
    const s = String(raw || '').trim();
    if (!s || s === 'Card / Waiter Settled' || s === 'Not Specified') return 'Cash';
    const lower = s.toLowerCase();
    if (lower.startsWith('upi')) return 'UPI';
    if (lower.startsWith('card')) return 'Card';
    if (lower.startsWith('cash')) return 'Cash';
    return s;
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const [openDropdown, setOpenDropdown] = useState(null);
  const filterControlsRef = useRef(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [viewingPayment, setViewingPayment] = useState(null);

  useEffect(() => {
    if (!openDropdown) return;
    const handleClickOutside = (event) => {
      if (filterControlsRef.current && !filterControlsRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [openDropdown]);

  const filteredPayments = useMemo(() => {
    const list = payments.filter((p) => {
      if (methodFilter !== 'All' && normalizePaymentMethod(p.method) !== methodFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (!matchesDateRange(p.dateKey, startDate, endDate)) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        if (
          !p.id.toLowerCase().includes(q) &&
          !p.orderId.toLowerCase().includes(q) &&
          !p.tableNo.toLowerCase().includes(q) &&
          !p.customer.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    if (!sortConfig.key) return list;
    return [...list].sort((a, b) => {
      const valA = a[sortConfig.key];
      const valB = b[sortConfig.key];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
      }
      return sortConfig.direction === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [payments, methodFilter, statusFilter, startDate, endDate, searchTerm, sortConfig]);

  const stats = useMemo(() => {
    const paidRows = payments.filter((p) => p.status === 'Paid');
    const pendingRows = payments.filter((p) => p.status === 'Pending');
    const openRows = payments.filter((p) => p.status === 'Open');

    const totalCollected = paidRows.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const pendingAmount = pendingRows.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    return {
      totalCollected,
      paidCount: paidRows.length,
      pendingCount: pendingRows.length,
      pendingAmount,
      openCount: openRows.length
    };
  }, [payments]);

  const summaryCards = [
    {
      label: 'Total Collected',
      value: formatINR(stats.totalCollected),
      hint: `${stats.paidCount} settled bills`,
      icon: IndianRupee,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#8B1E3F]',
      border: 'border-[#F5D8DE]'
    },
    {
      label: 'Paid Bills',
      value: stats.paidCount,
      hint: 'Completed payments',
      icon: CheckCircle2,
      bg: 'bg-[#F0FDF4]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      label: 'Pending Bills',
      value: stats.pendingCount,
      hint: `${formatINR(stats.pendingAmount)} due`,
      icon: Clock,
      bg: 'bg-[#FFFBEB]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    },
    {
      label: 'Open Bills',
      value: stats.openCount,
      hint: 'Active table bills',
      icon: Receipt,
      bg: 'bg-[#F5F3FF]',
      text: 'text-[#7C3AED]',
      border: 'border-[#DDD6FE]'
    }
  ];

  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const displayedPayments = filteredPayments.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setMethodFilter('All');
    setStatusFilter('All');
    setStartDate('');
    setEndDate('');
    setSortConfig({ key: null, direction: 'asc' });
    setOpenDropdown(null);
    setCurrentPage(1);
  };

  const handleUpdatePaymentStatus = (paymentId, nextStatus) => {
    setPayments((prev) =>
      prev.map((p) => (p.id === paymentId ? { ...p, status: nextStatus } : p))
    );
    if (viewingPayment?.id === paymentId) {
      setViewingPayment((prev) => ({ ...prev, status: nextStatus }));
    }
  };

  const handleDownloadReceiptPdf = (payment) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    doc.setFillColor(91, 17, 35);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text('LUNAR Restaurant - Payment Receipt', 14, 13);
    doc.setFontSize(9.5);
    doc.text(
      `Bill ID: ${payment.id}   |   Order: ${payment.orderId}   |   Table: ${payment.tableNo}`,
      14,
      21
    );

    autoTable(doc, {
      startY: 36,
      head: [['Field', 'Details']],
      body: [
        ['Customer Name', payment.customer],
        ['Date & Time', payment.dateTime],
        ['Items', payment.itemsSummary],
        ['Payment Mode', payment.method],
        ['Payment Status', payment.status],
        ['Subtotal', formatAsciiINR(payment.subtotal)],
        ['Tax (GST 5%)', formatAsciiINR(payment.tax)],
        ['Total Amount', formatAsciiINR(payment.amount)]
      ],
      theme: 'grid',
      headStyles: { fillColor: [91, 17, 35], fontSize: 9.5 },
      styles: { fontSize: 9.5, cellPadding: 3 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 65 }
      }
    });

    doc.save(`lunar-receipt-${payment.id.toLowerCase()}.pdf`);
  };

  const getMethodBadge = (method) => {
    const norm = normalizePaymentMethod(method);
    if (norm === 'UPI') return 'bg-[#FDF0F3] text-[#8B1E3F] border-[#F5D8DE]';
    if (norm === 'Card') return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
    return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
  };

  const getStatusBadge = (status) => {
    if (status === 'Paid') return 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';
    if (status === 'Pending') return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
    if (status === 'Open') return 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]';
    return 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken animate-in fade-in duration-200">
      {/* Header */}
      <div className="pt-1">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
          Payments
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#7A6E71] mt-1">
          Track bill settlements, payment modes (UPI, Card, Cash), refunds, and GST receipts.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-[#EFE6DE] p-4 shadow-2xs flex items-center gap-3.5"
            >
              <div
                className={`w-10 h-10 rounded-full ${card.bg} ${card.text} border ${card.border} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-5 h-5 stroke-[2]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#7A6E71] leading-none truncate">
                  {card.label}
                </p>
                <h3 className="text-xl font-bold text-[#2D151E] mt-1.5 leading-tight tracking-tight truncate">
                  {card.value}
                </h3>
                <p className="text-[10px] font-semibold text-[#6C5A59] mt-0.5 truncate">
                  {card.hint}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Unified Card: Search + Filters + Table */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-2xs overflow-visible">
        <div className="p-5 pb-4 space-y-3.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#A99B9A] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by Bill ID, Order ID, table number, or customer name..."
              className="w-full pl-11 pr-8 py-2.5 rounded-full border border-[#F2D8DE] bg-white text-xs text-[#33151C] placeholder-[#8E7C81] focus:outline-none focus:border-[#5B1123]/40 transition-all font-normal"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filter Dropdowns + Reset */}
          <div ref={filterControlsRef} className="flex flex-wrap lg:flex-nowrap items-center gap-3 justify-between w-full">
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              {/* Date Range */}
              <div className="relative flex-1 min-w-[145px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'dateRange' ? null : 'dateRange')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    startDate || endDate
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Calendar size={13} className="text-[#8B1E3F] shrink-0" />
                    <span className="truncate">
                      {formatDateRangeLabel({ startDate, endDate, defaultLabel: 'Date Range' })}
                    </span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'dateRange' && (
                  <DateRangePopover
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={(v) => {
                      setStartDate(v);
                      setCurrentPage(1);
                    }}
                    onEndDateChange={(v) => {
                      setEndDate(v);
                      setCurrentPage(1);
                    }}
                    onClear={() => {
                      setStartDate('');
                      setEndDate('');
                      setCurrentPage(1);
                    }}
                    onApply={() => setOpenDropdown(null)}
                    onAllDates={() => {
                      setStartDate('');
                      setEndDate('');
                      setCurrentPage(1);
                      setOpenDropdown(null);
                    }}
                  />
                )}
              </div>

              {/* Payment Mode */}
              <div className="relative flex-1 min-w-[130px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'method' ? null : 'method')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    methodFilter !== 'All'
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{methodFilter === 'All' ? 'Payment Mode' : methodFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'method' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                    {['All', 'UPI', 'Card', 'Cash'].map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => {
                          setMethodFilter(pm);
                          setCurrentPage(1);
                          setOpenDropdown(null);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {pm === 'All' ? 'All Modes' : pm}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Status */}
              <div className="relative flex-1 min-w-[130px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'status' ? null : 'status')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    statusFilter !== 'All'
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{statusFilter === 'All' ? 'Status' : statusFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'status' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                    {['All', 'Paid', 'Pending', 'Open'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setStatusFilter(st);
                          setCurrentPage(1);
                          setOpenDropdown(null);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {st === 'All' ? 'All Statuses' : st}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="shrink-0 flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] transition-colors cursor-pointer shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Payments Table */}
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse min-w-[960px]">
            <thead>
              <tr className="bg-[#FAF1F3] border-y border-[#F2E4E7] text-[11px] font-bold text-[#7A5B63] uppercase tracking-wider select-none">
                <th onClick={() => handleSort('id')} className="w-[14%] py-3.5 pl-5 pr-3 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate">BILL NO.</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                  </div>
                </th>
                <th onClick={() => handleSort('orderId')} className="w-[13%] py-3.5 px-3 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate">ORDER ID</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                  </div>
                </th>
                <th onClick={() => handleSort('tableNo')} className="w-[10%] py-3.5 px-3 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate">TABLE NO.</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                  </div>
                </th>
                <th onClick={() => handleSort('customer')} className="w-[15%] py-3.5 px-3 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate">CUSTOMER NAME</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                  </div>
                </th>
                <th onClick={() => handleSort('amount')} className="w-[13%] py-3.5 px-3 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate">TOTAL AMOUNT</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                  </div>
                </th>
                <th onClick={() => handleSort('status')} className="w-[12%] py-3.5 px-3 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate">PAYMENT STATUS</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                  </div>
                </th>
                <th onClick={() => handleSort('method')} className="w-[13%] py-3.5 px-3 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate">PAYMENT METHOD</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                  </div>
                </th>
                <th className="w-[10%] py-3.5 pl-3 pr-5 whitespace-nowrap text-center">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {displayedPayments.length > 0 ? (
                displayedPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF4F0]/60 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 font-bold text-[#2D151E] truncate" title={p.id}>
                      {p.id}
                    </td>
                    <td className="py-3.5 px-3 font-medium text-[#7A6E71] truncate" title={p.orderId}>
                      {p.orderId}
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-[#2D151E] truncate" title={p.tableNo}>
                      {p.tableNo}
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-[#2D151E] truncate" title={p.customer}>
                      {p.customer}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-[#2D151E] whitespace-nowrap">
                      {formatINR(p.amount)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getStatusBadge(p.status)}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        title={normalizePaymentMethod(p.method)}
                        className={`inline-flex items-center max-w-full px-3 py-1 rounded-full text-xs font-semibold border ${getMethodBadge(p.method)}`}
                      >
                        <span className="truncate">{normalizePaymentMethod(p.method)}</span>
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 whitespace-nowrap text-center">
                      <button
                        type="button"
                        onClick={() => setViewingPayment(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] transition-colors cursor-pointer shadow-2xs"
                      >
                        <Eye size={12} className="text-[#8B1E3F] shrink-0" />
                        <span>View Bill</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-[#7A6E71]">
                    No payment records found matching your selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 border-t border-[#EFE6DE]/60 flex items-center justify-end">
          <div className="flex items-center gap-1.5 select-none">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-500 hover:bg-[#FAF4F0] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs transition-colors cursor-pointer ${
                  safePage === page
                    ? 'bg-[#5B1123] text-white font-bold shadow-2xs'
                    : 'border border-[#EFE6DE] text-gray-700 hover:bg-[#FAF4F0] font-medium'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-500 hover:bg-[#FAF4F0] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* View Payment Receipt Modal */}
      {viewingPayment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150"
          onClick={() => setViewingPayment(null)}
        >
          <div
            className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-lg w-full shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Badges + Customer Name */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#FAF4F0] border border-[#EFE6DE] text-[11px] font-bold text-[#5B1123]">
                    {viewingPayment.id}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#FDF2F4] border border-[#F5D8DE] text-[11px] font-bold text-[#8B1E3F]">
                    Table {viewingPayment.tableNo}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#F3F4F6] text-[11px] font-semibold text-[#6C5A59]">
                    {viewingPayment.orderId}
                  </span>
                </div>
                <h3 className="font-bold text-2xl text-[#2D151E] tracking-tight pt-1">
                  {viewingPayment.customer}
                </h3>
                <p className="text-xs text-[#7A6E71]">
                  Generated at {viewingPayment.billTime || viewingPayment.dateTime} • Payment via {viewingPayment.method}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingPayment(null)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Current Payment Status + Change To Pills */}
            <div className="p-4 rounded-2xl bg-[#FAF4F0]/60 border border-[#EFE6DE] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#6C5A59]">Current Payment Status:</span>
                <span className={`inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadge(viewingPayment.status)}`}>
                  {viewingPayment.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[#7A6E71] font-medium mr-1">Change to:</span>
                {['Paid', 'Pending', 'Open'].map((st) => {
                  const isActive = viewingPayment.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleUpdatePaymentStatus(viewingPayment.id, st)}
                      className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#5B1123] text-white shadow-2xs'
                          : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:border-[#5B1123]/40 hover:text-[#5B1123]'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Billed Items */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6E71]">
                BILLED ITEMS
              </p>
              <div className="rounded-2xl border border-[#EFE6DE] divide-y divide-[#EFE6DE]/70 bg-white max-h-44 overflow-y-auto">
                {getBilledItems(viewingPayment).map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="flex items-center justify-between px-4 py-3 text-xs">
                    <span className="font-semibold text-[#2D151E]">
                      {item.qty} × {item.name}
                    </span>
                    <span className="font-bold text-[#5B1123]">
                      {formatINR(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="p-4 rounded-2xl bg-[#FAF4F0]/60 border border-[#EFE6DE] space-y-2 text-xs">
              <div className="flex justify-between text-[#7A6E71]">
                <span>Items Subtotal:</span>
                <span className="font-medium text-[#33151C]">
                  ₹{Number(viewingPayment.subtotal || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-[#7A6E71] pb-2 border-b border-[#EFE6DE]">
                <span>Taxes &amp; GST (5%):</span>
                <span className="font-medium text-[#33151C]">
                  ₹{Number(viewingPayment.tax || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-base text-[#2D151E]">Grand Total:</span>
                <span className="font-bold text-lg text-[#5B1123]">{formatINR(viewingPayment.amount)}</span>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-1 flex items-center justify-between gap-2 border-t border-[#EFE6DE]">
              <button
                type="button"
                onClick={() => handleDownloadReceiptPdf(viewingPayment)}
                className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#5B1123]/40 bg-white text-[#5B1123] font-semibold text-xs hover:bg-[#FDF2F4] transition-colors cursor-pointer"
              >
                <Printer size={14} />
                <span>Print Bill</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingPayment(null)}
                className="mt-3 px-6 py-2 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerPaymentsTab;

