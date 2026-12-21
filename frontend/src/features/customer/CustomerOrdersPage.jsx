import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import CustomerNavTabs from '../../components/layout/CustomerNavTabs';
import OrderPaymentModal from '../../components/common/OrderPaymentModal';
import FoodTypeSymbol, { resolveDishIsVeg } from '../../components/common/FoodTypeSymbol';
import { useAppStore } from '../../store/store';
import {
  readVerifiedQrSession,
  readOrderStage,
  writeOrderStage,
  readPaymentReceipt,
  writePaymentReceipt,
  clearAllOrderFlowStorage,
  markQrBookingDeactivated,
  normalizeTableCode,
  QR_ORDER_ID_KEY
} from '../../utils/orderFlowStorage';
import {
  computeRemainingSeconds,
  readLatestTimerForOrders,
  KITCHEN_TIMER_STATE_KEY,
  KITCHEN_TIMER_BY_ORDER_KEY
} from '../../utils/kitchenTimerStorage';
import { writeTableStatusOverride, getTableAdvanceDeduction } from '../../utils/tableReservations';
import {
  Calendar,
  Clock,
  Utensils,
  UtensilsCrossed,
  CreditCard,
  X,
  Info,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  ChefHat,
  CheckCircle2,
  Trash2,
  Users,
  MapPin,
  CalendarCheck,
  ExternalLink,
  Printer,
  Receipt
} from 'lucide-react';

// Exact baseline orders and bookings matching Reference Image
const REFERENCE_ORDERS = [
  {
    id: "REF-1",
    dateTime: "Nov 22, 2026 • 09:30 AM",
    type: "dining",
    details: "Grilled Herb Chicken (Round 1)",
    qty: 1,
    amount: 46.00,
    period: "today"
  },
  {
    id: "REF-2",
    dateTime: "Nov 22, 2026 • 10:15 AM",
    type: "booking",
    details: "Table T01 • 2 People",
    qty: "-",
    amount: 0.00,
    period: "today"
  },
  {
    id: "REF-3",
    dateTime: "Nov 22, 2026 • 12:30 PM",
    type: "dining",
    details: "Dry-Aged Mocha Ribeye (Round 2)",
    qty: 2,
    amount: 96.00,
    period: "today"
  },
  {
    id: "REF-4",
    dateTime: "Nov 21, 2026 • 07:45 PM",
    type: "dining",
    details: "Classic Caesar Salad",
    qty: 1,
    amount: 18.00,
    period: "today"
  },
  {
    id: "REF-5",
    dateTime: "Nov 20, 2026 • 08:20 PM",
    type: "dining",
    details: "Grilled Herb Chicken (Round 3)",
    qty: 1,
    amount: 46.00,
    period: "today"
  },
  {
    id: "REF-6",
    dateTime: "Nov 19, 2026 • 01:15 PM",
    type: "booking",
    details: "Table T02 • 4 People",
    qty: "-",
    amount: 0.00,
    period: "previous"
  },
  {
    id: "REF-7",
    dateTime: "Nov 18, 2026 • 08:10 PM",
    type: "dining",
    details: "Margherita Pizza",
    qty: 1,
    amount: 36.00,
    period: "previous"
  },
  {
    id: "REF-8",
    dateTime: "Nov 15, 2026 • 07:30 PM",
    type: "dining",
    details: "Pasta Alfredo",
    qty: 1,
    amount: 42.00,
    period: "previous"
  },
  {
    id: "REF-9",
    dateTime: "Nov 14, 2026 • 09:00 AM",
    type: "booking",
    details: "Table T03 • 2 People",
    qty: "-",
    amount: 0.00,
    period: "previous"
  },
  {
    id: "REF-10",
    dateTime: "Nov 12, 2026 • 08:45 PM",
    type: "dining",
    details: "Chocolate Lava Cake",
    qty: 1,
    amount: 52.00,
    period: "previous"
  },
  {
    id: "REF-11",
    dateTime: "Nov 10, 2026 • 08:00 PM",
    type: "cancelled",
    details: "Table T06 • 6 People (Cancelled)",
    qty: "-",
    amount: 0.00,
    period: "previous"
  }
];

const MENU_STATION_CATEGORIES = [
  'Main Course',
  'Vegetarian',
  'Beverages',
  'Italian',
  'American',
  'Japanese',
  'Chinese',
  'Desserts',
  'Combo',
  'Promo'
];

const resolveOrderStation = (item) => {
  if (item?.category && MENU_STATION_CATEGORIES.includes(item.category)) return item.category;
  if (item?.station && MENU_STATION_CATEGORIES.includes(item.station)) return item.station;
  const d = String(item?.details || '').toLowerCase();
  if (d.includes('combo') || d.includes('platter') || d.includes('thali')) return 'Combo';
  if (d.includes('promo') || d.includes('offer')) return 'Promo';
  if (d.includes('coffee') || d.includes('tea') || d.includes('mocktail') || d.includes('lassi') || d.includes('wine') || d.includes('juice') || d.includes('cappuccino') || d.includes('pellegrino')) return 'Beverages';
  if (d.includes('tiramisu') || d.includes('cake') || d.includes('cheesecake') || d.includes('chocolate') || d.includes('dessert') || d.includes('lava')) return 'Desserts';
  if (d.includes('sushi') || d.includes('ramen') || d.includes('tempura') || d.includes('teriyaki')) return 'Japanese';
  if (d.includes('dim sum') || d.includes('noodles') || d.includes('manchurian') || d.includes('fried rice')) return 'Chinese';
  if (d.includes('burger') || d.includes('fries') || d.includes('wings') || d.includes('tacos') || d.includes('nachos') || d.includes('sandwich')) return 'American';
  if (d.includes('pizza') || d.includes('pasta') || d.includes('risotto') || d.includes('fettuccine') || d.includes('lasagna') || d.includes('parmigiana') || d.includes('bruschetta')) return 'Italian';
  if (d.includes('veg') || d.includes('paneer') || d.includes('salad') || d.includes('mushroom') || d.includes('tofu')) return 'Vegetarian';
  return 'Main Course';
};

const resolveOrderStatusInfo = (item) => {
  const raw = item?.status
    ? String(item.status)
    : item?.isPending
      ? 'Preparing'
      : item?.type === 'cancelled'
        ? 'Cancelled'
        : 'Served';
  const s = raw.toLowerCase();
  if (s === 'delayed') {
    return { label: 'Delayed', cls: 'bg-[#FEECEB] text-[#DC2626] border-[#FBC5C2]' };
  }
  if (s === 'preparing' || s === 'in progress') {
    return { label: raw, cls: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]' };
  }
  if (s === 'ready') {
    return { label: raw, cls: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' };
  }
  if (s === 'cancelled') {
    return { label: raw, cls: 'bg-[#FEECEB] text-[#DC2626] border-[#FBC5C2]' };
  }
  if (s === 'pending' || s === 'placed') {
    return { label: raw, cls: 'bg-[#FFF4E5] text-[#B45309] border-[#FDE1BF]' };
  }
  return { label: raw, cls: 'bg-[#E8F8EE] text-[#16A34A] border-[#BFF0D2]' };
};

// Swipeable table row component (Swipe LHS <-> RHS triggers delete; delete icon removed per Req 1)
const SwipeableOrderRow = ({ item, onInitiateDelete, renderOrderTypeBadge }) => {
  const [startX, setStartX] = useState(0);
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Touch event handlers for mobile
  const handleTouchStart = (e) => {
    setStartX(e.touches[0].clientX);
    setIsDragging(true);
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    const diff = e.touches[0].clientX - startX;
    if (Math.abs(diff) < 130) {
      setOffsetX(diff);
    }
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (Math.abs(offsetX) > 60) {
      onInitiateDelete(item);
    }
    setOffsetX(0);
  };

  // Mouse drag handlers for desktop / trackpad
  const handleMouseDown = (e) => {
    if (e.button !== 0) return; // Only main left click
    setStartX(e.clientX);
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const diff = e.clientX - startX;
    if (Math.abs(diff) < 130) {
      setOffsetX(diff);
    }
  };

  const handleMouseUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (Math.abs(offsetX) > 60) {
      onInitiateDelete(item);
    }
    setOffsetX(0);
  };

  const handleMouseLeave = () => {
    if (isDragging) {
      setIsDragging(false);
      setOffsetX(0);
    }
  };

  return (
    <tr
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      className={`group relative transition-all duration-150 select-none ${
        item.isPending
          ? 'bg-[#FFFBEB]/70 hover:bg-[#FEF3C7]/80'
          : 'hover:bg-[#FAF5F2]'
      } ${Math.abs(offsetX) > 40 ? 'bg-[#FEECEB] border-l-4 border-r-4 border-[#DC2626]' : ''}`}
      style={{
        transform: offsetX !== 0 ? `translateX(${offsetX}px)` : 'none',
        transition: isDragging ? 'none' : 'transform 0.22s ease, background-color 0.2s ease',
      }}
    >
      {/* Time */}
      <td className="py-4 px-4 text-[#2D2224] whitespace-nowrap font-medium">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#D84E5F] shrink-0" />
          <span>{item.dateTime}</span>
          {item.isPending && (
            <span className="text-[10px] bg-[#FABE24] text-[#4A0D1B] font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider animate-pulse">
              New
            </span>
          )}
        </div>
      </td>

      {/* Order Type */}
      <td className="py-4 px-4 whitespace-nowrap">
        {renderOrderTypeBadge(item.type, item.category)}
      </td>

      {/* Station */}
      <td className="py-4 px-4 whitespace-nowrap">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF0EB] text-[#5B1121] border border-[#E8DDD8]">
          {resolveOrderStation(item)}
        </span>
      </td>

      {/* Order Details */}
      <td className="py-4 px-4 text-[#2D2224] font-medium">
        <div className="flex items-center gap-2 flex-wrap">
          {item.type !== 'booking' && !String(item.details || '').toLowerCase().startsWith('table ') && (
            <FoodTypeSymbol isVeg={resolveDishIsVeg(item.details, item.veg)} size="sm" />
          )}
          <span className={String(item.itemStatus || '').toLowerCase() === 'cancelled' ? 'line-through text-[#9CA3AF]' : ''}>
            {item.details}
          </span>
          {String(item.itemStatus || '').toLowerCase() === 'cancelled' && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
              Cancelled
            </span>
          )}
        </div>
        {String(item.itemStatus || '').toLowerCase() === 'cancelled' && item.cancelReason && (
          <p className="text-[11px] font-medium text-[#B91C1C] mt-1">
            Reason: {item.cancelReason}
          </p>
        )}
      </td>

      {/* Customization */}
      <td className="py-4 px-4 text-xs text-[#796B6E]">
        {(() => {
          const cleanNote =
            item.notes && !String(item.notes).startsWith('Customer QR Order for Table ')
              ? item.notes
              : '';
          const displayCustom = item.customization || cleanNote || item.specialRequests;
          return displayCustom ? (
            <span className="font-medium text-[#5B1121]">{displayCustom}</span>
          ) : (
            <span className="italic text-[#A99B9A]">Standard</span>
          );
        })()}
      </td>

      {/* Qty */}
      <td className="py-4 px-4 text-center text-[#2D2224] font-medium">
        {item.qty}
      </td>

      {/* Amount */}
      <td className="py-4 px-4 text-right pr-6 font-bold text-[#2D2224]">
        ₹{Number(item.amount || 0).toFixed(2)}
      </td>
    </tr>
  );
};

