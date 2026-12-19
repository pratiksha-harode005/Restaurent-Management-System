import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAppStore } from '../../../store/store';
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
  Calendar, 
  CalendarDays,
  UserCheck, 
  Clock, 
  Users, 
  User, 
  Phone, 
  MapPin, 
  ChevronLeft, 
  ChevronRight, 
  Printer,
  Sparkles,
  Plus
} from 'lucide-react';

export const ReservationManagementAdmin = () => {
  const {
    bookings = [],
    addBooking,
    confirmBooking,
    cancelBooking,
    rescheduleBooking,
    updateBooking
  } = useAppStore();

  const SERVICE_FILTER_OPTIONS = [
    'Buffet Dining',
    'Breakfast Service',
    'Lunch Service',
    'Dinner Service',
    'Brunch Service',
    'Private Dining',
    'Candlelight Dinner',
    'Anniversary Celebration',
    'Birthday Celebration',
    'Live Cooking'
  ];

  // -----------------------------------------------------------
  // FILTER & SEARCH STATES
  // -----------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [diningAreaFilter, setDiningAreaFilter] = useState('All');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [guestsFilter, setGuestsFilter] = useState('All');
  const [activeMetricFilter, setActiveMetricFilter] = useState('All');

  // Dropdown open/close states
  const [openDropdown, setOpenDropdown] = useState(null); // 'status' | 'area' | 'service' | 'date' | 'guests' | null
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
  // 8 RESERVATIONS DATA MATCHING IMAGE 1 EXACTLY (PERSISTED)
  // -----------------------------------------------------------
  const INITIAL_RESERVATIONS = [
    {
      id: 'RES-4192',
      customer: 'Rahul Mehta',
      contact: '+91 98765 43210',
      dateTime: 'Nov 24, 7:30 PM',
      dateOnly: 'Nov 24, 2026',
      timeOnly: '7:30 PM',
      guests: 4,
      diningArea: 'Indoor',
      service: 'Anniversary Celebration',
      status: 'Confirmed',
      table: 'T03',
      paymentMethod: 'UPI / Online',
      paymentStatus: 'Paid',
      specialRequests: 'Window side table preferred, Anniversary dinner.'
    },
    {
      id: 'RES-4193',
      customer: 'Priya Sharma',
      contact: '+91 91234 56789',
      dateTime: 'Nov 24, 8:00 PM',
      dateOnly: 'Nov 24, 2026',
      timeOnly: '8:00 PM',
      guests: 2,
      diningArea: 'Outdoor',
      service: 'Candlelight Dinner',
      status: 'Upcoming',
      table: 'T07',
      paymentMethod: 'Credit Card',
      paymentStatus: 'Paid',
      specialRequests: 'Quiet romantic table, outdoor patio garden.'
    },
    {
      id: 'RES-4194',
      customer: 'Amit Verma',
      contact: '+91 99876 54321',
      dateTime: 'Nov 24, 8:30 PM',
      dateOnly: 'Nov 24, 2026',
      timeOnly: '8:30 PM',
      guests: 6,
      diningArea: 'Indoor',
      service: 'Dinner Service',
      status: 'Confirmed',
      table: 'T10',
      paymentMethod: 'UPI / Online',
      paymentStatus: 'Paid',
      specialRequests: 'Family get-together, require high chair for toddler.'
    },
    {
      id: 'RES-4195',
      customer: 'Sneha Reddy',
      contact: '+91 97654 32109',
      dateTime: 'Nov 24, 9:00 PM',
      dateOnly: 'Nov 24, 2026',
      timeOnly: '9:00 PM',
      guests: 4,
      diningArea: 'Indoor',
      service: 'Buffet Dining',
      status: 'Checked-In',
      table: 'T14',
      paymentMethod: 'Debit Card',
      paymentStatus: 'Paid',
      specialRequests: 'Guest party seated, beverage service initiated.'
    },
    {
      id: 'RES-4196',
      customer: 'David Kim',
      contact: '+91 93456 78901',
      dateTime: 'Nov 24, 9:15 PM',
      dateOnly: 'Nov 24, 2026',
      timeOnly: '9:15 PM',
      guests: 3,
      diningArea: 'Outdoor',
      service: 'Dinner Service',
      status: 'Pending',
      table: 'T12',
      paymentMethod: 'Pay at Venue',
      paymentStatus: 'Pending',
      specialRequests: 'Awaiting host phone verification.'
    },
    {
      id: 'RES-4197',
      customer: 'Sophie Parker',
      contact: '+91 98712 34567',
      dateTime: 'Nov 25, 7:00 PM',
      dateOnly: 'Nov 25, 2026',
      timeOnly: '7:00 PM',
      guests: 5,
      diningArea: 'Outdoor',
      service: 'Private Dining',
      status: 'Upcoming',
      table: 'T05',
      paymentMethod: 'Credit Card',
      paymentStatus: 'Paid',
      specialRequests: 'Corporate client dinner, pre-arranged chef tasting menu.'
    },
    {
      id: 'RES-4198',
      customer: 'Michael Jones',
      contact: '+91 96543 21098',
      dateTime: 'Nov 25, 7:30 PM',
      dateOnly: 'Nov 25, 2026',
      timeOnly: '7:30 PM',
      guests: 4,
      diningArea: 'Indoor',
      service: 'Birthday Celebration',
      status: 'Upcoming',
      table: 'T08',
      paymentMethod: 'Cash',
      paymentStatus: 'Pending',
      specialRequests: 'Celebration cake requested at end of meal.'
    },
    {
      id: 'RES-4199',
      customer: 'Lisa Daniel',
      contact: '+91 94321 67890',
      dateTime: 'Nov 25, 8:00 PM',
      dateOnly: 'Nov 25, 2026',
      timeOnly: '8:00 PM',
      guests: 2,
      diningArea: 'Outdoor',
      service: 'Candlelight Dinner',
      status: 'Confirmed',
      table: 'T06',
      paymentMethod: 'UPI / Online',
      paymentStatus: 'Paid',
      specialRequests: 'Outdoor gazebo seating.'
    }
  ];

  const ADMIN_RESERVATIONS_STORAGE_KEY = 'lunar_admin_reservations_v1';

  const [reservationsList, setReservationsList] = useState(() => {
    try {
      const saved = localStorage.getItem(ADMIN_RESERVATIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item) => {
            const fallback = INITIAL_RESERVATIONS.find((def) => def.id === item.id);
            const normalizedService =
              item.service && SERVICE_FILTER_OPTIONS.includes(item.service)
                ? item.service
                : fallback?.service || 'Dinner Service';
            return {
              ...(fallback || {}),
              ...item,
              service: normalizedService
            };
          });
        }
      }
    } catch {
      // Ignore storage errors and use default list
    }
    return INITIAL_RESERVATIONS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_RESERVATIONS_STORAGE_KEY, JSON.stringify(reservationsList));
    } catch {
      // Ignore quota/storage errors
    }
  }, [reservationsList]);

  // Sync Admin & Manager reservations with Neon PostgreSQL store bookings (newest DB bookings first)
  useEffect(() => {
    if (!Array.isArray(bookings) || bookings.length === 0) return;
    setReservationsList((prev) => {
      const prevMap = new Map(prev.map((item) => [item.id, item]));
      const orderedMap = new Map();

      // 1. Place live Neon PostgreSQL bookings FIRST so new customer/reception bookings appear at the top (Page 1)
      bookings.forEach((b) => {
        const existing = prevMap.get(b.id) || {};
        const guestNum = Number(b.guestsCount || parseInt(b.guests, 10) || existing.guests || 2);
        const area = b.diningArea || b.diningPreference || existing.diningArea || 'Main Dining';
        const rawTime = b.time || '';
        const rawDate = b.date || '';
        const latestRescheduleEntry = Array.isArray(b.history)
          ? b.history.find((h) => String(h?.action || '').toLowerCase() === 'rescheduled')
          : null;
        const rescheduledBy = latestRescheduleEntry?.actorPortal || b.rescheduledBy || existing.rescheduledBy || '';
        orderedMap.set(b.id, {
          ...existing,
          id: b.id,
          bookingRef: b.bookingRef || existing.bookingRef || b.id,
          customer: b.customerName || existing.customer || 'Guest',
          contact: b.contactNumber || existing.contact || '',
          email: b.email || existing.email || '',
          dateTime: rawDate && rawTime ? `${rawDate} • ${rawTime}` : (existing.dateTime || `${rawDate} ${rawTime}`),
          dateOnly: toDateInputValue(rawDate || b.normalizedDate || existing.dateOnly),
          timeOnly: rawTime || existing.timeOnly || '',
          rawDate,
          rawTime,
          guests: guestNum,
          table: b.table || b.tableNo || existing.table || 'T01',
          diningArea: area.includes('Outdoor') ? 'Outdoor' : (area.includes('VIP') ? 'VIP' : 'Indoor'),
          service: b.service || b.experience || existing.service || 'Dinner Service',
          paymentStatus: String(b.paymentStatus || existing.paymentStatus || 'Pending').startsWith('Paid') ? 'Paid' : (b.paymentStatus || 'Pending'),
          status: b.status || existing.status || 'Pending',
          rescheduledBy,
          qrStatus: b.qrStatus || existing.qrStatus || 'Active',
          specialRequests: b.specialRequests || existing.specialRequests || 'None'
        });
      });

      // 2. Append remaining reference rows after live bookings
      prev.forEach((item) => {
        if (!orderedMap.has(item.id)) {
          orderedMap.set(item.id, item);
        }
      });

      return Array.from(orderedMap.values());
    });
  }, [bookings]);

  const generateNewBookingRef = (list = []) => {
    const currentMax = (list || []).reduce((max, item) => {
      const match = String(item?.id || item?.bookingRef || '').match(/RES-(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        return num < 1000 && num > max ? num : max;
      }
      return max;
    }, 13);
    return `RES-${String(currentMax + 1).padStart(3, '0')}`;
  };

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newTableDropdownOpen, setNewTableDropdownOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    id: 'RES-014',
    customerName: '',
    contactNumber: '',
    date: '16 Nov 2026',
    time: '07:30 PM',
    durationMinutes: '2 Hours',
    table: 'T01',
    guests: '2',
    diningArea: 'Indoor',
    specialRequests: ''
  });
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('07:30 PM');
  const [rescheduleTable, setRescheduleTable] = useState('T01');
  const [rescheduleGuests, setRescheduleGuests] = useState('2');
  const [showReschedulePanel, setShowReschedulePanel] = useState(false);
  const [openRescheduleDropdown, setOpenRescheduleDropdown] = useState(null); // 'time' | 'table' | null

  const RESCHEDULE_TIME_SLOTS = [
    '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
    '12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
    '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM',
    '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM',
    '09:00 PM', '09:30 PM', '10:00 PM'
  ];

  const toDateInputValue = (val) => {
    const parsed = val ? new Date(val) : new Date();
    const target = !Number.isNaN(parsed.getTime()) ? parsed : new Date();
    return target.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric'
    });
  };

  // -----------------------------------------------------------
  // 4 TOP METRIC CARDS (Real-time from reservationsList)
  // -----------------------------------------------------------
  const metricCards = useMemo(() => [
    {
      key: 'All',
      label: 'Total Reservations',
      count: reservationsList.length,
      icon: CalendarDays,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#5B1123]',
      border: 'border-[#F5D8DE]'
    },
    {
      key: 'Upcoming',
      label: 'Upcoming Reservations',
      count: reservationsList.filter((r) => r.status === 'Upcoming' || r.status === 'Confirmed').length,
      icon: Calendar,
      bg: 'bg-[#DCFCE7]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      key: 'Checked-In',
      label: 'Checked-in Guests',
      count: reservationsList.filter((r) => r.status === 'Checked-In').length,
      icon: Users,
      bg: 'bg-[#E0F2FE]',
      text: 'text-[#0284C7]',
      border: 'border-[#BAE6FD]'
    },
    {
      key: 'Pending',
      label: 'Pending Confirmations',
      count: reservationsList.filter((r) => r.status === 'Pending').length,
      icon: Clock,
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    }
  ], [reservationsList]);

  // -----------------------------------------------------------
  // FILTERING LOGIC
  // -----------------------------------------------------------
  const filteredReservations = useMemo(() => {
    return reservationsList.filter(item => {
      // 1. Metric card click filter
      if (activeMetricFilter === 'Upcoming' && item.status !== 'Upcoming' && item.status !== 'Confirmed') return false;
      if (activeMetricFilter === 'Checked-In' && item.status !== 'Checked-In') return false;
      if (activeMetricFilter === 'Pending' && item.status !== 'Pending') return false;

      // 2. Status dropdown
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;

      // 3. Dining Area dropdown
      if (diningAreaFilter !== 'All' && item.diningArea !== diningAreaFilter) return false;

      // 4. Service dropdown
      if (serviceFilter !== 'All' && item.service !== serviceFilter) return false;

      // 5. Date range dropdown (Starting Date - End Date)
      if (!matchesDateRange(item.dateOnly || item.dateTime, startDate, endDate)) return false;

      // 6. Number of Guests dropdown
      if (guestsFilter === '1-2' && item.guests > 2) return false;
      if (guestsFilter === '3-4' && (item.guests < 3 || item.guests > 4)) return false;
      if (guestsFilter === '5+' && item.guests < 5) return false;

      // 7. Search input
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchId = item.id.toLowerCase().includes(query);
        const matchCustomer = item.customer.toLowerCase().includes(query);
        const matchContact = item.contact.toLowerCase().includes(query);
        const matchTable = item.table.toLowerCase().includes(query);
        const matchService = (item.service || '').toLowerCase().includes(query);
        if (!matchId && !matchCustomer && !matchContact && !matchTable && !matchService) return false;
      }

      return true;
    });
  }, [reservationsList, activeMetricFilter, statusFilter, diningAreaFilter, serviceFilter, startDate, endDate, guestsFilter, searchTerm]);

  // -----------------------------------------------------------
  // RESET ALL FILTERS
  // -----------------------------------------------------------
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setDiningAreaFilter('All');
    setServiceFilter('All');
    setStartDate('');
    setEndDate('');
    setGuestsFilter('All');
    setActiveMetricFilter('All');
    setOpenDropdown(null);
  };

  const handleViewBooking = (booking) => {
    setSelectedBooking(booking);
    setRescheduleDate(toDateInputValue(booking.rawDate || booking.dateOnly));
    setRescheduleTime(booking.rawTime || booking.timeOnly || '07:30 PM');
    setRescheduleTable(booking.table || 'T01');
    setRescheduleGuests(String(booking.guests || 2));
    setShowReschedulePanel(false);
    setDetailsModalOpen(true);
  };

  const updateBookingStatus = async (bookingId, newStatus) => {
    let res = null;
    if (newStatus === 'Confirmed') {
      res = await confirmBooking(bookingId, 'Admin/Manager');
    } else if (newStatus === 'Cancelled') {
      res = await cancelBooking(bookingId, 'Cancelled by Admin/Manager', 'Admin/Manager');
    } else {
      res = await updateBooking(bookingId, { status: newStatus }, 'Admin/Manager');
    }

    if (res && res.ok === false) {
      window.alert(res.error || 'Unable to update reservation status.');
      return;
    }

    setReservationsList(prev => prev.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));
    if (selectedBooking && selectedBooking.id === bookingId) {
      setSelectedBooking(prev => ({ ...prev, status: newStatus }));
    }
  };

  const handleAdminReschedule = async () => {
    if (!selectedBooking || !rescheduleDate || !rescheduleTime) return;
    const parsedGuests = Math.max(1, parseInt(rescheduleGuests, 10) || selectedBooking.guests || 2);
    const res = await rescheduleBooking(
      selectedBooking.id,
      {
        date: rescheduleDate,
        time: rescheduleTime,
        table: rescheduleTable || selectedBooking.table,
        guests: `${parsedGuests} People`,
        guestsCount: parsedGuests,
        status: 'Rescheduled'
      },
      'Admin/Manager'
    );
    if (res && res.ok === false) {
      window.alert(res.error || 'Selected table and time slot is already booked.');
      return;
    }
    setReservationsList((prev) =>
      prev.map((b) =>
        b.id === selectedBooking.id
          ? {
              ...b,
              rawDate: rescheduleDate,
              rawTime: rescheduleTime,
              timeOnly: rescheduleTime,
              dateTime: `${rescheduleDate} • ${rescheduleTime}`,
              dateOnly: rescheduleDate,
              table: rescheduleTable || b.table,
              guests: parsedGuests,
              status: 'Rescheduled',
              rescheduledBy: 'Admin/Manager'
            }
          : b
      )
    );
    setSelectedBooking((prev) =>
      prev
        ? {
            ...prev,
            rawDate: rescheduleDate,
            rawTime: rescheduleTime,
            timeOnly: rescheduleTime,
            dateTime: `${rescheduleDate} • ${rescheduleTime}`,
            dateOnly: rescheduleDate,
            table: rescheduleTable || prev.table,
            guests: parsedGuests,
            status: 'Rescheduled',
            rescheduledBy: 'Admin/Manager'
          }
        : prev
    );
    setShowReschedulePanel(false);
    window.alert(`Reservation ${selectedBooking.id} rescheduled to ${rescheduleDate} at ${rescheduleTime}!`);
  };

  const handleAdminCreateReservation = async (e) => {
    e.preventDefault();
    const cleanCustomerName = newForm.customerName.trim();
    const cleanPhone = String(newForm.contactNumber || '').replace(/\D/g, '');
    const parsedGuests = parseInt(String(newForm.guests || '').trim(), 10);
    if (!cleanCustomerName || !/^[A-Za-z]+(?:\s+[A-Za-z]+)*$/.test(cleanCustomerName)) {
      window.alert('Customer Name must contain only alphabets.');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      window.alert('Contact Number must be exactly 10 digits.');
      return;
    }
    if (!parsedGuests || parsedGuests < 1) {
      window.alert('No. of Guests must be at least 1.');
      return;
    }
    const rawDur = String(newForm.durationMinutes || '').trim().toLowerCase();
    const durNum = parseFloat(rawDur.replace(/[^0-9.]/g, ''));
    const parsedDurationMinutes = Number.isFinite(durNum) && durNum > 0
      ? (rawDur.includes('min') || durNum > 12 ? Math.max(15, Math.round(durNum)) : Math.max(15, Math.round(durNum * 60)))
      : 120;

    const result = await addBooking({
      id: newForm.id,
      bookingRef: newForm.id,
      userId: '',
      email: '',
      customerName: cleanCustomerName,
      contactNumber: cleanPhone,
      date: newForm.date,
      time: newForm.time,
      durationMinutes: parsedDurationMinutes,
      table: newForm.table,
      tableNo: newForm.table,
      guests: `${parsedGuests} People`,
      guestsCount: parsedGuests,
      diningArea: newForm.diningArea,
      diningPreference: newForm.diningArea === 'Outdoor' ? 'Outdoor Terrace' : 'Main Dining',
      specialRequests: newForm.specialRequests.trim() || 'None',
      status: 'Pending',
      paymentStatus: 'Pending',
      paidAmount: 0,
      bookingDepositAmount: 0,
      createdByPortal: 'Admin/Manager'
    });
    if (result && result.ok === false) {
      window.alert(result.error || 'Selected table and time slot is already booked.');
      return;
    }
    setNewTableDropdownOpen(false);
    setNewModalOpen(false);
    const nextRef = generateNewBookingRef(reservationsList);
    setNewForm({
      id: nextRef,
      customerName: '',
      contactNumber: '',
      date: '16 Nov 2026',
      time: '07:30 PM',
      durationMinutes: '2 Hours',
      table: 'T01',
      guests: '2',
      diningArea: 'Indoor',
      specialRequests: ''
    });
  };

  const renderPaymentStatusBadge = (paymentStatus) => {
    if (paymentStatus === 'Paid') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E6F8EF] text-[#16A34A] border border-[#BBF7D0]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
          <span>Paid</span>
        </span>
      );
    }
    if (paymentStatus === 'Pending') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
          <span>Pending</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
        <span>{paymentStatus || 'Unpaid'}</span>
      </span>
    );
  };

  // Status Badge Helper matching Image 1
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'Confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F8EF] text-[#16A34A] border border-[#BBF7D0]">
            <CheckCircle2 size={13} className="text-[#16A34A]" />
            <span>Confirmed</span>
          </span>
        );
      case 'Upcoming':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD]">
            <Calendar size={13} className="text-[#0284C7]" />
            <span>Upcoming</span>
          </span>
        );
      case 'Checked-In':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#9333EA] border border-[#E9D5FF]">
            <UserCheck size={13} className="text-[#9333EA]" />
            <span>Checked-In</span>
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
            <Clock size={13} className="text-[#D97706]" />
            <span>Pending</span>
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
        - "Reservation Management"
        - "Create, manage and track restaurant reservations."
        ========================================================
      */}
      <div className="pt-1">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
          Reservation Management
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#6C5A59] mt-1">
          Create, manage and track restaurant reservations.
        </p>
      </div>

      {/* 
        ========================================================
        2. TOP 4 METRIC CARDS (MATCHING IMAGE 1 EXACTLY)
        - Total Reservations: 32
        - Upcoming Reservations: 18
        - Checked-in Guests: 10
        - Pending Confirmations: 4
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
        3. UNIFIED RESERVATION CONTAINER CARD (MATCHING IMAGE 1)
        - Full-width Search Input on top
        - Dropdown Filter Row: Reservation Status, Dining Area, Date, Guests, Reset
        - Table: Soft Pink Header (#FDF2F4) with Uppercase Burgundy Labels
        - Bottom: Pagination (Showing 1 - 8 of 32 reservations)
        ========================================================
      */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-xs overflow-visible">
        
        {/* Top: Search & Filter Controls Area */}
        <div className="p-4 sm:p-5 space-y-3.5">
          
          {/* Row 1: Full-width Search Input + New Reservation */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full">
            <div className="relative flex-1">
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
            <button
              type="button"
              onClick={() => {
                setNewForm((prev) => ({ ...prev, id: generateNewBookingRef(reservationsList) }));
                setNewTableDropdownOpen(false);
                setNewModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#5B1123] hover:bg-[#460D1B] text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shadow-xs"
            >
              + New Reservation
            </button>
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
                    {['All', 'Confirmed', 'Upcoming', 'Checked-In', 'Pending'].map(st => (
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
                    {['All', 'Indoor', 'Outdoor'].map(ar => (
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

              {/* Dropdown 3: Service */}
              <div className="relative flex-1 min-w-[130px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'service' ? null : 'service')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    serviceFilter !== 'All'
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{serviceFilter === 'All' ? 'Service' : serviceFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'service' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[200px] max-h-64 overflow-y-auto bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                    {['All', ...SERVICE_FILTER_OPTIONS].map(srv => (
                      <button
                        key={srv}
                        type="button"
                        onClick={() => { setServiceFilter(srv); setOpenDropdown(null); }}
                        className={`w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer ${
                          serviceFilter === srv ? 'bg-[#FDF2F4] text-[#5B1123] font-bold' : ''
                        }`}
                      >
                        {srv === 'All' ? 'All Services' : srv}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 3: Date Filter (Starting Date & End Date) */}
              <div className="relative flex-1 min-w-[140px]">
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

              {/* Dropdown 4: Number of Guests */}
              <div className="relative flex-1 min-w-[140px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'guests' ? null : 'guests')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    guestsFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{guestsFilter === 'All' ? 'Number of Guests' : `${guestsFilter} Guests`}</span>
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
                        onClick={() => { setGuestsFilter(g.key); setOpenDropdown(null); }}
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
          TABLE AREA (11 COLUMNS WITH SERVICE DROPDOWN)
          - Booking ID
          - Customer Name
          - Booking Date
          - Booking Time
          - No. of Guests
          - Dining Type
          - Service
          - Table Number
          - Booking Status
          - Payment Status
          - Action
          ========================================================
        */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1140px]">
            
            {/* Table Header Row: Soft Pink Background (#FDF2F4) & Burgundy Title Case Labels */}
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#EFE6DE] text-[11px] font-bold tracking-wide select-none">
                <th className="py-3.5 px-5 whitespace-nowrap">Booking ID</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Customer Name</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Booking Date</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Booking Time</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">No. of Guests</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Dining Type</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Service</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Table Number</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Booking Status</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Payment Status</th>
                <th className="py-3.5 px-5 text-center whitespace-nowrap">Action</th>
              </tr>
            </thead>

            {/* Table Body Rows */}
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {filteredReservations.length > 0 ? (
                filteredReservations.map((booking) => (
                  <tr 
                    key={booking.id} 
                    className="hover:bg-[#FAF4F0]/60 transition-colors"
                  >
                    {/* Booking ID */}
                    <td className="py-3.5 px-5 font-semibold text-[#33151C] whitespace-nowrap">
                      {booking.id}
                    </td>

                    {/* Customer Name */}
                    <td className="py-3.5 px-4 font-semibold text-[#33151C] max-w-[160px] truncate" title={booking.customer}>
                      {booking.customer}
                    </td>

                    {/* Booking Date */}
                    <td className="py-3.5 px-4 font-medium text-[#33151C] whitespace-nowrap">
                      {toDateInputValue(booking.dateOnly || booking.rawDate)}
                    </td>

                    {/* Booking Time */}
                    <td className="py-3.5 px-4 font-medium text-[#33151C] whitespace-nowrap">
                      {booking.timeOnly || booking.rawTime}
                    </td>

                    {/* No. of Guests */}
                    <td className="py-3.5 px-4 text-center font-medium text-[#33151C] whitespace-nowrap">
                      {booking.guests}
                    </td>

                    {/* Dining Type */}
                    <td className="py-3.5 px-4 font-medium text-[#33151C] whitespace-nowrap">
                      {booking.diningArea}
                    </td>

                    {/* Service */}
                    <td className="py-3.5 px-4 font-medium text-[#33151C] whitespace-nowrap">
                      {booking.service}
                    </td>

                    {/* Table Number */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-lg bg-[#FDF2F4] text-[#5B1123] border border-[#F5D8DE] font-bold text-[11px]">
                        {booking.table}
                      </span>
                    </td>

                    {/* Booking Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderStatusBadge(booking.status)}
                    </td>

                    {/* Payment Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderPaymentStatusBadge(booking.paymentStatus)}
                    </td>

                    {/* Action: View Pill Button */}
                    <td className="py-3.5 px-5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleViewBooking(booking)}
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
                  <td colSpan={11} className="py-12 text-center text-[#6C5A59] text-xs">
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
          - "Showing 1 - 8 of 32 reservations"
          - < 1 2 3 4 >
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

            {/* Next button */}
            <button
              type="button"
              disabled={currentPage === 4}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, 4))}
              className="w-8 h-8 rounded-lg border border-[#EFE6DE] bg-white text-[#6C5A59] hover:bg-[#FDF2F4] hover:text-[#5B1123] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronRight size={14} />
            </button>
          </div>

        </div>

      </div>

      {/* 
        ========================================================
        4. VIEW RESERVATION DETAILS MODAL
        ========================================================
      */}
      {detailsModalOpen && selectedBooking && (
        <div
          onClick={() => setDetailsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-[#EFE6DE] shadow-2xl max-w-3xl w-full overflow-hidden animate-in zoom-in-95 duration-150"
          >
            
            {/* Modal Header */}
            <div className="bg-[#5B1123] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-white/80">Reservation Details</span>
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

            {/* Modal Content (Horizontal 2-Column Layout) */}
            <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#33151C]">
              
              {/* Left Column: Meta Summary + Guest & Payment Details */}
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-[#FAF4F0] border border-[#EFE6DE]">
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

                <div className="p-3.5 rounded-2xl border border-[#EFE6DE] space-y-2.5">
                  <p className="text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide">Guest & Payment Details</p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <User size={15} className="text-[#5B1123]" />
                      <span className="font-bold text-sm text-[#33151C]">{selectedBooking.customer}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#6C5A59]">
                      <Phone size={13} className="text-[#5B1123]" />
                      <span><strong className="text-[#33151C]">{selectedBooking.contact}</strong></span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[#6C5A59] pt-0.5">
                    <Clock size={13} />
                    <span>Scheduled Time: <strong className="text-[#33151C]">{selectedBooking.dateOnly} • {selectedBooking.timeOnly || selectedBooking.rawTime}</strong></span>
                  </div>
                  <div className="flex items-center gap-2 text-[#6C5A59]">
                    <Clock size={13} />
                    <span>Booking Duration: <strong className="text-[#33151C]">{selectedBooking.duration || selectedBooking.bookingDuration || '2 Hours'}</strong></span>
                  </div>
                  <div className="flex items-center gap-2 text-[#6C5A59]">
                    <MapPin size={13} />
                    <span>Allocated Table: <strong className="text-[#5B1123]">{selectedBooking.table} ({selectedBooking.diningArea})</strong></span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[#6C5A59]">
                    <span>Service: <strong className="text-[#5B1123]">{selectedBooking.service || 'Dinner Service'}</strong></span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-[#EFE6DE]/70">
                    <span className="text-[#6C5A59]">
                      Payment Method: <strong className="text-[#33151C]">{selectedBooking.paymentMethod}</strong>
                    </span>
                    {renderPaymentStatusBadge(selectedBooking.paymentStatus)}
                  </div>
                </div>
              </div>

              {/* Right Column: Special Requests + Actions (Confirm, Reschedule, Cancel) */}
              <div className="space-y-4 flex flex-col justify-between">
                <div className="p-3.5 rounded-2xl border border-[#EFE6DE] bg-[#FDF2F4]/50 space-y-1">
                  <p className="text-[11px] font-bold text-[#5B1123] uppercase tracking-wide flex items-center gap-1.5">
                    <Sparkles size={13} />
                    <span>Special Requests & Guest Notes</span>
                  </p>
                  <p className="text-xs text-[#33151C] italic">
                    "{selectedBooking.specialRequests}"
                  </p>
                </div>

                {/* Action Buttons inside Modal */}
                <div className="space-y-3">
                  <p className="text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide">Reservation Actions</p>
                  {(() => {
                    const currentSt = (selectedBooking.status || '').toLowerCase();
                    const isRescheduled = currentSt === 'rescheduled' || currentSt === 'reschedule';
                    const isCustomerRescheduled = String(selectedBooking.rescheduledBy || '').toLowerCase() === 'customer';
                    const showConfirmOption = !(isRescheduled && !isCustomerRescheduled);
                    const isConfirmDisabled = ['confirmed', 'completed', 'checked-in', 'cancelled'].includes(currentSt);
                    const isActionFinalized = ['confirmed', 'rescheduled', 'reschedule', 'completed', 'checked-in', 'cancelled'].includes(currentSt);
                    return (
                      <div className={`grid ${showConfirmOption ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                        {showConfirmOption && (
                          <button
                            type="button"
                            disabled={isConfirmDisabled}
                            onClick={() => updateBookingStatus(selectedBooking.id, 'Confirmed')}
                            className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all border ${
                              selectedBooking.status === 'Confirmed'
                                ? 'bg-[#16A34A] text-white border-[#16A34A] shadow-xs opacity-75 cursor-not-allowed'
                                : isConfirmDisabled
                                ? 'bg-gray-100 border-gray-200 text-gray-400 opacity-50 cursor-not-allowed'
                                : 'bg-white border-[#BBF7D0] text-[#16A34A] hover:bg-[#E6F8EF] cursor-pointer'
                            }`}
                          >
                            {selectedBooking.status === 'Confirmed' ? 'Confirmed' : 'Confirm'}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isActionFinalized}
                          onClick={() => setShowReschedulePanel(true)}
                          className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all border ${
                            selectedBooking.status === 'Rescheduled'
                              ? 'bg-[#5B1123] text-white border-[#5B1123] shadow-xs opacity-75 cursor-not-allowed'
                              : isActionFinalized
                              ? 'bg-gray-100 border-gray-200 text-gray-400 opacity-50 cursor-not-allowed'
                              : 'bg-white border-[#EADBCC] text-[#5B1123] hover:bg-[#FDF2F4] cursor-pointer'
                          }`}
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          disabled={isActionFinalized}
                          onClick={() => updateBookingStatus(selectedBooking.id, 'Cancelled')}
                          className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all border ${
                            selectedBooking.status === 'Cancelled'
                              ? 'bg-[#DC2626] text-white border-[#DC2626] shadow-xs opacity-75 cursor-not-allowed'
                              : isActionFinalized
                              ? 'bg-gray-100 border-gray-200 text-gray-400 opacity-50 cursor-not-allowed'
                              : 'bg-white border-[#FECACA] text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer'
                          }`}
                        >
                          Cancel
                        </button>
                      </div>
                    );
                  })()}
                </div>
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
                <span>Print Slip</span>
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

      {/* Reschedule Reservation Modal (Manager/Admin #5B1123 Theme, Scrollable Dropdowns, Manual Guests) */}
      {showReschedulePanel && selectedBooking && (
        <div
          onClick={() => {
            setOpenRescheduleDropdown(null);
            setShowReschedulePanel(false);
          }}
          className="fixed inset-0 z-[60] bg-black/45 backdrop-blur-2xs flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (openRescheduleDropdown) setOpenRescheduleDropdown(null);
            }}
            className="bg-white rounded-3xl border border-[#EFE6DE] shadow-2xl max-w-lg w-full overflow-visible animate-in zoom-in-95 duration-150"
          >
            {/* Modal Header (#5B1123 matching Manager/Admin Portal) */}
            <div className="bg-[#5B1123] px-5 py-3.5 rounded-t-3xl flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5 text-sm sm:text-base font-bold text-white tracking-wide">
                <Calendar className="w-4 h-4 text-white" />
                <span>Reschedule Reservation</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpenRescheduleDropdown(null);
                  setShowReschedulePanel(false);
                }}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 bg-white rounded-b-3xl">
              {/* Top Customer & Booking Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EFE6DE]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#FDF2F4] border border-[#EFE6DE] flex items-center justify-center text-[#5B1123] shrink-0">
                    <User className="w-4 h-4 text-[#5B1123]" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[#33151C] leading-tight">
                      {selectedBooking.customer}
                    </p>
                    <p className="text-[11px] text-[#6C5A59] mt-0.5">
                      {selectedBooking.contact}
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right pl-11 sm:pl-0 border-t sm:border-t-0 border-[#EFE6DE]/60 pt-2 sm:pt-0">
                  <p className="text-xs font-semibold text-[#33151C]">
                    Booking ID: <span className="text-[#5B1123] font-bold">{selectedBooking.id}</span>
                  </p>
                  <p className="text-[11px] text-[#6C5A59] mt-0.5">
                    Current Time: <span className="font-medium text-[#33151C]">{selectedBooking.timeOnly || selectedBooking.rawTime}</span>
                  </p>
                </div>
              </div>

              {/* Select New Date & Select New Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#33151C] mb-1.5">
                    Select New Date <span className="text-[10px] font-normal text-[#6C5A59]">(MMM DD, YYYY)</span>
                  </label>
                  <div className="flex items-center px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] bg-white shadow-2xs hover:border-[#5B1123]/40 transition-colors">
                    <Calendar className="w-4 h-4 text-[#5B1123] mr-2.5 shrink-0" />
                    <input
                      type="text"
                      maxLength={20}
                      value={rescheduleDate}
                      onChange={(e) => setRescheduleDate(e.target.value)}
                      placeholder="Dec 08, 2026"
                      className="w-full text-xs font-semibold text-[#33151C] bg-transparent focus:outline-none placeholder:text-[#A99B9A]"
                    />
                  </div>
                </div>

                {/* Scrollable Custom Time Dropdown (No overlap) */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <label className="block text-xs font-semibold text-[#33151C] mb-1.5">
                    Select New Time
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenRescheduleDropdown((prev) => (prev === 'time' ? null : 'time'))
                    }
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] bg-white shadow-2xs hover:border-[#5B1123]/40 transition-colors cursor-pointer text-left"
                  >
                    <span className="flex items-center gap-2.5 text-xs font-semibold text-[#33151C]">
                      <Clock className="w-4 h-4 text-[#5B1123] shrink-0" />
                      <span>{rescheduleTime}</span>
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#6C5A59] shrink-0 transition-transform ${
                        openRescheduleDropdown === 'time' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openRescheduleDropdown === 'time' && (
                    <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-[#EFE6DE] rounded-xl shadow-xl max-h-40 overflow-y-auto py-1">
                      {RESCHEDULE_TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => {
                            setRescheduleTime(slot);
                            setOpenRescheduleDropdown(null);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                            rescheduleTime === slot
                              ? 'bg-[#5B1123] text-white font-semibold'
                              : 'text-[#33151C] hover:bg-[#FDF2F4]'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Number of Guests (Manual Input) & Table Number (Scrollable Dropdown) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#33151C] mb-1.5">
                    Number of Guests
                  </label>
                  <div className="flex items-center px-3.5 py-2 rounded-xl border border-[#EFE6DE] bg-white shadow-2xs hover:border-[#5B1123]/40 transition-colors">
                    <Users className="w-4 h-4 text-[#5B1123] mr-2.5 shrink-0" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      value={rescheduleGuests}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                        setRescheduleGuests(digits);
                      }}
                      placeholder="Enter guests"
                      className="w-full text-xs font-semibold text-[#33151C] bg-transparent focus:outline-none"
                    />
                  </div>
                </div>

                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <label className="block text-xs font-semibold text-[#33151C] mb-1.5">
                    Table Number
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenRescheduleDropdown((prev) => (prev === 'table' ? null : 'table'))
                    }
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] bg-white shadow-2xs hover:border-[#5B1123]/40 transition-colors cursor-pointer text-left"
                  >
                    <span className="flex items-center gap-2.5 text-xs font-semibold text-[#33151C]">
                      <MapPin className="w-4 h-4 text-[#5B1123] shrink-0" />
                      <span>{rescheduleTable}</span>
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#6C5A59] shrink-0 transition-transform ${
                        openRescheduleDropdown === 'table' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openRescheduleDropdown === 'table' && (
                    <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-[#EFE6DE] rounded-xl shadow-xl max-h-40 overflow-y-auto py-1">
                      {Array.from({ length: 15 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`).map((tbl) => (
                        <button
                          key={tbl}
                          type="button"
                          onClick={() => {
                            setRescheduleTable(tbl);
                            setOpenRescheduleDropdown(null);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                            rescheduleTable === tbl
                              ? 'bg-[#5B1123] text-white font-semibold'
                              : 'text-[#33151C] hover:bg-[#FDF2F4]'
                          }`}
                        >
                          {tbl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Info Banner (#FAF4F0 matching Manager/Admin Portal) */}
              <div className="p-3 sm:p-3.5 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE] flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#5B1123] shrink-0 mt-0.5" />
                <p className="text-xs text-[#6C5A59] leading-relaxed">
                  Updating the date, time, table, or guest count will sync all portals and update the table QR activation schedule.
                </p>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpenRescheduleDropdown(null);
                    setShowReschedulePanel(false);
                  }}
                  className="px-5 py-2.5 rounded-full border border-[#EFE6DE] bg-white text-xs font-bold text-[#33151C] hover:bg-[#FAF4F0] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAdminReschedule}
                  className="px-6 py-2.5 rounded-full bg-[#5B1123] hover:bg-[#8B1E3F] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span>Reschedule Booking</span>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {newModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            setNewTableDropdownOpen(false);
            setNewModalOpen(false);
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 border border-[#FAE0E1] shadow-2xl space-y-3.5 max-h-[92vh] overflow-y-auto no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => {
              e.stopPropagation();
              if (newTableDropdownOpen) setNewTableDropdownOpen(false);
            }}
          >
            {/* Header */}
            <div className="flex justify-between items-center border-b border-[#FAE0E1] pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Reception Desk Booking</span>
                <h3 className="font-serif text-2xl font-bold text-[#8F1533]">Add Reservation</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewTableDropdownOpen(false);
                  setNewModalOpen(false);
                }}
                className="p-1.5 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#FAE0E1] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdminCreateReservation} className="space-y-3">
              {/* Row 1: Booking ID & Table Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold uppercase text-[#7A6E71]">Booking ID</label>
                    <span className="text-[10px] font-semibold text-[#8F1533] bg-[#FDE8EC] px-2 py-0.5 rounded-full border border-[#FCD2D9]">
                      Auto-generated
                    </span>
                  </div>
                  <input
                    type="text"
                    readOnly
                    placeholder="e.g. RES-014"
                    value={newForm.id || ''}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-mono font-bold text-[#8F1533] bg-[#FAF6F2] cursor-default focus:outline-none select-all"
                  />
                </div>

                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Table Number</label>
                  <button
                    type="button"
                    onClick={() => setNewTableDropdownOpen((prev) => !prev)}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-bold text-[#2D2528] focus:outline-none focus:ring-2 focus:ring-[#8F1533] bg-white cursor-pointer flex items-center justify-between"
                  >
                    <span>Table {newForm.table}</span>
                    <ChevronDown className={`w-4 h-4 text-[#7A6E71] transition-transform ${newTableDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {newTableDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#FAE0E1] rounded-xl shadow-xl z-30 max-h-48 overflow-y-auto py-1">
                      {['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16'].map((tbl) => (
                        <button
                          key={tbl}
                          type="button"
                          onClick={() => {
                            setNewForm({ ...newForm, table: tbl });
                            setNewTableDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            newForm.table === tbl
                              ? 'bg-[#8F1533] text-white'
                              : 'text-[#2D2528] hover:bg-[#FAF6F2]'
                          }`}
                        >
                          Table {tbl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Row 2: Customer Name & Contact Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Customer Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sophia Montgomery"
                    value={newForm.customerName}
                    onChange={(e) => setNewForm({ ...newForm, customerName: e.target.value.replace(/[^A-Za-z\s]/g, '') })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Contact Number</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="10-digit mobile number"
                    value={newForm.contactNumber}
                    onChange={(e) => setNewForm({ ...newForm, contactNumber: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>
              </div>

              {/* Row 3: Booking Date & Booking Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Booking Date</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 16 Nov 2026"
                    value={newForm.date}
                    onChange={(e) => setNewForm({ ...newForm, date: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Booking Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 07:30 PM"
                    value={newForm.time}
                    onChange={(e) => setNewForm({ ...newForm, time: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>
              </div>

              {/* Row 4: Booking Duration, No. of Guests & Dining Type */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Booking Duration</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2 Hours"
                    value={newForm.durationMinutes}
                    onChange={(e) => setNewForm({ ...newForm, durationMinutes: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">No. of Guests</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="e.g. 2"
                    value={newForm.guests}
                    onChange={(e) => setNewForm({ ...newForm, guests: e.target.value.replace(/\D/g, '') })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Dining Type</label>
                  <select
                    value={newForm.diningArea}
                    onChange={(e) => setNewForm({ ...newForm, diningArea: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8F1533] bg-white cursor-pointer"
                  >
                    <option value="Indoor">Indoor</option>
                    <option value="Outdoor">Outdoor</option>
                    <option value="Private Dining">Private Dining</option>
                    <option value="Terrace">Terrace</option>
                    <option value="Rooftop">Rooftop</option>
                  </select>
                </div>
              </div>

              {/* Row 5: Special Requests / Notes */}
              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Special Requests / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Birthday Celebration, Window table, etc."
                  value={newForm.specialRequests}
                  onChange={(e) => setNewForm({ ...newForm, specialRequests: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#8F1533]"
                />
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 pt-2.5 border-t border-[#FAE0E1]">
                <button
                  type="button"
                  onClick={() => {
                    setNewTableDropdownOpen(false);
                    setNewModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#FAE0E1] text-xs font-semibold text-[#7A6E71] hover:bg-[#FAF6F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#8F1533] hover:bg-[#6E0E26] text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Create Reservation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default ReservationManagementAdmin;

