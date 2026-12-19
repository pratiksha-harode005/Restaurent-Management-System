import React, { useState, useMemo, useEffect } from 'react';
import { useAppStore } from '../../../store/store';
import { getOrderNetAmount } from '../../../utils/tableReservations';
import { computeOrderWaitingPriority, usePriorityNowTick } from '../../../utils/orderPriority';
import { 
  Search, 
  ChevronDown, 
  SlidersHorizontal, 
  X, 
  CheckCircle2, 
  Clock, 
  ChefHat, 
  Layers, 
  Plus, 
  CheckCheck,
  UtensilsCrossed,
  ChevronsUpDown,
  Printer,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  RotateCcw
} from 'lucide-react';

export const OrderManagementAdmin = () => {
  const { orders: storeOrders = [], bookings = [], payments = [], sessions = [], tables = [] } = useAppStore();
  const priorityNowTick = usePriorityNowTick(5000);
  // -----------------------------------------------------------
  // FILTER & SEARCH STATES
  // -----------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [stationFilter, setStationFilter] = useState('All');
  const [orderStatusDropdown, setOrderStatusDropdown] = useState('All');
  const [orderTypeFilter, setOrderTypeFilter] = useState('All');
  const [orderSourceFilter, setOrderSourceFilter] = useState('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');

  // Dropdown open/close states
  const [openDropdown, setOpenDropdown] = useState(null); // 'priority' | 'station' | 'status' | 'type' | 'source' | 'payment'

  // Sorting state
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Modal State for View Details
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // -----------------------------------------------------------
  // 8 ORDERS DATA MATCHING REFERENCE EXACTLY
  // -----------------------------------------------------------
  const [ordersList, setOrdersList] = useState([
    {
      id: 'ORD-8270',
      customer: 'Rahul Mehta',
      phone: '+91 98765 43210',
      table: 'T12',
      priority: 'Urgent',
      station: 'Main Course',
      itemsCount: 3,
      itemsSummary: 'Paneer Tikka (x1), Garlic Naan (x2), Butter Chicken (x1)',
      items: [
        { name: 'Paneer Tikka', qty: 1, price: 320 },
        { name: 'Garlic Naan', qty: 2, price: 160 },
        { name: 'Butter Chicken', qty: 1, price: 340 }
      ],
      amount: 820,
      orderTime: '2:35 PM',
      status: 'Pending',
      orderType: 'Dine-In',
      orderSource: 'Customer App',
      paymentStatus: 'Paid',
      paymentMethod: 'UPI'
    },
    {
      id: 'ORD-8269',
      customer: 'Priya Sharma',
      phone: '+91 98234 56789',
      table: 'T08',
      priority: 'High',
      station: 'Grill Station',
      itemsCount: 2,
      itemsSummary: 'Grilled Chicken (x1), Caesar Salad (x1)',
      items: [
        { name: 'Grilled Chicken', qty: 1, price: 780 },
        { name: 'Caesar Salad', qty: 1, price: 460 }
      ],
      amount: 1240,
      orderTime: '2:28 PM',
      status: 'Confirmed',
      orderType: 'Dine-In',
      orderSource: 'Waiter POS',
      paymentStatus: 'Paid',
      paymentMethod: 'Credit Card'
    },
    {
      id: 'ORD-8268',
      customer: 'Amit Verma',
      phone: '+91 97123 45678',
      table: 'T05',
      priority: 'Normal',
      station: 'Pizza Station',
      itemsCount: 4,
      itemsSummary: 'Margherita Pizza (x1), Fresh Lime (x2), Garlic Bread (x1)',
      items: [
        { name: 'Margherita Pizza', qty: 1, price: 420 },
        { name: 'Fresh Lime Soda', qty: 2, price: 180 },
        { name: 'Garlic Breadsticks', qty: 1, price: 160 }
      ],
      amount: 760,
      orderTime: '2:20 PM',
      status: 'Preparing',
      orderType: 'Dine-In',
      orderSource: 'Customer App',
      paymentStatus: 'Paid',
      paymentMethod: 'UPI'
    },
    {
      id: 'ORD-8267',
      customer: 'Sneha Reddy',
      phone: '+91 96543 21098',
      table: 'T16',
      priority: 'Medium',
      station: 'Pasta & Sauté',
      itemsCount: 2,
      itemsSummary: 'Pasta Alfredo (x1), Lemon Iced Tea (x1)',
      items: [
        { name: 'Pasta Alfredo', qty: 1, price: 520 },
        { name: 'Lemon Iced Tea', qty: 1, price: 170 }
      ],
      amount: 690,
      orderTime: '2:15 PM',
      status: 'Ready',
      orderType: 'Dine-In',
      orderSource: 'Waiter POS',
      paymentStatus: 'Paid',
      paymentMethod: 'Debit Card'
    },
    {
      id: 'ORD-8266',
      customer: 'David Kim',
      phone: '+91 95432 10987',
      table: 'T03',
      priority: 'Normal',
      station: 'Dessert Station',
      itemsCount: 3,
      itemsSummary: 'Mushroom Risotto (x1), Berry Mocktail (x1), Tiramisu (x1)',
      items: [
        { name: 'Mushroom Risotto', qty: 1, price: 620 },
        { name: 'Berry Mocktail', qty: 1, price: 220 },
        { name: 'Tiramisu', qty: 1, price: 280 }
      ],
      amount: 1120,
      orderTime: '2:05 PM',
      status: 'Served',
      orderType: 'Dine-In',
      orderSource: 'Customer App',
      paymentStatus: 'Paid',
      paymentMethod: 'Cash'
    },
    {
      id: 'ORD-8265',
      customer: 'Sophie Parker',
      phone: '+91 94321 09876',
      table: 'T10',
      priority: 'High',
      station: 'Grill Station',
      itemsCount: 5,
      itemsSummary: 'Truffle Wagyu Steak (x1), Red Wine Glass (x2), Truffle Fries (x2)',
      items: [
        { name: 'Truffle Wagyu Steak', qty: 1, price: 1200 },
        { name: 'Red Wine Glass', qty: 2, price: 480 },
        { name: 'Truffle Fries', qty: 2, price: 300 }
      ],
      amount: 1980,
      orderTime: '1:50 PM',
      status: 'Served',
      orderType: 'Dine-In',
      orderSource: 'Waiter POS',
      paymentStatus: 'Paid',
      paymentMethod: 'Credit Card'
    },
    {
      id: 'ORD-8264',
      customer: 'Michael Jones',
      phone: '+91 93210 98765',
      table: 'T07',
      priority: 'Medium',
      station: 'Main Course',
      itemsCount: 2,
      itemsSummary: 'Veg Hakka Noodles (x1), Chilli Paneer Gravy (x1)',
      items: [
        { name: 'Veg Hakka Noodles', qty: 1, price: 310 },
        { name: 'Chilli Paneer Gravy', qty: 1, price: 330 }
      ],
      amount: 640,
      orderTime: '1:42 PM',
      status: 'Preparing',
      orderType: 'Dine-In',
      orderSource: 'Customer App',
      paymentStatus: 'Paid',
      paymentMethod: 'UPI'
    },
    {
      id: 'ORD-8263',
      customer: 'Lisa Daniel',
      phone: '+91 92109 87654',
      table: 'T14',
      priority: 'Normal',
      station: 'Beverage Station',
      itemsCount: 3,
      itemsSummary: 'Chicken Tikka Roll (x2), Cold Coffee (x1)',
      items: [
        { name: 'Chicken Tikka Roll', qty: 2, price: 680 },
        { name: 'Cold Coffee with Ice Cream', qty: 1, price: 300 }
      ],
      amount: 980,
      orderTime: '1:30 PM',
      status: 'Confirmed',
      orderType: 'Dine-In',
      orderSource: 'Waiter POS',
      paymentStatus: 'Paid',
      paymentMethod: 'Cash'
    }
  ]);

  // Sync live backend orders from Neon DB into Admin & Manager Order Management
  useEffect(() => {
    if (!Array.isArray(storeOrders) || storeOrders.length === 0) return;
    const formatOrdTime = (iso) => {
      if (!iso) return 'Just now';
      try {
        return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      } catch {
        return 'Just now';
      }
    };
    const mapped = storeOrders.map((ord) => {
      const itemsArr = Array.isArray(ord.items) ? ord.items : [];
      const itemsCount = itemsArr.reduce((sum, it) => sum + (Number(it.qty) || 1), 0) || 1;
      const itemsSummary = itemsArr.map((it) => `${it.name} (x${Number(it.qty) || 1})`).join(', ') || 'Order Items';
      const matchedBooking = bookings.find(
        (b) =>
          (ord.reservationId && b.id === ord.reservationId) ||
          (ord.tableNumber && (b.tableNo === ord.tableNumber || b.table === ord.tableNumber))
      );
      const matchedPayment = payments.find(
        (p) =>
          (p.orderId && String(p.orderId) === String(ord.id)) ||
          (ord.reservationId && p.reservationId && String(p.reservationId) === String(ord.reservationId))
      );
      const matchedSession = sessions.find(
        (s) => ord.sessionId && String(s.id) === String(ord.sessionId)
      );
      const rawStatus = ord.status || 'Placed';
      const adminStatus = (rawStatus === 'Placed' || rawStatus === 'New') ? 'Pending' : rawStatus;
      return {
        id: ord.id,
        userId: ord.userId,
        customerEmail: ord.customerEmail,
        reservationId: ord.reservationId,
        createdAt: ord.createdAt,
        updatedAt: ord.updatedAt,
        customer: matchedBooking?.customerName || (ord.placedBy === 'Waiter' ? `Table ${ord.tableNumber || 'T01'} Guest` : 'Customer'),
        phone: matchedBooking?.phone || '-',
        table: ord.tableNumber || 'T01',
        priority: computeOrderWaitingPriority(ord, Date.now(), bookings, storeOrders),
        station: 'Main Course',
        itemsCount,
        itemsSummary,
        items: itemsArr.map((it) => ({
          id: it.id,
          name: it.name,
          qty: Number(it.qty) || 1,
          price: Number(it.price) || 0,
          status: it.status || 'Active',
          cancelReason: it.cancelReason || '',
        })),
        amount: getOrderNetAmount(ord.totalAmount, rawStatus, ord.tableNumber || 'T01', tables, { order: ord, bookings }),
        orderTime: formatOrdTime(ord.createdAt),
        status: adminStatus,
        orderType: 'Dine-In',
        orderSource: ord.placedBy === 'Waiter' ? 'Waiter POS' : 'Customer App',
        paymentStatus: ord.paymentStatus || matchedPayment?.status || matchedSession?.paymentStatus || 'Pending',
        paymentMethod: (() => {
          const rawMethod = matchedPayment?.method || ord.paymentMethod || matchedSession?.paymentMethod || '';
          if (rawStatus === 'Completed' && (!rawMethod || rawMethod === 'Card / Waiter Settled' || rawMethod === 'Not Specified')) {
            return 'Cash';
          }
          return rawMethod || 'Not Specified';
        })(),
        notes: String(ord.customerNote || ord.note || '').trim(),
      };
    });
    setOrdersList((prev) => {
      const liveIds = new Set(mapped.map((m) => m.id));
      const mockOnly = prev.filter((p) => !liveIds.has(p.id) && p.id.startsWith('ORD-82'));
      return [...mapped, ...mockOnly];
    });
    setSelectedOrder((prev) => {
      if (!prev) return null;
      const updated = mapped.find((m) => m.id === prev.id);
      return updated ? { ...prev, ...updated } : prev;
    });
  }, [storeOrders, bookings, payments, sessions]);

  // -----------------------------------------------------------
  // 5 STATUS CARDS METRICS (Real-time from ordersList)
  // -----------------------------------------------------------
  const statusCards = useMemo(() => [
    {
      key: 'All',
      label: 'All Orders',
      count: ordersList.length,
      icon: Layers,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#5B1123]',
      border: 'border-[#F5D8DE]'
    },
    {
      key: 'Confirmed',
      label: 'Confirmed',
      count: ordersList.filter((o) => o.status === 'Confirmed').length,
      icon: CheckCircle2,
      bg: 'bg-[#DCFCE7]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      key: 'Preparing',
      label: 'Preparing',
      count: ordersList.filter((o) => o.status === 'Preparing').length,
      icon: ChefHat,
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    },
    {
      key: 'Ready',
      label: 'Ready',
      count: ordersList.filter((o) => o.status === 'Ready' || o.status === 'Ready to Serve').length,
      icon: (props) => (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
          <path d="M12 4v2" />
          <path d="M4 18h16a1 1 0 0 0 1-1v-1a8 8 0 0 0-8-8 8 8 0 0 0-8 8v1a1 1 0 0 0 1 1Z" />
          <path d="M4 18v2" />
          <path d="M20 18v2" />
        </svg>
      ),
      bg: 'bg-[#F3E8FF]',
      text: 'text-[#9333EA]',
      border: 'border-[#E9D5FF]'
    },
    {
      key: 'Served',
      label: 'Served',
      count: ordersList.filter((o) => o.status === 'Served').length,
      icon: CheckCheck,
      bg: 'bg-[#D1FAE5]',
      text: 'text-[#059669]',
      border: 'border-[#A7F3D0]'
    }
  ], [ordersList]);

  // -----------------------------------------------------------
  // SORTING & FILTERING LOGIC
  // -----------------------------------------------------------
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredOrders = useMemo(() => {
    let result = ordersList.filter(order => {
      // 1. Status Filter from Cards
      if (selectedStatusFilter !== 'All') {
        if (selectedStatusFilter === 'Ready') {
          if (order.status !== 'Ready' && order.status !== 'Ready to Serve') return false;
        } else if (order.status !== selectedStatusFilter) {
          return false;
        }
      }
      // 2. Dropdown Status Filter
      if (orderStatusDropdown !== 'All') {
        if (orderStatusDropdown === 'Ready') {
          if (order.status !== 'Ready' && order.status !== 'Ready to Serve') return false;
        } else if (orderStatusDropdown === 'Cancelled') {
          if (order.status !== 'Cancel' && order.status !== 'Cancelled') return false;
        } else if (orderStatusDropdown === 'Accepted') {
          if (order.status !== 'Accept' && order.status !== 'Accepted' && order.status !== 'Confirmed') return false;
        } else if (orderStatusDropdown === 'Completed') {
          if (order.status !== 'Completed') return false;
        } else if (order.status !== orderStatusDropdown) {
          return false;
        }
      }
      // 3. Priority Filter
      if (priorityFilter !== 'All' && computeOrderWaitingPriority(order, priorityNowTick, bookings, storeOrders) !== priorityFilter) {
        return false;
      }
      // 4. Station Filter
      if (stationFilter !== 'All' && order.station !== stationFilter) {
        return false;
      }
      // 5. Order Type Filter
      if (orderTypeFilter !== 'All' && order.orderType !== orderTypeFilter) {
        return false;
      }
      // 6. Order Source Filter
      if (orderSourceFilter !== 'All' && order.orderSource !== orderSourceFilter) {
        return false;
      }
      // 7. Payment Status Filter
      if (paymentStatusFilter !== 'All' && order.paymentStatus !== paymentStatusFilter) {
        return false;
      }
      // 8. Search Term
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchId = order.id.toLowerCase().includes(term);
        const matchCustomer = order.customer.toLowerCase().includes(term);
        const matchTable = order.table.toLowerCase().includes(term);
        const matchPhone = order.phone?.toLowerCase().includes(term);
        const matchStation = order.station?.toLowerCase().includes(term);
        const matchDishes = order.itemsSummary?.toLowerCase().includes(term);
        if (!matchId && !matchCustomer && !matchTable && !matchPhone && !matchStation && !matchDishes) {
          return false;
        }
      }
      return true;
    });

    if (sortField) {
      result = [...result].sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];

        if (sortField === 'amount' || sortField === 'itemsCount') {
          return sortDirection === 'asc' ? (valA || 0) - (valB || 0) : (valB || 0) - (valA || 0);
        }

        if (sortField === 'priority') {
          const priorityWeights = { Urgent: 4, High: 3, Medium: 2, Normal: 1 };
          valA = priorityWeights[valA] || 0;
          valB = priorityWeights[valB] || 0;
          return sortDirection === 'asc' ? valA - valB : valB - valA;
        }

        const strA = String(valA || '').toLowerCase();
        const strB = String(valB || '').toLowerCase();
        return sortDirection === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
      });
    }

    return result;
  }, [ordersList, selectedStatusFilter, orderStatusDropdown, priorityFilter, stationFilter, orderTypeFilter, orderSourceFilter, paymentStatusFilter, searchTerm, sortField, sortDirection]);

  // Priority Badge Helper matching reference
  const renderPriorityBadge = (priority = 'Normal') => {
    switch (priority) {
      case 'Urgent':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]">
            Urgent
          </span>
        );
      case 'High':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FFEDD5] text-[#C2410C] border border-[#FED7AA]">
            High
          </span>
        );
      case 'Medium':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
            Medium
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]">
            Normal
          </span>
        );
    }
  };

  // Status Badge Helper matching Image 1
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'Pending':
      case 'Placed':
      case 'New':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7]"></span>
            <span>Pending</span>
          </span>
        );
      case 'Accept':
      case 'Accepted':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0369A1]"></span>
            <span>{status}</span>
          </span>
        );
      case 'Confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
            <span>Confirmed</span>
          </span>
        );
      case 'Preparing':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
            <span>Preparing</span>
          </span>
        );
      case 'Ready':
      case 'Ready to Serve':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#9333EA] border border-[#E9D5FF]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9333EA]"></span>
            <span>Ready</span>
          </span>
        );
      case 'Served':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>
            <span>Served</span>
          </span>
        );
      case 'Delayed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
            <span>Delayed</span>
          </span>
        );
      case 'On Hold':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
            <span>On Hold</span>
          </span>
        );
      case 'Cancel':
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
            <span>{status}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FDF2F4] text-[#5B1123] border border-[#EFE6DE]">
            <span>{status}</span>
          </span>
        );
    }
  };

  const handleViewOrder = (order) => {
    setSelectedOrder(order);
    setDetailsModalOpen(true);
  };

  const updateOrderStatus = (orderId, newStatus) => {
    setOrdersList(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder(prev => ({ ...prev, status: newStatus }));
    }
  };

  const updatePaymentStatus = (orderId, newPaymentStatus) => {
    setOrdersList(prev => prev.map(o => o.id === orderId ? { ...o, paymentStatus: newPaymentStatus } : o));
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder(prev => ({ ...prev, paymentStatus: newPaymentStatus }));
    }
  };

  const updatePaymentMethod = (orderId, newPaymentMethod) => {
    setOrdersList(prev => prev.map(o => o.id === orderId ? { ...o, paymentMethod: newPaymentMethod } : o));
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder(prev => ({ ...prev, paymentMethod: newPaymentMethod }));
    }
  };

  const renderPaymentStatusBadge = (paymentStatus = 'Pending') => {
    switch (paymentStatus) {
      case 'Paid':
        return (
          <span className="px-2.5 py-1 rounded-md bg-[#EDFDF4] text-[#10B981] font-bold text-[10px] border border-[#A7F3D0]">
            Paid
          </span>
        );
      case 'Pending':
        return (
          <span className="px-2.5 py-1 rounded-md bg-[#FEF3C7] text-[#D97706] font-bold text-[10px] border border-[#FDE68A]">
            Pending
          </span>
        );
      case 'Unpaid':
      case 'Failed':
        return (
          <span className="px-2.5 py-1 rounded-md bg-[#FEE2E2] text-[#DC2626] font-bold text-[10px] border border-[#FECACA]">
            {paymentStatus}
          </span>
        );
      case 'Refunded':
        return (
          <span className="px-2.5 py-1 rounded-md bg-[#E0F2FE] text-[#0284C7] font-bold text-[10px] border border-[#BAE6FD]">
            Refunded
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-md bg-[#F3F4F6] text-[#6C5A59] font-bold text-[10px] border border-[#E5E7EB]">
            {paymentStatus}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken">
      
      {/* 
        ========================================================
        1. PAGE HEADER
        - "Order Management"
        - "Manage incoming orders, track preparation and monitor order progress."
        ========================================================
      */}
      <div className="pt-1">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
          Order Management
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#6C5A59] mt-1">
          Manage incoming orders, track preparation and monitor order progress.
        </p>
      </div>

      {/* 
        ========================================================
        2. TOP 5 METRIC / STATUS FILTER CARDS
        ========================================================
      */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-4">
        {statusCards.map((card) => {
          const Icon = card.icon;
          const isSelected = selectedStatusFilter === card.key;

          return (
            <div
              key={card.key}
              onClick={() => setSelectedStatusFilter(card.key)}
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
        3. UNIFIED TABLE & FILTERS CONTAINER (MATCHING REFERENCE IMAGE 1 & TABLE SECTIONS)
        - Single unified white card enclosing:
          1. Top Search & Filter Bar
          2. Table with 8 Columns matching reference format
          3. Bottom Pagination Bar
        ========================================================
      */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-xs overflow-visible">
        
        {/* Top: Search & Filter Controls Area inside the card */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 w-full">
          
          {/* Left: Search Input (takes all remaining space with flex-1, removing unnecessary gap) */}
          <div className="relative w-full sm:flex-1 sm:min-w-[240px]">
            <Search className="w-4 h-4 text-[#A99B9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Order ID, Customer, Table or Phone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] placeholder-[#A99B9A] focus:outline-none focus:border-[#5B1123]/50 focus:ring-1 focus:ring-[#5B1123]/30 transition-all font-medium shadow-2xs"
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

          {/* Right: Three Separate Filter Buttons (Priority, Station, Status) + Reset */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 w-full sm:w-auto sm:shrink-0">
            
            {/* 1. Priority Filter Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'priority' ? null : 'priority')}
                className={`w-full sm:w-auto flex items-center justify-between gap-2.5 px-4 py-2.5 sm:min-w-[130px] rounded-2xl border text-xs font-semibold transition-colors cursor-pointer select-none bg-white shadow-2xs ${
                  priorityFilter !== 'All' 
                    ? 'border-[#5B1123] text-[#5B1123] font-bold bg-[#FDF2F4]' 
                    : 'border-[#EFE6DE] text-[#33151C] hover:border-[#5B1123]/30'
                }`}
              >
                <span>{priorityFilter === 'All' ? 'Priority' : priorityFilter}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6C5A59] shrink-0" />
              </button>
              {openDropdown === 'priority' && (
                <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-40 bg-white border border-[#EFE6DE] rounded-xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                  {['All', 'Urgent', 'High', 'Medium', 'Normal'].map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => { setPriorityFilter(p); setOpenDropdown(null); }}
                      className="w-full text-left px-3.5 py-1.5 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium"
                    >
                      {p === 'All' ? 'All Priorities' : p}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Station Filter Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'station' ? null : 'station')}
                className={`w-full sm:w-auto flex items-center justify-between gap-2.5 px-4 py-2.5 sm:min-w-[145px] rounded-2xl border text-xs font-semibold transition-colors cursor-pointer select-none bg-white shadow-2xs ${
                  stationFilter !== 'All' 
                    ? 'border-[#5B1123] text-[#5B1123] font-bold bg-[#FDF2F4]' 
                    : 'border-[#EFE6DE] text-[#33151C] hover:border-[#5B1123]/30'
                }`}
              >
                <span>{stationFilter === 'All' ? 'Station' : stationFilter}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6C5A59] shrink-0" />
              </button>
              {openDropdown === 'station' && (
                <div className="absolute right-0 top-full mt-1.5 w-48 bg-white border border-[#EFE6DE] rounded-xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                  {['All', 'Main Course', 'Grill Station', 'Pizza Station', 'Pasta & Sauté', 'Dessert Station', 'Beverage Station'].map(stn => (
                    <button
                      key={stn}
                      type="button"
                      onClick={() => { setStationFilter(stn); setOpenDropdown(null); }}
                      className="w-full text-left px-3.5 py-1.5 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium"
                    >
                      {stn === 'All' ? 'All Stations' : stn}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Status Filter Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'status' ? null : 'status')}
                className={`w-full sm:w-auto flex items-center justify-between gap-2.5 px-4 py-2.5 sm:min-w-[130px] rounded-2xl border text-xs font-semibold transition-colors cursor-pointer select-none bg-white shadow-2xs ${
                  orderStatusDropdown !== 'All' 
                    ? 'border-[#5B1123] text-[#5B1123] font-bold bg-[#FDF2F4]' 
                    : 'border-[#EFE6DE] text-[#33151C] hover:border-[#5B1123]/30'
                }`}
              >
                <span>{orderStatusDropdown === 'All' ? 'Status' : orderStatusDropdown}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6C5A59] shrink-0" />
              </button>
              {openDropdown === 'status' && (
                <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-44 bg-white border border-[#EFE6DE] rounded-xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                  {['All', 'Pending', 'Accepted', 'Preparing', 'Ready', 'Served', 'On Hold', 'Cancelled', 'Completed'].map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => { setOrderStatusDropdown(st); setOpenDropdown(null); }}
                      className={`w-full text-left px-3.5 py-1.5 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer ${
                        orderStatusDropdown === st ? 'bg-[#FDF2F4] text-[#5B1123] font-bold' : ''
                      }`}
                    >
                      {st === 'All' ? 'All Orders' : st}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Reset Button */}
            <button
              type="button"
              onClick={() => {
                setSelectedStatusFilter('All');
                setPriorityFilter('All');
                setStationFilter('All');
                setOrderStatusDropdown('All');
                setOrderTypeFilter('All');
                setOrderSourceFilter('All');
                setPaymentStatusFilter('All');
                setSearchTerm('');
              }}
              title="Reset Filters"
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] hover:text-[#5B1123] transition-colors cursor-pointer shadow-2xs shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>Reset</span>
            </button>

          </div>

        </div>

        {/* Table Area inside the Unified Card */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[980px]">
            
            {/* Table Header Row matching Reference Image 1 exactly */}
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#F5D8DE] text-xs font-bold select-none">
                {/* 1. Order ID */}
                <th className="py-3.5 px-4 whitespace-nowrap text-left">
                  <div onClick={() => handleSort('id')} className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity">
                    <span>Order ID</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 2. Order Time */}
                <th className="py-3.5 px-4 whitespace-nowrap text-left">
                  <div onClick={() => handleSort('orderTime')} className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity">
                    <span>Order Time</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 3. Table */}
                <th className="py-3.5 px-4 whitespace-nowrap text-left">
                  <div onClick={() => handleSort('table')} className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity">
                    <span>Table</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 4. Priority */}
                <th className="py-3.5 px-4 whitespace-nowrap text-left">
                  <div onClick={() => handleSort('priority')} className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity">
                    <span>Priority</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 5. Station */}
                <th className="py-3.5 px-4 whitespace-nowrap text-left">
                  <div onClick={() => handleSort('station')} className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity">
                    <span>Station</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 6. Customer / Dishes */}
                <th className="py-3.5 px-4 whitespace-nowrap text-left min-w-[190px]">
                  <div onClick={() => handleSort('customer')} className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity">
                    <span>Customer / Dishes</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 7. Items */}
                <th className="py-3.5 px-4 whitespace-nowrap text-left">
                  <div onClick={() => handleSort('itemsCount')} className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity">
                    <span>Items</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 8. Total Amount */}
                <th className="py-3.5 px-4 whitespace-nowrap text-left">
                  <div onClick={() => handleSort('amount')} className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity">
                    <span>Total Amount</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 9. Status (No sort icon in reference) */}
                <th className="py-3.5 px-4 whitespace-nowrap text-left">
                  <span>Status</span>
                </th>

                {/* 10. Action (No sort icon in reference) */}
                <th className="py-3.5 px-4 text-center whitespace-nowrap">
                  <span>Action</span>
                </th>
              </tr>
            </thead>

            {/* Table Body Rows */}
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs bg-white">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
                  <tr 
                    key={order.id} 
                    className="hover:bg-[#FAF4F0]/40 transition-colors"
                  >
                    {/* 1. Order ID */}
                    <td className="py-4 px-4 font-bold text-[#5B1123] whitespace-nowrap">
                      {order.id}
                    </td>

                    {/* 2. Order Time */}
                    <td className="py-4 px-4 font-medium text-[#6C5A59] whitespace-nowrap">
                      {order.orderTime}
                    </td>

                    {/* 3. Table Pill */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="inline-block px-3 py-1 rounded-md bg-[#FDF2F4] text-[#5B1123] font-semibold text-xs border border-[#F5D8DE]">
                        {order.table}
                      </span>
                    </td>

                    {/* 4. Priority */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      {renderPriorityBadge(computeOrderWaitingPriority(order, priorityNowTick, bookings, storeOrders))}
                    </td>

                    {/* 5. Station */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-[#FAF5F0] text-[#541525] border border-[#EFE5DE]">
                        {order.station}
                      </span>
                    </td>

                    {/* 6. Customer / Dishes */}
                    <td className="py-4 px-4 min-w-[190px]">
                      <div className="font-bold text-[#33151C] leading-tight truncate max-w-[210px]" title={order.customer}>{order.customer}</div>
                      <div className="text-[11px] text-[#7A6E71] truncate max-w-[210px] mt-0.5 font-normal" title={order.itemsSummary}>
                        {order.itemsSummary}
                      </div>
                    </td>

                    {/* 7. Items */}
                    <td className="py-4 px-4 font-medium text-[#6C5A59] whitespace-nowrap">
                      {order.itemsCount} Items
                    </td>

                    {/* 8. Total Amount */}
                    <td className="py-4 px-4 font-bold text-[#33151C] whitespace-nowrap">
                      ₹{order.amount.toLocaleString()}
                    </td>

                    {/* 9. Status Pill */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      {renderStatusBadge(order.status)}
                    </td>

                    {/* 10. Actions: View Button */}
                    <td className="py-4 px-4 text-center whitespace-nowrap">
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
                  <td colSpan={10} className="py-12 text-center text-[#6C5A59] text-xs">
                    No orders match your current filter criteria.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

        {/* 
          ========================================================
          5. PAGINATION BAR (MATCHING IMAGE 1)
          - "Showing 1 - 8 of 148 orders"
          - < 1 2 3 4 5 ... 19 >
          ========================================================
        */}
        <div className="p-4 border-t border-[#EFE6DE] flex flex-wrap items-center justify-end gap-4 text-xs select-none">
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
        6. VIEW ORDER DETAILS MODAL
        ========================================================
      */}
      {detailsModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="bg-[#5B1123] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div>
                <span className="text-[11px] font-medium text-white/80">Order Details</span>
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
            <div className="p-6 space-y-5 text-xs text-[#33151C] overflow-y-auto">
              
              {/* Order Meta Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <div>
                  <span className="text-[10px] text-[#6C5A59] font-medium block">Table</span>
                  <span className="font-bold text-sm text-[#5B1123]">{selectedOrder.table}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#6C5A59] font-medium block">Priority</span>
                  <div className="mt-0.5">{renderPriorityBadge(computeOrderWaitingPriority(selectedOrder, priorityNowTick, bookings, storeOrders))}</div>
                </div>
                <div>
                  <span className="text-[10px] text-[#6C5A59] font-medium block">Station</span>
                  <span className="font-semibold text-xs text-[#33151C]">{selectedOrder.station || 'Main Course'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#6C5A59] font-medium block">Order Time</span>
                  <span className="font-semibold text-xs text-[#33151C]">{selectedOrder.orderTime}</span>
                </div>
              </div>

              {/* Customer Details */}
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-[#6C5A59] uppercase tracking-wider">Customer Details</span>
                <div className="p-3 rounded-xl border border-[#EFE6DE] bg-white flex items-center justify-between">
                  <div>
                    <p className="font-bold text-xs text-[#33151C]">{selectedOrder.customer}</p>
                    <p className="text-[11px] text-[#6C5A59]">{selectedOrder.phone}</p>
                  </div>
                  {renderPaymentStatusBadge(selectedOrder.paymentStatus)}
                </div>
              </div>

              {/* Payment Status & Payment Method */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-[#6C5A59] uppercase tracking-wider">Payment Details</span>
                <div className="p-3.5 rounded-2xl border border-[#EFE6DE] bg-[#FAF4F0]/60 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] text-[#6C5A59] font-medium block mb-1">Payment Status</span>
                      {renderPaymentStatusBadge(selectedOrder.paymentStatus)}
                    </div>
                    <div>
                      <span className="text-[10px] text-[#6C5A59] font-medium block mb-1">Payment Method</span>
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white text-[#33151C] font-bold text-[10px] border border-[#EFE6DE]">
                        {selectedOrder.paymentMethod || 'Not Specified'}
                      </span>
                    </div>
                  </div>

                </div>
              </div>

              {/* Items Breakdown */}
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-[#6C5A59] uppercase tracking-wider">Ordered Items</span>
                <div className="rounded-xl border border-[#EFE6DE] divide-y divide-[#EFE6DE] overflow-hidden bg-white">
                  <div className="max-h-[136px] overflow-y-auto divide-y divide-[#EFE6DE]">
                    {selectedOrder.items?.map((item, i) => {
                      const isDishCancelled = String(item.status || '').toLowerCase() === 'cancelled';
                      return (
                        <div key={i} className={`p-3 flex items-center justify-between gap-2 ${isDishCancelled ? 'bg-[#FEF2F2]/60' : ''}`}>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="w-5 h-5 rounded-md bg-[#FAF4F0] text-[#5B1123] font-bold text-xs flex items-center justify-center shrink-0">
                                {item.qty}x
                              </span>
                              <span className={`font-semibold text-xs ${isDishCancelled ? 'line-through text-[#9CA3AF]' : 'text-[#33151C]'}`}>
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
                          <span className={`font-bold text-xs shrink-0 ${isDishCancelled ? 'line-through text-[#9CA3AF]' : 'text-[#33151C]'}`}>
                            ₹{isDishCancelled ? 0 : item.price * item.qty}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="p-3 bg-[#FAF4F0] flex items-center justify-between font-bold text-sm">
                    <span>Total Amount</span>
                    <span className="text-[#5B1123]">₹{selectedOrder.amount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {selectedOrder.notes && (
                <div className="p-3 rounded-xl bg-[#FFF8EB] border border-[#FDE68A] text-xs text-[#92400E]">
                  <span className="font-bold uppercase tracking-wider text-[10px] block mb-0.5 text-[#B45309]">Customer Note</span>
                  <span className="font-medium">{selectedOrder.notes}</span>
                </div>
              )}

              {/* Update Status Actions */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-bold text-[#6C5A59] uppercase tracking-wider">Update Order Status</span>
                <div className="grid grid-cols-4 gap-2">
                  {['Accept', 'Confirmed', 'Preparing', 'Ready', 'Served', 'On Hold', 'Cancel'].map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateOrderStatus(selectedOrder.id, st)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer text-center ${
                        selectedOrder.status === st
                          ? 'bg-[#5B1123] text-white shadow-xs'
                          : 'bg-[#FAF4F0] hover:bg-[#FDF2F4] text-[#33151C] border border-[#EFE6DE]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-[#FAF4F0] border-t border-[#EFE6DE] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-gray-50 transition-colors cursor-pointer"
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

export default OrderManagementAdmin;

