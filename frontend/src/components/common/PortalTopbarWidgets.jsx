import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  Bell,
  Calendar,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Flame,
  Package
} from 'lucide-react';
import { useAppStore } from '../../store/store';

export const LiveClockPill = ({
  iconClassName = 'text-[#D94B68]',
  borderClassName = 'border-[#FAE0E1]'
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const formattedTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  return (
    <div
      className={`bg-white border ${borderClassName} shadow-xs px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-[#2D2528] select-none whitespace-nowrap tabular-nums`}
      title={now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
    >
      <Clock className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${iconClassName}`} />
      <span>{formattedTime}</span>
    </div>
  );
};

const formatNotifTime = (isoOrLabel, fallback = 'Live', nowMs = Date.now()) => {
  if (!isoOrLabel) return fallback;
  const parsed = Date.parse(isoOrLabel);
  if (Number.isFinite(parsed)) {
    const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return new Date(parsed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return String(isoOrLabel);
};

const readJsonSafe = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const PortalNotificationBell = ({
  role = 'admin',
  onNavigate,
  onOpen,
  accentColor = '#5B1123',
  badgeBgClass = 'bg-[#941B3B]',
  buttonClassName = 'w-9 h-9 rounded-full bg-white border border-[#EFE6DE] hover:bg-[#FDF2F4] text-[#5B1123]',
  title = 'Notifications'
}) => {
  const {
    orders = [],
    bookings = [],
    payments = [],
    refreshOrders,
    refreshBookings,
    refreshPayments
  } = useAppStore();

  const [open, setOpen] = useState(false);
  const [syncTick, setSyncTick] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const readStorageKey = `lunar_read_notifications_${role}_v1`;

  const [readIds, setReadIds] = useState(() => {
    const saved = readJsonSafe(readStorageKey, []);
    return new Set(Array.isArray(saved) ? saved : []);
  });

  useEffect(() => {
    const saved = readJsonSafe(readStorageKey, []);
    setReadIds(new Set(Array.isArray(saved) ? saved : []));
  }, [readStorageKey]);

  const dropdownRef = useRef(null);

  useEffect(() => {
    const intervalMs = open ? 1000 : 10000;
    const id = window.setInterval(() => setNowTick(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    const syncAll = () => {
      refreshOrders?.();
      refreshBookings?.();
      refreshPayments?.();
      setSyncTick((t) => t + 1);
    };
    syncAll();

    const bump = () => setSyncTick((t) => t + 1);
    const handleRealtime = () => syncAll();

    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncAll();
      }
    }, 5000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncAll();
    };

    let bc = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('lunar_realtime_sync');
        bc.onmessage = handleRealtime;
      }
    } catch {
      // ignore
    }

    window.addEventListener('focus', syncAll);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('storage', syncAll);
    window.addEventListener('lunar-realtime-sync', syncAll);
    window.addEventListener('lunar-kitchen-stock-issues-updated', bump);
    window.addEventListener('lunar-kitchen-stock-requests-updated', bump);
    window.addEventListener('lunar-manager-stock-updated', bump);
    window.addEventListener('lunar-manager-stock-resolved', bump);
    window.addEventListener('lunar-waiter-assignments-updated', bump);
    return () => {
      window.clearInterval(pollId);
      window.removeEventListener('focus', syncAll);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('storage', syncAll);
      window.removeEventListener('lunar-realtime-sync', syncAll);
      window.removeEventListener('lunar-kitchen-stock-issues-updated', bump);
      window.removeEventListener('lunar-kitchen-stock-requests-updated', bump);
      window.removeEventListener('lunar-manager-stock-updated', bump);
      window.removeEventListener('lunar-manager-stock-resolved', bump);
      window.removeEventListener('lunar-waiter-assignments-updated', bump);
      try {
        bc?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  const persistReadIds = (nextSet) => {
    setReadIds(nextSet);
    try {
      localStorage.setItem(readStorageKey, JSON.stringify(Array.from(nextSet).slice(-150)));
    } catch {
      // ignore storage errors
    }
  };

  const notifications = useMemo(() => {
    const toTs = (val) => {
      const parsed = Date.parse(val || '');
      return Number.isFinite(parsed) ? parsed : 0;
    };

    const list = [];
    const sortedOrders = [...(orders || [])].sort(
      (a, b) => toTs(b.updatedAt || b.createdAt) - toTs(a.updatedAt || a.createdAt)
    );
    const sortedBookings = [...(bookings || [])].sort(
      (a, b) => toTs(b.updatedAt || b.createdAt) - toTs(a.updatedAt || a.createdAt)
    );
    const sortedPayments = [...(payments || [])].sort(
      (a, b) => toTs(b.updatedAt || b.createdAt) - toTs(a.updatedAt || a.createdAt)
    );

    const stockIssuesRaw = readJsonSafe('lunar_manager_stock_issues_v2', []);
    const reportedStockRaw = readJsonSafe('lunar_kitchen_reported_issues_v1', []);

    const mergeAndSortStock = (primary, secondary = []) => {
      const seen = new Set();
      const merged = [];
      [...(Array.isArray(primary) ? primary : []), ...(Array.isArray(secondary) ? secondary : [])].forEach((item) => {
        if (!item) return;
        const key = item.id || `${item.ingredient}-${item.issueType}-${item.createdAt || ''}`;
        if (seen.has(key)) return;
        seen.add(key);
        merged.push(item);
      });
      return merged.sort((a, b) => toTs(b.updatedAt || b.createdAt) - toTs(a.updatedAt || a.createdAt));
    };

    const stockIssues = mergeAndSortStock(stockIssuesRaw, reportedStockRaw);
    const reportedStock = mergeAndSortStock(reportedStockRaw);

    if (role === 'kitchen') {
      sortedOrders
        .filter((o) => ['placed', 'pending', 'preparing', 'on hold', 'delayed'].includes(String(o.status || '').toLowerCase()))
        .slice(0, 6)
        .forEach((o) => {
          const st = String(o.status || '').toLowerCase();
          const isDelayed = st === 'delayed';
          const isNew = st === 'placed' || st === 'pending';
          const table = o.tableNumber || o.table || 'Table';
          const itemCount = Array.isArray(o.items) ? o.items.reduce((s, it) => s + (Number(it.qty) || 1), 0) : 0;
          const rawIso = o.updatedAt || o.createdAt;
          list.push({
            id: `kitchen-order-${o.id}-${st}-${itemCount}`,
            title: isDelayed ? `Delayed Order: ${o.id}` : isNew ? `New Order: ${o.id}` : `Order ${o.id} (${o.status})`,
            message: `${table}${itemCount ? ` • ${itemCount} item(s)` : ''}${o.customerName ? ` • ${o.customerName}` : ''}`,
            time: formatNotifTime(rawIso, o.time || 'Active', nowTick),
            ts: toTs(rawIso),
            kind: isDelayed ? 'urgent' : isNew ? 'rush' : 'warning',
            tab: 'orders-kds'
          });
        });

      reportedStock
        .slice(0, 4)
        .forEach((iss) => {
          const rawIso = iss.updatedAt || iss.createdAt;
          list.push({
            id: `kitchen-stock-${iss.id}-${iss.status}`,
            title: `Stock ${iss.status || 'Pending'}: ${iss.ingredient}`,
            message: `${iss.issueType || 'Stock Issue'} • Req: ${iss.requiredQty || 'N/A'}`,
            time: formatNotifTime(rawIso, 'Today', nowTick),
            ts: toTs(rawIso),
            kind: String(iss.status || '').toLowerCase() === 'resolved' ? 'success' : 'warning',
            tab: 'inventory'
          });
        });
    } else if (role === 'waiter') {
      sortedOrders
        .filter((o) => ['ready', 'delayed', 'placed', 'pending', 'preparing', 'on hold'].includes(String(o.status || '').toLowerCase()))
        .slice(0, 6)
        .forEach((o) => {
          const st = String(o.status || '').toLowerCase();
          const table = o.tableNumber || o.table || 'Table';
          const itemCount = Array.isArray(o.items) ? o.items.reduce((s, it) => s + (Number(it.qty) || 1), 0) : 0;
          const rawIso = o.updatedAt || o.createdAt;
          list.push({
            id: `waiter-order-${o.id}-${st}-${itemCount}`,
            title:
              st === 'ready'
                ? `${table}: Ready to Serve (${o.id})`
                : st === 'delayed'
                ? `${table}: Order Delayed (${o.id})`
                : `${table}: ${o.status || 'Placed'} (${o.id})`,
            message: `${o.customerName || 'Guest'} • ₹${Math.round(Number(o.totalAmount) || 0)}`,
            time: formatNotifTime(rawIso, o.time || 'Active', nowTick),
            ts: toTs(rawIso),
            kind: st === 'ready' ? 'success' : st === 'delayed' ? 'urgent' : 'warning',
            tab: 'my-orders'
          });
        });

      sortedBookings
        .filter((b) => ['confirmed', 'checked-in', 'pending'].includes(String(b.status || '').toLowerCase()))
        .slice(0, 4)
        .forEach((b) => {
          const rawIso = b.updatedAt || b.createdAt;
          list.push({
            id: `waiter-booking-${b.id}-${b.status}`,
            title: `Table ${b.tableNo || b.table || 'TBA'}: ${b.status}`,
            message: `${b.customerName || 'Guest'} • ${b.guests || `${b.guestsCount || 2} Guests`} (${b.time || 'Today'})`,
            time: formatNotifTime(rawIso, b.time || 'Today', nowTick),
            ts: toTs(rawIso),
            kind: 'info',
            tab: 'tables'
          });
        });
    } else if (role === 'receptionist') {
      sortedBookings
        .filter((b) => ['pending', 'confirmed', 'checked-in', 'rescheduled'].includes(String(b.status || '').toLowerCase()))
        .slice(0, 6)
        .forEach((b) => {
          const st = String(b.status || '').toLowerCase();
          const rawIso = b.updatedAt || b.createdAt;
          list.push({
            id: `recep-booking-${b.id}-${st}`,
            title: `${st === 'pending' ? 'New Reservation' : `Reservation ${b.status}`}: ${b.customerName || b.id}`,
            message: `Table ${b.tableNo || b.table || 'TBA'} • ${b.date || ''} ${b.time || ''} (${b.guestsCount || 2} Guests)`,
            time: formatNotifTime(rawIso, b.time || 'Today', nowTick),
            ts: toTs(rawIso),
            kind: st === 'pending' ? 'warning' : st === 'checked-in' ? 'success' : 'info',
            tab: 'reservations'
          });
        });

      sortedOrders
        .filter((o) => ['served', 'ready', 'delayed'].includes(String(o.status || '').toLowerCase()))
        .slice(0, 4)
        .forEach((o) => {
          const rawIso = o.updatedAt || o.createdAt;
          list.push({
            id: `recep-order-${o.id}-${o.status}`,
            title: `Table ${o.tableNumber || o.table || 'TBA'}: Order ${o.status}`,
            message: `${o.customerName || 'Guest'} • ₹${Math.round(Number(o.totalAmount) || 0)}`,
            time: formatNotifTime(rawIso, o.time || 'Active', nowTick),
            ts: toTs(rawIso),
            kind: 'info',
            tab: 'tables'
          });
        });
    } else {
      // Admin & Manager
      sortedOrders
        .filter((o) => ['placed', 'pending', 'preparing', 'on hold', 'delayed', 'ready', 'served'].includes(String(o.status || '').toLowerCase()))
        .slice(0, 5)
        .forEach((o) => {
          const st = String(o.status || '').toLowerCase();
          const itemCount = Array.isArray(o.items) ? o.items.reduce((s, it) => s + (Number(it.qty) || 1), 0) : 0;
          const rawIso = o.updatedAt || o.createdAt;
          list.push({
            id: `${role}-order-${o.id}-${st}-${itemCount}`,
            title: st === 'delayed' ? `Delayed Order: ${o.id}` : `Order ${o.id} (${o.status})`,
            message: `${o.tableNumber || o.table || 'Table'} • ${o.customerName || 'Guest'} • ₹${Math.round(Number(o.totalAmount) || 0)}`,
            time: formatNotifTime(rawIso, o.time || 'Active', nowTick),
            ts: toTs(rawIso),
            kind: st === 'delayed' ? 'urgent' : st === 'placed' ? 'rush' : 'info',
            tab: 'orders',
            subTab: 'order-mgmt'
          });
        });

      sortedBookings
        .filter((b) => ['pending', 'rescheduled', 'confirmed'].includes(String(b.status || '').toLowerCase()))
        .slice(0, 4)
        .forEach((b) => {
          const st = String(b.status || '').toLowerCase();
          const rawIso = b.updatedAt || b.createdAt;
          list.push({
            id: `${role}-booking-${b.id}-${st}`,
            title: `${st === 'pending' ? 'Pending Reservation' : `Reservation ${b.status}`}: ${b.customerName || b.id}`,
            message: `Table ${b.tableNo || b.table || 'TBA'} • ${b.date || ''} ${b.time || ''}`,
            time: formatNotifTime(rawIso, b.time || 'Today', nowTick),
            ts: toTs(rawIso),
            kind: st === 'pending' ? 'warning' : 'info',
            tab: 'reservations',
            subTab: 'reservation-mgmt'
          });
        });

      if (role === 'manager' || role === 'admin') {
        stockIssues
          .filter((iss) => String(iss.status || '').toLowerCase() !== 'resolved')
          .slice(0, 4)
          .forEach((iss) => {
            const rawIso = iss.updatedAt || iss.createdAt;
            list.push({
              id: `${role}-stock-${iss.id}-${iss.status}`,
              title: `Stock Request: ${iss.ingredient}`,
              message: `${iss.priority || 'High'} • ${iss.requiredQty || iss.issueType || ''} (${iss.department || 'Kitchen'})`,
              time: formatNotifTime(rawIso, iss.time || 'Today', nowTick),
              ts: toTs(rawIso),
              kind: String(iss.priority || '').toLowerCase() === 'urgent' ? 'urgent' : 'warning',
              tab: 'stock-issues'
            });
          });
      }

      sortedPayments
        .filter((p) => ['pending', 'paid'].includes(String(p.status || '').toLowerCase()))
        .slice(0, 3)
        .forEach((p) => {
          const st = String(p.status || '').toLowerCase();
          const rawIso = p.updatedAt || p.createdAt;
          list.push({
            id: `${role}-payment-${p.id}-${st}`,
            title: st === 'paid' ? `Payment Received: ${p.orderId || p.id}` : `Pending Payment: ${p.orderId || p.id}`,
            message: `₹${Math.round(Number(p.amount) || 0)} • ${p.method || 'Pending'}`,
            time: formatNotifTime(rawIso, p.status || 'Pending', nowTick),
            ts: toTs(rawIso),
            kind: st === 'paid' ? 'payment' : 'warning',
            tab: 'payments'
          });
        });
    }

    return list.sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 12);
  }, [role, orders, bookings, payments, syncTick, nowTick]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.has(n.id)).length,
    [notifications, readIds]
  );

  const handleMarkAllRead = () => {
    const next = new Set(readIds);
    notifications.forEach((n) => next.add(n.id));
    persistReadIds(next);
  };

  const handleNotificationClick = (notif) => {
    const next = new Set(readIds);
    next.add(notif.id);
    persistReadIds(next);
    setOpen(false);
    if (onNavigate && notif.tab) {
      onNavigate(notif.tab, notif.subTab, notif);
    }
  };

  const renderIcon = (kind) => {
    switch (kind) {
      case 'urgent':
      case 'rush':
        return <Flame className="w-4 h-4" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4" />;
      case 'payment':
        return <CreditCard className="w-4 h-4" />;
      case 'stock':
        return <Package className="w-4 h-4" />;
      case 'table':
        return <Armchair className="w-4 h-4" />;
      case 'booking':
        return <Calendar className="w-4 h-4" />;
      default:
        return <ChefHat className="w-4 h-4" />;
    }
  };

  const iconBgClass = (kind) => {
    if (kind === 'urgent' || kind === 'rush') return 'bg-[#FEE2E2] text-[#DC2626]';
    if (kind === 'warning') return 'bg-[#FEF3C7] text-[#D97706]';
    if (kind === 'success') return 'bg-[#DCFCE7] text-[#16A34A]';
    return 'bg-[#FDF2F4] text-[#5B1123]';
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) {
            refreshOrders?.();
            refreshBookings?.();
            refreshPayments?.();
            onOpen?.();
          }
        }}
        className={`${buttonClassName} flex items-center justify-center transition-colors shadow-2xs cursor-pointer relative`}
        aria-label={title}
        title={title}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full ${badgeBgClass} text-white text-[10px] font-bold flex items-center justify-center shadow-xs border border-white`}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[370px] bg-white rounded-2xl border border-[#EFE6DE] shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFE6DE]">
            <div className="flex items-center gap-2 min-w-0">
              <Bell className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
              <span className="font-bold text-sm text-[#33151C] truncate">{title}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FDE8EC] text-[#BE123C] whitespace-nowrap shrink-0">
                {unreadCount} New
              </span>
            </div>
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-semibold hover:underline cursor-pointer whitespace-nowrap shrink-0"
                style={{ color: accentColor }}
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="space-y-2 mt-3 max-h-80 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#817773]">
                All caught up! No active alerts right now.
              </p>
            ) : (
              notifications.map((notif) => {
                const isUnread = !readIds.has(notif.id);
                return (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleNotificationClick(notif)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all text-xs flex items-start gap-2.5 cursor-pointer hover:border-[#5B1123]/40 hover:shadow-2xs ${
                      isUnread
                        ? 'bg-[#FFF9F5] border-[#F6D5B0]'
                        : 'bg-white border-[#EFE6DE] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${iconBgClass(notif.kind)}`}>
                      {renderIcon(notif.kind)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-[#33151C] truncate">{notif.title}</p>
                        <span className="text-[10px] font-medium text-[#817773] whitespace-nowrap shrink-0">
                          {notif.time}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6C5A59] mt-0.5 leading-snug line-clamp-2">{notif.message}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="pt-2.5 mt-3 border-t border-[#EFE6DE] flex items-center justify-between text-[11px] text-[#817773]">
            <span>Click any alert to open details</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-semibold hover:underline cursor-pointer"
              style={{ color: accentColor }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
