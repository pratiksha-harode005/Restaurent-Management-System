import React, { useState, useMemo, useRef, useEffect } from 'react';
import FoodTypeSymbol, { resolveDishIsVeg } from '../../../components/common/FoodTypeSymbol';
import DateRangePopover, {
  formatDateRangeLabel,
  matchesDateRange
} from '../../../components/common/DateRangeFilter';
import { 
  Search, 
  ChevronDown, 
  RotateCcw, 
  X, 
  CheckCircle2, 
  XCircle,
  Layers, 
  Printer, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsUpDown,
  Calendar,
  CreditCard,
  User,
  Phone,
  Clock,
  UtensilsCrossed
} from 'lucide-react';
import { useAppStore } from '../../../store/store';
import { getOrderNetAmount } from '../../../utils/tableReservations';

export const OrderHistoryAdmin = () => {
  const { orders: storeOrders = [], payments: storePayments = [], bookings = [], tables = [] } = useAppStore();
  // -----------------------------------------------------------
  // FILTER & SEARCH STATES
  // -----------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [foodTypeFilter, setFoodTypeFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeMetricFilter, setActiveMetricFilter] = useState('All');

  // Dropdown open/close state: 'orderStatus' | 'foodType' | 'date' | null
  const [openDropdown, setOpenDropdown] = useState(null);
  const filterControlsRef = useRef(null);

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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Modal State for View Details
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // -----------------------------------------------------------
  // 8 ORDERS DATA MATCHING IMAGE 1 EXACTLY
  // -----------------------------------------------------------
  const [ordersHistory, setOrdersHistory] = useState([
    {
      id: 'ORD-8102',
      customer: 'Rahul Mehta',
      phone: '+91 98765 43210',
      table: 'T05',
      itemsCount: 3,
      items: [
        { name: 'Paneer Butter Masala', qty: 1, price: 340 },
        { name: 'Butter Naan', qty: 3, price: 180 },
        { name: 'Jeera Rice', qty: 1, price: 190 },
        { name: 'Gulab Jamun (2 pcs)', qty: 1, price: 140 }
      ],
      amount: 850,
      paymentStatus: 'Paid',
      dateTime: 'Nov 24, 2026, 8:45 PM',
      orderStatus: 'Completed',
      orderType: 'Dine-In',
      foodType: 'Veg',
      paymentMethod: 'UPI / Online'
    },
    {
      id: 'ORD-8101',
      customer: 'Priya Sharma',
      phone: '+91 98234 56789',
      table: 'T08',
      itemsCount: 4,
      items: [
        { name: 'Grilled Herb Chicken', qty: 1, price: 650 },
        { name: 'Caesar Salad with Parm', qty: 1, price: 320 },
        { name: 'Garlic Butter Crostini', qty: 1, price: 150 },
        { name: 'Cold Brew Coffee', qty: 1, price: 120 }
      ],
      amount: 1240,
      paymentStatus: 'Refunded',
      dateTime: 'Nov 24, 2026, 8:20 PM',
      orderStatus: 'Cancelled',
      orderType: 'Dine-In',
      foodType: 'Non-Veg',
      paymentMethod: 'Credit Card (Refund Initiated)'
    },
    {
      id: 'ORD-8100',
      customer: 'Amit Verma',
      phone: '+91 97123 45678',
      table: 'T12',
      itemsCount: 2,
      items: [
        { name: 'Classic Margherita Pizza', qty: 1, price: 480 },
        { name: 'Cheesy Garlic Bread', qty: 1, price: 160 },
        { name: 'Lemon Mint Spritzer', qty: 1, price: 120 }
      ],
      amount: 760,
      paymentStatus: 'Paid',
      dateTime: 'Nov 24, 2026, 7:55 PM',
      orderStatus: 'Completed',
      orderType: 'Dine-In',
      foodType: 'Veg',
      paymentMethod: 'Cash'
    },
    {
      id: 'ORD-8099',
      customer: 'Sneha Reddy',
      phone: '+91 96543 21098',
      table: 'T03',
      itemsCount: 2,
      items: [
        { name: 'Creamy Fettuccine Alfredo', qty: 1, price: 520 },
        { name: 'Iced Peach Tea', qty: 1, price: 170 }
      ],
      amount: 690,
      paymentStatus: 'Paid',
      dateTime: 'Nov 23, 2026, 7:30 PM',
      orderStatus: 'Completed',
      orderType: 'Dine-In',
      foodType: 'Veg',
      paymentMethod: 'UPI'
    },
    {
      id: 'ORD-8098',
      customer: 'David Kim',
      phone: '+91 95432 10987',
      table: 'T10',
      itemsCount: 5,
      items: [
        { name: 'Mushroom Truffle Risotto', qty: 1, price: 540 },
        { name: 'Crispy Calamari Rings', qty: 1, price: 260 },
        { name: 'Sparkling Water', qty: 2, price: 120 }
      ],
      amount: 920,
      paymentStatus: 'Unpaid',
      dateTime: 'Nov 23, 2026, 7:10 PM',
      orderStatus: 'Cancelled',
      orderType: 'Dine-In',
      foodType: 'Non-Veg',
      paymentMethod: 'Not Paid (Order Aborted)'
    },
    {
      id: 'ORD-8097',
      customer: 'Sophie Parker',
      phone: '+91 94321 09876',
      table: 'T07',
      itemsCount: 3,
      items: [
        { name: 'Pan-Seared Salmon Fillet', qty: 1, price: 820 },
        { name: 'Mashed Potatoes with Herbs', qty: 1, price: 210 },
        { name: 'Virgin Mojito', qty: 1, price: 150 }
      ],
      amount: 1180,
      paymentStatus: 'Paid',
      dateTime: 'Nov 22, 2026, 6:50 PM',
      orderStatus: 'Completed',
      orderType: 'Dine-In',
      foodType: 'Non-Veg',
      paymentMethod: 'Credit Card'
    },
    {
      id: 'ORD-8096',
      customer: 'Michael Jones',
      phone: '+91 93210 98765',
      table: 'T14',
      itemsCount: 4,
      items: [
        { name: 'Chicken Dum Biryani (Large)', qty: 1, price: 580 },
        { name: 'Chicken 65 Appetizer', qty: 1, price: 280 },
        { name: 'Mirchi Ka Salan & Raita', qty: 1, price: 120 }
      ],
      amount: 980,
      paymentStatus: 'Refunded',
      dateTime: 'Nov 22, 2026, 6:20 PM',
      orderStatus: 'Cancelled',
      orderType: 'Dine-In',
      foodType: 'Non-Veg',
      paymentMethod: 'UPI (Full Refund Settled)'
    },
    {
      id: 'ORD-8095',
      customer: 'Lisa Daniel',
      phone: '+91 92109 87654',
      table: 'T06',
      itemsCount: 3,
      items: [
        { name: 'BBQ Smoked Chicken Wrap', qty: 2, price: 560 },
        { name: 'Peri-Peri French Fries', qty: 1, price: 140 },
        { name: 'Cold Chocolate Frappe', qty: 1, price: 120 }
      ],
      amount: 820,
      paymentStatus: 'Paid',
      dateTime: 'Nov 21, 2026, 6:05 PM',
      orderStatus: 'Completed',
      orderType: 'Dine-In',
      foodType: 'Non-Veg',
      paymentMethod: 'Debit Card'
    }
  ]);

  useEffect(() => {
    if (!Array.isArray(storeOrders) || storeOrders.length === 0) return;
    const historyOrders = storeOrders.filter((o) => ['Completed', 'Cancelled'].includes(o.status));
    if (historyOrders.length === 0) return;

    const formatDt = (iso) => {
      if (!iso) return 'Just now';
      try {
        return new Date(iso).toLocaleString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit'
        });
      } catch {
        return 'Just now';
      }
    };

    const mapped = historyOrders.map((ord) => {
      const itemsArr = Array.isArray(ord.items) ? ord.items : [];
      const matchedBooking = bookings.find(
        (b) =>
          (ord.reservationId && b.id === ord.reservationId) ||
          (ord.tableNumber && (b.tableNo === ord.tableNumber || b.table === ord.tableNumber))
      );
      const matchedPayment = Array.isArray(storePayments)
        ? storePayments.find((p) => String(p.orderId) === String(ord.id))
        : null;
      const isVegOnly = itemsArr.length > 0 && itemsArr.every((it) => it.veg !== false);
      const rawMethod = matchedPayment?.method || ord.paymentMethod || '';
      const resolvedMethod =
        !rawMethod || rawMethod === 'Card / Waiter Settled' || rawMethod === 'Not Specified'
          ? (ord.status === 'Completed' ? 'Cash' : 'Not Specified')
          : rawMethod;
      return {
        id: ord.id,
        customer: ord.customerName || matchedBooking?.customerName || 'Customer',
        phone: matchedBooking?.contactNumber || matchedBooking?.phone || '-',
        table: ord.tableNumber || 'T01',
        itemsCount: itemsArr.reduce((sum, it) => sum + (Number(it.qty) || 1), 0) || 1,
        items: itemsArr.map((it) => ({
          id: it.id,
          name: it.name,
          qty: Number(it.qty) || 1,
          price: Number(it.price) || 0,
          veg: it.veg,
          status: it.status || 'Active',
          cancelReason: it.cancelReason || ''
        })),
        amount: getOrderNetAmount(ord.totalAmount, ord.status, ord.tableNumber || 'T01', tables, { order: ord, bookings }),
        paymentStatus: ord.status === 'Completed' ? 'Paid' : (ord.paymentStatus || 'Pending'),
        dateTime: formatDt(ord.updatedAt || ord.createdAt),
        orderStatus: ord.status,
        orderType: 'Dine-In',
        foodType: isVegOnly ? 'Veg' : 'Non-Veg',
        paymentMethod: resolvedMethod
      };
    });

    setOrdersHistory((prev) => {
      const liveIds = new Set(mapped.map((m) => m.id));
      const remaining = prev.filter((p) => !liveIds.has(p.id));
      return [...mapped, ...remaining];
    });
  }, [storeOrders, storePayments, bookings, tables]);

  // -----------------------------------------------------------
  // 4 TOP METRIC CARDS MATCHING IMAGE 1
  // Total Orders: 1,248
  // Completed: 1,036
  // Cancelled: 142
  // Refunded: 70
  // -----------------------------------------------------------
  const metricCards = [
    {
      key: 'All',
      label: 'Total Orders',
      count: '1,248',
      icon: Layers,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#5B1123]',
      border: 'border-[#F5D8DE]'
    },
    {
      key: 'Completed',
      label: 'Completed',
      count: '1,036',
      icon: CheckCircle2,
      bg: 'bg-[#DCFCE7]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      key: 'Cancelled',
      label: 'Cancelled',
      count: '142',
      icon: XCircle,
      bg: 'bg-[#FEE2E2]',
      text: 'text-[#DC2626]',
      border: 'border-[#FECACA]'
    },
    {
      key: 'Refunded',
      label: 'Refunded',
      count: '70',
      icon: RotateCcw,
      bg: 'bg-[#E0F2FE]',
      text: 'text-[#0284C7]',
      border: 'border-[#BAE6FD]'
    }
  ];

  // -----------------------------------------------------------
  // FILTERING LOGIC
  // -----------------------------------------------------------
  const filteredOrders = useMemo(() => {
    return ordersHistory.filter(order => {
      // 1. Metric card filter
      if (activeMetricFilter === 'Completed' && order.orderStatus !== 'Completed') return false;
      if (activeMetricFilter === 'Cancelled' && order.orderStatus !== 'Cancelled') return false;
      if (activeMetricFilter === 'Refunded' && order.paymentStatus !== 'Refunded') return false;

      // 2. Order status filter
      if (orderStatusFilter !== 'All' && order.orderStatus !== orderStatusFilter) return false;

      // 3. Food type filter (Veg / Non-Veg)
      if (foodTypeFilter !== 'All') {
        const computedFoodType =
          order.foodType ||
          (Array.isArray(order.items) && order.items.some((it) => !resolveDishIsVeg(it.name, it.veg))
            ? 'Non-Veg'
            : 'Veg');
        if (computedFoodType !== foodTypeFilter) return false;
      }

      // 4. Date range filter (Starting Date - End Date)
      if (!matchesDateRange(order.dateTime, startDate, endDate)) return false;

      // 5. Search query
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchId = order.id.toLowerCase().includes(query);
        const matchName = order.customer.toLowerCase().includes(query);
        const matchPhone = order.phone.toLowerCase().includes(query);
        const matchTable = order.table.toLowerCase().includes(query);
        if (!matchId && !matchName && !matchPhone && !matchTable) return false;
      }

      return true;
    });
  }, [ordersHistory, activeMetricFilter, orderStatusFilter, foodTypeFilter, startDate, endDate, searchTerm]);

  // -----------------------------------------------------------
  // RESET ALL FILTERS
  // -----------------------------------------------------------
  const handleResetFilters = () => {
    setSearchTerm('');
    setOrderStatusFilter('All');
    setFoodTypeFilter('All');
    setStartDate('');
    setEndDate('');
    setActiveMetricFilter('All');
    setOpenDropdown(null);
  };

  const handleViewOrder = (order) => {
    setSelectedOrder(order);
    setDetailsModalOpen(true);
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken">
      
      {/* 
        ========================================================
        1. PAGE HEADER
        - "Order History"
        - "Review previous orders, transactions and cancellation records."
        ========================================================
      */}
      <div className="pt-1">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
          Order History
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#6C5A59] mt-1">
          Review previous orders, transactions and cancellation records.
        </p>
      </div>

      {/* 
        ========================================================
        2. TOP 4 METRIC CARDS (MATCHING IMAGE 1 EXACTLY)
        - Total Orders: 1,248
        - Completed: 1,036
        - Cancelled: 142
        - Refunded: 70
        ========================================================
      */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          const isSelected = activeMetricFilter === card.key;

          return (
            <div
              key={card.key}
              onClick={() => setActiveMetricFilter(isSelected ? 'All' : card.key)}
              className={`bg-white rounded-2xl border p-4 shadow-xs flex items-center gap-3.5 transition-all cursor-pointer select-none ${
                isSelected 
                  ? 'border-[#5B1123] ring-2 ring-[#5B1123]/20 shadow-sm -translate-y-0.5' 
                  : 'border-[#EFE6DE] hover:border-[#5B1123]/30 hover:-translate-y-0.5'
              }`}
            >
              <div className={`w-9 h-9 rounded-full ${card.bg} ${card.text} flex items-center justify-center shrink-0 shadow-2xs`}>
                <Icon className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#6C5A59] leading-none">
                  {card.label}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#33151C] mt-1 leading-tight tracking-tight">
                  {card.count}
                </h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* 
        ========================================================
        3. UNIFIED ORDER HISTORY CONTAINER (MATCHING IMAGE 1)
        - Top: Search & Filters (Order Status, Food Type, Reset)
        - Table: Soft Pink Header (#FDF2F4) with Uppercase Burgundy Labels
        - Bottom: Pagination (Showing 1 - 8 of 148 orders, Page 1 active)
        ========================================================
      */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-xs overflow-visible">
        
        {/* Top: Search & Filters Bar */}
        <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-3">
          
          {/* Left: Expanded Search Bar */}
          <div className="relative w-full lg:flex-[1.6] lg:min-w-[240px]">
            <Search className="w-4 h-4 text-[#A99B9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Order ID, Customer Name or Phone..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] placeholder-[#A99B9A] focus:outline-none focus:border-[#5B1123]/50 focus:ring-1 focus:ring-[#5B1123]/20 transition-all font-medium shadow-2xs"
            />
            {searchTerm && (
              <button 
                type="button" 
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Right: Expanded Dropdowns & Reset Button */}
          <div ref={filterControlsRef} className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2.5 w-full lg:flex-[2] lg:w-auto min-w-0">
            
            {/* Dropdown 1: Order Status */}
            <div className="relative min-w-0 sm:flex-1 sm:min-w-[125px]">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'orderStatus' ? null : 'orderStatus')}
                className={`w-full flex items-center justify-between gap-2 px-4 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer select-none bg-white shadow-2xs ${
                  orderStatusFilter !== 'All' 
                    ? 'border-[#5B1123] text-[#5B1123] font-bold bg-[#FDF2F4]' 
                    : 'border-[#EFE6DE] text-[#33151C] hover:border-[#5B1123]/30'
                }`}
              >
                <span className="truncate">{orderStatusFilter === 'All' ? 'Order Status' : orderStatusFilter}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6C5A59] shrink-0" />
              </button>
              {openDropdown === 'orderStatus' && (
                <div className="absolute left-0 top-full mt-1.5 w-full min-w-[144px] bg-white border border-[#EFE6DE] rounded-xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                  {['All', 'Completed', 'Cancelled'].map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => { setOrderStatusFilter(st); setOpenDropdown(null); }}
                      className="w-full text-left px-3.5 py-1.5 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                    >
                      {st === 'All' ? 'All Status' : st}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown 2: Food Type */}
            <div className="relative min-w-0 sm:flex-1 sm:min-w-[115px]">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'foodType' ? null : 'foodType')}
                className={`w-full flex items-center justify-between gap-2 px-4 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer select-none bg-white shadow-2xs ${
                  foodTypeFilter !== 'All' 
                    ? 'border-[#5B1123] text-[#5B1123] font-bold bg-[#FDF2F4]' 
                    : 'border-[#EFE6DE] text-[#33151C] hover:border-[#5B1123]/30'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {foodTypeFilter !== 'All' && (
                    <FoodTypeSymbol size="sm" isVeg={foodTypeFilter === 'Veg'} />
                  )}
                  <span className="truncate">{foodTypeFilter === 'All' ? 'Food Type' : foodTypeFilter}</span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6C5A59] shrink-0" />
              </button>
              {openDropdown === 'foodType' && (
                <div className="absolute left-0 top-full mt-1.5 w-full min-w-[144px] bg-white border border-[#EFE6DE] rounded-xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                  {['All', 'Veg', 'Non-Veg'].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => { setFoodTypeFilter(t); setOpenDropdown(null); }}
                      className="w-full text-left px-3.5 py-1.5 flex items-center gap-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                    >
                      {t !== 'All' && <FoodTypeSymbol size="sm" isVeg={t === 'Veg'} />}
                      <span>{t === 'All' ? 'All Types' : t}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown 3: Date Filter (Starting Date & End Date) */}
            <div className="relative min-w-0 sm:flex-1 sm:min-w-[125px]">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'date' ? null : 'date')}
                className={`w-full flex items-center justify-between gap-2 px-4 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer select-none bg-white shadow-2xs ${
                  startDate || endDate
                    ? 'border-[#5B1123] text-[#5B1123] font-bold bg-[#FDF2F4]'
                    : 'border-[#EFE6DE] text-[#33151C] hover:border-[#5B1123]/30'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Calendar className="w-3.5 h-3.5 text-[#5B1123] shrink-0" />
                  <span className="truncate">{formatDateRangeLabel({ startDate, endDate, defaultLabel: 'Date Filter' })}</span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6C5A59] shrink-0" />
              </button>
              {openDropdown === 'date' && (
                <DateRangePopover
                  startDate={startDate}
                  endDate={endDate}
                  onStartDateChange={setStartDate}
                  onEndDateChange={setEndDate}
                  onClear={() => { setStartDate(''); setEndDate(''); }}
                  onApply={() => setOpenDropdown(null)}
                  onAllDates={() => { setStartDate(''); setEndDate(''); setOpenDropdown(null); }}
                  alignClass="left-0 sm:left-auto sm:right-0"
                />
              )}
            </div>

            {/* Reset Button (Matching Image 1: [ 🔄 Reset ]) */}
            <button
              type="button"
              onClick={handleResetFilters}
              className="w-full sm:w-auto sm:flex-1 sm:min-w-[96px] flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] hover:text-[#5B1123] transition-colors cursor-pointer shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#6C5A59] shrink-0" />
              <span>Reset</span>
            </button>

          </div>

        </div>

        {/* 
          ========================================================
          TABLE AREA WITH 9 COLUMNS MATCHING IMAGE 1 EXACTLY
          - ORDER ID ↕
          - CUSTOMER ↕
          - TABLE ↕
          - ITEMS
          - AMOUNT ↕
          - PAYMENT STATUS
          - ORDER DATE & TIME ↕
          - ORDER STATUS ↕
          - ACTION
          ========================================================
        */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[880px]">
            
            {/* Table Header Row: Soft Pink Background (#FDF2F4) & Burgundy Uppercase Text */}
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#F5D8DE] text-[11px] font-bold uppercase tracking-wider select-none">
                <th className="w-[11%] py-3 px-6 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>ORDER ID</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[13%] py-3 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>CUSTOMER</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[8%] py-3 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>TABLE</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[9%] py-3 px-4 whitespace-nowrap">
                  <span>ITEMS</span>
                </th>
                <th className="w-[9%] py-3 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>AMOUNT</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[12%] py-3 px-4 whitespace-nowrap">
                  <span>PAYMENT STATUS</span>
                </th>
                <th className="w-[16%] py-3 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>ORDER DATE & TIME</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[12%] py-3 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>ORDER STATUS</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[10%] py-3 px-6 text-center whitespace-nowrap">
                  <span>ACTION</span>
                </th>
              </tr>
            </thead>

            {/* Table Body Rows */}
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
                  <tr 
                    key={order.id} 
                    className="hover:bg-[#FAF4F0]/60 transition-colors"
                  >
                    {/* Order ID: Bold Deep Burgundy */}
                    <td className="py-3.5 px-6 font-bold text-[#5B1123] truncate" title={order.id}>
                      {order.id}
                    </td>

                    {/* Customer */}
                    <td className="py-3.5 px-4 font-medium text-[#33151C] truncate" title={order.customer}>
                      {order.customer}
                    </td>

                    {/* Table Pill */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#FDF2F4] text-[#5B1123] font-bold text-xs border border-[#F5D8DE]">
                        {order.table}
                      </span>
                    </td>

                    {/* Items */}
                    <td className="py-3.5 px-4 font-medium text-[#6C5A59] whitespace-nowrap">
                      {order.itemsCount} Items
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-4 font-bold text-[#33151C] whitespace-nowrap">
                      ₹{order.amount.toLocaleString()}
                    </td>

                    {/* Payment Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {order.paymentStatus === 'Paid' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E6F8EF] text-[#16A34A] border border-[#BBF7D0]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
                          <span>Paid</span>
                        </span>
                      )}
                      {order.paymentStatus === 'Refunded' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7]"></span>
                          <span>Refunded</span>
                        </span>
                      )}
                      {order.paymentStatus === 'Unpaid' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
                          <span>Unpaid</span>
                        </span>
                      )}
                    </td>

                    {/* Order Date & Time */}
                    <td className="py-3.5 px-4 font-medium text-[#6C5A59] whitespace-nowrap">
                      {order.dateTime}
                    </td>

                    {/* Order Status: Completed or Cancelled */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {order.orderStatus === 'Completed' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F8EF] text-[#16A34A] border border-[#BBF7D0]">
                          <CheckCircle2 size={13} className="text-[#16A34A]" />
                          <span>Completed</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                          <XCircle size={13} className="text-[#DC2626]" />
                          <span>Cancelled</span>
                        </span>
                      )}
                    </td>

                    {/* Actions: View Button */}
                    <td className="py-3.5 px-6 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleViewOrder(order)}
                          className="inline-flex items-center px-4 py-1 rounded-lg border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] hover:text-[#5B1123] hover:border-[#5B1123]/30 transition-colors cursor-pointer shadow-2xs select-none"
                        >
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#6C5A59] text-xs">
                    No orders match your current filter criteria.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

        {/* 
          ========================================================
          PAGINATION BAR (MATCHING IMAGE 1)
          - "Showing 1 - 8 of 148 orders"
          - < 1 2 3 4 5 ... 19 >
          ========================================================
        */}
        <div className="p-4 sm:p-5 border-t border-[#EFE6DE] flex flex-wrap items-center justify-end gap-4 text-xs select-none">
          <div className="flex items-center gap-1.5">
            {/* Prev button */}
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className="w-8 h-8 rounded-lg border border-[#EFE6DE] bg-white text-[#6C5A59] hover:bg-[#FDF2F4] hover:text-[#5B1123] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronLeft size={14} />
            </button>

            {/* Page 1 (Active) */}
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              className={`w-8 h-8 rounded-lg font-bold text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 1
                  ? 'bg-[#5B1123] text-white'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              1
            </button>

            {/* Page 2 */}
            <button
              type="button"
              onClick={() => setCurrentPage(2)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 2
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              2
            </button>

            {/* Page 3 */}
            <button
              type="button"
              onClick={() => setCurrentPage(3)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 3
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              3
            </button>

            {/* Page 4 */}
            <button
              type="button"
              onClick={() => setCurrentPage(4)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 4
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              4
            </button>

            {/* Page 5 */}
            <button
              type="button"
              onClick={() => setCurrentPage(5)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 5
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              5
            </button>

            {/* Ellipsis */}
            <span className="px-1 text-[#6C5A59] font-bold">...</span>

            {/* Page 19 */}
            <button
              type="button"
              onClick={() => setCurrentPage(19)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 19
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              19
            </button>

            {/* Next button */}
            <button
              type="button"
              disabled={currentPage === 19}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, 19))}
              className="w-8 h-8 rounded-lg border border-[#EFE6DE] bg-white text-[#6C5A59] hover:bg-[#FDF2F4] hover:text-[#5B1123] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronRight size={14} />
            </button>
          </div>

        </div>

      </div>

      {/* 
        ========================================================
        4. VIEW ORDER DETAILS MODAL
        ========================================================
      */}
      {detailsModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="bg-[#5B1123] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-white/80">Order History Details</span>
                <h3 className="text-xl font-bold tracking-tight">{selectedOrder.id}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5 text-xs text-[#33151C]">
              
              {/* Order Meta Pills */}
              <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <div>
                  <p className="text-[10px] uppercase font-bold text-[#6C5A59]">Table</p>
                  <p className="text-sm font-bold text-[#5B1123] mt-0.5">{selectedOrder.table}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-[#6C5A59]">Date & Time</p>
                  <p className="text-xs font-semibold text-[#33151C] mt-0.5">{selectedOrder.dateTime}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-[#6C5A59]">Order Status</p>
                  <p className="text-xs font-bold text-[#16A34A] mt-0.5">
                    {selectedOrder.orderStatus}
                  </p>
                </div>
              </div>

              {/* Customer Info */}
              <div className="p-3.5 rounded-2xl border border-[#EFE6DE] space-y-1.5">
                <p className="text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide">Customer Information</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-[#5B1123]" />
                    <span className="font-bold text-[#33151C]">{selectedOrder.customer}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#6C5A59]">
                    <Phone size={13} />
                    <span>{selectedOrder.phone}</span>
                  </div>
                </div>
                <div className="text-[11px] text-[#6C5A59] pt-1 flex items-center justify-between">
                  <span>Payment Method: <strong className="text-[#33151C]">{selectedOrder.paymentMethod}</strong></span>
                  <span className="font-semibold px-2 py-0.5 rounded-full text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {selectedOrder.paymentStatus}
                  </span>
                </div>
              </div>

              {/* Items Breakdown */}
              <div className="border border-[#EFE6DE] rounded-2xl overflow-hidden">
                <div className="bg-[#FDF2F4] px-4 py-2 text-[11px] font-bold text-[#5B1123] uppercase tracking-wide border-b border-[#EFE6DE]">
                  Ordered Items ({selectedOrder.itemsCount})
                </div>
                <div className="divide-y divide-[#EFE6DE] max-h-48 overflow-y-auto">
                  {selectedOrder.items.map((item, idx) => {
                    const isDishCancelled = String(item.status || '').toLowerCase() === 'cancelled';
                    return (
                      <div key={idx} className={`px-4 py-2.5 flex items-center justify-between gap-2 ${isDishCancelled ? 'bg-[#FEF2F2]/60' : ''}`}>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="w-5 h-5 rounded-full bg-[#FAF4F0] text-[#5B1123] font-bold text-[10px] flex items-center justify-center shrink-0">
                              {item.qty}x
                            </span>
                            <FoodTypeSymbol size="sm" isVeg={resolveDishIsVeg(item.name, item.veg)} />
                            <span className={`font-medium ${isDishCancelled ? 'line-through text-[#9CA3AF]' : 'text-[#33151C]'}`}>
                              {item.name}
                            </span>
                            {isDishCancelled && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                                Cancelled
                              </span>
                            )}
                          </div>
                          {isDishCancelled && item.cancelReason && (
                            <p className="text-[11px] font-medium text-[#B91C1C] mt-0.5 pl-7">
                              Reason: {item.cancelReason}
                            </p>
                          )}
                        </div>
                        <span className={`font-semibold shrink-0 ${isDishCancelled ? 'line-through text-[#9CA3AF]' : 'text-[#33151C]'}`}>
                          ₹{isDishCancelled ? 0 : item.price * item.qty}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="bg-[#FAF4F0] px-4 py-3 border-t border-[#EFE6DE] flex items-center justify-between">
                  <span className="font-bold text-sm text-[#33151C]">Total Billed Amount</span>
                  <span className="font-bold text-base text-[#5B1123]">₹{selectedOrder.amount.toLocaleString()}</span>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="bg-[#FAF4F0] px-6 py-3.5 border-t border-[#EFE6DE] flex items-center justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] transition-colors cursor-pointer"
              >
                <Printer size={14} className="text-[#5B1123]" />
                <span>Print Invoice</span>
              </button>

              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#5B1123] text-white text-xs font-semibold hover:bg-[#8B1E3F] transition-colors cursor-pointer shadow-xs"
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

export default OrderHistoryAdmin;

