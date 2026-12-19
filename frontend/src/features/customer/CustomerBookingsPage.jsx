import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import CustomerNavTabs from '../../components/layout/CustomerNavTabs';
import { useAppStore } from '../../store/store';
import Button from '../../components/common/Button';
import { 
  Calendar, 
  CalendarCheck,
  Clock, 
  MapPin, 
  Users, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Plus
} from 'lucide-react';

// Baseline reference bookings matching the exact design specification
const REFERENCE_DEMO_BOOKINGS = [
  {
    id: "BK-95586",
    userId: "cust-1",
    customerName: "Sophia Montgomery",
    contactNumber: "+1 (555) 392-8819",
    location: "Manhattan Flagship (Downtown 5th Ave)",
    date: "2026-11-22",
    time: "09:30 AM",
    guests: "2 People",
    tableNo: "T01",
    diningArea: "Main Dining",
    diningType: "Indoor",
    service: "Breakfast Tasting",
    specialRequests: "Window booth requested for morning coffee & breakfast tasting.",
    status: "Confirmed",
    sessionId: "000001",
    advancePaid: 50.00
  },
  {
    id: "BK-17027",
    userId: "cust-1",
    customerName: "Sophia Montgomery",
    contactNumber: "+1 (555) 392-8819",
    location: "Manhattan Flagship (Downtown 5th Ave)",
    date: "2026-11-14",
    time: "07:00 PM",
    guests: "4 People",
    tableNo: "T04",
    diningArea: "Main Dining",
    diningType: "Indoor",
    service: "Buffet Dining",
    specialRequests: "Anniversary celebration, romantic booth setup.",
    status: "Completed",
    sessionId: "000002",
    advancePaid: 50.00
  },
  {
    id: "BK-10234",
    userId: "cust-1",
    customerName: "Sophia Montgomery",
    contactNumber: "+1 (555) 392-8819",
    location: "Manhattan Flagship (Downtown 5th Ave)",
    date: "2026-11-10",
    time: "08:00 PM",
    guests: "6 People",
    tableNo: "T06",
    diningArea: "Outdoor Area",
    diningType: "Outdoor",
    service: "A La Carte",
    specialRequests: "Outdoor terrace seating with heaters.",
    status: "Cancelled",
    sessionId: "000003",
    advancePaid: 0.00
  },
  {
    id: "BK-09876",
    userId: "cust-1",
    customerName: "Sophia Montgomery",
    contactNumber: "+1 (555) 392-8819",
    location: "Manhattan Flagship (Downtown 5th Ave)",
    date: "2026-11-05",
    time: "07:30 PM",
    guests: "2 People",
    tableNo: "T02",
    diningArea: "Garden Area",
    diningType: "Outdoor",
    service: "Chef's Tasting",
    specialRequests: "Garden courtyard seating with floral arrangement.",
    status: "Confirmed",
    sessionId: "000004",
    advancePaid: 50.00
  },
  {
    id: "BK-07654",
    userId: "cust-1",
    customerName: "Sophia Montgomery",
    contactNumber: "+1 (555) 392-8819",
    location: "Manhattan Flagship (Downtown 5th Ave)",
    date: "2026-10-28",
    time: "08:15 PM",
    guests: "5 People",
    tableNo: "T05",
    diningArea: "Main Dining",
    diningType: "Private Dining",
    service: "Family Banquet",
    specialRequests: "Executive family dining booth.",
    status: "Completed",
    sessionId: "000005",
    advancePaid: 50.00
  }
];

