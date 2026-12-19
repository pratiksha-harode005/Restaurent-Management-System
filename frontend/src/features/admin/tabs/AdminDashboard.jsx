import React, { useState, useMemo, useEffect } from 'react';
import { useAppStore } from '../../../store/store';
import { toIsoDateKey } from '../../../components/common/DateRangeFilter';
import {
  INITIAL_INVENTORY_ITEMS,
  INITIAL_STOCK_ISSUES,
  sortInventoryNewestFirst
} from '../../manager/tabs/ManagerStockIssuesTab';
import { buildDailySalesReports } from './SalesReportsAdmin';
import { 
  Receipt,
  Calendar,
  DollarSign, 
  Armchair, 
  Plus,
  ChevronDown, 
  ChevronRight, 
  BookOpen,
  CalendarDays,
  UtensilsCrossed,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Box,
  Bell,
  ArrowRight,
  Table as TableIcon
} from 'lucide-react';

export const AdminDashboard = ({ onNavigateTab, isManagerPortal = false }) => {
  const {
    orders = [],
    tables = [],
    bookings = [],
    payments = [],
    refreshOrders,
    refreshPayments,
    refreshBookings,
    placeOrder,
    submitWaiterOrder,
    addBooking
  } = useAppStore();

  const [liveRefreshTick, setLiveRefreshTick] = useState(0);

  useEffect(() => {
    refreshOrders?.();
    refreshPayments?.();
    refreshBookings?.();

    const bump = () => setLiveRefreshTick((t) => t + 1);
    window.addEventListener('storage', bump);
    window.addEventListener('lunar-manager-stock-updated', bump);
    window.addEventListener('lunar-kitchen-stock-issues-updated', bump);
    window.addEventListener('lunar-manager-stock-resolved', bump);
    window.addEventListener('lunar-waiter-assignments-updated', bump);
    window.addEventListener('lunar-food-items-updated', bump);
    return () => {
      window.removeEventListener('storage', bump);
      window.removeEventListener('lunar-manager-stock-updated', bump);
      window.removeEventListener('lunar-kitchen-stock-issues-updated', bump);
      window.removeEventListener('lunar-manager-stock-resolved', bump);
      window.removeEventListener('lunar-waiter-assignments-updated', bump);
      window.removeEventListener('lunar-food-items-updated', bump);
    };
  }, []);

  const managerStats = useMemo(() => {
    let stockList = INITIAL_INVENTORY_ITEMS;
    try {
      const savedStock = localStorage.getItem('lunar_manager_stock_items_v2');
      if (savedStock) {
        const parsedStock = JSON.parse(savedStock);
        if (Array.isArray(parsedStock)) {
          stockList = parsedStock;
        }
      }
    } catch {
      // Keep initial fallback if storage is unavailable
    }

    const lowStockCount = stockList.filter(
      (item) => Number(item.availableQty) < Number(item.minStock)
    ).length;

    const pendingReservationsCount = (bookings || []).filter(
      (b) => String(b.status || '').toLowerCase() === 'pending'
    ).length;

    return { lowStockCount, pendingReservationsCount };
  }, [bookings, liveRefreshTick]);

  const liveStockAndIssues = useMemo(() => {
    // Merge lunar_manager_stock_items_v2 with any newly reported kitchen issues so Dashboard
    // displays the exact same latest Ingredient Stock entries (newest first).
    let stockList = INITIAL_INVENTORY_ITEMS;
    try {
      const savedStock = localStorage.getItem('lunar_manager_stock_items_v2');
      if (savedStock) {
        const parsed = JSON.parse(savedStock);
        if (Array.isArray(parsed) && parsed.length > 0) stockList = parsed;
      }
      const reported = JSON.parse(localStorage.getItem('lunar_kitchen_reported_issues_v1') || '[]');
      if (Array.isArray(reported) && reported.length > 0) {
        const reportedById = new Map(reported.filter((iss) => iss?.id).map((iss) => [iss.id, iss]));
        const withBackfilledDates = stockList.map((item) => {
          if (!item?.createdAt && item?.reportedIssueId && reportedById.has(item.reportedIssueId)) {
            const matched = reportedById.get(item.reportedIssueId);
            return matched?.createdAt ? { ...item, createdAt: matched.createdAt } : item;
          }
          return item;
        });
        const existingIds = new Set(withBackfilledDates.map((item) => item.reportedIssueId).filter(Boolean));
        const missingRows = reported
          .filter((iss) => iss?.id && !existingIds.has(iss.id))
          .map((iss) => ({
            id: `ING-${iss.id}`,
            name: iss.ingredient || 'Custom Ingredient',
            category: 'Other',
            availableQty: parseFloat(iss.currentStock) || 0,
            minStock: parseFloat(iss.requiredQty) || 0,
            unit: 'Kg',
            issueType: iss.issueType || 'Other',
            issueStatus: iss.status || 'Pending',
            createdAt: iss.createdAt || new Date().toISOString(),
            reportedIssueId: iss.id
          }));
        stockList = missingRows.length ? [...missingRows, ...withBackfilledDates] : withBackfilledDates;
      }
    } catch {
      // fallback
    }

    const sortedStock = sortInventoryNewestFirst(stockList);
    const items = [];

    // Show the top latest Ingredient Stock entries (exact same order as Ingredient Stock table)
    sortedStock.slice(0, 3).forEach((st) => {
      const qty = Number(st.availableQty) || 0;
      const minQty = Number(st.minStock) || 0;
      const issueStatus = String(st.issueStatus || st.status || '').trim();
      const isResolved = issueStatus.toLowerCase() === 'resolved';
      const isPending = issueStatus.toLowerCase() === 'pending';
      const isLow = qty < minQty;
      const issueLabel = st.issueType || (qty <= 0 ? 'Out of Stock' : isLow ? 'Low Stock' : 'Stock Update');

      const badge = isResolved
        ? 'Resolved'
        : isPending
        ? 'Pending'
        : qty <= 0
        ? 'Out'
        : isLow
        ? 'Low'
        : 'Info';

      const badgeClass = isResolved
        ? 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]'
        : isPending || qty <= 0
        ? 'bg-[#FEE2E2] text-[#E11D48] border-[#FECDD3]'
        : isLow
        ? 'bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]'
        : 'bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]';

      items.push({
        id: `stock-${st.id}`,
        title: `${st.name} – ${issueLabel}`,
        time: `Avail: ${qty.toFixed(1)} ${st.unit || 'Kg'} • Req: ${minQty.toFixed(1)} ${st.unit || 'Kg'} • ${st.category || 'Other'}`,
        badge,
        badgeClass,
        type: isResolved ? 'info' : isPending || qty <= 0 ? 'critical' : isLow ? 'alert' : 'info'
      });
    });

    return items;
  }, [liveRefreshTick]);

  const [revenueRange, setRevenueRange] = useState('7days');
  const [revenueDropdownOpen, setRevenueDropdownOpen] = useState(false);

  // Quick Action Modal States
  const [createOrderModalOpen, setCreateOrderModalOpen] = useState(false);
  const [quickBookingDropdownOpen, setQuickBookingDropdownOpen] = useState(false);
  const [addReservationModalOpen, setAddReservationModalOpen] = useState(false);
  const [quickResTableOpen, setQuickResTableOpen] = useState(false);
  const [addFoodItemModalOpen, setAddFoodItemModalOpen] = useState(false);
  const [addTableModalOpen, setAddTableModalOpen] = useState(false);
  const [assignTableModalOpen, setAssignTableModalOpen] = useState(false);
  const [assignTableForm, setAssignTableForm] = useState({
    guestName: '',
    guestsCount: '2',
    tableNo: 'T02',
    waiter: 'Rahul Mehta',
    notes: ''
  });

  // Helper to generate unique order ID matching exact POS format (e.g. ORD-T02-0443)
  const generateOrderId = (table = 'T01', timeStr = '') => {
    let cleanTime = '1200';
    if (timeStr) {
      const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (match) {
        let h = parseInt(match[1], 10);
        const m = match[2];
        const ampm = match[3] ? match[3].toUpperCase() : '';
        if (ampm === 'PM' && h < 12) h += 12;
        if (ampm === 'AM' && h === 12) h = 0;
        cleanTime = `${String(h).padStart(2, '0')}${m}`;
      } else {
        cleanTime = timeStr.replace(/\D/g, '').slice(0, 4) || '1200';
      }
    } else {
      const now = new Date();
      cleanTime = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    }
    const cleanTable = table ? table.toUpperCase().replace(/^TABLE\s*/i, '') : 'T01';
    return `ORD-${cleanTable}-${cleanTime}`;
  };

  // Form States for Quick Actions
  const [quickOrderForm, setQuickOrderForm] = useState({
    bookingId: '',
    existingOrderId: '',
    orderId: 'ORD-T01-0443',
    table: 'T01',
    orderType: 'Waiter Added',
    customerName: '',
    items: '',
    customization: '',
    orderTime: '04:43 PM',
    priority: 'Normal',
    station: 'Main Kitchen',
    amount: ''
  });

  const normalizeQuickTable = (tbl) => {
    const clean = String(tbl || '').replace(/^Table\s*/i, '').trim().toUpperCase();
    return clean || 'T01';
  };

  const findBookingByCode = (code) => {
    const clean = String(code || '').replace(/^#/, '').trim().toUpperCase();
    if (!clean) return null;
    return (bookings || []).find((b) => {
      const idMatch = String(b.id || '').replace(/^#/, '').trim().toUpperCase() === clean;
      const refMatch = String(b.bookingRef || '').replace(/^#/, '').trim().toUpperCase() === clean;
      return idMatch || refMatch;
    }) || null;
  };

  const findActiveOrderForBookingOrTable = (matchedBooking, tableCode) => {
    const activeOrders = (orders || []).filter(
      (o) => !['completed', 'cancelled', 'rejected'].includes(String(o.status || '').toLowerCase())
    );
    if (matchedBooking) {
      const byBooking = activeOrders.find(
        (o) =>
          (o.reservationId && String(o.reservationId) === String(matchedBooking.id)) ||
          (matchedBooking.bookingRef && o.reservationId && String(o.reservationId) === String(matchedBooking.bookingRef))
      );
      if (byBooking) return byBooking;
    }
    const cleanTbl = normalizeQuickTable(tableCode);
    return activeOrders.find((o) => normalizeQuickTable(o.tableNumber || o.table) === cleanTbl) || null;
  };

  const handleQuickBookingIdChange = (rawVal) => {
    const matched = findBookingByCode(rawVal);
    if (!matched) {
      setQuickOrderForm((prev) => ({
        ...prev,
        bookingId: rawVal,
        existingOrderId: ''
      }));
      return;
    }
    const resolvedTable = normalizeQuickTable(matched.table || matched.tableNo || 'T01');
    const activeExisting = findActiveOrderForBookingOrTable(matched, resolvedTable);
    const now = new Date();
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setQuickOrderForm((prev) => ({
      ...prev,
      bookingId: rawVal,
      table: resolvedTable,
      customerName: matched.customerName || prev.customerName,
      existingOrderId: activeExisting?.id || '',
      orderId: activeExisting?.id || generateOrderId(resolvedTable, formattedTime)
    }));
  };
  // Helper to generate next Reservation ID matching reference (e.g. RES-014)
  const generateReservationId = (existingList = []) => {
    const currentMax = existingList.reduce((max, item) => {
      const match = (item.id || '').match(/RES-(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        return (num < 1000 && num > max) ? num : max;
      }
      return max;
    }, 13);
    const nextNum = currentMax + 1;
    return `RES-${String(nextNum).padStart(3, '0')}`;
  };

  const [quickReservationForm, setQuickReservationForm] = useState({
    id: 'RES-014',
    customerName: '',
    contactNumber: '',
    date: '16 Nov 2026',
    time: '07:30 PM',
    durationMinutes: '2 Hours',
    guests: '2',
    diningType: 'Indoor',
    tableNo: 'T01',
    specialRequest: ''
  });
  const [quickFoodForm, setQuickFoodForm] = useState({
    name: '',
    category: 'Main Course',
    foodType: 'Veg',
    price: '',
    prepTime: '15 min',
    station: 'Main Kitchen',
    availability: 'Available'
  });
  const [quickTableForm, setQuickTableForm] = useState({ tableNo: 'T17', capacity: '4', section: 'Main Hall' });

  // Live Recent Orders derived from store orders
  const recentOrdersList = useMemo(() => {
    const sorted = [...(orders || [])].sort(
      (a, b) => new Date(b.createdAt || b.updatedAt || 0).getTime() - new Date(a.createdAt || a.updatedAt || 0).getTime()
    );
    return sorted.slice(0, 5).map((ord) => {
      const itemsArr = Array.isArray(ord.items) ? ord.items : [];
      const itemsText = itemsArr.map((it) => it.name).filter(Boolean).join(', ') || 'Order Items';
      const amt = Number(ord.totalAmount) || itemsArr.reduce((s, it) => s + ((Number(it.price) || 0) * (Number(it.qty) || 1)), 0);
      return {
        id: ord.id,
        table: ord.tableNumber || 'T01',
        items: itemsText,
        amount: Math.round(amt).toLocaleString('en-IN'),
        status: ord.status === 'Placed' ? 'Pending' : (ord.status || 'Pending')
      };
    });
  }, [orders]);

  // Handler to create/update quick order from Admin/Manager Dashboard (synced across all portals)
  const handleCreateQuickOrder = async (e) => {
    e.preventDefault();
    if (!quickOrderForm.customerName.trim() || !quickOrderForm.items.trim()) {
      alert('Please fill in Customer Name and Ordered Items.');
      return;
    }

    const matchedBooking = findBookingByCode(quickOrderForm.bookingId);
    const resolvedTable = normalizeQuickTable(
      matchedBooking?.table || matchedBooking?.tableNo || quickOrderForm.table || 'T01'
    );
    const existingOrder =
      (quickOrderForm.existingOrderId &&
        (orders || []).find((o) => String(o.id) === String(quickOrderForm.existingOrderId))) ||
      findActiveOrderForBookingOrTable(matchedBooking, resolvedTable);

    const itemNames = quickOrderForm.items
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const totalInputAmount = quickOrderForm.amount ? Math.max(0, Number(quickOrderForm.amount) || 0) : null;
    const perItemBase =
      totalInputAmount !== null && itemNames.length > 0
        ? Math.floor(totalInputAmount / itemNames.length)
        : 350;
    const remainder =
      totalInputAmount !== null && itemNames.length > 0
        ? totalInputAmount - perItemBase * itemNames.length
        : 0;

    const customNote = quickOrderForm.customization.trim();
    const newItems = itemNames.map((name, idx) => ({
      id: `quick-${Date.now()}-${idx}`,
      name,
      price: totalInputAmount !== null ? perItemBase + (idx === 0 ? remainder : 0) : 350,
      qty: 1,
      veg: true,
      category: quickOrderForm.station || 'Main Course',
      customization: customNote
    }));

    const existingItems = Array.isArray(existingOrder?.items)
      ? existingOrder.items.map((it) => ({
          id: it.id,
          name: it.name,
          category: it.category || '',
          price: Number(it.price) || 0,
          qty: Math.max(1, Number(it.qty) || 1),
          veg: it.veg !== false,
          customization: it.customization || it.customizations || '',
          notes: it.notes || ''
        }))
      : [];
    const combinedItems = existingOrder ? [...existingItems, ...newItems] : newItems;

    const targetOrderId = existingOrder?.id || quickOrderForm.orderId || generateOrderId(resolvedTable, quickOrderForm.orderTime);

    let savedOk = false;
    if (submitWaiterOrder) {
      const response = await submitWaiterOrder({
        id: targetOrderId,
        kotId: existingOrder?.kotId || `KOT-${String(targetOrderId).slice(-10)}`,
        sessionId: existingOrder?.sessionId || '',
        tableNumber: existingOrder?.tableNumber || resolvedTable,
        reservationId: existingOrder?.reservationId || matchedBooking?.id || '',
        customerName: quickOrderForm.customerName.trim(),
        priority: quickOrderForm.priority || 'Normal',
        station: quickOrderForm.station || 'Main Kitchen',
        orderCustomization: customNote,
        idempotencyKey: `admin-quick-${targetOrderId}-${Date.now()}`,
        existingOrderId: existingOrder ? existingOrder.id : '',
        items: combinedItems
      });
      savedOk = Boolean(response?.ok);
      if (!savedOk) {
        alert(response?.error || 'Could not save order. Please try again.');
        return;
      }
    } else if (placeOrder) {
      placeOrder({
        sessionId: `SES-${resolvedTable}-${Date.now()}`,
        tableNumber: resolvedTable,
        customerName: quickOrderForm.customerName.trim(),
        placedBy: quickOrderForm.orderType === 'Waiter Added' ? 'Waiter' : `Customer (${quickOrderForm.customerName.trim()})`,
        items: newItems
      });
      savedOk = true;
    }

    if (savedOk) {
      refreshOrders?.();
    }
    setCreateOrderModalOpen(false);

    const now = new Date();
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const nextTable = 'T01';
    setQuickOrderForm({
      bookingId: '',
      existingOrderId: '',
      orderId: generateOrderId(nextTable, formattedTime),
      table: nextTable,
      orderType: 'Waiter Added',
      customerName: '',
      items: '',
      customization: '',
      orderTime: formattedTime,
      priority: 'Normal',
      station: 'Main Kitchen',
      amount: ''
    });

    alert(
      existingOrder
        ? `Dishes added to existing Order ${existingOrder.id} (Table ${resolvedTable}) across all portals!`
        : `Order ${targetOrderId} created for Table ${resolvedTable} across all portals!`
    );
  };

  // Live Upcoming Reservations derived from store bookings
  const upcomingReservationsList = useMemo(() => {
    const active = (bookings || []).filter(
      (b) => !['cancelled', 'completed', 'no show'].includes(String(b.status || '').toLowerCase())
    );
    const sorted = [...active].sort(
      (a, b) => new Date(b.createdAt || b.date || 0).getTime() - new Date(a.createdAt || a.date || 0).getTime()
    );
    return sorted.slice(0, 6).map((b) => ({
      id: b.bookingRef || b.id,
      customer: b.customerName || 'Guest',
      dateTime: [b.date, b.time].filter(Boolean).join(', ') || 'Today',
      table: b.tableNo || b.table || 'T01',
      guests: Number(b.guestsCount || parseInt(b.guests, 10) || 2)
    }));
  }, [bookings]);

  // Handler to create new quick reservation from Admin Dashboard
  const handleCreateQuickReservation = async (e) => {
    e.preventDefault();
    const cleanCustomerName = quickReservationForm.customerName.trim();
    const cleanPhone = quickReservationForm.contactNumber.replace(/\D/g, '');
    if (!cleanCustomerName || !/^[A-Za-z]+(?:\s+[A-Za-z]+)*$/.test(cleanCustomerName)) {
      alert('Customer Name must contain only alphabets.');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      alert('Contact Number must be exactly 10 digits.');
      return;
    }

    const cleanGuests = String(quickReservationForm.guests || '').trim();
    const parsedGuests = parseInt(cleanGuests, 10);
    if (!parsedGuests || parsedGuests < 1) {
      alert('No. of Guests must be at least 1.');
      return;
    }
    const rawDur = String(quickReservationForm.durationMinutes || '').trim().toLowerCase();
    const durNum = parseFloat(rawDur.replace(/[^0-9.]/g, ''));
    const parsedDurationMinutes = Number.isFinite(durNum) && durNum > 0
      ? (rawDur.includes('min') || durNum > 12 ? Math.max(15, Math.round(durNum)) : Math.max(15, Math.round(durNum * 60)))
      : 120;

    if (addBooking) {
      await addBooking({
        id: quickReservationForm.id,
        bookingRef: quickReservationForm.id,
        userId: '',
        email: '',
        customerName: cleanCustomerName,
        contactNumber: cleanPhone,
        date: quickReservationForm.date,
        time: quickReservationForm.time,
        durationMinutes: parsedDurationMinutes,
        guests: `${parsedGuests} People`,
        guestsCount: parsedGuests,
        diningPreference: quickReservationForm.diningType,
        tableNo: quickReservationForm.tableNo,
        status: 'Pending',
        paymentStatus: 'Pending',
        paidAmount: 0,
        bookingDepositAmount: 0,
        createdByPortal: isManagerPortal ? 'Manager' : 'Admin',
        specialRequests: quickReservationForm.specialRequest || 'None'
      });
    }
    setAddReservationModalOpen(false);

    const nextId = generateReservationId(upcomingReservationsList);
    setQuickReservationForm({
      id: nextId,
      customerName: '',
      contactNumber: '',
      date: '16 Nov 2026',
      time: '07:30 PM',
      durationMinutes: '2 Hours',
      guests: '2',
      diningType: 'Indoor',
      tableNo: 'T01',
      specialRequest: ''
    });

    alert(`Reservation for ${cleanCustomerName} booked successfully!`);
  };

  // Live Table Status & Top Revenue Metrics
  const liveTableStats = useMemo(() => {
    let savedAssignments = {};
    try {
      const raw = localStorage.getItem('lunar_table_waiter_assignments_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') savedAssignments = parsed;
      }
    } catch {
      // ignore
    }

    const tableMap = new Map();
    (Array.isArray(tables) ? tables : []).forEach((t) => {
      const code = String(t.number || t.id || '').replace(/^Table\s*/i, '').trim().toUpperCase();
      if (!code) return;
      tableMap.set(code, { ...t, code });
    });
    Object.values(savedAssignments).forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      const code = String(entry.number || entry.id || '').replace(/^Table\s*/i, '').trim().toUpperCase();
      if (!code) return;
      const existing = tableMap.get(code) || { number: code, id: code };
      tableMap.set(code, {
        ...existing,
        ...entry,
        code,
        status: entry.status || existing.status || 'Available'
      });
    });

    const baseTables = Array.from(tableMap.values());
    const activeOrderTables = new Set(
      (orders || [])
        .filter((o) => ['placed', 'pending', 'preparing', 'on hold', 'delayed', 'ready', 'served'].includes(String(o.status || '').toLowerCase()))
        .map((o) => String(o.tableNumber || o.table || '').replace(/^Table\s*/i, '').trim().toUpperCase())
        .filter(Boolean)
    );
    const reservedBookingTables = new Set(
      (bookings || [])
        .filter((b) => ['confirmed', 'pending', 'rescheduled'].includes(String(b.status || '').toLowerCase()))
        .map((b) => String(b.tableNo || b.table || '').replace(/^Table\s*/i, '').trim().toUpperCase())
        .filter(Boolean)
    );
    const checkedInBookingTables = new Set(
      (bookings || [])
        .filter((b) => String(b.status || '').toLowerCase() === 'checked-in')
        .map((b) => String(b.tableNo || b.table || '').replace(/^Table\s*/i, '').trim().toUpperCase())
        .filter(Boolean)
    );

    let occupied = 0;
    let reserved = 0;
    let available = 0;
    const tableList = [];
    baseTables.forEach((t) => {
      const code = t.code;
      const rawSt = String(t.status || 'Available').toLowerCase();
      let effectiveStatus = 'Available';
      if (rawSt === 'occupied' || activeOrderTables.has(code) || checkedInBookingTables.has(code)) {
        occupied += 1;
        effectiveStatus = 'Occupied';
      } else if (rawSt === 'reserved' || reservedBookingTables.has(code)) {
        reserved += 1;
        effectiveStatus = 'Reserved';
      } else {
        available += 1;
      }
      tableList.push({ code, effectiveStatus, waiter: t.waiter || '' });
    });

    const total = Math.max(1, baseTables.length);
    const occPct = Math.round((occupied / total) * 100);
    const availPct = Math.round((available / total) * 100);
    const resPct = Math.max(0, 100 - occPct - availPct);
    const C = 238.76;
    const availLen = (availPct / 100) * C;
    const occLen = (occPct / 100) * C;
    const resLen = Math.max(0, C - availLen - occLen);

    return {
      total: baseTables.length,
      occupied,
      available,
      reserved,
      occPct,
      availPct,
      resPct,
      availLen,
      occLen,
      resLen,
      tableList: tableList.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
    };
  }, [tables, orders, bookings, liveRefreshTick]);

  const dailySalesReports = useMemo(
    () => buildDailySalesReports(orders, payments, bookings),
    [orders, payments, bookings]
  );

  const totalLiveRevenue = useMemo(
    () => dailySalesReports.reduce((sum, report) => sum + (Number(report.netRevenue) || 0), 0),
    [dailySalesReports]
  );

  const revenueChartData = useMemo(() => {
    const dayCount = revenueRange === '30days' ? 30 : revenueRange === 'month' ? 30 : 7;
    const revByDate = new Map();
    dailySalesReports.forEach((report) => {
      if (!report?.dateKey) return;
      revByDate.set(report.dateKey, (revByDate.get(report.dateKey) || 0) + (Number(report.netRevenue) || 0));
    });

    // Build 7 points across the selected range (or latest active dates if data is from earlier dates)
    const activeDates = Array.from(revByDate.keys()).sort();
    const anchorDate = activeDates.length > 0 ? new Date(`${activeDates[activeDates.length - 1]}T00:00:00`) : new Date();
    const points = [];
    const step = dayCount > 7 ? Math.floor(dayCount / 7) : 1;
    for (let i = 6; i >= 0; i--) {
      const endD = new Date(anchorDate);
      endD.setDate(anchorDate.getDate() - i * step);
      let bucketSum = 0;
      for (let s = 0; s < step; s++) {
        const d = new Date(endD);
        d.setDate(endD.getDate() - s);
        const dk = toIsoDateKey(d.toISOString());
        bucketSum += revByDate.get(dk) || 0;
      }
      points.push({
        label: endD.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        value: Math.round(bucketSum)
      });
    }

    const maxVal = Math.max(1000, ...points.map((p) => p.value));
    const niceMax = Math.ceil(maxVal / 1000) * 1000;
    const xCoords = [75, 135, 195, 255, 315, 375, 435];
    const mappedPts = points.map((p, idx) => ({
      ...p,
      x: xCoords[idx],
      y: Math.round(160 - (p.value / niceMax) * 130)
    }));

    let linePath = `M ${mappedPts[0].x} ${mappedPts[0].y}`;
    for (let i = 1; i < mappedPts.length; i++) {
      const prev = mappedPts[i - 1];
      const curr = mappedPts[i];
      const cx1 = prev.x + (curr.x - prev.x) * 0.45;
      const cx2 = prev.x + (curr.x - prev.x) * 0.55;
      linePath += ` C ${cx1} ${prev.y}, ${cx2} ${curr.y}, ${curr.x} ${curr.y}`;
    }
    const areaPath = `${linePath} L ${mappedPts[mappedPts.length - 1].x} 160 L ${mappedPts[0].x} 160 Z`;
    const peakPoint = mappedPts.reduce((best, p) => (p.value >= best.value ? p : best), mappedPts[0]);
    const formatAxis = (v) => (v >= 100000 ? `${(v / 100000).toFixed(2)}L` : v >= 1000 ? `${Math.round(v / 1000)}K` : `₹${v}`);

    return {
      points: mappedPts,
      linePath,
      areaPath,
      peakPoint,
      yLabels: [
        { y: 31, text: formatAxis(niceMax) },
        { y: 65, text: formatAxis(Math.round(niceMax * 0.75)) },
        { y: 99, text: formatAxis(Math.round(niceMax * 0.5)) },
        { y: 133, text: formatAxis(Math.round(niceMax * 0.25)) },
        { y: 163, text: '₹0' }
      ]
    };
  }, [orders, payments, revenueRange]);

  // Helper for Status Badge styling in Recent Orders
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Preparing':
        return 'bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]';
      case 'In Progress':
        return 'bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD]';
      case 'Ready':
        return 'bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]';
      case 'Completed':
        return 'bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0]';
      default:
        return 'bg-[#FDF2F4] text-[#5B1123] border border-[#EFE6DE]';
    }
  };

  return (
    <div className="space-y-6 font-hanken">
      {/* 
        ========================================================
        1. WELCOME HEADER (MATCHING IMAGE 1)
        - "Good Morning, Mahesh! 👋"
        - "Here's what's happening at Lunar today."
        ========================================================
      */}
      <div className="pt-1">
        <h1 className="text-2xl sm:text-3xl lg:text-[32px] font-bold text-[#33151C] tracking-tight leading-snug">
          Good Morning, Mahesh! <span className="inline-block animate-wave">👋</span>
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#6C5A59] mt-1">
          Here's what's happening at Lunar today.
        </p>
      </div>

      {/* 
        ========================================================
        2. TOP METRIC CARDS
        - Admin Portal: 4 cards in 1 row
        - Manager Portal: 6 cards in 1 row
        ========================================================
      */}
      <div
        className={`grid gap-3 ${
          isManagerPortal
            ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 sm:gap-5'
        }`}
      >
        {[
          {
            label: 'Total Orders',
            value: String(orders.length),
            iconBoxClass: 'bg-[#FDF2F4] border-[#F5D8DE] text-[#5B1123]',
            icon: <BookOpen className={`${isManagerPortal ? 'w-4 h-4' : 'w-5 h-5'} stroke-[2]`} />
          },
          {
            label: 'Total Reservations',
            value: String(bookings.length),
            iconBoxClass: 'bg-[#FEF9ED] border-[#FDE68A]/60 text-[#E6A224]',
            icon: <Calendar className={`${isManagerPortal ? 'w-4 h-4' : 'w-5 h-5'} stroke-[2]`} />
          },
          {
            label: 'Total Revenue',
            value: `₹${totalLiveRevenue.toLocaleString('en-IN')}`,
            iconBoxClass: 'bg-[#ECFDF5] border-[#A7F3D0]/60 text-[#10B981]',
            icon: (
              <svg className={`${isManagerPortal ? 'w-4 h-4' : 'w-5 h-5'} stroke-[2]`} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
                <circle cx="12" cy="15" r="2" />
              </svg>
            )
          },
          {
            label: 'Active Tables',
            value: `${liveTableStats.occupied} / ${liveTableStats.total}`,
            iconBoxClass: 'bg-[#EFF6FF] border-[#BAE6FD]/60 text-[#0D89C9]',
            icon: <Armchair className={`${isManagerPortal ? 'w-4 h-4' : 'w-5 h-5'} stroke-[2]`} />
          },
          ...(isManagerPortal
            ? [
                {
                  label: 'Low Stock Items',
                  value: managerStats.lowStockCount,
                  iconBoxClass: 'bg-[#FFF1F2] border-[#FECDD3]/70 text-[#E11D48]',
                  icon: <AlertTriangle className="w-4 h-4 stroke-[2]" />,
                  onClick: () => onNavigateTab && onNavigateTab('stock-issues')
                },
                {
                  label: 'Pending Reservations',
                  value: managerStats.pendingReservationsCount,
                  iconBoxClass: 'bg-[#F5F3FF] border-[#DDD6FE]/70 text-[#7C3AED]',
                  icon: <Clock className="w-4 h-4 stroke-[2]" />,
                  onClick: () => onNavigateTab && onNavigateTab('reservations', 'reservation-mgmt')
                }
              ]
            : [])
        ].map((card) => (
          <div
            key={card.label}
            onClick={card.onClick}
            className={`bg-white rounded-2xl border border-[#EFE6DE] shadow-xs flex items-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm min-w-0 ${
              isManagerPortal ? 'p-3 xl:p-3.5 gap-2.5 xl:gap-3' : 'p-4 sm:p-5 gap-4'
            } ${card.onClick ? 'hover:border-[#5B1123]/30 cursor-pointer' : ''}`}
          >
            <div
              className={`rounded-xl border flex items-center justify-center shadow-2xs shrink-0 ${
                isManagerPortal ? 'w-8 h-8 xl:w-10 xl:h-10' : 'w-12 h-12'
              } ${card.iconBoxClass}`}
            >
              {card.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={`font-medium text-[#6C5A59] leading-tight ${
                  isManagerPortal ? 'text-[10.5px] xl:text-[11px]' : 'text-xs'
                }`}
              >
                {card.label}
              </p>
              <h3
                className={`font-bold text-[#33151C] mt-0.5 tracking-tight whitespace-nowrap ${
                  isManagerPortal ? 'text-base xl:text-xl' : 'text-2xl'
                }`}
              >
                {card.value}
              </h3>
            </div>
          </div>
        ))}
      </div>

      {/* 
        ========================================================
        3. MIDDLE SECTION (3 CARDS IN A ROW - MATCHING IMAGE 1)
        - Col 1 (5 cols): Revenue Overview (Spline Area Chart + Tooltip)
        - Col 2 (4 cols): Table Status (Donut Chart + Legend)
        - Col 3 (3 cols): Quick Actions (4 Action Buttons)
        ========================================================
      */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">

        {/* ----------------------------------------------------
            CARD A: REVENUE OVERVIEW (SPLINE AREA CHART)
        ---------------------------------------------------- */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-4 sm:p-5 border border-[#EFE6DE] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <h3 className="font-bold text-base text-[#33151C]">Revenue Overview</h3>
            
            {/* Time Filter Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRevenueDropdownOpen(!revenueDropdownOpen)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-xl border border-[#EFE6DE] bg-white text-xs font-medium text-[#6C5A59] hover:border-[#5B1123]/30 transition-all cursor-pointer shadow-2xs"
              >
                <span>{revenueRange === '7days' ? 'Last 7 Days' : revenueRange === '30days' ? 'Last 30 Days' : 'This Month'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6C5A59]" />
              </button>
              {revenueDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-36 bg-white border border-[#EFE6DE] rounded-xl shadow-lg z-20 py-1 text-xs text-[#33151C]">
                  <button 
                    type="button"
                    onClick={() => { setRevenueRange('7days'); setRevenueDropdownOpen(false); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium"
                  >
                    Last 7 Days
                  </button>
                  <button 
                    type="button"
                    onClick={() => { setRevenueRange('30days'); setRevenueDropdownOpen(false); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium"
                  >
                    Last 30 Days
                  </button>
                  <button 
                    type="button"
                    onClick={() => { setRevenueRange('month'); setRevenueDropdownOpen(false); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium"
                  >
                    This Month
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* SVG Smooth Curve Area Chart */}
          <div className="w-full pt-1">
            <div className="relative w-full h-[180px]">
              <svg viewBox="0 0 500 190" className="w-full h-full overflow-visible" preserveAspectRatio="none">
                <defs>
                  {/* Subtle Maroon to Transparent Area Fill Gradient */}
                  <linearGradient id="lunarRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5B1123" stopOpacity="0.20" />
                    <stop offset="60%" stopColor="#5B1123" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="#5B1123" stopOpacity="0.00" />
                  </linearGradient>
                </defs>

                <line x1="50" y1="28" x2="480" y2="28" stroke="#EFE6DE" strokeDasharray="3 3" />
                <text x="44" y="31" textAnchor="end" fontSize="10" fill="#A99B9A" fontFamily="inherit">{revenueChartData.yLabels[0].text}</text>

                <line x1="50" y1="62" x2="480" y2="62" stroke="#EFE6DE" strokeDasharray="3 3" />
                <text x="44" y="65" textAnchor="end" fontSize="10" fill="#A99B9A" fontFamily="inherit">{revenueChartData.yLabels[1].text}</text>

                <line x1="50" y1="96" x2="480" y2="96" stroke="#EFE6DE" strokeDasharray="3 3" />
                <text x="44" y="99" textAnchor="end" fontSize="10" fill="#A99B9A" fontFamily="inherit">{revenueChartData.yLabels[2].text}</text>

                <line x1="50" y1="130" x2="480" y2="130" stroke="#EFE6DE" strokeDasharray="3 3" />
                <text x="44" y="133" textAnchor="end" fontSize="10" fill="#A99B9A" fontFamily="inherit">{revenueChartData.yLabels[3].text}</text>

                <line x1="50" y1="160" x2="480" y2="160" stroke="#EFE6DE" strokeDasharray="3 3" />
                <text x="44" y="163" textAnchor="end" fontSize="10" fill="#A99B9A" fontFamily="inherit">₹0</text>

                {/* Smooth Cubic Bezier Area Path */}
                <path
                  d={revenueChartData.areaPath}
                  fill="url(#lunarRevenueGradient)"
                />

                {/* Smooth Stroke Line */}
                <path
                  d={revenueChartData.linePath}
                  fill="none"
                  stroke="#5B1123"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Data Points */}
                {revenueChartData.points.map((pt) => (
                  <circle
                    key={pt.label}
                    cx={pt.x}
                    cy={pt.y}
                    r={pt.x === revenueChartData.peakPoint.x ? 4 : 3}
                    fill="#5B1123"
                    stroke="#FFFFFF"
                    strokeWidth={pt.x === revenueChartData.peakPoint.x ? 2 : 1.5}
                  />
                ))}

                {/* Dotted drop line on peak point */}
                <line
                  x1={revenueChartData.peakPoint.x}
                  y1={revenueChartData.peakPoint.y}
                  x2={revenueChartData.peakPoint.x}
                  y2="160"
                  stroke="#5B1123"
                  strokeWidth="1.2"
                  strokeDasharray="2 2"
                  opacity="0.6"
                />

                {/* Active Peak Tooltip Badge */}
                <g transform={`translate(${Math.min(410, Math.max(55, revenueChartData.peakPoint.x - 32))}, ${Math.max(4, revenueChartData.peakPoint.y - 28)})`}>
                  <rect x="0" y="0" width="64" height="20" rx="5" ry="5" fill="#5B1123" />
                  <polygon points="28,20 36,20 32,24" fill="#5B1123" />
                  <text x="32" y="13.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="bold" fontFamily="inherit">
                    ₹{revenueChartData.peakPoint.value.toLocaleString('en-IN')}
                  </text>
                </g>

                {/* X-Axis Date Labels */}
                {revenueChartData.points.map((pt) => (
                  <text key={pt.label} x={pt.x} y="177" textAnchor="middle" fontSize="9.5" fill="#A99B9A" fontFamily="inherit">
                    {pt.label}
                  </text>
                ))}
              </svg>
            </div>
          </div>
        </div>

        {/* ----------------------------------------------------
            CARD B: MANAGER -> STOCK & ISSUES | ADMIN -> TABLE STATUS
        ---------------------------------------------------- */}
        {isManagerPortal ? (
          <div className="lg:col-span-4 bg-white rounded-2xl p-4 sm:p-5 border border-[#EFE6DE] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]/70">
              <div className="flex items-center gap-2">
                <Box className="w-5 h-5 text-[#5B1123] stroke-[2]" />
                <h3 className="font-bold text-base text-[#33151C]">Stock & Issues</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab && onNavigateTab('stock-issues')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B1123] hover:text-[#8B1E3F] transition-colors cursor-pointer"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-[#EFE6DE]/70 my-auto">
              {liveStockAndIssues.length === 0 ? (
                <div className="py-6 text-center text-xs font-medium text-[#6C5A59]">
                  All stock levels &amp; issues are clear.
                </div>
              ) : (
                liveStockAndIssues.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onNavigateTab && onNavigateTab('stock-issues')}
                    className="py-3 first:pt-2.5 last:pb-1 flex items-center justify-between gap-3 hover:bg-[#FAF4F0]/70 rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.type === 'critical' ? (
                        <span className="w-7 h-7 rounded-full bg-[#EF4444] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs">
                          !
                        </span>
                      ) : item.type === 'alert' ? (
                        <span className="w-7 h-7 rounded-full bg-[#FFF7ED] text-[#F97316] flex items-center justify-center shrink-0">
                          <Bell className="w-4 h-4 stroke-[2.2]" />
                        </span>
                      ) : (
                        <span className="w-7 h-7 rounded-full bg-[#0284C7] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs">
                          i
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#33151C] leading-snug truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] font-medium text-[#6C5A59] mt-0.5 truncate">
                          {item.time}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${item.badgeClass}`}
                    >
                      {item.badge}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="lg:col-span-4 bg-white rounded-2xl p-4 sm:p-5 border border-[#EFE6DE] shadow-xs flex flex-col justify-between">
            <div className="pb-1">
              <h3 className="font-bold text-base text-[#33151C]">Table Status</h3>
            </div>

            <div className="flex items-center justify-center gap-5 sm:gap-6 my-auto py-2">
              {/* Donut Chart SVG (Matching Image 1 orientation) */}
              <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  {/* Base Circle */}
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#FAF4F0" strokeWidth="13" />

                  {/* Slice 1: Available */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="13"
                    strokeDasharray={`${liveTableStats.availLen} 238.76`}
                    strokeDashoffset="0"
                  />

                  {/* Slice 2: Occupied */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#5B1123"
                    strokeWidth="13"
                    strokeDasharray={`${liveTableStats.occLen} 238.76`}
                    strokeDashoffset={`-${liveTableStats.availLen}`}
                  />

                  {/* Slice 3: Reserved */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#D2C4BC"
                    strokeWidth="13"
                    strokeDasharray={`${liveTableStats.resLen} 238.76`}
                    strokeDashoffset={`-${liveTableStats.availLen + liveTableStats.occLen}`}
                  />
                </svg>

                {/* Center Donut Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                  <span className="text-xl sm:text-2xl font-bold text-[#33151C] leading-none">{liveTableStats.total}</span>
                  <span className="text-[10px] font-medium text-[#6C5A59] mt-0.5">Tables</span>
                </div>
              </div>

              {/* Legend Breakdown */}
              <div className="space-y-3 text-xs shrink-0">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#5B1123] shrink-0"></span>
                  <span className="font-semibold text-[#33151C]">Occupied</span>
                  <span className="font-medium text-[#6C5A59] ml-2">{liveTableStats.occupied} ({liveTableStats.occPct}%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#10B981] shrink-0"></span>
                  <span className="font-semibold text-[#33151C]">Available</span>
                  <span className="font-medium text-[#6C5A59] ml-2">{liveTableStats.available} ({liveTableStats.availPct}%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#D2C4BC] shrink-0"></span>
                  <span className="font-semibold text-[#33151C]">Reserved</span>
                  <span className="font-medium text-[#6C5A59] ml-2">{liveTableStats.reserved} ({liveTableStats.resPct}%)</span>
                </div>
              </div>
            </div>

            <div className="pt-1"></div>
          </div>
        )}

        {/* ----------------------------------------------------
            CARD C: QUICK ACTIONS
        ---------------------------------------------------- */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-4 sm:p-5 border border-[#EFE6DE] shadow-xs flex flex-col justify-between">
          <div className="pb-2">
            <h3 className="font-bold text-base text-[#33151C]">Quick Actions</h3>
          </div>

          <div className={`${isManagerPortal ? 'space-y-2' : 'space-y-2.5'} my-auto`}>
            {/* 1. Create Order */}
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const currentTable = quickOrderForm.table || 'T01';
                const initialId = generateOrderId(currentTable, formattedTime);
                setQuickOrderForm(prev => ({
                  ...prev,
                  orderId: initialId,
                  orderTime: formattedTime
                }));
                setCreateOrderModalOpen(true);
              }}
              className={`w-full ${isManagerPortal ? 'py-2' : 'py-2.5'} px-3.5 rounded-xl bg-[#FDF2F4] hover:bg-[#FBE5E9] border border-[#F5D8DE] text-[#33151C] transition-all flex items-center gap-3 font-semibold text-xs cursor-pointer shadow-2xs`}
            >
              <Plus className="w-4 h-4 text-[#5B1123] stroke-[2.5]" />
              <span>Create Order</span>
            </button>

            {/* 2. Add Reservation */}
            <button
              type="button"
              onClick={() => {
                const nextId = generateReservationId(upcomingReservationsList);
                setQuickReservationForm(prev => ({
                  ...prev,
                  id: nextId
                }));
                setAddReservationModalOpen(true);
              }}
              className={`w-full ${isManagerPortal ? 'py-2' : 'py-2.5'} px-3.5 rounded-xl bg-[#FDF2F4] hover:bg-[#FBE5E9] border border-[#F5D8DE] text-[#33151C] transition-all flex items-center gap-3 font-semibold text-xs cursor-pointer shadow-2xs`}
            >
              <CalendarDays className="w-4 h-4 text-[#5B1123] stroke-[2]" />
              <span>Add Reservation</span>
            </button>

            {/* 3. Add Food Item */}
            <button
              type="button"
              onClick={() => setAddFoodItemModalOpen(true)}
              className={`w-full ${isManagerPortal ? 'py-2' : 'py-2.5'} px-3.5 rounded-xl bg-[#FDF2F4] hover:bg-[#FBE5E9] border border-[#F5D8DE] text-[#33151C] transition-all flex items-center gap-3 font-semibold text-xs cursor-pointer shadow-2xs`}
            >
              <BookOpen className="w-4 h-4 text-[#5B1123] stroke-[2]" />
              <span>Add Food Item</span>
            </button>

            {/* 4. Add Table */}
            <button
              type="button"
              onClick={() => setAddTableModalOpen(true)}
              className={`w-full ${isManagerPortal ? 'py-2' : 'py-2.5'} px-3.5 rounded-xl bg-[#FDF2F4] hover:bg-[#FBE5E9] border border-[#F5D8DE] text-[#33151C] transition-all flex items-center gap-3 font-semibold text-xs cursor-pointer shadow-2xs`}
            >
              <svg className="w-4 h-4 text-[#5B1123] stroke-[2]" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="4" y1="7" x2="20" y2="7"/>
                <line x1="4" y1="12" x2="20" y2="12"/>
                <line x1="4" y1="17" x2="20" y2="17"/>
              </svg>
              <span>Add Table</span>
            </button>
          </div>

          <div className="pt-1"></div>
        </div>

      </div>

      {/* 
        ========================================================
        4. BOTTOM SECTION: 2 TABLES (MATCHING IMAGE 1 - EQUAL HEIGHT)
        - Table 1 (Left 50%): Recent Orders
        - Table 2 (Right 50%): Upcoming Reservations
        ========================================================
      */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">

        {/* ----------------------------------------------------
            TABLE 1: RECENT ORDERS (MATCHING IMAGE 1)
        ---------------------------------------------------- */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EFE6DE] shadow-xs flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center justify-between pb-3">
              <h3 className="font-bold text-base text-[#33151C]">Recent Orders</h3>
              <button
                type="button"
                onClick={() => onNavigateTab && onNavigateTab('orders')}
                className="text-xs font-bold text-[#5B1123] hover:text-[#8B1E3F] transition-colors cursor-pointer flex items-center gap-0.5"
              >
                <span>View All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[450px]">
                <thead>
                  <tr className="bg-[#FDF2F4] text-[#6C5A59] font-bold text-[11px] rounded-xl">
                    <th className="py-2.5 px-3 rounded-l-xl whitespace-nowrap">Order ID</th>
                    <th className="py-2.5 px-2.5 whitespace-nowrap">Table</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Items</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Amount</th>
                    <th className="py-2.5 px-3 text-center rounded-r-xl whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE6DE]/40 text-xs">
                  {recentOrdersList.map((ord, idx) => (
                    <tr key={idx} className="hover:bg-[#FAF4F0]/60 transition-colors">
                      <td className="py-3.5 px-3 font-bold text-[#33151C] whitespace-nowrap">
                        {ord.id}
                      </td>
                      <td className="py-3.5 px-2.5 font-medium text-[#6C5A59] whitespace-nowrap">
                        {ord.table}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[#6C5A59] max-w-[180px] truncate">
                        {ord.items}
                      </td>
                      <td className="py-3.5 px-3 font-bold text-[#33151C] whitespace-nowrap">
                        ₹{ord.amount}
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(ord.status)}`}>
                          {ord.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ----------------------------------------------------
            TABLE 2: UPCOMING RESERVATIONS (MATCHING IMAGE 1)
        ---------------------------------------------------- */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EFE6DE] shadow-xs flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center justify-between pb-3">
              <h3 className="font-bold text-base text-[#33151C]">Upcoming Reservations</h3>
              <button
                type="button"
                onClick={() => onNavigateTab && onNavigateTab('reservations')}
                className="text-xs font-bold text-[#5B1123] hover:text-[#8B1E3F] transition-colors cursor-pointer flex items-center gap-0.5"
              >
                <span>View All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[460px]">
                <thead>
                  <tr className="bg-[#FDF2F4] text-[#6C5A59] font-bold text-[11px] rounded-xl">
                    <th className="py-2 px-3 rounded-l-xl whitespace-nowrap">Booking ID</th>
                    <th className="py-2 px-3 whitespace-nowrap">Customer</th>
                    <th className="py-2 px-3 whitespace-nowrap">Date & Time</th>
                    <th className="py-2 px-2.5 whitespace-nowrap">Table</th>
                    <th className="py-2 px-2.5 text-center rounded-r-xl whitespace-nowrap">Guests</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE6DE]/40 text-xs">
                  {upcomingReservationsList.map((res, idx) => (
                    <tr key={idx} className="hover:bg-[#FAF4F0]/60 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-[#33151C] whitespace-nowrap">
                        {res.id}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#33151C] whitespace-nowrap">
                        {res.customer}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#6C5A59] whitespace-nowrap">
                        {res.dateTime}
                      </td>
                      <td className="py-2.5 px-2.5 font-medium text-[#6C5A59] whitespace-nowrap">
                        {res.table}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-bold text-[#33151C] whitespace-nowrap">
                        {res.guests}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* 
        ========================================================
        MODALS FOR QUICK ACTIONS
        ========================================================
      */}
      {/* 1. Create Order Modal (Matching Exact Reference Layout - "Create New Order") */}
      {createOrderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 border border-[#EFE5DE] shadow-2xl space-y-3.5 max-h-[92vh] overflow-y-auto no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden animate-fade-in">
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Floor POS Ticket</span>
                <h3 className="font-serif text-2xl font-bold text-[#541525]">Create New Order</h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateOrderModalOpen(false)}
                className="p-1.5 rounded-xl bg-[#FAF7F5] text-[#7A6E71] hover:bg-[#EFE5DE] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateQuickOrder} className="space-y-3">
              {/* Booking ID Lookup (Auto-fills Table No., Customer Name & existing Order ID) */}
              <div className="relative">
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">
                  Booking ID <span className="text-[10px] font-normal normal-case text-[#8B1E3F]">(Optional — auto-fills table, customer &amp; order)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. BK-25148 or LNR90832"
                    value={quickOrderForm.bookingId}
                    onFocus={() => setQuickBookingDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setQuickBookingDropdownOpen(false), 150)}
                    onChange={(e) => {
                      handleQuickBookingIdChange(e.target.value);
                      setQuickBookingDropdownOpen(true);
                    }}
                    className="w-full py-2 pl-3 pr-14 rounded-xl border border-[#EFE5DE] text-xs font-semibold text-[#2D2528] outline-hidden focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {quickOrderForm.bookingId && (
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          handleQuickBookingIdChange('');
                          setQuickBookingDropdownOpen(true);
                        }}
                        className="p-1 text-[#7A6E71] hover:text-[#541525] cursor-pointer"
                        aria-label="Clear booking ID"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setQuickBookingDropdownOpen((open) => !open)}
                      className="p-1 text-[#7A6E71] hover:text-[#541525] cursor-pointer"
                      aria-label="Toggle booking list"
                    >
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${quickBookingDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>
                {quickBookingDropdownOpen && (() => {
                  const q = String(quickOrderForm.bookingId || '').trim().toLowerCase();
                  const activeBookings = (bookings || []).filter((b) => {
                    if (['cancelled', 'completed'].includes(String(b.status || '').toLowerCase())) return false;
                    if (!q) return true;
                    return (
                      String(b.id || '').toLowerCase().includes(q) ||
                      String(b.customerName || '').toLowerCase().includes(q) ||
                      String(b.table || b.tableNo || '').toLowerCase().includes(q)
                    );
                  });
                  return (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#EFE5DE] rounded-xl shadow-xl z-30 max-h-52 overflow-y-auto py-1 divide-y divide-[#FAF4F0]">
                      {activeBookings.length > 0 ? (
                        activeBookings.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              handleQuickBookingIdChange(b.id);
                              setQuickBookingDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 hover:bg-[#FDF2F4] transition-colors cursor-pointer ${
                              quickOrderForm.bookingId === b.id ? 'bg-[#FDF2F4]' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#541525] truncate">{b.id}</span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FAF4F0] text-[#7A6E71] shrink-0">
                                Table {b.table || b.tableNo || 'T01'} • {b.status || 'Active'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#6C5A59] truncate mt-0.5">
                              {b.customerName || 'Guest'}
                            </p>
                          </button>
                        ))
                      ) : (
                        <div className="px-3 py-2.5 text-[11px] text-[#7A6E71] text-center">
                          No matching active bookings found.
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Row 1: Order ID & Table No. */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold uppercase text-[#7A6E71]">Order ID</label>
                    <span className="text-[10px] font-semibold text-[#8B1E3F] bg-[#FDF2F4] px-2 py-0.5 rounded-full border border-[#F2D8DE]">
                      {quickOrderForm.existingOrderId ? 'Existing Order' : 'Auto-generated'}
                    </span>
                  </div>
                  <input
                    type="text"
                    readOnly
                    placeholder="e.g. ORD-T02-0443"
                    value={quickOrderForm.orderId || ''}
                    className="w-full py-2 px-3 rounded-xl border border-[#EFE5DE] text-xs font-mono font-bold text-[#541525] bg-[#FAF7F5] cursor-default focus:outline-none select-all"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Table No.</label>
                  <select
                    value={quickOrderForm.table}
                    onChange={(e) => {
                      const newTable = e.target.value;
                      const matched = findBookingByCode(quickOrderForm.bookingId);
                      const activeExisting = findActiveOrderForBookingOrTable(matched, newTable);
                      const newOrderId = activeExisting?.id || generateOrderId(newTable, quickOrderForm.orderTime);
                      setQuickOrderForm(prev => ({
                        ...prev,
                        table: newTable,
                        existingOrderId: activeExisting?.id || '',
                        orderId: newOrderId
                      }));
                    }}
                    className="w-full py-2 px-3 rounded-xl border border-[#EFE5DE] text-xs font-bold text-[#2D2528] focus:outline-none focus:ring-2 focus:ring-[#541525]"
                  >
                    {['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16'].map(tbl => (
                      <option key={tbl} value={tbl}>Table {tbl}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: Order Type & Customer Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Order Type</label>
                  <select
                    value={quickOrderForm.orderType}
                    onChange={(e) => setQuickOrderForm({ ...quickOrderForm, orderType: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#EFE5DE] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#541525]"
                  >
                    <option value="Waiter Added">Waiter Added</option>
                    <option value="Customer Online">Customer Online</option>
                    <option value="Admin POS">Admin POS</option>
                    <option value="Dine-In">Dine-In</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Customer Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sophia Montgomery"
                    value={quickOrderForm.customerName}
                    onChange={(e) => setQuickOrderForm({ ...quickOrderForm, customerName: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#EFE5DE] text-xs focus:outline-none focus:ring-2 focus:ring-[#541525]"
                  />
                </div>
              </div>

              {/* Row 3: Ordered Items */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold uppercase text-[#7A6E71]">Ordered Items (Comma-separated)</label>
                  {quickOrderForm.items.trim() && (
                    <span className="text-[10px] font-semibold text-[#8B1E3F] bg-[#FAF5F0] px-2 py-0.5 rounded-full border border-[#EFE5DE]">
                      {quickOrderForm.items.split(',').filter(s => s.trim().length > 0).length} {quickOrderForm.items.split(',').filter(s => s.trim().length > 0).length === 1 ? 'Item' : 'Items'}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pizza, Burger, Cold Drink"
                  value={quickOrderForm.items}
                  onChange={(e) => setQuickOrderForm({ ...quickOrderForm, items: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-[#EFE5DE] text-xs focus:outline-none focus:ring-2 focus:ring-[#541525]"
                />
                <span className="text-[11px] text-[#7A6E71] mt-0.5 block">Enter items as they will be displayed in the orders table.</span>
              </div>

              {/* Customization */}
              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">
                  Customization <span className="text-[10px] font-normal normal-case text-[#7A6E71]">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Extra spicy, No garlic, Less oil"
                  value={quickOrderForm.customization}
                  onChange={(e) => setQuickOrderForm({ ...quickOrderForm, customization: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-[#EFE5DE] text-xs focus:outline-none focus:ring-2 focus:ring-[#541525]"
                />
              </div>

              {/* Row 4: Priority & Kitchen Station */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Priority</label>
                  <select
                    value={quickOrderForm.priority || 'Normal'}
                    onChange={(e) => setQuickOrderForm({ ...quickOrderForm, priority: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#EFE5DE] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#541525]"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Station</label>
                  <select
                    value={quickOrderForm.station || 'Main Kitchen'}
                    onChange={(e) => setQuickOrderForm({ ...quickOrderForm, station: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#EFE5DE] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#541525]"
                  >
                    <option value="Main Kitchen">Main Kitchen</option>
                    <option value="Grill Station">Grill Station</option>
                    <option value="Pizza Station">Pizza Station</option>
                    <option value="Dessert Station">Dessert Station</option>
                    <option value="Beverage Station">Beverage Station</option>
                    <option value="Starter Station">Starter Station</option>
                  </select>
                </div>
              </div>

              {/* Row 6: Total Amount */}
              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Total Amount (₹)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 850"
                  value={quickOrderForm.amount}
                  onChange={(e) => setQuickOrderForm({ ...quickOrderForm, amount: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-[#EFE5DE] text-xs font-bold text-[#2D2528] focus:outline-none focus:ring-2 focus:ring-[#541525]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2.5 border-t border-[#F4EDE8]">
                <button
                  type="button"
                  onClick={() => setCreateOrderModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EFE5DE] text-xs font-semibold text-[#7A6E71] hover:bg-[#FAF6F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Create & Add Order</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Add Reservation Modal */}
      {addReservationModalOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            setQuickResTableOpen(false);
            setAddReservationModalOpen(false);
          }}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 border border-[#FAE0E1] shadow-2xl space-y-3.5 max-h-[92vh] overflow-y-auto no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => {
              e.stopPropagation();
              if (quickResTableOpen) setQuickResTableOpen(false);
            }}
          >
            {/* Header */}
            <div className="flex justify-between items-center border-b border-[#FAE0E1] pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Reception Desk Booking</span>
                <h3 className="font-serif text-2xl font-bold text-[#8F1533]">Add Reservation</h3>
              </div>
              <button
                type="button"
                onClick={() => setAddReservationModalOpen(false)}
                className="p-1.5 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#FAE0E1] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateQuickReservation} className="space-y-3">
              {/* Row 1: Booking ID & Table Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold uppercase text-[#7A6E71]">Booking ID</label>
                    <span className="text-[10px] font-semibold text-[#8F1533] bg-[#FDE8EC] px-2 py-0.5 rounded-full border border-[#FCD2D9]">
                      Auto-generated
                    </span>
                  </div>
                  <input
                    type="text"
                    readOnly
                    placeholder="e.g. RES-014"
                    value={quickReservationForm.id || ''}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-mono font-bold text-[#8F1533] bg-[#FAF6F2] cursor-default focus:outline-none select-all"
                  />
                </div>

                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Table Number</label>
                  <button
                    type="button"
                    onClick={() => setQuickResTableOpen((prev) => !prev)}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-bold text-[#2D2528] focus:outline-none focus:ring-2 focus:ring-[#8F1533] bg-white cursor-pointer flex items-center justify-between"
                  >
                    <span>Table {quickReservationForm.tableNo}</span>
                    <ChevronDown className={`w-4 h-4 text-[#7A6E71] transition-transform ${quickResTableOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {quickResTableOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#FAE0E1] rounded-xl shadow-xl z-30 max-h-48 overflow-y-auto py-1">
                      {['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16'].map((tbl) => (
                        <button
                          key={tbl}
                          type="button"
                          onClick={() => {
                            setQuickReservationForm({ ...quickReservationForm, tableNo: tbl });
                            setQuickResTableOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            quickReservationForm.tableNo === tbl
                              ? 'bg-[#8F1533] text-white'
                              : 'text-[#2D2528] hover:bg-[#FAF6F2]'
                          }`}
                        >
                          Table {tbl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Row 2: Customer Name & Contact Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Customer Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sophia Montgomery"
                    value={quickReservationForm.customerName}
                    onChange={(e) => setQuickReservationForm({ ...quickReservationForm, customerName: e.target.value.replace(/[^A-Za-z\s]/g, '') })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Contact Number</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="10-digit mobile number"
                    value={quickReservationForm.contactNumber}
                    onChange={(e) => setQuickReservationForm({ ...quickReservationForm, contactNumber: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>
              </div>

              {/* Row 3: Booking Date & Booking Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Booking Date</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 16 Nov 2026"
                    value={quickReservationForm.date}
                    onChange={(e) => setQuickReservationForm({ ...quickReservationForm, date: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Booking Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 07:30 PM"
                    value={quickReservationForm.time}
                    onChange={(e) => setQuickReservationForm({ ...quickReservationForm, time: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>
              </div>

              {/* Row 4: Booking Duration, No. of Guests & Dining Type */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Booking Duration</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2 Hours"
                    value={quickReservationForm.durationMinutes}
                    onChange={(e) => setQuickReservationForm({ ...quickReservationForm, durationMinutes: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">No. of Guests</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="e.g. 2"
                    value={quickReservationForm.guests}
                    onChange={(e) => setQuickReservationForm({ ...quickReservationForm, guests: e.target.value.replace(/\D/g, '') })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Dining Type</label>
                  <select
                    value={quickReservationForm.diningType}
                    onChange={(e) => setQuickReservationForm({ ...quickReservationForm, diningType: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533] bg-white cursor-pointer"
                  >
                    <option value="Indoor">Indoor</option>
                    <option value="Outdoor">Outdoor</option>
                    <option value="Private Dining">Private Dining</option>
                    <option value="Terrace">Terrace</option>
                    <option value="Rooftop">Rooftop</option>
                  </select>
                </div>
              </div>

              {/* Row 5: Special Requests / Notes */}
              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Special Requests / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Birthday Celebration, Window table, etc."
                  value={quickReservationForm.specialRequest}
                  onChange={(e) => setQuickReservationForm({ ...quickReservationForm, specialRequest: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-medium focus:ring-2 focus:ring-[#8F1533]"
                />
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 pt-2.5 border-t border-[#FAE0E1]">
                <button
                  type="button"
                  onClick={() => setAddReservationModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#FAE0E1] text-xs font-semibold text-[#7A6E71] hover:bg-[#FAF6F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#AC1F3D] hover:bg-[#8F1533] text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Create Reservation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Add Food Item Modal */}
      {addFoodItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150">
            
            {/* Modal Header - Preserving "Add Menu Food Item" top card title */}
            <div className="bg-[#5B1123] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-white/80">Register dish to culinary master</span>
                <h3 className="text-xl font-bold tracking-tight">Add Menu Food Item</h3>
              </div>
              <button
                type="button"
                onClick={() => setAddFoodItemModalOpen(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form matching Reference Image 2 */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  const key = 'lunar_admin_food_items_v1';
                  const existing = JSON.parse(localStorage.getItem(key) || '[]');
                  const list = Array.isArray(existing) ? existing : [];
                  const newItem = {
                    id: `FOOD-${String(list.length + 1).padStart(3, '0')}`,
                    name: quickFoodForm.name.trim(),
                    category: quickFoodForm.category,
                    foodType: quickFoodForm.foodType,
                    price: Number(quickFoodForm.price) || 0,
                    prepTime: quickFoodForm.prepTime || '15 min',
                    station: quickFoodForm.station || 'Main Kitchen',
                    availability: quickFoodForm.availability || 'Available'
                  };
                  localStorage.setItem(key, JSON.stringify([newItem, ...list]));
                  window.dispatchEvent(new Event('lunar-food-items-updated'));
                } catch {}
                setAddFoodItemModalOpen(false);
                setQuickFoodForm({
                  name: '',
                  category: 'Main Course',
                  foodType: 'Veg',
                  price: '',
                  prepTime: '15 min',
                  station: 'Main Kitchen',
                  availability: 'Available'
                });
                if (onNavigateTab) onNavigateTab('food-menu');
              }}
              className="p-6 space-y-4 text-xs text-[#33151C]"
            >
              {/* Dish / Food Name */}
              <div>
                <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                  Dish / Food Name *
                </label>
                <input
                  type="text"
                  required
                  value={quickFoodForm.name}
                  onChange={(e) => setQuickFoodForm({ ...quickFoodForm, name: e.target.value })}
                  placeholder="e.g. Saffron Risotto with Morel"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50 focus:ring-1 focus:ring-[#5B1123]/20 transition-all font-medium"
                />
              </div>

              {/* Category & Food Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Category *
                  </label>
                  <select
                    value={quickFoodForm.category}
                    onChange={(e) => setQuickFoodForm({ ...quickFoodForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  >
                    <option value="Main Course">Main Course</option>
                    <option value="Starters">Starters</option>
                    <option value="Pizza">Pizza</option>
                    <option value="Salads">Salads</option>
                    <option value="Desserts">Desserts</option>
                    <option value="Beverages">Beverages</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Food Type *
                  </label>
                  <select
                    value={quickFoodForm.foodType}
                    onChange={(e) => setQuickFoodForm({ ...quickFoodForm, foodType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  >
                    <option value="Veg">Vegetarian (Veg)</option>
                    <option value="Non-Veg">Non-Vegetarian (Non-Veg)</option>
                  </select>
                </div>
              </div>

              {/* Price & Prep Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={quickFoodForm.price}
                    onChange={(e) => setQuickFoodForm({ ...quickFoodForm, price: e.target.value })}
                    placeholder="e.g. 420"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Prep Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={quickFoodForm.prepTime}
                    onChange={(e) => setQuickFoodForm({ ...quickFoodForm, prepTime: e.target.value })}
                    placeholder="e.g. 15 min"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  />
                </div>
              </div>

              {/* Kitchen Station & Availability Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Kitchen Station *
                  </label>
                  <select
                    value={quickFoodForm.station}
                    onChange={(e) => setQuickFoodForm({ ...quickFoodForm, station: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  >
                    <option value="Main Kitchen">Main Kitchen</option>
                    <option value="Bakery">Bakery</option>
                    <option value="Pizza Station">Pizza Station</option>
                    <option value="Salad Station">Salad Station</option>
                    <option value="Dessert Station">Dessert Station</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Availability Status *
                  </label>
                  <select
                    value={quickFoodForm.availability}
                    onChange={(e) => setQuickFoodForm({ ...quickFoodForm, availability: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  >
                    <option value="Available">Available for Ordering</option>
                    <option value="Unavailable">Unavailable / 86&apos;d</option>
                  </select>
                </div>
              </div>

              {/* Modal Footer Buttons */}
              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => setAddFoodItemModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs font-semibold text-[#6C5A59] hover:bg-[#FDF2F4] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#5B1123] text-white text-xs font-semibold hover:bg-[#73162C] transition-colors cursor-pointer shadow-xs"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Add Table Modal */}
      {addTableModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#EFE6DE] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-[#EFE6DE] pb-3">
              <div>
                <h3 className="font-bold text-lg text-[#33151C]">Add Dining Table</h3>
                <p className="text-xs text-[#6C5A59]">Allocate table to floor layout</p>
              </div>
              <button
                type="button"
                onClick={() => setAddTableModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-[#6C5A59] hover:bg-[#FDF2F4] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              try {
                const key = 'lunar_table_waiter_assignments_v1';
                const existing = JSON.parse(localStorage.getItem(key) || '{}') || {};
                const tblNo = String(quickTableForm.tableNo || 'T17').trim().toUpperCase();
                existing[tblNo] = {
                  number: tblNo,
                  capacity: Number(quickTableForm.capacity) || 4,
                  section: quickTableForm.section || 'Indoor',
                  status: 'Available',
                  assignedWaiter: 'Unassigned'
                };
                localStorage.setItem(key, JSON.stringify(existing));
                window.dispatchEvent(new Event('lunar-waiter-assignments-updated'));
              } catch {}
              setAddTableModalOpen(false);
              if (onNavigateTab) onNavigateTab('table-mgmt');
            }} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#33151C] mb-1">Table Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. T17"
                    value={quickTableForm.tableNo}
                    onChange={(e) => setQuickTableForm({ ...quickTableForm, tableNo: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF4F0] font-semibold text-[#33151C] focus:outline-none focus:ring-1 focus:ring-[#5B1123]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#33151C] mb-1">Seating Capacity</label>
                  <select
                    value={quickTableForm.capacity}
                    onChange={(e) => setQuickTableForm({ ...quickTableForm, capacity: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF4F0] font-semibold text-[#33151C] focus:outline-none focus:ring-1 focus:ring-[#5B1123]"
                  >
                    <option value="2">2 Seats</option>
                    <option value="4">4 Seats</option>
                    <option value="6">6 Seats</option>
                    <option value="8">8 Seats</option>
                    <option value="10+">10+ Seats</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#33151C] mb-1">Dining Section</label>
                <select
                  value={quickTableForm.section}
                  onChange={(e) => setQuickTableForm({ ...quickTableForm, section: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF4F0] font-semibold text-[#33151C] focus:outline-none focus:ring-1 focus:ring-[#5B1123]"
                >
                  <option value="Main Hall">Main Hall</option>
                  <option value="Terrace Garden">Terrace Garden</option>
                  <option value="Private VIP Lounge">Private VIP Lounge</option>
                  <option value="Bar & High Tables">Bar & High Tables</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => setAddTableModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] text-[#6C5A59] font-bold hover:bg-[#FAF4F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#5B1123] text-white font-bold hover:bg-[#8B1E3F] transition-all cursor-pointer shadow-sm"
                >
                  Add Table to Floor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Assign Table Modal (Manager Portal) */}
      {assignTableModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#EFE6DE] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-[#EFE6DE] pb-3">
              <div>
                <h3 className="font-bold text-lg text-[#33151C]">Assign Table</h3>
                <p className="text-xs text-[#6C5A59]">Seat a guest or reservation at an available table</p>
              </div>
              <button
                type="button"
                onClick={() => setAssignTableModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-[#6C5A59] hover:bg-[#FDF2F4] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!assignTableForm.guestName.trim()) return;
                const cleanTableNo = String(assignTableForm.tableNo || 'T02').trim().toUpperCase();
                try {
                  const raw = localStorage.getItem('lunar_table_waiter_assignments_v1');
                  const current = raw ? JSON.parse(raw) : {};
                  const existing = current[cleanTableNo] || {};
                  current[cleanTableNo] = {
                    ...existing,
                    id: existing.id || cleanTableNo,
                    number: cleanTableNo,
                    waiter: assignTableForm.waiter,
                    status: 'Occupied',
                    guestName: assignTableForm.guestName.trim(),
                    guestsCount: Number(assignTableForm.guestsCount) || 2,
                    notes: assignTableForm.notes.trim(),
                    assignedAt: new Date().toISOString()
                  };
                  localStorage.setItem('lunar_table_waiter_assignments_v1', JSON.stringify(current));
                  window.dispatchEvent(new CustomEvent('lunar-waiter-assignments-updated'));
                } catch {
                  // ignore storage errors
                }
                alert(
                  `Table ${cleanTableNo} assigned to ${assignTableForm.guestName.trim()} (${assignTableForm.guestsCount} Guests) • Waiter: ${assignTableForm.waiter}.`
                );
                setAssignTableModalOpen(false);
                setAssignTableForm({
                  guestName: '',
                  guestsCount: '2',
                  tableNo: 'T02',
                  waiter: 'Rahul Mehta',
                  notes: ''
                });
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-bold text-[#33151C] mb-1">Guest / Customer Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Mehta or RES-4196"
                  value={assignTableForm.guestName}
                  onChange={(e) => setAssignTableForm({ ...assignTableForm, guestName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF4F0] font-semibold text-[#33151C] focus:outline-none focus:ring-1 focus:ring-[#5B1123]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#33151C] mb-1">Select Table</label>
                  <select
                    value={assignTableForm.tableNo}
                    onChange={(e) => setAssignTableForm({ ...assignTableForm, tableNo: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF4F0] font-semibold text-[#33151C] focus:outline-none focus:ring-1 focus:ring-[#5B1123]"
                  >
                    {(liveTableStats.tableList.length > 0
                      ? liveTableStats.tableList
                      : ['T01', 'T02', 'T03', 'T04', 'T05', 'T06'].map((code) => ({
                          code,
                          effectiveStatus: 'Available'
                        }))
                    ).map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.code} ({t.effectiveStatus})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#33151C] mb-1">Guests</label>
                  <select
                    value={assignTableForm.guestsCount}
                    onChange={(e) => setAssignTableForm({ ...assignTableForm, guestsCount: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF4F0] font-semibold text-[#33151C] focus:outline-none focus:ring-1 focus:ring-[#5B1123]"
                  >
                    <option value="2">2 Guests</option>
                    <option value="4">4 Guests</option>
                    <option value="6">6 Guests</option>
                    <option value="8">8 Guests</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#33151C] mb-1">Assign Waiter</label>
                <select
                  value={assignTableForm.waiter}
                  onChange={(e) => setAssignTableForm({ ...assignTableForm, waiter: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF4F0] font-semibold text-[#33151C] focus:outline-none focus:ring-1 focus:ring-[#5B1123]"
                >
                  <option value="Rahul Mehta">Rahul Mehta</option>
                  <option value="Priya Nair">Priya Nair</option>
                  <option value="Vikram Singh">Vikram Singh</option>
                  <option value="Ananya Verma">Ananya Verma</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#33151C] mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Window side seating preferred"
                  value={assignTableForm.notes}
                  onChange={(e) => setAssignTableForm({ ...assignTableForm, notes: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#EFE6DE] bg-[#FAF4F0] font-medium text-[#33151C] focus:outline-none focus:ring-1 focus:ring-[#5B1123]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => setAssignTableModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] text-[#6C5A59] font-bold hover:bg-[#FAF4F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#5B1123] text-white font-bold hover:bg-[#8B1E3F] transition-all cursor-pointer shadow-sm"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
