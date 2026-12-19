import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/store';
import { formatCurrency, formatDate, getQrCodeUrl } from '../../utils/helpers';
import {
  buildReservationMonitoringRows,
  readTableStatusOverrides,
  writeTableStatusOverride,
  TABLE_STATUS_OVERRIDES_KEY
} from '../../utils/tableReservations';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import TopbarDateFilter from '../../components/common/TopbarDateFilter';
import { LiveClockPill, PortalNotificationBell } from '../../components/common/PortalTopbarWidgets';
import { RESERVATION_SERVICE_OPTIONS } from '../../components/common/ServiceDropdown';
import { 
  ArrowRight,
  ConciergeBell,
  Home,
  Calendar,
  Users,
  User,
  LogOut,
  Bell,
  ChevronDown,
  Clock,
  CheckCircle2,
  X,
  Search,
  Plus,
  QrCode,
  CalendarClock,
  Menu,
  Check,
  AlertCircle,
  Filter,
  Eye,
  Settings,
  CreditCard,
  XCircle,
  LogIn,
  UserPlus,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  MapPin,
  Camera,
  Pencil,
  Mail,
  Phone,
  Briefcase,
  IdCard,
  Building2,
  Upload,
  Trash2
} from 'lucide-react';

// Custom SVG Icons matching Reference Images

const HeaderTableIcon = ({ className = "w-4 h-4 text-white" }) => (
  <svg width="18" height="18" className={className} viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="8" width="12" height="4" rx="1.5" />
    <rect x="7.5" y="12" width="2" height="7" rx="0.5" />
    <rect x="14.5" y="12" width="2" height="7" rx="0.5" />
    <rect x="2.5" y="6" width="2" height="7" rx="1" />
    <rect x="2.5" y="13" width="1.5" height="6" rx="0.5" />
    <rect x="19.5" y="6" width="2" height="7" rx="1" />
    <rect x="20" y="13" width="1.5" height="6" rx="0.5" />
  </svg>
);

const CircleTableIcon = ({ className = "w-5 h-5", color = "#4A4545" }) => (
  <svg width="20" height="20" className={className} viewBox="0 0 24 24" fill={color}>
    <rect x="7" y="8" width="10" height="4" rx="1" />
    <rect x="8.5" y="12" width="1.5" height="7" rx="0.5" />
    <rect x="14" y="12" width="1.5" height="7" rx="0.5" />
    <rect x="2.5" y="6" width="2.5" height="7" rx="1" />
    <rect x="3" y="13" width="1.5" height="6" rx="0.5" />
    <rect x="19" y="6" width="2.5" height="7" rx="1" />
    <rect x="19.5" y="13" width="1.5" height="6" rx="0.5" />
  </svg>
);

const CircleChairIcon = ({ className = "w-5 h-5", color = "currentColor" }) => (
  <svg width="20" height="20" className={className} viewBox="0 0 24 24" fill={color}>
    <rect x="7.5" y="4" width="9" height="7" rx="2" />
    <rect x="6.5" y="11.5" width="11" height="3" rx="1" />
    <path d="M8 14.5L7 20.5h1.8l0.7-6h5l0.7 6H17l-1-6" />
  </svg>
);

const CircleSprayIcon = ({ className = "w-5 h-5", color = "#9333EA" }) => (
  <svg width="20" height="20" className={className} viewBox="0 0 24 24" fill={color}>
    <path d="M12 2h2a1 1 0 0 1 1 1v1h-4V3a1 1 0 0 1 1-1z" />
    <path d="M11 4h3v2h-3z" />
    <path d="M10 6h4l1 3H9l1-3z" />
    <path d="M16 6l3.5-1.5a0.5 0.5 0 0 1 .6.7L18.5 8H16V6z" />
    <rect x="8" y="9" width="8" height="12" rx="2" />
  </svg>
);

const TableWithChairsIcon = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Table Top */}
    <path d="M5 10h14" />
    <path d="M8 10v7" />
    <path d="M16 10v7" />
    {/* Left Chair */}
    <path d="M2.5 6.5v5.5a1.5 1.5 0 0 0 1.5 1.5" />
    <path d="M2.5 13.5v4" />
    {/* Right Chair */}
    <path d="M21.5 6.5v5.5a1.5 1.5 0 0 1-1.5 1.5" />
    <path d="M21.5 13.5v4" />
  </svg>
);

const SolidChairIcon = ({ className = "w-5 h-5", color = "#78716C" }) => (
  <svg width="20" height="20" className={className} viewBox="0 0 24 24" fill={color}>
    <path d="M7 11V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1v2a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-2H9v2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h2z" />
  </svg>
);

const ArmchairIcon = ({ className = "w-5 h-5" }) => (
  <svg width="20" height="20" className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M7 11V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1v2a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-2H9v2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h2z" />
  </svg>
);

const DiningChairIcon = ({ className = "w-5 h-5", color = "currentColor" }) => (
  <svg width="20" height="20" className={className} viewBox="0 0 24 24" fill={color}>
    <rect x="7.5" y="3" width="9" height="7.5" rx="2" />
    <rect x="6" y="11" width="12" height="3.5" rx="1.5" />
    <path d="M7.5 14.5L6.5 21h2l0.5-6.5h6l0.5 6.5h2l-1-6.5" />
  </svg>
);

const SolidSprayIcon = ({ className = "w-5 h-5", color = "#9333EA" }) => (
  <svg width="20" height="20" className={className} viewBox="0 0 24 24" fill={color}>
    <path d="M12 2h2a1 1 0 0 1 1 1v1h-4V3a1 1 0 0 1 1-1z" />
    <path d="M11 4h3v2h-3z" />
    <path d="M10 6h4l1 3H9l1-3z" />
    <path d="M16 6l3.5-1.5a0.5 0.5 0 0 1 .6.7L18.5 8H16V6z" />
    <rect x="8" y="9" width="8" height="12" rx="2" />
  </svg>
);

const WalletIcon = ({ className = "w-5 h-5" }) => (
  <svg width="20" height="20" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
    <path d="M3 7v13a2 2 0 0 0 2 2h16v-5" />
    <path d="M16 12h5v4h-5a2 2 0 0 1 0-4z" />
  </svg>
);

