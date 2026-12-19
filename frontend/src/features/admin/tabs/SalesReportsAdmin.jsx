import React, { useState, useMemo, useRef, useEffect } from 'react';
import DateRangePopover, {
  formatDateRangeLabel,
  toIsoDateKey
} from '../../../components/common/DateRangeFilter';
import { useAppStore } from '../../../store/store';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Search,
  ChevronDown,
  RotateCcw,
  X,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  IndianRupee,
  ShoppingBag,
  Receipt,
  Wallet,
  Users,
  Download,
  Calendar,
  Clock,
  CreditCard,
  UtensilsCrossed
} from 'lucide-react';

const formatINR = (amount) => `₹${Math.round(Number(amount || 0)).toLocaleString('en-IN')}`;
const formatAsciiINR = (amount) => `Rs. ${Math.round(Number(amount || 0)).toLocaleString('en-IN')}`;

const normalizePaymentMode = (method) => {
  const value = String(method || '').trim().toLowerCase();
  if (value.includes('upi') || value.includes('online') || value.includes('razorpay')) return 'UPI';
  if (value.includes('cash')) return 'Cash';
  if (value.includes('card')) return 'Card';
  return 'Other';
};

const normalizeOrderType = (order) => {
  const value = String(order.orderType || order.order_type || '').trim().toLowerCase();
  if (value.includes('takeaway') || value.includes('take away')) return 'takeaway';
  if (value.includes('delivery')) return 'delivery';
  if (value.includes('dine')) return 'dineIn';
  return order.tableNumber || order.table_number ? 'dineIn' : 'other';
};

const getOrderTimestamp = (order, paidPayments = []) => {
  const latestPayment = [...paidPayments].sort((a, b) =>
    new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  )[0];
  return latestPayment?.createdAt || order.updatedAt || order.createdAt || order.dateTime || order.date || '';
};

