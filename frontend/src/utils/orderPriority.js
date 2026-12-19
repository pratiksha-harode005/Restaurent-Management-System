import { useEffect, useState } from 'react';
import { computeRemainingSeconds, readOrderTimerState } from './kitchenTimerStorage';

const DEFAULT_PREP_SECONDS = 1800; // 30 minutes

const priorityFromRank = (rank) => {
  if (rank > 6) return 'High';
  if (rank >= 4) return 'Medium';
  return 'Normal';
};

const isGenericCustomerName = (name) => {
  const n = String(name || '').trim().toLowerCase();
  return !n || n === 'customer' || n === 'guest' || n.startsWith('table ');
};

const getTimestampMs = (entry) => {
  const raw = entry?.createdAt || entry?.placedAt || entry?.date || '';
  const ts = raw ? Date.parse(raw) : NaN;
  return Number.isFinite(ts) ? ts : 0;
};

export const getCustomerBookingRank = (order, bookings = [], orders = []) => {
  if (!order) return 0;

  const bookingList = Array.isArray(bookings) ? bookings : [];
  const orderList = Array.isArray(orders) ? orders : [];

  const linkedBooking = order.reservationId || order.bookingId
    ? bookingList.find((b) => String(b.id) === String(order.reservationId || order.bookingId))
    : null;

  const rawName = String(order.customerName || order.customer || linkedBooking?.customerName || '').trim().toLowerCase();
  const customerName = isGenericCustomerName(rawName) ? '' : rawName;
  const email = String(order.customerEmail || linkedBooking?.email || '').trim().toLowerCase();
  const userId = order.userId || linkedBooking?.userId || null;

  if (!customerName && !email && !userId) return 0;

  const matchesSameCustomer = (entry) => {
    if (!entry) return false;

    const eEmail = String(entry.email || entry.customerEmail || '').trim().toLowerCase();
    if (email && eEmail) return eEmail === email;

    if (userId && entry.userId) return String(entry.userId) === String(userId);

    const eNameRaw = String(entry.customerName || entry.customer || '').trim().toLowerCase();
    const eName = isGenericCustomerName(eNameRaw) ? '' : eNameRaw;
    if (customerName && eName) return eName === customerName;

    return false;
  };

  // Match non-cancelled bookings for this customer sorted oldest -> newest
  const matchedBookings = bookingList
    .filter((b) => String(b?.status || '').toLowerCase() !== 'cancelled' && matchesSameCustomer(b))
    .sort((a, b) => getTimestampMs(a) - getTimestampMs(b));

  if (matchedBookings.length > 0 && linkedBooking) {
    const idx = matchedBookings.findIndex((b) => String(b.id) === String(linkedBooking.id));
    if (idx !== -1) return idx + 1;
  }

  // Otherwise rank by chronological order sequence for this customer (1st, 2nd, 3rd = Normal; 4th-6th = Medium; 7th+ = High)
  const matchedOrders = orderList
    .filter((o) => !['cancelled', 'rejected'].includes(String(o?.status || '').toLowerCase()) && matchesSameCustomer(o))
    .sort((a, b) => getTimestampMs(a) - getTimestampMs(b));

  if (matchedOrders.length > 0) {
    const idx = matchedOrders.findIndex((o) => String(o.id) === String(order.id));
    if (idx !== -1) return idx + 1;
  }

  if (matchedBookings.length > 0) {
    return matchedBookings.length;
  }

  return 0;
};

export const computeOrderWaitingPriority = (order, nowMs = Date.now(), bookings = [], orders = []) => {
  if (!order) return 'Normal';

  const st = String(order.status || '').trim().toLowerCase();
  if (st === 'delayed') {
    return 'High';
  }

  // 1. Primary rule: Customer's chronological booking/order rank (1-3 Normal, 4-6 Medium, >6 High)
  const rank = getCustomerBookingRank(order, bookings, orders);
  if (rank > 0) {
    return priorityFromRank(rank);
  }

  // 2. Static mock rows without createdAt/customer history preserve their preset priority
  const rawCreated = order.createdAt || order.placedAt;
  const createdMs = rawCreated ? Date.parse(rawCreated) : NaN;
  if (!Number.isFinite(createdMs)) {
    return order.priority || 'Normal';
  }

  // 3. Fallback for active orders without customer history: timer / waiting escalation
  if (['completed', 'served', 'cancelled', 'rejected'].includes(st)) {
    return order.priority || 'Normal';
  }
  if (['preparing', 'on hold', 'ready', 'ready to serve'].includes(st) && order.id) {
    const timerEntry = readOrderTimerState(order.id);
    if (timerEntry) {
      const remaining = computeRemainingSeconds(timerEntry, DEFAULT_PREP_SECONDS);
      const elapsedSeconds = Math.max(0, DEFAULT_PREP_SECONDS - remaining);
      const mins = Math.floor(elapsedSeconds / 60);
      if (mins > 6) return 'High';
      if (mins >= 4) return 'Medium';
      return 'Normal';
    }
  }
  const elapsedMinutes = Math.floor(Math.max(0, nowMs - createdMs) / 60000);
  if (elapsedMinutes > 6) return 'High';
  if (elapsedMinutes >= 4) return 'Medium';
  return 'Normal';
};

export const usePriorityNowTick = (intervalMs = 5000) => {
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const bump = () => setNowTick(Date.now());
    const id = window.setInterval(bump, intervalMs);
    window.addEventListener('storage', bump);
    window.addEventListener('lunar-kitchen-timer-sync', bump);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('storage', bump);
      window.removeEventListener('lunar-kitchen-timer-sync', bump);
    };
  }, [intervalMs]);

  return nowTick;
};
