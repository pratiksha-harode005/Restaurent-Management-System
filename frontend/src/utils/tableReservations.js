import { allTables } from '../data/restaurantTables';

const DEFAULT_TABLE_WAITERS = ['Rahul Mehta', 'Pooja Singh', 'Amit Sharma', 'Vikas Verma', 'Priya Nair'];

import { indoorTables, outdoorTables } from '../data/restaurantTables';

export const TABLE_STATUS_OVERRIDES_KEY = 'lunar_table_status_overrides_v1';

export const normalizeTableNumber = (value) => {
  const clean = String(value || '').replace(/^Table\s*/i, '').replace(/-/g, '').trim().toUpperCase();
  const digits = clean.match(/\d+/)?.[0];
  return digits ? `T${digits.padStart(2, '0')}` : clean;
};

export const readTableStatusOverrides = () => {
  try {
    const raw = localStorage.getItem(TABLE_STATUS_OVERRIDES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const writeTableStatusOverride = (tableNo, status) => {
  const key = normalizeTableNumber(tableNo);
  if (!key) return {};
  const next = { ...readTableStatusOverrides() };
  if (status) {
    next[key] = status;
  } else {
    delete next[key];
  }
  try {
    localStorage.setItem(TABLE_STATUS_OVERRIDES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('lunar-table-status-updated', { detail: { tableNo: key, status: status || null } }));
  } catch {}
  return next;
};

const toLocalDateKey = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const getActiveReservationForTable = (bookings = [], tableId) => {
  const tableNumber = normalizeTableNumber(tableId);
  const todayKey = toLocalDateKey(new Date());
  const matches = (Array.isArray(bookings) ? bookings : []).filter((booking) => {
    const status = String(booking.status || '').toLowerCase();
    if (['cancelled', 'completed'].includes(status)) return false;
    if (normalizeTableNumber(booking.tableNo || booking.table) !== tableNumber) return false;
    if (status === 'checked-in' || status === 'seated') return true;
    const bDateKey = toLocalDateKey(booking.normalizedDate || booking.date);
    if (bDateKey && todayKey && bDateKey < todayKey) return false;
    return true;
  });
  if (!matches.length) return null;
  return matches.sort((a, b) => {
    const timeA = new Date(a.updatedAt || a.createdAt || a.date || 0).getTime() || 0;
    const timeB = new Date(b.updatedAt || b.createdAt || b.date || 0).getTime() || 0;
    return timeB - timeA;
  })[0];
};

const getBookingDurationLabel = (booking) => {
  if (!booking) return '';
  const minutesValue = booking.durationMinutes ?? booking.duration_minutes;
  if (minutesValue !== undefined && minutesValue !== null && minutesValue !== '') {
    const totalMinutes = Number(minutesValue);
    if (Number.isSafeInteger(totalMinutes) && totalMinutes >= 0) {
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      if (!hours) return `${minutes} min`;
      if (!minutes) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
      return `${hours} hr ${minutes} min`;
    }
  }
  const legacyDuration = booking.duration || booking.bookingDuration;
  if (legacyDuration !== undefined && legacyDuration !== null && legacyDuration !== '') {
    return String(legacyDuration);
  }
  return '2 hours';
};

const isBookingTimeReached = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return false;
  const parsed = new Date(`${dateStr} ${timeStr}`);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = Date.now();
  return now >= parsed.getTime() && now <= parsed.getTime() + 2 * 60 * 60 * 1000;
};

export const buildReservationMonitoringRows = (bookings = [], statusOverrides = {}) => {
  const mergedOverrides = { ...readTableStatusOverrides(), ...statusOverrides };
  return allTables.slice(0, 16).map((table, index) => {
    const id = normalizeTableNumber(table.id);
    const booking = getActiveReservationForTable(bookings, id);
    const bookingStatus = String(booking?.status || '').toLowerCase();
    const guestCount = booking ? String(booking.guests || '').replace(/\D/g, '') : '';
    const baseCapacity = Number(table.capacity || 4);
    const capacity = guestCount ? `${guestCount} / ${baseCapacity}` : String(baseCapacity);

    const isStaffCreated = Boolean(
      booking?.createdByPortal &&
      String(booking.createdByPortal).trim().toLowerCase() !== 'customer'
    );
    const derivedStatus = booking
      ? (
          bookingStatus === 'checked-in' ||
          bookingStatus === 'seated' ||
          isStaffCreated ||
          isBookingTimeReached(booking?.date, booking?.time)
            ? 'Occupied'
            : 'Reserved'
        )
      : 'Available';
    const overrideStatus = mergedOverrides[id];
    const resolvedStatus =
      overrideStatus && !(booking && overrideStatus === 'Available')
        ? overrideStatus
        : derivedStatus;

    return {
      id,
      diningArea: table.isOutdoor ? 'Outdoor' : 'Indoor',
      capacity,
      displayCapacity: capacity,
      baseCapacity,
      status: resolvedStatus,
      guestName: booking?.customerName || 'No Active Guest',
      bookingId: booking?.id || booking?.bookingRef || 'Open',
      reservationId: booking?.id || 'Available',
      assignedWaiter: DEFAULT_TABLE_WAITERS[index % DEFAULT_TABLE_WAITERS.length],
      bookingDate: booking?.date || '',
      bookingTime: booking?.time || '',
      bookingDuration: getBookingDurationLabel(booking),
      bookingCreatedAt: booking?.updatedAt || booking?.createdAt || '',
      specialRequests: booking?.specialRequests || booking?.specialRequest || '',
      guestCount: guestCount ? Number(guestCount) : null
    };
  });
};

export const getTableAdvanceDeduction = (tableNo, tables = []) => {
  const cleanTbl = String(tableNo || '').replace(/^Table\s*/i, '').trim().toUpperCase();
  const tblNum = parseInt(cleanTbl.replace(/\D/g, ''), 10);

  let assignmentCap = null;
  try {
    const rawAssignments = localStorage.getItem('lunar_table_waiter_assignments_v1');
    if (rawAssignments) {
      const parsed = JSON.parse(rawAssignments);
      const entry = parsed?.[cleanTbl] || Object.values(parsed || {}).find(
        (t) => String(t?.number || t?.id || '').replace(/^Table\s*/i, '').trim().toUpperCase() === cleanTbl
      );
      if (entry && Number(entry.capacity || entry.seats) > 0) {
        assignmentCap = Number(entry.capacity || entry.seats);
      }
    }
  } catch {
    // ignore storage errors
  }

  const floorTable = [...indoorTables, ...outdoorTables].find(
    (t) => String(t.id || '').toUpperCase() === cleanTbl
  );

  const matched = Array.isArray(tables)
    ? tables.find(
        (t) =>
          Number(t.number) === tblNum ||
          String(t.id || '').toUpperCase() === cleanTbl ||
          String(t.tableNo || '').toUpperCase() === cleanTbl
      )
    : null;

  const seats = (floorTable?.capacity ? Number(floorTable.capacity) : null)
    || assignmentCap
    || Number(matched?.capacity || matched?.seats || 4);
  const deduction = seats >= 6 ? 500 : seats >= 4 ? 200 : 100;
  return { seats, deduction };
};

export const shouldDeductTableAdvance = (order, bookings = []) => {
  if (!order) return true;
  const placedByWaiter = String(order.placedBy || '').toLowerCase().includes('waiter');
  const resId = String(order.reservationId || '').trim();
  if (!resId) {
    return !placedByWaiter;
  }
  const matchedBooking = Array.isArray(bookings)
    ? bookings.find((b) => String(b.id) === resId || String(b.bookingRef) === resId)
    : null;
  if (!matchedBooking) {
    return !placedByWaiter;
  }
  const portal = String(matchedBooking.createdByPortal || 'Customer').trim().toLowerCase();
  if (portal !== 'customer') return false;
  const deposit = Number(matchedBooking.bookingDepositAmount ?? matchedBooking.paidAmount ?? 0);
  const payStatus = String(matchedBooking.paymentStatus || '').toLowerCase();
  if (deposit <= 0 && payStatus !== 'paid') return false;
  return true;
};

export const getOrderNetAmount = (rawAmount, status, tableNo, tables = [], options = {}) => {
  const base = Number(rawAmount) || 0;
  if (String(status || '').toLowerCase() !== 'completed') return base;
  if (options?.order && !shouldDeductTableAdvance(options.order, options.bookings)) {
    return base;
  }
  const { deduction } = getTableAdvanceDeduction(tableNo, tables);
  return Math.max(0, base - deduction);
};