const formatReportDate = (isoDate) => {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const scaleBreakdown = (amounts, totalAmount, targetAmount) => {
  const entries = Object.entries(amounts);
  const scaled = Object.fromEntries(entries.map(([key, value]) => [
    key,
    totalAmount > 0 ? Math.round((value / totalAmount) * targetAmount) : 0
  ]));
  const difference = targetAmount - Object.values(scaled).reduce((sum, value) => sum + value, 0);
  if (difference && entries.length) {
    const [largestKey] = entries.reduce((largest, entry) => entry[1] > largest[1] ? entry : largest);
    scaled[largestKey] += difference;
  }
  return scaled;
};

export const buildDailySalesReports = (orders = [], payments = [], bookings = []) => {
  const paidPaymentsByOrder = new Map();
  const bookingsById = new Map(
    (Array.isArray(bookings) ? bookings : [])
      .filter((booking) => booking?.id)
      .map((booking) => [String(booking.id), booking])
  );
  (Array.isArray(payments) ? payments : []).forEach((payment) => {
    if (String(payment?.status || '').toLowerCase() !== 'paid' || !payment.orderId) return;
    const key = String(payment.orderId);
    const records = paidPaymentsByOrder.get(key) || [];
    records.push(payment);
    paidPaymentsByOrder.set(key, records);
  });

  const reportsByDate = new Map();
  const seenOrderIds = new Set();
  (Array.isArray(orders) ? orders : []).forEach((order) => {
    if (!order?.id) return;
    const orderKey = String(order.id).trim();
    if (!orderKey || seenOrderIds.has(orderKey)) return;

    const rawStatus = String(order.status || '').toLowerCase();
    const rawPayStatus = String(order.paymentStatus || '').toLowerCase();
    if (['cancelled', 'rejected', 'void', 'refunded'].includes(rawStatus)) return;

    const isPaid = rawPayStatus === 'paid';
    const paidPayments = paidPaymentsByOrder.get(orderKey) || [];
    const isCompleted = rawStatus === 'completed' && rawPayStatus !== 'failed';
    if (!isPaid && !isCompleted && paidPayments.length === 0) return;

    seenOrderIds.add(orderKey);

    const timestamp = getOrderTimestamp(order, paidPayments);
    const dateKey = toIsoDateKey(timestamp) || toIsoDateKey(new Date().toISOString());
    if (!dateKey) return;

    const paymentsTotal = paidPayments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
    const grossAmount = paymentsTotal > 0 ? paymentsTotal : Math.max(0, Number(order.totalAmount) || 0);
    const dayReport = reportsByDate.get(dateKey) || {
      dateKey,
      orders: [],
      customerVisits: new Map(),
      grossSales: 0,
      paymentAmounts: { UPI: 0, Card: 0, Cash: 0, Other: 0 },
      orderTypeAmounts: { dineIn: 0, takeaway: 0, delivery: 0, other: 0 },
      hourCounts: new Map()
    };

    dayReport.orders.push(order);
    dayReport.grossSales += grossAmount;
    const booking = order.reservationId
      ? bookingsById.get(String(order.reservationId))
      : null;
    const visitKey = booking
      ? `reservation:${booking.id}`
      : `visit:${order.sessionId || order.customerName || order.id}`.trim().toLowerCase();
    if (!dayReport.customerVisits.has(visitKey)) {
      dayReport.customerVisits.set(visitKey, 1);
    }
    dayReport.orderTypeAmounts[normalizeOrderType(order)] += grossAmount;

    if (paidPayments.length) {
      paidPayments.forEach((payment) => {
        dayReport.paymentAmounts[normalizePaymentMode(payment.method)] += Number(payment.amount) || 0;
      });
    } else {
      const fallbackMethod = order.paymentMethod || (isCompleted ? 'Cash' : 'Other');
      dayReport.paymentAmounts[normalizePaymentMode(fallbackMethod)] += grossAmount;
    }

    const parsedTimestamp = new Date(timestamp);
    if (!Number.isNaN(parsedTimestamp.getTime())) {
      const hour = parsedTimestamp.getHours();
      dayReport.hourCounts.set(hour, (dayReport.hourCounts.get(hour) || 0) + 1);
    }
    reportsByDate.set(dateKey, dayReport);
  });

  const processedOrderIds = new Set(seenOrderIds);
  (Array.isArray(orders) ? orders : []).forEach((o) => {
    if (o?.id) processedOrderIds.add(String(o.id).trim());
  });

  (Array.isArray(payments) ? payments : []).forEach((payment) => {
    if (String(payment?.status || '').toLowerCase() !== 'paid') return;
    const paymentOrderId = String(payment.orderId || '').trim();
    if (!paymentOrderId || processedOrderIds.has(paymentOrderId)) return;
    processedOrderIds.add(paymentOrderId);
    const timestamp = payment.createdAt || payment.updatedAt || new Date().toISOString();
    const dateKey = toIsoDateKey(timestamp) || toIsoDateKey(new Date().toISOString());
    if (!dateKey) return;
    const grossAmount = Math.max(0, Number(payment.amount) || 0);
    if (grossAmount <= 0) return;

    const dayReport = reportsByDate.get(dateKey) || {
      dateKey,
      orders: [],
      customerVisits: new Map(),
      grossSales: 0,
      paymentAmounts: { UPI: 0, Card: 0, Cash: 0, Other: 0 },
      orderTypeAmounts: { dineIn: 0, takeaway: 0, delivery: 0, other: 0 },
      hourCounts: new Map()
    };

    dayReport.orders.push({ id: payment.orderId || payment.id });
    dayReport.grossSales += grossAmount;
    const visitKey = `payment:${payment.reservationId || payment.tableNumber || payment.id}`.toLowerCase();
    if (!dayReport.customerVisits.has(visitKey)) {
      dayReport.customerVisits.set(visitKey, 1);
    }
    dayReport.orderTypeAmounts.dineIn += grossAmount;
    dayReport.paymentAmounts[normalizePaymentMode(payment.method)] += grossAmount;
    const parsedTimestamp = new Date(timestamp);
    if (!Number.isNaN(parsedTimestamp.getTime())) {
      const hour = parsedTimestamp.getHours();
      dayReport.hourCounts.set(hour, (dayReport.hourCounts.get(hour) || 0) + 1);
    }
    reportsByDate.set(dateKey, dayReport);
  });

  return Array.from(reportsByDate.values())
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .map((dayReport) => {
      const totalSales = Math.round(dayReport.grossSales);
      const tax = Math.round(totalSales * 5 / 105);
      const netRevenue = Math.max(0, totalSales - tax);
      const paymentSplit = scaleBreakdown(dayReport.paymentAmounts, totalSales, netRevenue);
      const orderTypeSplit = scaleBreakdown(dayReport.orderTypeAmounts, totalSales, netRevenue);
      const topPayment = Object.entries(dayReport.paymentAmounts)
        .filter(([, amount]) => amount > 0)
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 'Other';
      const topChannelKey = Object.entries(dayReport.orderTypeAmounts)
        .filter(([, amount]) => amount > 0)
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 'other';
      const peakHour = Array.from(dayReport.hourCounts.entries())
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
      const peakTime = peakHour === undefined
        ? 'Time unavailable'
        : `${new Date(2000, 0, 1, peakHour).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - ${new Date(2000, 0, 1, (peakHour + 1) % 24).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;

      return {
        id: `SR-${dayReport.dateKey.replace(/-/g, '')}`,
        date: formatReportDate(dayReport.dateKey),
        dateKey: dayReport.dateKey,
        peakTime,
        customers: Array.from(dayReport.customerVisits.values()).reduce((sum, count) => sum + count, 0),
        orders: dayReport.orders.length,
        netRevenue,
        discount: null,
        topChannel: topChannelKey,
        topPayment,
        orderTypeSplit,
        paymentSplit,
        tax,
        totalSales,
        avgOrderValue: dayReport.orders.length > 0 ? Math.round(totalSales / dayReport.orders.length) : 0
      };
    });
};

export const SalesReportsAdmin = () => {
  const { orders = [], payments = [], bookings = [], refreshOrders, refreshPayments } = useAppStore();

  useEffect(() => {
    refreshOrders?.();
    refreshPayments?.();
  }, []);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const [openDropdown, setOpenDropdown] = useState(null);
  const filterControlsRef = useRef(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [viewingReport, setViewingReport] = useState(null);

  useEffect(() => {
    if (!openDropdown) return;
    const handleClickOutside = (event) => {
      if (filterControlsRef.current && !filterControlsRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [openDropdown]);

  const dailyReports = useMemo(() => buildDailySalesReports(orders, payments, bookings), [orders, payments, bookings]);
  const paymentOptions = ['All', 'UPI', 'Card', 'Cash', 'Other'];

  const filteredReports = useMemo(() => {
    const list = dailyReports.filter((r) => {
      if (paymentFilter !== 'All' && r.topPayment !== paymentFilter) return false;
      if (startDate && r.dateKey < startDate) return false;
      if (endDate && r.dateKey > endDate) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchId = r.id.toLowerCase().includes(q);
        const matchDate = r.date.toLowerCase().includes(q);
        const matchTime = r.peakTime.toLowerCase().includes(q);
        if (!matchId && !matchDate && !matchTime) return false;
      }
      return true;
    });

    if (!sortConfig.key) return list;

    return [...list].sort((a, b) => {
      const sortKey = sortConfig.key === 'date' ? 'dateKey' : sortConfig.key;
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
      }
      const strA = String(valA || '').toLowerCase();
      const strB = String(valB || '').toLowerCase();
      if (strA < strB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (strA > strB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [dailyReports, searchTerm, paymentFilter, startDate, endDate, sortConfig]);

  // A. Summary Cards (Computed dynamically from filtered date reports)
  const summaryStats = useMemo(() => {
    const totalSales = filteredReports.reduce((sum, r) => sum + r.totalSales, 0);
    const totalOrders = filteredReports.reduce((sum, r) => sum + r.orders, 0);
    const totalCustomers = filteredReports.reduce((sum, r) => sum + r.customers, 0);
    const avgOrderValue = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;
    const totalTax = filteredReports.reduce((sum, r) => sum + r.tax, 0);
    const netRevenue = filteredReports.reduce((sum, r) => sum + r.netRevenue, 0);

    return {
      totalSales,
      totalOrders,
      totalCustomers,
      avgOrderValue,
      totalTax,
      netRevenue
    };
  }, [filteredReports]);

  const summaryCards = [
    {
      label: 'Total Sales',
      value: formatINR(summaryStats.totalSales),
      hint: `${summaryStats.totalCustomers} Customers Served`,
      icon: IndianRupee,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#5B1123]',
      border: 'border-[#F5D8DE]'
    },
    {
      label: 'Total Orders',
      value: String(summaryStats.totalOrders),
      hint: `Across ${filteredReports.length} days`,
      icon: ShoppingBag,
      bg: 'bg-[#EFF6FF]',
      text: 'text-[#2563EB]',
      border: 'border-[#BFDBFE]'
    },
    {
      label: 'Average Order Value',
      value: formatINR(summaryStats.avgOrderValue),
      hint: 'Avg spend per order',
      icon: TrendingUp,
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    },
    {
      label: 'Total Tax',
      value: formatINR(summaryStats.totalTax),
      hint: '5% GST Collected',
      icon: Receipt,
      bg: 'bg-[#F3E8FF]',
      text: 'text-[#9333EA]',
      border: 'border-[#E9D5FF]'
    },
    {
      label: 'Net Revenue',
      value: formatINR(summaryStats.netRevenue),
      hint: 'Sales after tax',
      icon: Wallet,
      bg: 'bg-[#DCFCE7]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    }
  ];

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const displayedReports = filteredReports.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setPaymentFilter('All');
    setStartDate('');
    setEndDate('');
    setSortConfig({ key: null, direction: 'asc' });
    setOpenDropdown(null);
    setCurrentPage(1);
  };

  // Download PDF for ONE particular date row
  const handleDownloadSingleDatePdf = (report) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    doc.setFillColor(91, 17, 35);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text(`LUNAR Restaurant - Daily Sales Report (${report.date})`, 14, 14);
    doc.setFontSize(9);
    doc.text(`Report ID: ${report.id}   |   Peak Hours: ${report.peakTime}`, 14, 22);

    autoTable(doc, {
      startY: 36,
      head: [['Daily Summary Metric', 'Value']],
      body: [
        ['Report Date', report.date],
        ['Peak Business Hours', report.peakTime],
        ['Total Customers Visited', `${report.customers} Customers`],
        ['Total Orders Completed', `${report.orders} Orders`],
        ['Average Order Value', formatAsciiINR(report.avgOrderValue)],
        ['Discounts Applied', report.discount === null ? 'Not tracked' : formatAsciiINR(report.discount)],
        ['Total Tax (GST 5%)', formatAsciiINR(report.tax)],
        ['Net Revenue (Excl. Tax)', formatAsciiINR(report.netRevenue)],
        ['Total Sales (Gross)', formatAsciiINR(report.totalSales)]
      ],
      theme: 'grid',
      headStyles: { fillColor: [91, 17, 35], fontSize: 9 },
      styles: { fontSize: 9, cellPadding: 3 }
    });

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 8,
      head: [['Order Type Breakdown', 'Net Revenue']],
      body: [
        ['Dine-In', formatAsciiINR(report.orderTypeSplit.dineIn)],
        ['Takeaway', formatAsciiINR(report.orderTypeSplit.takeaway)],
        ['Delivery', formatAsciiINR(report.orderTypeSplit.delivery)],
        ['Other', formatAsciiINR(report.orderTypeSplit.other)]
      ],
      theme: 'striped',
      headStyles: { fillColor: [91, 17, 35], fontSize: 9 },
      styles: { fontSize: 9 }
    });

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 8,
      head: [['Payment Method Breakdown', 'Net Revenue']],
      body: [
        ['UPI / Online', formatAsciiINR(report.paymentSplit.UPI)],
        ['Credit / Debit Card', formatAsciiINR(report.paymentSplit.Card)],
        ['Cash', formatAsciiINR(report.paymentSplit.Cash)],
        ['Other', formatAsciiINR(report.paymentSplit.Other)]
      ],
      theme: 'striped',
      headStyles: { fillColor: [91, 17, 35], fontSize: 9 },
      styles: { fontSize: 9 }
    });

    const slugDate = report.date.toLowerCase().replace(/\s+/g, '-');
    doc.save(`sales-report-${slugDate}.pdf`);
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken animate-in fade-in duration-200">
      {/* Header matching Reference Image */}
      <div className="pt-1">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
          Sales Reports
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#7A6E71] mt-1">
          Daily customer footfall, order totals, GST tax, net revenue, and date-wise PDF reports.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-[#EFE6DE] p-4 shadow-2xs flex items-center gap-3.5"
            >
              <div
                className={`w-10 h-10 rounded-full ${card.bg} ${card.text} border ${card.border} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-5 h-5 stroke-[2]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#7A6E71] leading-none truncate">
                  {card.label}
                </p>
                <h3 className="text-xl font-bold text-[#2D151E] mt-1.5 leading-tight tracking-tight truncate">
                  {card.value}
                </h3>
                <p className="text-[10px] font-semibold text-[#6C5A59] mt-0.5 truncate">
                  {card.hint}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Unified Filters + Sales Report Table matching Reference Image */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-2xs overflow-visible">
        {/* Search & Filters */}
        <div className="p-5 pb-4 space-y-3.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#A99B9A] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Search by report ID, date (e.g. 24 Nov 2026), or peak hours..."
              className="w-full pl-11 pr-8 py-2.5 rounded-full border border-[#F2D8DE] bg-white text-xs text-[#33151C] placeholder-[#8E7C81] focus:outline-none focus:border-[#5B1123]/40 transition-all font-normal"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => { setSearchTerm(''); setCurrentPage(1); }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Wide Pill Filter Dropdowns + Reset Button */}
          <div ref={filterControlsRef} className="flex flex-wrap lg:flex-nowrap items-center gap-3 justify-between w-full">
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              {/* Filter 1: Date Range */}
              <div className="relative flex-1 min-w-[145px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'dateRange' ? null : 'dateRange')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    startDate || endDate
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Calendar size={13} className="text-[#8B1E3F] shrink-0" />
                    <span className="truncate">
                      {formatDateRangeLabel({ startDate, endDate, defaultLabel: 'Date Range' })}
                    </span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'dateRange' && (
                  <DateRangePopover
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={(v) => { setStartDate(v); setCurrentPage(1); }}
                    onEndDateChange={(v) => { setEndDate(v); setCurrentPage(1); }}
                    onClear={() => { setStartDate(''); setEndDate(''); setCurrentPage(1); }}
                    onApply={() => setOpenDropdown(null)}
                    onAllDates={() => { setStartDate(''); setEndDate(''); setCurrentPage(1); setOpenDropdown(null); }}
                  />
                )}
              </div>

              {/* Filter 2: Top Payment Mode */}
              <div className="relative flex-1 min-w-[130px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'payment' ? null : 'payment')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    paymentFilter !== 'All'
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{paymentFilter === 'All' ? 'Payment Mode' : paymentFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'payment' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                    {paymentOptions.map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => { setPaymentFilter(pm); setCurrentPage(1); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {pm === 'All' ? 'All Modes' : pm}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Reset Pill */}
            <button
              type="button"
              onClick={handleResetFilters}
              className="shrink-0 flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] transition-colors cursor-pointer shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Date-wise Sales Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#F5D8DE] text-[11px] font-bold uppercase tracking-wider select-none">
                <th onClick={() => handleSort('id')} className="py-3.5 px-6 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>REPORT ID</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('date')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>DATE &amp; PEAK TIME</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('customers')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>CUSTOMERS</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('orders')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>TOTAL ORDERS</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('avgOrderValue')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>AVG ORDER</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('tax')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>TAX (GST)</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('netRevenue')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>NET REVENUE</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('totalSales')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>TOTAL SALES</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="py-3.5 px-5 whitespace-nowrap text-center">
                  <span>ACTION</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {displayedReports.length > 0 ? (
                displayedReports.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAF4F0]/60 transition-colors">
                    <td className="py-3.5 px-6 font-bold text-[#2D151E] whitespace-nowrap">
                      {r.id}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-semibold text-[#2D151E]">{r.date}</p>
                      <p className="text-[11px] text-[#7A6E71]">{r.peakTime}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FDF0F3] text-[#8B1E3F] border border-[#F5D8DE]">
                        <Users size={12} />
                        <span>{r.customers}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#2D151E] whitespace-nowrap">
                      {r.orders} Orders
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#2D151E] whitespace-nowrap">
                      {formatINR(r.avgOrderValue)}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#7A6E71] whitespace-nowrap">
                      {formatINR(r.tax)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#16A34A] whitespace-nowrap">
                      {formatINR(r.netRevenue)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#2D151E] whitespace-nowrap">
                      {formatINR(r.totalSales)}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap text-center">
                      <div className="inline-flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setViewingReport(r)}
                          className="inline-flex items-center px-4 py-1 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] hover:border-[#5B1123]/40 transition-colors cursor-pointer shadow-2xs"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSingleDatePdf(r)}
                          title={`Download PDF report for ${r.date}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] hover:text-[#5B1123] transition-colors cursor-pointer shadow-2xs"
                        >
                          <Download size={12} className="text-[#8B1E3F]" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-[#7A6E71]">
                    No daily sales reports found matching your selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar matching Reference Image */}
        <div className="px-6 py-4 border-t border-[#EFE6DE]/60 flex items-center justify-end">
          <div className="flex items-center gap-1.5 select-none">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-500 hover:bg-[#FAF4F0] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs transition-colors cursor-pointer ${
                  safePage === page
                    ? 'bg-[#5B1123] text-white font-bold shadow-2xs'
                    : 'border border-[#EFE6DE] text-gray-700 hover:bg-[#FAF4F0] font-medium'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-500 hover:bg-[#FAF4F0] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* View Daily Sales Report Modal */}
      {viewingReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <div>
                <h3 className="font-bold text-base text-[#33151C]">{viewingReport.date}</h3>
                <p className="text-[11px] text-[#7A6E71]">Daily Sales Report</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2 text-xs max-h-[60vh] overflow-y-auto pr-1">
              <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                  <Users size={13} /> Total Customers
                </span>
                <span className="font-semibold text-[#33151C]">{viewingReport.customers} Customers</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                  <ShoppingBag size={13} /> Total Orders
                </span>
                <span className="font-semibold text-[#33151C]">{viewingReport.orders} Orders</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <span className="text-[#7A6E71]">Average Order Value</span>
                <span className="font-semibold text-[#33151C]">{formatINR(viewingReport.avgOrderValue)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <span className="text-[#7A6E71]">Total Tax (GST 5%)</span>
                <span className="font-semibold text-[#33151C]">{formatINR(viewingReport.tax)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0]">
                <span className="font-bold text-[#15803D]">Net Revenue</span>
                <span className="font-bold text-[#16A34A]">{formatINR(viewingReport.netRevenue)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#FDF2F4] border border-[#F5D8DE]">
                <span className="font-bold text-[#5B1123]">Total Sales</span>
                <span className="font-bold text-[#5B1123]">{formatINR(viewingReport.totalSales)}</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => handleDownloadSingleDatePdf(viewingReport)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#F2D8DE] bg-[#FDF2F4] text-[#5B1123] font-semibold text-xs hover:bg-[#5B1123] hover:text-white transition-colors cursor-pointer"
              >
                <Download size={13} />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="px-5 py-2 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesReportsAdmin;
