export const ORDER_STAGE_KEY = 'lunar_order_stage';
export const QR_VERIFIED_KEY = 'lunar_qr_verified';
export const QR_SELECTED_DISHES_KEY = 'lunar_qr_selected_dishes';
export const QR_ORDER_ID_KEY = 'lunar_qr_order_id';
export const QR_PAYMENT_RECEIPT_KEY = 'lunar_qr_payment_receipt';
export const DEACTIVATED_QR_KEY = 'lunar_deactivated_qr_bookings_v1';

export const normalizeTableCode = (val) => {
  if (!val) return '';
  const clean = String(val).replace(/^Table\s*/i, '').replace('-', '').trim().toUpperCase();
  if (/^\d+$/.test(clean)) return `T${clean.padStart(2, '0')}`;
  return clean;
};

export const readVerifiedQrSession = () => {
  try {
    const raw = sessionStorage.getItem(QR_VERIFIED_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const readScopedSessionValue = (key, scope) => {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!scope) return parsed;
    if (
      parsed &&
      (!scope.userId || parsed.userId === scope.userId) &&
      (!scope.bookingId || parsed.bookingId === scope.bookingId) &&
      (!scope.tableNo || normalizeTableCode(parsed.tableNo) === normalizeTableCode(scope.tableNo))
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

export const writeScopedSessionValue = (key, scope, valueKey, value) => {
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        userId: scope?.userId || null,
        bookingId: scope?.bookingId || null,
        tableNo: normalizeTableCode(scope?.tableNo) || null,
        [valueKey]: value
      })
    );
  } catch {}
};

export const readOrderStage = (scope) => {
  const record = readScopedSessionValue(ORDER_STAGE_KEY, scope);
  return record?.stage || 'selecting';
};

export const writeOrderStage = (scope, stage) => {
  writeScopedSessionValue(ORDER_STAGE_KEY, scope, 'stage', stage);
};

export const readPaymentReceipt = (scope) => {
  const record = readScopedSessionValue(QR_PAYMENT_RECEIPT_KEY, scope);
  return record?.receipt || null;
};

export const writePaymentReceipt = (scope, receipt) => {
  writeScopedSessionValue(QR_PAYMENT_RECEIPT_KEY, scope, 'receipt', receipt);
};

export const clearAllOrderFlowStorage = () => {
  try {
    sessionStorage.removeItem('lunar_active_table');
    sessionStorage.removeItem(QR_VERIFIED_KEY);
    sessionStorage.removeItem(QR_SELECTED_DISHES_KEY);
    sessionStorage.removeItem(QR_ORDER_ID_KEY);
    sessionStorage.removeItem(ORDER_STAGE_KEY);
    sessionStorage.removeItem(QR_PAYMENT_RECEIPT_KEY);
    localStorage.removeItem('lunar_pending_dishes');
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('lunar_ordered_dishes_')) {
        localStorage.removeItem(key);
      }
    });
  } catch {}
};

export const markQrBookingDeactivated = ({ bookingId, tableNo } = {}) => {
  try {
    const cleanId = bookingId ? String(bookingId).trim() : '';
    const cleanTable = normalizeTableCode(tableNo);
    const raw = localStorage.getItem(DEACTIVATED_QR_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(list) ? [...list] : [];
    if (cleanId && !next.some((entry) => entry?.bookingId === cleanId)) {
      next.push({ bookingId: cleanId, tableNo: cleanTable, deactivatedAt: new Date().toISOString() });
    }
    localStorage.setItem(DEACTIVATED_QR_KEY, JSON.stringify(next.slice(-100)));
    window.dispatchEvent(new CustomEvent('lunar-qr-deactivated', { detail: { bookingId: cleanId, tableNo: cleanTable } }));
  } catch {}
};

export const isQrBookingDeactivated = (bookingId) => {
  if (!bookingId) return false;
  try {
    const raw = localStorage.getItem(DEACTIVATED_QR_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) && list.some((entry) => entry?.bookingId === String(bookingId).trim());
  } catch {
    return false;
  }
};

