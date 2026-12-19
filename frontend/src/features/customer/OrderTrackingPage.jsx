import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import CustomerNavTabs from '../../components/layout/CustomerNavTabs';
import { useAppStore } from '../../store/store';
import { formatCurrency } from '../../utils/helpers';
import { 
  Navigation, 
  UtensilsCrossed, 
  Clock, 
  CheckCircle2, 
  ChefHat, 
  Bell, 
  Sparkles, 
  ArrowRight,
  ShieldCheck,
  User,
  ShoppingBag,
  RotateCcw,
  PhoneCall,
  Calendar,
  AlertCircle
} from 'lucide-react';

export const OrderTrackingPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { orders, bookings = [], refreshOrders } = useAppStore();

  useEffect(() => {
    refreshOrders?.();
    const intervalId = window.setInterval(() => {
      refreshOrders?.();
    }, 3000);
    const onStorage = () => refreshOrders?.();
    window.addEventListener('storage', onStorage);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Read orderId from query string or default to first active order
  const queryParams = new URLSearchParams(location.search);
  const initialOrderId = queryParams.get('orderId');

  // Customer active orders strictly for current customer
  const currentEmail = String(currentUser?.email || '').trim().toLowerCase();
  const currentName = String(currentUser?.name || '').trim().toLowerCase();
  const staffBookingIds = new Set(
    (bookings || [])
      .filter((b) => b.createdByPortal && String(b.createdByPortal).trim().toLowerCase() !== 'customer')
      .flatMap((b) => [String(b.id || ''), String(b.bookingRef || '')])
      .filter(Boolean)
  );
  const customerBookingIds = new Set(
    (bookings || [])
      .filter((b) => {
        if (!currentUser) return false;
        if (currentUser.id && b.userId && b.userId === currentUser.id) return true;
        if (currentEmail && b.email && String(b.email).trim().toLowerCase() === currentEmail) return true;
        if (!b.userId && !b.email && currentName && b.customerName && String(b.customerName).trim().toLowerCase() === currentName) return true;
        return false;
      })
      .flatMap((b) => [String(b.id || ''), String(b.bookingRef || '')])
      .filter(Boolean)
  );
  const customerOrders = currentUser
    ? orders.filter((o) => {
        if (o.reservationId && staffBookingIds.has(String(o.reservationId))) return false;
        if (o.reservationId && customerBookingIds.has(String(o.reservationId))) return true;
        if (o.bookingId && customerBookingIds.has(String(o.bookingId))) return true;
        if (currentUser.id && o.userId && o.userId === currentUser.id) return true;
        if (currentEmail && o.customerEmail && String(o.customerEmail).trim().toLowerCase() === currentEmail) return true;
        if (currentName && o.customerName && String(o.customerName).trim().toLowerCase() === currentName) return true;
        if (currentName && o.placedBy && String(o.placedBy).toLowerCase() === `customer (${currentName})`) return true;
        return false;
      })
    : [];

  const sortedCustomerOrders = [...customerOrders].sort(
    (a, b) => Date.parse(b.updatedAt || b.createdAt || 0) - Date.parse(a.updatedAt || a.createdAt || 0)
  );
  const selectedOrder =
    sortedCustomerOrders.find(o => o.id === initialOrderId) ||
    sortedCustomerOrders.find(o => String(o.status || '').toLowerCase() !== 'cancelled') ||
    sortedCustomerOrders[0] ||
    null;

  const currentStatus = selectedOrder?.status || 'Placed';

  if (!selectedOrder) {
    return (
      <div className="bg-[#FAF7F2] min-h-screen pb-16 font-hanken">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
          <CustomerNavTabs />
          <div className="rounded-3xl border border-[#EADBCC] bg-white p-10 text-center shadow-xs">
            <h2 className="text-xl font-bold text-[#2B181C]">No Active Orders Yet</h2>
            <p className="mt-2 text-sm text-[#7A6E71]">
              You have not placed any orders on this account yet.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const stages = [
    { 
      key: 'Placed', 
      title: 'Order Received', 
      desc: 'Transmitted to Lunar Kitchen station', 
      icon: ShoppingBag
    },
    { 
      key: 'Preparing', 
      title: 'Confirmed by Chef', 
      desc: 'Kitchen review & preparation in progress', 
      icon: CheckCircle2
    },
    { 
      key: 'Ready', 
      title: 'Ready at Pass', 
      desc: 'Plated, garnished & temperature checked', 
      icon: Sparkles
    },
    { 
      key: 'Served', 
      title: 'Served at Table', 
      desc: 'Delivered to your table by assigned server', 
      icon: UtensilsCrossed
    }
  ];

  const getStageIndex = (status) => {
    const normalized = String(status || '').trim().toLowerCase();
    switch (normalized) {
      case 'new':
      case 'placed':
      case 'pending':
        return 0;
      case 'accepted':
      case 'confirmed':
      case 'preparing':
      case 'on hold':
        return 1;
      case 'ready to serve':
      case 'ready':
        return 2;
      case 'served':
      case 'completed':
        return 3;
      case 'delayed':
        return 1;
      default:
        return 0;
    }
  };

  const activeIndex = getStageIndex(currentStatus);
  const isDelayed = String(currentStatus || '').trim().toLowerCase() === 'delayed';
  const isOrderCompleted = ['served', 'completed'].includes(String(currentStatus || '').trim().toLowerCase());

  const calculateTotal = (items = []) => {
    return items.reduce((sum, item) => sum + (item.price * item.qty), 0);
  };

  const subtotal = calculateTotal(selectedOrder.items);
  const tax = subtotal * 0.05;
  const serviceCharge = subtotal * 0.05;
  const grandTotal = subtotal + tax + serviceCharge;

  return (
    <div className="bg-[#FAF7F2] min-h-screen pb-16 font-hanken">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Navigation tabs */}
        <CustomerNavTabs />

        {/* Page Top Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EADBCC] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#754D45]">
                Step 6 of 8 • Real-Time Kitchen Tracker
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            </div>
            <h1 className="font-hanken text-2xl sm:text-3xl font-bold text-[#2B181C]">
              Live Order & Kitchen Tracking
            </h1>
            <p className="text-xs sm:text-sm text-[#754D45] mt-1">
              Watch your dining experience progress from the executive chef’s pan to your table.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/customer/profile"
              className="bg-[#4C1824] hover:bg-[#38111A] text-white px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-xs transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#FABE24]" />
              <span>My Profile</span>
            </Link>

            <Link
              to="/menu"
              className="bg-white hover:bg-[#FAF7F2] text-[#4C1824] border border-[#EADBCC] px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-xs transition-all hover:scale-105 cursor-pointer"
            >
              <UtensilsCrossed className="w-3.5 h-3.5 text-[#4C1824]" />
              <span>Order More Food</span>
            </Link>
          </div>
        </div>

        {/* Main 5-Stage Live Visual Progress Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#EADBCC] shadow-md space-y-8">
          
          {/* Status Headline Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-[#F0E5D8]">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#4C1824] text-[#FABE24] flex items-center justify-center shadow-md">
                <ChefHat className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-[#FAF5EE] text-[#4C1824] px-2.5 py-0.5 rounded border border-[#EADBCC]">
                    {selectedOrder.id}
                  </span>
                  <span className="text-xs text-[#754D45]">
                    KOT Ticket: <strong className="font-mono text-[#2B181C]">{selectedOrder.kotId}</strong>
                  </span>
                </div>
                <h3 className="font-hanken text-xl font-bold text-[#2B181C] mt-1">
                  Table {selectedOrder.tableNumber} • Dinner Service
                </h3>
              </div>
            </div>

            {/* Current Stage Pill */}
            <div className="flex items-center gap-3">
              <span className={`px-3.5 py-1.5 rounded-full text-xs font-bold shadow-xs ${
                isDelayed
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : isOrderCompleted
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#4C1824] text-[#FABE24]'
              }`}>
                {isDelayed ? 'Delayed' : isOrderCompleted ? 'Served at Table • Completed' : stages[activeIndex]?.title}
              </span>
            </div>
          </div>

          {/* 4-Stage Visual Progress Stepper */}
          <div className="space-y-6">
            <div className="relative">
              {/* Background Connecting Line */}
              <div className="absolute top-5 left-[12.5%] right-[12.5%] h-1 bg-[#F0E5D8] -z-0" />
              
              {/* Active Connecting Line */}
              <div 
                className="absolute top-5 left-[12.5%] h-1 bg-gradient-to-r from-[#4C1824] to-[#FABE24] transition-all duration-700 -z-0"
                style={{
                  width: `${
                    ((activeIndex >= 1 && !isDelayed
                      ? Math.min(stages.length - 1, activeIndex + 1)
                      : activeIndex) /
                      (stages.length - 1)) *
                    75
                  }%`
                }}
              />

              {/* 4 Step Icons */}
              <div className="grid grid-cols-4 gap-2 relative z-10 text-center">
                {stages.map((stage, idx) => {
                  const Icon = stage.icon;
                  const isReached = !isDelayed ? idx <= activeIndex : idx < activeIndex;
                  const isCurrent = idx === activeIndex;

                  return (
                    <div key={stage.key} className="flex flex-col items-center">
                      <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isReached && isCurrent
                          ? 'bg-[#4C1824] text-white ring-4 ring-[#FABE24]/40 shadow-lg scale-110 font-bold'
                          : isReached
                          ? 'bg-[#4C1824] text-white shadow-md'
                          : isCurrent
                          ? 'bg-[#FABE24] text-[#1F1416] ring-4 ring-[#FABE24]/30 shadow-lg scale-110 font-bold'
                          : 'bg-white text-[#754D45] border-2 border-[#EADBCC]'
                      }`}>
                        {isReached ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 stroke-[2.5]" />
                        ) : (
                          <Icon className="w-5 h-5" />
                        )}
                      </div>

                      <span className={`text-[11px] sm:text-xs font-bold mt-2.5 transition-colors ${
                        isCurrent ? 'text-[#4C1824]' : isReached ? 'text-[#2B181C]' : 'text-[#754D45]'
                      }`}>
                        {stage.title}
                      </span>
                      
                      <span className="text-[10px] text-[#754D45] hidden sm:block mt-0.5 max-w-[100px] leading-tight">
                        {stage.desc}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {Array.isArray(selectedOrder.items) && selectedOrder.items.some((it) => String(it.status || '').toLowerCase() === 'cancelled') && (
            <div className="mt-6 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#DC2626]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Dish Cancellation Update from Kitchen</span>
              </div>
              <div className="space-y-2">
                {selectedOrder.items
                  .filter((it) => String(it.status || '').toLowerCase() === 'cancelled')
                  .map((it, idx) => (
                    <div key={it.id || idx} className="rounded-xl bg-white border border-[#FECACA]/70 px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[#33151C] line-through">{it.qty || 1} × {it.name}</span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                            Cancelled
                          </span>
                        </div>
                        {it.cancelReason && (
                          <p className="text-[11px] font-medium text-[#B91C1C] mt-1">
                            Reason: {it.cancelReason}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default OrderTrackingPage;