export const CustomerBookingsPage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { bookings, cancelBooking, rescheduleBooking } = useAppStore();
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'upcoming' | 'rescheduled' | 'completed' | 'cancelled'
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const [rescheduledMap, setRescheduledMap] = useState(() => {
    try {
      const saved = localStorage.getItem('lunar_customer_rescheduled_bookings_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('07:30 PM');

  // Format date helper: "Nov 22, 2026"
  const formatBookingDate = (dateStr) => {
    if (!dateStr) return '';
    if (/^[A-Za-z]{3}\s+\d{1,2},\s+\d{4}$/.test(dateStr)) return dateStr;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[d.getMonth()];
      const day = String(d.getDate()).padStart(2, '0');
      const year = d.getFullYear();
      return `${month} ${day}, ${year}`;
    } catch {
      return dateStr;
    }
  };

  // Format table identifier helper: "T01", "T04", "T06"
  const formatTableNo = (booking) => {
    const raw = booking.tableNo || booking.table || 'T01';
    const clean = String(raw).replace(/^Table\s*/i, '').replace('-', '').trim();
    if (/^\d+$/.test(clean)) {
      return `T${clean.padStart(2, '0')}`;
    }
    return clean || 'T01';
  };

  // Get Dining Area helper
  const getDiningArea = (booking) => {
    if (booking.diningArea) return booking.diningArea;
    if (booking.tableDetails?.area) return booking.tableDetails.area;
    if (booking.diningPreference) {
      if (booking.diningPreference.includes('Outdoor')) return 'Outdoor Area';
      if (booking.diningPreference.includes('Garden')) return 'Garden Area';
      return 'Main Dining';
    }
    if (booking.location) {
      const loc = booking.location.toLowerCase();
      if (loc.includes('outdoor') || loc.includes('terrace')) return 'Outdoor Area';
      if (loc.includes('garden')) return 'Garden Area';
      return 'Main Dining';
    }
    return 'Main Dining';
  };

  // Get Dining Type helper: "Indoor" | "Outdoor" | "Private Dining"
  const getDiningType = (booking) => {
    if (booking.diningType) return booking.diningType;
    if (booking.diningPreference) {
      const pref = booking.diningPreference.toLowerCase();
      if (pref.includes('outdoor') || pref.includes('terrace')) return 'Outdoor';
      if (pref.includes('private')) return 'Private Dining';
      if (pref.includes('indoor') || pref.includes('main dining') || pref.includes('hall')) return 'Indoor';
    }
    const area = getDiningArea(booking).toLowerCase();
    if (area.includes('outdoor') || area.includes('terrace')) return 'Outdoor';
    if (area.includes('private')) return 'Private Dining';
    return 'Indoor';
  };

  // Get Service helper
  const getServiceType = (booking) => {
    if (booking.service) return booking.service;
    if (booking.experience) return booking.experience;
    return 'A La Carte';
  };

  // Format guests helper: "2 People"
  const formatGuests = (booking) => {
    if (!booking.guests) return '2 People';
    const g = String(booking.guests);
    if (/people|guests|person/i.test(g)) return g;
    return `${g} People`;
  };

  // Filter bookings strictly to the currently logged-in customer
  const allBookings = useMemo(() => {
    if (!currentUser) return [];
    const currentEmail = String(currentUser.email || '').trim().toLowerCase();
    const currentName = String(currentUser.name || '').trim().toLowerCase();
    const userStoreBookings = bookings.filter((b) => {
      if (b.createdByPortal && String(b.createdByPortal).trim().toLowerCase() !== 'customer') return false;
      if (currentUser.id && b.userId && b.userId === currentUser.id) return true;
      if (currentEmail && b.email && String(b.email).trim().toLowerCase() === currentEmail) return true;
      if (!b.userId && !b.email && currentName && b.customerName && String(b.customerName).trim().toLowerCase() === currentName) return true;
      return false;
    });

    const combined = [...userStoreBookings];
    if (currentUser.id === 'cust-1') {
      REFERENCE_DEMO_BOOKINGS.forEach((ref) => {
        if (!combined.some((b) => b.id === ref.id)) {
          combined.push(ref);
        }
      });
    }

    return combined.map((b) =>
      rescheduledMap[b.id] ? { ...b, ...rescheduledMap[b.id] } : b
    );
  }, [bookings, currentUser, rescheduledMap]);

  // Apply tab / dropdown filter
  const filteredBookings = useMemo(() => {
    return allBookings.filter(booking => {
      const status = (booking.status || '').toLowerCase();
      if (activeFilter === 'upcoming') {
        return status === 'confirmed' || status === 'pending' || status === 'checked-in' || status === 'rescheduled' || status === 'reschedule';
      }
      if (activeFilter === 'rescheduled') {
        return status === 'rescheduled' || status === 'reschedule';
      }
      if (activeFilter === 'completed') {
        return status === 'completed';
      }
      if (activeFilter === 'cancelled') {
        return status === 'cancelled';
      }
      return true; // 'all'
    });
  }, [allBookings, activeFilter]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredBookings.length / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredBookings.length);
  const currentBookings = filteredBookings.slice(startIndex, endIndex);

  // Status Badge Component (Customer sees Pending reservations as Confirmed upon booking)
  const renderStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'rescheduled' || s === 'reschedule') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]/80">
          <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
          Rescheduled
        </span>
      );
    }
    if (s === 'pending' || s === 'confirmed' || s === 'checked-in') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E8F8EE] text-[#16A34A] border border-[#BFF0D2]/60">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
          Confirmed
        </span>
      );
    }
    if (s === 'completed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF4E5] text-[#D97706] border border-[#FDE1BF]/60">
          <Clock className="w-3.5 h-3.5 text-[#D97706]" />
          Completed
        </span>
      );
    }
    if (s === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEECEB] text-[#DC2626] border border-[#FBC5C2]/60">
          <XCircle className="w-3.5 h-3.5 text-[#DC2626]" />
          Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F5F2F0] text-[#75696B] border border-[#E5DDD9]">
        {status}
      </span>
    );
  };

  const handleCancel = async (bookingId) => {
    if (window.confirm(`Are you sure you wish to cancel reservation ${bookingId}?`)) {
      await cancelBooking(bookingId, 'Cancelled by customer', 'Customer');
      if (selectedBooking && selectedBooking.id === bookingId) {
        setSelectedBooking(prev => ({ ...prev, status: 'Cancelled', qrStatus: 'Cancelled' }));
      }
      setRescheduleOpen(false);
    }
  };

  const handleOpenReschedule = (booking) => {
    setSelectedBooking(null);
    setRescheduleOpen(false);
    navigate('/book-table', { state: { rescheduleBooking: booking } });
  };

  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!selectedBooking || !rescheduleDate || !rescheduleTime) return;
    const patch = {
      date: rescheduleDate,
      time: rescheduleTime,
      status: 'Rescheduled'
    };
    const result = await rescheduleBooking(selectedBooking.id, patch, 'Customer');
    if (result && result.ok === false) {
      window.alert(result.error || 'Selected date and time is already booked.');
      return;
    }
    const nextMap = { ...rescheduledMap, [selectedBooking.id]: patch };
    setRescheduledMap(nextMap);
    try {
      localStorage.setItem('lunar_customer_rescheduled_bookings_v1', JSON.stringify(nextMap));
    } catch {
      // ignore storage errors
    }
    setSelectedBooking((prev) => (prev ? { ...prev, ...patch } : prev));
    setRescheduleOpen(false);
  };

  const dropdownLabels = {
    all: 'All Bookings',
    upcoming: 'Upcoming',
    rescheduled: 'Rescheduled',
    completed: 'Completed',
    cancelled: 'Cancelled'
  };

  return (
    <div className="bg-[#FAF7F2] min-h-screen pb-20 font-hanken">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-7">
        
        {/* Navigation tabs for Customer Portal */}
        <CustomerNavTabs
          rightElement={
            <Link to="/book-table">
              <Button variant="primary" size="sm" icon={Plus}>
                Book New Table
              </Button>
            </Link>
          }
        />

        {/* Header matching Reference Image */}
        <div className="pt-1">
          <h1 className="font-hanken text-3xl sm:text-4xl font-bold text-[#5B1121] tracking-tight">
            Table Booking History
          </h1>
          <p className="text-[#6E6466] text-sm sm:text-[15px] mt-1 font-sans">
            View your past and upcoming table reservations.
          </p>
        </div>

        {/* Main Card Container */}
        <div className="bg-white rounded-3xl p-5 sm:p-7 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-[#EFE7E4] space-y-6">
          
          {/* Filter Tabs matching Reference Image */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <button
              onClick={() => { setActiveFilter('all'); setCurrentPage(1); }}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                activeFilter === 'all'
                  ? 'bg-[#671628] text-white shadow-xs'
                  : 'bg-white border border-[#671628]/35 text-[#671628] hover:bg-[#671628]/5'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>All Bookings</span>
            </button>

            <button
              onClick={() => { setActiveFilter('upcoming'); setCurrentPage(1); }}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                activeFilter === 'upcoming'
                  ? 'bg-[#671628] text-white shadow-xs'
                  : 'bg-white border border-[#671628]/35 text-[#671628] hover:bg-[#671628]/5'
              }`}
            >
              <CalendarCheck className="w-4 h-4" />
              <span>Upcoming</span>
            </button>

            <button
              onClick={() => { setActiveFilter('rescheduled'); setCurrentPage(1); }}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                activeFilter === 'rescheduled'
                  ? 'bg-[#671628] text-white shadow-xs'
                  : 'bg-white border border-[#671628]/35 text-[#671628] hover:bg-[#671628]/5'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Rescheduled</span>
            </button>

            <button
              onClick={() => { setActiveFilter('completed'); setCurrentPage(1); }}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                activeFilter === 'completed'
                  ? 'bg-[#671628] text-white shadow-xs'
                  : 'bg-white border border-[#671628]/35 text-[#671628] hover:bg-[#671628]/5'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Completed</span>
            </button>

            <button
              onClick={() => { setActiveFilter('cancelled'); setCurrentPage(1); }}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                activeFilter === 'cancelled'
                  ? 'bg-[#671628] text-white shadow-xs'
                  : 'bg-white border border-[#671628]/35 text-[#671628] hover:bg-[#671628]/5'
              }`}
            >
              <XCircle className="w-4 h-4" />
              <span>Cancelled</span>
            </button>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[860px]">
              {/* Pill-shaped Dark Maroon Table Header */}
              <thead>
                <tr className="bg-[#671628] text-white text-xs sm:text-sm font-medium">
                  <th className="py-3 px-3 sm:px-4 rounded-l-xl whitespace-nowrap">Booking ID</th>
                  <th className="py-3 px-3 sm:px-4 whitespace-nowrap">Customer Name</th>
                  <th className="py-3 px-3 sm:px-4 whitespace-nowrap">Booking Date</th>
                  <th className="py-3 px-3 sm:px-4 whitespace-nowrap">Booking Time</th>
                  <th className="py-3 px-3 sm:px-4 whitespace-nowrap">No. of Guests</th>
                  <th className="py-3 px-3 sm:px-4 whitespace-nowrap">Dining Type</th>
                  <th className="py-3 px-3 sm:px-4 whitespace-nowrap">Service</th>
                  <th className="py-3 px-3 sm:px-4 whitespace-nowrap">Table Number</th>
                  <th className="py-3 px-3 sm:px-4 text-center whitespace-nowrap">Booking Status</th>
                  <th className="py-3 px-3 sm:px-4 text-center rounded-r-xl whitespace-nowrap">Actions</th>
                </tr>
              </thead>

              {/* Table Body */}
              <tbody className="divide-y divide-[#F4EBE8] text-xs sm:text-sm">
                {currentBookings.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="py-12 text-center text-[#75696B]">
                      No table bookings found matching "{dropdownLabels[activeFilter]}".
                    </td>
                  </tr>
                ) : (
                  currentBookings.map((booking, index) => {
                    const statusLower = (booking.status || '').toLowerCase();
                    const isUpcoming = statusLower === 'confirmed' || statusLower === 'checked-in';
                    const isFirstRow = index === 0 && currentPage === 1;

                    return (
                      <tr 
                        key={booking.id}
                        className={`transition-colors duration-150 ${
                          isFirstRow ? 'bg-[#FFF9F7]' : 'bg-white'
                        } hover:bg-[#FAF5F3]`}
                      >
                        {/* Booking ID */}
                        <td className="py-4 px-3 sm:px-4 font-semibold text-[#2D2224] whitespace-nowrap">
                          {booking.id}
                        </td>

                        {/* Customer Name */}
                        <td className="py-4 px-3 sm:px-4 font-medium text-[#2D2224] whitespace-nowrap">
                          {booking.customerName || currentUser?.name || 'Sophia Montgomery'}
                        </td>

                        {/* Booking Date */}
                        <td className="py-4 px-3 sm:px-4 text-[#4A3F41] whitespace-nowrap">
                          {formatBookingDate(booking.date)}
                        </td>

                        {/* Booking Time */}
                        <td className="py-4 px-3 sm:px-4 text-[#4A3F41] whitespace-nowrap">
                          {booking.time}
                        </td>

                        {/* No. of Guests */}
                        <td className="py-4 px-3 sm:px-4 text-[#4A3F41] whitespace-nowrap">
                          {formatGuests(booking)}
                        </td>

                        {/* Dining Type */}
                        <td className="py-4 px-3 sm:px-4 text-[#4A3F41] whitespace-nowrap">
                          {getDiningType(booking)}
                        </td>

                        {/* Service */}
                        <td className="py-4 px-3 sm:px-4 text-[#4A3F41] whitespace-nowrap">
                          {getServiceType(booking)}
                        </td>

                        {/* Table Number */}
                        <td className="py-4 px-3 sm:px-4 font-medium text-[#4A3F41] whitespace-nowrap">
                          {formatTableNo(booking)}
                        </td>

                        {/* Booking Status */}
                        <td className="py-4 px-3 sm:px-4 text-center whitespace-nowrap">
                          {renderStatusBadge(booking.status)}
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-3 sm:px-4 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(booking)}
                            className="inline-flex items-center justify-center gap-1 rounded-full border border-[#671628] text-[#671628] hover:bg-[#671628]/5 px-3 py-1 text-xs font-medium transition cursor-pointer whitespace-nowrap"
                            title="View voucher details"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#671628] shrink-0" />
                            <span>View</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer: Count and Pagination matching Reference Image */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#F4EBE8]/60">
            {/* Info Count */}
            <div className="flex items-center gap-1.5 text-xs text-[#796B6E]">
              <Info className="w-3.5 h-3.5 text-[#796B6E]" />
              <span>
                Showing {filteredBookings.length === 0 ? 0 : startIndex + 1}-{endIndex} of {filteredBookings.length} bookings
              </span>
            </div>

            {/* Pagination Controls */}
            {totalPages > 0 && (
              <div className="flex items-center gap-2 self-end sm:self-auto">
                {/* Previous */}
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="w-7 h-7 rounded-full border border-[#E8DDD8] flex items-center justify-center text-[#796B6E] hover:bg-[#FAF7F2] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                  title="Previous page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                {/* Page numbers */}
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-7 h-7 rounded-full text-xs font-semibold flex items-center justify-center transition cursor-pointer ${
                      currentPage === pageNum
                        ? 'bg-[#671628] text-white shadow-xs'
                        : 'border border-[#E8DDD8] text-[#796B6E] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}

                {/* Next */}
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="w-7 h-7 rounded-full border border-[#E8DDD8] flex items-center justify-center text-[#796B6E] hover:bg-[#FAF7F2] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                  title="Next page"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Detailed Modal Voucher View (Sleek Horizontal 2-Column Layout) */}
        {selectedBooking && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => { setSelectedBooking(null); setRescheduleOpen(false); }}
          >
            <div
              className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden border border-[#E8DDD8] shadow-2xl relative animate-fadeIn"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top Luxury Header */}
              <div className="px-6 sm:px-7 py-5 bg-[#FAF7F2] border-b border-[#E8DDD8] flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-[#671628]">
                    Reservation Voucher
                  </span>
                  <h3 className="font-hanken text-xl sm:text-2xl font-bold text-[#2D2528] mt-0.5">
                    {selectedBooking.id} • {selectedBooking.customerName || 'Sophia Montgomery'}
                  </h3>
                  <p className="text-xs text-[#75696B] mt-0.5">
                    {selectedBooking.contactNumber || '+1 (555) 392-8819'}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 pt-0.5 shrink-0">
                  {renderStatusBadge(selectedBooking.status)}
                  <button
                    type="button"
                    onClick={() => { setSelectedBooking(null); setRescheduleOpen(false); }}
                    className="w-8 h-8 rounded-full bg-white border border-[#E8DDD8] hover:bg-[#F4EDE8] text-[#75696B] flex items-center justify-center transition cursor-pointer shrink-0"
                    title="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-7 space-y-5">
                {/* Clean 2-Column Key-Value Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-[#F2EAE6]">
                    <span className="text-[#75696B] flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#671628]" />
                      Date &amp; Time
                    </span>
                    <span className="font-semibold text-[#2D2528]">
                      {formatBookingDate(selectedBooking.date)} • {selectedBooking.time}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-[#F2EAE6]">
                    <span className="text-[#75696B] flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#671628]" />
                      Dining Area
                    </span>
                    <span className="font-semibold text-[#2D2528]">{getDiningArea(selectedBooking)}</span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-[#F2EAE6]">
                    <span className="text-[#75696B] flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#671628]" />
                      Guests
                    </span>
                    <span className="font-semibold text-[#2D2528]">{formatGuests(selectedBooking)}</span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-[#F2EAE6]">
                    <span className="text-[#75696B]">Location</span>
                    <span className="font-semibold text-[#2D2528] truncate max-w-[180px]">
                      {selectedBooking.location || 'Main Dining Room'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-[#F2EAE6]">
                    <span className="text-[#75696B]">Assigned Table</span>
                    <span className="font-bold text-[#671628] bg-[#FDF2F4] px-3 py-0.5 rounded-full border border-[#F5D8DE] text-xs">
                      {formatTableNo(selectedBooking)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-[#F2EAE6]">
                    <span className="text-[#75696B]">Service</span>
                    <span className="font-semibold text-[#2D2528]">{getServiceType(selectedBooking)}</span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-[#F2EAE6]">
                    <span className="text-[#75696B] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#671628]" />
                      Booking Duration
                    </span>
                    <span className="font-semibold text-[#2D2528]">
                      {selectedBooking.duration || selectedBooking.bookingDuration || '2 Hours'}
                    </span>
                  </div>
                </div>

                {selectedBooking.specialRequests && (
                  <div className="px-4 py-3 rounded-xl bg-[#FAF7F2] border-l-4 border-[#671628] text-xs text-[#2D2528]">
                    <span className="font-semibold text-[#671628] mr-1.5">Note:</span>
                    <span className="italic">"{selectedBooking.specialRequests}"</span>
                  </div>
                )}

              {rescheduleOpen && (
                <form
                  onSubmit={handleConfirmReschedule}
                  className="bg-[#EFF6FF]/60 p-4 rounded-2xl border border-[#BFDBFE] space-y-2.5 text-xs"
                >
                  <p className="font-bold text-[#1D4ED8]">Reschedule Reservation</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A3F41] mb-1">
                        New Date
                      </label>
                      <input
                        type="date"
                        required
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#BFDBFE] bg-white text-[#2D2528] font-medium focus:outline-none focus:border-[#1D4ED8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A3F41] mb-1">
                        New Time
                      </label>
                      <select
                        value={rescheduleTime}
                        onChange={(e) => setRescheduleTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#BFDBFE] bg-white text-[#2D2528] font-medium focus:outline-none focus:border-[#1D4ED8]"
                      >
                        {['12:30 PM', '01:30 PM', '06:30 PM', '07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM', '09:00 PM'].map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRescheduleOpen(false)}
                        className="px-3.5 py-2 rounded-xl border border-[#E8DDD8] bg-white text-[#4A3F41] font-semibold cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] cursor-pointer whitespace-nowrap"
                      >
                        Confirm Reschedule
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                {(selectedBooking.status || '').toLowerCase() === 'pending' && (
                  <>
                    {!rescheduleOpen && (
                      <button
                        type="button"
                        onClick={() => handleOpenReschedule(selectedBooking)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE] px-4 py-1.5 text-xs font-semibold transition cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Reschedule</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCancel(selectedBooking.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 px-4 py-1.5 text-xs font-semibold transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel Booking</span>
                    </button>
                  </>
                )}
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => { setSelectedBooking(null); setRescheduleOpen(false); }}
                >
                  Close Voucher
                </Button>
              </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default CustomerBookingsPage;