export const ReceptionistPortal = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('reservations');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);
  const filterRef = useRef(null);
  const serviceFilterRef = useRef(null);
  const guestFilterRef = useRef(null);
  // Reservation status overrides shared with the live table monitoring list.
  const [tableStatusOverrides, setTableStatusOverrides] = useState(readTableStatusOverrides);

  useEffect(() => {
    const syncTableOverrides = () => setTableStatusOverrides(readTableStatusOverrides());
    const onStorageOverrides = (e) => {
      if (!e.key || e.key === TABLE_STATUS_OVERRIDES_KEY) syncTableOverrides();
    };
    window.addEventListener('lunar-table-status-updated', syncTableOverrides);
    window.addEventListener('storage', onStorageOverrides);
    return () => {
      window.removeEventListener('lunar-table-status-updated', syncTableOverrides);
      window.removeEventListener('storage', onStorageOverrides);
    };
  }, []);
  const [tableSearch, setTableSearch] = useState('');
  const [tableCapacityFilter, setTableCapacityFilter] = useState('All');
  const [tableAreaFilter, setTableAreaFilter] = useState('All Areas');
  const [tableStatusFilter, setTableStatusFilter] = useState('All Status');
  const [capacityDropdownOpen, setCapacityDropdownOpen] = useState(false);
  const [areaDropdownOpen, setAreaDropdownOpen] = useState(false);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [tablePage, setTablePage] = useState(1);
  const [selectedTableDetails, setSelectedTableDetails] = useState(null);
  const [selectedTableRows, setSelectedTableRows] = useState([]);

  const capacityFilterRef = useRef(null);
  const areaFilterRef = useRef(null);
  const statusFilterRef = useRef(null);


  // Centralized Store
  const { 
    currentUser, 
    tables, 
    sessions, 
    startTableSession, 
    settleSessionPayment, 
    completeSessionAndCleanTable, 
    bookings, 
    addBooking, 
    confirmBooking,
    cancelBooking, 
    rescheduleBooking,
    updateBooking,
    orders, 
    waitingList, 
    addWaitingGuest, 
    updateWaitingStatus, 
    notifications, 
    markNotificationRead,
    logout
  } = useAppStore();

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setReservationFilterOpen(false);
      }
      if (serviceFilterRef.current && !serviceFilterRef.current.contains(e.target)) {
        setReservationServiceFilterOpen(false);
      }
      if (guestFilterRef.current && !guestFilterRef.current.contains(e.target)) {
        setGuestFilterOpen(false);
      }
      if (capacityFilterRef.current && !capacityFilterRef.current.contains(e.target)) {
        setCapacityDropdownOpen(false);
      }
      if (areaFilterRef.current && !areaFilterRef.current.contains(e.target)) {
        setAreaDropdownOpen(false);
      }
      if (statusFilterRef.current && !statusFilterRef.current.contains(e.target)) {
        setStatusDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Handle Logout -> Redirect to Login Page
  const handleLogout = () => {
    if (logout) logout();
    navigate('/login');
  };

  // Search & Filters
  const [guestSearch, setGuestSearch] = useState('');
  const [qrInputCode, setQrInputCode] = useState('');
  const [verifiedBooking, setVerifiedBooking] = useState(null);
  const [selectedTableNumber, setSelectedTableNumber] = useState('T01');

  // Modals
  const [newReservationModal, setNewReservationModal] = useState(false);
  const [newWaitModal, setNewWaitModal] = useState(false);
  const [viewVoucherModal, setViewVoucherModal] = useState(null);

  // Form states
  const [resForm, setResForm] = useState({
    customerName: '', contactNumber: '', location: 'Manhattan Flagship (Downtown 5th Ave)',
    date: new Date().toISOString().split('T')[0], time: '07:30 PM', guests: '4 People', specialRequests: ''
  });

  const [waitForm, setWaitForm] = useState({
    name: '', phone: '', guests: '2 People', waitTime: '15 mins', notes: ''
  });

  // Receptionist Profile Constants & State
  const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80";
  const FALLBACK_AVATAR = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80";

  const PRESET_AVATARS = [
    { id: 1, label: 'Modern Executive', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80' },
    { id: 2, label: 'Silhouette', url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80' },
    { id: 3, label: 'Young Professional', url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=300&q=80' },
    { id: 4, label: 'Formal Manager', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80' },
    { id: 5, label: 'Senior Concierge', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80' },
    { id: 6, label: 'Classic Host', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80' }
  ];

  const [profileData, setProfileData] = useState(() => {
    try {
      const saved = localStorage.getItem('receptionist_profile_data');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      name: "Riya Sharma",
      role: "Receptionist",
      avatar: DEFAULT_AVATAR,
      desk: "Front Desk & Reservations Concierge",
      email: "riya.sharma@auradining.com",
      phone: "+91 98765 00123",
      gender: "Female",
      dob: "18 Aug 1998",
      employeeId: "REC-001",
      department: "Front Desk & Concierge",
      joiningDate: "10 Jan 2025",
      location: "Mumbai, India"
    };
  });

  const receptionistProfile = profileData;

  // Edit Profile & Photo Modals State
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState(() => ({ ...profileData }));
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoSuccessMsg, setPhotoSuccessMsg] = useState('');
  const fileInputRef = useRef(null);

  const updateProfileAvatar = (newAvatarUrl) => {
    setProfileData(prev => {
      const updated = { ...prev, avatar: newAvatarUrl };
      try {
        localStorage.setItem('receptionist_profile_data', JSON.stringify(updated));
        localStorage.setItem('receptionist_profile_avatar', newAvatarUrl);
      } catch (e) {}
      return updated;
    });
    setEditProfileForm(prev => ({ ...prev, avatar: newAvatarUrl }));
    setPhotoSuccessMsg('Photo updated successfully!');
    setTimeout(() => setPhotoSuccessMsg(''), 2500);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (JPEG, PNG, WEBP, etc.)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image file size must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const dataUrl = uploadEvent.target.result;
      updateProfileAvatar(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeletePhoto = () => {
    const targetAvatar = (profileData.avatar === DEFAULT_AVATAR) ? FALLBACK_AVATAR : DEFAULT_AVATAR;
    setProfileData(prev => {
      const updated = { ...prev, avatar: targetAvatar };
      try {
        localStorage.setItem('receptionist_profile_data', JSON.stringify(updated));
        localStorage.setItem('receptionist_profile_avatar', targetAvatar);
      } catch (e) {}
      return updated;
    });
    setEditProfileForm(prev => ({ ...prev, avatar: targetAvatar }));
    setPhotoSuccessMsg(targetAvatar === FALLBACK_AVATAR ? 'Photo removed' : 'Photo reset to default');
    setTimeout(() => setPhotoSuccessMsg(''), 2500);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const cleanName = String(editProfileForm.name || '').trim();
    const cleanEmail = String(editProfileForm.email || '').trim();
    const cleanPhone = String(editProfileForm.phone || '').replace(/\D/g, '');
    const cleanDob = String(editProfileForm.dob || '').trim();

    if (!cleanName || !/^[A-Za-z\s]+$/.test(cleanName)) {
      alert('Full Name must contain alphabets only.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.com$/i.test(cleanEmail)) {
      alert('Email Address must be in valid email format ending with .com');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      alert('Phone Number must be exactly 10 digits.');
      return;
    }
    if (cleanDob && !/^\d{2}\s(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s\d{4}$/.test(cleanDob)) {
      alert('Date of Birth must be in "18 Aug 1998" format.');
      return;
    }

    const updatedProfile = {
      ...editProfileForm,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      dob: cleanDob
    };
    setProfileData(updatedProfile);
    try {
      localStorage.setItem('receptionist_profile_data', JSON.stringify(updatedProfile));
    } catch (err) {}
    setEditProfileModalOpen(false);
    alert('Profile updated successfully!');
  };

  // Reference Reservations matching Reference Image 1 exactly
  const REFERENCE_RESERVATIONS = [
    {
      id: 'RES-001',
      customerName: 'Sophia Montgomery',
      email: 'sophia.montgomery@gmail.com',
      contactNumber: '+91 98765 43210',
      date: '16 Nov 2026',
      time: '07:00 PM',
      guests: '4',
      diningType: 'Indoor',
      service: 'Birthday Celebration',
      tableNo: 'T08',
      status: 'Confirmed',
      paymentMethod: 'Online',
      paymentStatus: 'Paid',
      amount: '₹460',
      transactionId: 'TXN123456789',
      specialRequest: 'Birthday Celebration'
    },
    {
      id: 'RES-002',
      customerName: 'Sarah Johnson',
      email: 'sarah.johnson@gmail.com',
      contactNumber: '+91 87654 32109',
      date: '16 Nov 2026',
      time: '07:30 PM',
      guests: '2',
      diningType: 'Outdoor',
      service: 'Lunch Service',
      tableNo: 'T01',
      status: 'Pending',
      paymentMethod: 'Cash',
      paymentStatus: 'Pending',
      amount: '₹350',
      transactionId: 'TXN987654321',
      specialRequest: 'Corner table with quiet ambiance'
    },
    {
      id: 'RES-003',
      customerName: 'David Kim',
      email: 'david.kim@gmail.com',
      contactNumber: '+91 76543 21098',
      date: '16 Nov 2026',
      time: '07:45 PM',
      guests: '3',
      diningType: 'Indoor',
      service: 'Dinner Service',
      tableNo: 'T03',
      status: '15 min late',
      paymentMethod: 'Online',
      paymentStatus: 'Paid',
      amount: '₹520',
      transactionId: 'TXN456789123',
      specialRequest: 'Window view requested'
    },
    {
      id: 'RES-004',
      customerName: 'Priya Sharma',
      email: 'priya.sharma@gmail.com',
      contactNumber: '+91 65432 10987',
      date: '16 Nov 2026',
      time: '08:15 PM',
      guests: '2',
      diningType: 'Indoor',
      service: 'Anniversary Celebration',
      tableNo: 'T05',
      status: 'Checked-in',
      paymentMethod: 'Cash',
      paymentStatus: 'Collected',
      amount: '₹280',
      transactionId: 'TXN321654987',
      specialRequest: 'Anniversary rose on table'
    },
    {
      id: 'RES-005',
      customerName: 'Michael Brown',
      email: 'michael.brown@gmail.com',
      contactNumber: '+91 54321 09876',
      date: '16 Nov 2026',
      time: '08:30 PM',
      guests: '5',
      diningType: 'Outdoor',
      service: 'Buffet Dining',
      tableNo: 'T02',
      status: 'Cancelled',
      paymentMethod: 'Online',
      paymentStatus: 'Failed',
      amount: '₹640',
      transactionId: 'TXN789123456',
      specialRequest: 'High chair needed for toddler'
    },
    {
      id: 'RES-006',
      customerName: 'Robert Wilson',
      email: 'robert.wilson@gmail.com',
      contactNumber: '+91 97654 32101',
      date: '16 Nov 2026',
      time: '08:45 PM',
      guests: '4',
      diningType: 'Indoor',
      service: 'Dinner Service',
      tableNo: 'T09',
      status: 'Confirmed',
      paymentMethod: 'Online',
      paymentStatus: 'Paid',
      amount: '₹580',
      transactionId: 'TXN654987123',
      specialRequest: 'Vegetarian menu recommendation'
    },
    {
      id: 'RES-007',
      customerName: 'Emily Davis',
      email: 'emily.davis@gmail.com',
      contactNumber: '+91 86543 21092',
      date: '16 Nov 2026',
      time: '09:00 PM',
      guests: '2',
      diningType: 'Outdoor',
      service: 'Candlelight Dinner',
      tableNo: 'T04',
      status: 'Pending',
      paymentMethod: 'Cash',
      paymentStatus: 'Pending',
      amount: '₹320',
      transactionId: 'TXN876543219',
      specialRequest: 'Candlelight setup'
    },
    {
      id: 'RES-008',
      customerName: 'James Taylor',
      email: 'james.taylor@gmail.com',
      contactNumber: '+91 75432 10983',
      date: '16 Nov 2026',
      time: '09:15 PM',
      guests: '6',
      diningType: 'Indoor',
      service: 'Private Dining',
      tableNo: 'T06',
      status: 'Checked-in',
      paymentMethod: 'Online',
      paymentStatus: 'Paid',
      amount: '₹890',
      transactionId: 'TXN543216789',
      specialRequest: 'Family dinner seating together'
    },
    {
      id: 'RES-009',
      customerName: 'Jessica Anderson',
      email: 'jessica.anderson@gmail.com',
      contactNumber: '+91 64321 09874',
      date: '16 Nov 2026',
      time: '09:30 PM',
      guests: '3',
      diningType: 'Indoor',
      service: 'Live Cooking',
      tableNo: 'T10',
      status: 'Confirmed',
      paymentMethod: 'Online',
      paymentStatus: 'Paid',
      amount: '₹420',
      transactionId: 'TXN234567891',
      specialRequest: 'Champagne on arrival'
    },
    {
      id: 'RES-010',
      customerName: 'Daniel Thomas',
      email: 'daniel.thomas@gmail.com',
      contactNumber: '+91 53210 98765',
      date: '16 Nov 2026',
      time: '09:45 PM',
      guests: '2',
      diningType: 'Outdoor',
      service: 'Brunch Service',
      tableNo: 'T07',
      status: 'Cancelled',
      paymentMethod: 'Cash',
      paymentStatus: 'Failed',
      amount: '₹290',
      transactionId: 'TXN345678912',
      specialRequest: 'None'
    },
    {
      id: 'RES-011',
      customerName: 'Ananya Patel',
      email: 'ananya.patel@gmail.com',
      contactNumber: '+91 91234 56780',
      date: '16 Nov 2026',
      time: '10:00 PM',
      guests: '4',
      diningType: 'Indoor',
      service: 'Birthday Celebration',
      tableNo: 'T12',
      status: 'Confirmed',
      paymentMethod: 'Online',
      paymentStatus: 'Paid',
      amount: '₹750',
      transactionId: 'TXN912345678',
      specialRequest: 'Birthday cake cutting'
    },
    {
      id: 'RES-012',
      customerName: 'Kabir Mehta',
      email: 'kabir.mehta@gmail.com',
      contactNumber: '+91 92345 67891',
      date: '16 Nov 2026',
      time: '10:15 PM',
      guests: '5',
      diningType: 'Outdoor',
      service: 'Candlelight Dinner',
      tableNo: 'T11',
      status: 'Pending',
      paymentMethod: 'Cash',
      paymentStatus: 'Pending',
      amount: '₹610',
      transactionId: 'TXN823456789',
      specialRequest: 'Outdoor smoking area requested'
    }
  ];

  // Helper to generate next unique Reservation / Booking ID (e.g. RES-013)
  const generateReservationId = (existingList = []) => {
    let num = 1;
    existingList.forEach(item => {
      const match = (item.id || '').match(/RES-(\d+)/i);
      if (match) {
        const val = parseInt(match[1], 10);
        if (val >= num) num = val + 1;
      }
    });
    return `RES-${String(num).padStart(3, '0')}`;
  };

  // Reservations Page States (persisted so selected services & updates stay saved)
  const RECEPTION_RESERVATIONS_STORAGE_KEY = 'lunar_reception_reservations_v1';
  const [customReservations, setCustomReservations] = useState(() => {
    try {
      const saved = localStorage.getItem(RECEPTION_RESERVATIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item) => {
            const fallback = REFERENCE_RESERVATIONS.find((def) => def.id === item.id);
            const normalizedService =
              item.service && RESERVATION_SERVICE_OPTIONS.includes(item.service)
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
      // Ignore storage errors
    }
    return REFERENCE_RESERVATIONS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(RECEPTION_RESERVATIONS_STORAGE_KEY, JSON.stringify(customReservations));
    } catch {
      // Ignore storage quota errors
    }
  }, [customReservations]);

  // Sync Reception reservations with Neon PostgreSQL store bookings (newest DB bookings first)
  useEffect(() => {
    if (!Array.isArray(bookings) || bookings.length === 0) return;
    setCustomReservations((prev) => {
      const prevMap = new Map(prev.map((item) => [item.id, item]));
      const orderedMap = new Map();

      // 1. Place live Neon PostgreSQL bookings FIRST so new customer/staff bookings appear at the top (Page 1)
      bookings.forEach((b) => {
        const existing = prevMap.get(b.id) || {};
        const latestRescheduleEntry = Array.isArray(b.history)
          ? b.history.find((h) => String(h?.action || '').toLowerCase() === 'rescheduled')
          : null;
        const rescheduledBy = latestRescheduleEntry?.actorPortal || b.rescheduledBy || existing.rescheduledBy || '';
        orderedMap.set(b.id, {
          ...existing,
          id: b.id,
          bookingRef: b.bookingRef || existing.bookingRef || b.id,
          customerName: b.customerName || existing.customerName || 'Guest',
          email: b.email || existing.email || '',
          contactNumber: b.contactNumber || existing.contactNumber || '',
          date: b.date || existing.date || '',
          time: b.time || existing.time || '',
          guests: String(b.guestsCount || parseInt(b.guests, 10) || existing.guests || '2'),
          diningType: b.diningPreference?.includes('Outdoor') ? 'Outdoor' : (existing.diningType || 'Indoor'),
          service: b.service || b.experience || existing.service || 'Dinner Service',
          tableNo: b.table || b.tableNo || existing.tableNo || 'T01',
          status: b.status || existing.status || 'Pending',
          rescheduledBy,
          paymentMethod: b.paymentMethod || existing.paymentMethod || 'Card',
          paymentStatus: b.paymentStatus || existing.paymentStatus || 'Pending',
          amount: b.amountPaid || existing.amount || '₹200',
          transactionId: b.razorpayPaymentId || existing.transactionId || '',
          specialRequest: b.specialRequests || existing.specialRequest || 'None',
          qrStatus: b.qrStatus || existing.qrStatus || 'Active'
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

  const [reservationSearch, setReservationSearch] = useState('');
  const [reservationFilter, setReservationFilter] = useState('All');
  const [reservationFilterOpen, setReservationFilterOpen] = useState(false);
  const [reservationServiceFilter, setReservationServiceFilter] = useState('All');
  const [reservationServiceFilterOpen, setReservationServiceFilterOpen] = useState(false);
  const [reservationsPage, setReservationsPage] = useState(1);
  const [reservationsPerPage, setReservationsPerPage] = useState(5);
  const [viewBookingDetailsModal, setViewBookingDetailsModal] = useState(null);
  const [rescheduleBookingModal, setRescheduleBookingModal] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(new Date().toISOString().split('T')[0]);
  const [rescheduleTime, setRescheduleTime] = useState('07:30 PM');
  const [rescheduleGuests, setRescheduleGuests] = useState('2');
  const [rescheduleTable, setRescheduleTable] = useState('T01');
  const [openReceptionRescheduleDropdown, setOpenReceptionRescheduleDropdown] = useState(null);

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

  // New Reservation Modal States
  const [newReservationModalOpen, setNewReservationModalOpen] = useState(false);
  const [newResTableOpen, setNewResTableOpen] = useState(false);
  const [timeSlotSummaryOpen, setTimeSlotSummaryOpen] = useState(false);
  const [summaryDateFilter, setSummaryDateFilter] = useState('All');
  const [summaryTimeFilter, setSummaryTimeFilter] = useState('All');
  const [newReservationForm, setNewReservationForm] = useState({
    id: 'RES-013',
    customerName: '',
    contactNumber: '',
    date: '16 Nov 2026',
    time: '07:30 PM',
    durationMinutes: '2 Hours',
    guests: '2',
    diningType: 'Indoor',
    tableNo: 'T01',
    specialRequest: ''
  });

  const handleCreateNewReservation = async (e) => {
    e.preventDefault();
    const cleanName = newReservationForm.customerName.trim();
    const cleanPhone = newReservationForm.contactNumber.replace(/\D/g, '');
    const cleanDate = newReservationForm.date.trim();
    const cleanTime = newReservationForm.time.trim().toUpperCase();
    const cleanGuests = String(newReservationForm.guests || '').trim();

    if (!cleanName || !/^[A-Za-z\s]+$/.test(cleanName)) {
      alert('Customer Name must contain alphabets only.');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      alert('Contact Number must be exactly 10 digits.');
      return;
    }
    if (!cleanDate) {
      alert('Please enter Booking Date.');
      return;
    }
    if (!cleanTime) {
      alert('Please enter Booking Time.');
      return;
    }
    if (!/^\d+$/.test(cleanGuests) || parseInt(cleanGuests, 10) < 1) {
      alert('No. of Guests must be a valid number (minimum 1).');
      return;
    }

    const rawDur = String(newReservationForm.durationMinutes || '').trim().toLowerCase();
    const durNum = parseFloat(rawDur.replace(/[^0-9.]/g, ''));
    const parsedDurationMinutes = Number.isFinite(durNum) && durNum > 0
      ? (rawDur.includes('min') || durNum > 12 ? Math.max(15, Math.round(durNum)) : Math.max(15, Math.round(durNum * 60)))
      : 120;

    const bookingId = newReservationForm.id || generateReservationId(customReservations);

    const newBooking = {
      id: bookingId,
      bookingRef: bookingId,
      userId: '',
      customerName: cleanName,
      email: '',
      contactNumber: cleanPhone,
      date: cleanDate,
      time: cleanTime,
      durationMinutes: parsedDurationMinutes,
      guests: String(cleanGuests || '2'),
      guestsCount: parseInt(cleanGuests, 10) || 2,
      diningType: newReservationForm.diningType || 'Indoor',
      diningPreference: newReservationForm.diningType === 'Outdoor' ? 'Outdoor Terrace' : 'Main Dining',
      service: 'Dinner Service',
      experience: 'Dinner Service',
      table: newReservationForm.tableNo || 'T01',
      tableNo: newReservationForm.tableNo || 'T01',
      status: 'Pending',
      paymentStatus: 'Pending',
      paidAmount: 0,
      bookingDepositAmount: 0,
      specialRequest: newReservationForm.specialRequest ? newReservationForm.specialRequest.trim() : 'None',
      specialRequests: newReservationForm.specialRequest ? newReservationForm.specialRequest.trim() : 'None',
      createdByPortal: 'Reception'
    };

    const result = await addBooking(newBooking);
    if (result && result.ok === false) {
      alert(result.error || 'This table and time slot is already booked.');
      return;
    }

    setCustomReservations(prev => [newBooking, ...prev.filter(r => r.id !== newBooking.id)]);
    setReservationsPage(1);
    setNewResTableOpen(false);
    setNewReservationModalOpen(false);

    const nextId = generateReservationId([newBooking, ...customReservations]);
    setNewReservationForm({
      id: nextId,
      customerName: '',
      contactNumber: '',
      date: '16 Nov 2026',
      time: '07:30 PM',
      durationMinutes: '2 Hours',
      guests: '2',
      diningType: 'Indoor',
      tableNo: 'T01',
      specialRequest: ''
    });

    alert(`Reservation ${bookingId} for ${newBooking.customerName} created successfully!`);
  };

  useEffect(() => {
    if (rescheduleBookingModal) {
      setRescheduleDate(toDateInputValue(rescheduleBookingModal.date));
      setRescheduleTime(rescheduleBookingModal.time || '07:30 PM');
      setRescheduleGuests(rescheduleBookingModal.guests ? `${parseInt(rescheduleBookingModal.guests, 10) || 2}` : '2');
      setRescheduleTable(rescheduleBookingModal.tableNo || rescheduleBookingModal.table || 'T01');
      setOpenReceptionRescheduleDropdown(null);
    }
  }, [rescheduleBookingModal]);

  // Clean Reference Reservations (Exact 5 rows matching Reference Image 1)
  const combinedReservations = customReservations;
  const realBookingsList = useMemo(() => (Array.isArray(bookings) ? bookings : []), [bookings]);

  // Reception and manager table views use the same live reservation mapping.
  const [lunarTablesVersion, setLunarTablesVersion] = useState(0);
  useEffect(() => {
    const bump = () => setLunarTablesVersion((v) => v + 1);
    const onStorage = (e) => {
      if (!e.key || e.key === 'lunar_tables' || e.key === 'lunar_weekly_table_assignments_v1') bump();
    };
    window.addEventListener('lunar-tables-updated', bump);
    window.addEventListener('lunar-waiter-assignments-updated', bump);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lunar-tables-updated', bump);
      window.removeEventListener('lunar-waiter-assignments-updated', bump);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const tablesList = useMemo(() => {
    const rows = buildReservationMonitoringRows(realBookingsList, tableStatusOverrides);
    try {
      const waiterByTable = new Map();
      const savedTables = JSON.parse(localStorage.getItem('lunar_tables') || '[]');
      if (Array.isArray(savedTables)) {
        savedTables.forEach((tbl) => {
          if (tbl && (tbl.number || tbl.id) && tbl.assignedWaiter) {
            waiterByTable.set(String(tbl.number || tbl.id).toUpperCase(), tbl.assignedWaiter);
          }
        });
      }
      const weeklyRaw = JSON.parse(localStorage.getItem('lunar_weekly_table_assignments_v1') || 'null');
      if (weeklyRaw && typeof weeklyRaw === 'object') {
        const activeKey = weeklyRaw.activeWeekKey;
        const weekTables = (activeKey && weeklyRaw.weeks?.[activeKey]) || {};
        const todayDayKey = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
        Object.entries(weekTables).forEach(([tblKey, daysObj]) => {
          if (!daysObj || typeof daysObj !== 'object') return;
          const todaySlot = daysObj[todayDayKey]?.waiter ? daysObj[todayDayKey] : Object.values(daysObj).find((s) => s?.waiter);
          if (todaySlot?.waiter) {
            waiterByTable.set(String(tblKey).toUpperCase(), todaySlot.waiter);
          }
        });
      }
      const mapped = !waiterByTable.size
        ? rows
        : rows.map((row) => {
            const syncedWaiter = waiterByTable.get(String(row.id || '').toUpperCase());
            return syncedWaiter ? { ...row, assignedWaiter: syncedWaiter } : row;
          });
      return [...mapped].sort((a, b) => {
        const tA = a.bookingCreatedAt ? new Date(a.bookingCreatedAt).getTime() || 0 : 0;
        const tB = b.bookingCreatedAt ? new Date(b.bookingCreatedAt).getTime() || 0 : 0;
        return tB - tA;
      });
    } catch {
      return rows;
    }
  }, [realBookingsList, tableStatusOverrides, lunarTablesVersion]);

  const tableStats = useMemo(() => {
    return {
      total: tablesList.length,
      available: tablesList.filter((t) => t.status === 'Available').length,
      reserved: tablesList.filter((t) => t.status === 'Reserved').length,
      occupied: tablesList.filter((t) => t.status === 'Occupied').length,
      cleaning: tablesList.filter((t) => t.status === 'Cleaning').length
    };
  }, [tablesList]);

  // Dynamic Time-Wise Booking Summary (active non-cancelled reservations, normalized by date)
  const normalizeSummaryDateKey = (val) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val).trim();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const formatSummaryDateLabel = (isoKey) => {
    if (isoKey === 'All') return 'All Dates';
    const d = new Date(`${isoKey}T00:00:00`);
    if (Number.isNaN(d.getTime())) return isoKey;
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  };

  const summaryAvailableDates = useMemo(() => {
    const dates = new Set();
    realBookingsList.forEach((r) => {
      if ((r.status || '').toLowerCase() === 'cancelled') return;
      const key = normalizeSummaryDateKey(r.normalizedDate || r.date);
      if (key) dates.add(key);
    });
    return ['All', ...Array.from(dates).sort()];
  }, [realBookingsList]);

  const timeSlotSummaryRows = useMemo(() => {
    const normalizeSlot = (val) => {
      const raw = String(val || '').trim().toUpperCase();
      const m = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
      return m ? `${m[1].padStart(2, '0')}:${m[2]} ${m[3]}` : (raw || 'N/A');
    };
    const toMinutes = (slot) => {
      const m = String(slot).match(/^(\d{2}):(\d{2})\s*(AM|PM)$/);
      if (!m) return 9999;
      let hh = parseInt(m[1], 10) % 12;
      if (m[3] === 'PM') hh += 12;
      return hh * 60 + parseInt(m[2], 10);
    };
    const map = new Map();
    realBookingsList.forEach((r) => {
      if ((r.status || '').toLowerCase() === 'cancelled') return;
      const rDateKey = normalizeSummaryDateKey(r.normalizedDate || r.date);
      if (summaryDateFilter !== 'All' && rDateKey !== summaryDateFilter) return;
      const slot = normalizeSlot(r.time);
      const tbl = String(r.tableNo || r.table || 'T01').trim();
      const guestsNum = parseInt(String(r.guests || '2').replace(/\D/g, ''), 10) || 2;
      if (!map.has(slot)) {
        map.set(slot, { timeSlot: slot, tables: new Set(), bookingsCount: 0, totalGuests: 0 });
      }
      const entry = map.get(slot);
      entry.tables.add(tbl);
      entry.bookingsCount += 1;
      entry.totalGuests += guestsNum;
    });
    return Array.from(map.values())
      .map((item) => ({
        timeSlot: item.timeSlot,
        bookedTables: Array.from(item.tables).sort(),
        bookedCount: item.tables.size,
        bookingsCount: item.bookingsCount,
        totalGuests: item.totalGuests
      }))
      .sort((a, b) => toMinutes(a.timeSlot) - toMinutes(b.timeSlot));
  }, [realBookingsList, summaryDateFilter]);

  const summaryFilteredBookings = useMemo(() => {
    const normalizeSlot = (val) => {
      const raw = String(val || '').trim().toUpperCase();
      const m = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
      return m ? `${m[1].padStart(2, '0')}:${m[2]} ${m[3]}` : (raw || 'N/A');
    };
    return realBookingsList.filter((r) => {
      if ((r.status || '').toLowerCase() === 'cancelled') return false;
      const rDateKey = normalizeSummaryDateKey(r.normalizedDate || r.date);
      const rTime = normalizeSlot(r.time);
      if (summaryDateFilter !== 'All' && rDateKey !== summaryDateFilter) return false;
      if (summaryTimeFilter !== 'All' && rTime !== summaryTimeFilter) return false;
      return true;
    });
  }, [realBookingsList, summaryDateFilter, summaryTimeFilter]);

  // Filtered reservations according to Search, Status Filter, and Service Filter
  const filteredReservations = combinedReservations.filter(item => {
    const query = reservationSearch.toLowerCase();
    const matchesSearch = 
      item.customerName.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query) ||
      item.contactNumber.includes(reservationSearch) ||
      (item.service || '').toLowerCase().includes(query);
    const matchesFilter = reservationFilter === 'All' || item.status.toLowerCase() === reservationFilter.toLowerCase();
    const matchesService = reservationServiceFilter === 'All' || item.service === reservationServiceFilter;
    return matchesSearch && matchesFilter && matchesService;
  });

  const totalReservationPages = Math.ceil(filteredReservations.length / reservationsPerPage) || 1;
  const paginatedReservations = filteredReservations.slice(
    (reservationsPage - 1) * reservationsPerPage,
    reservationsPage * reservationsPerPage
  );

  // Booking Status Badge (Exact Pill style with colored dot from Image 1)
  const renderBookingStatusBadge = (status) => {
    switch (status) {
      case '15 min late':
      case 'Late':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FDE8EC] text-[#E11D48] border border-[#FCD2D9] whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-[#E11D48]" />
            15 min late
          </span>
        );
      case 'Confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#DCFCE7] text-[#15803D] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
            Confirmed
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FFEDD5] text-[#C2410C] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C]"></span>
            Pending
          </span>
        );
      case 'Checked-in':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#E0F2FE] text-[#0369A1] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7]"></span>
            Checked-in
          </span>
        );
      case 'Checked-out':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F3E8FF] text-[#7E22CE] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9333EA]"></span>
            Checked-out
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEE2E2] text-[#B91C1C] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
            Cancelled
          </span>
        );
      case 'Completed':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F3E8FF] text-[#7E22CE] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9333EA]"></span>
            {status || 'Completed'}
          </span>
        );
    }
  };

  // Payment Status Badge (Exact Pill style with colored dot from Image 1)
  const renderPaymentStatusBadge = (status) => {
    switch (status) {
      case 'Paid':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#DCFCE7] text-[#15803D] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
            Paid
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEF3C7] text-[#B45309] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]"></span>
            Pending
          </span>
        );
      case 'Collected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#DCFCE7] text-[#15803D] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
            Collected
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEE2E2] text-[#B91C1C] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F4F6] text-[#374151] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9CA3AF]"></span>
            {status || 'Pending'}
          </span>
        );
    }
  };

  // Booking Modal Action Handlers
  const handleModalConfirm = async (id) => {
    const res = await confirmBooking(id, 'Reception');
    if (res && res.ok === false) {
      alert(res.error || 'Unable to confirm reservation.');
      return;
    }
    setCustomReservations(prev => prev.map(r => r.id === id ? { ...r, status: 'Confirmed', qrStatus: 'Active' } : r));
    if (viewBookingDetailsModal && viewBookingDetailsModal.id === id) {
      setViewBookingDetailsModal(prev => ({ ...prev, status: 'Confirmed', qrStatus: 'Active' }));
    }
    alert(`Reservation ${id} has been confirmed!`);
  };

  const handleModalCheckout = async (id) => {
    await updateBooking(id, { status: 'Completed' }, 'Reception');
    setCustomReservations(prev => prev.map(r => r.id === id ? { ...r, status: 'Checked-out' } : r));
    if (viewBookingDetailsModal && viewBookingDetailsModal.id === id) {
      setViewBookingDetailsModal(prev => ({ ...prev, status: 'Checked-out' }));
    }
    alert(`Reservation ${id} has been checked out successfully!`);
  };

  const handleModalCancel = async (id) => {
    await cancelBooking(id, 'Cancelled by Reception', 'Reception');
    setCustomReservations(prev => prev.map(r => r.id === id ? { ...r, status: 'Cancelled', qrStatus: 'Cancelled' } : r));
    if (viewBookingDetailsModal && viewBookingDetailsModal.id === id) {
      setViewBookingDetailsModal(prev => ({ ...prev, status: 'Cancelled', qrStatus: 'Cancelled' }));
    }
    alert(`Reservation ${id} has been cancelled.`);
  };

  const handleModalReschedule = async (id, newDate, newTime, newGuests, newTable) => {
    const res = await rescheduleBooking(
      id,
      {
        date: newDate,
        time: newTime,
        table: newTable || undefined,
        guests: newGuests ? `${newGuests} People` : undefined,
        guestsCount: newGuests ? parseInt(newGuests, 10) : undefined,
        status: 'Rescheduled'
      },
      'Reception'
    );
    if (res && res.ok === false) {
      alert(res.error || 'This table and time slot is already booked.');
      return;
    }
    setCustomReservations(prev => prev.map(r => r.id === id ? { 
      ...r, 
      date: newDate, 
      time: newTime, 
      tableNo: newTable || r.tableNo,
      guests: newGuests ? `${newGuests}` : r.guests,
      status: 'Rescheduled',
      rescheduledBy: 'Reception'
    } : r));
    if (viewBookingDetailsModal && viewBookingDetailsModal.id === id) {
      setViewBookingDetailsModal(prev => ({ 
        ...prev, 
        date: newDate, 
        time: newTime, 
        tableNo: newTable || prev.tableNo,
        guests: newGuests ? `${newGuests}` : prev.guests,
        status: 'Rescheduled',
        rescheduledBy: 'Reception'
      }));
    }
    setRescheduleBookingModal(null);
    alert(`Reservation ${id} successfully rescheduled to ${newDate} at ${newTime}!`);
  };

  const handleModalCheckIn = (booking) => {
    handlePerformCheckIn(booking);
    setCustomReservations(prev => prev.map(r => r.id === booking.id ? { ...r, status: 'Checked-in' } : r));
    if (viewBookingDetailsModal && viewBookingDetailsModal.id === booking.id) {
      setViewBookingDetailsModal(prev => ({ ...prev, status: 'Checked-in' }));
    }
  };

  // Initial Reference Bookings (Matching Image 1 Table Data)
  const initialReservationsList = REFERENCE_RESERVATIONS;

  // Reference Guests List matching Reference Image exactly
  const REFERENCE_GUESTS = [
    {
      id: 'GST-001',
      customerName: 'Amit Sharma',
      phoneNumber: '+91 98765 43210',
      email: 'amit@gmail.com',
      totalVisits: 5,
      lastVisit: '14 Nov 2026',
      guestType: 'Returning',
      tier: 'Gold Connoisseur',
      favoriteTable: 'Table T08 (Window Booth)',
      notes: 'Prefers quiet corner table, always orders Chef Reserve Cabernet.',
      totalSpent: '₹14,200'
    },
    {
      id: 'GST-002',
      customerName: 'Neha Patel',
      phoneNumber: '+91 87654 32109',
      email: 'neha@gmail.com',
      totalVisits: 1,
      lastVisit: '10 Nov 2026',
      guestType: 'New',
      tier: 'Silver Patron',
      favoriteTable: 'Table T01 (Outdoor Terrace)',
      notes: 'First-time diner, interested in tasting menu.',
      totalSpent: '₹3,450'
    },
    {
      id: 'GST-003',
      customerName: 'Rahul Mehta',
      phoneNumber: '+91 76543 21098',
      email: 'rahul@gmail.com',
      totalVisits: 3,
      lastVisit: '12 Nov 2026',
      guestType: 'Returning',
      tier: 'Gold Connoisseur',
      favoriteTable: 'Table T03 (Center Dining)',
      notes: 'Allergic to peanuts, celebrations preferred table.',
      totalSpent: '₹9,800'
    },
    {
      id: 'GST-004',
      customerName: 'Pooja Singh',
      phoneNumber: '+91 65432 10987',
      email: 'pooja@gmail.com',
      totalVisits: 2,
      lastVisit: '08 Nov 2026',
      guestType: 'New',
      tier: 'Silver Patron',
      favoriteTable: 'Table T05 (Private Alcove)',
      notes: 'Vegetarian preferences, likes non-alcoholic wine pairings.',
      totalSpent: '₹5,600'
    },
    {
      id: 'GST-005',
      customerName: 'Siddharth Verma',
      phoneNumber: '+91 54321 09876',
      email: 'sid@gmail.com',
      totalVisits: 6,
      lastVisit: '15 Nov 2026',
      guestType: 'Returning',
      tier: 'Platinum Elite VIP',
      favoriteTable: 'Table T02 (Executive Lounge)',
      notes: 'Frequent VIP guest, preferred sommelier recommendation on arrival.',
      totalSpent: '₹22,900'
    }
  ];

  // Guests Page States (Dynamically synced with all Reservations)
  const guestsList = useMemo(() => {
    const guestMap = new Map();
    const normalizeKey = (r) => {
      const email = String(r.email || '').trim().toLowerCase();
      const phone = String(r.contactNumber || r.phone || '').replace(/\D/g, '').slice(-10);
      const name = String(r.customerName || '').trim().toLowerCase();
      if (name) return `name:${name}`;
      if (phone) return `phone:${phone}`;
      if (email) return `email:${email}`;
      return `id:${r.id}`;
    };

    let autoIdx = 101;
    (combinedReservations || []).forEach((r) => {
      const name = String(r.customerName || '').trim();
      if (!name) return;
      const key = normalizeKey(r);
      const phone = String(r.contactNumber || r.phone || '-').trim();
      const email = String(r.email || `${name.toLowerCase().replace(/\s+/g, '.')}@gmail.com`).trim();
      const numericAmount = parseFloat(String(r.paidAmount ?? r.amount ?? '0').replace(/[^0-9.]/g, '')) || 0;
      const tbl = String(r.tableNo || r.table || 'T01').trim();
      const dining = String(r.diningType || 'Indoor').trim();
      const rDate = String(r.date || '-').trim();
      const rNote = r.specialRequest && r.specialRequest !== 'None' ? r.specialRequest : (r.service || 'Table Reservation');

      if (!guestMap.has(key)) {
        guestMap.set(key, {
          id: `GST-${autoIdx++}`,
          customerName: name,
          phoneNumber: phone,
          email,
          totalVisits: 1,
          lastVisit: rDate,
          guestType: 'New',
          tier: 'Silver Patron',
          favoriteTable: `Table ${tbl} (${dining})`,
          notes: rNote,
          totalSpentNum: numericAmount,
          totalSpent: `₹${numericAmount.toLocaleString()}`
        });
      } else {
        const g = guestMap.get(key);
        g.totalVisits += 1;
        g.guestType = g.totalVisits > 1 ? 'Returning' : 'New';
        g.tier = g.totalVisits >= 5 ? 'Platinum Elite VIP' : g.totalVisits >= 2 ? 'Gold Connoisseur' : 'Silver Patron';
        g.totalSpentNum += numericAmount;
        g.totalSpent = `₹${g.totalSpentNum.toLocaleString()}`;
        if (g.phoneNumber === '-' && phone !== '-') g.phoneNumber = phone;
        if (!g.email && email) g.email = email;
      }
    });

    const liveGuests = Array.from(guestMap.values());
    const liveNames = new Set(liveGuests.map((g) => g.customerName.toLowerCase()));
    const remainingRef = REFERENCE_GUESTS.filter((rg) => !liveNames.has(rg.customerName.toLowerCase()));
    return [...liveGuests, ...remainingRef];
  }, [combinedReservations]);
  const [guestFilter, setGuestFilter] = useState('All');
  const [guestFilterOpen, setGuestFilterOpen] = useState(false);
  const [selectedGuestProfile, setSelectedGuestProfile] = useState(null);
  const [guestPage, setGuestPage] = useState(1);

  // Lock background page scroll while Guest Profile or Reservation modals are open
  const hasOpenModal = Boolean(selectedGuestProfile || newReservationModalOpen || timeSlotSummaryOpen || viewBookingDetailsModal);
  useEffect(() => {
    if (!hasOpenModal) return;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyTop = document.body.style.top;
    const prevBodyWidth = document.body.style.width;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.top = prevBodyTop;
      document.body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, [hasOpenModal]);

  // Filtered Guests according to Search & Type Filter
  const filteredGuests = guestsList.filter(g => {
    const query = guestSearch.toLowerCase();
    const matchesSearch = 
      g.customerName.toLowerCase().includes(query) ||
      g.id.toLowerCase().includes(query) ||
      g.phoneNumber.includes(query) ||
      g.email.toLowerCase().includes(query);
    const matchesFilter = guestFilter === 'All' || g.guestType.toLowerCase() === guestFilter.toLowerCase();
    return matchesSearch && matchesFilter;
  });

  const GUESTS_PER_PAGE = 5;
  const totalGuestPages = Math.max(1, Math.ceil(filteredGuests.length / GUESTS_PER_PAGE));
  const safeGuestPage = Math.min(guestPage, totalGuestPages);
  const paginatedGuests = filteredGuests.slice(
    (safeGuestPage - 1) * GUESTS_PER_PAGE,
    safeGuestPage * GUESTS_PER_PAGE
  );

  // Live Upcoming Arrivals List (Only 3 real requests from active Reservations)
  const upcomingArrivalsList = useMemo(() => {
    return realBookingsList
      .filter((r) => {
        const st = String(r.status || '').toLowerCase();
        return st === 'confirmed' || st === 'rescheduled' || st === 'pending';
      })
      .slice(0, 3)
      .map((r) => ({
        name: r.customerName,
        time: r.time || '07:30 PM',
        guests: String(r.guests || '2').replace(/\D/g, '') || '2',
        area: r.diningType || 'Indoor',
        status: String(r.status || '').toLowerCase() === 'pending' ? 'Pending' : 'On Time'
      }));
  }, [realBookingsList]);

  // Live Dashboard KPI Metrics (Real DB data only)
  const dashboardStats = useMemo(() => {
    const active = realBookingsList.filter(
      (r) => String(r.status || '').toLowerCase() !== 'cancelled'
    );
    const todayIso = new Date().toISOString().slice(0, 10);
    const todayLocal = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const todayCount = active.filter((r) => {
      const k = normalizeSummaryDateKey(r.normalizedDate || r.date);
      return k === todayLocal || k === todayIso;
    }).length;
    const upcoming = active.filter((r) => {
      const st = String(r.status || '').toLowerCase();
      return st === 'confirmed' || st === 'rescheduled' || st === 'pending';
    });
    const checkedIn = active.filter((r) => String(r.status || '').toLowerCase() === 'checked-in');
    const pendingPay = active.filter((r) => String(r.paymentStatus || '').toLowerCase() === 'pending');
    return {
      todaysBookings: todayCount,
      upcomingArrivals: upcoming.length,
      checkedInGuests: checkedIn.length,
      availableTables: tableStats.available,
      occupiedTables: tableStats.occupied,
      pendingPayments: pendingPay.length
    };
  }, [realBookingsList, tableStats]);

  // Live Reservations Tab Top KPI Stats (Real DB data only)
  const reservationStats = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const normalizeD = (val) => {
      if (!val) return '';
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const todayLocal = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const total = realBookingsList.length;
    const today = realBookingsList.filter((r) => {
      const st = String(r.status || '').toLowerCase();
      if (st === 'cancelled') return false;
      const d = normalizeD(r.normalizedDate || r.date);
      return d === todayLocal || d === todayIso;
    }).length;
    const upcoming = realBookingsList.filter((r) => {
      const st = String(r.status || '').toLowerCase();
      return st === 'confirmed' || st === 'rescheduled' || st === 'pending';
    }).length;
    const completed = realBookingsList.filter((r) => {
      const st = String(r.status || '').toLowerCase();
      return st === 'completed' || st === 'checked-out';
    }).length;
    return { total, today, upcoming, completed };
  }, [realBookingsList]);

  // Live Guests Tab Top KPI Stats (Real DB data only)
  const guestStats = useMemo(() => {
    const countsByName = new Map();
    realBookingsList.forEach((r) => {
      const name = String(r.customerName || '').trim().toLowerCase();
      if (!name) return;
      countsByName.set(name, (countsByName.get(name) || 0) + 1);
    });
    const totalGuests = countsByName.size;
    let newCustomers = 0;
    let returningCustomers = 0;
    countsByName.forEach((cnt) => {
      if (cnt > 1) returningCustomers += 1;
      else newCustomers += 1;
    });
    return {
      totalGuests,
      newCustomers,
      returningCustomers,
      todaysArrivals: reservationStats.today
    };
  }, [realBookingsList, reservationStats.today]);

  // Navigation Links (Matching Image 1 Sidebar items)
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'reservations', label: 'Reservations', icon: Calendar },
    { id: 'guests', label: 'Guests', icon: Users },
    { id: 'tables', label: 'Tables', icon: TableWithChairsIcon },
    { id: 'profile', label: 'My Profile', icon: User }
  ];

  // Check-In Actions
  const handlePerformCheckIn = (booking) => {
    const assignedTable = booking.table || booking.tableNo?.replace(/^Table\s*/i, '') || selectedTableNumber || 'T01';
    startTableSession({
      tableNumber: assignedTable,
      guestName: booking.customerName,
      guestPhone: booking.contactNumber,
      partySize: parseInt(booking.guests) || 2,
      reservationId: booking.id,
      advancePaid: booking.advancePaid || 50
    });
    setVerifiedBooking(null);
    setQrInputCode('');
  };

  const handleCreateReservation = (e) => {
    e.preventDefault();
    addBooking(resForm);
    setNewReservationModal(false);
    setResForm({
      customerName: '', contactNumber: '', location: 'Manhattan Flagship (Downtown 5th Ave)',
      date: new Date().toISOString().split('T')[0], time: '07:30 PM', guests: '4 People', specialRequests: ''
    });
    alert("New reservation logged and QR Voucher created.");
  };

  const handleAddWaitGuest = (e) => {
    e.preventDefault();
    addWaitingGuest(waitForm);
    setNewWaitModal(false);
    setWaitForm({ name: '', phone: '', guests: '2 People', waitTime: '15 mins', notes: '' });
  };

  return (
    <div style={{ fontFamily: "'Hanken Grotesk', sans-serif" }} className="min-h-screen bg-[#FFF1F2] flex font-hanken text-[#2D2528] selection:bg-[#AC1F3D] selection:text-white">
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ========================================================
          SIDEBAR: ROYAL VELVET DAMSON / CABERNET WINE (EXACT IMAGE 1 DESIGN)
          High-end UI/UX Designer Palette: #AC1F3D - #8F1533 with Wave Curve & Gold Accents
         ======================================================== */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-gradient-to-b from-[#AC1F3D] via-[#A01D38] to-[#88142D] text-white flex flex-col justify-between transition-transform duration-300 shadow-2xl lg:translate-x-0 border-r border-[#88142D] overflow-hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="relative z-10 px-5 pt-7 pb-2">
          
          {/* Brand Header: Centered Botanical Leaf Emblem + Aura Dining + RECEPTION PORTAL (Exact Match to Reference Image 1) */}
          <div 
            className="flex flex-col items-center text-center cursor-pointer group select-none"
            onClick={() => {
              setActiveTab('dashboard');
              setSidebarOpen(false);
            }}
          >
            {/* Elegant Reception Desk Concierge Bell in Luxury Champagne Gold */}
            <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center mb-2 shadow-xs transition-transform group-hover:scale-110">
              <ConciergeBell className="w-5 h-5 text-[#E5C388] stroke-[2]" />
            </div>
            
            <h1 className="font-serif text-[22px] font-bold text-white tracking-wide leading-tight">
              Aura Dining
            </h1>
            <p className="text-[10px] uppercase font-semibold tracking-[0.25em] text-white/90 mt-1">
              RECEPTION PORTAL
            </p>
          </div>

          {/* Thin Divider under Brand Header */}
          <div className="border-t border-white/20 mt-4 mb-4 w-full" />

          {/* Navigation Items (Sleek, refined proportions matching reference) */}
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-[14.5px] transition-all text-left cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-white via-white to-[#FCE8EB] text-[#8F1533] font-bold shadow-md shadow-black/10'
                      : 'text-white/95 hover:bg-white/10 hover:text-white font-medium'
                  }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-[#8F1533]' : 'text-white'}`} />
                  <span className="tracking-wide">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Thin Divider & Logout Button (Exact Match to Reference Image 1) */}
        <div className="relative z-10 px-5 pb-6 pt-0">
          <div className="border-t border-white/20 mb-3.5 w-full" />
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-[15px] font-semibold text-white hover:bg-white/10 transition-colors text-left cursor-pointer"
          >
            <LogOut className="w-5 h-5 shrink-0 text-white" />
            <span className="tracking-wide font-bold">Logout</span>
          </button>
        </div>

        {/* Organic Flowing Silk Wave Effect (Exact Match to User Reference Image 1 & Image 4) */}
        {/* Positioned gracefully between My Profile and Bottom Divider, rising from left to right */}
        <div 
          className="absolute left-0 right-0 pointer-events-none select-none z-0 overflow-hidden"
          style={{ bottom: '70px', height: '180px' }}
        >
          {/* Exact Wave Raster Layer from User Image 4 */}
          <img 
            src="/sidebar-wave-exact.png" 
            alt="Sidebar silk wave" 
            className="w-full h-full object-cover object-left-bottom opacity-95" 
          />
          {/* Subtle Accent Glow Overlay */}
          <svg viewBox="0 0 260 180" className="absolute inset-0 w-full h-full" fill="none" preserveAspectRatio="none">
            <defs>
              <linearGradient id="waveTopRibbonExact" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#D94B68" stopOpacity="0.35" />
                <stop offset="50%" stopColor="#F8A2B6" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#FBAEB8" stopOpacity="0.55" />
              </linearGradient>
            </defs>
            {/* Soft highlight curve along the crest */}
            <path
              d="M 0,140 C 40,135 110,105 185,60 C 220,40 245,36 260,34"
              stroke="#FFF0F3"
              strokeWidth="1.2"
              strokeOpacity="0.35"
            />
          </svg>
        </div>
      </aside>

      {/* ========================================================
          MAIN CONTENT AREA
         ======================================================== */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0 w-full overflow-x-hidden">
        
        {/* TOP HEADER: CRISP LUXURY WHITE NAVBAR (FIXED ON SCROLL) */}
        <header className="bg-white border-b border-[#FAE0E1] px-3.5 sm:px-8 py-2.5 sm:py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-2 fixed top-0 right-0 left-0 lg:left-64 z-30 shadow-2xs">
          
          {/* Left Greeting */}
          <div className="order-1 flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 sm:p-2 rounded-xl bg-white border border-[#FAE0E1] text-[#2D2528] shadow-xs cursor-pointer hover:bg-[#F0EDE8] transition-colors shrink-0"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="font-hanken text-base sm:text-2xl font-bold tracking-tight text-[#8F1533] truncate">
                {activeTab === 'reservations' 
                  ? 'Reservations' 
                  : activeTab === 'guests'
                  ? 'Guests'
                  : activeTab === 'tables'
                  ? 'Tables'
                  : 'Welcome Riya!'}
              </h2>
              <p className="hidden sm:block text-xs text-[#7A6E71] mt-0.5 truncate">
                {activeTab === 'reservations' 
                  ? 'Manage all reservations and bookings' 
                  : activeTab === 'guests'
                  ? 'Manage your guests and view their details.'
                  : activeTab === 'tables'
                  ? 'Manage table status and allocate tables to guests.'
                  : "Here's what's happening at Aura Dining today."}
              </p>
            </div>
          </div>

          {/* Date Pill & Live Clock Pill */}
          <div className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pt-1.5 sm:pt-0 border-t border-[#FAE0E1]/70 sm:border-t-0 shrink-0">
            
            {/* 1. Date Range Filter Pill & Popup (matching Kitchen Portal) */}
            <TopbarDateFilter
              onOpen={() => {
                setNotificationsOpen(false);
                setProfileDropdownOpen(false);
              }}
            />

            {/* Live Real-Time Clock Pill */}
            <LiveClockPill iconClassName="text-[#D94B68]" borderClassName="border-[#FAE0E1]" />
          </div>

          {/* Notification Bell & User Profile Pill */}
          <div className="order-2 sm:order-3 flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Real-Time Notification Bell with Redirect */}
            <PortalNotificationBell
              role="receptionist"
              title="Front Desk Notifications"
              accentColor="#D94B68"
              badgeBgClass="bg-red-600"
              buttonClassName="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#FAE0E1] text-[#2D2528] hover:bg-[#F0EDE8]"
              onOpen={() => setProfileDropdownOpen(false)}
              onNavigate={(tab) => {
                if (tab) setActiveTab(tab);
              }}
            />

            {/* 3. Profile Pill with Avatar, Name, Role & Dropdown */}
            <div className="relative" ref={profileRef}>
              <div 
                onClick={() => setProfileDropdownOpen(prev => !prev)}
                className="bg-white border border-[#FAE0E1] shadow-xs p-0.5 sm:pl-1.5 sm:pr-3 sm:py-1 rounded-full flex items-center gap-2 cursor-pointer hover:bg-[#F0EDE8] transition-colors focus:outline-hidden select-none"
                aria-expanded={profileDropdownOpen}
                aria-haspopup="true"
                title="Profile Menu"
              >
                <img
                  src={receptionistProfile.avatar}
                  alt={receptionistProfile.name}
                  className="w-7 h-7 rounded-full object-cover border border-[#FAE0E1]"
                />
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-[#2D2528] leading-tight">
                    {receptionistProfile.name}
                  </p>
                  <p className="text-[10px] text-[#7A6E71] leading-none">
                    {receptionistProfile.role}
                  </p>
                </div>
                <ChevronDown className={`hidden sm:block w-3.5 h-3.5 text-[#7A6E71] ml-1 transition-transform duration-200 ${profileDropdownOpen ? 'rotate-180' : ''}`} />
              </div>

              {/* Profile Dropdown Menu */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl border border-[#FAE0E1] shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3.5 py-2 border-b border-[#FAE0E1] flex items-center gap-2.5">
                    <img
                      src={receptionistProfile.avatar}
                      alt={receptionistProfile.name}
                      className="w-8 h-8 rounded-full object-cover border border-[#FAE0E1] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#2D2528] truncate leading-tight">
                        {receptionistProfile.name}
                      </p>
                      <p className="text-[10px] text-[#7A6E71] truncate">
                        {receptionistProfile.desk}
                      </p>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('profile');
                        setProfileDropdownOpen(false);
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 text-xs text-[#2D2528] hover:bg-[#FAE0E1] hover:text-[#AC1F3D] font-semibold transition-colors text-left cursor-pointer group"
                    >
                      <User className="w-4 h-4 text-[#7A6E71] group-hover:text-[#AC1F3D] transition-colors" />
                      <span>My Profile</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        handleLogout();
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 text-xs text-red-600 hover:bg-red-50 font-semibold transition-colors text-left cursor-pointer group"
                    >
                      <LogOut className="w-4 h-4 text-red-600 group-hover:scale-105 transition-transform" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* ========================================================
            TAB CONTENT: DASHBOARD (EXACT IMAGE 1 REFERENCE DESIGN)
           ======================================================== */}
        <main className="px-4 sm:px-6 lg:px-8 pt-[124px] sm:pt-[88px] pb-10 flex-1 w-full min-w-0 space-y-5">
          
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* ----------------------------------------------------
                  1. TOP METRIC STAT CARDS (6 CARDS ACROSS IN A SINGLE ROW)
                 ---------------------------------------------------- */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-3.5">
                
                {/* Stat 1: Today's Bookings */}
                <div className="bg-white border border-[#FAE0E1] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none">
                  <div className="w-8 h-8 rounded-xl bg-[#FAE0E1] flex items-center justify-center text-[#D94B68] shrink-0">
                    <Calendar className="w-4 h-4 text-[#D94B68]" />
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#8F1533] leading-none">{dashboardStats.todaysBookings}</p>
                    <p className="text-[11px] text-[#7A6E71] font-medium mt-1 leading-tight">Today's Bookings</p>
                  </div>
                </div>

                {/* Stat 2: Upcoming Arrivals */}
                <div className="bg-white border border-[#FAE0E1] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none">
                  <div className="w-8 h-8 rounded-xl bg-[#FAE0E1] flex items-center justify-center text-[#D94B68] shrink-0">
                    <Users className="w-4 h-4 text-[#D94B68]" />
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#8F1533] leading-none">{dashboardStats.upcomingArrivals}</p>
                    <p className="text-[11px] text-[#7A6E71] font-medium mt-1 leading-tight">Upcoming Arrivals</p>
                  </div>
                </div>

                {/* Stat 3: Checked-in Guests */}
                <div className="bg-white border border-[#FAE0E1] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none">
                  <div className="w-8 h-8 rounded-xl bg-[#FAE0E1] flex items-center justify-center text-[#D94B68] shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-[#D94B68]" />
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#8F1533] leading-none">{dashboardStats.checkedInGuests}</p>
                    <p className="text-[11px] text-[#7A6E71] font-medium mt-1 leading-tight">Checked-in Guests</p>
                  </div>
                </div>

                {/* Stat 4: Available Tables */}
                <div className="bg-white border border-[#FAE0E1] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none">
                  <div className="w-8 h-8 rounded-xl bg-[#FAE0E1] flex items-center justify-center text-[#D94B68] shrink-0">
                    <TableWithChairsIcon className="w-4 h-4 text-[#D94B68]" />
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#8F1533] leading-none">{dashboardStats.availableTables}</p>
                    <p className="text-[11px] text-[#7A6E71] font-medium mt-1 leading-tight">Available Tables</p>
                  </div>
                </div>

                {/* Stat 5: Occupied Tables */}
                <div className="bg-white border border-[#FAE0E1] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none">
                  <div className="w-8 h-8 rounded-xl bg-[#FAE0E1] flex items-center justify-center text-[#D94B68] shrink-0">
                    <ArmchairIcon className="w-4 h-4 text-[#D94B68]" />
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#8F1533] leading-none">{dashboardStats.occupiedTables}</p>
                    <p className="text-[11px] text-[#7A6E71] font-medium mt-1 leading-tight">Occupied Tables</p>
                  </div>
                </div>

                {/* Stat 6: Pending Payments */}
                <div className="bg-white border border-[#FAE0E1] rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none">
                  <div className="w-8 h-8 rounded-xl bg-[#FAE0E1] flex items-center justify-center text-[#D94B68] shrink-0">
                    <WalletIcon className="w-4 h-4 text-[#D94B68]" />
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#8F1533] leading-none">{dashboardStats.pendingPayments}</p>
                    <p className="text-[11px] text-[#7A6E71] font-medium mt-1 leading-tight">Pending Payments</p>
                  </div>
                </div>

              </div>

              {/* ----------------------------------------------------
                  2. TODAY'S RESERVATIONS TABLE CARD (IMAGE 1 EXACT DESIGN)
                 ---------------------------------------------------- */}
              <div className="bg-white rounded-2xl border border-[#FAE0E1] shadow-xs overflow-hidden">
                
                {/* Burgundy Banner Header: Today's Reservations */}
                <div className="bg-[#AC1F3D] text-white px-5 sm:px-6 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-5 h-5 text-white shrink-0" />
                    <h2 className="font-hanken text-base sm:text-lg font-bold tracking-wide">
                      Today's Reservations
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('reservations')}
                    className="text-xs font-semibold text-white/90 hover:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors group"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3.5 h-3.5 text-white/90 transition-transform group-hover:translate-x-0.5 shrink-0" />
                  </button>
                </div>

                {/* Table Content (Exact 12 columns with comfortable readable text, smooth scroll, and no clipping) */}
                <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-[#E8A5B2] hover:scrollbar-thumb-[#AC1F3D] scrollbar-track-[#FAF0F2] pb-2">
                  <table className="w-full text-left text-[11px] sm:text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#FAE0E1]/50 border-b border-[#FAE0E1] text-[#8F1533] font-bold text-[11px] sm:text-xs">
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Booking ID</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Customer Name</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Contact Number</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Booking Date</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Booking Time</th>
                        <th className="py-2.5 px-1.5 text-center whitespace-nowrap">No. of Guests</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Dining Type</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Table Number</th>
                        <th className="py-2.5 px-1.5 sm:px-2 text-left whitespace-nowrap">Booking Status</th>
                        <th className="py-2.5 px-1.5 sm:px-2 text-left whitespace-nowrap">Payment Method</th>
                        <th className="py-2.5 px-1.5 sm:px-2 text-left whitespace-nowrap">Payment Status</th>
                        <th className="py-2.5 pl-1.5 pr-2.5 text-center whitespace-nowrap">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FAE0E1] text-[11px] sm:text-xs">
                      {customReservations.slice(0, 5).map((item) => (
                        <tr key={item.id} className="hover:bg-[#FAE0E1]/20 transition-colors">
                          <td className="py-2.5 px-1.5 sm:px-2 font-semibold text-[#2D2528] whitespace-nowrap">{item.id}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 font-semibold text-[#2D2528] max-w-[150px] truncate" title={item.customerName}>{item.customerName}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-[#4A4545] whitespace-nowrap">{item.contactNumber}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-[#4A4545] whitespace-nowrap">{item.date}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-[#4A4545] whitespace-nowrap">{item.time}</td>
                          <td className="py-2.5 px-1.5 text-center text-[#2D2528] font-semibold whitespace-nowrap">{item.guests}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-[#4A4545] whitespace-nowrap">{item.diningType}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 font-semibold text-[#2D2528] whitespace-nowrap">{item.tableNo}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-left whitespace-nowrap">{renderBookingStatusBadge(item.status)}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-left text-[#4A4545] whitespace-nowrap">{item.paymentMethod}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-left whitespace-nowrap">{renderPaymentStatusBadge(item.paymentStatus)}</td>
                          <td className="py-2.5 pl-1.5 pr-2.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center">
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.status === '15 min late') {
                                    setRescheduleBookingModal(item);
                                  } else {
                                    setViewBookingDetailsModal(item);
                                  }
                                }}
                                className={`px-2 h-6 inline-flex items-center justify-center gap-1 rounded-full border text-[11px] font-semibold transition-all cursor-pointer shadow-2xs whitespace-nowrap ${
                                  item.status === '15 min late'
                                    ? 'border-[#E11D48] text-[#E11D48] hover:bg-[#E11D48] hover:text-white bg-[#FDE8EC]/50 text-[10.5px]'
                                    : 'border-[#D94B68]/60 hover:border-[#AC1F3D] hover:bg-[#AC1F3D] hover:text-white text-[#AC1F3D]'
                                }`}
                              >
                                <span>{item.status === '15 min late' ? 'Reschedule' : 'View'}</span>
                                <ChevronDown className="w-3 h-3 shrink-0" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ----------------------------------------------------
                  3. BOTTOM SECTION: TABLE AVAILABILITY (LEFT, ~60%) + UPCOMING ARRIVALS (RIGHT, ~40%)
                 ---------------------------------------------------- */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                
                {/* Left Card: Table Availability (col-span-7) */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-[#FAE0E1] shadow-xs overflow-hidden flex flex-col justify-between">
                  <div>
                    {/* Burgundy Header Banner */}
                    <div className="bg-[#AC1F3D] text-white px-5 py-2.5 flex items-center gap-2.5">
                      <HeaderTableIcon className="w-4 h-4 text-white shrink-0" />
                      <h3 className="font-hanken text-base font-bold tracking-wide">
                        Table Availability
                      </h3>
                    </div>

                    {/* 5 Columns with Pastel Circle Badges and Vertical Dividers */}
                    <div className="grid grid-cols-5 divide-x divide-[#FAE0E1] py-5 sm:py-6 px-1 sm:px-2 bg-white">
                      
                      {/* 1. Total Tables */}
                      <div className="flex flex-col items-center justify-center text-center px-1 sm:px-2">
                        <div className="w-12 h-12 rounded-full bg-[#F0EDEC] flex items-center justify-center mx-auto mb-2">
                          <CircleTableIcon color="#4A4545" className="w-5 h-5 shrink-0" />
                        </div>
                        <p className="text-[11px] sm:text-xs font-semibold text-[#4A3E3D] leading-tight">Total Tables</p>
                        <p className="font-hanken text-2xl sm:text-3xl font-bold text-[#8F1533] mt-1.5 leading-none">{tableStats.total}</p>
                      </div>

                      {/* 2. Available Tables */}
                      <div className="flex flex-col items-center justify-center text-center px-1 sm:px-2">
                        <div className="w-12 h-12 rounded-full bg-[#E8F5EE] flex items-center justify-center mx-auto mb-2">
                          <CircleChairIcon color="#16A34A" className="w-5 h-5 shrink-0" />
                        </div>
                        <p className="text-[11px] sm:text-xs font-semibold text-[#4A3E3D] leading-tight">Available Tables</p>
                        <p className="font-hanken text-2xl sm:text-3xl font-bold text-[#166534] mt-1.5 leading-none">{tableStats.available}</p>
                      </div>

                      {/* 3. Reserved Tables */}
                      <div className="flex flex-col items-center justify-center text-center px-1 sm:px-2">
                        <div className="w-12 h-12 rounded-full bg-[#FEF0E4] flex items-center justify-center mx-auto mb-2">
                          <CircleChairIcon color="#EA580C" className="w-5 h-5 shrink-0" />
                        </div>
                        <p className="text-[11px] sm:text-xs font-semibold text-[#4A3E3D] leading-tight">Reserved Tables</p>
                        <p className="font-hanken text-2xl sm:text-3xl font-bold text-[#8F1533] mt-1.5 leading-none">{tableStats.reserved}</p>
                      </div>

                      {/* 4. Occupied Tables */}
                      <div className="flex flex-col items-center justify-center text-center px-1 sm:px-2">
                        <div className="w-12 h-12 rounded-full bg-[#FDE8EC] flex items-center justify-center mx-auto mb-2">
                          <CircleChairIcon color="#E11D48" className="w-5 h-5 shrink-0" />
                        </div>
                        <p className="text-[11px] sm:text-xs font-semibold text-[#4A3E3D] leading-tight">Occupied Tables</p>
                        <p className="font-hanken text-2xl sm:text-3xl font-bold text-[#8F1533] mt-1.5 leading-none">{tableStats.occupied}</p>
                      </div>

                      {/* 5. Cleaning Tables */}
                      <div className="flex flex-col items-center justify-center text-center px-1 sm:px-2">
                        <div className="w-12 h-12 rounded-full bg-[#F3EBFD] flex items-center justify-center mx-auto mb-2">
                          <CircleSprayIcon color="#9333EA" className="w-5 h-5 shrink-0" />
                        </div>
                        <p className="text-[11px] sm:text-xs font-semibold text-[#4A3E3D] leading-tight">Cleaning Tables</p>
                        <p className="font-hanken text-2xl sm:text-3xl font-bold text-[#8F1533] mt-1.5 leading-none">{tableStats.cleaning}</p>
                      </div>

                    </div>
                  </div>
                </div>

                {/* Right Card: Upcoming Arrivals (col-span-5) */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-[#FAE0E1] shadow-xs overflow-hidden flex flex-col justify-between">
                  <div>
                    {/* Burgundy Header Banner */}
                    <div className="bg-[#AC1F3D] text-white px-5 py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-white shrink-0" />
                        <h3 className="font-hanken text-base font-bold tracking-wide">
                          Upcoming Arrivals
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('reservations')}
                        className="text-xs font-semibold text-white/90 hover:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors group"
                      >
                        <span>View All</span>
                        <ArrowRight className="w-3.5 h-3.5 text-white/90 transition-transform group-hover:translate-x-0.5 shrink-0" />
                      </button>
                    </div>

                    {/* Table (Exact 4 Columns matching Reference: Customer Name, Booking Time, Guests, Status) */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[11px] sm:text-xs">
                        <thead>
                          <tr className="bg-[#FAE0E1]/50 border-b border-[#FAE0E1] text-[#8F1533] font-bold">
                            <th className="py-2.5 px-4 font-bold">Customer Name</th>
                            <th className="py-2.5 px-3 font-bold text-center">Booking Time</th>
                            <th className="py-2.5 px-3 font-bold text-center">Guests</th>
                            <th className="py-2.5 px-3 font-bold text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#FAE0E1]">
                          {upcomingArrivalsList.map((item, idx) => (
                            <tr key={idx} className="hover:bg-[#FAE0E1]/20 transition-colors">
                              <td className="py-2.5 px-4 font-semibold text-[#2D2528]">{item.name}</td>
                              <td className="py-2.5 px-3 text-center font-medium text-[#2D2528]">{item.time}</td>
                              <td className="py-2.5 px-3 text-center font-bold text-[#2D2528]">{item.guests}</td>
                              <td className="py-2.5 px-3 text-center">
                                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold bg-[#EDF7F1] text-[#1E7E4E] border border-[#C6EAD4]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#1E7E4E]"></span>
                                  On Time
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ========================================================
              TAB: RESERVATIONS (EXACT MATCH TO REFERENCE IMAGE 1)
             ======================================================== */}
          {activeTab === 'reservations' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              
              {/* ----------------------------------------------------
                  ROW 1: 4 LARGE KPI METRIC CARDS
                 ---------------------------------------------------- */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 w-full min-w-0">
                
                {/* 1. Total Reservations (125) */}
                <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#8F1533] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Calendar className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#5A5052] truncate">Total Reservations</p>
                    <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight mt-0.5">{reservationStats.total}</p>
                  </div>
                </div>

                {/* 2. Today's Reservations */}
                <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#8F1533] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#5A5052] truncate">Today's Reservations</p>
                    <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight mt-0.5">{reservationStats.today}</p>
                  </div>
                </div>

                {/* 3. Upcoming Reservations */}
                <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#8F1533] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Clock className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#5A5052] truncate">Upcoming Reservations</p>
                    <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight mt-0.5">{reservationStats.upcoming}</p>
                  </div>
                </div>

                {/* 4. Completed Reservations */}
                <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#D1F2D9] text-[#16A34A] flex items-center justify-center shrink-0 shadow-xs">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#5A5052] truncate">Completed Reservations</p>
                    <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight mt-0.5">{reservationStats.completed}</p>
                  </div>
                </div>

              </div>

              {/* ----------------------------------------------------
                  ROW 2: STATUS FILTER PILLS (EXACT MATCH TO REFERENCE IMAGE 5)
                 ---------------------------------------------------- */}
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none w-full min-w-0">
                {[
                  { id: 'All', label: 'All Reservations' },
                  { id: 'Confirmed', label: 'Confirmed' },
                  { id: 'Pending', label: 'Pending' },
                  { id: 'Checked-in', label: 'Checked-in' },
                  { id: 'Cancelled', label: 'Cancelled' }
                ].map((item) => {
                  const isActive = reservationFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setReservationFilter(item.id);
                        setReservationsPage(1);
                      }}
                      className={`px-5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#541525] text-white shadow-xs'
                          : 'bg-white border border-[#EBE3DE] text-[#635558] hover:bg-[#FAF6F2] hover:text-[#541525]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* ----------------------------------------------------
                  TABLE SECTION: ALL RESERVATIONS
                 ---------------------------------------------------- */}
              <div className="bg-white rounded-2xl border border-[#FAE0E1] shadow-xs w-full min-w-0 relative">
                
                {/* TOP HEADER BAR: SOLID DEEP BURGUNDY / MAROON */}
                <div className="bg-[#AC1F3D] rounded-t-2xl px-5 sm:px-6 py-3.5 flex flex-col md:flex-row justify-between items-center gap-3 relative z-20">
                  <div className="flex items-center gap-2.5 text-white self-start md:self-auto">
                    <Calendar className="w-5 h-5 text-white" />
                    <h3 className="font-hanken text-lg font-bold text-white tracking-wide">All Reservations</h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full md:w-auto justify-end">
                    {/* Search Input */}
                    <div className="relative flex-1 min-w-[200px] md:w-72">
                      <Search className="w-4 h-4 text-[#7A6E71] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search by Customer Name or Booking ID"
                        value={reservationSearch}
                        onChange={(e) => {
                          setReservationSearch(e.target.value);
                          setReservationsPage(1);
                        }}
                        className="w-full bg-white text-[#2D2528] rounded-full pl-9 pr-4 py-2 text-xs border-0 placeholder-[#8C8285] focus:outline-none focus:ring-2 focus:ring-[#D94B68] shadow-inner"
                      />
                    </div>

                    {/* Service Filter Button & Dropdown (placed right after search bar) */}
                    <div className="relative" ref={serviceFilterRef}>
                      <button
                        type="button"
                        onClick={() => {
                          setReservationServiceFilterOpen(!reservationServiceFilterOpen);
                          setReservationFilterOpen(false);
                        }}
                        className={`rounded-full border text-xs font-medium px-4 py-2 flex items-center gap-1.5 transition-colors cursor-pointer select-none whitespace-nowrap ${
                          reservationServiceFilter !== 'All'
                            ? 'bg-white text-[#AC1F3D] border-white font-bold shadow-xs'
                            : 'border-white/30 bg-transparent hover:bg-white/10 text-white'
                        }`}
                      >
                        <span>{reservationServiceFilter === 'All' ? 'Service' : reservationServiceFilter}</span>
                        <ChevronDown className={`w-3.5 h-3.5 ${reservationServiceFilter !== 'All' ? 'text-[#AC1F3D]' : 'text-white'}`} />
                      </button>

                      {reservationServiceFilterOpen && (
                        <div className="absolute right-0 mt-2 w-52 max-h-64 overflow-y-auto bg-white rounded-2xl border border-[#FAE0E1] shadow-2xl py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                          {['All', ...RESERVATION_SERVICE_OPTIONS].map((srv) => (
                            <button
                              key={srv}
                              type="button"
                              onClick={() => {
                                setReservationServiceFilter(srv);
                                setReservationServiceFilterOpen(false);
                                setReservationsPage(1);
                              }}
                              className={`w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-[#FAE0E1]/30 hover:text-[#8F1533] font-medium transition-colors cursor-pointer ${
                                reservationServiceFilter === srv ? 'text-[#8F1533] font-bold bg-[#FAE0E1]/30' : 'text-[#2D2528]'
                              }`}
                            >
                              <span>{srv === 'All' ? 'All Services' : srv}</span>
                              {reservationServiceFilter === srv && <Check className="w-3.5 h-3.5 text-[#8F1533]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Time Slot Summary Button */}
                    <button
                      type="button"
                      onClick={() => setTimeSlotSummaryOpen(true)}
                      className="rounded-full border border-white/30 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-2 flex items-center gap-1.5 transition-all cursor-pointer select-none shrink-0"
                    >
                      <Clock className="w-3.5 h-3.5 text-white" />
                      <span>Time Slots</span>
                    </button>

                    {/* New Reservation Button */}
                    <button
                      type="button"
                      onClick={() => {
                        const nextId = generateReservationId(customReservations);
                        setNewReservationForm(prev => ({
                          ...prev,
                          id: nextId
                        }));
                        setNewReservationModalOpen(true);
                      }}
                      className="rounded-full bg-white text-[#AC1F3D] hover:bg-[#FAF4F0] text-xs font-bold px-4 py-2 flex items-center gap-1.5 transition-all cursor-pointer select-none shadow-xs shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#AC1F3D] stroke-[2.5]" />
                      <span>New Reservation</span>
                    </button>

                    {/* Filter Button & Dropdown */}
                    <div className="relative" ref={filterRef}>
                      <button
                        type="button"
                        onClick={() => {
                          setReservationFilterOpen(!reservationFilterOpen);
                          setReservationServiceFilterOpen(false);
                        }}
                        className="rounded-full border border-white/30 bg-transparent hover:bg-white/10 text-white text-xs font-medium px-4 py-2 flex items-center gap-1.5 transition-colors cursor-pointer select-none"
                      >
                        <Filter className="w-3.5 h-3.5 text-white" />
                        <span>{reservationFilter === 'All' ? 'Filter' : reservationFilter}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-white" />
                      </button>

                      {reservationFilterOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl border border-[#FAE0E1] shadow-2xl py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                          {['All', 'Confirmed', 'Pending', 'Checked-in', 'Completed', 'Cancelled'].map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => {
                                setReservationFilter(status);
                                setReservationFilterOpen(false);
                              }}
                              className={`w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-[#FAE0E1]/30 hover:text-[#8F1533] font-medium transition-colors ${
                                reservationFilter === status ? 'text-[#8F1533] font-bold bg-[#FAE0E1]/30' : 'text-[#2D2528]'
                              }`}
                            >
                              <span>{status === 'All' ? 'All Statuses' : status}</span>
                              {reservationFilter === status && <Check className="w-3.5 h-3.5 text-[#8F1533]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* TABLE OF RESERVATIONS (11 COLUMNS WITH SERVICE DROPDOWN) */}
                <div className="overflow-x-auto rounded-b-2xl min-h-[300px] scrollbar-thin scrollbar-thumb-[#E8A5B2] hover:scrollbar-thumb-[#AC1F3D] scrollbar-track-[#FAF0F2] pb-2">
                  <table className="w-full text-left border-collapse text-[11px] sm:text-xs">
                    <thead>
                      <tr className="bg-[#FAE0E1]/50 border-b border-[#FAE0E1] text-[#8F1533] font-bold text-[11px] sm:text-xs">
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Booking ID</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Customer Name</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Booking Date</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Booking Time</th>
                        <th className="py-2.5 px-1.5 text-center whitespace-nowrap">No. of Guests</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Dining Type</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Service</th>
                        <th className="py-2.5 px-1.5 sm:px-2 whitespace-nowrap">Table Number</th>
                        <th className="py-2.5 px-1.5 sm:px-2 text-left whitespace-nowrap">Booking Status</th>
                        <th className="py-2.5 px-1.5 sm:px-2 text-left whitespace-nowrap">Payment Status</th>
                        <th className="py-2.5 pl-1.5 pr-2.5 text-center whitespace-nowrap">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FAE0E1] text-[11px] sm:text-xs">
                      {filteredReservations.length === 0 ? (
                        <tr>
                          <td colSpan="11" className="py-16 text-center text-[#7A6E71] font-medium text-xs sm:text-sm">
                            No reservations found for "{reservationFilter}".
                          </td>
                        </tr>
                      ) : (
                        paginatedReservations.map((item) => (
                        <tr key={item.id} className="hover:bg-[#FAE0E1]/20 transition-colors">
                          <td className="py-2.5 px-1.5 sm:px-2 font-semibold text-[#2D2528] whitespace-nowrap">{item.id}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 font-semibold text-[#2D2528] max-w-[150px] truncate" title={item.customerName}>{item.customerName}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-[#4A4545] whitespace-nowrap">{item.date}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-[#4A4545] whitespace-nowrap">{item.time}</td>
                          <td className="py-2.5 px-1.5 text-center text-[#2D2528] font-semibold whitespace-nowrap">{item.guests}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-[#4A4545] whitespace-nowrap">{item.diningType}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-[#4A4545] whitespace-nowrap">{item.service}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 font-semibold text-[#2D2528] whitespace-nowrap">{item.tableNo}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-left whitespace-nowrap">{renderBookingStatusBadge(item.status)}</td>
                          <td className="py-2.5 px-1.5 sm:px-2 text-left whitespace-nowrap">{renderPaymentStatusBadge(item.paymentStatus)}</td>
                          <td className="py-2.5 pl-1.5 pr-2.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center">
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.status === '15 min late') {
                                    setRescheduleBookingModal(item);
                                  } else {
                                    setViewBookingDetailsModal(item);
                                  }
                                }}
                                className={`px-2 h-6 inline-flex items-center justify-center gap-1 rounded-full border text-[11px] font-semibold transition-all cursor-pointer shadow-2xs whitespace-nowrap ${
                                  item.status === '15 min late'
                                    ? 'border-[#E11D48] text-[#E11D48] hover:bg-[#E11D48] hover:text-white bg-[#FDE8EC]/50 text-[10.5px]'
                                    : 'border-[#D94B68]/60 hover:border-[#AC1F3D] hover:bg-[#AC1F3D] hover:text-white text-[#AC1F3D]'
                                }`}
                              >
                                <span>{item.status === '15 min late' ? 'Reschedule' : 'View'}</span>
                                <ChevronDown className="w-3 h-3 shrink-0" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )))}
                    </tbody>
                  </table>
                </div>

                {/* PAGINATION FOOTER (MATCHING IMAGE 1 & DESIGN SYSTEM) */}
                <div className="flex flex-col sm:flex-row items-center justify-end gap-4 px-5 sm:px-6 py-3.5 border-t border-[#FAE0E1] bg-white rounded-b-2xl">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReservationsPage(p => Math.max(1, p - 1))}
                      disabled={reservationsPage === 1}
                      className="px-3 py-1.5 rounded-lg border border-[#EFE5DE] text-xs font-semibold text-[#2D2528] hover:bg-[#FAF7F5] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalReservationPages }, (_, i) => i + 1).map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setReservationsPage(num)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            reservationsPage === num
                              ? 'bg-[#541525] text-white shadow-xs'
                              : 'bg-white text-[#7A6E71] border border-[#EFE5DE] hover:bg-[#FAF7F5] hover:text-[#2D2528]'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setReservationsPage(p => Math.min(totalReservationPages, p + 1))}
                      disabled={reservationsPage === totalReservationPages}
                      className="px-3 py-1.5 rounded-lg border border-[#EFE5DE] text-xs font-semibold text-[#2D2528] hover:bg-[#FAF7F5] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ========================================================
              TAB: GUESTS (EXACT MATCH TO REFERENCE IMAGE)
             ======================================================== */}
          {activeTab === 'guests' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              
              {/* ----------------------------------------------------
                  TOP METRIC KPI CARDS (ROW OF 4 LARGE CARDS)
                 ---------------------------------------------------- */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full min-w-0">
                
                {/* 1. Total Registered Guests (1,248) */}
                <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#AC1F3D] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Users className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight leading-none">{guestStats.totalGuests}</p>
                    <p className="text-xs font-semibold text-[#5A5052] mt-1 truncate">Total Registered Guests</p>
                  </div>
                </div>

                {/* 2. New Customers */}
                <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#FAE0E1] text-[#AC1F3D] flex items-center justify-center shrink-0 shadow-xs">
                    <UserPlus className="w-4 h-4 text-[#AC1F3D]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight leading-none">{guestStats.newCustomers}</p>
                    <p className="text-xs font-semibold text-[#5A5052] mt-1 truncate">New Customers</p>
                  </div>
                </div>

                {/* 3. Returning Customers */}
                <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#FCEAD2] text-[#8D4F1E] flex items-center justify-center shrink-0 shadow-xs">
                    <RotateCw className="w-4 h-4 text-[#8D4F1E]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight leading-none">{guestStats.returningCustomers}</p>
                    <p className="text-xs font-semibold text-[#5A5052] mt-1 truncate">Returning Customers</p>
                  </div>
                </div>

                {/* 4. Today's Arrivals */}
                <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#EDE2F8] text-[#6D28D9] flex items-center justify-center shrink-0 shadow-xs">
                    <Calendar className="w-4 h-4 text-[#6D28D9]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight leading-none">{guestStats.todaysArrivals}</p>
                    <p className="text-xs font-semibold text-[#5A5052] mt-1 truncate">Today's Arrivals</p>
                  </div>
                </div>

              </div>

              {/* ----------------------------------------------------
                  TABLE SECTION: GUEST LIST
                 ---------------------------------------------------- */}
              <div className="bg-white rounded-2xl border border-[#FAE0E1] shadow-xs w-full min-w-0 relative">
                
                {/* TOP HEADER BAR: SOLID DEEP BURGUNDY / MAROON */}
                <div className="bg-[#AC1F3D] rounded-t-2xl px-5 sm:px-6 py-3.5 flex flex-col md:flex-row justify-between items-center gap-3 relative z-20">
                  <div className="flex items-center gap-2.5 text-white self-start md:self-auto">
                    <Users className="w-5 h-5 text-white" />
                    <h3 className="font-hanken text-lg font-bold text-white tracking-wide">Guest List</h3>
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                    {/* Search Input */}
                    <div className="relative flex-1 md:w-80">
                      <Search className="w-4 h-4 text-[#7A6E71] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search by Guest ID, Name, Phone or Email"
                        value={guestSearch}
                        onChange={(e) => {
                          setGuestSearch(e.target.value);
                          setGuestPage(1);
                        }}
                        className="w-full bg-white text-[#2D2528] rounded-full pl-9 pr-4 py-2 text-xs border-0 placeholder-[#8C8285] focus:outline-none focus:ring-2 focus:ring-[#D94B68] shadow-inner"
                      />
                    </div>

                    {/* Filter Button & Dropdown */}
                    <div className="relative" ref={guestFilterRef}>
                      <button
                        type="button"
                        onClick={() => setGuestFilterOpen(!guestFilterOpen)}
                        className="rounded-full border border-white/30 bg-transparent hover:bg-white/10 text-white text-xs font-medium px-4 py-2 flex items-center gap-1.5 transition-colors cursor-pointer select-none"
                      >
                        <Filter className="w-3.5 h-3.5 text-white" />
                        <span>{guestFilter === 'All' ? 'Filter' : guestFilter}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-white" />
                      </button>

                      {guestFilterOpen && (
                        <div className="absolute right-0 mt-2 w-44 bg-white rounded-2xl border border-[#FAE0E1] shadow-2xl py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                          {['All', 'Returning', 'New'].map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => {
                                setGuestFilter(type);
                                setGuestPage(1);
                                setGuestFilterOpen(false);
                              }}
                              className={`w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-[#FAE0E1]/30 hover:text-[#8F1533] font-medium transition-colors ${
                                guestFilter === type ? 'text-[#8F1533] font-bold bg-[#FAE0E1]/30' : 'text-[#2D2528]'
                              }`}
                            >
                              <span>{type === 'All' ? 'All Guests' : type}</span>
                              {guestFilter === type && <Check className="w-3.5 h-3.5 text-[#8F1533]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* TABLE OF GUESTS (EXACT 8 COLUMNS FROM IMAGE) */}
                <div className="overflow-x-auto w-full min-h-[300px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAE0E1]/50 border-b border-[#FAE0E1] text-[#8F1533] font-bold">
                        <th className="py-3 px-4 whitespace-nowrap">Guest ID</th>
                        <th className="py-3 px-4 whitespace-nowrap">Customer Name</th>
                        <th className="py-3 px-4 whitespace-nowrap">Phone Number</th>
                        <th className="py-3 px-4 whitespace-nowrap">Email</th>
                        <th className="py-3 px-4 whitespace-nowrap text-center">Total Visits</th>
                        <th className="py-3 px-4 whitespace-nowrap">Last Visit</th>
                        <th className="py-3 px-4 whitespace-nowrap">Guest Type</th>
                        <th className="py-3 px-4 whitespace-nowrap text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FAE0E1]">
                      {paginatedGuests.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-xs text-[#7A6E71]">
                            No guests match your search or filter.
                          </td>
                        </tr>
                      ) : (
                        paginatedGuests.map((item) => (
                        <tr key={item.id} className="hover:bg-[#FAE0E1]/20 transition-colors">
                          <td className="py-3.5 px-4 font-medium text-[#2D2528] whitespace-nowrap">{item.id}</td>
                          <td className="py-3.5 px-4 font-medium text-[#2D2528] max-w-[160px] truncate" title={item.customerName}>{item.customerName}</td>
                          <td className="py-3.5 px-4 text-[#4A4545] whitespace-nowrap">{item.phoneNumber}</td>
                          <td className="py-3.5 px-4 text-[#4A4545] whitespace-nowrap">{item.email}</td>
                          <td className="py-3.5 px-4 text-center font-medium text-[#2D2528] whitespace-nowrap">{item.totalVisits}</td>
                          <td className="py-3.5 px-4 text-[#4A4545] whitespace-nowrap">{item.lastVisit}</td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {item.guestType === 'Returning' ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#DCFCE7] text-[#15803D]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
                                Returning
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#E0F2FE] text-[#0369A1]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7]"></span>
                                New
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedGuestProfile(item)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#D94B68]/60 hover:border-[#AC1F3D] hover:bg-[#AC1F3D] hover:text-white text-[#AC1F3D] text-xs font-medium transition-all cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Profile</span>
                            </button>
                          </td>
                        </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* TABLE FOOTER / PAGINATION */}
                <div className="p-4 border-t border-[#FAE0E1] flex flex-col sm:flex-row justify-end items-center gap-3 text-xs bg-white">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeGuestPage <= 1}
                      onClick={() => setGuestPage((p) => Math.max(1, p - 1))}
                      className="w-7 h-7 rounded-lg border border-[#FAE0E1] flex items-center justify-center text-[#7A6E71] hover:bg-[#F0EDE8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    
                    {Array.from({ length: totalGuestPages }, (_, idx) => idx + 1).map((pg) => (
                      <button
                        key={pg}
                        type="button"
                        onClick={() => setGuestPage(pg)}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-colors cursor-pointer ${
                          safeGuestPage === pg
                            ? 'bg-[#AC1F3D] text-white font-bold shadow-xs'
                            : 'text-[#2D2528] hover:bg-[#F0EDE8] font-medium'
                        }`}
                      >
                        {pg}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={safeGuestPage >= totalGuestPages}
                      onClick={() => setGuestPage((p) => Math.min(totalGuestPages, p + 1))}
                      className="w-7 h-7 rounded-lg border border-[#FAE0E1] flex items-center justify-center text-[#7A6E71] hover:bg-[#F0EDE8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      aria-label="Next page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ========================================================
              TAB: TABLES (EXACT MATCH TO REFERENCE IMAGE)
             ======================================================== */}
          {activeTab === 'tables' && (() => {
            // Filter logic
            const filteredTables = tablesList.filter(t => {
              const query = tableSearch.toLowerCase();
              const matchesSearch = 
                t.id.toLowerCase().includes(query) ||
                t.guestName.toLowerCase().includes(query) ||
                t.bookingId.toLowerCase().includes(query) ||
                t.assignedWaiter.toLowerCase().includes(query) ||
                t.reservationId.toLowerCase().includes(query);

              const matchesCapacity = 
                tableCapacityFilter === 'All' ||
                (tableCapacityFilter === '2 Seater' && (t.capacity === '2' || t.capacity.includes('2'))) ||
                (tableCapacityFilter === '4 Seater' && (t.capacity === '4' || t.capacity.includes('4'))) ||
                (tableCapacityFilter === '6 Seater' && (t.capacity === '6' || t.capacity.includes('6')));

              const matchesArea = 
                tableAreaFilter === 'All Areas' || 
                t.diningArea.toLowerCase() === tableAreaFilter.toLowerCase();

              const matchesStatus = 
                tableStatusFilter === 'All Status' || 
                t.status.toLowerCase() === tableStatusFilter.toLowerCase();

              return matchesSearch && matchesCapacity && matchesArea && matchesStatus;
            });

            const itemsPerPage = 5;
            const totalPages = Math.ceil(filteredTables.length / itemsPerPage) || 1;
            const startIndex = (tablePage - 1) * itemsPerPage;
            const paginatedTables = filteredTables.slice(startIndex, startIndex + itemsPerPage);

            const handleToggleSelectRow = (id) => {
              setSelectedTableRows(prev => 
                prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
              );
            };

            const handleSelectAll = (e) => {
              if (e.target.checked) {
                setSelectedTableRows(paginatedTables.map(t => t.id));
              } else {
                setSelectedTableRows([]);
              }
            };

            const handleResetFilters = () => {
              setTableSearch('');
              setTableCapacityFilter('All');
              setTableAreaFilter('All Areas');
              setTableStatusFilter('All Status');
              setTablePage(1);
            };

            const renderTableStatusBadge = (status) => {
              switch (status) {
                case 'Available':
                  return (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#DCFCE7] text-[#15803D]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
                      Available
                    </span>
                  );
                case 'Reserved':
                  return (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEF0E4] text-[#C2410C]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C]"></span>
                      Reserved
                    </span>
                  );
                case 'Occupied':
                  return (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FDE8EC] text-[#B91C1C]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48]"></span>
                      Occupied
                    </span>
                  );
                case 'Cleaning':
                  return (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#E0F2FE] text-[#0369A1]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7]"></span>
                      Cleaning
                    </span>
                  );
                default:
                  return (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">
                      {status}
                    </span>
                  );
              }
            };

            return (
              <div className="space-y-5 animate-in fade-in duration-200">
                
                {/* ----------------------------------------------------
                    1. TOP METRIC STAT CARDS (ROW OF 5 STAT CARDS)
                   ---------------------------------------------------- */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 w-full min-w-0">
                  
                  {/* Stat 1: Total Tables (16) */}
                  <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#7E1D2D] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <TableWithChairsIcon className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight leading-none">{tableStats.total}</p>
                      <p className="text-xs font-semibold text-[#5A5052] mt-1 truncate">Total Tables</p>
                    </div>
                  </div>

                  {/* Stat 2: Available */}
                  <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#FAE0E1] text-[#8F1533] flex items-center justify-center shrink-0 shadow-xs">
                      <Check className="w-4 h-4 text-[#8F1533] stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight leading-none">{tableStats.available}</p>
                      <p className="text-xs font-semibold text-[#5A5052] mt-1 truncate">Available</p>
                    </div>
                  </div>

                  {/* Stat 3: Reserved */}
                  <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#FCEAD2] text-[#EA580C] flex items-center justify-center shrink-0 shadow-xs">
                      <Calendar className="w-4 h-4 text-[#EA580C]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight leading-none">{tableStats.reserved}</p>
                      <p className="text-xs font-semibold text-[#5A5052] mt-1 truncate">Reserved</p>
                    </div>
                  </div>

                  {/* Stat 4: Occupied */}
                  <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#FCE3DF] text-[#E11D48] flex items-center justify-center shrink-0 shadow-xs">
                      <Users className="w-4 h-4 text-[#E11D48]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight leading-none">{tableStats.occupied}</p>
                      <p className="text-xs font-semibold text-[#5A5052] mt-1 truncate">Occupied</p>
                    </div>
                  </div>

                  {/* Stat 5: Cleaning */}
                  <div className="bg-white rounded-2xl border border-[#FAE0E1] p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default select-none min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0 shadow-xs">
                      <Sparkles className="w-4 h-4 text-[#0284C7]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl sm:text-3xl font-bold text-[#8F1533] tracking-tight leading-none">{tableStats.cleaning}</p>
                      <p className="text-xs font-semibold text-[#5A5052] mt-1 truncate">Cleaning</p>
                    </div>
                  </div>

                </div>

                {/* ----------------------------------------------------
                    2. FILTER & SEARCH CONTROL BAR (EXACT REFERENCE UI)
                   ---------------------------------------------------- */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  
                  {/* Left Filters: Table Capacity (Crimson pill) | All Areas | All Status */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    
                    {/* Filter 1: Table Capacity (Solid Crimson Pill with dropdown) */}
                    <div className="relative" ref={capacityFilterRef}>
                      <button
                        type="button"
                        onClick={() => setCapacityDropdownOpen(!capacityDropdownOpen)}
                        className="bg-[#AC1F3D] hover:bg-[#8F1533] text-white px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer shadow-xs select-none"
                      >
                        <Filter className="w-3.5 h-3.5 text-white" />
                        <span>{tableCapacityFilter === 'All' ? 'Table Capacity' : tableCapacityFilter}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-white" />
                      </button>

                      {capacityDropdownOpen && (
                        <div className="absolute left-0 mt-2 w-48 bg-white rounded-2xl border border-[#FAE0E1] shadow-2xl py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                          {['All', '2 Seater', '4 Seater', '6 Seater'].map((cap) => (
                            <button
                              key={cap}
                              type="button"
                              onClick={() => {
                                setTableCapacityFilter(cap);
                                setCapacityDropdownOpen(false);
                                setTablePage(1);
                              }}
                              className={`w-full px-4 py-2.5 text-left flex items-center gap-3 hover:bg-[#FAE0E1]/30 font-semibold transition-colors cursor-pointer ${
                                tableCapacityFilter === cap ? 'text-[#8F1533] bg-[#FAE0E1]/30' : 'text-[#2D2528]'
                              }`}
                            >
                              <Users className="w-3.5 h-3.5 text-[#8F1533]" />
                              <span>{cap === 'All' ? 'All Capacities' : cap}</span>
                              {tableCapacityFilter === cap && <Check className="w-3.5 h-3.5 text-[#8F1533] ml-auto" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Filter 2: All Areas (White pill with MapPin) */}
                    <div className="relative" ref={areaFilterRef}>
                      <button
                        type="button"
                        onClick={() => setAreaDropdownOpen(!areaDropdownOpen)}
                        className="bg-white border border-[#FAE0E1] text-[#2D2528] hover:bg-[#FAE0E1]/20 px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer shadow-2xs select-none"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#D94B68]" />
                        <span>{tableAreaFilter}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#7A6E71]" />
                      </button>

                      {areaDropdownOpen && (
                        <div className="absolute left-0 mt-2 w-44 bg-white rounded-2xl border border-[#FAE0E1] shadow-2xl py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                          {['All Areas', 'Indoor', 'Outdoor'].map((area) => (
                            <button
                              key={area}
                              type="button"
                              onClick={() => {
                                setTableAreaFilter(area);
                                setAreaDropdownOpen(false);
                                setTablePage(1);
                              }}
                              className={`w-full px-4 py-2 text-left flex items-center justify-between hover:bg-[#FAE0E1]/30 font-medium transition-colors cursor-pointer ${
                                tableAreaFilter === area ? 'text-[#8F1533] font-bold bg-[#FAE0E1]/30' : 'text-[#2D2528]'
                              }`}
                            >
                              <span>{area}</span>
                              {tableAreaFilter === area && <Check className="w-3.5 h-3.5 text-[#8F1533]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Filter 3: All Status (White pill with Grid/Calendar) */}
                    <div className="relative" ref={statusFilterRef}>
                      <button
                        type="button"
                        onClick={() => setStatusDropdownOpen(!statusDropdownOpen)}
                        className="bg-white border border-[#FAE0E1] text-[#2D2528] hover:bg-[#FAE0E1]/20 px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer shadow-2xs select-none"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[#D94B68]" />
                        <span>{tableStatusFilter}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#7A6E71]" />
                      </button>

                      {statusDropdownOpen && (
                        <div className="absolute left-0 mt-2 w-44 bg-white rounded-2xl border border-[#FAE0E1] shadow-2xl py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                          {['All Status', 'Available', 'Occupied', 'Cleaning'].map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                setTableStatusFilter(st);
                                setStatusDropdownOpen(false);
                                setTablePage(1);
                              }}
                              className={`w-full px-4 py-2 text-left flex items-center justify-between hover:bg-[#FAE0E1]/30 font-medium transition-colors cursor-pointer ${
                                tableStatusFilter === st ? 'text-[#8F1533] font-bold bg-[#FAE0E1]/30' : 'text-[#2D2528]'
                              }`}
                            >
                              <span>{st}</span>
                              {tableStatusFilter === st && <Check className="w-3.5 h-3.5 text-[#8F1533]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Right: Search Input + Reset Button */}
                  <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                    {/* Search */}
                    <div className="relative flex-1 sm:w-72">
                      <Search className="w-4 h-4 text-[#7A6E71] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search by Table ID, Guest Name..."
                        value={tableSearch}
                        onChange={(e) => {
                          setTableSearch(e.target.value);
                          setTablePage(1);
                        }}
                        className="w-full bg-white text-[#2D2528] rounded-full pl-9 pr-4 py-2 text-xs border border-[#FAE0E1] placeholder-[#8C8285] focus:outline-none focus:ring-2 focus:ring-[#D94B68] shadow-2xs"
                      />
                    </div>

                    {/* Reset Button (Solid Crimson Pill) */}
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="bg-[#AC1F3D] hover:bg-[#8F1533] text-white px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs shrink-0 select-none"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-white" />
                      <span>Reset</span>
                    </button>
                  </div>

                </div>

                {/* ----------------------------------------------------
                    3. TABLE REGISTRY (EXACT 10 COLUMNS MATCHING IMAGE)
                   ---------------------------------------------------- */}
                <div className="bg-white rounded-2xl border border-[#FAE0E1] shadow-xs w-full min-w-0 relative">
                  
                  {/* Top Header Banner: Deep Berry Red with Columns */}
                  <div className="overflow-x-auto rounded-t-2xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#AC1F3D] text-white font-bold">
                          <th className="py-3.5 px-4 w-10 text-center">
                            <input 
                              type="checkbox" 
                              onChange={handleSelectAll}
                              checked={paginatedTables.length > 0 && paginatedTables.every(t => selectedTableRows.includes(t.id))}
                              className="rounded border-white/40 accent-[#AC1F3D] text-[#AC1F3D] focus:ring-0 cursor-pointer"
                            />
                          </th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Table Number</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Dining Area</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Capacity</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Guest Name</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Booking ID</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Assigned Waiter</th>
                          <th className="py-3.5 px-4 whitespace-nowrap text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#FAE0E1]">
                        {paginatedTables.length === 0 ? (
                          <tr>
                            <td colSpan="10" className="py-16 text-center text-[#7A6E71] font-medium text-xs">
                              No tables found matching your search and filter criteria.
                            </td>
                          </tr>
                        ) : (
                          paginatedTables.map((t) => (
                            <tr key={t.id} className="hover:bg-[#FAE0E1]/20 transition-colors">
                              <td className="py-3.5 px-4 text-center">
                                <input 
                                  type="checkbox" 
                                  checked={selectedTableRows.includes(t.id)}
                                  onChange={() => handleToggleSelectRow(t.id)}
                                  className="rounded border-[#FAE0E1] accent-[#AC1F3D] text-[#AC1F3D] focus:ring-0 cursor-pointer"
                                />
                              </td>
                              <td className="py-3.5 px-4 font-bold text-[#2D2528] whitespace-nowrap">{t.id}</td>
                              <td className="py-3.5 px-4 text-[#4A4545] whitespace-nowrap">{t.diningArea}</td>
                              <td className="py-3.5 px-4 text-[#4A4545] font-medium whitespace-nowrap">{t.capacity}</td>
                              <td className="py-3.5 px-4 whitespace-nowrap">{renderTableStatusBadge(t.status)}</td>
                              <td className="py-3.5 px-4 font-medium text-[#2D2528] whitespace-nowrap">{t.guestName}</td>
                              <td className="py-3.5 px-4 font-hanken font-bold text-[#8F1533] whitespace-nowrap">{t.bookingId}</td>
                              <td className="py-3.5 px-4 text-[#4A4545] font-medium whitespace-nowrap">{t.assignedWaiter}</td>
                              <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedTableDetails(t)}
                                  className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full border border-[#D94B68]/60 hover:border-[#AC1F3D] hover:bg-[#AC1F3D] hover:text-white text-[#AC1F3D] text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                                >
                                  <span>View</span>
                                  <ChevronDown className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* TABLE FOOTER / PAGINATION (MATCHING REFERENCE IMAGE) */}
                  <div className="p-4 border-t border-[#FAE0E1] flex flex-col sm:flex-row justify-end items-center gap-3 text-xs bg-white rounded-b-2xl">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTablePage(prev => Math.max(prev - 1, 1))}
                        disabled={tablePage === 1}
                        className="w-7 h-7 rounded-lg border border-[#FAE0E1] flex items-center justify-center text-[#7A6E71] hover:bg-[#F0EDE8] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Previous page"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setTablePage(p)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center transition-colors cursor-pointer ${
                            tablePage === p
                              ? 'bg-[#AC1F3D] text-white shadow-xs'
                              : 'text-[#2D2528] hover:bg-[#F0EDE8]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setTablePage(prev => Math.min(prev + 1, totalPages))}
                        disabled={tablePage === totalPages}
                        className="w-7 h-7 rounded-lg border border-[#FAE0E1] flex items-center justify-center text-[#7A6E71] hover:bg-[#F0EDE8] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Next page"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                </div>

              </div>
            );
          })()}

          {/* ========================================================
              TAB: MY PROFILE (MATCHING EXACT REFERENCE UI)
             ======================================================== */}
          {activeTab === 'profile' && (
            <div className="w-full space-y-6 animate-in fade-in duration-200">
              {/* Heading */}
              <div>
                <h1 className="font-hanken text-3xl sm:text-4xl font-bold text-[#541525]">
                  My Profile
                </h1>
              </div>

              {/* Hero Profile Card */}
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#FAE0E1] shadow-xs relative">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start md:items-center gap-6">
                    {/* Avatar with Camera Icon */}
                    <div className="relative shrink-0 w-24 h-24 sm:w-28 sm:h-28 mx-auto sm:mx-0">
                      <img
                        src={profileData.avatar}
                        alt={profileData.name}
                        className="w-full h-full rounded-full object-cover object-center shadow-xs border-2 border-white ring-2 ring-[#541525]/10"
                      />
                      <button
                        type="button"
                        onClick={() => setPhotoModalOpen(true)}
                        className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#541525] hover:bg-[#3D0F1B] text-white shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95 flex items-center justify-center ring-2 ring-white"
                        title="Change photo"
                      >
                        <Camera className="w-4 h-4 text-white" />
                      </button>
                    </div>

                    {/* Basic Info */}
                    <div className="text-center sm:text-left space-y-2">
                      <h2 className="text-2xl sm:text-[26px] font-bold text-[#1F191B] tracking-tight">
                        {profileData.name}
                      </h2>
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FDECEF] text-[#8F1D35]">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{profileData.role}</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-[#2D2528] pt-1 font-normal">
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-[#8F1D35]" />
                          <span>{profileData.email}</span>
                        </div>
                        <span className="text-[#E5D9D2] hidden sm:inline">|</span>
                        <div className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-[#8F1D35]" />
                          <span>{profileData.phone}</span>
                        </div>
                        <span className="text-[#E5D9D2] hidden sm:inline">|</span>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#8F1D35]" />
                          <span>{profileData.location}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Edit Profile Button */}
                  <button
                    onClick={() => {
                      setEditProfileForm({
                        ...profileData,
                        phone: String(profileData.phone || '').replace(/\D/g, '').slice(-10)
                      });
                      setEditProfileModalOpen(true);
                    }}
                    className="self-center md:self-start px-5 py-2 rounded-full border border-[#8F1D35] text-[#8F1D35] hover:bg-[#8F1D35] hover:text-white hover:border-[#8F1D35] text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs transition-all duration-200 shrink-0 active:scale-95"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Profile</span>
                  </button>
                </div>
              </div>

              {/* Two Info Columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* 1. Personal Information Card */}
                <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#FAE0E1] shadow-xs space-y-4">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#F4EDE8]">
                    <div className="w-9 h-9 rounded-full bg-[#541525] text-white flex items-center justify-center shadow-xs">
                      <User className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-base text-[#1F191B]">Personal Information</h3>
                  </div>

                  <div className="space-y-3.5">
                    {/* Full Name */}
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <User className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Full Name</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.name}</span>
                    </div>

                    {/* Email Address */}
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Mail className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Email Address</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.email}</span>
                    </div>

                    {/* Phone Number */}
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Phone className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Phone Number</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.phone}</span>
                    </div>

                    {/* Gender */}
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Users className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Gender</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.gender}</span>
                    </div>

                    {/* Date of Birth */}
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Calendar className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Date of Birth</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.dob}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Work Details Card */}
                <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#FAE0E1] shadow-xs space-y-4">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#F4EDE8]">
                    <div className="w-9 h-9 rounded-full bg-[#541525] text-white flex items-center justify-center shadow-xs">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-base text-[#1F191B]">Work Details</h3>
                  </div>

                  <div className="space-y-3.5">
                    {/* Employee ID */}
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <IdCard className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Employee ID</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.employeeId}</span>
                    </div>

                    {/* Role */}
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <User className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Role</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.role}</span>
                    </div>

                    {/* Department */}
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Building2 className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Department</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.department}</span>
                    </div>

                    {/* Joining Date */}
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                          <Calendar className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[#6B5E62] font-normal">Joining Date</span>
                      </div>
                      <span className="font-medium text-[#1F191B]">{profileData.joiningDate}</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

        </main>
      </div>

      {/* ========================================================
          MODALS
         ======================================================== */}

      {/* CREATE NEW RESERVATION MODAL (Matching Table Columns Exactly) */}
      {newReservationModalOpen && (
        <div 
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => {
            setNewResTableOpen(false);
            setNewReservationModalOpen(false);
          }}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 border border-[#FAE0E1] shadow-2xl space-y-3.5 max-h-[92vh] overflow-y-auto no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => {
              e.stopPropagation();
              if (newResTableOpen) setNewResTableOpen(false);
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
                  setNewResTableOpen(false);
                  setNewReservationModalOpen(false);
                }}
                className="p-1.5 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#FAE0E1] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewReservation} className="space-y-3">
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
                    placeholder="e.g. RES-013"
                    value={newReservationForm.id || ''}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-mono font-bold text-[#8F1533] bg-[#FAF6F2] cursor-default focus:outline-none select-all"
                  />
                </div>

                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Table Number</label>
                  <button
                    type="button"
                    onClick={() => setNewResTableOpen((prev) => !prev)}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-bold text-[#2D2528] focus:outline-none focus:ring-2 focus:ring-[#8F1533] bg-white cursor-pointer flex items-center justify-between"
                  >
                    <span>Table {newReservationForm.tableNo}</span>
                    <ChevronDown className={`w-4 h-4 text-[#7A6E71] transition-transform ${newResTableOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {newResTableOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#FAE0E1] rounded-xl shadow-xl z-30 max-h-48 overflow-y-auto py-1">
                      {['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16'].map((tbl) => (
                        <button
                          key={tbl}
                          type="button"
                          onClick={() => {
                            setNewReservationForm({ ...newReservationForm, tableNo: tbl });
                            setNewResTableOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            newReservationForm.tableNo === tbl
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
                    value={newReservationForm.customerName}
                    onChange={(e) =>
                      setNewReservationForm({
                        ...newReservationForm,
                        customerName: e.target.value.replace(/[^A-Za-z\s]/g, '')
                      })
                    }
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-medium outline-none focus:outline-none focus:border-[#8F1533] focus:ring-1 focus:ring-[#8F1533]"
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
                    value={newReservationForm.contactNumber}
                    onChange={(e) =>
                      setNewReservationForm({
                        ...newReservationForm,
                        contactNumber: e.target.value.replace(/\D/g, '').slice(0, 10)
                      })
                    }
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-medium outline-none focus:outline-none focus:border-[#8F1533] focus:ring-1 focus:ring-[#8F1533]"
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
                    value={newReservationForm.date}
                    onChange={(e) =>
                      setNewReservationForm({
                        ...newReservationForm,
                        date: e.target.value
                      })
                    }
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold outline-none focus:outline-none focus:border-[#8F1533] focus:ring-1 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Booking Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 07:30 PM"
                    value={newReservationForm.time}
                    onChange={(e) =>
                      setNewReservationForm({
                        ...newReservationForm,
                        time: e.target.value
                      })
                    }
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold outline-none focus:outline-none focus:border-[#8F1533] focus:ring-1 focus:ring-[#8F1533]"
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
                    value={newReservationForm.durationMinutes}
                    onChange={(e) =>
                      setNewReservationForm({
                        ...newReservationForm,
                        durationMinutes: e.target.value
                      })
                    }
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold outline-none focus:outline-none focus:border-[#8F1533] focus:ring-1 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">No. of Guests</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="e.g. 2"
                    value={newReservationForm.guests}
                    onChange={(e) =>
                      setNewReservationForm({
                        ...newReservationForm,
                        guests: e.target.value.replace(/\D/g, '')
                      })
                    }
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold outline-none focus:outline-none focus:border-[#8F1533] focus:ring-1 focus:ring-[#8F1533]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Dining Type</label>
                  <select
                    value={newReservationForm.diningType}
                    onChange={(e) => setNewReservationForm({ ...newReservationForm, diningType: e.target.value })}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-semibold outline-none focus:outline-none focus:border-[#8F1533] focus:ring-1 focus:ring-[#8F1533] bg-white cursor-pointer"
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
                  value={newReservationForm.specialRequest}
                  onChange={(e) => setNewReservationForm({ ...newReservationForm, specialRequest: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] text-xs font-medium outline-none focus:outline-none focus:border-[#8F1533] focus:ring-1 focus:ring-[#8F1533]"
                />
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 pt-2.5 border-t border-[#FAE0E1]">
                <button
                  type="button"
                  onClick={() => {
                    setNewResTableOpen(false);
                    setNewReservationModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#FAE0E1] text-xs font-semibold text-[#7A6E71] hover:bg-[#FAF6F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#AC1F3D] hover:bg-[#8F1533] text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Create Reservation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TIME-WISE BOOKING SUMMARY MODAL */}
      {timeSlotSummaryOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setTimeSlotSummaryOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-6 border border-[#FAE0E1] shadow-2xl space-y-4 max-h-[88vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#FAE0E1] pb-3 shrink-0">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Live Slot Overview</span>
                <h3 className="font-serif text-2xl font-bold text-[#8F1533]">Time-Wise Booking Summary</h3>
              </div>
              <button
                type="button"
                onClick={() => setTimeSlotSummaryOpen(false)}
                className="p-1.5 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#FAE0E1] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2-Column Split: Left = Date & Time Selection | Right = Booked Tables Data */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 overflow-hidden">
              {/* Left Side: Choose Date & Time */}
              <div className="lg:col-span-5 bg-[#FAF6F2]/70 rounded-xl border border-[#FAE0E1] p-4 flex flex-col gap-4 overflow-y-auto">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#7A6E71] block mb-1.5">
                    1. Select Date
                  </label>
                  <select
                    value={summaryDateFilter}
                    onChange={(e) => {
                      setSummaryDateFilter(e.target.value);
                      setSummaryTimeFilter('All');
                    }}
                    className="w-full py-2 px-3 rounded-xl border border-[#FAE0E1] bg-white text-xs font-semibold text-[#2D2528] outline-none focus:border-[#8F1533]"
                  >
                    {summaryAvailableDates.map((d) => (
                      <option key={d} value={d}>
                        {formatSummaryDateLabel(d)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex-1 min-h-0 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#7A6E71]">
                      2. Select Time Slot
                    </label>
                    <button
                      type="button"
                      onClick={() => setSummaryTimeFilter('All')}
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer transition-colors ${
                        summaryTimeFilter === 'All'
                          ? 'bg-[#8F1533] text-white'
                          : 'bg-white text-[#8F1533] border border-[#FAE0E1] hover:bg-[#FDE8EC]'
                      }`}
                    >
                      All Times
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 overflow-y-auto pr-1">
                    {timeSlotSummaryRows.length === 0 ? (
                      <div className="col-span-2 py-6 text-center text-xs text-[#7A6E71]">
                        No booked time slots for this date.
                      </div>
                    ) : (
                      timeSlotSummaryRows.map((row) => {
                        const isSelected = summaryTimeFilter === row.timeSlot;
                        return (
                          <button
                            key={row.timeSlot}
                            type="button"
                            onClick={() => setSummaryTimeFilter(isSelected ? 'All' : row.timeSlot)}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? 'bg-[#8F1533] text-white border-[#8F1533] shadow-xs'
                                : 'bg-white text-[#2D2528] border-[#FAE0E1] hover:border-[#8F1533]/50 hover:bg-[#FDE8EC]/30'
                            }`}
                          >
                            <span className="text-xs font-bold">{row.timeSlot}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : 'bg-[#FDE8EC] text-[#8F1533]'
                              }`}
                            >
                              {row.bookedCount} {row.bookedCount === 1 ? 'Tbl' : 'Tbls'}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Right Side: Table Data */}
              <div className="lg:col-span-7 flex flex-col min-h-0 rounded-xl border border-[#FAE0E1] bg-white overflow-hidden">
                <div className="px-4 py-3 bg-[#FAF6F2] border-b border-[#FAE0E1] flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="text-xs font-bold text-[#2D2528]">
                    {formatSummaryDateLabel(summaryDateFilter)} •{' '}
                    <span className="text-[#8F1533]">
                      {summaryTimeFilter === 'All' ? 'All Time Slots' : summaryTimeFilter}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-full bg-[#FDE8EC] text-[#8F1533] font-bold border border-[#FCD2D9]">
                      {new Set(summaryFilteredBookings.map((b) => String(b.tableNo || b.table || 'T01').trim())).size} Tables Booked
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white text-[#2D2528] font-semibold border border-[#FAE0E1]">
                      {summaryFilteredBookings.length} Bookings
                    </span>
                  </div>
                </div>

                <div className="overflow-y-auto flex-1">
                  {summaryFilteredBookings.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[#7A6E71]">
                      No tables booked for the selected date and time.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF6F2]/60 text-[#7A6E71] uppercase font-bold border-b border-[#FAE0E1] sticky top-0">
                        <tr>
                          <th className="py-2.5 px-3.5">Table</th>
                          <th className="py-2.5 px-3.5">Customer</th>
                          <th className="py-2.5 px-3.5">Date & Time</th>
                          <th className="py-2.5 px-3.5">Guests</th>
                          <th className="py-2.5 px-3.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#FAE0E1]">
                        {summaryFilteredBookings.map((b) => (
                          <tr key={b.id} className="hover:bg-[#FAF6F2]/60">
                            <td className="py-2.5 px-3.5 whitespace-nowrap">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#FDE8EC] text-[#8F1533] font-bold border border-[#FCD2D9]">
                                {b.tableNo || b.table || 'T01'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3.5 font-semibold text-[#2D2528] max-w-[160px]">
                              <div className="truncate" title={b.customerName}>{b.customerName}</div>
                              <div className="text-[10px] text-[#7A6E71]">{b.service || 'Dinner Service'}</div>
                            </td>
                            <td className="py-2.5 px-3.5 text-[#2D2528] whitespace-nowrap">
                              <div className="font-medium">{b.date}</div>
                              <div className="text-[11px] font-bold text-[#8F1533]">{b.time}</div>
                            </td>
                            <td className="py-2.5 px-3.5 text-[#2D2528] whitespace-nowrap font-medium">
                              {b.guests}
                            </td>
                            <td className="py-2.5 px-3.5 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FAF6F2] border border-[#FAE0E1] text-[#2D2528]">
                                {b.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-[#FAE0E1] shrink-0">
              <button
                type="button"
                onClick={() => setTimeSlotSummaryOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#8F1533] hover:bg-[#AC1F3D] text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW BOOKING DETAILS MODAL (MATCHING REFERENCE IMAGE 1 EXACTLY) */}
              {viewBookingDetailsModal && (
                <div 
                  className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
                  onClick={() => setViewBookingDetailsModal(null)}
                >
                  <div 
                    className="bg-white rounded-2xl max-w-2xl w-full border border-[#FAE0E1] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
                    onClick={(e) => e.stopPropagation()}
                  >
                    
                    {/* Modal Header */}
                    <div className="bg-[#AC1F3D] px-5 py-3.5 flex items-center justify-between text-white">
                      <div className="flex items-center gap-2 font-hanken text-sm sm:text-base font-bold text-white">
                        <Calendar className="w-4 h-4 text-white" />
                        <span>View Booking Details</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewBookingDetailsModal(null)}
                        className="text-white/80 hover:text-white cursor-pointer transition-colors"
                        aria-label="Close"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Modal Body */}
                    <div className="p-5 sm:p-6 bg-white space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                        
                        {/* Left Column */}
                        <div className="space-y-4 sm:space-y-5">
                          
                          {/* 1. Customer Details */}
                          <div className="bg-[#FAE0E1]/30 rounded-xl p-4 border border-[#FAE0E1] space-y-2.5">
                            <div className="flex items-center gap-2 text-sm font-bold text-[#2D2528] pb-1.5 border-b border-[#FAE0E1]/60">
                              <User className="w-4 h-4 text-[#D94B68]" />
                              <span>Customer Details</span>
                            </div>
                            <div className="space-y-2 text-[13px] sm:text-sm text-[#2D2528]">
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Customer Name</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold">{viewBookingDetailsModal.customerName}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Email</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold text-[11px] sm:text-xs truncate">{viewBookingDetailsModal.email}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Customer Number</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold">{viewBookingDetailsModal.contactNumber}</span>
                              </div>
                            </div>
                          </div>

                          {/* 2. Payment Details */}
                          <div className="bg-[#FAE0E1]/30 rounded-xl p-4 border border-[#FAE0E1] space-y-2.5">
                            <div className="flex items-center gap-2 text-sm font-bold text-[#2D2528] pb-1.5 border-b border-[#FAE0E1]/60">
                              <CreditCard className="w-4 h-4 text-[#D94B68]" />
                              <span>Payment Details</span>
                            </div>
                            <div className="space-y-2 text-[13px] sm:text-sm text-[#2D2528]">
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Payment Method</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold">{viewBookingDetailsModal.paymentMethod}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Total Amount</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-bold text-[#8F1533] text-sm sm:text-base">{viewBookingDetailsModal.amount || '₹460'}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Payment Status</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span>{renderPaymentStatusBadge(viewBookingDetailsModal.paymentStatus)}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Transaction ID</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-hanken font-semibold text-[11px] sm:text-xs text-[#2D2528]">{viewBookingDetailsModal.transactionId || 'TXN123456789'}</span>
                              </div>
                            </div>
                          </div>

                        </div>

                        {/* Right Column */}
                        <div className="space-y-4 sm:space-y-5">
                          
                          {/* 3. Reservation Details */}
                          <div className="bg-[#FAE0E1]/30 rounded-xl p-4 border border-[#FAE0E1] space-y-2.5">
                            <div className="flex items-center gap-2 text-sm font-bold text-[#2D2528] pb-1.5 border-b border-[#FAE0E1]/60">
                              <Calendar className="w-4 h-4 text-[#D94B68]" />
                              <span>Reservation Details</span>
                            </div>
                            <div className="space-y-2 text-[13px] sm:text-sm text-[#2D2528]">
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Booking ID</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-hanken font-bold text-[#8F1533]">{viewBookingDetailsModal.id}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Booking Date</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold">{viewBookingDetailsModal.date}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Booking Time</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold">{viewBookingDetailsModal.time}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Booking Duration</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold">{viewBookingDetailsModal.duration || viewBookingDetailsModal.bookingDuration || '2 Hours'}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Number of Guests</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold">{viewBookingDetailsModal.guests}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Dining Type</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold">{viewBookingDetailsModal.diningType}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Service</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold text-[#8F1533]">{viewBookingDetailsModal.service || 'Dinner Service'}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Table Number</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-bold text-[#8F1533]">{viewBookingDetailsModal.tableNo}</span>
                              </div>
                              <div className="flex items-start">
                                <span className="w-32 text-[#7A6E71] shrink-0 font-medium">Special Request</span>
                                <span className="text-[#7A6E71] mr-2">:</span>
                                <span className="font-semibold text-[#2D2528] leading-tight">{viewBookingDetailsModal.specialRequest || 'Birthday Celebration'}</span>
                              </div>
                            </div>
                          </div>

                          {/* 4. Booking Actions */}
                          <div className="bg-[#FAE0E1]/30 rounded-xl p-4 border border-[#FAE0E1] space-y-3">
                            <div className="flex items-center gap-2 text-sm font-bold text-[#2D2528] pb-1.5 border-b border-[#FAE0E1]/60">
                              <Settings className="w-4 h-4 text-[#D94B68]" />
                              <span>Booking Actions</span>
                            </div>
                            
                            {(() => {
                              const currentSt = (viewBookingDetailsModal?.status || '').toLowerCase();
                              const isRescheduled = currentSt === 'rescheduled' || currentSt === 'reschedule';
                              const isCustomerRescheduled = String(viewBookingDetailsModal?.rescheduledBy || '').toLowerCase() === 'customer';
                              const showConfirmOption = !(isRescheduled && !isCustomerRescheduled);
                              const isConfirmDisabled = ['confirmed', 'completed', 'checked-in', 'cancelled'].includes(currentSt);
                              const isActionFinalized = ['confirmed', 'rescheduled', 'reschedule', 'completed', 'checked-in', 'cancelled'].includes(currentSt);
                              return (
                                <div className="space-y-2.5">
                                  {/* Row 1 Actions: Confirm Button (shown for customer reschedules & non-staff-rescheduled bookings) */}
                                  {showConfirmOption && (
                                    <button
                                      type="button"
                                      disabled={isConfirmDisabled}
                                      onClick={() => handleModalConfirm(viewBookingDetailsModal.id)}
                                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs whitespace-nowrap ${
                                        viewBookingDetailsModal?.status === 'Confirmed'
                                          ? 'bg-emerald-700 text-white opacity-75 cursor-not-allowed'
                                          : isConfirmDisabled
                                          ? 'bg-gray-200 text-gray-500 cursor-not-allowed opacity-60'
                                          : 'bg-[#AC1F3D] hover:bg-[#8F1533] text-white cursor-pointer'
                                      }`}
                                      title={isConfirmDisabled ? `Already ${viewBookingDetailsModal?.status}` : 'Confirm Reservation'}
                                    >
                                      <Check className="w-4 h-4 shrink-0 text-current" />
                                      <span>{viewBookingDetailsModal?.status === 'Confirmed' ? 'Confirmed' : 'Confirm'}</span>
                                    </button>
                                  )}

                                  {/* Row 2 Actions: Reschedule & Cancel side by side */}
                                  <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                      type="button"
                                      disabled={isActionFinalized}
                                      onClick={() => {
                                        const current = viewBookingDetailsModal;
                                        setViewBookingDetailsModal(null);
                                        setRescheduleBookingModal(current);
                                      }}
                                      className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all bg-white shadow-2xs ${
                                        isActionFinalized
                                          ? 'border-gray-200 text-gray-400 opacity-50 cursor-not-allowed'
                                          : 'border-[#FAE0E1] hover:border-[#AC1F3D] hover:bg-[#FAF0F2] text-[#2D2528] cursor-pointer'
                                      }`}
                                    >
                                      <Calendar className={`w-3.5 h-3.5 shrink-0 ${isActionFinalized ? 'text-gray-400' : 'text-[#D94B68]'}`} />
                                      <span>Reschedule</span>
                                    </button>

                                    <button
                                      type="button"
                                      disabled={isActionFinalized}
                                      onClick={() => handleModalCancel(viewBookingDetailsModal.id)}
                                      className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all bg-white shadow-2xs ${
                                        isActionFinalized
                                          ? 'border-gray-200 text-gray-400 opacity-50 cursor-not-allowed'
                                          : 'border-rose-200 hover:border-red-500 hover:bg-red-50 text-red-600 cursor-pointer'
                                      }`}
                                    >
                                      <XCircle className={`w-3.5 h-3.5 shrink-0 ${isActionFinalized ? 'text-gray-400' : 'text-red-600'}`} />
                                      <span>Cancel</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                        </div>

                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* Reschedule Booking Modal (Exact Match to User Reference Image) */}
              {rescheduleBookingModal && (
                <div 
                  className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
                  onClick={() => setRescheduleBookingModal(null)}
                >
                  <div 
                    className="bg-white rounded-2xl max-w-lg w-full border border-[#FAE0E1] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Modal Header: Deep Berry Red with Calendar icon & Close X */}
                    <div className="bg-[#AC1F3D] px-5 py-3.5 flex items-center justify-between text-white">
                      <div className="flex items-center gap-2.5 font-hanken text-sm sm:text-base font-bold text-white tracking-wide">
                        <Calendar className="w-4 h-4 text-white" />
                        <span>Reschedule Reservation</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRescheduleBookingModal(null)}
                        className="text-white/80 hover:text-white cursor-pointer transition-colors"
                        aria-label="Close"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Modal Body */}
                    <div className="p-5 space-y-4 bg-white">
                      
                      {/* Top Customer & Booking Summary Section */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#FAE0E1]">
                        {/* Customer Info */}
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#FAE0E1] flex items-center justify-center text-[#8F1533] shrink-0">
                            <User className="w-4 h-4 text-[#8F1533]" />
                          </div>
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-[#2D2528] leading-tight">
                              {rescheduleBookingModal.customerName}
                            </p>
                            <p className="text-[11px] text-[#7A6E71] mt-0.5">
                              {rescheduleBookingModal.contactNumber}
                            </p>
                          </div>
                        </div>

                        {/* Booking Details */}
                        <div className="text-left sm:text-right pl-11 sm:pl-0 border-t sm:border-t-0 border-[#FAE0E1]/40 pt-2 sm:pt-0">
                          <p className="text-xs font-semibold text-[#2D2528]">
                            Booking ID: <span className="font-hanken text-[#8F1533] font-bold">{rescheduleBookingModal.id}</span>
                          </p>
                          <p className="text-[11px] text-[#7A6E71] mt-0.5">
                            Current Time: <span className="font-medium text-[#2D2528]">{rescheduleBookingModal.time}</span>
                          </p>
                        </div>
                      </div>

                      {/* Date & Time Selectors */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Select New Date (Manual Entry with Format) */}
                        <div>
                          <label className="block text-xs font-semibold text-[#2D2528] mb-1.5">
                            Select New Date <span className="text-[10px] font-normal text-[#7A6E71]">(MMM DD, YYYY)</span>
                          </label>
                          <div className="flex items-center px-3.5 py-2.5 rounded-xl border border-[#FAE0E1] bg-white shadow-2xs hover:border-[#D94B68] transition-colors">
                            <Calendar className="w-4 h-4 text-[#D94B68] mr-2.5 shrink-0" />
                            <input
                              type="text"
                              maxLength={20}
                              value={rescheduleDate}
                              onChange={(e) => setRescheduleDate(e.target.value)}
                              placeholder="Dec 08, 2026"
                              className="w-full text-xs font-semibold text-[#2D2528] bg-transparent focus:outline-none placeholder:text-[#A08D91]"
                            />
                          </div>
                        </div>

                        {/* Select New Time (Scrollable Dropdown, Single Arrow) */}
                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                          <label className="block text-xs font-semibold text-[#2D2528] mb-1.5">
                            Select New Time
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenReceptionRescheduleDropdown((prev) => (prev === 'time' ? null : 'time'))
                            }
                            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#FAE0E1] bg-white shadow-2xs hover:border-[#D94B68] transition-colors cursor-pointer text-left"
                          >
                            <span className="flex items-center gap-2.5 text-xs font-semibold text-[#2D2528]">
                              <Clock className="w-4 h-4 text-[#D94B68] shrink-0" />
                              <span>{rescheduleTime}</span>
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-[#7A6E71] shrink-0 transition-transform ${
                                openReceptionRescheduleDropdown === 'time' ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {openReceptionRescheduleDropdown === 'time' && (
                            <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-[#FAE0E1] rounded-xl shadow-xl max-h-40 overflow-y-auto py-1">
                              {RESCHEDULE_TIME_SLOTS.map((slot) => (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => {
                                    setRescheduleTime(slot);
                                    setOpenReceptionRescheduleDropdown(null);
                                  }}
                                  className={`w-full text-left px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                                    rescheduleTime === slot
                                      ? 'bg-[#AC1F3D] text-white font-semibold'
                                      : 'text-[#2D2528] hover:bg-[#FFF5F7]'
                                  }`}
                                >
                                  {slot}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Number of Guests (Manual) & Table Number (Scrollable Dropdown, Single Arrow) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#2D2528] mb-1.5">
                            Number of Guests
                          </label>
                          <div className="flex items-center px-3.5 py-2.5 rounded-xl border border-[#FAE0E1] bg-white shadow-2xs hover:border-[#D94B68] transition-colors">
                            <Users className="w-4 h-4 text-[#D94B68] mr-2.5 shrink-0" />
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
                              className="w-full text-xs font-semibold text-[#2D2528] bg-transparent focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                          <label className="block text-xs font-semibold text-[#2D2528] mb-1.5">
                            Table Number
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenReceptionRescheduleDropdown((prev) => (prev === 'table' ? null : 'table'))
                            }
                            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#FAE0E1] bg-white shadow-2xs hover:border-[#D94B68] transition-colors cursor-pointer text-left"
                          >
                            <span className="flex items-center gap-2.5 text-xs font-semibold text-[#2D2528]">
                              <MapPin className="w-4 h-4 text-[#D94B68] shrink-0" />
                              <span>{rescheduleTable}</span>
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-[#7A6E71] shrink-0 transition-transform ${
                                openReceptionRescheduleDropdown === 'table' ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {openReceptionRescheduleDropdown === 'table' && (
                            <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-[#FAE0E1] rounded-xl shadow-xl max-h-40 overflow-y-auto py-1">
                              {Array.from({ length: 15 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`).map((tbl) => (
                                <button
                                  key={tbl}
                                  type="button"
                                  onClick={() => {
                                    setRescheduleTable(tbl);
                                    setOpenReceptionRescheduleDropdown(null);
                                  }}
                                  className={`w-full text-left px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                                    rescheduleTable === tbl
                                      ? 'bg-[#AC1F3D] text-white font-semibold'
                                      : 'text-[#2D2528] hover:bg-[#FFF5F7]'
                                  }`}
                                >
                                  {tbl}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Alert Info Box (Matching Reference Image) */}
                      <div className="p-3 sm:p-3.5 rounded-xl bg-[#FEF3EC] border border-[#FAD6C3] flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-[#AC1F3D] shrink-0 mt-0.5" />
                        <p className="text-xs text-[#5C4538] leading-relaxed">
                          Updating the date, time, table, or guest count will sync all portals and update the table QR activation schedule.
                        </p>
                      </div>

                      {/* Modal Footer: Cancel & Reschedule Booking Actions */}
                      <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setRescheduleBookingModal(null)}
                          className="px-5 py-2 rounded-xl border border-[#FAE0E1] text-[#2D2528] text-xs font-semibold hover:bg-gray-50 transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            handleModalReschedule(rescheduleBookingModal.id, rescheduleDate, rescheduleTime, rescheduleGuests, rescheduleTable);
                          }}
                          className="px-5 py-2 rounded-xl bg-[#AC1F3D] hover:bg-[#8F1533] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                        >
                          <span>Reschedule Booking</span>
                          <Check className="w-3.5 h-3.5 text-white" />
                        </button>
                      </div>

                    </div>

                  </div>
                </div>
              )}

      {/* VIEW GUEST PROFILE MODAL */}
              {selectedGuestProfile && (
                <div 
                  className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overscroll-contain animate-in fade-in duration-200"
                  onClick={() => setSelectedGuestProfile(null)}
                >
                  <div 
                    className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto overscroll-contain border border-[#FAE0E1] shadow-2xl animate-in zoom-in-95 duration-150"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Header */}
                    <div className="bg-[#AC1F3D] px-6 py-4 flex items-center justify-between text-white">
                      <div className="flex items-center gap-2.5 font-hanken text-base sm:text-lg font-bold text-white tracking-wide">
                        <User className="w-5 h-5 text-white" />
                        <span>Guest Profile Details</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedGuestProfile(null)}
                        className="text-white/80 hover:text-white cursor-pointer transition-colors p-1 rounded-lg hover:bg-white/10"
                        aria-label="Close"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Body */}
                    <div className="p-6 space-y-4">
                      <div className="flex items-center gap-4 pb-4 border-b border-[#FAE0E1]">
                        <div className="w-14 h-14 rounded-full bg-[#FAE0E1]/50 border border-[#FAE0E1] flex items-center justify-center text-[#8F1533] font-hanken font-bold text-xl shrink-0 shadow-2xs">
                          {selectedGuestProfile.customerName.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h4 className="font-hanken font-bold text-lg sm:text-xl text-[#2D2528]">{selectedGuestProfile.customerName}</h4>
                            <span className="font-hanken text-xs font-bold text-[#8F1533] bg-[#FAE0E1]/60 px-2.5 py-0.5 rounded-full border border-[#FAE0E1]">
                              {selectedGuestProfile.id}
                            </span>
                          </div>
                          <p className="text-[#7A6E71] text-xs sm:text-sm font-medium mt-1">{selectedGuestProfile.tier}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 bg-[#FAE0E1]/30 p-4 sm:p-5 rounded-2xl border border-[#FAE0E1]">
                        <div>
                          <span className="text-[#7A6E71] block text-xs font-medium mb-1">Contact Phone</span>
                          <span className="font-semibold text-sm sm:text-base text-[#2D2528]">{selectedGuestProfile.phoneNumber}</span>
                        </div>
                        <div>
                          <span className="text-[#7A6E71] block text-xs font-medium mb-1">Email Address</span>
                          <span className="font-semibold text-sm sm:text-base text-[#2D2528] truncate block" title={selectedGuestProfile.email}>
                            {selectedGuestProfile.email}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#7A6E71] block text-xs font-medium mb-1">Total Visits</span>
                          <span className="font-bold text-sm sm:text-base text-[#8F1533]">{selectedGuestProfile.totalVisits} dining visits</span>
                        </div>
                        <div>
                          <span className="text-[#7A6E71] block text-xs font-medium mb-1">Last Visit</span>
                          <span className="font-semibold text-sm sm:text-base text-[#2D2528]">{selectedGuestProfile.lastVisit}</span>
                        </div>
                      </div>

                      <div className="space-y-3.5 bg-[#FAE0E1]/30 p-4 sm:p-5 rounded-2xl border border-[#FAE0E1]">
                        <div>
                          <span className="text-[#7A6E71] block text-xs font-medium mb-1">Preferred Seating</span>
                          <span className="font-semibold text-sm sm:text-base text-[#2D2528]">{selectedGuestProfile.favoriteTable}</span>
                        </div>
                        <div>
                          <span className="text-[#7A6E71] block text-xs font-medium mb-1">Lifetime Spend</span>
                          <span className="font-bold text-sm sm:text-base text-emerald-700">{selectedGuestProfile.totalSpent}</span>
                        </div>
                        <div>
                          <span className="text-[#7A6E71] block text-xs font-medium mb-1">Concierge Notes</span>
                          <p className="font-medium text-sm sm:text-[15px] text-[#2D2528] leading-relaxed mt-1">{selectedGuestProfile.notes}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedGuestProfile(null)}
                        className="w-full py-3 rounded-xl bg-[#AC1F3D] hover:bg-[#8F1533] text-white font-bold text-sm sm:text-base transition-colors cursor-pointer shadow-xs mt-2"
                      >
                        Close Profile
                      </button>
                    </div>

                  </div>
                </div>
              )}
      
      {/* Table Details & Allocation Modal */}
      {selectedTableDetails && (
        <div 
          className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedTableDetails(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-xl w-full border border-[#FAE0E1] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[#AC1F3D] px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5 font-hanken text-base sm:text-lg font-bold text-white tracking-wide">
                <TableWithChairsIcon className="w-5 h-5 text-white" />
                <span>Table Details & Allocation • {selectedTableDetails.id}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTableDetails(null)}
                className="text-white/80 hover:text-white cursor-pointer transition-colors p-1 rounded-lg hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 bg-white">
              
              {/* Quick Status Bar */}
              <div className="flex items-center justify-between p-4 sm:p-5 rounded-2xl bg-[#FAE0E1]/30 border border-[#FAE0E1]">
                <div>
                  <p className="font-hanken font-bold text-base sm:text-lg text-[#2D2528]">{selectedTableDetails.id} ({selectedTableDetails.diningArea})</p>
                  <p className="text-xs sm:text-sm text-[#7A6E71] font-medium mt-1">Capacity: {selectedTableDetails.capacity} Guests</p>
                </div>
                <div>
                  <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold shadow-2xs ${
                    selectedTableDetails.status === 'Available' ? 'bg-[#DCFCE7] text-[#15803D]' :
                    selectedTableDetails.status === 'Reserved' ? 'bg-[#FEF0E4] text-[#C2410C]' :
                    selectedTableDetails.status === 'Occupied' ? 'bg-[#FDE8EC] text-[#B91C1C]' :
                    'bg-[#E0F2FE] text-[#0369A1]'
                  }`}>
                    {selectedTableDetails.status}
                  </span>
                </div>
              </div>

              {/* Guest & Reservation Info */}
              <div className="grid grid-cols-2 gap-4 p-4 sm:p-5 rounded-2xl bg-[#FAE0E1]/20 border border-[#FAE0E1]">
                <div>
                  <span className="text-[#7A6E71] block text-xs font-medium mb-1">Guest Name</span>
                  <span className="font-bold text-[#2D2528] text-sm sm:text-base">{selectedTableDetails.guestName}</span>
                </div>
                <div>
                  <span className="text-[#7A6E71] block text-xs font-medium mb-1">Assigned Waiter</span>
                  <span className="font-bold text-[#8F1533] text-sm sm:text-base">{selectedTableDetails.assignedWaiter}</span>
                </div>
                <div>
                  <span className="text-[#7A6E71] block text-xs font-medium mb-1">Booking ID</span>
                  <span className="font-hanken font-bold text-[#8F1533] text-sm sm:text-base">{selectedTableDetails.bookingId}</span>
                </div>
                <div>
                  <span className="text-[#7A6E71] block text-xs font-medium mb-1">Reservation ID</span>
                  <span className="font-hanken font-semibold text-[#2D2528] text-sm sm:text-base">{selectedTableDetails.reservationId}</span>
                </div>
                <div>
                  <span className="text-[#7A6E71] block text-xs font-medium mb-1">Booking Date</span>
                  <span className="font-hanken font-semibold text-[#2D2528] text-sm sm:text-base">{selectedTableDetails.bookingDate || '-'}</span>
                </div>
                <div>
                  <span className="text-[#7A6E71] block text-xs font-medium mb-1">Reserved Time</span>
                  <span className="font-hanken font-bold text-[#8F1533] text-sm sm:text-base">{selectedTableDetails.bookingTime || '-'}</span>
                </div>
                <div>
                  <span className="text-[#7A6E71] block text-xs font-medium mb-1">Booking Duration</span>
                  <span className="font-hanken font-semibold text-[#2D2528] text-sm sm:text-base">{selectedTableDetails.bookingDuration || 'No active reservation'}</span>
                </div>
              </div>

              {/* Quick Status Switcher */}
              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#2D2528] mb-2.5">Change Table Status:</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {['Available', 'Occupied', 'Cleaning'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        const nextOverrides = writeTableStatusOverride(selectedTableDetails.id, st);
                        setTableStatusOverrides(nextOverrides);
                        setSelectedTableDetails(prev => ({ ...prev, status: st }));
                      }}
                      className={`py-2 px-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                        selectedTableDetails.status === st
                          ? 'bg-[#AC1F3D] text-white border-[#AC1F3D] shadow-xs'
                          : 'border-[#FAE0E1] text-[#2D2528] hover:bg-[#FAE0E1]/30'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedTableDetails(null)}
                className="w-full py-3 rounded-xl bg-[#AC1F3D] hover:bg-[#8F1533] text-white font-bold text-sm sm:text-base transition-colors cursor-pointer shadow-xs mt-2"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: View QR Voucher */}
      {viewVoucherModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 border border-[#FAE0E1] shadow-2xl text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-[#FAE0E1] pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8F1533]">Booking QR Voucher</span>
              <button onClick={() => setViewVoucherModal(null)} className="cursor-pointer text-[#7A6E71] hover:text-[#2D2528]"><X className="w-5 h-5" /></button>
            </div>
            <h3 className="font-hanken text-2xl font-bold text-[#8F1533]">{viewVoucherModal.id}</h3>
            <p className="text-xs text-[#7A6E71]">{viewVoucherModal.customerName} • {viewVoucherModal.guests}</p>
            
            <div className="p-4 bg-[#FAE0E1]/50 rounded-2xl border border-[#FAE0E1] flex justify-center">
              <img
                src={getQrCodeUrl(viewVoucherModal.qrCode || viewVoucherModal.id)}
                alt="Booking QR Code"
                className="w-48 h-48 rounded-xl object-contain"
              />
            </div>
            <p className="text-xs font-hanken font-bold text-[#8F1533]">{viewVoucherModal.qrCode || `${viewVoucherModal.id}-AURA-DINING`}</p>
          </div>
        </div>
      )}

      {/* Modal: New Reservation */}
      {newReservationModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-[#FAE0E1] shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-[#FAE0E1] pb-2">
              <h3 className="font-hanken text-xl font-bold text-[#8F1533]">Log New Reservation</h3>
              <button onClick={() => setNewReservationModal(false)} className="cursor-pointer text-[#7A6E71] hover:text-[#2D2528]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateReservation} className="space-y-3.5 text-xs">
              <Input label="Customer Full Name" id="r-name" value={resForm.customerName} onChange={e => setResForm({ ...resForm, customerName: e.target.value })} required />
              <Input label="Contact Mobile Number" id="r-phone" value={resForm.contactNumber} onChange={e => setResForm({ ...resForm, contactNumber: e.target.value })} required />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Date" id="r-date" type="date" value={resForm.date} onChange={e => setResForm({ ...resForm, date: e.target.value })} required />
                <div className="space-y-1">
                  <label className="font-bold text-[#2D2528]">Time Slot</label>
                  <select value={resForm.time} onChange={e => setResForm({ ...resForm, time: e.target.value })} className="w-full p-2.5 rounded-xl border border-[#FAE0E1] bg-white">
                    <option>06:00 PM</option>
                    <option>06:30 PM</option>
                    <option>07:00 PM</option>
                    <option>07:30 PM</option>
                    <option>08:00 PM</option>
                    <option>08:30 PM</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-[#2D2528]">Party Size</label>
                <select value={resForm.guests} onChange={e => setResForm({ ...resForm, guests: e.target.value })} className="w-full p-2.5 rounded-xl border border-[#FAE0E1] bg-white">
                  <option>2 People</option>
                  <option>3 People</option>
                  <option>4 People</option>
                  <option>6 People</option>
                  <option>8 People</option>
                </select>
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#AC1F3D] hover:bg-[#8F1533] text-white font-semibold text-xs mt-2 cursor-pointer shadow-sm">
                Save & Issue QR Code
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Walk-In to Waitlist */}
      {newWaitModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 border border-[#FAE0E1] shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-[#FAE0E1] pb-2">
              <h3 className="font-hanken text-xl font-bold text-[#8F1533]">Add Walk-In Guest to Queue</h3>
              <button onClick={() => setNewWaitModal(false)} className="cursor-pointer text-[#7A6E71] hover:text-[#2D2528]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddWaitGuest} className="space-y-3.5 text-xs">
              <Input label="Guest Name" id="w-name" value={waitForm.name} onChange={e => setWaitForm({ ...waitForm, name: e.target.value })} required />
              <Input label="Phone Number" id="w-phone" value={waitForm.phone} onChange={e => setWaitForm({ ...waitForm, phone: e.target.value })} required />
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#2D2528]">Party Size</label>
                  <select value={waitForm.guests} onChange={e => setWaitForm({ ...waitForm, guests: e.target.value })} className="w-full p-2.5 rounded-xl border border-[#FAE0E1] bg-white">
                    <option>2 People</option>
                    <option>4 People</option>
                    <option>6 People</option>
                  </select>
                </div>
                <Input label="Est. Wait" id="w-time" value={waitForm.waitTime} onChange={e => setWaitForm({ ...waitForm, waitTime: e.target.value })} />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#AC1F3D] hover:bg-[#8F1533] text-white font-semibold text-xs mt-2 cursor-pointer shadow-sm">
                Add to Queue
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {editProfileModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#F0E6DE] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Profile Settings</span>
                <h3 className="font-hanken text-2xl font-bold text-[#541525]">
                  Edit Profile
                </h3>
              </div>
              <button
                onClick={() => setEditProfileModalOpen(false)}
                className="p-2 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#F0E6DE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editProfileForm.name}
                  onChange={(e) =>
                    setEditProfileForm({
                      ...editProfileForm,
                      name: e.target.value.replace(/[^A-Za-z\s]/g, '')
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={editProfileForm.email}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\s/g, '').replace(/(\.com).*$/i, '$1');
                      setEditProfileForm({ ...editProfileForm, email: val });
                    }}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="10-digit number"
                    value={String(editProfileForm.phone || '').replace(/\D/g, '').slice(0, 10)}
                    onChange={(e) =>
                      setEditProfileForm({
                        ...editProfileForm,
                        phone: e.target.value.replace(/\D/g, '').slice(0, 10)
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Gender</label>
                  <select
                    value={editProfileForm.gender}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, gender: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold bg-white outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Date of Birth</label>
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="e.g. 18 Aug 1998"
                    value={editProfileForm.dob}
                    onChange={(e) =>
                      setEditProfileForm({
                        ...editProfileForm,
                        dob: e.target.value.replace(/[^0-9A-Za-z\s]/g, '').slice(0, 11)
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Location</label>
                  <input
                    type="text"
                    value={editProfileForm.location}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, location: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Department</label>
                  <input
                    type="text"
                    value={editProfileForm.department}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, department: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#F4EDE8]">
                <button
                  type="button"
                  onClick={() => setEditProfileModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold text-[#7A6E71] hover:bg-[#FAF6F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-colors"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hidden file input for Photo Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoUpload}
        className="hidden"
      />

      {/* MANAGE PHOTO MODAL (MATCHING REFERENCE IMAGE EXACTLY) */}
      {photoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 border border-[#F0E6DE] shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Profile Picture</span>
                <h3 className="font-hanken text-2xl font-bold text-[#541525]">
                  Manage Photo
                </h3>
              </div>
              <button
                onClick={() => {
                  setPhotoModalOpen(false);
                  setPhotoSuccessMsg('');
                }}
                className="p-2 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#F0E6DE] cursor-pointer transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Avatar Preview */}
            <div className="flex flex-col items-center justify-center py-2 text-center">
              <div className="relative group w-28 h-28 sm:w-32 sm:h-32 rounded-full border-4 border-[#FAF5F0] shadow-md overflow-hidden flex items-center justify-center mx-auto">
                <img
                  src={profileData.avatar}
                  alt={profileData.name}
                  className="w-full h-full rounded-full object-cover object-center transition-transform group-hover:scale-105"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 rounded-full bg-black/40 hover:bg-black/55 text-white flex flex-col items-center justify-center transition-all cursor-pointer"
                  title="Click to choose a file"
                >
                  <Camera className="w-6 h-6 mb-1 text-white" />
                  <span className="text-[11px] font-semibold text-white tracking-wide">Change Photo</span>
                </button>
              </div>

              <h4 className="mt-3 text-base font-bold text-[#1F191B]">
                {profileData.name}
              </h4>
              <p className="text-xs text-[#7A6E71]">
                {profileData.role} • {profileData.department}
              </p>

              {photoSuccessMsg && (
                <div className="mt-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5 shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{photoSuccessMsg}</span>
                </div>
              )}
            </div>

            {/* Actions: Upload New & Delete/Remove */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-4 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-98"
              >
                <Upload className="w-4 h-4" />
                <span>Upload New</span>
              </button>

              <button
                type="button"
                onClick={handleDeletePhoto}
                className="w-full py-2.5 px-4 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-98"
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove Photo</span>
              </button>
            </div>

            {/* Quick Preset Avatars */}
            <div className="pt-3 border-t border-[#F4EDE8] space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#7A6E71] uppercase tracking-wider">
                  Or Pick a Preset Avatar:
                </p>
                <span className="text-[10px] text-[#A89A95]">Click to apply</span>
              </div>
              <div className="grid grid-cols-6 gap-2 pt-1 items-center justify-items-center">
                {PRESET_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => updateProfileAvatar(av.url)}
                    title={av.label}
                    className={`w-12 h-12 rounded-full p-0.5 border-2 transition-all cursor-pointer hover:scale-105 active:scale-95 flex items-center justify-center shrink-0 aspect-square ${
                      profileData.avatar === av.url
                        ? 'border-[#541525] shadow-md ring-2 ring-[#541525]/30 bg-[#FAF5F0]'
                        : 'border-transparent hover:border-[#D1C2BA]'
                    }`}
                  >
                    <img
                      src={av.url}
                      alt={av.label}
                      className="w-full h-full rounded-full object-cover object-center"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Footer Done */}
            <div className="pt-3 border-t border-[#F4EDE8] flex items-center justify-between">
              <span className="text-[11px] text-[#A89A95]">
                PNG, JPG or WEBP up to 5MB
              </span>
              <button
                type="button"
                onClick={() => {
                  setPhotoModalOpen(false);
                  setPhotoSuccessMsg('');
                }}
                className="px-6 py-2 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ReceptionistPortal;
