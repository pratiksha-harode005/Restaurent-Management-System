import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAppStore } from '../../store/store';
import { useAuth } from '../../hooks/useAuth';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import OrderPaymentModal from '../../components/common/OrderPaymentModal';
import FoodTypeSymbol, { resolveDishIsVeg } from '../../components/common/FoodTypeSymbol';
import { DISH_CUSTOMIZATION_OPTIONS, buildCustomizationText } from '../customer/menuCustomization';

import {
  normalizeTableCode,
  readVerifiedQrSession,
  readOrderStage,
  writeOrderStage,
  readPaymentReceipt,
  writePaymentReceipt,
  clearAllOrderFlowStorage,
  markQrBookingDeactivated,
  isQrBookingDeactivated,
  DEACTIVATED_QR_KEY,
  ORDER_STAGE_KEY,
  QR_VERIFIED_KEY,
  QR_SELECTED_DISHES_KEY,
  QR_ORDER_ID_KEY,
  QR_PAYMENT_RECEIPT_KEY
} from '../../utils/orderFlowStorage';
import { 
  Search, 
  Calendar, 
  ShoppingBag, 
  Check, 
  Plus,
  Minus,
  Utensils,
  LayoutGrid,
  Leaf,
  Wine,
  Pizza,
  Flame,
  Fish,
  Soup,
  Cake,
  Boxes,
  BadgePercent,
  X,
  ArrowRight,
  IndianRupee,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  QrCode,
  Lock,
  LogIn,
  AlertCircle,
  CheckCircle2,
  CreditCard
} from 'lucide-react';

const readStoredSelectedDishes = (userId, bookingId, tableNo) => {
  try {
    if (!userId || !bookingId || !tableNo) return null;
    const raw = sessionStorage.getItem(QR_SELECTED_DISHES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.userId === userId &&
      parsed.bookingId === bookingId &&
      parsed.tableNo === tableNo &&
      Array.isArray(parsed.items)
    ) {
      return parsed.items;
    }
    return null;
  } catch (e) {
    return null;
  }
};

const CATEGORY_DROPDOWN_OPTIONS = ['All', 'Main Course', 'Starters', 'Pizza', 'Salads', 'Desserts'];
const FOOD_TYPE_OPTIONS = ['All', 'Veg', 'Non-Veg'];
const STARTER_DISH_NAMES = new Set([
  'stuffed mushrooms',
  'grilled vegetables platter',
  'truffle parmesan hand-cut fries',
  'crispy wagyu beef tataki',
  'hokkaido truffle salmon aburi roll',
  'artisan truffle xiao long bao',
  'crispy szechuan chili duck bao',
  'imperial steamed prawn dumplings'
]);

export const CURATED_MENU_SECTIONS = [
  {
    id: 'main-course',
    categoryType: 'Main Course',
    title: 'Main Course',
    subtitle: 'A selection of our signature Italian mains crafted to perfection.',
    itemCount: '10 Items',
    icon: Utensils,
    image: '/menu-cat-mains.jpg',
    imagePosition: 'left', // Alternating layout
    columns: [
      [
        { name: 'Truffle Risotto', price: '₹420.00', priceNum: 420.00, veg: true },
        { name: 'Slow-Cooked Osso Buco', price: '₹560.00', priceNum: 560.00, veg: false },
        { name: 'Fettuccine Alfredo', price: '₹380.00', priceNum: 380.00, veg: true },
        { name: 'Spaghetti Carbonara', price: '₹360.00', priceNum: 360.00, veg: false },
        { name: 'Lasagna Bolognese', price: '₹400.00', priceNum: 400.00, veg: false },
      ],
      [
        { name: 'Chicken Milanese', price: '₹380.00', priceNum: 380.00, veg: false },
        { name: 'Seafood Risotto', price: '₹480.00', priceNum: 480.00, veg: false },
        { name: 'Grilled Salmon', price: '₹520.00', priceNum: 520.00, veg: false },
        { name: 'Eggplant Parmigiana', price: '₹340.00', priceNum: 340.00, veg: true },
        { name: 'Margherita Pizza', price: '₹320.00', priceNum: 320.00, veg: true },
      ]
    ]
  },
  {
    id: 'vegetarian',
    categoryType: 'Vegetarian',
    title: 'Vegetarian',
    subtitle: 'Fresh, vibrant and flavorful plant-based culinary creations.',
    itemCount: '6 Items',
    icon: Leaf,
    image: '/menu-cat-vegetarian.jpg',
    imagePosition: 'right', // Alternating layout
    columns: [
      [
        { name: 'Caprese Salad', price: '₹240.00', priceNum: 240.00, veg: true },
        { name: 'Mediterranean Salad', price: '₹260.00', priceNum: 260.00, veg: true },
        { name: 'Vegetable Risotto', price: '₹380.00', priceNum: 380.00, veg: true },
      ],
      [
        { name: 'Garden Fresh Pasta', price: '₹320.00', priceNum: 320.00, veg: true },
        { name: 'Stuffed Mushrooms', price: '₹280.00', priceNum: 280.00, veg: true },
        { name: 'Grilled Vegetables Platter', price: '₹310.00', priceNum: 310.00, veg: true },
      ]
    ]
  },
  {
    id: 'italian',
    categoryType: 'Italian',
    title: 'Italian',
    subtitle: 'Traditional wood-fired stone-baked Italian artisanal pizzas.',
    itemCount: '6 Items',
    icon: Pizza,
    image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80',
    imagePosition: 'left', // Alternating layout
    columns: [
      [
        { name: 'Margherita Pizza', price: '₹320.00', priceNum: 320.00, veg: true },
        { name: 'Truffle Pizza', price: '₹480.00', priceNum: 480.00, veg: true },
        { name: 'Prosciutto Pizza', price: '₹420.00', priceNum: 420.00, veg: false },
      ],
      [
        { name: 'Quattro Formaggi', price: '₹390.00', priceNum: 390.00, veg: true },
        { name: 'Diavola Pizza', price: '₹410.00', priceNum: 410.00, veg: false },
        { name: 'Vegetariana Pizza', price: '₹350.00', priceNum: 350.00, veg: true },
      ]
    ]
  },
  {
    id: 'desserts',
    categoryType: 'Desserts',
    title: 'Desserts',
    subtitle: 'End your meal on a sweet note.',
    itemCount: '5 Items',
    icon: Cake,
    image: '/menu-cat-desserts.jpg',
    imagePosition: 'right', // Alternating layout
    columns: [
      [
        { name: 'Tiramisu alla Lunar', price: '₹280.00', priceNum: 280.00, veg: true },
        { name: 'Panna Cotta', price: '₹240.00', priceNum: 240.00, veg: true },
        { name: 'Chocolate Fondant', price: '₹290.00', priceNum: 290.00, veg: true },
      ],
      [
        { name: 'Affogato', price: '₹190.00', priceNum: 190.00, veg: true },
        { name: 'Gelato (Assorted)', price: '₹160.00', priceNum: 160.00, veg: true },
      ]
    ]
  },
  {
    id: 'wine-beverages',
    categoryType: 'Wine & Beverages',
    title: 'Wine & Beverages',
    subtitle: 'A curated selection to perfectly complement your meal.',
    itemCount: '8 Items',
    icon: Wine,
    image: '/menu-cat-wine.jpg',
    imagePosition: 'left', // Alternating layout
    columns: [
      [
        { name: 'Chianti Classico', price: '₹650.00', priceNum: 650.00, veg: true },
        { name: 'Pinot Grigio', price: '₹580.00', priceNum: 580.00, veg: true },
        { name: 'Prosecco', price: '₹520.00', priceNum: 520.00, veg: true },
        { name: 'Sangiovese', price: '₹610.00', priceNum: 610.00, veg: true },
      ],
      [
        { name: 'Merlot', price: '₹590.00', priceNum: 590.00, veg: true },
        { name: 'Chardonnay', price: '₹570.00', priceNum: 570.00, veg: true },
        { name: 'Espresso', price: '₹120.00', priceNum: 120.00, veg: true },
        { name: 'Cappuccino', price: '₹150.00', priceNum: 150.00, veg: true },
      ]
    ]
  },
  {
    id: 'combo',
    categoryType: 'Combo',
    title: 'Combo',
    subtitle: 'Value-packed meal pairings, burgers, pizzas and sharing combo feasts.',
    itemCount: '6 Items',
    icon: Boxes,
    image: 'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=800&q=80',
    imagePosition: 'right', // Alternating layout
    columns: [
      [
        { name: 'Pizza & Pasta Combo', price: '₹449.00', priceNum: 449.00, veg: true },
        { name: 'Burger & Fries Combo', price: '₹349.00', priceNum: 349.00, veg: false },
        { name: 'Pasta & Drink Combo', price: '₹329.00', priceNum: 329.00, veg: true },
      ],
      [
        { name: 'Pizza & Drink Combo', price: '₹399.00', priceNum: 399.00, veg: true },
        { name: 'Family Feast Combo', price: '₹899.00', priceNum: 899.00, veg: false },
        { name: "Chef's Special Combo", price: '₹749.00', priceNum: 749.00, veg: false },
      ]
    ]
  },
  {
    id: 'promo',
    categoryType: 'Promo',
    title: 'Promo',
    subtitle: 'Exclusive seasonal specials, tasting flights, and limited-time offers.',
    itemCount: '6 Items',
    icon: BadgePercent,
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    imagePosition: 'left', // Alternating layout
    columns: [
      [
        { name: 'Lunch Special Combo', price: '₹399.00', priceNum: 399.00, veg: true },
        { name: 'Dinner Delight Combo', price: '₹599.00', priceNum: 599.00, veg: false },
        { name: 'Family Feast Combo', price: '₹999.00', priceNum: 999.00, veg: false },
      ],
      [
        { name: 'Weekend Brunch Offer', price: '₹449.00', priceNum: 449.00, veg: true },
        { name: 'Couple Special Combo', price: '₹799.00', priceNum: 799.00, veg: false },
        { name: 'Celebration Combo', price: '₹1299.00', priceNum: 1299.00, veg: false },
      ]
    ]
  },
  {
    id: 'american',
    categoryType: 'American',
    title: 'American',
    subtitle: 'USDA Prime dry-aged steaks, artisan burgers, and smoked cutlets.',
    itemCount: '4 Items',
    icon: Flame,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    imagePosition: 'right', // Alternating layout
    columns: [
      [
        { name: 'Prime Espresso Dry-Aged Ribeye', price: '₹850.00', priceNum: 850.00, veg: false },
        { name: 'Lunar Double Wagyu Smash Burger', price: '₹450.00', priceNum: 450.00, veg: false },
      ],
      [
        { name: 'Rosemary Glazed Colorado Lamb', price: '₹690.00', priceNum: 690.00, veg: false },
        { name: 'Truffle Parmesan Hand-Cut Fries', price: '₹220.00', priceNum: 220.00, veg: true },
      ]
    ]
  },
  {
    id: 'japanese',
    categoryType: 'Japanese',
    title: 'Japanese',
    subtitle: 'Mastercrafted sushi rolls and umami-rich Robata specialties.',
    itemCount: '4 Items',
    icon: Fish,
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80',
    imagePosition: 'left', // Alternating layout
    columns: [
      [
        { name: 'Hokkaido Truffle Salmon Aburi Roll', price: '₹490.00', priceNum: 490.00, veg: false },
        { name: 'Miso Glazed Chilean Sea Bass', price: '₹680.00', priceNum: 680.00, veg: false },
      ],
      [
        { name: 'Crispy Wagyu Beef Tataki', price: '₹550.00', priceNum: 550.00, veg: false },
        { name: 'Edomae Unagi & Ikura Don', price: '₹580.00', priceNum: 580.00, veg: false },
      ]
    ]
  },
  {
    id: 'chinese',
    categoryType: 'Chinese',
    title: 'Chinese',
    subtitle: 'Artisan dumplings, handmade noodles, and slow-roasted duck.',
    itemCount: '4 Items',
    icon: Soup,
    image: 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=800&q=80',
    imagePosition: 'right', // Alternating layout
    columns: [
      [
        { name: 'Artisan Truffle Xiao Long Bao', price: '₹360.00', priceNum: 360.00, veg: false },
        { name: 'Crispy Szechuan Chili Duck Bao', price: '₹480.00', priceNum: 480.00, veg: false },
      ],
      [
        { name: 'Imperial Steamed Prawn Dumplings', price: '₹340.00', priceNum: 340.00, veg: false },
        { name: 'Wok-Tossed Wagyu in Black Pepper', price: '₹640.00', priceNum: 640.00, veg: false },
      ]
    ]
  }
];

