export const KITCHEN_TIMER_STATE_KEY = 'lunar_kitchen_timer_state';
export const KITCHEN_TIMER_BY_ORDER_KEY = 'lunar_kitchen_timer_by_order_v1';

export const computeRemainingSeconds = (entry, defaultSeconds = 1800) => {
  if (!entry || typeof entry.baseSeconds !== 'number') {
    if (entry && typeof entry.secondsLeft === 'number') {
      if (!entry.isRunning) return Math.max(0, Math.round(entry.secondsLeft));
      const elapsed = Math.max(0, Math.floor((Date.now() - (Number(entry.updatedAt) || Date.now())) / 1000));
      return Math.max(0, Math.round(entry.secondsLeft) - elapsed);
    }
    return defaultSeconds;
  }
  const base = Math.max(0, Math.round(entry.baseSeconds));
  if (!entry.isRunning) return base;
  const elapsed = Math.max(0, Math.floor((Date.now() - (Number(entry.updatedAt) || Date.now())) / 1000));
  return Math.max(0, base - elapsed);
};

export const readAllOrderTimers = () => {
  try {
    const raw = localStorage.getItem(KITCHEN_TIMER_BY_ORDER_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const readOrderTimerState = (orderId) => {
  if (!orderId) return null;
  const all = readAllOrderTimers();
  if (all[orderId]) return all[orderId];
  try {
    const raw = localStorage.getItem(KITCHEN_TIMER_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.orderId === orderId) return parsed;
  } catch {}
  return null;
};

export const readLatestTimerForOrders = (orderIds = []) => {
  const all = readAllOrderTimers();
  const ids = (Array.isArray(orderIds) ? orderIds : []).filter(Boolean);
  for (const id of ids) {
    if (all[id]) return all[id];
  }
  try {
    const raw = localStorage.getItem(KITCHEN_TIMER_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && (!parsed.orderId || ids.length === 0 || ids.includes(parsed.orderId))) {
      return parsed;
    }
  } catch {}
  return null;
};

export const saveOrderTimerState = (orderId, isRunning, secondsLeft) => {
  try {
    const safeSeconds = Math.max(0, Math.round(Number(secondsLeft) || 0));
    const payload = {
      orderId: orderId || null,
      isRunning: Boolean(isRunning),
      baseSeconds: safeSeconds,
      secondsLeft: safeSeconds,
      updatedAt: Date.now()
    };
    if (orderId) {
      const all = readAllOrderTimers();
      all[orderId] = payload;
      localStorage.setItem(KITCHEN_TIMER_BY_ORDER_KEY, JSON.stringify(all));
    }
    localStorage.setItem(KITCHEN_TIMER_STATE_KEY, JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent('lunar-kitchen-timer-sync', { detail: payload }));
    return payload;
  } catch {
    return null;
  }
};
