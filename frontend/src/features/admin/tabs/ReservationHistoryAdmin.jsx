import React, { useState, useMemo, useRef, useEffect } from 'react';
import DateRangePopover, {
  formatDateRangeLabel,
  matchesDateRange
} from '../../../components/common/DateRangeFilter';
import { 
  Search, 
  ChevronDown, 
  RotateCcw, 
  X, 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  CalendarDays,
  UserX, 
  Users, 
  User, 
  Phone, 
  MapPin, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsUpDown,
  Printer,
  Sparkles,
  Clock
} from 'lucide-react';
import { useAppStore } from '../../../store/store';

export const ReservationHistoryAdmin = () => {
  const { bookings = [] } = useAppStore();
  // -----------------------------------------------------------
  // FILTER & SEARCH STATES
  // -----------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [diningAreaFilter, setDiningAreaFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [guestCountFilter, setGuestCountFilter] = useState('All');
  const [activeMetricFilter, setActiveMetricFilter] = useState('All');

  // Dropdown open/close state: 'status' | 'area' | 'date' | 'guests' | null
  const [openDropdown, setOpenDropdown] = useState(null);
  const filterControlsRef = useRef(null);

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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Modal State for View Details
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // -----------------------------------------------------------
  // 8 RESERVATION HISTORY DATA MATCHING IMAGE 1 EXACTLY
  // -----------------------------------------------------------
  const [historyList, setHistoryList] = useState([
    {
      id: 'RES-4102',
      customer: 'Rahul Mehta',
      initials: 'RM',
      avatarBg: 'bg-[#F3ECE8]',
      avatarText: 'text-[#7A5B53]',
      contact: '+91 98765 43210',
      dateTime: 'Nov 23, 2026, 7:00 PM',
      guests: 4,
      diningArea: 'Indoor Dining',
      status: 'Completed',
      table: 'T02',
      notes: 'Dinner service fulfilled on time. Excellent customer feedback.'
    },
    {
      id: 'RES-4101',
      customer: 'Priya Sharma',
      initials: 'PS',
      avatarBg: 'bg-[#FBEBEB]',
      avatarText: 'text-[#9C3838]',
      contact: '+91 91234 56789',
      dateTime: 'Nov 23, 2026, 8:00 PM',
      guests: 2,
      diningArea: 'Outdoor Dining',
      status: 'Cancelled',
      table: 'T11',
      notes: 'Customer notified 4 hours in advance due to flight rescheduling.'
    },
    {
      id: 'RES-4100',
      customer: 'Amit Verma',
      initials: 'AV',
      avatarBg: 'bg-[#FEF5E7]',
      avatarText: 'text-[#A16207]',
      contact: '+91 99876 54321',
      dateTime: 'Nov 22, 2026, 8:30 PM',
      guests: 6,
      diningArea: 'Indoor Dining',
      status: 'No Show',
      table: 'P01',
      notes: 'Table held for 25 minutes past reservation; party unreachable.'
    },
    {
      id: 'RES-4099',
      customer: 'Sneha Reddy',
      initials: 'SR',
      avatarBg: 'bg-[#F3ECE8]',
      avatarText: 'text-[#7A5B53]',
      contact: '+91 97654 32109',
      dateTime: 'Nov 22, 2026, 7:30 PM',
      guests: 4,
      diningArea: 'Indoor Dining',
      status: 'Completed',
      table: 'T05',
      notes: 'Family dining with wine pairing completed successfully.'
    },
    {
      id: 'RES-4098',
      customer: 'David Kim',
      initials: 'DK',
      avatarBg: 'bg-[#F3ECE8]',
      avatarText: 'text-[#7A5B53]',
      contact: '+91 93456 78901',
      dateTime: 'Nov 21, 2026, 9:00 PM',
      guests: 3,
      diningArea: 'Indoor Dining',
      status: 'Completed',
      table: 'T09',
      notes: 'Late dining guest party fulfilled smoothly.'
    },
    {
      id: 'RES-4097',
      customer: 'Sophie Parker',
      initials: 'SP',
      avatarBg: 'bg-[#FBEBEB]',
      avatarText: 'text-[#9C3838]',
      contact: '+91 98712 34567',
      dateTime: 'Nov 21, 2026, 7:00 PM',
      guests: 5,
      diningArea: 'Outdoor Dining',
      status: 'Cancelled',
      table: 'R04',
      notes: 'Weather warning on rooftop patio, guest requested cancellation.'
    },
    {
      id: 'RES-4096',
      customer: 'Michael Jones',
      initials: 'MJ',
      avatarBg: 'bg-[#F3ECE8]',
      avatarText: 'text-[#7A5B53]',
      contact: '+91 96543 21098',
      dateTime: 'Nov 20, 2026, 8:00 PM',
      guests: 4,
      diningArea: 'Indoor Dining',
      status: 'Completed',
      table: 'P02',
      notes: 'Executive dining session billed and completed.'
    },
    {
      id: 'RES-4095',
      customer: 'Lisa Daniel',
      initials: 'LD',
      avatarBg: 'bg-[#FEF5E7]',
      avatarText: 'text-[#A16207]',
      contact: '+91 94321 67890',
      dateTime: 'Nov 20, 2026, 7:00 PM',
      guests: 2,
      diningArea: 'Outdoor Dining',
      status: 'No Show',
      table: 'T07',
      notes: 'No answer on contact number during table call.'
    }
  ]);

  // -----------------------------------------------------------
  // 4 TOP METRIC CARDS (Real-time from historyList)
  // -----------------------------------------------------------
  const metricCards = useMemo(() => [
    {
      key: 'All',
      label: 'Total Reservations',
      count: historyList.length,
      icon: CalendarDays,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#5B1123]',
      border: 'border-[#F5D8DE]'
    },
    {
      key: 'Completed',
      label: 'Completed',
      count: historyList.filter((h) => h.status === 'Completed').length,
      icon: CheckCircle2,
      bg: 'bg-[#DCFCE7]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      key: 'Cancelled',
      label: 'Cancelled',
      count: historyList.filter((h) => h.status === 'Cancelled').length,
      icon: XCircle,
      bg: 'bg-[#FEE2E2]',
      text: 'text-[#DC2626]',
      border: 'border-[#FECACA]'
    },
    {
      key: 'No Show',
      label: 'No Shows',
      count: historyList.filter((h) => h.status === 'No Show').length,
      icon: UserX,
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    }
  ], [historyList]);

  useEffect(() => {
    const storeList = Array.isArray(bookings) ? bookings : [];
    let localAdminList = [];
    try {
      const saved = localStorage.getItem('lunar_admin_reservations_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) localAdminList = parsed;
      }
    } catch {
      // Ignore storage errors
    }

    const combinedById = new Map();
    localAdminList.forEach((item) => {
      if (item?.id) combinedById.set(item.id, item);
    });
    storeList.forEach((b) => {
      if (b?.id) combinedById.set(b.id, { ...(combinedById.get(b.id) || {}), ...b });
    });

    const archived = Array.from(combinedById.values()).filter((b) => {
      const st = String(b.status || '').trim();
      const paySt = String(b.paymentStatus || '').trim().toLowerCase();
      return ['Completed', 'Cancelled', 'No Show'].includes(st) || paySt === 'paid';
    });
    if (archived.length === 0) return;

    const mapped = archived.map((b) => {
      const name = b.customerName || b.customer || 'Guest';
      const parts = name.trim().split(/\s+/);
      const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase();
      const resolvedStatus = ['Completed', 'Cancelled', 'No Show'].includes(b.status)
        ? b.status
        : (String(b.paymentStatus || '').toLowerCase() === 'paid' ? 'Completed' : (b.status || 'Completed'));
      return {
        id: b.bookingRef || b.id,
        customer: name,
        initials,
        avatarBg: resolvedStatus === 'Completed' ? 'bg-[#DCFCE7]' : 'bg-[#FEE2E2]',
        avatarText: resolvedStatus === 'Completed' ? 'text-[#15803D]' : 'text-[#DC2626]',
        phone: b.contactNumber || b.contact || b.phone || '-',
        email: b.email || '-',
        dateTime: b.dateTime || [b.date, b.time].filter(Boolean).join(', ') || 'Today',
        guests: Number(b.guestsCount || parseInt(b.guests, 10) || 2),
        table: b.table || b.tableNo || 'T01',
        diningArea: b.diningArea || b.diningPreference || 'Indoor',
        status: resolvedStatus,
        paymentStatus: resolvedStatus === 'Completed' ? 'Paid' : (b.paymentStatus || 'Pending'),
        specialRequest: b.specialRequests || 'None',
        bookingDuration: b.duration || '2 hours'
      };
    });

    setHistoryList((prev) => {
      const liveIds = new Set(mapped.map((m) => m.id));
      const remaining = prev.filter((p) => !liveIds.has(p.id));
      return [...mapped, ...remaining];
    });
  }, [bookings]);

  // -----------------------------------------------------------
  // FILTERING LOGIC
  // -----------------------------------------------------------
  const filteredHistory = useMemo(() => {
    return historyList.filter(item => {
      // 1. Metric card click filter
      if (activeMetricFilter === 'Completed' && item.status !== 'Completed') return false;
      if (activeMetricFilter === 'Cancelled' && item.status !== 'Cancelled') return false;
      if (activeMetricFilter === 'No Show' && item.status !== 'No Show') return false;

      // 2. Status dropdown
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;

      // 3. Dining Area dropdown
      if (diningAreaFilter !== 'All' && item.diningArea !== diningAreaFilter) return false;

      // 4. Date range dropdown (Starting Date - End Date)
      if (!matchesDateRange(item.dateTime, startDate, endDate)) return false;

      // 5. Guest Count dropdown
      if (guestCountFilter === '1-2' && item.guests > 2) return false;
      if (guestCountFilter === '3-4' && (item.guests < 3 || item.guests > 4)) return false;
      if (guestCountFilter === '5+' && item.guests < 5) return false;

      // 6. Search input
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchId = item.id.toLowerCase().includes(query);
        const matchCustomer = item.customer.toLowerCase().includes(query);
        const matchContact = item.contact.toLowerCase().includes(query);
        const matchArea = item.diningArea.toLowerCase().includes(query);
        if (!matchId && !matchCustomer && !matchContact && !matchArea) return false;
      }

      return true;
    });
  }, [historyList, activeMetricFilter, statusFilter, diningAreaFilter, startDate, endDate, guestCountFilter, searchTerm]);

  // -----------------------------------------------------------
  // RESET ALL FILTERS
  // -----------------------------------------------------------
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setDiningAreaFilter('All');
    setStartDate('');
    setEndDate('');
    setGuestCountFilter('All');
    setActiveMetricFilter('All');
    setOpenDropdown(null);
  };

  const handleViewBooking = (booking) => {
    setSelectedBooking(booking);
    setDetailsModalOpen(true);
  };

  // Status Badge Helper matching Image 1
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F8EF] text-[#16A34A] border border-[#BBF7D0]">
            <CheckCircle2 size={13} className="text-[#16A34A]" />
            <span>Completed</span>
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
            <XCircle size={13} className="text-[#DC2626]" />
            <span>Cancelled</span>
          </span>
        );
      case 'No Show':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
            <UserX size={13} className="text-[#D97706]" />
            <span>No Show</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FDF2F4] text-[#5B1123] border border-[#EFE6DE]">
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken">
      
      {/* 
        ========================================================
        1. PAGE HEADER
        - "Reservation History"
        - "View and review past reservations, including completed, cancelled and no-show bookings."
        ========================================================
      */}
      <div className="pt-1">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
          Reservation History
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#6C5A59] mt-1">
          View and review past reservations, including completed, cancelled and no-show bookings.
        </p>
      </div>

      {/* 
        ========================================================
        2. TOP 4 METRIC CARDS (MATCHING IMAGE 1 EXACTLY)
        - Total Reservations: 246
        - Completed: 198
        - Cancelled: 32
        - No Shows: 16
        ========================================================
      */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          const isSelected = activeMetricFilter === card.key;

          return (
            <div
              key={card.key}
              onClick={() => setActiveMetricFilter(isSelected ? 'All' : card.key)}
              className={`bg-white rounded-2xl border p-4 shadow-xs flex items-center gap-3.5 transition-all cursor-pointer select-none ${
                isSelected 
                  ? 'border-[#5B1123] ring-2 ring-[#5B1123]/20 shadow-sm -translate-y-0.5' 
                  : 'border-[#EFE6DE] hover:border-[#5B1123]/30 hover:-translate-y-0.5'
              }`}
            >
              <div className={`w-9 h-9 rounded-full ${card.bg} ${card.text} flex items-center justify-center shrink-0 shadow-2xs`}>
                <Icon className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#6C5A59] leading-none">
                  {card.label}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#33151C] mt-1 leading-tight tracking-tight">
                  {card.count}
                </h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* 
        ========================================================
        3. UNIFIED RESERVATION HISTORY CARD (MATCHING IMAGE 1)
        - Full-width Search Input on top
        - Dropdown Filter Row: Reservation Status, Dining Area, Date Range, Guest Count, Reset
        - Table: Soft Pink Header (#FDF2F4) with Burgundy Labels & Sort Arrows
        - Customer with Round Initials Avatar Badge
        - Bottom: Pagination (Showing 1 - 8 of 246 reservations, < 1 2 3 4 5 ... 31 >)
        ========================================================
      */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-xs overflow-visible">
        
        {/* Top: Search & Filter Controls Area */}
        <div className="p-4 sm:p-5 space-y-3.5">
          
          {/* Row 1: Full-width Search Input */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-[#A99B9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Booking ID, Customer Name or Phone..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] placeholder-[#A99B9A] focus:outline-none focus:border-[#5B1123]/50 focus:ring-1 focus:ring-[#5B1123]/20 transition-all font-medium shadow-2xs"
            />
            {searchTerm && (
              <button 
                type="button" 
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Row 2: Filter Dropdowns + Reset Button (Flexibly filling width with zero blank space) */}
          <div ref={filterControlsRef} className="flex flex-wrap lg:flex-nowrap items-center gap-3 justify-between w-full">
            
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              
              {/* Dropdown 1: Reservation Status */}
              <div className="relative flex-1 min-w-[140px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'status' ? null : 'status')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    statusFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{statusFilter === 'All' ? 'Reservation Status' : statusFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'status' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[170px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                    {['All', 'Completed', 'Cancelled', 'No Show'].map(st => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => { setStatusFilter(st); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {st === 'All' ? 'All Statuses' : st}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 2: Dining Area */}
              <div className="relative flex-1 min-w-[120px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'area' ? null : 'area')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    diningAreaFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{diningAreaFilter === 'All' ? 'Dining Area' : diningAreaFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'area' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                    {['All', 'Indoor Dining', 'Outdoor Dining'].map(ar => (
                      <button
                        key={ar}
                        type="button"
                        onClick={() => { setDiningAreaFilter(ar); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {ar === 'All' ? 'All Areas' : ar}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 3: Date Range Filter (Starting Date & End Date) */}
              <div className="relative flex-[1.2] min-w-[160px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'date' ? null : 'date')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    startDate || endDate
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <Calendar size={13} className="text-[#8B1E3F] shrink-0" />
                    <span className="truncate">{formatDateRangeLabel({ startDate, endDate, defaultLabel: 'Date Filter' })}</span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'date' && (
                  <DateRangePopover
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    onClear={() => { setStartDate(''); setEndDate(''); }}
                    onApply={() => setOpenDropdown(null)}
                    onAllDates={() => { setStartDate(''); setEndDate(''); setOpenDropdown(null); }}
                    alignClass="left-0"
                  />
                )}
              </div>

              {/* Dropdown 4: Guest Count */}
              <div className="relative flex-1 min-w-[130px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'guests' ? null : 'guests')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    guestCountFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{guestCountFilter === 'All' ? 'Guest Count' : `${guestCountFilter} Guests`}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'guests' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[170px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                    {[
                      { key: 'All', label: 'All Guests' },
                      { key: '1-2', label: '1 - 2 Guests' },
                      { key: '3-4', label: '3 - 4 Guests' },
                      { key: '5+', label: '5+ Guests' }
                    ].map(g => (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => { setGuestCountFilter(g.key); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Reset Button (Matching Image 1: [ 🔄 Reset ]) */}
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

        {/* 
          ========================================================
          TABLE AREA WITH 7 COLUMNS MATCHING IMAGE 1 EXACTLY
          - Booking ID ↕ (13%)
          - Customer ↕ (18%)
          - Date & Time ↕ (18%)
          - Guests ↕ (10%)
          - Dining Area ↕ (15%)
          - Status ↕ (14%)
          - Action (12%)
          ========================================================
        */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[860px]">
            
            {/* Table Header Row: Soft Pink Background (#FDF2F4) & Burgundy Text with Sort Arrows */}
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#EFE6DE] text-xs font-semibold select-none">
                <th className="w-[13%] py-3.5 px-6 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Booking ID</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[18%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Customer</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[18%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Date & Time</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[10%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Guests</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[15%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Dining Area</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[14%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Status</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[12%] py-3.5 px-6 text-center whitespace-nowrap">
                  <span>Action</span>
                </th>
              </tr>
            </thead>

            {/* Table Body Rows */}
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {filteredHistory.length > 0 ? (
                filteredHistory.map((item) => (
                  <tr 
                    key={item.id} 
                    className="hover:bg-[#FAF4F0]/60 transition-colors"
                  >
                    {/* Booking ID */}
                    <td className="py-3.5 px-6 font-semibold text-[#33151C] whitespace-nowrap">
                      {item.id}
                    </td>

                    {/* Customer with Circular Avatar Initials Badge */}
                    <td className="py-3.5 px-4 overflow-hidden">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-6 h-6 rounded-full ${item.avatarBg} ${item.avatarText} font-bold text-[10px] flex items-center justify-center shrink-0`}>
                          {item.initials}
                        </span>
                        <span className="font-semibold text-[#33151C] truncate" title={item.customer}>
                          {item.customer}
                        </span>
                      </div>
                    </td>

                    {/* Date & Time */}
                    <td className="py-3.5 px-4 font-medium text-[#6C5A59] whitespace-nowrap">
                      {item.dateTime}
                    </td>

                    {/* Guests */}
                    <td className="py-3.5 px-4 font-medium text-[#33151C] whitespace-nowrap">
                      {item.guests}
                    </td>

                    {/* Dining Area */}
                    <td className="py-3.5 px-4 font-medium text-[#33151C] whitespace-nowrap">
                      {item.diningArea}
                    </td>

                    {/* Status Pill Badge: Completed, Cancelled, No Show */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderStatusBadge(item.status)}
                    </td>

                    {/* Actions: View Pill Button */}
                    <td className="py-3.5 px-6 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleViewBooking(item)}
                          className="px-4 py-1 rounded-full border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] hover:text-[#5B1123] transition-colors cursor-pointer shadow-2xs"
                        >
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#6C5A59] text-xs">
                    No reservations match your current filter criteria.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

        {/* 
          ========================================================
          PAGINATION BAR (MATCHING IMAGE 1)
          - "Showing 1 - 8 of 246 reservations"
          - < 1 2 3 4 5 ... 31 >
          ========================================================
        */}
        <div className="p-4 sm:p-5 border-t border-[#EFE6DE] flex flex-wrap items-center justify-end gap-4 text-xs select-none">
          <div className="flex items-center gap-1.5">
            {/* Prev button */}
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className="w-8 h-8 rounded-lg border border-[#EFE6DE] bg-white text-[#6C5A59] hover:bg-[#FDF2F4] hover:text-[#5B1123] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronLeft size={14} />
            </button>

            {/* Page 1 (Active) */}
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              className={`w-8 h-8 rounded-lg font-bold text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 1
                  ? 'bg-[#5B1123] text-white'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              1
            </button>

            {/* Page 2 */}
            <button
              type="button"
              onClick={() => setCurrentPage(2)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 2
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              2
            </button>

            {/* Page 3 */}
            <button
              type="button"
              onClick={() => setCurrentPage(3)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 3
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              3
            </button>

            {/* Page 4 */}
            <button
              type="button"
              onClick={() => setCurrentPage(4)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 4
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              4
            </button>

            {/* Page 5 */}
            <button
              type="button"
              onClick={() => setCurrentPage(5)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 5
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              5
            </button>

            {/* Ellipsis */}
            <span className="px-1 text-[#6C5A59] font-bold">...</span>

            {/* Page 31 */}
            <button
              type="button"
              onClick={() => setCurrentPage(31)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 31
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              31
            </button>

            {/* Next button */}
            <button
              type="button"
              disabled={currentPage === 31}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, 31))}
              className="w-8 h-8 rounded-lg border border-[#EFE6DE] bg-white text-[#6C5A59] hover:bg-[#FDF2F4] hover:text-[#5B1123] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronRight size={14} />
            </button>
          </div>

        </div>

      </div>

      {/* 
        ========================================================
        4. VIEW RESERVATION ARCHIVE DETAILS MODAL
        ========================================================
      */}
      {detailsModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="bg-[#5B1123] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-white/80">Archived Reservation Record</span>
                <h3 className="text-xl font-bold tracking-tight">{selectedBooking.id}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4 text-xs text-[#33151C]">
              
              {/* Meta Row */}
              <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <div>
                  <p className="text-[10px] uppercase font-bold text-[#6C5A59]">Status</p>
                  <div className="mt-1">{renderStatusBadge(selectedBooking.status)}</div>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-[#6C5A59]">Party Size</p>
                  <p className="text-sm font-bold text-[#33151C] mt-0.5">{selectedBooking.guests} Guests</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-[#6C5A59]">Dining Area</p>
                  <p className="text-sm font-bold text-[#5B1123] mt-0.5">{selectedBooking.diningArea}</p>
                </div>
              </div>

              {/* Guest Profile Card */}
              <div className="p-3.5 rounded-2xl border border-[#EFE6DE] space-y-2">
                <p className="text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide">Guest Details</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-7 h-7 rounded-full ${selectedBooking.avatarBg} ${selectedBooking.avatarText} font-bold text-xs flex items-center justify-center shrink-0`}>
                      {selectedBooking.initials}
                    </span>
                    <span className="font-bold text-sm text-[#33151C]">{selectedBooking.customer}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#6C5A59]">
                    <Phone size={13} />
                    <span>{selectedBooking.contact}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[#6C5A59] pt-1">
                  <Clock size={13} />
                  <span>Reservation Time: <strong className="text-[#33151C]">{selectedBooking.dateTime}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-[#6C5A59]">
                  <MapPin size={13} />
                  <span>Table Number: <strong className="text-[#5B1123]">{selectedBooking.table}</strong></span>
                </div>
              </div>

              {/* Service Audit Notes */}
              <div className="p-3.5 rounded-2xl border border-[#EFE6DE] bg-[#FDF2F4]/50 space-y-1">
                <p className="text-[11px] font-bold text-[#5B1123] uppercase tracking-wide flex items-center gap-1.5">
                  <Sparkles size={13} />
                  <span>Host & Service Audit Log</span>
                </p>
                <p className="text-xs text-[#33151C] italic">
                  "{selectedBooking.notes}"
                </p>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="bg-[#FAF4F0] px-6 py-3.5 border-t border-[#EFE6DE] flex items-center justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] transition-colors cursor-pointer"
              >
                <Printer size={14} className="text-[#5B1123]" />
                <span>Print Record</span>
              </button>

              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#5B1123] text-white text-xs font-semibold hover:bg-[#8B1E3F] transition-colors cursor-pointer shadow-xs"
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

export default ReservationHistoryAdmin;