// Swipeable mobile card component (Swipe left/right or tap Trash triggers delete confirmation)
const SwipeableMobileOrderCard = ({ item, onInitiateDelete, renderOrderTypeBadge }) => {
  const [startX, setStartX] = useState(0);
  const [startY, setStartY] = useState(0);
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHorizontalLocked, setIsHorizontalLocked] = useState(false);

  const resetDrag = () => {
    setIsDragging(false);
    setIsHorizontalLocked(false);
    setOffsetX(0);
  };

  const finalizeDrag = () => {
    if (!isDragging) return;
    const triggered = Math.abs(offsetX) > 55;
    resetDrag();
    if (triggered) {
      onInitiateDelete(item);
    }
  };

  const handleTouchStart = (e) => {
    if (e.target.closest('button')) return;
    setStartX(e.touches[0].clientX);
    setStartY(e.touches[0].clientY);
    setIsDragging(true);
    setIsHorizontalLocked(false);
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    const diffX = e.touches[0].clientX - startX;
    const diffY = e.touches[0].clientY - startY;

    if (!isHorizontalLocked) {
      if (Math.abs(diffY) > 10 && Math.abs(diffY) > Math.abs(diffX)) {
        resetDrag();
        return;
      }
      if (Math.abs(diffX) > 8) {
        setIsHorizontalLocked(true);
      } else {
        return;
      }
    }

    const clamped = Math.max(-130, Math.min(130, diffX));
    setOffsetX(clamped);
  };

  const handleMouseDown = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    setStartX(e.clientX);
    setStartY(e.clientY);
    setIsDragging(true);
    setIsHorizontalLocked(true);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const diffX = e.clientX - startX;
    setOffsetX(Math.max(-130, Math.min(130, diffX)));
  };

  const isDeleteThreshold = Math.abs(offsetX) > 40;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={finalizeDrag}
      onTouchCancel={resetDrag}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={finalizeDrag}
      onMouseLeave={() => { if (isDragging) finalizeDrag(); }}
      className={`rounded-2xl border p-3.5 space-y-2 select-none touch-pan-y ${
        isDeleteThreshold
          ? 'bg-[#FEECEB] border-[#DC2626]'
          : item.isPending
          ? 'bg-[#FFFBEB]/70 border-[#FDE68A]'
          : 'bg-[#FFFCFA] border-[#EFE6DE]'
      }`}
      style={{
        transform: offsetX !== 0 ? `translateX(${offsetX}px)` : 'none',
        transition: isDragging ? 'none' : 'transform 0.22s ease, background-color 0.2s ease',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            {item.type !== 'booking' && !String(item.details || '').toLowerCase().startsWith('table ') && (
              <FoodTypeSymbol isVeg={resolveDishIsVeg(item.details, item.veg)} size="sm" />
            )}
            <p className={`font-semibold text-sm leading-snug ${String(item.itemStatus || '').toLowerCase() === 'cancelled' ? 'line-through text-[#9CA3AF]' : 'text-[#2D2224]'}`}>
              {item.details}
            </p>
            {String(item.itemStatus || '').toLowerCase() === 'cancelled' && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                Cancelled
              </span>
            )}
          </div>
          {String(item.itemStatus || '').toLowerCase() === 'cancelled' && item.cancelReason && (
            <p className="text-[11px] font-medium text-[#B91C1C] mt-0.5">
              Reason: {item.cancelReason}
            </p>
          )}
          <div className="flex items-center gap-1.5 text-[11px] text-[#796B6E] mt-1">
            <Calendar className="w-3 h-3 text-[#D84E5F] shrink-0" />
            <span className="truncate">{item.dateTime}</span>
          </div>
        </div>
        <div className="text-right shrink-0">
          <span className="font-bold text-sm text-[#5B1121]">
            ₹{Number(item.amount || 0).toFixed(2)}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#F5EDE8]">
        <div className="flex items-center gap-2 flex-wrap">
          {renderOrderTypeBadge(item.type, item.category)}
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FAF0EB] text-[#5B1121]">
            Qty: {item.qty}
          </span>
          {isDeleteThreshold && (
            <span className="text-[10px] font-bold text-[#DC2626] uppercase tracking-wide">
              Release to Delete
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onInitiateDelete(item)}
          aria-label={`Remove ${item.details}`}
          className="p-1.5 rounded-full text-[#9E7C76] hover:text-[#DC2626] hover:bg-[#FEECEB] transition-colors cursor-pointer"
          title="Remove item"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

// Comprehensive menu lookup to guarantee 100% synchronization between MenuPage and CustomerOrdersPage
const MENU_PRICE_LOOKUP = {
  'truffle risotto': { name: 'Truffle Risotto', price: 420.00 },
  'slow-cooked osso buco': { name: 'Slow-Cooked Osso Buco', price: 560.00 },
  'fettuccine alfredo': { name: 'Fettuccine Alfredo', price: 380.00 },
  'spaghetti carbonara': { name: 'Spaghetti Carbonara', price: 360.00 },
  'lasagna bolognese': { name: 'Lasagna Bolognese', price: 400.00 },
  'chicken milanese': { name: 'Chicken Milanese', price: 380.00 },
  'seafood risotto': { name: 'Seafood Risotto', price: 480.00 },
  'grilled salmon': { name: 'Grilled Salmon', price: 520.00 },
  'eggplant parmigiana': { name: 'Eggplant Parmigiana', price: 340.00 },
  'margherita pizza': { name: 'Margherita Pizza', price: 320.00 },
  'truffle pizza': { name: 'Truffle Pizza', price: 480.00 },
  'prosciutto pizza': { name: 'Prosciutto Pizza', price: 420.00 },
  'quattro formaggi': { name: 'Quattro Formaggi', price: 390.00 },
  'diavola pizza': { name: 'Diavola Pizza', price: 410.00 },
  'vegetariana pizza': { name: 'Vegetariana Pizza', price: 350.00 },
  'caprese salad': { name: 'Caprese Salad', price: 240.00 },
  'mediterranean salad': { name: 'Mediterranean Salad', price: 260.00 },
  'vegetable risotto': { name: 'Vegetable Risotto', price: 380.00 },
  'garden fresh pasta': { name: 'Garden Fresh Pasta', price: 320.00 },
  'stuffed mushrooms': { name: 'Stuffed Mushrooms', price: 280.00 },
  'grilled vegetables platter': { name: 'Grilled Vegetables Platter', price: 310.00 },
  'classic tiramisu': { name: 'Classic Tiramisu', price: 260.00 },
  'panna cotta al limone': { name: 'Panna Cotta al Limone', price: 240.00 },
  'torta al cioccolato': { name: 'Torta al Cioccolato', price: 290.00 },
  'cannoli siciliani': { name: 'Cannoli Siciliani', price: 250.00 },
  'affogato al caffè': { name: 'Affogato al Caffè', price: 220.00 },
  'chianti classico riserva': { name: 'Chianti Classico Riserva', price: 650.00 },
  'barolo docg': { name: 'Barolo DOCG', price: 850.00 },
  'pinot grigio delle venezie': { name: 'Pinot Grigio delle Venezie', price: 520.00 },
  'prosecco superiore': { name: 'Prosecco Superiore', price: 480.00 },
  'aperol spritz': { name: 'Aperol Spritz', price: 380.00 },
  'negroni classico': { name: 'Negroni Classico', price: 420.00 },
  'limoncello digestivo': { name: 'Limoncello Digestivo', price: 260.00 },
  'espresso romano': { name: 'Espresso Romano', price: 140.00 }
};

export const CustomerOrdersPage = () => {
  const { currentUser } = useAuth();
  const {
    orders,
    sessions,
    bookings,
    tables = [],
    payments = [],
    startTableSession,
    placeOrder,
    updateOrderItems,
    updateOrderStatus,
    deleteOrder,
    settleSessionPayment,
    updateBooking,
    submitOrderPayment,
    updateOrderNote
  } = useAppStore();

  const verifiedQr = readVerifiedQrSession();
  const [orderStage, setOrderStage] = useState(() => readOrderStage(verifiedQr));
  const [paymentReceipt, setPaymentReceipt] = useState(() => readPaymentReceipt(verifiedQr));
  const [paymentModalGroup, setPaymentModalGroup] = useState(null);
  const [invoiceModalData, setInvoiceModalData] = useState(null);

  // Header filter toggle: 'today' | 'previous'
  const [periodFilter, setPeriodFilter] = useState('today');

  // Category tab filter: 'all' | 'dining' | 'booking' | 'cancelled'
  const [activeTab, setActiveTab] = useState('all');

  // Card-level Status filter panel (non-dropdown pill bar triggered by Status button)
  const [openStatusCardId, setOpenStatusCardId] = useState(null);
  const [cardStatusFilter, setCardStatusFilter] = useState({});

  // 30-minute Preparing Time countdown timer (starts only after Kitchen accepts; pauses on Hold/Pause and stays synced across refreshes)
  const activeKitchenOrderIds = useMemo(
    () =>
      orders
        .filter((o) => ['preparing', 'on hold'].includes(String(o.status || '').toLowerCase()))
        .map((o) => o.id),
    [orders]
  );
  const hasPreparingOrder = activeKitchenOrderIds.length > 0;
  const hasAnyOnHoldOrder = useMemo(
    () => orders.some((o) => String(o.status || '').toLowerCase() === 'on hold') &&
          !orders.some((o) => String(o.status || '').toLowerCase() === 'preparing'),
    [orders]
  );
  const [prepSecondsLeft, setPrepSecondsLeft] = useState(() => {
    const saved = readLatestTimerForOrders([]);
    return saved ? computeRemainingSeconds(saved, 30 * 60) : 30 * 60;
  });
  const [isKitchenTimerPaused, setIsKitchenTimerPaused] = useState(() => {
    const saved = readLatestTimerForOrders([]);
    return saved ? saved.isRunning === false : false;
  });
  const prevHasPreparingRef = React.useRef(false);

  useEffect(() => {
    const applyTimerEntry = (entry) => {
      if (!entry) return;
      setIsKitchenTimerPaused(entry.isRunning === false);
      setPrepSecondsLeft(computeRemainingSeconds(entry, 30 * 60));
    };

    const existing = readLatestTimerForOrders(activeKitchenOrderIds);
    if (existing) {
      applyTimerEntry(existing);
    }

    const handleStorage = (e) => {
      if (e.key === KITCHEN_TIMER_STATE_KEY && e.newValue) {
        try {
          applyTimerEntry(JSON.parse(e.newValue));
        } catch {}
      } else if (e.key === KITCHEN_TIMER_BY_ORDER_KEY) {
        const latest = readLatestTimerForOrders(activeKitchenOrderIds);
        if (latest) applyTimerEntry(latest);
      }
    };
    const handleCustom = (e) => applyTimerEntry(e.detail);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('lunar-kitchen-timer-sync', handleCustom);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('lunar-kitchen-timer-sync', handleCustom);
    };
  }, [activeKitchenOrderIds]);

  useEffect(() => {
    if (hasPreparingOrder && !prevHasPreparingRef.current) {
      const saved = readLatestTimerForOrders(activeKitchenOrderIds);
      if (saved) {
        setPrepSecondsLeft(computeRemainingSeconds(saved, 30 * 60));
        setIsKitchenTimerPaused(saved.isRunning === false);
      } else {
        setPrepSecondsLeft(30 * 60);
        setIsKitchenTimerPaused(false);
      }
    }
    prevHasPreparingRef.current = hasPreparingOrder;
    if (!hasPreparingOrder || isKitchenTimerPaused || hasAnyOnHoldOrder) return;
    const timer = setInterval(() => {
      const saved = readLatestTimerForOrders(activeKitchenOrderIds);
      if (saved) {
        setPrepSecondsLeft(computeRemainingSeconds(saved, 30 * 60));
      } else {
        setPrepSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [hasPreparingOrder, isKitchenTimerPaused, hasAnyOnHoldOrder, activeKitchenOrderIds]);

  const formatPrepTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Customer Notes per order card
  const [noteInputs, setNoteInputs] = useState({});
  const [savedNotes, setSavedNotes] = useState(() => {
    try {
      const saved = localStorage.getItem('lunar_customer_order_notes_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [noteSavedId, setNoteSavedId] = useState(null);

  const handleNoteSubmit = async (e, groupId, groupObj = null) => {
    e.preventDefault();
    const text = (noteInputs[groupId] ?? savedNotes[groupId] ?? '').trim();
    if (!text) return;
    const nextNotes = { ...savedNotes, [groupId]: text };
    setSavedNotes(nextNotes);
    try {
      localStorage.setItem('lunar_customer_order_notes_v1', JSON.stringify(nextNotes));
    } catch {
      // ignore storage errors
    }
    if (typeof updateOrderNote === 'function') {
      const liveOrderId = groupObj?.items?.find((it) => it.rawOrderId)?.rawOrderId || '';
      await updateOrderNote(liveOrderId, text, {
        tableNumber: groupObj?.tableNumber || activeTable || '',
        reservationId: groupObj?.bookingId || ''
      });
    }
    setNoteSavedId(groupId);
    setTimeout(() => setNoteSavedId((prev) => (prev === groupId ? null : prev)), 2500);
  };

  // Requirement 3: Compact professional English warning card
  const [dishToDelete, setDishToDelete] = useState(null);
  const [deletedItemIds, setDeletedItemIds] = useState(new Set());
  const [deleteSuccessToast, setDeleteSuccessToast] = useState('');

  // Collapsed state map for individual request cards
  const [collapsedCardIds, setCollapsedCardIds] = useState(new Set());

  const toggleCard = (cardId) => {
    setCollapsedCardIds(prev => {
      const next = new Set(prev);
      if (next.has(cardId)) {
        next.delete(cardId);
      } else {
        next.add(cardId);
      }
      return next;
    });
  };

  // Pending dishes and direct orders
  const [pendingDishes, setPendingDishes] = useState(() => {
    try {
      const stored = localStorage.getItem('lunar_pending_dishes');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });
  const [kitchenOrderSuccess, setKitchenOrderSuccess] = useState(false);

  // Synchronize pendingDishes with localStorage on mount & when storage updates
  useEffect(() => {
    const syncPending = () => {
      try {
        const stored = localStorage.getItem('lunar_pending_dishes');
        setPendingDishes(stored ? JSON.parse(stored) : []);
      } catch (e) {
        setPendingDishes([]);
      }
    };

    syncPending();
    window.addEventListener('storage', syncPending);
    return () => window.removeEventListener('storage', syncPending);
  }, []);

  const activeTable = sessionStorage.getItem('lunar_active_table');

  // Active session strictly for current customer
  const userSession = sessions.find(s =>
    s.status === 'Active' && (
      (currentUser?.id && s.userId && s.userId === currentUser.id) ||
      (currentUser?.email && s.guestEmail && s.guestEmail.toLowerCase() === currentUser.email.toLowerCase()) ||
      (currentUser?.name && s.guestName && s.guestName.toLowerCase() === currentUser.name.toLowerCase())
    )
  ) || null;

  // Filter store bookings strictly for current customer
  const customerBookings = useMemo(() => {
    if (!currentUser) return [];
    const currentEmail = String(currentUser.email || '').trim().toLowerCase();
    const currentName = String(currentUser.name || '').trim().toLowerCase();
    return (bookings || []).filter((b) => {
      if (currentUser.id && b.userId && b.userId === currentUser.id) return true;
      if (currentEmail && b.email && String(b.email).trim().toLowerCase() === currentEmail) return true;
      if (!b.userId && !b.email && currentName && b.customerName && String(b.customerName).trim().toLowerCase() === currentName) return true;
      return false;
    });
  }, [bookings, currentUser]);

  // Filter store orders strictly for current customer
  const customerOrders = useMemo(() => {
    if (!currentUser) return [];
    const currentEmail = String(currentUser.email || '').trim().toLowerCase();
    const currentName = String(currentUser.name || '').trim().toLowerCase();
    const staffBookingIds = new Set(
      (bookings || [])
        .filter((b) => b.createdByPortal && String(b.createdByPortal).trim().toLowerCase() !== 'customer')
        .flatMap((b) => [String(b.id || ''), String(b.bookingRef || '')])
        .filter(Boolean)
    );
    const customerBookingIds = new Set(
      customerBookings
        .flatMap((b) => [String(b.id || ''), String(b.bookingRef || '')])
        .filter(Boolean)
    );
    return orders.filter(o => {
      if (o.reservationId && staffBookingIds.has(String(o.reservationId))) return false;
      if (o.reservationId && customerBookingIds.has(String(o.reservationId))) return true;
      if (o.bookingId && customerBookingIds.has(String(o.bookingId))) return true;
      if (currentUser.id && o.userId && o.userId === currentUser.id) return true;
      if (currentEmail && o.customerEmail && String(o.customerEmail).trim().toLowerCase() === currentEmail) return true;
      if (currentName && o.customerName && String(o.customerName).trim().toLowerCase() === currentName) return true;
      if (currentName && o.placedBy && String(o.placedBy).toLowerCase() === `customer (${currentName})`) return true;
      if (userSession && o.sessionId && o.sessionId === userSession.sessionId) return true;
      const oTable = normalizeTableCode(o.tableNumber || o.table);
      if (oTable) {
        const oCreatedMs = Date.parse(o.createdAt || o.updatedAt || 0) || 0;
        const matchesCustomerActiveTable = customerBookings.some((b) => {
          const st = String(b.status || '').toLowerCase();
          if (st === 'cancelled' || st === 'completed') return false;
          const bTable = normalizeTableCode(b.tableNo || b.table);
          if (!bTable || bTable !== oTable) return false;
          const bCreatedMs = Date.parse(b.createdAt || 0) || 0;
          return !bCreatedMs || !oCreatedMs || oCreatedMs >= bCreatedMs - 60000;
        });
        if (matchesCustomerActiveTable) return true;
      }
      return false;
    });
  }, [orders, bookings, customerBookings, currentUser, userSession]);

  const toLocalDateKey = (dateInput) => {
    if (!dateInput) return '';
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Group all orders and bookings by Request/Session (Separate Card per Request)
  const requestGroups = useMemo(() => {
    // 1. Identify active table and active booking
    const cleanActiveTable = String(activeTable || 'T08').replace(/^Table\s*/i, '').trim();

    // Find active booking in store for this customer or fallback to current table session
    const currentActiveBooking = customerBookings.find(b =>
      b.status !== 'Cancelled' && b.status !== 'Completed' && (
        (b.tableNo && b.tableNo.replace(/^Table\s*/i, '').trim() === cleanActiveTable) ||
        (b.id === 'BK-22481')
      )
    ) || customerBookings.find(b => (b.status === 'Confirmed' || b.status === 'Seated') && (b.tableNo || b.table))
      || customerBookings.find(b => !['cancelled', 'completed'].includes(String(b.status || '').toLowerCase()) && (b.tableNo || b.table))
      || {
      id: "BK-22481",
      tableNo: cleanActiveTable,
      date: "Nov 24, 2026",
      time: "07:30 PM",
      guests: "4 People",
      diningArea: "East Archway Salon",
      status: "Confirmed"
    };

    const currentBookingTable = String(currentActiveBooking.tableNo || cleanActiveTable).replace(/^Table\s*/i, '').trim();

    const now = new Date();
    const todayDateKey = toLocalDateKey(now);

    const paidOrderIdSet = new Set(
      (payments || [])
        .filter((p) => String(p?.status || '').toLowerCase() === 'paid' && p?.orderId)
        .map((p) => String(p.orderId))
    );
    const isOrderPaid = (order) =>
      String(order?.paymentStatus || '').toLowerCase() === 'paid' ||
      (order?.id && paidOrderIdSet.has(String(order.id)));
    const isClosedOrder = (order) => {
      const st = String(order?.status || '').trim().toLowerCase();
      if (st === 'cancelled' || st === 'rejected') return true;
      return st === 'completed' && isOrderPaid(order);
    };

    const tableOrdersToday = customerOrders.filter((order) => {
      const orderTable = String(order.tableNumber || '').replace(/^Table\s*/i, '').trim();
      const orderDateKey = toLocalDateKey(order.createdAt);
      const isPastDayOrder = Boolean(orderDateKey && todayDateKey && orderDateKey < todayDateKey);
      return !isPastDayOrder && (orderTable === currentBookingTable || orderTable === cleanActiveTable);
    });
    const hasOpenTableOrder = tableOrdersToday.some((o) => !isClosedOrder(o));
    const closedPaidDishKeys = new Set();
    let latestClosedTs = 0;
    tableOrdersToday.forEach((o) => {
      if (!isClosedOrder(o)) return;
      const ts = Date.parse(o.updatedAt || o.createdAt || '') || 0;
      if (ts > latestClosedTs) latestClosedTs = ts;
      (o.items || []).forEach((it) => {
        const k = String(it?.name || '').toLowerCase().trim();
        if (k) closedPaidDishKeys.add(k);
      });
    });

    // 2. Active Request items (for Today) - Grouped and deduplicated by dish name
    const activeDishesMap = new Map();

    // Map dishes selected in MenuPage for this active session
    pendingDishes.forEach((p, idx) => {
      const pTable = p.tableNo ? String(p.tableNo).replace(/^Table\s*/i, '').trim() : cleanActiveTable;
      if (!p.tableNo || pTable === cleanActiveTable || pTable === currentBookingTable) {
        const dishKey = (p.name || '').toLowerCase().trim();
        if (!dishKey) return;
        const pAddedTs = Date.parse(p.addedAt || p.createdAt || '') || 0;
        if (!hasOpenTableOrder && closedPaidDishKeys.has(dishKey) && pAddedTs <= latestClosedTs) {
          return;
        }
        const qty = Number(p.qty) || 1;
        const price = Number(p.price) || 0;

        if (activeDishesMap.has(dishKey)) {
          const existing = activeDishesMap.get(dishKey);
          existing.qty = Math.max(existing.qty, qty);
          existing.price = price || existing.price;
          existing.amount = Number((existing.price * existing.qty).toFixed(2));
          existing.category = p.category || existing.category || '';
          existing.customization = p.customization || existing.customization || '';
          existing.notes = p.notes || existing.notes || '';
        } else {
          const parsedAddedAt = p.addedAt ? new Date(p.addedAt) : null;
          const fallbackRealTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
          const displayRealTime =
            p.time && !String(p.time).toLowerCase().includes('just now')
              ? p.time
              : parsedAddedAt && !Number.isNaN(parsedAddedAt.getTime())
              ? parsedAddedAt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
              : fallbackRealTime;
          activeDishesMap.set(dishKey, {
            id: p.id || `pending-${idx}`,
            dateTime: displayRealTime,
            type: 'dining',
            category: p.category || '',
            details: p.name,
            customization: p.customization || '',
            notes: p.notes || '',
            qty: qty,
            price: price,
            veg: resolveDishIsVeg(p.name, p.veg),
            amount: Number((price * qty).toFixed(2)),
            period: 'today',
            isNew: true,
            originalPending: p
          });
        }
      }
    });

    const formatOrderDisplayDate = (order) => {
      if (order.createdAt) {
        const d = new Date(order.createdAt);
        if (!Number.isNaN(d.getTime())) {
          const datePart = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
          const timePart = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
          return { datePart, timePart, dateTime: `${datePart} • ${timePart}`, ts: d.getTime() };
        }
      }
      const fallbackDate = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
      const fallbackRealTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      const timeStr = order.time && !String(order.time).toLowerCase().includes('just now') ? order.time : fallbackRealTime;
      return {
        datePart: fallbackDate,
        timePart: timeStr,
        dateTime: timeStr,
        ts: 0
      };
    };

    const usedOrderIdsForToday = new Set();

    // Also link any store live orders placed for this table today without duplicating rows
    customerOrders.forEach(order => {
      const orderTable = String(order.tableNumber || '').replace(/^Table\s*/i, '').trim();
      const orderDateKey = toLocalDateKey(order.createdAt);
      const isPastDayOrder = Boolean(orderDateKey && todayDateKey && orderDateKey < todayDateKey);
      const matchesActiveBooking =
        currentActiveBooking?.id &&
        currentActiveBooking.id !== 'BK-22481' &&
        (String(order.reservationId || '') === String(currentActiveBooking.id) ||
          String(order.bookingId || '') === String(currentActiveBooking.id));
      if (!isPastDayOrder && !isClosedOrder(order) && (matchesActiveBooking || orderTable === currentBookingTable || orderTable === cleanActiveTable)) {
        usedOrderIdsForToday.add(order.id);
        const isCancelled = order.status === 'Cancelled' || order.status === 'Rejected';
        const { timePart: orderTimeStr } = formatOrderDisplayDate(order);
        (order.items || []).forEach((item, idx) => {
          const dishKey = (item.name || '').toLowerCase().trim();
          if (!dishKey) return;
          const qty = Number(item.qty) || 1;
          const price = Number(item.price) || 0;

          if (activeDishesMap.has(dishKey)) {
            const existing = activeDishesMap.get(dishKey);
            const existingTime = existing.originalOrder?.createdAt ? new Date(existing.originalOrder.createdAt).getTime() : 0;
            const incomingTime = order.createdAt ? new Date(order.createdAt).getTime() : 0;
            if (!existing.rawOrderId || incomingTime >= existingTime) {
              existing.rawOrderId = order.id;
              existing.originalOrder = order;
              existing.status = order.status || existing.status || 'Placed';
              existing.itemStatus = item.status || existing.itemStatus || 'Active';
              existing.cancelReason = item.cancelReason || existing.cancelReason || '';
              if (String(existing.itemStatus || '').toLowerCase() === 'cancelled') {
                existing.amount = 0;
              }
            }
            if (typeof existing.veg !== 'boolean') {
              existing.veg = resolveDishIsVeg(item.name, item.veg);
            }
            existing.category = existing.category || item.category || '';
            existing.customization = existing.customization || item.customization || '';
            if (!existing.notes && item.notes && !String(item.notes).startsWith('Customer QR Order for Table ')) {
              existing.notes = item.notes;
            }
          } else {
            const isItemCancelled = String(item.status || '').toLowerCase() === 'cancelled';
            activeDishesMap.set(dishKey, {
              id: `${order.id}-${idx}`,
              rawOrderId: order.id,
              dateTime: orderTimeStr,
              type: isCancelled || isItemCancelled ? 'cancelled' : 'dining',
              category: item.category || '',
              details: item.name,
              customization: item.customization || '',
              notes:
                item.notes && !String(item.notes).startsWith('Customer QR Order for Table ')
                  ? item.notes
                  : '',
              qty: qty,
              price: price,
              veg: resolveDishIsVeg(item.name, item.veg),
              amount: isItemCancelled ? 0 : Number((price * qty).toFixed(2)),
              period: 'today',
              status: order.status || 'Placed',
              itemStatus: item.status || 'Active',
              cancelReason: item.cancelReason || '',
              originalOrder: order,
              isNew: true
            });
          }
        });
      }
    });

    // 3. Ensure every dish selected in MenuPage (from lunar_ordered_dishes_${cleanActiveTable}) is included!
    try {
      const activeTableKey = `lunar_ordered_dishes_${cleanActiveTable}`;
      const selectedStored = localStorage.getItem(activeTableKey);
      if (selectedStored) {
        const selectedNames = JSON.parse(selectedStored);
        if (Array.isArray(selectedNames)) {
          selectedNames.forEach(rawName => {
            const dishKey = String(rawName).toLowerCase().trim();
            if (!hasOpenTableOrder && closedPaidDishKeys.has(dishKey)) return;
            if (dishKey && !activeDishesMap.has(dishKey)) {
              const menuDish = MENU_PRICE_LOOKUP[dishKey] || {
                name: dishKey.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
                price: 380.00
              };
              activeDishesMap.set(dishKey, {
                id: `ordered-${dishKey}`,
                dateTime: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
                type: 'dining',
                details: menuDish.name,
                qty: 1,
                price: menuDish.price,
                veg: resolveDishIsVeg(menuDish.name),
                amount: menuDish.price,
                period: 'today',
                isNew: true
              });
            }
          });
        }
      }
    } catch (e) {
      console.warn('Error reading ordered dishes:', e);
    }

    const activeItems = Array.from(activeDishesMap.values());

    const activeGroup = {
      id: `active-${currentActiveBooking.id}`,
      tableNumber: currentBookingTable,
      bookingId: currentActiveBooking.id,
      title: "Orders & Dining Ledger",
      area: currentActiveBooking.diningArea || "East Archway Salon",
      guests: currentActiveBooking.guests || "4 People",
      date: currentActiveBooking.date || "Nov 24, 2026",
      time: currentActiveBooking.time || "07:30 PM",
      status: "Active Request",
      period: "today",
      items: activeItems.filter(i => !deletedItemIds.has(i.id)),
      bookingDetails: currentActiveBooking
    };

    // 3. Previous Request Groups (Real past bookings & orders for the logged-in customer)
    const usedOrderIdsForPrevious = new Set();
    const mapOrderToItems = (order) => {
      const isCancelled = order.status === 'Cancelled' || order.status === 'Rejected';
      const { dateTime } = formatOrderDisplayDate(order);
      return (order.items || []).map((item, idx) => {
        const qty = Number(item.qty) || 1;
        const price = Number(item.price) || 0;
        const isItemCancelled = String(item.status || '').toLowerCase() === 'cancelled';
        return {
          id: `${order.id}-${idx}`,
          rawOrderId: order.id,
          dateTime,
          type: isCancelled || isItemCancelled ? 'cancelled' : 'dining',
          category: item.category || '',
          details: item.name,
          customization: item.customization || '',
          notes:
            item.notes && !String(item.notes).startsWith('Customer QR Order for Table ')
              ? item.notes
              : '',
          qty,
          price,
          veg: resolveDishIsVeg(item.name, item.veg),
          amount: isItemCancelled ? 0 : Number((price * qty).toFixed(2)),
          status: order.status || 'Completed',
          itemStatus: item.status || 'Active',
          cancelReason: item.cancelReason || '',
          originalOrder: order,
          period: 'previous'
        };
      });
    };

    const previousBookingGroups = customerBookings
      .filter(b => b.id !== currentActiveBooking.id)
      .map(b => {
        const bTable = String(b.tableNo || b.table || 'T01').replace(/^Table\s*/i, '').trim();
        const bDateKey = toLocalDateKey(b.date || b.createdAt);
        const matchingOrders = customerOrders.filter(o => {
          if (usedOrderIdsForToday.has(o.id) || usedOrderIdsForPrevious.has(o.id)) return false;
          if ((o.reservationId && o.reservationId === b.id) || (o.bookingId && o.bookingId === b.id)) return true;
          if (b.sessionId && o.sessionId && o.sessionId === b.sessionId) return true;
          const oTable = String(o.tableNumber || '').replace(/^Table\s*/i, '').trim();
          const oDateKey = toLocalDateKey(o.createdAt);
          return oTable === bTable && (!bDateKey || !oDateKey || oDateKey === bDateKey);
        });

        const bItems = [];
        matchingOrders.forEach(o => {
          usedOrderIdsForPrevious.add(o.id);
          bItems.push(...mapOrderToItems(o));
        });

        const isBookingCancelled = String(b.status || '').toLowerCase() === 'cancelled';
        if (isBookingCancelled && bItems.length === 0) {
          bItems.push({
            id: `booking-cancelled-${b.id}`,
            dateTime: `${b.date || 'Recent'} • ${b.time || '07:30 PM'}`,
            type: 'cancelled',
            details: `Table ${bTable} • ${b.guests || '2 People'} (Cancelled)`,
            qty: '-',
            amount: 0,
            status: 'Cancelled',
            period: 'previous'
          });
        }

        const sortTs = b.createdAt ? new Date(b.createdAt).getTime() || 0 : (b.date ? new Date(b.date).getTime() || 0 : 0);

        return {
          id: `prev-${b.id}`,
          tableNumber: bTable,
          bookingId: b.id,
          title: isBookingCancelled ? "Table Reservation Request" : "Orders & Dining Ledger",
          area: b.diningArea || b.diningPreference || "Main Dining",
          guests: b.guests || "2 People",
          date: b.date || "Recent Visit",
          time: b.time || "07:30 PM",
          status: isBookingCancelled ? 'Cancelled' : (b.status || 'Completed'),
          period: "previous",
          items: bItems.filter(i => !deletedItemIds.has(i.id)),
          bookingDetails: b,
          sortTs
        };
      });

    // Group any remaining real customer orders (e.g. direct QR/dine-in orders without a booking)
    const remainingOrders = customerOrders.filter(
      o => !usedOrderIdsForToday.has(o.id) && !usedOrderIdsForPrevious.has(o.id)
    );
    const remainingOrderGroupsMap = new Map();
    remainingOrders.forEach(order => {
      const oTable = String(order.tableNumber || 'T01').replace(/^Table\s*/i, '').trim();
      const { datePart, timePart, ts } = formatOrderDisplayDate(order);
      const oDateKey = toLocalDateKey(order.createdAt) || datePart;
      const groupKey = order.sessionId || `${oTable}_${oDateKey}`;
      if (!remainingOrderGroupsMap.has(groupKey)) {
        remainingOrderGroupsMap.set(groupKey, {
          id: `prev-orders-${groupKey}`,
          tableNumber: oTable,
          bookingId: order.bookingId || null,
          title: "Orders & Dining Ledger",
          area: "Main Dining",
          guests: "1 Guest",
          date: datePart,
          time: timePart,
          status: order.status === 'Cancelled' || order.status === 'Rejected' ? 'Cancelled' : 'Completed',
          period: "previous",
          items: [],
          sortTs: ts
        });
      }
      const grp = remainingOrderGroupsMap.get(groupKey);
      grp.items.push(...mapOrderToItems(order));
      if (ts > grp.sortTs) grp.sortTs = ts;
      if (order.status && order.status !== 'Cancelled' && order.status !== 'Rejected') {
        grp.status = order.status;
      }
    });

    const previousGroups = [
      ...previousBookingGroups,
      ...Array.from(remainingOrderGroupsMap.values()).map(g => ({
        ...g,
        items: g.items.filter(i => !deletedItemIds.has(i.id))
      }))
    ].sort((a, b) => (b.sortTs || 0) - (a.sortTs || 0));

    return {
      today: activeGroup.items.length > 0 ? [activeGroup] : [],
      previous: previousGroups
    };
  }, [activeTable, customerBookings, currentUser, pendingDishes, customerOrders, payments, deletedItemIds]);

  const syncedPaidOrderIdsRef = useRef(new Set());
  useEffect(() => {
    const isCompletedStage = orderStage === 'completed';
    const isPaidStage = orderStage === 'paid' && Boolean(paymentReceipt);
    if (!isCompletedStage && !isPaidStage) return;
    const todayGroup = requestGroups.today?.[0];
    if (!todayGroup) return;
    const gTable = normalizeTableCode(todayGroup.tableNumber);
    const matchingOrders = (customerOrders || []).filter((o) => {
      const st = String(o.status || '').toLowerCase();
      if (st === 'cancelled' || st === 'rejected') return false;
      const oTable = normalizeTableCode(o.tableNumber || o.table);
      const matchesBooking = Boolean(
        todayGroup.bookingId &&
        todayGroup.bookingId !== 'BK-22481' &&
        (o.reservationId === todayGroup.bookingId || o.bookingId === todayGroup.bookingId)
      );
      return matchesBooking || (gTable && oTable === gTable);
    });
    matchingOrders.forEach((ord) => {
      const stageKey = `${ord.id}:${orderStage}`;
      if (syncedPaidOrderIdsRef.current.has(stageKey)) return;
      const needsComplete = String(ord.status || '').toLowerCase() !== 'completed';
      const needsPay = isPaidStage && String(ord.paymentStatus || '').toLowerCase() !== 'paid';
      if (!needsComplete && !needsPay) return;
      syncedPaidOrderIdsRef.current.add(stageKey);
      if (needsPay && submitOrderPayment) {
        submitOrderPayment({
          orderId: ord.id,
          bookingId: todayGroup.bookingId && todayGroup.bookingId !== 'BK-22481' ? todayGroup.bookingId : '',
          tableNumber: gTable || 'T01',
          amount: Number(paymentReceipt.amountPaid || ord.totalAmount || 0),
          method: paymentReceipt.paymentMethod || 'Card',
          transactionId: `${paymentReceipt.transactionId || 'PAY'}-${ord.id}`,
          customerName: currentUser?.name || 'Customer',
          actorRole: 'Customer'
        });
      } else if (needsComplete && updateOrderStatus) {
        updateOrderStatus(ord.id, 'Completed', 'Customer');
      }
    });
  }, [orderStage, paymentReceipt, requestGroups.today, customerOrders, currentUser, submitOrderPayment, updateOrderStatus]);

  // Current period groups: either 'today' or 'previous'
  const currentPeriodGroups = useMemo(() => {
    return periodFilter === 'today' ? requestGroups.today : requestGroups.previous;
  }, [requestGroups, periodFilter]);

  // All items across current period groups for tab counts
  const currentPeriodItems = useMemo(() => {
    return currentPeriodGroups.flatMap(g => g.items);
  }, [currentPeriodGroups]);

  // Accurate Tab counts based on current period view
  const tabCounts = useMemo(() => {
    const diningCount = currentPeriodItems.filter(i => i.type === 'dining').length;
    const cancelledCount = currentPeriodGroups.filter(g => g.status === 'Cancelled' || g.items.some(i => i.type === 'cancelled')).length;
    const bookingCount = currentPeriodGroups.filter(g => !!g.bookingId).length;
    return {
      all: diningCount,
      dining: diningCount,
      booking: bookingCount,
      cancelled: cancelledCount
    };
  }, [currentPeriodItems, currentPeriodGroups]);

  // Helper to filter items within a group based on activeTab
  const filterGroupItems = (items) => {
    return items.filter(item => {
      if (activeTab === 'dining') return item.type === 'dining';
      if (activeTab === 'cancelled') return item.type === 'cancelled';
      if (activeTab === 'all') return item.type === 'dining';
      return true;
    });
  };

  // Groups that have items matching activeTab OR if activeTab === 'booking', groups that have a booking
  const visibleGroups = useMemo(() => {
    return currentPeriodGroups.filter(g => {
      if (activeTab === 'booking') return !!g.bookingId;
      if (activeTab === 'cancelled') {
        return g.status === 'Cancelled' || g.items.some(i => i.type === 'cancelled');
      }
      return filterGroupItems(g.items).length > 0;
    });
  }, [currentPeriodGroups, activeTab]);

  // Delete confirmation action (English only)
  const handleDeleteConfirm = () => {
    if (!dishToDelete) return;

    // 1. If it's a pending dish
    if (dishToDelete.isPending || dishToDelete.originalPending) {
      const updated = pendingDishes.filter(p => p.id !== dishToDelete.id && p.id !== dishToDelete.originalPending?.id);
      setPendingDishes(updated);
      localStorage.setItem('lunar_pending_dishes', JSON.stringify(updated));
    }

    // 2. If it has a store order ID, remove only this dish (or delete order if empty)
    if (dishToDelete.rawOrderId) {
      const targetOrd = orders?.find(o => o.id === dishToDelete.rawOrderId);
      const targetName = (dishToDelete.details || '').toLowerCase();
      if (targetOrd && Array.isArray(targetOrd.items) && targetOrd.items.length > 1 && updateOrderItems) {
        const remaining = targetOrd.items.filter(it => (it.name || '').toLowerCase() !== targetName);
        if (remaining.length > 0) {
          updateOrderItems(targetOrd.id, remaining);
        } else if (deleteOrder) {
          deleteOrder(targetOrd.id);
        }
      } else if (deleteOrder) {
        deleteOrder(dishToDelete.rawOrderId);
      }
    }

    // Keep MenuPage QR selection synced if a dish is explicitly removed from My Orders
    try {
      const qrRaw = sessionStorage.getItem('lunar_qr_selected_dishes');
      if (qrRaw) {
        const parsed = JSON.parse(qrRaw);
        if (parsed && Array.isArray(parsed.items)) {
          parsed.items = parsed.items.filter(
            it => (it.name || '').toLowerCase() !== (dishToDelete.details || '').toLowerCase()
          );
          sessionStorage.setItem('lunar_qr_selected_dishes', JSON.stringify(parsed));
        }
      }
    } catch (e) {}

    // Also remove from table ordered dishes if present
    try {
      const cleanTable = String(activeTable || 'T08').replace(/^Table\s*/i, '').trim();
      const activeTableKey = `lunar_ordered_dishes_${cleanTable}`;
      const stored = localStorage.getItem(activeTableKey);
      if (stored) {
        const selectedNames = JSON.parse(stored);
        const filtered = selectedNames.filter(n => n.toLowerCase() !== (dishToDelete.details || '').toLowerCase());
        localStorage.setItem(activeTableKey, JSON.stringify(filtered));
      }
    } catch (e) {}

    // 3. Add to deleted IDs set to instantly hide from UI
    setDeletedItemIds(prev => new Set([...prev, dishToDelete.id]));

    const deletedName = dishToDelete.details || 'Dish';
    setDishToDelete(null);
    setDeleteSuccessToast(`"${deletedName}" removed from your order.`);
    setTimeout(() => setDeleteSuccessToast(''), 3500);
  };

  const getGroupScope = (group) =>
    verifiedQr || {
      userId: currentUser?.id || null,
      bookingId: group?.bookingId || null,
      tableNo: normalizeTableCode(group?.tableNumber) || null
    };

  const handleOrdersPlace = (group) => {
    const scope = getGroupScope(group);
    const cleanTable = normalizeTableCode(group?.tableNumber) || normalizeTableCode(activeTable) || 'T08';
    const groupItems = filterGroupItems(group?.items || []);

    if (cleanTable && groupItems.length > 0 && placeOrder) {
      const activeSession =
        sessions?.find(
          (s) =>
            s.status === 'Active' &&
            (normalizeTableCode(s.tableNumber) === cleanTable ||
              normalizeTableCode(s.tableId) === cleanTable)
        ) || null;

      const sessionId = activeSession
        ? activeSession.sessionId
        : startTableSession?.({
            tableNumber: cleanTable,
            guestName: currentUser?.name || group?.bookingDetails?.customerName || 'Guest',
            guestPhone: currentUser?.phone || group?.bookingDetails?.contactNumber || '',
            partySize: parseInt(group?.guests || group?.bookingDetails?.guests, 10) || 2,
            reservationId: group?.bookingId || null,
            advancePaid: Number(group?.bookingDetails?.paidAmount || group?.bookingDetails?.bookingDepositAmount || 0)
          });

      const orderItems = groupItems.map((it, idx) => {
        const qty = Number(it.qty) || 1;
        const unitPrice = Number(it.price) || (qty > 0 ? Number(it.amount) / qty : 0) || 0;
        return {
          id: `dish-${(it.details || 'item').toLowerCase().replace(/[^a-z0-9]/g, '-')}-${idx}`,
          name: it.details,
          price: unitPrice,
          qty,
          veg: resolveDishIsVeg(it.details, it.veg),
          category: it.category || '',
          customization: it.customization || '',
          notes: it.customization ? it.customization : `Customer QR Order for Table ${cleanTable}`
        };
      });

      const scopedOrderIdKey = `${QR_ORDER_ID_KEY}_${scope.bookingId || cleanTable || 'default'}`;
      const existingOrderId = sessionStorage.getItem(scopedOrderIdKey);
      const todayDateKey = toLocalDateKey(new Date());
      const bCreatedMs = Date.parse(group?.bookingDetails?.createdAt || 0) || 0;
      const isMatchingActiveOrder = (o) => {
        if (!o) return false;
        const st = String(o.status || '').toLowerCase();
        const pSt = String(o.paymentStatus || '').toLowerCase();
        // Only merge into an order that is still in 'Placed' state; if Kitchen already started/finished it, create a fresh order for new dishes
        if (st !== 'placed' || pSt === 'paid') return false;
        const orderDateKey = toLocalDateKey(o.createdAt || o.updatedAt);
        if (orderDateKey && todayDateKey && orderDateKey < todayDateKey) return false;
        const oCreatedMs = Date.parse(o.createdAt || o.updatedAt || 0) || 0;
        if (bCreatedMs > 0 && oCreatedMs > 0 && oCreatedMs < bCreatedMs - 60000) return false;
        const oTable = normalizeTableCode(o.tableNumber || o.table);
        const matchesBooking = Boolean(
          group?.bookingId &&
          group.bookingId !== 'BK-22481' &&
          (o.reservationId === group.bookingId || o.bookingId === group.bookingId)
        );
        const matchesTable = Boolean(cleanTable && oTable === cleanTable);
        return matchesBooking || matchesTable;
      };
      const existingOrder =
        (existingOrderId ? customerOrders?.find((o) => o.id === existingOrderId && isMatchingActiveOrder(o)) : null) ||
        customerOrders?.find(isMatchingActiveOrder) ||
        null;

      if (existingOrder && updateOrderItems) {
        const mergedByName = new Map();
        (existingOrder.items || []).forEach((it, idx) => {
          const key = String(it.name || '').trim().toLowerCase();
          if (!key) return;
          mergedByName.set(key, {
            id: it.id || `existing-${idx}`,
            name: it.name,
            price: Number(it.price) || 0,
            qty: Number(it.qty) || 1,
            veg: resolveDishIsVeg(it.name, it.veg),
            category: it.category || '',
            customization: it.customization || it.customizations || '',
            notes: it.notes || ''
          });
        });
        orderItems.forEach((it) => {
          const key = String(it.name || '').trim().toLowerCase();
          if (!key) return;
          if (mergedByName.has(key)) {
            const prev = mergedByName.get(key);
            mergedByName.set(key, {
              ...prev,
              price: it.price || prev.price,
              qty: Math.max(prev.qty, it.qty),
              category: it.category || prev.category,
              customization: it.customization || prev.customization,
              notes: it.notes || prev.notes
            });
          } else {
            mergedByName.set(key, it);
          }
        });
        updateOrderItems(existingOrder.id, Array.from(mergedByName.values()));
        try {
          sessionStorage.setItem(scopedOrderIdKey, existingOrder.id);
        } catch (e) {}
      } else {
        const newOrderId = placeOrder({
          sessionId: sessionId || `SES-${cleanTable}-${Date.now()}`,
          userId: currentUser?.id || null,
          customerEmail: currentUser?.email || '',
          customerName: currentUser?.name || group?.bookingDetails?.customerName || 'Customer',
          tableNumber: cleanTable,
          reservationId: group?.bookingId && group.bookingId !== 'BK-22481' ? group.bookingId : '',
          items: orderItems,
          placedBy: currentUser?.name ? `Customer (${currentUser.name})` : 'Customer',
          waiter: activeSession?.waiter || 'Julian Vance'
        });
        try {
          if (newOrderId) sessionStorage.setItem(scopedOrderIdKey, newOrderId);
        } catch (e) {}
      }
    }

    try {
      if (cleanTable) {
        localStorage.removeItem(`lunar_ordered_dishes_${cleanTable}`);
      }
      const rawPending = JSON.parse(localStorage.getItem('lunar_pending_dishes') || '[]');
      const remainingPending = Array.isArray(rawPending)
        ? rawPending.filter((p) => {
            const pTable = normalizeTableCode(p?.tableNo);
            return pTable && cleanTable ? pTable !== cleanTable : false;
          })
        : [];
      localStorage.setItem('lunar_pending_dishes', JSON.stringify(remainingPending));
      setPendingDishes(remainingPending);
    } catch {
      // ignore storage errors
    }

    setOrderStage('placed');
    writeOrderStage(scope, 'placed');
  };

  const handleOrdersComplete = (group) => {
    const scope = getGroupScope(group);
    const cleanTable = normalizeTableCode(group?.tableNumber) || normalizeTableCode(activeTable);
    if (cleanTable) {
      writeTableStatusOverride(cleanTable, 'Cleaning');
    }
    if (updateOrderStatus) {
      const scopedOrderIdKey = `${QR_ORDER_ID_KEY}_${scope.bookingId || cleanTable || 'default'}`;
      const scopedOrderId = sessionStorage.getItem(scopedOrderIdKey);
      const matchingOrders = (customerOrders || []).filter((o) => {
        const st = String(o.status || '').toLowerCase();
        if (st === 'cancelled' || st === 'rejected' || st === 'completed') return false;
        const oTable = normalizeTableCode(o.tableNumber || o.table);
        const matchesBooking = Boolean(
          group?.bookingId &&
          group.bookingId !== 'BK-22481' &&
          (o.reservationId === group.bookingId || o.bookingId === group.bookingId)
        );
        const matchesTable = Boolean(cleanTable && oTable === cleanTable);
        return matchesBooking || matchesTable || (scopedOrderId && o.id === scopedOrderId);
      });
      if (matchingOrders.length > 0) {
        matchingOrders.forEach((ord) => {
          updateOrderStatus(ord.id, 'Completed', 'Customer');
        });
      } else if (scopedOrderId) {
        updateOrderStatus(scopedOrderId, 'Completed', 'Customer');
      }
    }
    setOrderStage('completed');
    writeOrderStage(scope, 'completed');
  };

  const handleOrdersProceedToPayment = (group, groupItems, groupTotal) => {
    const rawAdvance =
      group?.bookingDetails?.paidAmount ??
      group?.bookingDetails?.bookingDepositAmount ??
      userSession?.advancePayment ??
      0;
    const parsedAdvance =
      Number(rawAdvance) ||
      parseFloat(String(group?.bookingDetails?.amountPaid || '').replace(/[^0-9.]/g, '')) ||
      0;

    setPaymentModalGroup({
      group,
      items: groupItems,
      total: groupTotal,
      advancePaid: parsedAdvance
    });
  };

  const handleOpenInvoiceModal = (group, groupItems, groupTotal) => {
    const orderIds = Array.from(
      new Set(
        (groupItems || [])
          .map((it) => it.rawOrderId || it.originalOrder?.id)
          .filter(Boolean)
      )
    );
    const primaryOrder =
      (groupItems || []).find((it) => it.originalOrder)?.originalOrder ||
      (orderIds[0] ? (customerOrders || []).find((o) => String(o.id) === String(orderIds[0])) : null);
    const matchedPayment =
      (payments || []).find((p) => orderIds.includes(String(p.orderId))) ||
      (payments || []).find(
        (p) =>
          group?.bookingId &&
          String(p.bookingId) === String(group.bookingId)
      ) ||
      null;

    const { seats, deduction } = getTableAdvanceDeduction(group?.tableNumber || 'T01', tables);
    const subtotal = Number(groupTotal || 0);
    const isCompletedOrPaid =
      String(group?.status || '').toLowerCase() === 'completed' ||
      String(primaryOrder?.status || '').toLowerCase() === 'completed' ||
      String(matchedPayment?.status || '').toLowerCase() === 'paid' ||
      String(primaryOrder?.paymentStatus || '').toLowerCase() === 'paid';
    const advanceDeducted = isCompletedOrPaid ? Math.min(subtotal, deduction) : 0;
    const netAmount = Math.max(0, Number((subtotal - advanceDeducted).toFixed(2)));
    const paymentMethod =
      matchedPayment?.method ||
      primaryOrder?.paymentMethod ||
      group?.bookingDetails?.paymentMethod ||
      'Paid';
    const paymentStatus =
      matchedPayment?.status ||
      primaryOrder?.paymentStatus ||
      (isCompletedOrPaid ? 'Paid' : 'Pending');

    setInvoiceModalData({
      invoiceNo: matchedPayment?.id || `INV-${String(primaryOrder?.id || group?.bookingId || 'LUNAR').replace(/[^A-Za-z0-9-]/g, '')}`,
      transactionId: matchedPayment?.transactionId || '',
      orderId: orderIds.join(', ') || primaryOrder?.id || 'N/A',
      bookingId: group?.bookingId || 'N/A',
      tableNumber: group?.tableNumber || 'T01',
      tableSeats: seats,
      date: group?.date || 'Today',
      time: group?.time || '',
      area: group?.area || 'Main Dining',
      customerName: currentUser?.name || group?.bookingDetails?.customerName || 'Guest',
      customerEmail: currentUser?.email || '',
      items: groupItems || [],
      subtotal,
      advanceDeducted,
      netAmount,
      paymentMethod,
      paymentStatus
    });
  };

  const handleOrdersPaymentSuccess = (receipt) => {
    if (userSession?.sessionId && settleSessionPayment) {
      settleSessionPayment(userSession.sessionId, receipt.paymentMethod, 0);
    }
    const targetBookingId = paymentModalGroup?.group?.bookingId || receipt?.bookingId;
    if (targetBookingId && updateBooking) {
      updateBooking(targetBookingId, { status: 'Completed', paymentStatus: 'Paid', notes: 'Dining order payment completed' }, 'Customer');
    }
    const scope = getGroupScope(paymentModalGroup?.group);
    const cleanPayTable = normalizeTableCode(paymentModalGroup?.group?.tableNumber || receipt?.tableNumber || activeTable);
    const scopedOrderIdKey = `${QR_ORDER_ID_KEY}_${scope.bookingId || cleanPayTable || 'default'}`;
    const matchingOrdersForPay = (customerOrders || []).filter((o) => {
      const st = String(o.status || '').toLowerCase();
      if (st === 'cancelled' || st === 'rejected') return false;
      const pSt = String(o.paymentStatus || '').toLowerCase();
      if (pSt === 'paid') return false;
      const oTable = normalizeTableCode(o.tableNumber || o.table);
      const matchesBooking = Boolean(
        targetBookingId &&
        targetBookingId !== 'BK-22481' &&
        (o.reservationId === targetBookingId || o.bookingId === targetBookingId)
      );
      return matchesBooking || (cleanPayTable && oTable === cleanPayTable);
    });
    const scopedStoredOrderId = sessionStorage.getItem(scopedOrderIdKey);
    const resolvedOrderId =
      scopedStoredOrderId ||
      matchingOrdersForPay[0]?.id ||
      sessionStorage.getItem(QR_ORDER_ID_KEY) ||
      receipt?.orderId ||
      '';
    if (submitOrderPayment) {
      if (matchingOrdersForPay.length > 0) {
        matchingOrdersForPay.forEach((ord) => {
          submitOrderPayment({
            orderId: ord.id,
            bookingId: targetBookingId || '',
            tableNumber: paymentModalGroup?.group?.tableNumber || receipt?.tableNumber || activeTable || 'T01',
            amount: matchingOrdersForPay.length === 1 ? receipt.amountPaid : Number(ord.totalAmount || receipt.amountPaid || 0),
            method: receipt.paymentMethod,
            transactionId: matchingOrdersForPay.length === 1 ? receipt.transactionId : `${receipt.transactionId}-${ord.id}`,
            customerName: currentUser?.name || 'Customer',
            actorRole: 'Customer'
          });
        });
      } else if (resolvedOrderId) {
        submitOrderPayment({
          orderId: resolvedOrderId,
          bookingId: targetBookingId || '',
          tableNumber: paymentModalGroup?.group?.tableNumber || receipt?.tableNumber || activeTable || 'T01',
          amount: receipt.amountPaid,
          method: receipt.paymentMethod,
          transactionId: receipt.transactionId,
          customerName: currentUser?.name || 'Customer',
          actorRole: 'Customer'
        });
      }
    }
    if (updateOrderStatus) {
      if (matchingOrdersForPay.length > 0) {
        matchingOrdersForPay.forEach((ord) => {
          if (String(ord.status || '').toLowerCase() !== 'completed') {
            updateOrderStatus(ord.id, 'Completed', 'Customer');
          }
        });
      } else if (resolvedOrderId) {
        const targetOrd = (customerOrders || []).find((o) => o.id === resolvedOrderId);
        if (targetOrd && String(targetOrd.status || '').toLowerCase() !== 'completed') {
          updateOrderStatus(resolvedOrderId, 'Completed', 'Customer');
        }
      }
    }
    // Deactivate QR session & clear all selected/pending dishes once order is completed and paid
    markQrBookingDeactivated({ bookingId: targetBookingId, tableNo: cleanPayTable });
    clearAllOrderFlowStorage();
    setPendingDishes([]);
    setPaymentReceipt(receipt);
    setOrderStage('selecting');
    setPeriodFilter('previous');
  };

  // Render Badge helper
  const renderOrderTypeBadge = (type, category = '') => {
    if (type === 'pending') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] animate-pulse">
          <ChefHat className="w-3.5 h-3.5 text-[#D97706]" />
          <span>Pending Confirm</span>
        </span>
      );
    }
    if (type === 'dining') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEECEC] text-[#D84E5F] border border-[#FCD6D6]/60">
          <Utensils className="w-3.5 h-3.5 text-[#D84E5F]" />
          <span>{category || 'Dining Order'}</span>
        </span>
      );
    }
    if (type === 'booking') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3EFFD] text-[#7E57C2] border border-[#E3D9F8]/60">
          <svg className="w-3.5 h-3.5 text-[#7E57C2]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8h18" /><path d="M5 8v10" /><path d="M19 8v10" />
          </svg>
          <span>Table Booking</span>
        </span>
      );
    }
    if (type === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEECEB] text-[#DC2626] border border-[#FBC5C2]/60">
          <X className="w-3.5 h-3.5 text-[#DC2626]" />
          <span>Cancelled</span>
        </span>
      );
    }
    return null;
  };

  return (
    <div className="bg-[#FAF7F2] min-h-screen pb-20 font-hanken">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 space-y-5 sm:space-y-7">

        {/* Navigation tabs for Customer Portal */}
        <CustomerNavTabs
          rightElement={
            <Link
              to="/menu"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-[#671628] hover:bg-[#521120] text-white text-xs font-semibold shadow-xs transition-all hover:scale-105 active:scale-95 cursor-pointer"
              title="Browse Food Menu"
            >
              <UtensilsCrossed className="w-3.5 h-3.5 text-[#FABE24]" />
              <span>Explore Food Menu</span>
            </Link>
          }
        />

        {/* Header matching Reference Image */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 sm:gap-4 pt-1">
          <div>
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#671628] block mb-1">
              YOUR ACCOUNT
            </span>
            <h1 className="font-hanken text-2xl sm:text-4xl font-bold text-[#5B1121] tracking-tight leading-tight">
              My Orders & Table Dining
            </h1>
            <p className="text-[#6E6466] text-xs sm:text-[15px] mt-1 font-sans">
              View your past orders and table reservations.
            </p>
          </div>

          {/* Top Right Toggle Pills: Today vs Previous */}
          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto sm:self-auto">
            <button
              onClick={() => setPeriodFilter('today')}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${periodFilter === 'today'
                  ? 'bg-[#671628] text-white shadow-xs'
                  : 'bg-white border border-[#E5DDD9] text-[#4A3B32] hover:bg-[#FAF7F2]'
                }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Today</span>
            </button>

            <button
              onClick={() => setPeriodFilter('previous')}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${periodFilter === 'previous'
                  ? 'bg-[#671628] text-white shadow-xs'
                  : 'bg-white border border-[#E5DDD9] text-[#4A3B32] hover:bg-[#FAF7F2]'
                }`}
            >
              <Clock className="w-4 h-4" />
              <span>Previous</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-3 sm:flex-wrap">
          {/* All Orders */}
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition cursor-pointer ${activeTab === 'all'
                ? 'bg-[#671628] text-white shadow-xs'
                : 'bg-white border border-[#671628]/35 text-[#671628] hover:bg-[#671628]/5'
              }`}
          >
            <Utensils className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>All Orders ({tabCounts.all})</span>
          </button>

          {/* Dining Orders */}
          <button
            onClick={() => setActiveTab('dining')}
            className={`px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition cursor-pointer ${activeTab === 'dining'
                ? 'bg-[#671628] text-white shadow-xs'
                : 'bg-white border border-[#671628]/35 text-[#671628] hover:bg-[#671628]/5'
              }`}
          >
            <Utensils className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Dining Orders ({tabCounts.dining})</span>
          </button>

          {/* Table Bookings */}
          <button
            onClick={() => setActiveTab('booking')}
            className={`px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition cursor-pointer ${activeTab === 'booking'
                ? 'bg-[#671628] text-white shadow-xs'
                : 'bg-white border border-[#671628]/35 text-[#671628] hover:bg-[#671628]/5'
              }`}
          >
            <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Table Bookings ({tabCounts.booking})</span>
          </button>

          {/* Cancelled */}
          <button
            onClick={() => setActiveTab('cancelled')}
            className={`px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition cursor-pointer ${activeTab === 'cancelled'
                ? 'bg-[#671628] text-white shadow-xs'
                : 'bg-white border border-[#671628]/35 text-[#671628] hover:bg-[#671628]/5'
              }`}
          >
            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Cancelled ({tabCounts.cancelled})</span>
          </button>
        </div>

        {/* Success Toast when dish is deleted */}
        {deleteSuccessToast && (
          <div className="bg-[#FEF2F2] border border-[#FECACA] p-3 rounded-2xl flex items-center justify-between gap-3 text-xs text-[#991B1B] animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#DC2626] shrink-0" />
              <span>{deleteSuccessToast}</span>
            </div>
            <button
              onClick={() => setDeleteSuccessToast('')}
              className="text-[#991B1B] p-1 rounded-full cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Render separate cards per Request / Booking Session */}
        <div className="space-y-6">
          {visibleGroups.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#EFE7E4] shadow-xs space-y-3">
              <Utensils className="w-10 h-10 text-[#D84E5F] mx-auto opacity-50" />
              <h3 className="font-hanken text-lg font-bold text-[#2D2224]">No Orders Found</h3>
              <p className="text-xs text-[#796B6E]">
                There are no orders or reservations found in this section.
              </p>
            </div>
          ) : (
            visibleGroups.map((group) => {
              const isCardOpen = !collapsedCardIds.has(group.id);
              const rawGroupItems = filterGroupItems(group.items);
              const activeCardStatus = cardStatusFilter[group.id] || 'All Orders';
              const STATUS_FILTER_OPTIONS = [
                'All Orders',
                'Pending',
                'Accepted',
                'Preparing',
                'Ready',
                'On Hold',
                'Cancelled',
                'Completed'
              ];
              const getItemStatusLabel = (it) => {
                const st = resolveOrderStatusInfo(it).label.toLowerCase();
                if (st === 'served') return 'Completed';
                if (st === 'in progress') return 'Preparing';
                return resolveOrderStatusInfo(it).label;
              };
              const cardStatusCounts = STATUS_FILTER_OPTIONS.reduce((acc, label) => {
                if (label === 'All Orders') {
                  acc[label] = rawGroupItems.length;
                } else {
                  acc[label] = rawGroupItems.filter(
                    (it) => getItemStatusLabel(it).toLowerCase() === label.toLowerCase()
                  ).length;
                }
                return acc;
              }, {});
              const groupItems =
                activeCardStatus === 'All Orders'
                  ? rawGroupItems
                  : rawGroupItems.filter(
                      (it) => getItemStatusLabel(it).toLowerCase() === activeCardStatus.toLowerCase()
                    );
              const groupTotal = groupItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

              return (
                <div
                  key={group.id}
                  className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-[#EFE7E4] space-y-3.5 sm:space-y-4"
                >
                  {/* Card Top Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-3 border-b border-[#FAF0EB]">
                    <div className="flex flex-col gap-2 sm:gap-1.5">
                      <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${group.status === 'Cancelled' ? 'bg-[#DC2626]' : 'bg-[#671628]'}`} />
                        <h3 className="font-hanken font-bold text-base sm:text-lg text-[#2D2224]">
                          {group.title}
                        </h3>
                        <span className="text-[11px] sm:text-xs bg-[#FAF0EB] text-[#671628] font-bold px-2.5 py-0.5 rounded-full border border-[#671628]/15">
                          Table {group.tableNumber}
                        </span>
                        <span className="text-[11px] sm:text-xs bg-[#F5EFEB] text-[#553E42] font-semibold px-2 py-0.5 rounded-md">
                          Booking {group.bookingId}
                        </span>
                        {group.status === 'Active Request' ? (
                          <span className="text-[11px] sm:text-xs bg-[#ECFDF5] text-[#065F46] font-bold px-2.5 py-0.5 rounded-full border border-[#A7F3D0] flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                            <span>Active Request</span>
                          </span>
                        ) : group.status === 'Cancelled' ? (
                          <span className="text-[11px] sm:text-xs bg-[#FEECEB] text-[#DC2626] font-semibold px-2.5 py-0.5 rounded-full border border-[#FCD6D6]">
                            Cancelled
                          </span>
                        ) : (
                          <span className="text-[11px] sm:text-xs bg-[#F4F0EC] text-[#7A6B6E] font-semibold px-2.5 py-0.5 rounded-full">
                            Completed
                          </span>
                        )}
                      </div>

                      {/* Booking Reservation Details Subtitle */}
                      <div className="flex items-center gap-x-3 gap-y-1.5 text-[11px] sm:text-xs text-[#796B6E] flex-wrap font-sans">
                        {group.date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#671628] shrink-0" />
                            <span>{group.date}</span>
                          </span>
                        )}
                        {group.time && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#671628] shrink-0" />
                            <span>{group.time}</span>
                          </span>
                        )}
                        {group.guests && (
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#671628] shrink-0" />
                            <span>{group.guests}</span>
                          </span>
                        )}
                        {group.area && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#671628] shrink-0" />
                            <span>{group.area}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* RHS Action Buttons */}
                    <div className="flex items-center gap-2 w-full sm:w-auto sm:self-auto flex-wrap justify-end">
                      {group.period === 'today' ? (() => {
                        const todayKey = toLocalDateKey(new Date());
                        const tableLiveOrders = customerOrders
                          .filter((o) => {
                            const oTable = String(o.tableNumber || '').replace(/^Table\s*/i, '').trim();
                            const gTable = String(group.tableNumber || '').replace(/^Table\s*/i, '').trim();
                            if (oTable !== gTable) return false;
                            const oDateKey = toLocalDateKey(o.createdAt || o.updatedAt);
                            if (oDateKey && todayKey && oDateKey < todayKey) return false;
                            const st = String(o.status || '').toLowerCase();
                            const pSt = String(o.paymentStatus || '').toLowerCase();
                            if (st === 'cancelled' || st === 'rejected') return false;
                            if (st === 'completed' && pSt === 'paid') return false;
                            return true;
                          })
                          .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
                        const liveStatuses = rawGroupItems
                          .map((it) => it.status || it.originalOrder?.status)
                          .filter(Boolean);
                        const latestTableStatus = tableLiveOrders[0]?.status || liveStatuses[0] || '';
                        const isKitchenPreparing =
                          ['preparing', 'on hold'].includes(String(latestTableStatus).toLowerCase()) ||
                          tableLiveOrders.some((o) => ['preparing', 'on hold'].includes(String(o.status || '').toLowerCase())) ||
                          liveStatuses.some((st) => ['preparing', 'on hold'].includes(String(st).toLowerCase()));
                        const isOrderDelayed =
                          String(latestTableStatus).toLowerCase() === 'delayed' ||
                          tableLiveOrders.some((o) => String(o.status || '').toLowerCase() === 'delayed') ||
                          liveStatuses.some((st) => String(st).toLowerCase() === 'delayed');
                        const isOrderOnHold =
                          String(latestTableStatus).toLowerCase() === 'on hold' ||
                          tableLiveOrders.some((o) => String(o.status || '').toLowerCase() === 'on hold') ||
                          liveStatuses.some((st) => String(st).toLowerCase() === 'on hold');
                        const liveGroupStatus = isOrderDelayed ? 'Delayed' : isOrderOnHold ? 'On Hold' : isKitchenPreparing ? 'Preparing' : latestTableStatus;
                        return (
                        <>
                          {/* 1. Preparing Time Button (Shown only after Kitchen accepts -> Preparing) */}
                          {isKitchenPreparing && (
                            <button
                              type="button"
                              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] text-xs sm:text-sm font-semibold shadow-2xs cursor-default whitespace-nowrap"
                              title="Estimated kitchen preparation time: 30 minutes"
                            >
                              <Clock className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                              <span>
                                Preparing Time: {formatPrepTimer(prepSecondsLeft)}
                                {isKitchenTimerPaused ? ' • Stopped' : ''}
                              </span>
                            </button>
                          )}

                          {/* 2. Status Button */}
                          <button
                            type="button"
                            onClick={() => {
                              const currentIdx = STATUS_FILTER_OPTIONS.indexOf(activeCardStatus);
                              const nextLabel = STATUS_FILTER_OPTIONS[(currentIdx + 1) % STATUS_FILTER_OPTIONS.length];
                              setCardStatusFilter((prev) => ({
                                ...prev,
                                [group.id]: nextLabel
                              }));
                            }}
                            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer whitespace-nowrap ${
                              activeCardStatus !== 'All Orders'
                                ? 'bg-[#671628] text-white border-[#671628]'
                                : 'bg-white text-[#671628] border-[#671628]/30 hover:bg-[#FAF0EB]'
                            }`}
                            title="Click to cycle order status filter"
                          >
                            <span>
                              {activeCardStatus === 'All Orders'
                                ? (liveGroupStatus ? `Status: ${liveGroupStatus}` : 'Status')
                                : `Status: ${activeCardStatus}`}
                            </span>
                          </button>

                          {/* 3. Customer Note Input & Note Button */}
                          <form
                            onSubmit={(e) => handleNoteSubmit(e, group.id, group)}
                            className="inline-flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={noteInputs[group.id] ?? savedNotes[group.id] ?? ''}
                              onChange={(e) =>
                                setNoteInputs((prev) => ({
                                  ...prev,
                                  [group.id]: e.target.value
                                }))
                              }
                              placeholder="Write a note..."
                              className="px-3.5 py-2 rounded-full border border-[#E8DDD8] bg-[#FAF5EE]/60 text-xs text-[#2D2224] placeholder-[#8C8285] focus:outline-none focus:border-[#671628] w-36 sm:w-44"
                            />
                            <button
                              type="submit"
                              className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                noteSavedId === group.id
                                  ? 'bg-[#16A34A] text-white'
                                  : 'bg-[#671628] hover:bg-[#521120] text-white'
                              }`}
                            >
                              {noteSavedId === group.id ? 'Saved' : 'Note'}
                            </button>
                          </form>

                          {(() => {
                            const hasUncompletedLiveOrder = tableLiveOrders.some(
                              (o) => !['completed', 'cancelled', 'rejected'].includes(String(o.status || '').toLowerCase())
                            );
                            const hasUnpaidLiveOrder = tableLiveOrders.some(
                              (o) =>
                                !['cancelled', 'rejected'].includes(String(o.status || '').toLowerCase()) &&
                                String(o.paymentStatus || '').toLowerCase() !== 'paid'
                            );
                            const isGroupPaid =
                              !hasUnpaidLiveOrder && (
                                orderStage === 'paid' ||
                                (tableLiveOrders.length > 0 && tableLiveOrders.every(
                                  (o) =>
                                    ['cancelled', 'rejected'].includes(String(o.status || '').toLowerCase()) ||
                                    String(o.paymentStatus || '').toLowerCase() === 'paid'
                                ))
                              );
                            const hasUnplacedDishes = groupItems.some((it) => !it.rawOrderId);
                            const effectiveStage = isGroupPaid
                              ? 'paid'
                              : hasUnplacedDishes
                              ? 'selecting'
                              : (orderStage === 'paid' && hasUnpaidLiveOrder)
                              ? 'completed'
                              : (orderStage === 'placed' && tableLiveOrders.length === 0 && groupItems.length > 0)
                              ? 'selecting'
                              : orderStage;
                            return (
                              <div className={`w-full sm:w-auto inline-flex items-center justify-between sm:justify-start rounded-full text-white shadow-xs overflow-hidden border ${
                                effectiveStage === 'paid'
                                  ? 'bg-emerald-600 border-emerald-700'
                                  : effectiveStage === 'selecting'
                                  ? 'bg-[#10B981] border-[#059669]'
                                  : effectiveStage === 'placed'
                                  ? 'bg-[#D97706] border-[#B45309]'
                                  : 'bg-[#671628] border-[#521120]'
                              }`}>
                                {effectiveStage === 'selecting' && (
                                  <button
                                    type="button"
                                    onClick={() => handleOrdersPlace(group)}
                                    disabled={groupItems.length === 0}
                                    className="flex-1 sm:flex-initial inline-flex items-center justify-center sm:justify-start gap-2 pl-4 sm:pl-5 pr-2.5 py-2 text-xs sm:text-sm font-semibold hover:bg-black/10 disabled:opacity-50 transition-colors cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-4 h-4 text-white" />
                                    <span>Place Order</span>
                                  </button>
                                )}

                                {effectiveStage === 'placed' && (
                                  <button
                                    type="button"
                                    onClick={() => handleOrdersComplete(group)}
                                    className="flex-1 sm:flex-initial inline-flex items-center justify-center sm:justify-start gap-2 pl-4 sm:pl-5 pr-2.5 py-2 text-xs sm:text-sm font-semibold hover:bg-black/10 transition-colors cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-4 h-4 text-white" />
                                    <span>Complete Order</span>
                                  </button>
                                )}

                                {effectiveStage === 'completed' && (
                                  <button
                                    type="button"
                                    onClick={() => handleOrdersProceedToPayment(group, groupItems, groupTotal)}
                                    className="flex-1 sm:flex-initial inline-flex items-center justify-center sm:justify-start gap-2 pl-4 sm:pl-5 pr-2.5 py-2 text-xs sm:text-sm font-semibold hover:bg-black/10 transition-colors cursor-pointer"
                                  >
                                    <CreditCard className="w-4 h-4 text-[#FABE24]" />
                                    <span>Proceed to Payment</span>
                                  </button>
                                )}

                                {effectiveStage === 'paid' && (
                                  <button
                                    type="button"
                                    onClick={() => handleOrdersProceedToPayment(group, groupItems, groupTotal)}
                                    className="flex-1 sm:flex-initial inline-flex items-center justify-center sm:justify-start gap-2 pl-4 sm:pl-5 pr-2.5 py-2 text-xs sm:text-sm font-semibold hover:bg-black/10 transition-colors cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-4 h-4 text-white" />
                                    <span>Paid</span>
                                  </button>
                                )}

                                <div className="w-[1px] h-4 bg-white/25" />
                                <button
                                  type="button"
                                  onClick={() => toggleCard(group.id)}
                                  className="inline-flex items-center justify-center pl-2.5 pr-3.5 py-2 hover:bg-black/10 transition-colors text-white cursor-pointer"
                                  title={isCardOpen ? "Hide Table" : "Show Table"}
                                >
                                  <ChevronDown className={`w-4 h-4 text-white transition-transform duration-200 ${isCardOpen ? 'rotate-180' : ''}`} />
                                </button>
                              </div>
                            );
                          })()}
                        </>
                        );
                      })() : (
                        <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => handleOpenInvoiceModal(group, groupItems, groupTotal)}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#671628]/30 bg-white hover:bg-[#FAF0EB] text-[#671628] text-xs font-semibold transition-all shadow-2xs cursor-pointer"
                            title="View Receipt & Invoice"
                          >
                            <Receipt className="w-3.5 h-3.5 text-[#671628]" />
                            <span>Invoice</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCard(group.id)}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#671628] hover:bg-[#521120] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                          >
                            <span>{isCardOpen ? "Hide Table" : "Show Table"}</span>
                            <ChevronDown className={`w-3.5 h-3.5 text-[#FABE24] transition-transform duration-200 ${isCardOpen ? 'rotate-180' : ''}`} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Body: Table Bookings Tab vs Food Orders */}
                  {activeTab === 'booking' ? (
                    <div className="bg-[#FAF0EB]/60 rounded-2xl p-4 sm:p-5 border border-[#671628]/15 space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <CalendarCheck className="w-5 h-5 text-[#671628]" />
                          <span className="font-hanken font-bold text-sm sm:text-base text-[#5B1121]">Confirmed Table Reservation</span>
                        </div>
                        <Link
                          to="/customer/bookings"
                          className="text-xs font-semibold text-[#671628] hover:underline flex items-center gap-1"
                        >
                          <span>View Table Booking History</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 text-xs pt-1">
                        <div className="bg-white p-3 rounded-xl border border-[#EFE7E4]">
                          <span className="text-[#796B6E] block mb-1">Time</span>
                          <span className="font-bold text-[#2D2224]">{group.date} • {group.time}</span>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-[#EFE7E4]">
                          <span className="text-[#796B6E] block mb-1">Table & Seating</span>
                          <span className="font-bold text-[#2D2224]">Table {group.tableNumber} ({group.guests})</span>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-[#EFE7E4]">
                          <span className="text-[#796B6E] block mb-1">Dining Area</span>
                          <span className="font-bold text-[#2D2224]">{group.area}</span>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-[#EFE7E4]">
                          <span className="text-[#796B6E] block mb-1">Reservation Status</span>
                          <span className={`font-bold ${group.status === 'Cancelled' ? 'text-[#DC2626]' : 'text-[#065F46]'}`}>{group.status}</span>
                        </div>
                      </div>
                    </div>
                  ) : isCardOpen ? (
                    <div className="space-y-3.5 sm:space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                      {/* Mobile Order Items Cards (< md) - Swipe left/right or tap Trash to remove */}
                      <div className="md:hidden overflow-hidden space-y-2.5">
                        {groupItems.length === 0 ? (
                          <div className="bg-[#FAF5F2] rounded-2xl p-5 border border-[#EFE6DE] text-center space-y-2 text-[#75696B]">
                            <Utensils className="w-6 h-6 text-[#671628]/40 mx-auto" />
                            <p className="text-xs font-medium">
                              No dishes ordered yet for Table {group.tableNumber}.
                            </p>
                            {group.period === 'today' && (
                              <Link
                                to={`/qr?table=${group.tableNumber}`}
                                className="inline-block text-xs text-[#671628] font-bold underline hover:text-[#521120]"
                              >
                                Scan Table QR to Order Dishes
                              </Link>
                            )}
                          </div>
                        ) : (
                          groupItems.map((item) => (
                            <SwipeableMobileOrderCard
                              key={item.id}
                              item={item}
                              onInitiateDelete={(dish) => setDishToDelete(dish)}
                              renderOrderTypeBadge={renderOrderTypeBadge}
                            />
                          ))
                        )}
                      </div>

                      {/* Desktop Orders Table (md+) - Unchanged */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[780px]">
                          <thead>
                            <tr className="bg-[#FAF0EB] text-[#4A2D33] text-xs sm:text-sm font-semibold">
                              <th className="py-3.5 px-4 rounded-l-2xl w-40">Time</th>
                              <th className="py-3.5 px-4 w-36">Order Type</th>
                              <th className="py-3.5 px-4 w-36">Station</th>
                              <th className="py-3.5 px-4">Order Details</th>
                              <th className="py-3.5 px-4 w-44">Customization</th>
                              <th className="py-3.5 px-4 text-center w-20">Qty</th>
                              <th className="py-3.5 px-4 text-right rounded-r-2xl pr-6 w-32">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F5EDE8] text-xs sm:text-sm font-hanken">
                            {groupItems.length === 0 ? (
                              <tr>
                                <td colSpan="7" className="py-8 text-center text-[#75696B]">
                                  <div className="flex flex-col items-center justify-center gap-2">
                                    <Utensils className="w-6 h-6 text-[#671628]/40" />
                                    <span className="font-medium">No dishes ordered yet for Table {group.tableNumber}.</span>
                                    {group.period === 'today' && (
                                      <Link
                                        to={`/qr?table=${group.tableNumber}`}
                                        className="text-xs text-[#671628] font-bold underline hover:text-[#521120]"
                                      >
                                        Scan Table QR to Order Dishes
                                      </Link>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ) : (
                              groupItems.map((item) => (
                                <SwipeableOrderRow
                                  key={item.id}
                                  item={item}
                                  onInitiateDelete={(dish) => setDishToDelete(dish)}
                                  renderOrderTypeBadge={renderOrderTypeBadge}
                                />
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Footer */}
                      <div className="flex flex-row flex-wrap sm:flex-nowrap items-center justify-between gap-3 pt-3 border-t border-[#F5EDE8]">
                        <div className="flex items-center gap-1.5 text-xs text-[#796B6E]">
                          <Info className="w-4 h-4 text-[#796B6E] shrink-0" />
                          <span>
                            {groupItems.length} {groupItems.length === 1 ? 'order item' : 'order items'} recorded for Table {group.tableNumber}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
                          <span className="text-xs sm:text-sm font-medium text-[#796B6E]">Total Spent</span>
                          <div className="bg-[#FAF0EB] text-[#5B1121] px-3.5 sm:px-4 py-1.5 rounded-2xl font-bold text-sm sm:text-lg">
                            ₹{groupTotal.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => toggleCard(group.id)}
                      className="py-3 px-3.5 sm:py-3.5 sm:px-4 rounded-2xl bg-[#FAF0EB]/60 hover:bg-[#FAF0EB] text-[#671628] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm cursor-pointer transition-all border border-[#671628]/10 group"
                      title="Click to expand orders table"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <Utensils className="w-4 h-4 text-[#D84E5F] shrink-0" />
                        <span className="font-semibold text-[#5B1121]">
                          {groupItems.length} orders recorded
                        </span>
                        <span className="text-[#796B6E]">
                          • Total Spent: <strong className="text-[#5B1121]">₹{groupTotal.toFixed(2)}</strong>
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#671628] group-hover:underline flex items-center gap-1.5 ml-auto">
                        <span>View Orders Table</span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#671628]" />
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Requirement 3: Compact, Small Warning Card with Professional English (Image 3) */}
        {dishToDelete && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-5 sm:p-6 border border-[#FCD6D6] shadow-xl space-y-3.5 animate-in fade-in zoom-in-95 text-center">
              <div className="w-11 h-11 rounded-full bg-[#FEECEB] text-[#DC2626] flex items-center justify-center mx-auto border-2 border-[#FEE2E2]">
                <AlertTriangle className="w-5 h-5" />
              </div>

              <div className="space-y-1">
                <h3 className="font-hanken text-lg font-bold text-[#2D2528]">
                  Remove Dish from Order?
                </h3>
                <p className="text-xs text-[#5E5052] leading-relaxed">
                  Are you sure you want to remove <span className="font-semibold text-[#8B1D2C]">"{dishToDelete.details}"</span> from your order?
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  onClick={() => setDishToDelete(null)}
                  className="px-3.5 py-2 rounded-full border border-[#E5DDD9] text-[#554749] hover:bg-[#FAF7F2] font-semibold text-xs transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="px-3.5 py-2 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-xs shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Dish</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <OrderPaymentModal
          isOpen={Boolean(paymentModalGroup)}
          onClose={() => setPaymentModalGroup(null)}
          tableNumber={paymentModalGroup?.group?.tableNumber || activeTable || 'T01'}
          bookingId={paymentModalGroup?.group?.bookingId || ''}
          orderId={sessionStorage.getItem(QR_ORDER_ID_KEY) || ''}
          items={paymentModalGroup?.items || []}
          totalAmount={paymentModalGroup?.total || 0}
          advancePaid={paymentModalGroup?.advancePaid || 0}
          customerName={currentUser?.name || 'Guest'}
          customerEmail={currentUser?.email || ''}
          customerPhone={currentUser?.phone || ''}
          initialReceipt={orderStage === 'paid' ? paymentReceipt : null}
          onPaymentSuccess={handleOrdersPaymentSuccess}
        />

        {/* Invoice Bill Modal */}
        {invoiceModalData && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full border border-[#EFE7E4] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
              <div className="bg-[#671628] px-6 py-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                    <Receipt className="w-5 h-5 text-[#FABE24]" />
                  </div>
                  <div>
                    <h3 className="font-hanken font-bold text-base leading-tight">Tax Invoice &amp; Dining Bill</h3>
                    <p className="text-[11px] text-white/80 font-mono">{invoiceModalData.invoiceNo}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInvoiceModalData(null)}
                  className="p-1.5 rounded-full hover:bg-white/15 text-white/90 cursor-pointer"
                  aria-label="Close invoice"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs sm:text-sm max-h-[75vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-3 bg-[#FAF5EE] rounded-2xl p-3.5 border border-[#EFE7E4] text-xs">
                  <div>
                    <span className="text-[#796B6E] block">Customer</span>
                    <span className="font-bold text-[#2D2224]">{invoiceModalData.customerName}</span>
                  </div>
                  <div>
                    <span className="text-[#796B6E] block">Table &amp; Area</span>
                    <span className="font-bold text-[#2D2224]">
                      Table {invoiceModalData.tableNumber} ({invoiceModalData.tableSeats}-Seater)
                    </span>
                  </div>
                  <div>
                    <span className="text-[#796B6E] block">Order ID</span>
                    <span className="font-mono font-bold text-[#671628]">{invoiceModalData.orderId}</span>
                  </div>
                  <div>
                    <span className="text-[#796B6E] block">Date &amp; Time</span>
                    <span className="font-semibold text-[#2D2224]">
                      {invoiceModalData.date}{invoiceModalData.time ? ` • ${invoiceModalData.time}` : ''}
                    </span>
                  </div>
                </div>

                <div className="border border-[#EFE7E4] rounded-2xl overflow-hidden">
                  <div className="bg-[#FAF0EB] px-4 py-2.5 flex items-center justify-between text-[11px] font-bold text-[#4A2D33] uppercase">
                    <span>Ordered Dishes</span>
                    <span>Amount</span>
                  </div>
                  <div className="divide-y divide-[#F5EDE8] max-h-48 overflow-y-auto">
                    {invoiceModalData.items.length === 0 ? (
                      <div className="px-4 py-4 text-center text-xs text-[#796B6E]">No items recorded.</div>
                    ) : (
                      invoiceModalData.items.map((item, idx) => (
                        <div key={item.id || idx} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#2D2224] truncate">
                              {item.qty} × {item.details}
                            </p>
                            {item.customization && item.customization !== 'Standard' && (
                              <p className="text-[11px] text-[#796B6E] truncate">{item.customization}</p>
                            )}
                          </div>
                          <span className="font-bold font-mono text-[#2D2224] shrink-0">
                            ₹{Number(item.amount || 0).toFixed(2)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-[#FAF5EE] rounded-2xl p-4 border border-[#EFE7E4] space-y-2 text-xs">
                  <div className="flex justify-between text-[#796B6E]">
                    <span>Items Subtotal</span>
                    <span className="font-mono font-semibold text-[#2D2224]">
                      ₹{invoiceModalData.subtotal.toFixed(2)}
                    </span>
                  </div>
                  {invoiceModalData.advanceDeducted > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Advance Deducted ({invoiceModalData.tableSeats} Chair Table)</span>
                      <span className="font-mono font-semibold">
                        -₹{invoiceModalData.advanceDeducted.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-2 border-t border-[#E8DDD8]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#2D2224]">Total Paid</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {invoiceModalData.paymentStatus} • {invoiceModalData.paymentMethod}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-lg text-[#671628]">
                      ₹{invoiceModalData.netAmount.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#671628] text-[#671628] hover:bg-[#FAF0EB] text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Invoice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceModalData(null)}
                    className="px-5 py-2 rounded-full bg-[#671628] hover:bg-[#521120] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default CustomerOrdersPage;