export const PUBLIC_MENU_DISHES = CURATED_MENU_SECTIONS.flatMap((sec, secIdx) =>
  [...(sec.columns?.[0] || []), ...(sec.columns?.[1] || [])].map((dish, dishIdx) => ({
    id: `menu-${secIdx}-${dishIdx}`,
    name: dish.name,
    price: Number(dish.priceNum) || 0,
    veg: Boolean(dish.veg),
    category: sec.categoryType || sec.title,
    subcategory: sec.title,
    available: true,
  }))
);

export const MenuPage = () => {
  const { currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const {
    bookings,
    sessions,
    orders,
    payments = [],
    refreshOrders,
    refreshPayments,
    refreshBookings,
    startTableSession,
    placeOrder,
    updateOrderItems,
    settleSessionPayment,
    updateBooking,
    validateTableQR,
    submitOrderPayment
  } = useAppStore();

  const [qrSyncTick, setQrSyncTick] = useState(0);

  useEffect(() => {
    refreshOrders?.();
    refreshPayments?.();
    refreshBookings?.();

    const bump = () => setQrSyncTick((t) => t + 1);
    const onStorage = (e) => {
      if (!e.key || e.key === DEACTIVATED_QR_KEY || e.key === 'lunar_pending_dishes' || e.key.startsWith('lunar_ordered_dishes_')) {
        bump();
      }
    };
    window.addEventListener('lunar-qr-deactivated', bump);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lunar-qr-deactivated', bump);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [foodTypeFilter, setFoodTypeFilter] = useState('All');
  const [openFilterDropdown, setOpenFilterDropdown] = useState(null); // 'category' | 'foodType' | null
  const filterControlsRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [verifiedQrSession, setVerifiedQrSession] = useState(readVerifiedQrSession);
  const [selectedDishes, setSelectedDishes] = useState(() => {
    const qr = readVerifiedQrSession();
    return qr ? readStoredSelectedDishes(qr.userId, qr.bookingId, qr.tableNo) || [] : [];
  });
  const [placedDishNames, setPlacedDishNames] = useState(() => {
    const qr = readVerifiedQrSession();
    const restored = qr ? readStoredSelectedDishes(qr.userId, qr.bookingId, qr.tableNo) || [] : [];
    const hasOrderId = Boolean(sessionStorage.getItem(QR_ORDER_ID_KEY));
    return hasOrderId ? new Set(restored.map((d) => d.name.toLowerCase())) : new Set();
  });
  const [orderStage, setOrderStage] = useState(() => {
    const qr = readVerifiedQrSession();
    return qr ? readOrderStage(qr) : 'selecting';
  });
  const [paymentReceipt, setPaymentReceipt] = useState(() => {
    const qr = readVerifiedQrSession();
    return qr ? readPaymentReceipt(qr) : null;
  });
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [customizingDish, setCustomizingDish] = useState(null);
  const [customizationDropdownOpen, setCustomizationDropdownOpen] = useState(false);
  const [orderToast, setOrderToast] = useState(null);
  const [qrBanner, setQrBanner] = useState(null);
  const [qrSyncedOnce, setQrSyncedOnce] = useState(false);

  useEffect(() => {
    if (!openFilterDropdown) return;
    const handleClickOutside = (event) => {
      if (filterControlsRef.current && !filterControlsRef.current.contains(event.target)) {
        setOpenFilterDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [openFilterDropdown]);

  // Table QR query params (?table=T07&qr=1) set only when scanning a table QR code
  const [searchParams] = useSearchParams();
  const tableParam = normalizeTableCode(searchParams.get('table'));
  const isQrScan = searchParams.get('qr') === '1';

  // Active (Confirmed / Checked-In) bookings belonging to the logged-in user
  const userActiveBookings = useMemo(() => {
    if (!isAuthenticated || !currentUser || !Array.isArray(bookings)) return [];
    const paidOrderIds = new Set(
      (payments || [])
        .filter((p) => String(p?.status || '').toLowerCase() === 'paid' && p?.orderId)
        .map((p) => String(p.orderId))
    );
    const paidBookingIds = new Set(
      (payments || [])
        .filter((p) => String(p?.status || '').toLowerCase() === 'paid' && p?.bookingId)
        .map((p) => String(p.bookingId))
    );
    const paidTables = new Set(
      (payments || [])
        .filter((p) => String(p?.status || '').toLowerCase() === 'paid' && p?.tableNumber)
        .map((p) => normalizeTableCode(p.tableNumber))
    );
    const todayDateKey = (() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    })();
    const isOrderFromToday = (o) => {
      const raw = o?.updatedAt || o?.createdAt;
      if (!raw) return true;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return true;
      const dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return dk >= todayDateKey;
    };
    const allOrders = Array.isArray(orders) ? orders : [];
    return bookings.filter((b) => {
      const status = (b.status || '').toLowerCase();
      if (status === 'cancelled' || status === 'completed') return false;
      const bDateRaw = b.normalizedDate || b.date;
      if (bDateRaw && status !== 'checked-in' && status !== 'seated') {
        const bd = new Date(bDateRaw);
        if (!Number.isNaN(bd.getTime())) {
          const bdk = `${bd.getFullYear()}-${String(bd.getMonth() + 1).padStart(2, '0')}-${String(bd.getDate()).padStart(2, '0')}`;
          if (bdk < todayDateKey) return false;
        }
      }
      if (isQrBookingDeactivated(b.id)) return false;
      if (String(b.notes || '').toLowerCase().includes('dining order payment completed')) return false;
      const bTable = normalizeTableCode(b.table || b.tableNo);
      const bCreatedMs = Date.parse(b.createdAt || 0) || 0;
      const linkedOrders = allOrders
        .filter((o) => {
          if (o.reservationId || o.bookingId) {
            return o.reservationId === b.id || o.bookingId === b.id;
          }
          const oTable = normalizeTableCode(o.tableNumber || o.table);
          if (!bTable || !oTable || oTable !== bTable) return false;
          const oCreatedMs = Date.parse(o.createdAt || o.updatedAt || 0) || 0;
          return bCreatedMs > 0 ? oCreatedMs >= bCreatedMs - 60000 : isOrderFromToday(o);
        })
        .sort((a, x) => Date.parse(x.updatedAt || x.createdAt || 0) - Date.parse(a.updatedAt || a.createdAt || 0));
      const hasOpenOrder = linkedOrders.some((o) => {
        const st = String(o.status || '').toLowerCase();
        const pSt = String(o.paymentStatus || '').toLowerCase();
        return isOrderFromToday(o) && st !== 'cancelled' && st !== 'rejected' && st !== 'completed' && pSt !== 'paid';
      });
      const latestLinkedOrder = linkedOrders[0] || null;
      const latestIsCompleted =
        latestLinkedOrder && String(latestLinkedOrder.status || '').toLowerCase() === 'completed';
      const hasCompletedPaidOrder = linkedOrders.some((o) => {
        const st = String(o.status || '').toLowerCase();
        const isPaid =
          String(o.paymentStatus || '').toLowerCase() === 'paid' ||
          (o.id && paidOrderIds.has(String(o.id)));
        return st === 'completed' && isPaid;
      });
      if ((hasCompletedPaidOrder || latestIsCompleted) && !hasOpenOrder) return false;
      return (
        (b.userId && b.userId === currentUser.id) ||
        (currentUser.email && b.email?.toLowerCase() === currentUser.email.toLowerCase()) ||
        (currentUser.name && b.customerName?.toLowerCase() === currentUser.name.toLowerCase())
      );
    }).sort((a, b) => {
      const aConf = ['confirmed', 'checked-in', 'seated'].includes(String(a.status || '').toLowerCase()) ? 1 : 0;
      const bConf = ['confirmed', 'checked-in', 'seated'].includes(String(b.status || '').toLowerCase()) ? 1 : 0;
      if (aConf !== bConf) return bConf - aConf;
      return (Date.parse(b.createdAt || 0) || 0) - (Date.parse(a.createdAt || 0) || 0);
    });
  }, [isAuthenticated, currentUser, bookings, orders, payments, qrSyncTick]);

  const primaryBooking = userActiveBookings[0] || null;
  const primaryBookedTable = normalizeTableCode(primaryBooking?.table || primaryBooking?.tableNo);
  const hasBookedTable = userActiveBookings.length > 0;

  // Validate QR scan strictly against the logged-in user's booked table
  useEffect(() => {
    if (!isQrScan || !tableParam) {
      return;
    }

    if (!isAuthenticated || !currentUser) {
      setQrBanner({
        type: 'need_login',
        message: 'Ordering is locked. Please log in, book a table, and scan the QR code on your assigned table to order.'
      });
      return;
    }

    let cancelled = false;
    const syncAndVerify = async () => {
      const hasMatchedNow = userActiveBookings.some(
        (b) => normalizeTableCode(b.table || b.tableNo) === tableParam
      );
      if (!hasMatchedNow && !qrSyncedOnce) {
        await Promise.all([refreshBookings?.(), refreshOrders?.()]);
        if (!cancelled) {
          setQrSyncedOnce(true);
        }
        return;
      }

      if (userActiveBookings.length === 0) {
        clearAllOrderFlowStorage();
        setVerifiedQrSession(null);
        setSelectedDishes([]);
        setPlacedDishNames(new Set());
        setOrderStage('selecting');
        setPaymentReceipt(null);
        setQrBanner({
          type: 'need_booking',
          message: `This QR code is deactivated or no active booking was found for Table ${tableParam}. Please book a table first.`
        });
        return;
      }

      const matchedBooking = userActiveBookings.find(
        (b) => normalizeTableCode(b.table || b.tableNo) === tableParam
      );

      if (!matchedBooking) {
        setQrBanner({
          type: 'wrong_table',
          expectedTable: primaryBookedTable,
          scannedTable: tableParam,
          message: `This QR code is for Table ${tableParam}, whereas your reservation is for Table ${primaryBookedTable}. Please scan the QR code on Table ${primaryBookedTable}.`
        });
        return;
      }

      if (
        verifiedQrSession?.userId === currentUser.id &&
        verifiedQrSession?.tableNo === tableParam &&
        verifiedQrSession?.bookingId === matchedBooking.id
      ) {
        setQrBanner(null);
        return;
      }

      if (validateTableQR) {
        const res = await validateTableQR(tableParam, `${matchedBooking.id}-QR-${tableParam}`);
        if (cancelled) return;
        if (res && !res.fallback && res.ok === false) {
          setQrBanner({
            type: 'qr_invalid',
            message: res.error || 'This table QR code is inactive or outside the reservation window.'
          });
          return;
        }
      }

      const verifiedPayload = {
        userId: currentUser.id,
        tableNo: tableParam,
        bookingId: matchedBooking.id
      };
      sessionStorage.setItem('lunar_qr_verified', JSON.stringify(verifiedPayload));
      sessionStorage.setItem('lunar_active_table', tableParam);
      setVerifiedQrSession(verifiedPayload);
      setQrBanner(null);
    };

    syncAndVerify();
    return () => { cancelled = true; };
  }, [isQrScan, tableParam, isAuthenticated, currentUser, userActiveBookings, primaryBookedTable, verifiedQrSession, qrSyncedOnce]);

  // Clear local QR verification if user logs out or switches account
  useEffect(() => {
    if (!isAuthenticated || !currentUser) {
      setVerifiedQrSession(null);
      setSelectedDishes([]);
      setPlacedDishNames(new Set());
      setOrderStage('selecting');
      setPaymentReceipt(null);
    } else if (verifiedQrSession && verifiedQrSession.userId !== currentUser.id) {
      sessionStorage.removeItem(QR_VERIFIED_KEY);
      sessionStorage.removeItem('lunar_active_table');
      sessionStorage.removeItem(QR_SELECTED_DISHES_KEY);
      sessionStorage.removeItem(QR_ORDER_ID_KEY);
      sessionStorage.removeItem(ORDER_STAGE_KEY);
      sessionStorage.removeItem(QR_PAYMENT_RECEIPT_KEY);
      setVerifiedQrSession(null);
      setSelectedDishes([]);
      setPlacedDishNames(new Set());
      setOrderStage('selecting');
      setPaymentReceipt(null);
    }
  }, [isAuthenticated, currentUser, verifiedQrSession]);

  // If the logged-in customer already has an active dining order for their booked table,
  // keep ordering unlocked so they are not asked to scan the table QR code again.
  const bookingWithActiveOrder = useMemo(() => {
    if (!isAuthenticated || !currentUser || userActiveBookings.length === 0) return null;
    const dNow = new Date();
    const todayKey = `${dNow.getFullYear()}-${String(dNow.getMonth() + 1).padStart(2, '0')}-${String(dNow.getDate()).padStart(2, '0')}`;
    const activeOrders = Array.isArray(orders) ? orders : [];
    return (
      userActiveBookings.find((b) => {
        const bTable = normalizeTableCode(b.table || b.tableNo);
        return activeOrders.some((o) => {
          const st = String(o.status || '').toLowerCase();
          const pSt = String(o.paymentStatus || '').toLowerCase();
          if (st === 'cancelled' || st === 'rejected' || st === 'completed' || pSt === 'paid') return false;
          const rawDate = o.updatedAt || o.createdAt;
          if (rawDate) {
            const od = new Date(rawDate);
            if (!Number.isNaN(od.getTime())) {
              const ok = `${od.getFullYear()}-${String(od.getMonth() + 1).padStart(2, '0')}-${String(od.getDate()).padStart(2, '0')}`;
              if (ok < todayKey) return false;
            }
          }
          const oTable = normalizeTableCode(o.tableNumber || o.table);
          return (
            (o.reservationId && o.reservationId === b.id) ||
            (o.bookingId && o.bookingId === b.id) ||
            (bTable && oTable && oTable === bTable)
          );
        });
      }) || null
    );
  }, [isAuthenticated, currentUser, userActiveBookings, orders]);

  useEffect(() => {
    if (verifiedQrSession || !isAuthenticated || !currentUser || !bookingWithActiveOrder) return;
    const tableNo = normalizeTableCode(bookingWithActiveOrder.table || bookingWithActiveOrder.tableNo);
    if (!tableNo) return;
    const restoredPayload = {
      userId: currentUser.id,
      tableNo,
      bookingId: bookingWithActiveOrder.id
    };
    try {
      sessionStorage.setItem(QR_VERIFIED_KEY, JSON.stringify(restoredPayload));
      sessionStorage.setItem('lunar_active_table', tableNo);
    } catch {}
    setVerifiedQrSession(restoredPayload);
  }, [verifiedQrSession, isAuthenticated, currentUser, bookingWithActiveOrder]);

  // Clear any falsely deactivated Confirmed bookings from localStorage (e.g. from earlier historical-table-order bug)
  useEffect(() => {
    if (!Array.isArray(bookings) || bookings.length === 0) return;
    try {
      const raw = localStorage.getItem(DEACTIVATED_QR_KEY);
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list) || list.length === 0) return;
      const allOrders = Array.isArray(orders) ? orders : [];
      const cleaned = list.filter((entry) => {
        const bId = String(entry?.bookingId || '').trim();
        if (!bId) return false;
        const b = bookings.find((bk) => String(bk.id) === bId || String(bk.bookingRef) === bId);
        if (!b) return true;
        const st = String(b.status || '').toLowerCase();
        if (st === 'completed' || st === 'cancelled') return true;
        const hasOwnCompletedOrder = allOrders.some((o) => {
          const matchesId = (o.reservationId && String(o.reservationId) === bId) || (o.bookingId && String(o.bookingId) === bId);
          return matchesId && String(o.status || '').toLowerCase() === 'completed';
        });
        return hasOwnCompletedOrder;
      });
      if (cleaned.length !== list.length) {
        localStorage.setItem(DEACTIVATED_QR_KEY, JSON.stringify(cleaned));
        setQrSyncTick((t) => t + 1);
      }
    } catch {}
  }, [bookings, orders]);

  // Deactivate QR & clear old selected dishes once the table's order is Completed & Paid
  useEffect(() => {
    if (!verifiedQrSession || !isAuthenticated || !currentUser) return;
    const qrTable = normalizeTableCode(verifiedQrSession.tableNo);
    const qrBookingId = verifiedQrSession.bookingId;
    const paidOrderIds = new Set(
      (payments || [])
        .filter((p) => String(p?.status || '').toLowerCase() === 'paid' && p?.orderId)
        .map((p) => String(p.orderId))
    );
    const matchingBooking = (Array.isArray(bookings) ? bookings : []).find((b) => b.id === qrBookingId);
    const bCreatedMs = Date.parse(matchingBooking?.createdAt || 0) || 0;
    const matchingOrders = (Array.isArray(orders) ? orders : []).filter((o) => {
      if (o.reservationId || o.bookingId) {
        return Boolean(qrBookingId && (o.reservationId === qrBookingId || o.bookingId === qrBookingId));
      }
      const oTable = normalizeTableCode(o.tableNumber || o.table);
      if (!qrTable || !oTable || oTable !== qrTable) return false;
      const oCreatedMs = Date.parse(o.createdAt || o.updatedAt || 0) || 0;
      if (bCreatedMs > 0 && oCreatedMs > 0) return oCreatedMs >= bCreatedMs - 60000;
      return false;
    });
    const hasOpenOrder = matchingOrders.some((o) => {
      const st = String(o.status || '').toLowerCase();
      return st !== 'cancelled' && st !== 'rejected' && st !== 'completed';
    });
    const hasCompletedPaidOrder = matchingOrders.some((o) => {
      const st = String(o.status || '').toLowerCase();
      const isPaid =
        String(o.paymentStatus || '').toLowerCase() === 'paid' ||
        (o.id && paidOrderIds.has(String(o.id)));
      return st === 'completed' && isPaid;
    });
    const isBookingCompleted =
      matchingBooking &&
      (String(matchingBooking.status || '').toLowerCase() === 'completed' ||
        String(matchingBooking.notes || '').toLowerCase().includes('dining order payment completed'));

    if (!hasOpenOrder && (hasCompletedPaidOrder || isBookingCompleted || isQrBookingDeactivated(qrBookingId))) {
      markQrBookingDeactivated({ bookingId: qrBookingId, tableNo: qrTable });
      clearAllOrderFlowStorage();
      hydratedScopeKeyRef.current = '';
      setVerifiedQrSession(null);
      setSelectedDishes([]);
      setPlacedDishNames(new Set());
      setOrderStage('selecting');
      setPaymentReceipt(null);
      if (isQrScan) {
        navigate('/menu', { replace: true });
      }
    }
  }, [isQrScan, verifiedQrSession, isAuthenticated, currentUser, orders, payments, bookings, navigate, qrSyncTick]);

  // Verified booking & table exist after scanning QR code OR when an active order already exists for the booking
  const verifiedBooking = useMemo(() => {
    if (!isAuthenticated || !currentUser) return null;
    if (verifiedQrSession && verifiedQrSession.userId === currentUser.id) {
      const matched = userActiveBookings.find(
        (b) =>
          b.id === verifiedQrSession.bookingId ||
          normalizeTableCode(b.table || b.tableNo) === verifiedQrSession.tableNo
      );
      if (matched) return matched;
    }
    return bookingWithActiveOrder;
  }, [isAuthenticated, currentUser, verifiedQrSession, userActiveBookings, bookingWithActiveOrder]);

  const activeTable = verifiedBooking
    ? (verifiedQrSession?.tableNo || normalizeTableCode(verifiedBooking.table || verifiedBooking.tableNo))
    : null;
  const canOrder = Boolean(isAuthenticated && verifiedBooking && activeTable);

  const currentFlowScope = useMemo(
    () =>
      canOrder && currentUser?.id && verifiedBooking?.id && activeTable
        ? { userId: currentUser.id, bookingId: verifiedBooking.id, tableNo: activeTable }
        : null,
    [canOrder, currentUser?.id, verifiedBooking?.id, activeTable]
  );

  // Persist selected dishes in sessionStorage only for the verified user + booking + table
  const persistSelectedDishes = (items) => {
    if (!currentFlowScope) return;
    try {
      sessionStorage.setItem(
        QR_SELECTED_DISHES_KEY,
        JSON.stringify({
          userId: currentFlowScope.userId,
          bookingId: currentFlowScope.bookingId,
          tableNo: currentFlowScope.tableNo,
          items
        })
      );
    } catch (e) {}
  };

  const hydratedScopeKeyRef = useRef('');

  // Restore previously selected/ordered dishes and stage if user returns to Menu from My Order
  useEffect(() => {
    if (!currentFlowScope) {
      hydratedScopeKeyRef.current = '';
      if (selectedDishes.length > 0) setSelectedDishes([]);
      if (placedDishNames.size > 0) setPlacedDishNames(new Set());
      return;
    }
    const scopeKey = `${currentFlowScope.userId}:${currentFlowScope.bookingId}:${currentFlowScope.tableNo}`;
    if (hydratedScopeKeyRef.current === scopeKey) return;

    const restored = readStoredSelectedDishes(
      currentFlowScope.userId,
      currentFlowScope.bookingId,
      currentFlowScope.tableNo
    );
    const activeOrders = Array.isArray(orders) ? orders : [];
    const bCreatedMs = Date.parse(verifiedBooking?.createdAt || 0) || 0;
    const matchingOrder = activeOrders.find((o) => {
      const st = String(o.status || '').toLowerCase();
      const pSt = String(o.paymentStatus || '').toLowerCase();
      if (st === 'cancelled' || st === 'rejected' || st === 'completed' || pSt === 'paid') return false;
      if (o.reservationId || o.bookingId) {
        return (
          o.reservationId === currentFlowScope.bookingId ||
          o.bookingId === currentFlowScope.bookingId
        );
      }
      const oTable = normalizeTableCode(o.tableNumber || o.table);
      if (!currentFlowScope.tableNo || !oTable || oTable !== currentFlowScope.tableNo) return false;
      const oCreatedMs = Date.parse(o.createdAt || o.updatedAt || 0) || 0;
      return bCreatedMs > 0 && oCreatedMs > 0 && oCreatedMs >= bCreatedMs - 60000;
    });

    const storedOrderId = (() => {
      try {
        return sessionStorage.getItem(QR_ORDER_ID_KEY) || '';
      } catch {
        return '';
      }
    })();
    const storedOrderIsStale = Boolean(
      storedOrderId &&
      (!matchingOrder || String(matchingOrder.id) !== String(storedOrderId))
    );
    if (storedOrderIsStale) {
      try {
        sessionStorage.removeItem(QR_ORDER_ID_KEY);
        sessionStorage.removeItem(QR_SELECTED_DISHES_KEY);
        localStorage.removeItem('lunar_pending_dishes');
        if (currentFlowScope.tableNo) {
          localStorage.removeItem(`lunar_ordered_dishes_${currentFlowScope.tableNo}`);
        }
      } catch {}
    }

    if (!storedOrderIsStale && restored && restored.length > 0) {
      setSelectedDishes(restored);
      if (matchingOrder?.items?.length) {
        setPlacedDishNames(new Set(matchingOrder.items.map((d) => String(d.name || '').toLowerCase())));
        try {
          if (!sessionStorage.getItem(QR_ORDER_ID_KEY)) {
            sessionStorage.setItem(QR_ORDER_ID_KEY, matchingOrder.id);
          }
        } catch {}
      }
      hydratedScopeKeyRef.current = scopeKey;
    } else if (matchingOrder && Array.isArray(matchingOrder.items) && matchingOrder.items.length > 0) {
      const hydratedItems = matchingOrder.items.map((item) => {
        const priceNum = Number(item.price) || 0;
        const qty = Math.max(1, Number(item.qty) || 1);
        return {
          name: item.name,
          price: `₹${priceNum.toFixed(2)}`,
          priceNum,
          basePriceNum: priceNum,
          veg: item.veg === true || resolveDishIsVeg(item.name, item.veg),
          category: item.category || '',
          qty,
          customizationPreset: 'Standard',
          customNote: '',
          customization: item.customization || ''
        };
      });
      setSelectedDishes(hydratedItems);
      setPlacedDishNames(new Set(hydratedItems.map((d) => String(d.name || '').toLowerCase())));
      persistSelectedDishes(hydratedItems);
      syncPendingDishesStorage(hydratedItems);
      try {
        sessionStorage.setItem(QR_ORDER_ID_KEY, matchingOrder.id);
      } catch {}
      hydratedScopeKeyRef.current = scopeKey;
    } else if (activeOrders.length > 0) {
      hydratedScopeKeyRef.current = scopeKey;
    }

    const storedStage = readOrderStage(currentFlowScope);
    if (storedStage && storedStage !== 'selecting') {
      setOrderStage(storedStage);
    } else {
      setOrderStage('selecting');
    }
    setPaymentReceipt(readPaymentReceipt(currentFlowScope));
  }, [currentFlowScope, orders]);

  const getSelectedDishItem = (dishName) => {
    return selectedDishes.find((d) => d.name.toLowerCase() === dishName.toLowerCase()) || null;
  };

  const getSelectedQty = (dishName) => {
    const found = getSelectedDishItem(dishName);
    return found ? found.qty : 0;
  };

  const categoryScrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    if (categoryScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = categoryScrollRef.current;
      setCanScrollLeft(scrollLeft > 6);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 6);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, []);

  const handleScroll = (direction) => {
    if (categoryScrollRef.current) {
      const scrollAmount = direction === 'left' ? -220 : 220;
      categoryScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(checkScroll, 320);
    }
  };
  const [adminCategories, setAdminCategories] = useState(() => {
    try {
      const saved = localStorage.getItem('lunar_admin_categories_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    const syncAdminCats = () => {
      try {
        const saved = localStorage.getItem('lunar_admin_categories_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setAdminCategories(parsed);
        }
      } catch {
        // ignore storage errors
      }
    };
    const onStorage = (e) => {
      if (!e.key || e.key === 'lunar_admin_categories_v1' || e.key === 'lunar_admin_deleted_categories_v1') {
        syncAdminCats();
      }
    };
    window.addEventListener('lunar-categories-updated', syncAdminCats);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lunar-categories-updated', syncAdminCats);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const categories = useMemo(() => {
    const baseTabs = [
      { id: 'All', label: 'All', icon: LayoutGrid },
      { id: 'Main Course', label: 'Main Course', icon: Utensils },
      { id: 'Vegetarian', label: 'Vegetarian', icon: Leaf },
      { id: 'Beverages', label: 'Beverages', icon: Wine },
      { id: 'Italian', label: 'Italian', icon: Pizza },
      { id: 'American', label: 'American', icon: Flame },
      { id: 'Japanese', label: 'Japanese', icon: Fish },
      { id: 'Chinese', label: 'Chinese', icon: Soup },
      { id: 'Desserts', label: 'Desserts', icon: Cake },
      { id: 'Combo', label: 'Combo', icon: Boxes },
      { id: 'Promo', label: 'Promo', icon: BadgePercent },
    ];
    let deletedCats = new Set();
    try {
      const dRaw = JSON.parse(localStorage.getItem('lunar_admin_deleted_categories_v1') || '[]');
      if (Array.isArray(dRaw)) deletedCats = new Set(dRaw.map((n) => String(n || '').trim().toLowerCase()));
    } catch {}
    const inactiveCats = new Set(
      (adminCategories || [])
        .filter((c) => c.status !== 'Active')
        .map((c) => String(c.name || '').trim().toLowerCase())
    );
    const filteredBase = baseTabs.filter((t) => {
      if (t.id === 'All') return true;
      const k = t.id.toLowerCase();
      return !deletedCats.has(k) && !inactiveCats.has(k);
    });
    const existingIds = new Set(filteredBase.map((t) => t.id.toLowerCase()));
    (adminCategories || [])
      .filter((c) => c.status === 'Active' && c.name && !deletedCats.has(String(c.name).trim().toLowerCase()))
      .forEach((c) => {
        const k = String(c.name).trim().toLowerCase();
        if (!existingIds.has(k)) {
          existingIds.add(k);
          filteredBase.push({ id: c.name, label: c.name, icon: Utensils });
        }
      });
    return filteredBase;
  }, [adminCategories]);

  // ========================================================
  // DIV 3: CURATED CATEGORY CARDS (All cards visible on 'All', Appetizers Removed)
  // All prices in Indian Rupee (₹)
  // ========================================================
  const [adminFoodItems, setAdminFoodItems] = useState(() => {
    try {
      const saved = localStorage.getItem('lunar_admin_food_items_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    const syncAdminMenu = () => {
      try {
        const saved = localStorage.getItem('lunar_admin_food_items_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setAdminFoodItems(parsed);
        }
      } catch {
        // ignore storage errors
      }
    };
    const onStorage = (e) => {
      if (!e.key || e.key === 'lunar_admin_food_items_v1') syncAdminMenu();
    };
    window.addEventListener('lunar-food-items-updated', syncAdminMenu);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lunar-food-items-updated', syncAdminMenu);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const curatedSections = useMemo(() => {
    const adminByName = new Map();
    (adminFoodItems || []).forEach((item) => {
      const key = String(item.name || '').trim().toLowerCase();
      if (key) adminByName.set(key, item);
      (item.previousNames || []).forEach((prev) => {
        const prevKey = String(prev || '').trim().toLowerCase();
        if (prevKey && !adminByName.has(prevKey)) {
          adminByName.set(prevKey, item);
        }
      });
    });

    let deletedNamesSet = new Set();
    try {
      const deletedRaw = JSON.parse(localStorage.getItem('lunar_admin_deleted_food_names_v1') || '[]');
      if (Array.isArray(deletedRaw)) {
        deletedNamesSet = new Set(deletedRaw.map((n) => String(n || '').trim().toLowerCase()));
      }
    } catch {
      // ignore storage errors
    }

    let deletedCategoriesSet = new Set();
    try {
      const deletedCatRaw = JSON.parse(localStorage.getItem('lunar_admin_deleted_categories_v1') || '[]');
      if (Array.isArray(deletedCatRaw)) {
        deletedCategoriesSet = new Set(deletedCatRaw.map((n) => String(n || '').trim().toLowerCase()));
      }
    } catch {
      // ignore storage errors
    }

    const adminCatByName = new Map();
    (adminCategories || []).forEach((cat) => {
      const key = String(cat.name || '').trim().toLowerCase();
      if (key) adminCatByName.set(key, cat);
      (cat.previousNames || []).forEach((prev) => {
        const prevKey = String(prev || '').trim().toLowerCase();
        if (prevKey && !adminCatByName.has(prevKey)) {
          adminCatByName.set(prevKey, cat);
        }
      });
    });

    const resolveTargetCategory = (rawCat) => {
      const c = String(rawCat || '').trim().toLowerCase();
      if (c === 'pizza') return 'italian';
      if (c === 'starters' || c === 'salads') return 'vegetarian';
      return c || 'main course';
    };

    const placedKeys = new Set();
    const handledCatKeys = new Set();
    const updatedSections = [];

    CURATED_MENU_SECTIONS.forEach((sec) => {
      const origCatKey = String(sec.categoryType || sec.title || '').trim().toLowerCase();
      if (deletedCategoriesSet.has(origCatKey)) return;

      const matchedAdminCat = adminCatByName.get(origCatKey);
      if (matchedAdminCat && matchedAdminCat.status !== 'Active') {
        handledCatKeys.add(origCatKey);
        return;
      }

      const effectiveTitle = matchedAdminCat?.name || sec.title;
      const effectiveCatKey = String(effectiveTitle || origCatKey).trim().toLowerCase();
      handledCatKeys.add(origCatKey);
      handledCatKeys.add(effectiveCatKey);

      const allDishes = (sec.columns || []).flat();
      const nextDishes = [];

      allDishes.forEach((dish) => {
        const dishKey = String(dish.name || '').trim().toLowerCase();
        if (deletedNamesSet.has(dishKey)) return;
        const adminItem = adminByName.get(dishKey);
        if (adminItem) {
          const adminCatKey = resolveTargetCategory(adminItem.category);
          if (adminItem.availability === 'Unavailable') {
            placedKeys.add(String(adminItem.name || '').trim().toLowerCase());
            return;
          }
          if (adminCatKey !== origCatKey && adminCatKey !== effectiveCatKey) {
            return;
          }
          const finalKey = String(adminItem.name || '').trim().toLowerCase();
          placedKeys.add(finalKey);
          const priceNum = Number(adminItem.price) || dish.priceNum || 0;
          nextDishes.push({
            ...dish,
            name: adminItem.name,
            priceNum,
            price: `₹${priceNum.toFixed(2)}`,
            veg: adminItem.foodType === 'Veg'
          });
        } else {
          nextDishes.push(dish);
        }
      });

      (adminFoodItems || []).forEach((adminItem) => {
        if (adminItem.availability === 'Unavailable') return;
        const itemKey = String(adminItem.name || '').trim().toLowerCase();
        if (!itemKey || placedKeys.has(itemKey)) return;
        const adminCatKey = resolveTargetCategory(adminItem.category);
        if (adminCatKey === origCatKey || adminCatKey === effectiveCatKey) {
          placedKeys.add(itemKey);
          const priceNum = Number(adminItem.price) || 0;
          nextDishes.push({
            name: adminItem.name,
            priceNum,
            price: `₹${priceNum.toFixed(2)}`,
            veg: adminItem.foodType === 'Veg'
          });
        }
      });

      const mid = Math.ceil(nextDishes.length / 2);
      updatedSections.push({
        ...sec,
        title: effectiveTitle,
        categoryType: effectiveTitle,
        image: matchedAdminCat?.image || sec.image,
        itemCount: `${nextDishes.length} Items`,
        columns: [nextDishes.slice(0, mid), nextDishes.slice(mid)]
      });
    });

    (adminCategories || []).forEach((cat) => {
      if (cat.status !== 'Active' || !cat.name) return;
      const catKey = String(cat.name).trim().toLowerCase();
      if (deletedCategoriesSet.has(catKey) || handledCatKeys.has(catKey)) return;
      handledCatKeys.add(catKey);

      const catDishes = [];
      (adminFoodItems || []).forEach((adminItem) => {
        if (adminItem.availability === 'Unavailable') return;
        const itemKey = String(adminItem.name || '').trim().toLowerCase();
        if (!itemKey || placedKeys.has(itemKey)) return;
        if (String(adminItem.category || '').trim().toLowerCase() === catKey) {
          placedKeys.add(itemKey);
          const priceNum = Number(adminItem.price) || 0;
          catDishes.push({
            name: adminItem.name,
            priceNum,
            price: `₹${priceNum.toFixed(2)}`,
            veg: adminItem.foodType === 'Veg'
          });
        }
      });

      const mid = Math.ceil(catDishes.length / 2);
      updatedSections.push({
        id: `cat-${cat.id || catKey.replace(/[^a-z0-9]/g, '-')}`,
        categoryType: cat.name,
        title: cat.name,
        subtitle: `Freshly curated ${cat.name} selections from our kitchen.`,
        itemCount: `${catDishes.length} ${catDishes.length === 1 ? 'Item' : 'Items'}`,
        icon: Utensils,
        image: cat.image || '/menu-cat-mains.jpg',
        imagePosition: updatedSections.length % 2 === 0 ? 'left' : 'right',
        columns: [catDishes.slice(0, mid), catDishes.slice(mid)],
        isAdminCategory: true
      });
    });

    const extraByCat = new Map();
    (adminFoodItems || []).forEach((adminItem) => {
      if (adminItem.availability === 'Unavailable') return;
      const itemKey = String(adminItem.name || '').trim().toLowerCase();
      if (!itemKey || placedKeys.has(itemKey)) return;
      const catLabel = String(adminItem.category || 'Specials').trim();
      const catKey = catLabel.toLowerCase();
      if (deletedCategoriesSet.has(catKey)) return;
      if (!extraByCat.has(catKey)) {
        extraByCat.set(catKey, { label: catLabel, dishes: [] });
      }
      const priceNum = Number(adminItem.price) || 0;
      extraByCat.get(catKey).dishes.push({
        name: adminItem.name,
        priceNum,
        price: `₹${priceNum.toFixed(2)}`,
        veg: adminItem.foodType === 'Veg'
      });
    });

    extraByCat.forEach(({ label, dishes }, catKey) => {
      const mid = Math.ceil(dishes.length / 2);
      updatedSections.push({
        id: `custom-${catKey.replace(/[^a-z0-9]/g, '-')}`,
        categoryType: label,
        title: label,
        subtitle: `Freshly curated ${label} selections from our kitchen.`,
        itemCount: `${dishes.length} Items`,
        icon: Utensils,
        image: '/menu-cat-mains.jpg',
        imagePosition: updatedSections.length % 2 === 0 ? 'left' : 'right',
        columns: [dishes.slice(0, mid), dishes.slice(mid)],
        isAdminCategory: true
      });
    });

    return updatedSections;
  }, [adminFoodItems, adminCategories]);

  const resetStageToSelecting = () => {
    setOrderStage('selecting');
    setPaymentReceipt(null);
    if (currentFlowScope) {
      writeOrderStage(currentFlowScope, 'selecting');
      try {
        sessionStorage.removeItem(QR_PAYMENT_RECEIPT_KEY);
      } catch (e) {}
    }
  };

  const syncPendingDishesStorage = (dishesList) => {
    if (!activeTable) return;
    try {
      const cleanTable = activeTable;
      const storedPending = localStorage.getItem('lunar_pending_dishes');
      const otherTablesPending = storedPending
        ? JSON.parse(storedPending).filter(
            (p) => normalizeTableCode(p.tableNo) !== cleanTable
          )
        : [];
      const nowDate = new Date();
      const nowTimeStr = nowDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      const nowIsoStr = nowDate.toISOString();
      const currentTablePending = (dishesList || []).map((dish, idx) => ({
        id: `order-${dish.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${idx}`,
        name: dish.name,
        price: dish.priceNum,
        qty: dish.qty,
        veg: resolveDishIsVeg(dish.name, dish.veg),
        category: dish.category || '',
        customization: dish.customization || '',
        notes: dish.customization || '',
        tableNo: cleanTable,
        addedAt: dish.addedAt || nowIsoStr,
        time: dish.addedTime || nowTimeStr,
        status: 'Dining Order'
      }));
      localStorage.setItem(
        'lunar_pending_dishes',
        JSON.stringify([...otherTablesPending, ...currentTablePending])
      );
    } catch (e) {}
  };

  const handleToggleSelectDish = (dish, sectionTitle = '') => {
    // View-only before customer logs in, books a table, and scans their booked table QR code
    if (!canOrder) return;

    const dishKey = dish.name.toLowerCase();
    const basePrice = dish.priceNum || parseFloat(String(dish.price).replace(/[^0-9.]/g, '')) || 250;
    const existing = selectedDishes.find((item) => item.name.toLowerCase() === dishKey);

    setCustomizationDropdownOpen(false);
    setCustomizingDish({
      dish,
      category: existing?.category || sectionTitle || '',
      basePriceNum: existing?.basePriceNum ?? basePrice,
      qty: existing?.qty || 1,
      customizationPreset: existing?.customizationPreset || 'Standard',
      customNote: existing?.customNote || '',
      isAlreadySelected: Boolean(existing)
    });
  };

  const handleSaveCustomizedDish = () => {
    if (!canOrder || !customizingDish) return;
    const { dish, category, basePriceNum, qty, customizationPreset, customNote } = customizingDish;
    const dishKey = dish.name.toLowerCase();
    const presetObj = DISH_CUSTOMIZATION_OPTIONS.find((opt) => opt.value === customizationPreset);
    const extraPrice = presetObj ? presetObj.extraPrice : 0;
    const finalUnitPrice = basePriceNum + extraPrice;
    const customization = buildCustomizationText(customizationPreset, customNote);

    setSelectedDishes((prev) => {
      const existingEntry = prev.find((item) => item.name.toLowerCase() === dishKey);
      const nowDate = new Date();
      const updatedEntry = {
        name: dish.name,
        category: category || '',
        basePriceNum,
        extraPrice,
        priceNum: finalUnitPrice,
        price: `₹${finalUnitPrice.toFixed(2)}`,
        qty: Math.max(1, qty || 1),
        veg: dish.veg === true,
        customizationPreset,
        customNote,
        customization,
        addedAt: existingEntry?.addedAt || nowDate.toISOString(),
        addedTime: existingEntry?.addedTime || nowDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
      };
      const next = existingEntry
        ? prev.map((item) => (item.name.toLowerCase() === dishKey ? updatedEntry : item))
        : [...prev, updatedEntry];
      persistSelectedDishes(next);
      syncPendingDishesStorage(next);
      return next;
    });

    resetStageToSelecting();
    setCustomizingDish(null);
  };

  const handleRemoveCustomizedDish = (dishName) => {
    if (!canOrder) return;
    const dishKey = dishName.toLowerCase();
    setSelectedDishes((prev) => {
      const next = prev.filter((item) => item.name.toLowerCase() !== dishKey);
      persistSelectedDishes(next);
      syncPendingDishesStorage(next);
      return next;
    });
    resetStageToSelecting();
    setCustomizingDish(null);
  };

  const handleUpdateDishQty = (dishName, delta) => {
    if (!canOrder) return;
    const dishKey = dishName.toLowerCase();
    setSelectedDishes((prev) => {
      const next = prev
        .map((item) =>
          item.name.toLowerCase() === dishKey
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0);
      persistSelectedDishes(next);
      syncPendingDishesStorage(next);
      return next;
    });
    resetStageToSelecting();
  };

  const handleClearSelectedDishes = () => {
    setSelectedDishes([]);
    setPlacedDishNames(new Set());
    setOrderStage('selecting');
    setPaymentReceipt(null);
    syncPendingDishesStorage([]);
    try {
      sessionStorage.removeItem(QR_SELECTED_DISHES_KEY);
      sessionStorage.removeItem(ORDER_STAGE_KEY);
      sessionStorage.removeItem(QR_ORDER_ID_KEY);
      sessionStorage.removeItem(QR_PAYMENT_RECEIPT_KEY);
      if (activeTable) {
        localStorage.removeItem(`lunar_ordered_dishes_${activeTable}`);
      }
    } catch (e) {}
  };

  const getActiveTableSession = () => {
    if (!activeTable) return null;
    return (
      sessions?.find(
        (s) =>
          s.status === 'Active' &&
          (normalizeTableCode(s.tableNumber) === activeTable ||
            normalizeTableCode(s.tableId) === activeTable)
      ) || null
    );
  };

  const handleGoToMyOrder = () => {
    if (!canOrder || selectedDishes.length === 0) return;

    persistSelectedDishes(selectedDishes);
    syncPendingDishesStorage(selectedDishes);
    navigate('/customer/orders');
  };

  const handlePlaceOrder = () => {
    if (!canOrder || selectedDishes.length === 0) return;

    const cleanTable = activeTable;
    const activeSession = getActiveTableSession();

    const sessionId = activeSession
      ? activeSession.sessionId
      : startTableSession({
          tableNumber: cleanTable,
          guestName: currentUser?.name || verifiedBooking?.customerName || 'Guest',
          guestPhone: currentUser?.phone || verifiedBooking?.contactNumber || '',
          partySize: parseInt(verifiedBooking?.guests, 10) || 2,
          reservationId: verifiedBooking?.id || null,
          advancePaid: Number(verifiedBooking?.paidAmount || verifiedBooking?.bookingDepositAmount || 0)
        });

    const orderItems = selectedDishes.map((dish, idx) => ({
      id: `dish-${dish.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${idx}`,
      name: dish.name,
      price: dish.priceNum,
      qty: dish.qty,
      veg: dish.veg === true,
      category: dish.category || '',
      customization: dish.customization || '',
      notes: dish.customization ? dish.customization : `Customer QR Order for Table ${cleanTable}`
    }));

    const existingOrderId = sessionStorage.getItem(QR_ORDER_ID_KEY);
    const existingOrder = existingOrderId ? orders?.find((o) => o.id === existingOrderId) : null;
    let resolvedOrderId = existingOrderId;

    if (existingOrder && updateOrderItems) {
      updateOrderItems(existingOrder.id, orderItems);
      resolvedOrderId = existingOrder.id;
    } else {
      resolvedOrderId = placeOrder({
        sessionId,
        tableNumber: cleanTable,
        reservationId: verifiedBooking?.id || '',
        items: orderItems,
        placedBy: currentUser?.name ? `Customer (${currentUser.name})` : 'Customer',
        waiter: activeSession?.waiter || 'Julian Vance'
      });
      try {
        sessionStorage.setItem(QR_ORDER_ID_KEY, resolvedOrderId);
      } catch (e) {}
    }

    syncPendingDishesStorage(selectedDishes);

    persistSelectedDishes(selectedDishes);
    setPlacedDishNames(new Set(selectedDishes.map((d) => d.name.toLowerCase())));
    setOrderStage('placed');
    if (currentFlowScope) {
      writeOrderStage(currentFlowScope, 'placed');
    }

    const totalItems = selectedDishes.reduce((sum, item) => sum + item.qty, 0);
    setOrderToast({
      orderId: resolvedOrderId,
      itemCount: totalItems,
      table: cleanTable
    });
    setTimeout(() => setOrderToast(null), 4000);
  };

  const handleCompleteOrder = () => {
    if (!canOrder || selectedDishes.length === 0) return;
    setOrderStage('completed');
    if (currentFlowScope) {
      writeOrderStage(currentFlowScope, 'completed');
    }
  };

  const handleProceedToPayment = () => {
    if (!canOrder || selectedDishes.length === 0) return;
    setPaymentModalOpen(true);
  };

  const handleOrderPaymentSuccess = (receipt) => {
    const activeSession = getActiveTableSession();
    if (activeSession?.sessionId && settleSessionPayment) {
      settleSessionPayment(activeSession.sessionId, receipt.paymentMethod, 0);
    }
    if (verifiedBooking?.id && updateBooking) {
      updateBooking(verifiedBooking.id, { status: 'Completed', paymentStatus: 'Paid', notes: 'Dining order payment completed' }, 'Customer');
    }
    if (submitOrderPayment) {
      submitOrderPayment({
        orderId: sessionStorage.getItem(QR_ORDER_ID_KEY) || '',
        bookingId: verifiedBooking?.id || '',
        tableNumber: activeTable || 'T01',
        amount: receipt.amountPaid,
        method: receipt.paymentMethod,
        transactionId: receipt.transactionId,
        customerName: currentUser?.name || verifiedBooking?.customerName || 'Customer',
        actorRole: 'Customer'
      });
    }
    markQrBookingDeactivated({ bookingId: verifiedBooking?.id, tableNo: activeTable });
    clearAllOrderFlowStorage();
    hydratedScopeKeyRef.current = '';
    setVerifiedQrSession(null);
    setSelectedDishes([]);
    setPlacedDishNames(new Set());
    setPaymentReceipt(null);
    setOrderStage('selecting');
  };

  const selectedDishCount = selectedDishes.reduce((sum, item) => sum + item.qty, 0);
  const selectedDishTotal = selectedDishes.reduce((sum, item) => sum + item.priceNum * item.qty, 0);

  // Determine which sections to render based on category pills, dropdown filters, and search query
  const getVisibleSections = () => {
    let list = curatedSections;

    if (categoryFilter === 'All') {
      if (selectedCategory === 'Main Course') {
        list = curatedSections.filter(s => s.id === 'main-course');
      } else if (selectedCategory === 'Vegetarian') {
        list = curatedSections.filter(s => s.id === 'vegetarian');
      } else if (selectedCategory === 'Italian') {
        list = curatedSections.filter(s => s.id === 'italian');
      } else if (selectedCategory === 'Combo') {
        list = curatedSections.filter(s => s.id === 'combo');
      } else if (selectedCategory === 'Promo') {
        list = curatedSections.filter(s => s.id === 'promo');
      } else if (selectedCategory === 'Beverages') {
        list = curatedSections.filter(s => s.id === 'wine-beverages');
      } else if (selectedCategory === 'Desserts') {
        list = curatedSections.filter(s => s.id === 'desserts');
      } else if (selectedCategory === 'American') {
        list = curatedSections.filter(s => s.id === 'american');
      } else if (selectedCategory === 'Japanese') {
        list = curatedSections.filter(s => s.id === 'japanese');
      } else if (selectedCategory === 'Chinese') {
        list = curatedSections.filter(s => s.id === 'chinese');
      }
    }

    const q = searchQuery.trim().toLowerCase();
    const hasDishFilter = categoryFilter !== 'All' || foodTypeFilter !== 'All' || Boolean(q);

    if (!hasDishFilter) {
      return list;
    }

    return list
      .map((sec) => {
        const allDishes = [...(sec.columns[0] || []), ...(sec.columns[1] || [])];
        const filteredDishes = allDishes.filter((dish) => {
          const dishName = dish.name.toLowerCase();

          if (categoryFilter === 'Main Course' && sec.id !== 'main-course') return false;
          if (categoryFilter === 'Starters' && !STARTER_DISH_NAMES.has(dishName)) return false;
          if (categoryFilter === 'Pizza' && sec.id !== 'italian' && !dishName.includes('pizza')) return false;
          if (categoryFilter === 'Salads' && !dishName.includes('salad')) return false;
          if (categoryFilter === 'Desserts' && sec.id !== 'desserts') return false;

          if (foodTypeFilter === 'Veg' && dish.veg !== true) return false;
          if (foodTypeFilter === 'Non-Veg' && dish.veg !== false) return false;

          if (q && !dishName.includes(q)) return false;

          return true;
        });

        const mid = Math.ceil(filteredDishes.length / 2);
        return {
          ...sec,
          itemCount: `${filteredDishes.length} ${filteredDishes.length === 1 ? 'Item' : 'Items'}`,
          columns: [filteredDishes.slice(0, mid), filteredDishes.slice(mid)]
        };
      })
      .filter((sec) => sec.columns[0].length > 0 || sec.columns[1].length > 0 || (sec.isAdminCategory && foodTypeFilter === 'All' && !q));
  };

  const visibleSections = getVisibleSections();

  const renderDishColumns = (columns, isReversed = false, sectionTitle = '') => (
    <div
      className={`lg:col-span-7 ${isReversed ? 'order-2 lg:order-1' : ''} grid grid-cols-1 sm:grid-cols-2 gap-x-8 lg:gap-x-10 gap-y-1 max-h-[290px] sm:max-h-[320px] overflow-y-auto pr-1.5 custom-scrollbar`}
    >
      {[0, 1].map((colIdx) => (
        <div key={colIdx} className="space-y-0.5">
          {columns[colIdx]?.map((dish) => {
            const selectedItem = canOrder ? getSelectedDishItem(dish.name) : null;
            const selectedQty = selectedItem ? selectedItem.qty : 0;
            const isSelected = selectedQty > 0;
            const isAlreadyPlaced = canOrder && placedDishNames.has(dish.name.toLowerCase());
            const effectiveUnitPrice = selectedItem
              ? selectedItem.priceNum
              : dish.priceNum || parseFloat(String(dish.price).replace(/[^0-9.]/g, '')) || 0;
            const lineTotalPrice = effectiveUnitPrice * (selectedQty || 1);

            return (
              <div
                key={dish.name}
                onClick={canOrder ? () => handleToggleSelectDish(dish, sectionTitle) : undefined}
                className={`py-2.5 sm:py-3 flex items-center justify-between px-2.5 sm:px-3 rounded-xl transition-all select-none ${
                  canOrder ? 'cursor-pointer group' : ''
                } ${
                  isSelected
                    ? 'bg-[#ECFDF5] border border-[#A7F3D0] shadow-xs'
                    : canOrder
                    ? 'hover:bg-white/60'
                    : 'hover:bg-white/40'
                }`}
                title={
                  canOrder
                    ? isSelected
                      ? `"${dish.name}" selected (${selectedQty}). Click to customize or adjust quantity.`
                      : `Click to select & customize "${dish.name}"`
                    : undefined
                }
              >
                <div className="flex items-center gap-2 pr-2 min-w-0">
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-[#10B981] text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                  <FoodTypeSymbol isVeg={dish.veg === true} />
                  <span
                    className={`font-hanken text-[13.5px] sm:text-[14.5px] leading-snug transition-colors truncate ${
                      isSelected
                        ? 'text-[#065F46] font-bold'
                        : canOrder
                        ? 'font-medium text-[#2B181C] group-hover:text-[#5B1A28]'
                        : 'font-medium text-[#2B181C]'
                    }`}
                  >
                    {dish.name}
                  </span>
                  {isAlreadyPlaced && !isSelected && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] shrink-0">
                      Ordered
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span
                    className={`font-hanken font-bold text-[13.5px] sm:text-[14.5px] min-w-[78px] flex items-center justify-between tabular-nums ${
                      isSelected ? 'text-[#059669]' : 'text-[#8A1E31]'
                    }`}
                  >
                    <IndianRupee className="w-3.5 h-3.5 inline shrink-0" />
                    <span className="text-right">
                      {isSelected
                        ? lineTotalPrice.toFixed(2)
                        : String(dish.price).replace(/[$₹]/g, '').trim()}
                    </span>
                  </span>

                  {canOrder && (
                    isSelected ? (
                      <div
                        className="flex items-center gap-1 bg-white border border-[#A7F3D0] rounded-full px-1 py-0.5 shadow-2xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleUpdateDishQty(dish.name, -1)}
                          aria-label={`Decrease quantity of ${dish.name}`}
                          className="w-5 h-5 rounded-full hover:bg-[#ECFDF5] text-[#065F46] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold text-[#065F46] min-w-[14px] text-center">
                          {selectedQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateDishQty(dish.name, 1)}
                          aria-label={`Increase quantity of ${dish.name}`}
                          className="w-5 h-5 rounded-full hover:bg-[#ECFDF5] text-[#065F46] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <span className="opacity-0 group-hover:opacity-100 p-1 rounded-full bg-[#5B1A28] text-white transition-opacity shadow-xs">
                        <ShoppingBag className="w-3 h-3" />
                      </span>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <div className="bg-[#FAF7F2] text-[#38231F] w-full pb-0 font-hanken">
      {/* ========================================================
          1. Menu Page Hero Section (Refined Compact Height)
          - Full-bleed deep burgundy #4C1824 background starting at y=0
          - Left: Gold "OUR MENU", bold "Our Menu" title, descriptive text
          - Right: Circular Italian Pasta dish in dark ring frame
         ======================================================== */}
      <section className="relative w-full bg-[#4C1824] pt-24 sm:pt-26 md:pt-28 pb-8 sm:pb-10 md:pb-12 overflow-hidden text-white">
        <div className="w-full px-5 sm:px-8 md:px-12 lg:px-16 xl:px-20 max-w-[1720px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 xl:gap-12 items-center">
            
            {/* Left Column: Heading & Narrative Details */}
            <div className="lg:col-span-7 space-y-3 sm:space-y-4 text-left">
              {/* Gold Eyebrow Tag */}
              <p className="font-hanken font-bold text-xs sm:text-[12.5px] uppercase tracking-[0.22em] text-[#FABE24] select-none">
                OUR MENU
              </p>

              {/* Main Heading */}
              <h1 className="font-hanken text-3xl sm:text-4xl md:text-[44px] lg:text-[48px] font-bold text-white tracking-tight leading-[1.15]">
                Our Menu
              </h1>

              {/* Narrative Subtitle */}
              <p className="font-hanken text-xs sm:text-sm md:text-[14.5px] font-normal leading-relaxed text-[#E0AEB9] max-w-lg">
                Explore our wide range of Italian dishes, from classic favourites to chef's specials — freshly prepared and served with authentic flavours.
              </p>
            </div>

            {/* Right Column: Circular Food Photo Frame (Balanced & Compact) */}
            <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
              <div className="relative w-[220px] sm:w-[260px] md:w-[320px] lg:w-[350px] xl:w-[380px] aspect-square rounded-full overflow-hidden border-[6px] sm:border-[8px] border-[#5B3228]/85 shadow-2xl bg-[#2A0E15] group">
                <img
                  src="/menu-hero-bowl-sq.jpg"
                  alt="Our Menu Featured Italian Pasta"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ========================================================
          2. DIV 2: CATEGORY FILTER PILLS & SEARCH BAR
          (Exact Match to User Reference Image: All, Vegetarian,
           Beverages, Italian, American, Japanese, Chinese, Desserts, Combo, Promo)
         ======================================================== */}
      <section className="w-full px-4 sm:px-6 md:px-10 lg:px-14 xl:px-20 max-w-[1720px] mx-auto pt-4 sm:pt-6 space-y-5">
        
        {/* Horizontal Category Pill Row with Left/Right Scroll Guards to Prevent Cutting */}
        <div className="relative w-full flex items-center">
          {canScrollLeft && (
            <button
              onClick={() => handleScroll('left')}
              className="absolute -left-2 sm:left-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white text-[#4C1824] border border-[#E8DACB] shadow-md flex items-center justify-center hover:bg-[#FAF3EB] active:scale-95 transition-all cursor-pointer"
              aria-label="Scroll left categories"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          <div
            ref={categoryScrollRef}
            onScroll={checkScroll}
            className="w-full overflow-x-auto no-scrollbar scroll-smooth py-2 px-3 sm:px-4"
          >
            <div className="flex items-center gap-2 sm:gap-2.5 w-max mx-auto px-4">
              {categories.map((cat) => {
                const IconComp = cat.icon;
                const isActive = selectedCategory === cat.id && categoryFilter === 'All';
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setCategoryFilter('All');
                    }}
                    className={`flex-shrink-0 inline-flex items-center gap-2 px-4 sm:px-4.5 py-2 sm:py-2.5 rounded-full text-xs sm:text-[13px] font-medium font-hanken whitespace-nowrap transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-[#5B1A28] text-white shadow-md shadow-[#5B1A28]/25 border border-[#5B1A28]'
                        : 'bg-[#FAF3EB] hover:bg-[#F0E4D5] text-[#4C1824] border border-[#E8DACB] hover:border-[#DFCBB8] active:scale-95'
                    }`}
                  >
                    <IconComp className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isActive ? 'text-white' : 'text-[#5B1A28]'}`} />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {canScrollRight && (
            <button
              onClick={() => handleScroll('right')}
              className="absolute -right-2 sm:right-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white text-[#4C1824] border border-[#E8DACB] shadow-md flex items-center justify-center hover:bg-[#FAF3EB] active:scale-95 transition-all cursor-pointer"
              aria-label="Scroll right categories"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Compact Search, Category/Food Type Filters & Meta Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-2">
          <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm text-[#754D45] font-hanken">
            <p>
              Viewing <span className="font-semibold text-[#4C1824]">{categoryFilter !== 'All' ? categoryFilter : selectedCategory}</span> Menu &bull;
            </p>
            {canOrder ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  QR Verified • Table {activeTable} Active • Select dishes &amp; click My Order
                </span>
                {placedDishNames.size > 0 && (
                  <Link
                    to="/customer/orders"
                    className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold transition-all hover:scale-105 active:scale-95 shadow-xs"
                    title="View your placed orders in My Orders"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>View in My Orders &rarr;</span>
                  </Link>
                )}
              </div>
            ) : !isAuthenticated ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium">
                  <Lock className="w-3 h-3 text-amber-600" />
                  View-Only Menu • Login, book table &amp; scan your table QR to order
                </span>
                <Link
                  to="/login?redirect=/book-table"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5B1A28] hover:bg-[#43121D] text-white text-xs font-semibold transition-colors"
                >
                  <LogIn className="w-3 h-3" />
                  <span>Login</span>
                </Link>
              </div>
            ) : !hasBookedTable ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium">
                  <Lock className="w-3 h-3 text-amber-600" />
                  View-Only Menu • Book a table &amp; scan its QR code to order
                </span>
                <Link
                  to="/book-table"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5B1A28] hover:bg-[#43121D] text-white text-xs font-semibold transition-colors"
                >
                  <Calendar className="w-3 h-3" />
                  <span>Book a Table &rarr;</span>
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium">
                  <QrCode className="w-3 h-3 text-amber-600" />
                  Reserved Table {primaryBookedTable} • Scan Table {primaryBookedTable} QR code to order
                </span>
                <Link
                  to={`/qr?table=${primaryBookedTable}`}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5B1A28] hover:bg-[#43121D] text-white text-xs font-semibold transition-colors"
                >
                  <QrCode className="w-3 h-3 text-[#FABE24]" />
                  <span>Scan Table QR &rarr;</span>
                </Link>
              </div>
            )}
          </div>

          {/* Right Controls: Food Type Filter + Search */}
          <div ref={filterControlsRef} className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto">
            {/* 1. Food Type Filter Dropdown */}
            <div className="relative flex-1 sm:flex-initial">
              <button
                type="button"
                onClick={() => setOpenFilterDropdown(openFilterDropdown === 'foodType' ? null : 'foodType')}
                className={`w-full sm:w-auto min-w-[130px] flex items-center justify-between gap-2.5 px-4 py-2 rounded-full border text-xs sm:text-sm font-medium transition-colors cursor-pointer select-none shadow-2xs ${
                  foodTypeFilter !== 'All'
                    ? 'border-[#5B1A28] bg-[#FDF2F4] text-[#5B1A28] font-semibold'
                    : 'border-[#E8DACB] bg-white text-[#2B181C] hover:border-[#5B1A28]/40'
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  {foodTypeFilter !== 'All' && (
                    <FoodTypeSymbol size="sm" isVeg={foodTypeFilter === 'Veg'} />
                  )}
                  <span className="truncate">{foodTypeFilter === 'All' ? 'Food Type' : foodTypeFilter}</span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5B1A28] shrink-0" />
              </button>

              {openFilterDropdown === 'foodType' && (
                <div className="absolute right-0 top-full mt-1.5 w-44 bg-white border border-[#EFE6DE] rounded-2xl shadow-xl z-30 py-1.5 text-xs sm:text-sm text-[#2B181C] animate-in fade-in duration-100">
                  {FOOD_TYPE_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setFoodTypeFilter(option);
                        setOpenFilterDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2 flex items-center gap-2 hover:bg-[#FAF3EB] hover:text-[#5B1A28] transition-colors cursor-pointer ${
                        foodTypeFilter === option ? 'bg-[#FDF2F4] text-[#5B1A28] font-semibold' : 'font-medium'
                      }`}
                    >
                      {option !== 'All' && <FoodTypeSymbol size="sm" isVeg={option === 'Veg'} />}
                      <span>{option === 'All' ? 'All Types' : option}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Search Bar */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#754D45] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search dishes or ingredients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm rounded-full border border-[#E8DACB] bg-[#FAF3EB] focus:outline-none focus:ring-2 focus:ring-[#5B1A28] text-[#38151E] placeholder:text-[#A07B72] font-hanken shadow-2xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#754D45] hover:text-[#38151E] p-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Non-blocking QR Validation Alert Banner (when scanning invalid/mismatched/unbooked QR) */}
        {qrBanner && (
          <div className="mx-2 p-3.5 sm:p-4 rounded-2xl bg-[#FFF8EB] border border-amber-200 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm shadow-2xs">
            <div className="flex items-start sm:items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
              <span className="font-medium leading-relaxed">{qrBanner.message}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {qrBanner.type === 'need_booking' && (
                <Link
                  to="/book-table"
                  className="px-3.5 py-1.5 rounded-full bg-[#5B1A28] text-white text-xs font-semibold hover:bg-[#43121D] transition-colors"
                >
                  Book a Table
                </Link>
              )}
              {qrBanner.type === 'wrong_table' && qrBanner.expectedTable && (
                <Link
                  to={`/qr?table=${qrBanner.expectedTable}`}
                  className="px-3.5 py-1.5 rounded-full bg-[#5B1A28] text-white text-xs font-semibold hover:bg-[#43121D] transition-colors"
                >
                  Scan Table {qrBanner.expectedTable} QR
                </Link>
              )}
              <button
                type="button"
                onClick={() => setQrBanner(null)}
                aria-label="Dismiss notice"
                className="p-1 rounded-full hover:bg-amber-200/50 text-amber-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Order Confirmation Toast */}
      {orderToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#143021] border border-[#10B981]/40 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3.5 backdrop-blur-md animate-in fade-in slide-in-from-bottom-3">
          <div className="w-7 h-7 rounded-full bg-[#10B981] text-white flex items-center justify-center shadow-xs shrink-0">
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="text-xs sm:text-sm font-hanken">
            Order <span className="font-bold text-[#A7F3D0]">#{orderToast.orderId}</span> ({orderToast.itemCount}{' '}
            {orderToast.itemCount === 1 ? 'item' : 'items'}) placed for Table {orderToast.table}!
          </div>
          <Link
            to="/customer/orders"
            className="ml-2 px-3.5 py-1.5 rounded-full bg-[#FABE24] hover:bg-[#E5AC18] text-[#3D0A14] font-bold text-xs transition-transform hover:scale-105 active:scale-95 whitespace-nowrap shadow-xs"
          >
            View My Orders &rarr;
          </Link>
        </div>
      )}

      {/* Floating Bottom Order Bar after QR Scan when Dishes are Selected */}
      {canOrder && selectedDishes.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-3xl bg-[#2A0E15]/95 border border-[#FABE24]/35 text-white px-4 sm:px-6 py-3.5 rounded-2xl shadow-2xl backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#5B1A28] border border-white/15 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4 text-[#FABE24]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white truncate">
                {selectedDishCount} {selectedDishCount === 1 ? 'Dish' : 'Dishes'} Selected &bull; Table {activeTable}
              </p>
              <p className="text-[11px] text-[#E0AEB9] truncate">
                {selectedDishes.map((d) => `${d.name} (${d.qty})`).join(', ')}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <div className="text-left sm:text-right">
              <span className="text-[10px] uppercase tracking-wider text-[#E0AEB9] block">Order Total</span>
              <span className="text-sm sm:text-base font-bold text-[#FABE24]">₹{selectedDishTotal.toFixed(2)}</span>
            </div>

            <button
              type="button"
              onClick={handleClearSelectedDishes}
              className="px-3 py-2 rounded-full border border-white/25 text-xs font-medium text-white/85 hover:bg-white/10 transition-colors cursor-pointer"
            >
              {orderStage === 'paid' ? 'New Order' : 'Clear'}
            </button>

            {(orderStage === 'selecting' || orderStage === 'placed') && (
              <button
                type="button"
                onClick={handleGoToMyOrder}
                className="px-5 py-2.5 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs sm:text-sm font-bold shadow-md flex items-center gap-1.5 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>My Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {orderStage === 'completed' && (
              <button
                type="button"
                onClick={handleProceedToPayment}
                className="px-5 py-2.5 rounded-full bg-[#5B1123] hover:bg-[#460D1B] border border-[#FABE24]/40 text-white text-xs sm:text-sm font-bold shadow-md flex items-center gap-1.5 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <CreditCard className="w-4 h-4 text-[#FABE24]" />
                <span>Proceed to Payment</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {orderStage === 'paid' && (
              <button
                type="button"
                onClick={() => setPaymentModalOpen(true)}
                className="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Payment Confirmation</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          3. DIV 3: CURATED CATEGORY CARDS
         ======================================================== */}
      <section className="w-full px-4 sm:px-6 md:px-10 lg:px-14 xl:px-20 max-w-[1720px] mx-auto space-y-6 sm:space-y-8">
        {visibleSections.length === 0 ? (
          <div className="text-center py-16 bg-[#FAF3EB]/70 rounded-3xl border border-dashed border-[#D0ADA0] max-w-xl mx-auto space-y-3">
            <p className="font-hanken text-lg text-[#5B1A28] font-bold">No culinary items match your search.</p>
            <p className="text-xs sm:text-sm text-[#754D45]">Try searching for other ingredients or reset the filter.</p>
            <button
              onClick={() => {
                setSelectedCategory('All');
                setCategoryFilter('All');
                setFoodTypeFilter('All');
                setSearchQuery('');
              }}
              className="mt-2 px-5 py-2 text-xs sm:text-sm font-semibold bg-[#5B1A28] text-white rounded-full shadow-sm hover:bg-[#45121E] transition-all cursor-pointer"
            >
              Reset to All Dishes
            </button>
          </div>
        ) : (
          visibleSections.map((section) => {
            const SectionIcon = section.icon;
            const isLeftImage = section.imagePosition === 'left';

            return (
              <div
                key={section.id}
                className="bg-[#FAF4EE] rounded-[24px] sm:rounded-[32px] border border-[#EADBCC] p-5 sm:p-7 md:p-8 lg:p-9 shadow-xs hover:shadow-md transition-shadow duration-300"
              >
                {/* Section Header */}
                <div className="flex items-start sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-[#F0E4D5]">
                  <div className="flex items-center gap-3 sm:gap-3.5">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#EFE5DB] flex items-center justify-center text-[#5B1A28] border border-[#E4D5C7]/70 shadow-xs flex-shrink-0">
                      <SectionIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-serif text-xl sm:text-2xl lg:text-[26px] font-bold text-[#4C1824] leading-tight">
                        {section.title}
                      </h2>
                      <p className="font-hanken text-xs sm:text-[13px] text-[#7A5B53] mt-0.5">
                        {section.subtitle}
                      </p>
                    </div>
                  </div>

                  <span className="flex-shrink-0 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#EFE5DB] text-[#5B1A28] border border-[#E4D5C7]/70">
                    {section.itemCount}
                  </span>
                </div>

                {/* Section Content: Alternating Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 xl:gap-10 items-center pt-5 sm:pt-6">
                  {isLeftImage ? (
                    <>
                      <div className="lg:col-span-5 w-full">
                        <div className="relative aspect-[16/11] w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm bg-[#EFE5DB] group">
                          <img
                            src={section.image}
                            alt={section.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                        </div>
                      </div>
                      {renderDishColumns(section.columns, false, section.title)}
                    </>
                  ) : (
                    <>
                      {renderDishColumns(section.columns, true, section.title)}
                      <div className="lg:col-span-5 order-1 lg:order-2 w-full">
                        <div className="relative aspect-[16/11] w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm bg-[#EFE5DB] group">
                          <img
                            src={section.image}
                            alt={section.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* ========================================================
          4. DIV 4: SPECIAL DINING RESERVATION CTA BANNER
         ======================================================== */}
      <section className="w-full px-4 sm:px-6 md:px-10 lg:px-14 xl:px-20 max-w-[1720px] mx-auto pt-6 sm:pt-8 pb-2 sm:pb-4">
        <div className="relative w-full rounded-[28px] sm:rounded-[36px] md:rounded-[44px] overflow-hidden bg-gradient-to-br from-[#4A0E1B] via-[#350711] to-[#24040A] py-12 sm:py-16 md:py-18 px-6 sm:px-12 md:px-16 text-center text-white shadow-xl shadow-[#350711]/20 border border-white/10">
          
          {/* Subtle warm ambient glow behind heading */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-[#FABE24]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-4 sm:space-y-5">
            {/* Gold Eyebrow Tag */}
            <p className="font-hanken font-bold text-xs sm:text-[13px] uppercase tracking-[0.24em] text-[#FABE24] select-none">
              RESERVE YOUR TABLE
            </p>

            {/* Main Heading */}
            <h2 className="font-hanken text-3xl sm:text-4xl md:text-5xl lg:text-[46px] font-bold text-white tracking-tight leading-[1.18]">
              Planning a Special Dining Experience?
            </h2>

            {/* Subtitle Paragraph */}
            <p className="font-hanken text-sm sm:text-base font-normal leading-relaxed text-[#E0AEB9] max-w-xl mx-auto">
              Book your table now and let us take care of the perfect Italian dining experience for you.
            </p>

            {/* White Pill Button with Right Arrow */}
            <div className="pt-2 sm:pt-3">
              <Link
                to="/book-table"
                className="inline-flex items-center gap-2 px-7 sm:px-8 py-3 sm:py-3.5 rounded-full bg-white hover:bg-[#FAF5EF] text-[#4C1824] font-hanken font-semibold text-sm sm:text-[15px] shadow-lg shadow-black/25 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer group"
              >
                <span>Reserve Now</span>
                <ArrowRight className="w-4 h-4 text-[#4C1824] group-hover:translate-x-1 transition-transform duration-200" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Dish Customization Modal Card */}
      {customizingDish && (() => {
        const presetObj = DISH_CUSTOMIZATION_OPTIONS.find(
          (opt) => opt.value === customizingDish.customizationPreset
        );
        const extraPrice = presetObj ? presetObj.extraPrice : 0;
        const unitPrice = customizingDish.basePriceNum + extraPrice;
        const totalModalPrice = unitPrice * (customizingDish.qty || 1);

        return (
          <div
            onClick={() => {
              setCustomizationDropdownOpen(false);
              setCustomizingDish(null);
            }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                if (customizationDropdownOpen) setCustomizationDropdownOpen(false);
              }}
              className="w-full max-w-md bg-[#FAF7F2] border border-[#EADBCC] rounded-3xl shadow-2xl overflow-visible animate-in fade-in zoom-in-95 duration-200"
            >
              {/* Modal Header */}
              <div className="bg-[#4C1824] text-white px-5 py-4 rounded-t-3xl flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <FoodTypeSymbol isVeg={customizingDish.dish.veg === true} />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FABE24]">
                      Dish Customization
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-white leading-snug truncate">
                    {customizingDish.dish.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCustomizationDropdownOpen(false);
                    setCustomizingDish(null);
                  }}
                  aria-label="Close customization card"
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 space-y-3.5">
                {/* Price & Quantity Card (Compact) */}
                <div className="bg-white border border-[#EADBCC] rounded-xl px-3 py-2 flex items-center justify-between gap-2.5">
                  <div>
                    <span className="block text-[10px] font-medium text-[#7A5B53]">
                      Dish Price
                    </span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-sm sm:text-base font-bold text-[#4C1824]">
                        ₹{totalModalPrice.toFixed(2)}
                      </span>
                      {extraPrice > 0 && (
                        <span className="text-[10px] font-semibold text-[#059669]">
                          (Base ₹{customizingDish.basePriceNum.toFixed(2)} + ₹{extraPrice})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 bg-[#FAF7F2] border border-[#EADBCC] rounded-full px-1.5 py-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCustomizingDish((prev) =>
                          prev ? { ...prev, qty: Math.max(1, prev.qty - 1) } : null
                        )
                      }
                      aria-label="Decrease quantity"
                      className="w-6 h-6 rounded-full hover:bg-[#EFE5DB] text-[#4C1824] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold text-[#2B181C] min-w-[18px] text-center">
                      {customizingDish.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomizingDish((prev) =>
                          prev ? { ...prev, qty: prev.qty + 1 } : null
                        )
                      }
                      aria-label="Increase quantity"
                      className="w-6 h-6 rounded-full hover:bg-[#EFE5DB] text-[#4C1824] flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Customization Scrolling Dropdown */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <label className="block text-xs font-bold text-[#4C1824] mb-1.5">
                    Customization Option
                  </label>
                  <button
                    type="button"
                    onClick={() => setCustomizationDropdownOpen((prev) => !prev)}
                    className="w-full bg-white border border-[#EADBCC] rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#2B181C] focus:outline-none focus:ring-2 focus:ring-[#4C1824]/25 focus:border-[#4C1824] cursor-pointer flex items-center justify-between gap-2 text-left"
                  >
                    <span className="truncate">
                      {presetObj ? presetObj.label : customizingDish.customizationPreset}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#7A5B53] shrink-0 transition-transform duration-150 ${
                        customizationDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {customizationDropdownOpen && (
                    <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-[#EADBCC] rounded-xl shadow-xl max-h-40 overflow-y-auto py-1">
                      {DISH_CUSTOMIZATION_OPTIONS.map((opt) => {
                        const isOptSelected = customizingDish.customizationPreset === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setCustomizingDish((prev) =>
                                prev ? { ...prev, customizationPreset: opt.value } : null
                              );
                              setCustomizationDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-between ${
                              isOptSelected
                                ? 'bg-[#4C1824] text-white font-semibold'
                                : 'text-[#2B181C] hover:bg-[#FAF7F2]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isOptSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Manual Write Custom Note */}
                <div>
                  <label className="block text-xs font-bold text-[#4C1824] mb-1.5">
                    Special Instructions / Custom Note
                  </label>
                  <textarea
                    rows={2}
                    maxLength={120}
                    value={customizingDish.customNote}
                    onChange={(e) =>
                      setCustomizingDish((prev) =>
                        prev ? { ...prev, customNote: e.target.value } : null
                      )
                    }
                    placeholder="Write manually (e.g. less oil, extra crispy, serve hot)..."
                    className="w-full bg-white border border-[#EADBCC] rounded-xl px-3.5 py-2.5 text-sm text-[#2B181C] placeholder:text-[#A07B72] focus:outline-none focus:ring-2 focus:ring-[#4C1824]/25 focus:border-[#4C1824] resize-none"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-4 bg-white border-t border-[#EADBCC] rounded-b-3xl flex items-center justify-between gap-2.5">
                {customizingDish.isAlreadySelected ? (
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomizedDish(customizingDish.dish.name)}
                    className="px-4 py-2.5 rounded-full border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCustomizingDish(null)}
                    className="px-4 py-2.5 rounded-full border border-[#EADBCC] text-[#7A5B53] hover:bg-[#FAF7F2] text-xs font-bold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSaveCustomizedDish}
                  className="flex-1 px-5 py-2.5 rounded-full bg-[#4C1824] hover:bg-[#38111A] text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>
                    {customizingDish.isAlreadySelected ? 'Update Dish' : 'Add Dish'}
                  </span>
                  <span className="text-[#FABE24]">• ₹{totalModalPrice.toFixed(2)}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <OrderPaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        tableNumber={activeTable || 'T01'}
        bookingId={verifiedBooking?.id || ''}
        orderId={sessionStorage.getItem(QR_ORDER_ID_KEY) || ''}
        items={selectedDishes}
        totalAmount={selectedDishTotal}
        advancePaid={Number(verifiedBooking?.paidAmount || verifiedBooking?.bookingDepositAmount || 0)}
        customerName={currentUser?.name || verifiedBooking?.customerName || 'Guest'}
        customerEmail={currentUser?.email || verifiedBooking?.email || ''}
        customerPhone={currentUser?.phone || verifiedBooking?.contactNumber || ''}
        initialReceipt={orderStage === 'paid' ? paymentReceipt : null}
        onPaymentSuccess={handleOrderPaymentSuccess}
        onViewMyOrders={() => navigate('/customer/orders')}
      />
    </div>
  );
};

export default MenuPage;
