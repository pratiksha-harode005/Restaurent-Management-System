import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  ROLES,
  INITIAL_BOOKINGS,
  INITIAL_MENU_ITEMS,
  INITIAL_TABLES,
  INITIAL_SESSIONS,
  INITIAL_ORDERS,
  INITIAL_WAITING_LIST,
  INITIAL_OFFERS,
  INITIAL_REVIEWS,
  INITIAL_COMPLAINTS,
  INITIAL_INVENTORY
} from '../utils/constants';
import { getStoredItem, setStoredItem, generateBookingId, generateSessionId, getQrCodeUrl } from '../utils/helpers';
import { clearAllOrderFlowStorage } from '../utils/orderFlowStorage';
import { writeTableStatusOverride } from '../utils/tableReservations';
import apiClient from '../api/axiosClient';

const REALTIME_CHANNEL_NAME = 'lunar_realtime_sync';
const REALTIME_STORAGE_KEY = 'lunar_realtime_sync_ping';

const broadcastRealtimeSync = (scope = 'all') => {
  const payload = { scope, ts: Date.now() };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(REALTIME_CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // ignore BroadcastChannel errors
  }
  try {
    localStorage.setItem(REALTIME_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
  try {
    window.dispatchEvent(new CustomEvent('lunar-realtime-sync', { detail: payload }));
  } catch {
    // ignore custom event errors
  }
};

// Preset credentials for instant testing across all 6 portals
export const DEMO_USERS = {
  admin: {
    id: "admin-1",
    name: "Arthur Pendelton",
    email: "admin@auramocha.com",
    role: ROLES.ADMIN,
    phone: "+1 (555) 800-4499",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
    department: "Executive Operations & General Ownership"
  },
  manager: {
    id: "mgr-1",
    name: "Harrison Blake",
    email: "manager@auramocha.com",
    role: ROLES.MANAGER,
    phone: "+1 (555) 300-8800",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80",
    department: "Operations & Floor Management"
  },
  receptionist: {
    id: "rec-1",
    name: "Elena Rostova",
    email: "reception@auramocha.com",
    role: ROLES.RECEPTIONIST,
    phone: "+1 (555) 444-1234",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80",
    desk: "Front Desk & Reservations Concierge"
  },
  customer: {
    id: "cust-1",
    name: "Sophia Montgomery",
    email: "customer@auramocha.com",
    role: ROLES.CUSTOMER,
    phone: "+1 (555) 392-8819",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80",
    memberSince: "May 2024",
    tier: "Black Gold Connoisseur"
  },
  kitchen: {
    id: "kitchen-1",
    name: "Chef Marco Pierre",
    email: "kitchen@auramocha.com",
    role: ROLES.KITCHEN,
    phone: "+1 (555) 777-2211",
    avatar: "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=300&q=80",
    station: "Head Chef - Hot Kitchen & Pass"
  },
  waiter: {
    id: "waiter-1",
    name: "Julian Vance",
    email: "waiter@auramocha.com",
    role: ROLES.WAITER,
    phone: "+1 (555) 666-8921",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80",
    assignedSection: "Floor A (Window & Booths)"
  }
};

const AppContext = globalThis.__LUNAR_APP_CONTEXT__ || (globalThis.__LUNAR_APP_CONTEXT__ = createContext(null));

export const AppProvider = ({ children }) => {
  // 1. Current Authenticated User (Starts logged out; isolated per browser tab via sessionStorage)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const tabUser = sessionStorage.getItem('aura_user');
      if (tabUser !== null) {
        return JSON.parse(tabUser);
      }
      return null;
    } catch {
      return null;
    }
  });

  // 2. Physical Tables
  const [tables, setTables] = useState(() => getStoredItem('aura_tables', INITIAL_TABLES));

  // 3. Dining Table Sessions (Daily 6-digit session number)
  const [sessions, setSessions] = useState(() => getStoredItem('aura_sessions', INITIAL_SESSIONS));

  // 4. Reservations / Bookings (Neon PostgreSQL single source of truth via Django API)
  const [bookings, setBookings] = useState(() => getStoredItem('aura_bookings', INITIAL_BOOKINGS));

  const upsertBookingState = (bookingObj) => {
    if (!bookingObj?.id) return;
    setBookings((prev) => {
      const exists = prev.some((b) => b.id === bookingObj.id);
      if (exists) {
        return prev.map((b) => (b.id === bookingObj.id ? { ...b, ...bookingObj } : b));
      }
      return [bookingObj, ...prev];
    });
  };

  const refreshBookings = async () => {
    const res = await apiClient.get('/reservations/');
    if (res?.ok && Array.isArray(res.data?.reservations)) {
      const serverList = res.data.reservations;
      setBookings((prev) => {
        try {
          if (JSON.stringify(prev) === JSON.stringify(serverList)) return prev;
        } catch {
          // fall through to update
        }
        return serverList;
      });
      return serverList;
    }
    return null;
  };

  useEffect(() => {
    refreshBookings();
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshBookings();
      }
    }, 3000);
    const handleFocus = () => refreshBookings();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refreshBookings();
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Keep other open portal tabs in sync when a reservation is saved locally.
  useEffect(() => {
    const handleBookingStorage = (event) => {
      if (event.key !== 'aura_bookings' || !event.newValue) return;
      try {
        const syncedBookings = JSON.parse(event.newValue);
        if (Array.isArray(syncedBookings)) setBookings(syncedBookings);
      } catch {
        // Ignore malformed local storage updates and keep the current booking list.
      }
    };
    window.addEventListener('storage', handleBookingStorage);
    return () => window.removeEventListener('storage', handleBookingStorage);
  }, []);

  // Keep each tab's login session independent so logging in/out in another tab
  // never switches or logs out an already-open portal tab.

  // 5. Orders & Payments (Synced with Django + Neon PostgreSQL)
  const [orders, setOrders] = useState(() => getStoredItem('aura_orders', INITIAL_ORDERS));
  const [payments, setPayments] = useState(() => getStoredItem('aura_payments', []));
  const pendingOrderCreatesRef = React.useRef(new Map());
  const pendingOrderUpdatesRef = React.useRef(new Map());

  const refreshOrders = async () => {
    const res = await apiClient.get('/orders/');
    if (res?.ok && Array.isArray(res.data?.orders)) {
      const serverList = res.data.orders;
      const nowMs = Date.now();
      const serverIds = new Set(serverList.map((o) => String(o?.id || '')));
      const pendingExtras = [];
      pendingOrderCreatesRef.current.forEach((entry, id) => {
        if (!entry || entry.expiresAt < nowMs || serverIds.has(String(id))) {
          pendingOrderCreatesRef.current.delete(id);
        } else {
          pendingExtras.push(entry.order);
        }
      });
      const mergedServerList = serverList.map((srv) => {
        const patchEntry = pendingOrderUpdatesRef.current.get(String(srv?.id || ''));
        if (!patchEntry || patchEntry.expiresAt < nowMs) {
          if (patchEntry) pendingOrderUpdatesRef.current.delete(String(srv?.id || ''));
          return srv;
        }
        return { ...srv, ...patchEntry.patch };
      });
      const mergedList = pendingExtras.length > 0 ? [...pendingExtras, ...mergedServerList] : mergedServerList;
      setOrders((prev) => {
        try {
          if (JSON.stringify(prev) === JSON.stringify(mergedList)) return prev;
        } catch {
          // fall through to update
        }
        return mergedList;
      });
      return mergedList;
    }
    return null;
  };

  const refreshPayments = async () => {
    const res = await apiClient.get('/payments/');
    if (res?.ok && Array.isArray(res.data?.payments)) {
      const serverList = res.data.payments;
      setPayments((prev) => {
        try {
          if (JSON.stringify(prev) === JSON.stringify(serverList)) return prev;
        } catch {
          // fall through to update
        }
        return serverList;
      });
      return serverList;
    }
    return null;
  };

  useEffect(() => {
    refreshOrders();
    refreshPayments();
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshOrders();
        refreshPayments();
      }
    }, 3000);
    const handleFocus = () => {
      refreshOrders();
      refreshPayments();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshOrders();
        refreshPayments();
      }
    };
    const handleSyncScope = (scope) => {
      if (scope === 'orders' || scope === 'all') refreshOrders();
      if (scope === 'payments' || scope === 'all') refreshPayments();
      if (scope === 'bookings' || scope === 'all') refreshBookings();
    };
    let bc = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel(REALTIME_CHANNEL_NAME);
        bc.onmessage = (e) => handleSyncScope(e?.data?.scope || 'all');
      }
    } catch {
      // ignore
    }
    const handleRealtimeStorage = (e) => {
      if (e.key !== REALTIME_STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue);
        handleSyncScope(parsed?.scope || 'all');
      } catch {
        // ignore
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('storage', handleRealtimeStorage);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('storage', handleRealtimeStorage);
      try {
        bc?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  // 6. Menu Catalog (Auto-sync if catalog expanded)
  const [menuItems, setMenuItems] = useState(() => {
    const stored = getStoredItem('aura_menu', null);
    if (!stored || !Array.isArray(stored) || stored.length < INITIAL_MENU_ITEMS.length) {
      setStoredItem('aura_menu', INITIAL_MENU_ITEMS);
      return INITIAL_MENU_ITEMS;
    }
    return stored;
  });

  // 7. Reception Waiting List
  const [waitingList, setWaitingList] = useState(() => getStoredItem('aura_waiting_list', INITIAL_WAITING_LIST));

  // 8. Offers & Coupons
  const [offers, setOffers] = useState(() => getStoredItem('aura_offers', INITIAL_OFFERS));

  // 9. Reviews & Complaints
  const [reviews, setReviews] = useState(() => getStoredItem('aura_reviews', INITIAL_REVIEWS));
  const [complaints, setComplaints] = useState(() => getStoredItem('aura_complaints', INITIAL_COMPLAINTS));

  // 10. Inventory & Ingredients
  const [inventory, setInventory] = useState(() => getStoredItem('aura_inventory', INITIAL_INVENTORY));

  // 11. Customer Cart & Wishlist
  const [cart, setCart] = useState(() => getStoredItem('aura_cart', []));
  const [wishlist, setWishlist] = useState(() => getStoredItem('aura_wishlist', [1, 2, 6]));
  const [appliedCoupon, setAppliedCoupon] = useState(() => getStoredItem('aura_applied_coupon', null));

  // 12. Real-Time Notifications
  const [notifications, setNotifications] = useState(() => getStoredItem('aura_notifications', [
    { id: 1, title: "New Reservation Confirmed", message: "Sophia Montgomery reserved Table 2 for 4 guests.", time: "10 mins ago", unread: true },
    { id: 2, title: "Order Ready to Serve", message: "Table 7 Lamb Cutlets ready at kitchen pass.", time: "2 mins ago", unread: true },
    { id: 3, title: "Low Stock Trigger", message: "Dry-Aged Ribeye inventory is below threshold (18 cuts).", time: "1 hr ago", unread: false }
  ]));

  // Auto-persist tab-local user session and synchronized shared states
  useEffect(() => {
    try {
      sessionStorage.setItem('aura_user', JSON.stringify(currentUser));
    } catch {
      // Ignore storage quota errors
    }
  }, [currentUser]);
  useEffect(() => { setStoredItem('aura_tables', tables); }, [tables]);
  useEffect(() => { setStoredItem('aura_sessions', sessions); }, [sessions]);
  useEffect(() => { setStoredItem('aura_bookings', bookings); }, [bookings]);
  useEffect(() => { setStoredItem('aura_orders', orders); }, [orders]);
  useEffect(() => { setStoredItem('aura_menu', menuItems); }, [menuItems]);
  useEffect(() => { setStoredItem('aura_waiting_list', waitingList); }, [waitingList]);
  useEffect(() => { setStoredItem('aura_offers', offers); }, [offers]);
  useEffect(() => { setStoredItem('aura_reviews', reviews); }, [reviews]);
  useEffect(() => { setStoredItem('aura_complaints', complaints); }, [complaints]);
  useEffect(() => { setStoredItem('aura_inventory', inventory); }, [inventory]);
  useEffect(() => { setStoredItem('aura_cart', cart); }, [cart]);
  useEffect(() => { setStoredItem('aura_wishlist', wishlist); }, [wishlist]);
  useEffect(() => { setStoredItem('aura_applied_coupon', appliedCoupon); }, [appliedCoupon]);
  useEffect(() => { setStoredItem('aura_notifications', notifications); }, [notifications]);

  const clearMenuOrderDraftState = () => {
    clearAllOrderFlowStorage();
  };

  // Auth Functions
  const login = (role, customData = null) => {
    let user;
    const baseUser = DEMO_USERS[role] || (role === ROLES.CUSTOMER ? DEMO_USERS.customer : { role });
    if (customData) {
      user = {
        ...baseUser,
        id: role !== ROLES.CUSTOMER ? `${role}-${Date.now()}` : ("cust-" + Date.now()),
        role: role || customData.role || ROLES.CUSTOMER,
        ...customData
      };
      if (user.role === ROLES.CUSTOMER && !user.tier) {
        user.tier = "Silver Guest";
      }
    } else if (DEMO_USERS[role]) {
      user = DEMO_USERS[role];
    } else {
      user = { ...DEMO_USERS.customer, role: role || ROLES.CUSTOMER };
    }
    // Never auto-add menu items, cart items, or active table QR sessions on login
    clearMenuOrderDraftState();
    setCart([]);
    try {
      sessionStorage.setItem('aura_user', JSON.stringify(user));
    } catch {
      // Ignore storage quota errors
    }
    setCurrentUser(user);
    return user;
  };

  const logout = () => {
    clearMenuOrderDraftState();
    setCart([]);
    try {
      sessionStorage.setItem('aura_user', 'null');
    } catch {
      // Ignore storage quota errors
    }
    setStoredItem('aura_user', null);
    setCurrentUser(null);
  };

  const updateUserProfile = (updates = {}) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  // TABLE LIFECYCLE: Available -> Reserved -> Occupied -> Cleaning -> Available
  const updateTableStatus = (tableId, newStatus) => {
    setTables(prev => prev.map(t => {
      if (t.id === tableId || t.number === tableId) {
        return {
          ...t,
          status: newStatus,
          activeSessionId: (newStatus === 'Available' || newStatus === 'Cleaning') ? null : t.activeSessionId
        };
      }
      return t;
    }));
  };

  const assignTableWaiter = (tableNumber, waiterName) => {
    setTables(prev => prev.map(t => t.number === tableNumber ? { ...t, waiter: waiterName } : t));
  };

  // CHECK-IN & 6-DIGIT TABLE SESSION GENERATION
  const startTableSession = ({ tableNumber, guestName, guestPhone, partySize, reservationId = null, advancePaid = 0 }) => {
    const newSessionId = generateSessionId(sessions.length);
    const cleanTableNum = String(tableNumber).replace(/^Table\s*/i, '').trim();
    const tableId = cleanTableNum.startsWith('T') ? cleanTableNum : `T${String(cleanTableNum).padStart(2, '0')}`;

    const newSession = {
      sessionId: newSessionId,
      tableNumber: cleanTableNum,
      tableId,
      reservationId,
      guestName,
      guestPhone,
      partySize,
      checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      checkOutTime: null,
      status: "Active",
      waiter: tables.find(t => t.number === cleanTableNum || t.id === tableId || t.id === cleanTableNum)?.waiter || "Julian Vance",
      orders: [],
      advancePayment: Number(advancePaid) || 0,
      subtotal: 0,
      tax: 0,
      serviceCharge: 0,
      discount: 0,
      total: 0,
      paymentStatus: "Pending",
      paymentMethod: null
    };

    // Update Sessions
    setSessions(prev => [newSession, ...prev]);

    // Update Table to Occupied with activeSessionId
    setTables(prev => prev.map(t => {
      const match = t.number === cleanTableNum ||
        t.number === parseInt(cleanTableNum.replace(/^T0?/, ''), 10) ||
        t.id === tableId ||
        t.id === cleanTableNum ||
        t.id === `T-${cleanTableNum.padStart(2, '0')}`;
      return match ? {
        ...t,
        status: "Occupied",
        activeSessionId: newSessionId
      } : t;
    }));

    // Update Reservation status if linked
    if (reservationId) {
      setBookings(prev => prev.map(b => (b.id === reservationId || b.bookingRef === reservationId) ? {
        ...b,
        status: "Checked-In",
        sessionId: newSessionId,
        tableNo: `Table ${cleanTableNum}`
      } : b));
    }

    addNotification("Guest Checked-In", `${guestName} seated at Table ${cleanTableNum}. Session ID: #${newSessionId}`);
    return newSessionId;
  };

  // CHECK-OUT & BILLING WORKFLOW
  const settleSessionPayment = (sessionId, paymentMethod = "Card", discountAmount = 0) => {
    setSessions(prev => prev.map(s => {
      if (s.sessionId === sessionId) {
        const netTotal = Math.max(0, s.total - discountAmount);
        return {
          ...s,
          discount: discountAmount,
          total: netTotal,
          paymentStatus: "Paid",
          paymentMethod,
          status: "Billed"
        };
      }
      return s;
    }));
    addNotification("Payment Settled", `Session #${sessionId} paid via ${paymentMethod}.`);
  };

  const completeSessionAndCleanTable = (sessionId) => {
    const session = sessions.find(s => s.sessionId === sessionId);
    if (!session) return;

    // Complete session
    setSessions(prev => prev.map(s => s.sessionId === sessionId ? {
      ...s,
      status: "Completed",
      checkOutTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } : s));

    // Move table to Cleaning
    setTables(prev => prev.map(t => t.number === session.tableNumber ? {
      ...t,
      status: "Cleaning",
      activeSessionId: null
    } : t));

    addNotification("Table Cleared", `Table ${session.tableNumber} moved to Cleaning.`);
  };

  // ORDER MANAGEMENT (Linked to Session ID & Neon PostgreSQL)
  const placeOrder = ({ sessionId, tableNumber, items, placedBy = "Customer", waiter = "Julian Vance", reservationId = "", idempotencyKey = "", userId = null, customerEmail = "", customerName = "" }) => {
    const orderId = "ORD-" + Math.floor(100 + Math.random() * 900);
    const kotId = "KOT-" + Math.floor(100 + Math.random() * 900);
    const cleanTableNum = String(tableNumber).replace(/^Table\s*/i, '').trim();
    const idemKey = idempotencyKey || `idem-${cleanTableNum}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const newOrder = {
      id: orderId,
      kotId,
      sessionId,
      reservationId,
      userId,
      customerEmail,
      customerName: customerName || placedBy,
      tableNumber: cleanTableNum,
      waiter,
      placedBy,
      time: "Just now",
      createdAt: new Date().toISOString(),
      status: "Placed",
      paymentStatus: "Pending",
      rejectReason: "",
      isDelayed: false,
      items: items.map(item => ({
        id: item.id,
        name: item.name,
        category: item.category || "",
        price: item.price,
        qty: item.qty || 1,
        veg: item.veg !== false,
        customization: item.customization || "",
        notes: item.notes || "",
        customizations: item.customizations || item.customization || ""
      }))
    };

    // Recalculate Session Bill
    const orderSum = items.reduce((sum, it) => sum + (it.price * (it.qty || 1)), 0);

    // Add Order optimistically and protect from 3s polling overwrite until backend confirms
    pendingOrderCreatesRef.current.set(orderId, {
      order: newOrder,
      expiresAt: Date.now() + 15000,
    });
    setOrders(prev => [newOrder, ...prev]);

    // Sync to Django + Neon Postgres API atomically
    const actorRole = String(placedBy).toLowerCase().includes('waiter') ? 'Waiter' : 'Customer';
    apiClient.post(
      '/orders/',
      {
        ...newOrder,
        totalAmount: orderSum,
        idempotencyKey: idemKey
      },
      {
        'X-Portal-Role': actorRole,
        'X-Idempotency-Key': idemKey
      }
    ).then((res) => {
      if (res?.ok && res.data?.order) {
        pendingOrderCreatesRef.current.delete(orderId);
        const mergedOrder = {
          ...res.data.order,
          userId: res.data.order.userId || userId,
          customerEmail: res.data.order.customerEmail || customerEmail,
          customerName: res.data.order.customerName || customerName || placedBy,
          reservationId: res.data.order.reservationId || reservationId,
        };
        setOrders(prev => prev.map(o => o.id === orderId ? mergedOrder : o));
        broadcastRealtimeSync('orders');
      }
    });
    setSessions(prev => prev.map(s => {
      if (s.sessionId === sessionId) {
        const newSubtotal = s.subtotal + orderSum;
        const newTax = Number((newSubtotal * 0.09).toFixed(2));
        const newService = Number((newSubtotal * 0.10).toFixed(2));
        const grandTotal = Number((newSubtotal + newTax + newService - s.advancePayment).toFixed(2));
        return {
          ...s,
          orders: [...(s.orders || []), orderId],
          subtotal: newSubtotal,
          tax: newTax,
          serviceCharge: newService,
          total: Math.max(0, grandTotal)
        };
      }
      return s;
    }));

    addNotification("New Kitchen Order", `Order #${orderId} (${kotId}) received for Table ${cleanTableNum} (Session #${sessionId}).`);
    return orderId;
  };

  const submitWaiterOrder = async ({
    id,
    kotId,
    sessionId = '',
    tableNumber,
    reservationId = '',
    customerName,
    waiter,
    priority = 'Normal',
    station = 'Main Course',
    orderCustomization = '',
    customerNote = '',
    items = [],
    idempotencyKey,
    existingOrderId = ''
  }) => {
    if (!Array.isArray(items) || items.length === 0) {
      return { ok: false, error: 'Add at least one dish before sending the order.' };
    }
    const totalAmount = items.reduce(
      (sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1),
      0
    );
    const existingOrder = existingOrderId
      ? (Array.isArray(orders) ? orders.find((order) => String(order.id) === String(existingOrderId)) : null)
      : null;
    const resolvedSessionId = sessionId || existingOrder?.sessionId || '';
    const orderPayload = {
      id,
      kotId,
      sessionId: resolvedSessionId,
      tableNumber,
      reservationId,
      customerName: String(customerName || '').trim(),
      waiter: String(waiter || 'Waiter'),
      placedBy: 'Waiter',
      priority,
      station,
      orderCustomization,
      customerNote,
      paymentStatus: 'Pending',
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category || '',
        price: Number(item.price) || 0,
        qty: Math.max(1, Number(item.qty) || 1),
        veg: item.veg !== false,
        customization: item.customization || '',
        notes: item.notes || ''
      })),
      totalAmount,
      idempotencyKey
    };

    const requestHeaders = {
      'X-Portal-Role': 'Waiter',
      ...(idempotencyKey && !existingOrderId ? { 'X-Idempotency-Key': idempotencyKey } : {})
    };
    const response = existingOrderId
      ? await apiClient.patch(
        `/orders/${encodeURIComponent(existingOrderId)}/`,
        orderPayload,
        requestHeaders
      )
      : await apiClient.post(
        '/orders/',
        orderPayload,
        requestHeaders
      );
    if (!response?.ok || !response.data?.order) {
      return { ok: false, status: response?.status, error: response?.error || 'The order could not be saved. Please retry.' };
    }

    const savedOrder = response.data.order;
    setOrders((previous) => [savedOrder, ...previous.filter((order) => order.id !== savedOrder.id)]);
    if (resolvedSessionId && (existingOrderId || !response.data.duplicate)) {
      const previousAmount = existingOrderId ? Number(existingOrder?.totalAmount) || 0 : 0;
      const amountDelta = totalAmount - previousAmount;
      setSessions((previous) => previous.map((session) => {
        if (String(session.sessionId) !== String(resolvedSessionId)) return session;
        const subtotal = Math.max(0, (Number(session.subtotal) || 0) + amountDelta);
        const tax = Number((subtotal * 0.09).toFixed(2));
        const serviceCharge = Number((subtotal * 0.10).toFixed(2));
        const total = Number((subtotal + tax + serviceCharge - (Number(session.advancePayment) || 0)).toFixed(2));
        return {
          ...session,
          orders: existingOrderId
            ? (session.orders || [])
            : [...(session.orders || []), savedOrder.id],
          subtotal,
          tax,
          serviceCharge,
          total: Math.max(0, total)
        };
      }));
    }
    addNotification(
      existingOrderId ? 'Customer Order Updated' : 'New Kitchen Order',
      existingOrderId
        ? `Order #${savedOrder.id} updated for Table ${savedOrder.tableNumber}.`
        : `Order #${savedOrder.id} sent for Table ${savedOrder.tableNumber}.`
    );
    broadcastRealtimeSync('orders');
    return { ok: true, order: savedOrder };
  };

  const updateOrderStatus = async (orderId, newStatus, actorRoleOrReason = "") => {
    const knownRoles = ['Kitchen', 'Waiter', 'Admin', 'Manager', 'Reception', 'Customer'];
    const actorRole = knownRoles.includes(actorRoleOrReason)
      ? actorRoleOrReason
      : newStatus === 'Completed'
        ? 'Waiter'
        : 'Kitchen';
    const rejectReason = knownRoles.includes(actorRoleOrReason) ? "" : actorRoleOrReason;

    const apiStatus = newStatus === 'Accepted' ? 'Preparing' : newStatus === 'Pending' ? 'Placed' : newStatus;
    const nextStatusValue = apiStatus === 'Placed' ? 'Placed' : newStatus;
    const statusPatch = {
      status: nextStatusValue,
      ...(apiStatus === 'Completed' && actorRole !== 'Customer' ? { paymentStatus: 'Paid' } : {}),
      ...(rejectReason ? { rejectReason } : {})
    };
    pendingOrderUpdatesRef.current.set(String(orderId), {
      patch: statusPatch,
      expiresAt: Date.now() + 15000
    });
    setOrders(prev => prev.map(ord => ord.id === orderId ? {
      ...ord,
      ...statusPatch,
      rejectReason: rejectReason || ord.rejectReason
    } : ord));

    if (['Placed', 'Preparing', 'On Hold', 'Delayed', 'Ready', 'Served', 'Completed'].includes(apiStatus)) {
      const res = await apiClient.post(
        `/orders/${encodeURIComponent(orderId)}/status/`,
        { status: apiStatus, actorRole },
        { 'X-Portal-Role': actorRole }
      );
      if (res?.ok && res.data?.order) {
        pendingOrderUpdatesRef.current.delete(String(orderId));
        setOrders(prev => prev.map(ord => ord.id === orderId ? res.data.order : ord));
        if (apiStatus === 'Ready') {
          addNotification("Order Ready!", `Dishes for Order #${orderId} are ready at the pass!`);
          broadcastRealtimeSync('orders');
        } else if (apiStatus === 'Completed') {
          const completedTable = res.data.order.tableNumber || orders.find((o) => o.id === orderId)?.tableNumber;
          if (completedTable) {
            writeTableStatusOverride(completedTable, 'Cleaning');
            updateTableStatus(completedTable, 'Cleaning');
          }
          refreshBookings();
          refreshPayments();
          broadcastRealtimeSync('all');
        } else {
          broadcastRealtimeSync('orders');
        }
        return { ok: true, order: res.data.order };
      }
      if (res && !res.fallback && res.ok === false) {
        refreshOrders();
        return { ok: false, status: res.status, error: res.error };
      }
    }

    if (newStatus === 'Ready' || newStatus === 'Ready to Serve') {
      addNotification("Order Ready!", `Dishes for Order #${orderId} are ready at the pass!`);
    }
    return { ok: true };
  };

  const cancelOrderItem = async (orderId, itemId, reason, actorRole = 'Kitchen') => {
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) {
      return { ok: false, error: 'Cancellation reason is required.' };
    }
    const res = await apiClient.post(
      `/orders/${encodeURIComponent(orderId)}/items/${encodeURIComponent(itemId)}/cancel/`,
      { reason: cleanReason, actorRole },
      { 'X-Portal-Role': actorRole }
    );
    if (res?.ok && res.data?.order) {
      const updatedOrder = res.data.order;
      setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
      broadcastRealtimeSync('orders');
      return { ok: true, order: updatedOrder };
    }
    return {
      ok: false,
      status: res?.status,
      error: res?.error || 'Could not cancel dish. Please try again.'
    };
  };

  const validateTableQR = async (tableNumber, qrCode = '') => {
    return apiClient.post('/qr/validate/', { tableNumber, qrCode }, { 'X-Portal-Role': 'Customer' });
  };

  const updateOrderNote = async (orderId, customerNote, { tableNumber = '', reservationId = '' } = {}) => {
    const cleanNote = String(customerNote || '').trim();
    if (!cleanNote) return { ok: false, error: 'Note text is required.' };
    setOrders((prev) =>
      prev.map((ord) => {
        const matchesId = orderId && ord.id === orderId;
        const matchesRes = reservationId && ord.reservationId === reservationId;
        const matchesTable = tableNumber && ord.tableNumber === tableNumber;
        if (matchesId || matchesRes || matchesTable) {
          return { ...ord, customerNote: cleanNote };
        }
        return ord;
      })
    );
    const res = await apiClient.post(
      `/orders/${encodeURIComponent(orderId || 'by-table')}/note/`,
      { customerNote: cleanNote, tableNumber, reservationId },
      { 'X-Portal-Role': 'Customer' }
    );
    if (res?.ok && Array.isArray(res.data?.orders)) {
      refreshOrders();
      broadcastRealtimeSync('orders');
      return { ok: true, orders: res.data.orders };
    }
    return res;
  };

  const submitOrderPayment = async (paymentPayload) => {
    const idemKey = paymentPayload.idempotencyKey || `pay-${paymentPayload.transactionId || Date.now()}`;
    const res = await apiClient.post(
      '/payments/',
      { ...paymentPayload, idempotencyKey: idemKey },
      {
        'X-Portal-Role': paymentPayload.actorRole || 'Customer',
        'X-Idempotency-Key': idemKey
      }
    );
    if (res?.ok && res.data?.payment) {
      setPayments(prev => [res.data.payment, ...prev]);
      setOrders(prev => prev.map(o => {
        const matchesOrder = paymentPayload.orderId && String(o.id) === String(paymentPayload.orderId);
        const matchesTable = !paymentPayload.orderId && paymentPayload.tableNumber &&
          String(o.tableNumber || '').replace(/^Table\s*/i, '').trim() === String(paymentPayload.tableNumber).replace(/^Table\s*/i, '').trim() &&
          String(o.paymentStatus || '').toLowerCase() !== 'paid';
        return (matchesOrder || matchesTable)
          ? { ...o, status: 'Completed', paymentStatus: 'Paid', paymentMethod: paymentPayload.method || o.paymentMethod }
          : o;
      }));
      if (paymentPayload.tableNumber) {
        writeTableStatusOverride(paymentPayload.tableNumber, 'Cleaning');
        updateTableStatus(paymentPayload.tableNumber, 'Cleaning');
      }
      refreshOrders();
      refreshBookings();
      broadcastRealtimeSync('all');
      return { ok: true, payment: res.data.payment };
    }
    return res;
  };

  const deleteOrder = (orderId) => {
    setOrders(prev => prev.filter(ord => ord.id !== orderId));
    addNotification("Order Removed", `Order #${orderId} has been deleted.`);
  };

  const updateOrderItems = (orderId, newItems) => {
    const formattedItems = newItems.map(item => ({
      id: item.id,
      name: item.name,
      category: item.category || "",
      price: item.price,
      qty: item.qty || 1,
      veg: item.veg !== false,
      customization: item.customization || item.customizations || "",
      notes: item.notes || "",
      customizations: item.customizations || item.customization || ""
    }));

    const totalAmount = formattedItems.reduce((sum, it) => sum + ((Number(it.price) || 0) * (Number(it.qty) || 1)), 0);
    const matchedTableNumber = (Array.isArray(orders) ? orders.find(o => o.id === orderId)?.tableNumber : "") || "";
    setOrders(prev => {
      const targetOrder = prev.find(o => o.id === orderId);
      if (!targetOrder) return prev;

      const oldSum = (targetOrder.items || []).reduce((sum, it) => sum + ((it.price || 0) * (it.qty || 1)), 0);
      const newSum = formattedItems.reduce((sum, it) => sum + ((it.price || 0) * (it.qty || 1)), 0);
      const diff = newSum - oldSum;

      if (diff !== 0 && targetOrder.sessionId) {
        setSessions(sPrev => sPrev.map(s => {
          if (s.sessionId === targetOrder.sessionId) {
            const newSubtotal = Math.max(0, s.subtotal + diff);
            const newTax = Number((newSubtotal * 0.09).toFixed(2));
            const newService = Number((newSubtotal * 0.10).toFixed(2));
            const grandTotal = Number((newSubtotal + newTax + newService - s.advancePayment).toFixed(2));
            return {
              ...s,
              subtotal: newSubtotal,
              tax: newTax,
              serviceCharge: newService,
              total: Math.max(0, grandTotal)
            };
          }
          return s;
        }));
      }

      return prev.map(ord => ord.id === orderId ? { ...ord, items: formattedItems, totalAmount } : ord);
    });

    pendingOrderUpdatesRef.current.set(String(orderId), {
      patch: { items: formattedItems, totalAmount },
      expiresAt: Date.now() + 15000
    });

    apiClient.patch(
      `/orders/${orderId}/`,
      {
        items: formattedItems,
        totalAmount,
        ...(matchedTableNumber ? { tableNumber: matchedTableNumber } : {})
      },
      { 'X-Portal-Role': 'Customer' }
    ).then((res) => {
      if (res?.ok && res.data?.order) {
        pendingOrderUpdatesRef.current.delete(String(orderId));
        setOrders(prev => prev.map(o => {
          if (o.id !== orderId) return o;
          return {
            ...res.data.order,
            userId: res.data.order.userId || o.userId,
            customerEmail: res.data.order.customerEmail || o.customerEmail,
            customerName: res.data.order.customerName || o.customerName,
            reservationId: res.data.order.reservationId || o.reservationId,
            placedBy: res.data.order.placedBy || o.placedBy,
          };
        }));
        broadcastRealtimeSync('orders');
      }
    });
  };

  // RESERVATION BOOKINGS (Synced with Django + Neon PostgreSQL)
  const addBooking = async (bookingData, { requirePersistence = false } = {}) => {
    const id = bookingData.id || generateBookingId();
    const qrCode = `${id}-QR-${String(bookingData.customerName || 'GUEST').replace(/\s+/g, '').toUpperCase()}`;
    const newBooking = {
      id,
      bookingRef: bookingData.bookingRef || id,
      qrCode,
      createdAt: new Date().toISOString(),
      status: bookingData.status || 'Confirmed',
      paymentStatus: bookingData.paymentStatus || 'Paid',
      advancePaid: bookingData.paidAmount ?? bookingData.bookingDepositAmount ?? bookingData.advancePaid ?? 0,
      tableNo: bookingData.tableNo || bookingData.table || 'T01',
      table: bookingData.table || bookingData.tableNo || 'T01',
      createdByPortal: bookingData.createdByPortal || 'Customer',
      ...bookingData
    };

    const res = await apiClient.post('/reservations/', newBooking);
    if (res?.status === 409) {
      return { ok: false, status: 409, error: res.error || 'Table already booked for this slot.' };
    }
    if (res?.ok && res.data?.reservation) {
      const savedBooking = res.data.reservation;
      upsertBookingState(savedBooking);
      const bookedTable = savedBooking.table || savedBooking.tableNo || newBooking.tableNo || newBooking.table;
      const isStaffBooking = String(savedBooking.createdByPortal || newBooking.createdByPortal || 'Customer').trim().toLowerCase() !== 'customer';
      if (bookedTable) {
        if (isStaffBooking || String(savedBooking.status || '').toLowerCase() === 'confirmed') {
          writeTableStatusOverride(bookedTable, 'Occupied');
          updateTableStatus(bookedTable, 'Occupied');
        } else {
          writeTableStatusOverride(bookedTable, null);
        }
      }
      addNotification('Reservation Confirmed', `Reservation ${savedBooking.bookingRef || id} saved for ${savedBooking.customerName}.`);
      broadcastRealtimeSync('all');
      return { ok: true, booking: savedBooking };
    }
    if (res?.ok === false) {
      if (requirePersistence || !res.fallback) {
        return { ok: false, status: res.status, error: res.error || 'Unable to save reservation.' };
      }
    }

    // Existing staff tools retain their offline draft behavior; customer bookings can opt into fail-closed persistence.
    upsertBookingState(newBooking);
    const offlineTable = newBooking.table || newBooking.tableNo;
    const isOfflineStaff = String(newBooking.createdByPortal || 'Customer').trim().toLowerCase() !== 'customer';
    if (offlineTable && (isOfflineStaff || String(newBooking.status || '').toLowerCase() === 'confirmed')) {
      writeTableStatusOverride(offlineTable, 'Occupied');
      updateTableStatus(offlineTable, 'Occupied');
    }
    addNotification('Reservation Received', `New reservation ${id} by ${newBooking.customerName}.`);
    broadcastRealtimeSync('all');
    return { ok: true, booking: newBooking, offline: true };
  };

  const confirmBooking = async (bookingId, actorPortal = 'Staff') => {
    const res = await apiClient.post(`/reservations/${encodeURIComponent(bookingId)}/confirm/`, { actorPortal });
    if (res?.status === 409) {
      return { ok: false, status: 409, error: res.error || 'Slot conflict prevents confirming.' };
    }
    if (res?.ok && res.data?.reservation) {
      const confirmedRes = res.data.reservation;
      upsertBookingState(confirmedRes);
      const confirmedTable = confirmedRes.table || confirmedRes.tableNo;
      if (confirmedTable) {
        writeTableStatusOverride(confirmedTable, 'Occupied');
        updateTableStatus(confirmedTable, 'Occupied');
      }
      addNotification('Booking Confirmed', `Reservation ${bookingId} confirmed.`);
      broadcastRealtimeSync('all');
      return { ok: true, booking: confirmedRes };
    }
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'Confirmed', qrStatus: 'Active' } : b))
    );
    addNotification('Booking Confirmed', `Reservation ${bookingId} confirmed.`);
    return { ok: true };
  };

  const cancelBooking = async (bookingId, reason = 'Cancelled by patron', actorPortal = 'Customer') => {
    const res = await apiClient.post(`/reservations/${encodeURIComponent(bookingId)}/cancel/`, {
      reason,
      actorPortal
    });
    if (res?.ok && res.data?.reservation) {
      upsertBookingState(res.data.reservation);
      addNotification('Booking Cancelled', `Reservation ${bookingId} has been cancelled.`);
      broadcastRealtimeSync('bookings');
      return { ok: true, booking: res.data.reservation };
    }
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? { ...b, status: 'Cancelled', qrStatus: 'Cancelled', cancelReason: reason }
          : b
      )
    );
    addNotification('Booking Cancelled', `Reservation ${bookingId} has been cancelled.`);
    return { ok: true };
  };

  const rescheduleBooking = async (bookingId, patch, actorPortal = 'Staff', { requirePersistence = false } = {}) => {
    const res = await apiClient.post(`/reservations/${encodeURIComponent(bookingId)}/reschedule/`, {
      ...patch,
      actorPortal
    });
    if (res?.status === 409) {
      return { ok: false, status: 409, error: res.error || 'Selected table and time slot is already booked.' };
    }
    if (res?.ok && res.data?.reservation) {
      upsertBookingState(res.data.reservation);
      addNotification('Reservation Rescheduled', `Reservation ${bookingId} updated.`);
      broadcastRealtimeSync('bookings');
      return { ok: true, booking: res.data.reservation };
    }
    if (res?.ok === false) {
      if (requirePersistence || !res.fallback) {
        return { ok: false, status: res.status, error: res.error || 'Unable to reschedule reservation.' };
      }
    }
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, ...patch, status: patch.status || 'Rescheduled', rescheduledBy: actorPortal } : b
      )
    );
    return { ok: true };
  };

  const updateBooking = async (bookingId, patch, actorPortal = 'Staff') => {
    const res = await apiClient.patch(`/reservations/${encodeURIComponent(bookingId)}/`, {
      ...patch,
      actorPortal
    });
    if (res?.status === 409) {
      return { ok: false, status: 409, error: res.error || 'Selected table and time slot is already booked.' };
    }
    if (res?.ok && res.data?.reservation) {
      upsertBookingState(res.data.reservation);
      broadcastRealtimeSync('bookings');
      return { ok: true, booking: res.data.reservation };
    }
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, ...patch } : b)));
    return { ok: true };
  };

  // WAITING LIST
  const addWaitingGuest = ({ name, phone, guests, waitTime = "15 mins", notes = "" }) => {
    const id = "W-" + Math.floor(100 + Math.random() * 900);
    const newGuest = {
      id,
      name,
      phone,
      guests,
      waitTime,
      notes,
      status: "Waiting",
      addedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setWaitingList(prev => [...prev, newGuest]);
    addNotification("Waiting Queue Updated", `${name} (${guests}) added to waitlist.`);
  };

  const updateWaitingStatus = (id, newStatus) => {
    setWaitingList(prev => prev.map(w => w.id === id ? { ...w, status: newStatus } : w));
  };

  // CART OPERATIONS
  const addToCart = (item, qty = 1, customizations = "", notes = "") => {
    setCart(prev => {
      const existing = prev.find(c => c.id === item.id && c.customizations === customizations);
      if (existing) {
        return prev.map(c => c === existing ? { ...c, qty: c.qty + qty, notes } : c);
      }
      return [...prev, { ...item, qty, customizations, notes }];
    });
  };

  const removeFromCart = (index) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const updateCartQty = (index, qty) => {
    if (qty <= 0) {
      removeFromCart(index);
    } else {
      setCart(prev => prev.map((c, i) => i === index ? { ...c, qty } : c));
    }
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (dishId) => {
    setWishlist(prev => prev.includes(dishId) ? prev.filter(id => id !== dishId) : [...prev, dishId]);
  };

  // INVENTORY OPERATIONS
  const updateInventoryStock = (itemId, change) => {
    setInventory(prev => prev.map(inv => {
      if (inv.id === itemId) {
        const newStock = Math.max(0, inv.stock + change);
        return {
          ...inv,
          stock: newStock,
          status: newStock <= inv.minStock ? "Low Stock" : "Optimal"
        };
      }
      return inv;
    }));
  };

  const addNotification = (title, message) => {
    const newNotif = {
      id: Date.now(),
      title,
      message,
      time: "Just now",
      unread: true
    };
    setNotifications(prev => [newNotif, ...prev.slice(0, 19)]);
  };

  const markNotificationRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: false } : n));
  };

  const value = {
    // Current User
    currentUser,
    login,
    logout,
    updateUserProfile,

    // Tables
    tables,
    updateTableStatus,
    assignTableWaiter,

    // Sessions
    sessions,
    startTableSession,
    settleSessionPayment,
    completeSessionAndCleanTable,

    // Bookings
    bookings,
    addBooking,
    confirmBooking,
    cancelBooking,
    rescheduleBooking,
    updateBooking,
    refreshBookings,

    // Orders & Payments
    orders,
    payments,
    placeOrder,
    submitWaiterOrder,
    updateOrderItems,
    updateOrderStatus,
    cancelOrderItem,
    updateOrderNote,
    deleteOrder,
    refreshOrders,
    submitOrderPayment,
    validateTableQR,

    // Menu
    menuItems,
    setMenuItems,

    // Waiting list
    waitingList,
    addWaitingGuest,
    updateWaitingStatus,

    // Offers & Discounts
    offers,
    setOffers,
    appliedCoupon,
    setAppliedCoupon,

    // Reviews & Complaints
    reviews,
    setReviews,
    complaints,
    setComplaints,

    // Inventory
    inventory,
    updateInventoryStock,

    // Cart & Wishlist
    cart,
    addToCart,
    removeFromCart,
    updateCartQty,
    clearCart,
    wishlist,
    toggleWishlist,

    // Notifications
    notifications,
    addNotification,
    markNotificationRead
  };

  return React.createElement(AppContext.Provider, { value }, children);
};

export const useAppStore = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppStore must be used within an AppProvider');
  }
  return context;
};
