import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAdminDatabase } from '../adminStore';
import { bootstrapStaff, createStaff, getStaff, updateStaff } from '../../../api/staff';
import {
  Search,
  ChevronDown,
  RotateCcw,
  X,
  Check,
  Plus,
  Pencil,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Users,
  Briefcase,
  Clock,
  Mail,
  Phone,
  ShieldCheck,
  UtensilsCrossed,
  Calendar
} from 'lucide-react';

const KITCHEN_STATION_OPTIONS = [
  'Starter Station',
  'Hot Kitchen',
  'Beverage Station',
  'Italian Kitchen',
  'Grill & Fry Station',
  'Japanese Kitchen',
  'Chinese Wok Station',
  'Bakery & Dessert Station'
];

const KITCHEN_DESIGNATION_OPTIONS = [
  'Head Chef',
  'Senior Chef',
  'Chef',
  'Assistant Chef',
  'Line Cook',
  'Cleaner'
];

const WEEKDAY_SHIFT_TIME_OPTIONS = [
  '10:00 AM – 3:00 PM',
  '3:00 PM – 9:00 PM'
];

const WEEKEND_SHIFT_TIME_OPTIONS = [
  '9:00 AM – 2:00 PM',
  '2:00 PM – 10:00 PM'
];

const SHIFT_TIME_OPTIONS = [
  ...WEEKDAY_SHIFT_TIME_OPTIONS,
  ...WEEKEND_SHIFT_TIME_OPTIONS
];

const parseDualShiftTime = (rawShiftTime, rawShift) => {
  const raw = String(rawShiftTime || '').trim();
  if (raw.includes('|')) {
    const [left = '', right = ''] = raw.split('|');
    const wkdayShiftMatch = left.match(/\(([^)]+)\)/);
    const wkendShiftMatch = right.match(/\(([^)]+)\)/);
    const weekdayTime = left.includes('3:00 PM – 9:00 PM') || left.includes('3:00 PM - 9:00 PM')
      ? WEEKDAY_SHIFT_TIME_OPTIONS[1]
      : WEEKDAY_SHIFT_TIME_OPTIONS[0];
    const weekendTime = right.includes('2:00 PM – 10:00 PM') || right.includes('2:00 PM - 10:00 PM')
      ? WEEKEND_SHIFT_TIME_OPTIONS[1]
      : WEEKEND_SHIFT_TIME_OPTIONS[0];
    return {
      weekdayShift: wkdayShiftMatch ? wkdayShiftMatch[1] : normalizeShiftOption(rawShift),
      weekdayTime,
      weekendShift: wkendShiftMatch ? wkendShiftMatch[1] : 'Morning',
      weekendTime
    };
  }
  const wkday = normalizeShiftOption(rawShift);
  return {
    weekdayShift: wkday,
    weekdayTime: wkday === 'Evening' ? WEEKDAY_SHIFT_TIME_OPTIONS[1] : WEEKDAY_SHIFT_TIME_OPTIONS[0],
    weekendShift: 'Morning',
    weekendTime: WEEKEND_SHIFT_TIME_OPTIONS[0]
  };
};

const FORM_DEPARTMENT_OPTIONS = ['Service', 'Management', 'Kitchen'];
const FORM_SHIFT_OPTIONS = ['Morning', 'Evening', 'General'];

const normalizeShiftOption = (shift) => {
  const value = String(shift || '').trim().toLowerCase();
  if (value.includes('morning')) return 'Morning';
  if (value.includes('evening') || value.includes('night')) return 'Evening';
  return 'General';
};

const normalizeShiftTime = (shiftTime, shift) => {
  const value = String(shiftTime || '').trim();
  if (SHIFT_TIME_OPTIONS.includes(value)) return value;

  const normalizedTime = value.toLowerCase().replace(/[–—]/g, '-');
  if (normalizedTime.includes('9:00 am') || normalizedTime.includes('09:00 am')) return SHIFT_TIME_OPTIONS[2];
  if (normalizedTime.includes('2:00 pm') || normalizedTime.includes('02:00 pm')) return SHIFT_TIME_OPTIONS[3];
  if (normalizedTime.includes('3:00 pm') || normalizedTime.includes('03:00 pm')) {
    return normalizeShiftOption(shift) === 'Evening' ? SHIFT_TIME_OPTIONS[1] : SHIFT_TIME_OPTIONS[0];
  }
  return normalizeShiftOption(shift) === 'Evening' ? SHIFT_TIME_OPTIONS[1] : SHIFT_TIME_OPTIONS[0];
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ALPHABET_REGEX = /^[A-Za-z]+(?:\s+[A-Za-z]+)*$/;
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const SALARY_NUMBER_REGEX = /^\d+(?:,\d+)*$/;

const sanitizeAlphabets = (val) => String(val || '').replace(/[^A-Za-z\s]/g, '');

const sanitizeEmployeeId = (val) =>
  String(val || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 8);

const sanitizeSalaryNumber = (val) =>
  String(val || '').replace(/^₹\s*/, '').replace(/[^0-9,]/g, '').replace(/^,+/, '');

const PENDING_STAFF_UPDATES_KEY = 'lunar_admin_staff_pending_updates_v1';
const STAFF_SYNC_PENDING_MESSAGE = 'Staff changes are saved on this device and will sync when the staff database reconnects.';

const readPendingStaffUpdates = () => {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_STAFF_UPDATES_KEY) || '[]');
    return Array.isArray(pending) ? pending : [];
  } catch {
    return [];
  }
};

const writePendingStaffUpdates = (pending) => {
  try {
    localStorage.setItem(PENDING_STAFF_UPDATES_KEY, JSON.stringify(pending));
    return true;
  } catch {
    return false;
  }
};

const queuePendingStaffUpdate = (member, localId, originalEmail) => {
  const pending = readPendingStaffUpdates();
  const localIdKey = String(localId);
  const existingIndex = pending.findIndex((change) => String(change.localId) === localIdKey);
  const existing = existingIndex >= 0 ? pending[existingIndex] : null;
  const change = {
    localId: localIdKey,
    oldEmail: existing?.oldEmail || String(originalEmail || '').trim().toLowerCase(),
    staff: member
  };

  if (existingIndex >= 0) pending[existingIndex] = change;
  else pending.push(change);
  return writePendingStaffUpdates(pending);
};

const clearPendingStaffUpdate = (localId) => {
  const localIdKey = String(localId);
  return writePendingStaffUpdates(
    readPendingStaffUpdates().filter((change) => String(change.localId) !== localIdKey)
  );
};

const getStaffApiError = (response, submittedEmail) => {
  const data = response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data && typeof data === 'object') {
    for (const key of ['detail', 'error', 'message']) {
      const value = data[key];
      if (typeof value === 'string' && value.trim()) return value;
      if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
    }
    for (const [field, rawValue] of Object.entries(data)) {
      const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
      if (typeof value !== 'string' || !value.trim()) continue;
      if (field === 'email' && value.trim().toLowerCase() === submittedEmail.toLowerCase()) continue;
      return `${field}: ${value}`;
    }
  }
  return response?.error || '';
};

const toDateInputValue = (val) => {
  const s = String(val || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const match = s.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (match) {
    const day = match[1].padStart(2, '0');
    const monthIdx = MONTH_NAMES.findIndex((m) => m.toLowerCase() === match[2].toLowerCase());
    if (monthIdx !== -1) {
      return `${match[3]}-${String(monthIdx + 1).padStart(2, '0')}-${day}`;
    }
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
};

const formatDisplayDate = (isoVal) => {
  const s = String(isoVal || '').trim();
  if (!s) return '';
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const year = match[1];
    const monthName = MONTH_NAMES[Number(match[2]) - 1];
    const day = match[3];
    if (monthName) return `${day} ${monthName} ${year}`;
  }
  return s;
};

const DEFAULT_ROLE_DESIGNATIONS = {
  admin: 'Admin',
  manager: 'Manager',
  receptionist: 'Receptionist',
  waiter: 'Waiter',
  kitchen: KITCHEN_DESIGNATION_OPTIONS[0]
};

const isKitchenStaffRecord = (staff) =>
  String(staff?.role || '').trim().toLowerCase() === 'kitchen' ||
  String(staff?.department || '').trim().toLowerCase() === 'kitchen';

const isAdminRole = (role) =>
  String(role || '').trim().toLowerCase() === 'admin';

const getStaffDesignation = (staff) => {
  const roleKey = String(staff?.role || '').trim().toLowerCase();
  return staff?.designation || DEFAULT_ROLE_DESIGNATIONS[roleKey] || '';
};

const getDisplayDepartment = (staff) => {
  const roleKey = String(staff?.role || '').trim().toLowerCase();
  if (roleKey === 'admin' || roleKey === 'manager') {
    return staff?.department && staff.department !== 'Service' ? staff.department : 'Management';
  }
  return staff?.department || 'Service';
};

const getStaffEmployeeId = (staff) => {
  if (isAdminRole(staff?.role)) return '';
  if (staff?.employeeId) return staff.employeeId;
  const numericId = Number(staff?.id);
  return Number.isFinite(numericId) && numericId > 0 ? `EMP-${1000 + numericId}` : '';
};

const ATTENDANCE_STATUS_OPTIONS = ['On Duty', 'On Leave', 'Off Duty'];
const MONTH_DAY_COUNTS_2026 = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const WEEK_DAYS = [
  { day: 'Monday', dateLabel: '27 Nov' },
  { day: 'Tuesday', dateLabel: '28 Nov' },
  { day: 'Wednesday', dateLabel: '29 Nov' },
  { day: 'Thursday', dateLabel: '30 Nov' },
  { day: 'Friday', dateLabel: '01 Dec' },
  { day: 'Saturday', dateLabel: '02 Dec' },
  { day: 'Sunday', dateLabel: '03 Dec' }
];

const getDutyStatus = (staff) => {
  if (staff?.attendanceStatus && ATTENDANCE_STATUS_OPTIONS.includes(staff.attendanceStatus)) {
    return staff.attendanceStatus;
  }
  return staff?.status === 'Inactive' ? 'Off Duty' : 'On Duty';
};

const buildStaffAttendanceReport = (staff) => {
  const seed = Math.max(1, Number(staff?.id) || 1);
  const dutyStatus = getDutyStatus(staff);
  const shiftName = normalizeShiftOption(staff?.shift);
  const shiftTime = normalizeShiftTime(staff?.shiftTime, staff?.shift);

  // Year (Jan-Dec 2026)
  const yearRows = MONTH_NAMES.map((month, idx) => {
    const totalDays = MONTH_DAY_COUNTS_2026[idx];
    let offDuty = 4;
    let onLeave = (seed + idx) % 5 === 0 ? 2 : (seed + idx) % 3 === 0 ? 1 : 0;
    if (idx === 11) {
      if (dutyStatus === 'On Leave' && onLeave === 0) onLeave = 1;
      if (dutyStatus === 'Off Duty') offDuty = 5;
    }
    const present = Math.max(0, totalDays - offDuty - onLeave);
    const workingDays = present + onLeave;
    const rate = workingDays > 0 ? Math.round((present / workingDays) * 100) : 100;
    return {
      month: `${month} 2026`,
      totalDays,
      present,
      onLeave,
      offDuty,
      rate
    };
  });

  const yearSummary = yearRows.reduce(
    (acc, row) => ({
      present: acc.present + row.present,
      onLeave: acc.onLeave + row.onLeave,
      offDuty: acc.offDuty + row.offDuty,
      totalDays: acc.totalDays + row.totalDays
    }),
    { present: 0, onLeave: 0, offDuty: 0, totalDays: 0 }
  );
  const yearWorkingDays = yearSummary.present + yearSummary.onLeave;
  yearSummary.rate = yearWorkingDays > 0 ? Math.round((yearSummary.present / yearWorkingDays) * 100) : 100;

  // Current Month (Dec 2026 - 4 weeks matching Dec row exactly)
  const currentMonth = yearRows[11];
  const weekRanges = [
    { label: 'Week 1 (01–07 Dec)', days: 7, off: 1 },
    { label: 'Week 2 (08–14 Dec)', days: 7, off: 1 },
    { label: 'Week 3 (15–21 Dec)', days: 7, off: 1 },
    { label: 'Week 4 (22–31 Dec)', days: 10, off: currentMonth.offDuty - 3 }
  ];
  let remainingLeaves = currentMonth.onLeave;
  const monthRows = weekRanges.map((wk, idx) => {
    let weekLeave = 0;
    if (remainingLeaves > 0) {
      weekLeave = idx === 0 && dutyStatus === 'On Leave' ? 1 : idx === weekRanges.length - 1 ? remainingLeaves : 1;
      weekLeave = Math.min(weekLeave, remainingLeaves);
      remainingLeaves -= weekLeave;
    }
    const present = Math.max(0, wk.days - wk.off - weekLeave);
    const workingDays = present + weekLeave;
    const rate = workingDays > 0 ? Math.round((present / workingDays) * 100) : 100;
    return {
      week: wk.label,
      totalDays: wk.days,
      present,
      onLeave: weekLeave,
      offDuty: wk.off,
      rate
    };
  });

  const monthSummary = {
    present: currentMonth.present,
    onLeave: currentMonth.onLeave,
    offDuty: currentMonth.offDuty,
    totalDays: currentMonth.totalDays,
    rate: currentMonth.rate
  };

  // Current Week (7 days matching live dutyStatus on Thursday/Today and weekly off on Monday)
  const leaveDayIdx = seed % 4 === 2 ? 1 : -1;
  const weekRows = WEEK_DAYS.map((entry, idx) => {
    let status = 'Present';
    let note = shiftTime;
    if (idx === 0) {
      status = 'Off Duty';
      note = 'Weekly Off';
    } else if (idx === 3) {
      if (dutyStatus === 'On Leave') {
        status = 'On Leave';
        note = 'Approved Leave';
      } else if (dutyStatus === 'Off Duty') {
        status = 'Off Duty';
        note = 'Scheduled Off';
      } else {
        status = 'Present';
        note = shiftTime;
      }
    } else if (idx === leaveDayIdx && dutyStatus !== 'On Leave') {
      status = 'On Leave';
      note = 'Personal Leave';
    }
    return {
      day: entry.day,
      date: entry.dateLabel,
      shift: status === 'Present' ? shiftName : '—',
      timing: note,
      status
    };
  });

  const weekSummary = weekRows.reduce(
    (acc, row) => {
      if (row.status === 'Present') acc.present += 1;
      else if (row.status === 'On Leave') acc.onLeave += 1;
      else acc.offDuty += 1;
      acc.totalDays += 1;
      return acc;
    },
    { present: 0, onLeave: 0, offDuty: 0, totalDays: 0 }
  );
  const weekWorkingDays = weekSummary.present + weekSummary.onLeave;
  weekSummary.rate = weekWorkingDays > 0 ? Math.round((weekSummary.present / weekWorkingDays) * 100) : 100;

  return {
    week: { summary: weekSummary, rows: weekRows },
    month: { summary: monthSummary, rows: monthRows },
    year: { summary: yearSummary, rows: yearRows }
  };
};

export const StaffDirectoryAdmin = ({ activeSubTab = '', isManagerPortal = false }) => {
  const isAttendancePage = activeSubTab === 'attendance';
  const { getAdminStaff, saveAdminStaff } = useAdminDatabase();
  const [staffList, setStaffList] = useState(() => getAdminStaff() || []);
  const [hasLiveStaffData, setHasLiveStaffData] = useState(false);
  const [staffSyncError, setStaffSyncError] = useState('');
  const [savingStaff, setSavingStaff] = useState(false);

  // Filter & Search States
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [shiftFilter, setShiftFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Sort state
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  // Dropdown open/close state: 'role' | 'department' | 'shift' | 'status' | null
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
  const itemsPerPage = 8;

  // Modals: View Details & Add / Edit Staff
  const [viewingStaff, setViewingStaff] = useState(null);
  const [viewModalTab, setViewModalTab] = useState('details');
  const [attendancePeriod, setAttendancePeriod] = useState('week');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [staffForm, setStaffForm] = useState({
    name: '',
    employeeId: '',
    email: '',
    role: 'waiter',
    department: 'Service',
    phone: '',
    shift: 'General',
    status: 'Active',
    attendanceStatus: 'On Duty',
    salary: '',
    joined: '',
    station: KITCHEN_STATION_OPTIONS[0],
    designation: DEFAULT_ROLE_DESIGNATIONS.waiter,
    shiftTime: WEEKDAY_SHIFT_TIME_OPTIONS[0],
    weekendShift: 'Morning',
    weekendShiftTime: WEEKEND_SHIFT_TIME_OPTIONS[0],
    experienceTenure: ''
  });

  useEffect(() => {
    let isMounted = true;
    let bootstrapComplete = false;
    let requestInFlight = false;

    const syncStaff = async () => {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        const response = bootstrapComplete
          ? await getStaff()
          : await bootstrapStaff('manager-admin', staffList);
        if (!isMounted) return;
        if (!response.ok) {
          setStaffSyncError(
            readPendingStaffUpdates().length
              ? STAFF_SYNC_PENDING_MESSAGE
              : response.error || 'Staff database is unavailable. Changes cannot be synchronized yet.'
          );
          return;
        }

        let remoteStaff = bootstrapComplete ? response.data : response.data?.staff;
        if (!Array.isArray(remoteStaff)) {
          setStaffSyncError('The staff database returned an invalid response.');
          return;
        }

        bootstrapComplete = true;
        setHasLiveStaffData(true);
        const pendingUpdates = readPendingStaffUpdates();
        const remainingUpdates = [];
        for (const pendingUpdate of pendingUpdates) {
          const member = pendingUpdate.staff;
          if (!member) continue;
          const oldEmail = String(pendingUpdate.oldEmail || '').trim().toLowerCase();
          const memberEmail = String(member.email || '').trim().toLowerCase();
          const existingIndex = remoteStaff.findIndex(
            (staff) => String(staff.email || '').trim().toLowerCase() === oldEmail
          );
          const newEmailIndex = remoteStaff.findIndex(
            (staff) => String(staff.email || '').trim().toLowerCase() === memberEmail
          );
          const matchedIndex = existingIndex >= 0 ? existingIndex : newEmailIndex;
          const matchedStaff = matchedIndex >= 0 ? remoteStaff[matchedIndex] : null;
          const syncResponse = matchedStaff
            ? await updateStaff(matchedStaff.id, { ...member, id: matchedStaff.id })
            : await createStaff(member);

          if (syncResponse?.ok && syncResponse.data?.id) {
            const syncedMember = syncResponse.data;
            if (matchedIndex >= 0) remoteStaff[matchedIndex] = syncedMember;
            else remoteStaff = [syncedMember, ...remoteStaff];
          } else {
            remainingUpdates.push(pendingUpdate);
          }
        }
        const pendingQueueSaved = writePendingStaffUpdates(remainingUpdates);
        const serializedStaff = JSON.stringify(remoteStaff);
        setStaffList((current) => (JSON.stringify(current) === serializedStaff ? current : remoteStaff));
        if (JSON.stringify(getAdminStaff() || []) !== serializedStaff) saveAdminStaff(remoteStaff);
        setStaffSyncError(
          remainingUpdates.length || !pendingQueueSaved
            ? STAFF_SYNC_PENDING_MESSAGE
            : ''
        );
      } catch {
        if (isMounted) setStaffSyncError('Staff database is unavailable. Changes cannot be synchronized yet.');
      } finally {
        requestInFlight = false;
      }
    };

    const onStaffUpdated = () => { void syncStaff(); };
    window.addEventListener('focus', onStaffUpdated);
    window.addEventListener('lunar-staff-updated', onStaffUpdated);
    window.addEventListener('storage', onStaffUpdated);
    const intervalId = window.setInterval(syncStaff, 4000);
    void syncStaff();

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onStaffUpdated);
      window.removeEventListener('lunar-staff-updated', onStaffUpdated);
      window.removeEventListener('storage', onStaffUpdated);
    };
  }, []);

  // Dynamic filter options derived strictly from existing staffList data (excluding Bartender)
  const roleOptions = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set(
          staffList
            .map((s) => s.role)
            .filter((r) => r && String(r).toLowerCase() !== 'bartender')
        )
      )
    ],
    [staffList]
  );
  const departmentOptions = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set(['Service', 'Kitchen', ...staffList.map((s) => s.department || 'Service')])
      )
    ],
    [staffList]
  );
  const shiftOptions = ['All', ...FORM_SHIFT_OPTIONS];

  // Metric cards computed from exact staffList data
  const metricCards = useMemo(() => {
    const activeCount = isAttendancePage
      ? staffList.filter((s) => getDutyStatus(s) === 'On Duty').length
      : staffList.filter((s) => s.status === 'Active').length;
    const deptCount = new Set(staffList.map((s) => s.department || 'Service')).size;
    const shiftCount = new Set(staffList.map((s) => s.shift).filter(Boolean)).size;

    return [
      {
        label: 'Total Staff',
        count: hasLiveStaffData ? String(staffList.length) : '—',
        icon: Users,
        bg: 'bg-[#FDF2F4]',
        text: 'text-[#8B1E3F]',
        border: 'border-[#F5D8DE]'
      },
      {
        label: isAttendancePage ? 'On Duty' : 'Active',
        count: hasLiveStaffData ? String(activeCount) : '—',
        icon: Check,
        bg: 'bg-[#DCFCE7]',
        text: 'text-[#16A34A]',
        border: 'border-[#BBF7D0]'
      },
      {
        label: 'Departments',
        count: hasLiveStaffData ? String(deptCount) : '—',
        icon: Briefcase,
        bg: 'bg-[#FEF3C7]',
        text: 'text-[#D97706]',
        border: 'border-[#FDE68A]'
      },
      {
        label: 'Shifts',
        count: hasLiveStaffData ? String(shiftCount) : '—',
        icon: Clock,
        bg: 'bg-[#F3E8FF]',
        text: 'text-[#9333EA]',
        border: 'border-[#E9D5FF]'
      }
    ];
  }, [staffList, isAttendancePage, hasLiveStaffData]);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Filtered & sorted staff
  const filteredStaff = useMemo(() => {
    const list = staffList.filter((s) => {
      if (roleFilter !== 'All' && s.role !== roleFilter) return false;
      if (departmentFilter !== 'All' && (s.department || 'Service') !== departmentFilter) return false;
      if (shiftFilter !== 'All') {
        if (normalizeShiftOption(s.shift) !== shiftFilter) return false;
      }
      if (statusFilter !== 'All') {
        const currentStatus = isAttendancePage ? getDutyStatus(s) : s.status;
        if (currentStatus !== statusFilter) return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchName = (s.name || '').toLowerCase().includes(q);
        const matchEmployeeId = getStaffEmployeeId(s).toLowerCase().includes(q);
        const matchEmail = (s.email || '').toLowerCase().includes(q);
        const matchRole = (s.role || '').toLowerCase().includes(q);
        const matchPhone = (s.phone || '').toLowerCase().includes(q);
        const matchShift = (s.shift || '').toLowerCase().includes(q);
        if (!matchName && !matchEmployeeId && !matchEmail && !matchRole && !matchPhone && !matchShift) return false;
      }
      return true;
    });

    if (!sortConfig.key) return list;

    return [...list].sort((a, b) => {
      const getVal = (item) => {
        if (sortConfig.key === 'department') return item.department || 'Service';
        if (sortConfig.key === 'status' && isAttendancePage) return getDutyStatus(item);
        return item[sortConfig.key] || '';
      };
      const valA = String(getVal(a)).toLowerCase();
      const valB = String(getVal(b)).toLowerCase();
      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [staffList, roleFilter, departmentFilter, shiftFilter, statusFilter, searchTerm, sortConfig, isAttendancePage]);

  const totalPages = Math.max(1, Math.ceil(filteredStaff.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const displayedStaff = filteredStaff.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);

  const handleResetFilters = () => {
    setSearchTerm('');
    setRoleFilter('All');
    setDepartmentFilter('All');
    setShiftFilter('All');
    setStatusFilter('All');
    setSortConfig({ key: null, direction: 'asc' });
    setCurrentPage(1);
    setOpenDropdown(null);
  };

  const handleOpenAdd = () => {
    setEditingStaff(null);
    setFormErrors({});
    setStaffForm({
      name: '',
      employeeId: '',
      email: '',
      role: 'waiter',
      department: 'Service',
      phone: '',
      shift: 'General',
      status: 'Active',
      attendanceStatus: 'On Duty',
      salary: '',
      joined: '',
      station: KITCHEN_STATION_OPTIONS[0],
      designation: DEFAULT_ROLE_DESIGNATIONS.waiter,
      shiftTime: WEEKDAY_SHIFT_TIME_OPTIONS[0],
      weekendShift: 'Morning',
      weekendShiftTime: WEEKEND_SHIFT_TIME_OPTIONS[0],
      experienceTenure: ''
    });
    setAddModalOpen(true);
  };

  const handleOpenEdit = (staff) => {
    setEditingStaff(staff);
    setFormErrors({});
    const parsedShift = parseDualShiftTime(staff.shiftTime, staff.shift);
    setStaffForm({
      name: sanitizeAlphabets(staff.name || ''),
      employeeId: sanitizeEmployeeId(getStaffEmployeeId(staff)),
      email: staff.email || '',
      role: staff.role || 'waiter',
      department: getDisplayDepartment(staff),
      phone: staff.phone || '',
      shift: isAdminRole(staff.role) ? (staff.shift || 'General') : parsedShift.weekdayShift,
      status: staff.status || 'Active',
      attendanceStatus: getDutyStatus(staff),
      salary: sanitizeSalaryNumber(staff.salary || ''),
      joined: toDateInputValue(staff.joined || ''),
      station: staff.station || KITCHEN_STATION_OPTIONS[0],
      designation: sanitizeAlphabets(getStaffDesignation(staff)),
      shiftTime: parsedShift.weekdayTime,
      weekendShift: parsedShift.weekendShift,
      weekendShiftTime: parsedShift.weekendTime,
      experienceTenure:
        staff.experienceTenure || (staff.joined ? `4 Years (Joined ${staff.joined})` : '')
    });
    setAddModalOpen(true);
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    const isAdmin = isAdminRole(staffForm.role);
    const isKitchen = isKitchenStaffRecord(staffForm);
    const nextErrors = {};

    const cleanName = staffForm.name.trim();
    if (!cleanName) {
      nextErrors.name = 'Employee Name is required.';
    } else if (!ALPHABET_REGEX.test(cleanName)) {
      nextErrors.name = 'Only alphabets are allowed.';
    }

    const cleanEmployeeId = sanitizeEmployeeId(staffForm.employeeId.trim());
    if (!isAdmin && cleanEmployeeId && cleanEmployeeId.length !== 8) {
      nextErrors.employeeId = 'Employee ID must be 8 characters (e.g. EMP-1006).';
    }

    const cleanEmail = staffForm.email.trim();
    if (!cleanEmail) {
      nextErrors.email = 'Email is required.';
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
      nextErrors.email = 'Enter a valid email (e.g. name@lunar.com).';
    }

    const cleanDesignation = staffForm.designation.trim();
    if (cleanDesignation && !ALPHABET_REGEX.test(cleanDesignation)) {
      nextErrors.designation = 'Only alphabets are allowed.';
    }

    const cleanSalary = sanitizeSalaryNumber(staffForm.salary.trim());
    if (!isAdmin && staffForm.salary.trim() && !SALARY_NUMBER_REGEX.test(cleanSalary)) {
      nextErrors.salary = 'Enter a valid numeric amount.';
    }

    const cleanJoinedIso = staffForm.joined.trim();
    if (!isAdmin && cleanJoinedIso && !/^\d{4}-\d{2}-\d{2}$/.test(cleanJoinedIso)) {
      nextErrors.joined = 'Select a valid joined date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }
    setFormErrors({});

    const roleKey = String(staffForm.role || 'waiter').trim().toLowerCase();
    const resolvedDesignation =
      cleanDesignation || DEFAULT_ROLE_DESIGNATIONS[roleKey] || '';
    const formattedSalary = cleanSalary ? `₹${cleanSalary}` : '';
    const formattedJoined = formatDisplayDate(cleanJoinedIso);
    const weekdayTimeOnly = String(staffForm.shiftTime || WEEKDAY_SHIFT_TIME_OPTIONS[0]).replace(/^.*?·\s*/, '');
    const weekendTimeOnly = String(staffForm.weekendShiftTime || WEEKEND_SHIFT_TIME_OPTIONS[0]).replace(/^.*?·\s*/, '');
    const combinedShiftTime = `Tue-Fri (${staffForm.shift}): ${weekdayTimeOnly} | Sat-Sun (${staffForm.weekendShift}): ${weekendTimeOnly}`;
    const nonAdminFields = !isAdmin
      ? {
          shiftTime: combinedShiftTime.slice(0, 100),
          salary: formattedSalary,
          joined: formattedJoined
        }
      : {};
    const kitchenFields = isKitchen
      ? {
          station: staffForm.station || KITCHEN_STATION_OPTIONS[0],
          experienceTenure: staffForm.experienceTenure.trim()
        }
      : {};

    let memberToSave;
    if (editingStaff) {
      const existing = staffList.find((staff) => String(staff.id) === String(editingStaff.id));
      if (!existing) {
        setFormErrors({ api: 'This staff member is no longer in the shared staff list. Refreshing the list; please try again.' });
        void getStaff().then((response) => {
          if (response.ok && Array.isArray(response.data)) {
            setStaffList(response.data);
            saveAdminStaff(response.data);
          }
        });
        return;
      }
      memberToSave = {
        ...existing,
        name: cleanName,
        employeeId: isAdmin
          ? ''
          : (cleanEmployeeId || existing.employeeId || `EMP-${1000 + (Number(editingStaff.id) || 0)}`),
        email: cleanEmail,
        role: staffForm.role.trim() || 'waiter',
        department: staffForm.department.trim() || 'Service',
        phone: staffForm.phone.trim() || '+91 98765 00000',
        shift: isAdmin ? (staffForm.shift.trim() || 'General') : normalizeShiftOption(staffForm.shift),
        designation: resolvedDesignation,
        status: isAttendancePage ? existing.status : staffForm.status,
        attendanceStatus: isAttendancePage
          ? staffForm.attendanceStatus
          : (staffForm.status === 'Inactive' ? 'Off Duty' : (existing.attendanceStatus || 'On Duty')),
        ...nonAdminFields,
        ...kitchenFields
      };
    } else {
      const nextId = staffList.reduce((max, s) => Math.max(max, Number(s.id) || 0), 0) + 1;
      memberToSave = {
        id: nextId,
        name: cleanName,
        employeeId: isAdmin ? '' : (cleanEmployeeId || `EMP-${1000 + nextId}`),
        email: cleanEmail,
        role: staffForm.role.trim() || 'waiter',
        department: staffForm.department.trim() || 'Service',
        phone: staffForm.phone.trim() || '+91 98765 00000',
        shift: isAdmin ? (staffForm.shift.trim() || 'General') : normalizeShiftOption(staffForm.shift),
        designation: resolvedDesignation,
        status: isAttendancePage ? 'Active' : staffForm.status,
        attendanceStatus: isAttendancePage
          ? staffForm.attendanceStatus
          : (staffForm.status === 'Inactive' ? 'Off Duty' : 'On Duty'),
        ...nonAdminFields,
        ...kitchenFields
      };
    }

    setSavingStaff(true);
    try {
      const response = editingStaff
        ? await updateStaff(editingStaff.id, memberToSave)
        : await createStaff(memberToSave);
      if (editingStaff && response?.fallback) {
        const queued = queuePendingStaffUpdate(memberToSave, editingStaff.id, editingStaff.email);
        if (!queued) {
          setFormErrors({ api: 'The staff database is unavailable and this change could not be saved on this device.' });
          return;
        }

        const updated = staffList.map((staff) =>
          String(staff.id) === String(editingStaff.id) ? memberToSave : staff
        );
        setStaffList(updated);
        saveAdminStaff(updated);
        setStaffSyncError(STAFF_SYNC_PENDING_MESSAGE);
        window.dispatchEvent(new Event('lunar-staff-updated'));
        setAddModalOpen(false);
        setEditingStaff(null);
        return;
      }
      if (!response.ok || !response.data?.id) {
        const serverError = getStaffApiError(response, cleanEmail);
        setFormErrors({ api: serverError || 'Staff changes could not be saved to the database. Please retry.' });
        return;
      }

      const savedMember = response.data;
      if (editingStaff) clearPendingStaffUpdate(editingStaff.id);
      const updated = editingStaff
        ? staffList.map((staff) => String(staff.id) === String(editingStaff.id) ? savedMember : staff)
        : [savedMember, ...staffList];
      setStaffList(updated);
      if (!editingStaff) setCurrentPage(1);
      saveAdminStaff(updated);
      setStaffSyncError('');
      window.dispatchEvent(new Event('lunar-staff-updated'));
      setAddModalOpen(false);
      setEditingStaff(null);
    } catch {
      setFormErrors({ api: 'Staff changes could not be saved to the database. Check the connection and retry.' });
    } finally {
      setSavingStaff(false);
    }
  };

  const pageHeading =
    activeSubTab === 'roles-permissions'
      ? 'Executive Roles & Permissions'
      : activeSubTab === 'attendance'
      ? 'Daily Attendance & Shifts'
      : 'Staff Directory & Personnel';

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken animate-in fade-in duration-200">
      {/* 1. Page Header matching Reference Image 2 */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
            {pageHeading}
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#7A6E71] mt-1">
            Manage service waitstaff, chefs, managers, and access levels.
          </p>
          {staffSyncError && (
            <p role="alert" className="text-xs font-semibold text-[#B91C1C] mt-2">
              {staffSyncError}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] transition-colors shadow-xs cursor-pointer select-none"
        >
          <Plus size={15} />
          <span>Add Staff</span>
        </button>
      </div>

      {/* 2. Top 4 Metric Cards matching Reference Image 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metricCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-[#EFE6DE] p-4 shadow-2xs flex items-center gap-4 transition-all"
            >
              <div className={`w-10 h-10 rounded-full ${card.bg} ${card.text} border ${card.border} flex items-center justify-center shrink-0`}>
                <Icon className="w-5 h-5 stroke-[2]" />
              </div>
              <div>
                <p className="text-xs font-normal text-[#7A6E71] leading-none">
                  {card.label}
                </p>
                <h3 className="text-2xl font-bold text-[#2D151E] mt-1.5 leading-tight tracking-tight">
                  {card.count}
                </h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Unified Table Container matching Reference Image 2 */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-2xs overflow-visible">
        {/* Search & Filter Controls */}
        <div className="p-5 pb-4 space-y-3.5">
          {/* Row 1: Full-width Search Input */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-[#A99B9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Search by employee name, email, role, or phone..."
              className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] placeholder-[#A99B9A] focus:outline-none focus:border-[#5B1123]/50 focus:ring-1 focus:ring-[#5B1123]/20 transition-all font-medium"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => { setSearchTerm(''); setCurrentPage(1); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Row 2: Wide Pill Dropdowns + Reset Button */}
          <div ref={filterControlsRef} className="flex flex-wrap lg:flex-nowrap items-center gap-3 justify-between w-full">
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              {/* Dropdown 1: Role */}
              <div className="relative flex-1 min-w-[130px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'role' ? null : 'role')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    roleFilter !== 'All'
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{roleFilter === 'All' ? 'Role' : roleFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'role' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[170px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                    {roleOptions.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => { setRoleFilter(r); setCurrentPage(1); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {r === 'All' ? 'All Roles' : r}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 2: Department */}
              <div className="relative flex-1 min-w-[135px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'department' ? null : 'department')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    departmentFilter !== 'All'
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{departmentFilter === 'All' ? 'Department' : departmentFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'department' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[170px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                    {departmentOptions.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => { setDepartmentFilter(d); setCurrentPage(1); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {d === 'All' ? 'All Departments' : d}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 3: Shift */}
              <div className="relative flex-1 min-w-[140px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'shift' ? null : 'shift')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    shiftFilter !== 'All'
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{shiftFilter === 'All' ? 'Shift' : shiftFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'shift' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[190px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                    {shiftOptions.map((sh) => (
                      <button
                        key={sh}
                        type="button"
                        onClick={() => { setShiftFilter(sh); setCurrentPage(1); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {sh === 'All' ? 'All Shifts' : sh}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 4: Status */}
              <div className="relative flex-1 min-w-[120px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'status' ? null : 'status')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    statusFilter !== 'All'
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{statusFilter === 'All' ? 'Status' : statusFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'status' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                    {(isAttendancePage ? ['All', ...ATTENDANCE_STATUS_OPTIONS] : ['All', 'Active', 'Inactive']).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => { setStatusFilter(st); setCurrentPage(1); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {st === 'All' ? 'All Status' : st}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Reset Pill Button */}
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

        {/* Table matching Reference Image 2 */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#F5D8DE] text-[11px] font-bold uppercase tracking-wider select-none">
                <th onClick={() => handleSort('name')} className="py-3.5 px-6 whitespace-nowrap text-left cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>EMPLOYEE</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('role')} className="py-3.5 px-4 whitespace-nowrap text-left cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>ROLE</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('department')} className="py-3.5 px-4 whitespace-nowrap text-left cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>DEPARTMENT</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('phone')} className="py-3.5 px-4 whitespace-nowrap text-left cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>PHONE</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('shift')} className="py-3.5 px-4 whitespace-nowrap text-left cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>SHIFT</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th onClick={() => handleSort('status')} className="py-3.5 px-4 whitespace-nowrap text-left cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <span>STATUS</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="py-3.5 px-6 whitespace-nowrap text-right">
                  <span>ACTION</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {displayedStaff.length > 0 ? (
                displayedStaff.map((s, idx) => (
                  <tr key={s.id || idx} className="hover:bg-[#FAF4F0]/60 transition-colors">
                    {/* Employee */}
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#FAF0EB] text-[#7E1D31] font-bold flex items-center justify-center shrink-0 border border-[#EADBCC]">
                          {s.name?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-[#2D151E]">{s.name}</p>
                          <p className="text-[11px] text-[#7A6E71]">{s.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Role Pill Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-left">
                      <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold bg-[#FDF0F3] text-[#8B1E3F] border border-[#F5D8DE]">
                        {s.role}
                      </span>
                    </td>

                    {/* Department */}
                    <td className="py-3.5 px-4 font-medium text-xs text-[#2D151E] whitespace-nowrap text-left">
                      {s.department || 'Service'}
                    </td>

                    {/* Phone */}
                    <td className="py-3.5 px-4 font-medium text-xs text-[#7A6E71] whitespace-nowrap text-left">
                      {s.phone}
                    </td>

                    {/* Shift */}
                    <td className="py-3.5 px-4 font-medium text-xs text-[#2D151E] whitespace-nowrap text-left">
                      {isAttendancePage ? normalizeShiftOption(s.shift) : s.shift}
                    </td>

                    {/* Status Pill Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-left">
                      {isAttendancePage ? (() => {
                        const duty = getDutyStatus(s);
                        if (duty === 'On Duty') {
                          return (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                              <span>On Duty</span>
                            </span>
                          );
                        }
                        if (duty === 'On Leave') {
                          return (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
                              <span>On Leave</span>
                            </span>
                          );
                        }
                        return (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3F4F6] text-[#6B7280] border border-[#E5E7EB]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#6B7280]" />
                            <span>Off Duty</span>
                          </span>
                        );
                      })() : s.status === 'Active' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
                          <Check size={12} strokeWidth={2.5} />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                          <X size={12} strokeWidth={2.5} />
                          <span>{s.status || 'Inactive'}</span>
                        </span>
                      )}
                    </td>

                    {/* Action: View & Edit Buttons */}
                    <td className="py-3.5 px-6 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setViewingStaff(s);
                            setViewModalTab('details');
                            setAttendancePeriod('week');
                          }}
                          className="inline-flex items-center px-4 py-1 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] hover:border-[#5B1123]/40 transition-colors cursor-pointer shadow-2xs"
                        >
                          View
                        </button>
                        {!(isManagerPortal && ['admin', 'manager'].includes(String(s.role || '').trim().toLowerCase())) && (
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(s)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] hover:text-[#5B1123] transition-colors cursor-pointer shadow-2xs"
                          >
                            <Pencil size={12} className="text-[#6C5A59]" />
                            <span>Edit</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#7A6E71]">
                    No staff members found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar matching Reference Image 2 */}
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

      {/* View Staff Details Modal */}
      {viewingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className={`bg-white rounded-3xl border border-[#EFE6DE] p-6 w-full shadow-2xl space-y-5 ${
            isAttendancePage ? 'max-w-lg' : 'max-w-md'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#5B1123] text-white font-bold flex items-center justify-center text-sm">
                  {viewingStaff.name?.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#33151C]">{viewingStaff.name}</h3>
                  <p className="text-[11px] text-[#7A6E71]">{viewingStaff.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingStaff(null)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {isAttendancePage && (
              <div className="flex items-center gap-2 p-1 rounded-full bg-[#FAF4F0] border border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => setViewModalTab('details')}
                  className={`flex-1 py-1.5 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    viewModalTab === 'details'
                      ? 'bg-[#5B1123] text-white shadow-2xs'
                      : 'text-[#6C5A59] hover:text-[#33151C]'
                  }`}
                >
                  Staff Details
                </button>
                <button
                  type="button"
                  onClick={() => setViewModalTab('attendance')}
                  className={`flex-1 py-1.5 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    viewModalTab === 'attendance'
                      ? 'bg-[#5B1123] text-white shadow-2xs'
                      : 'text-[#6C5A59] hover:text-[#33151C]'
                  }`}
                >
                  Attendance Report
                </button>
              </div>
            )}

            {(!isAttendancePage || viewModalTab === 'details') ? (() => {
              const roleKey = String(viewingStaff.role || '').toLowerCase();
              const isAdminCard = roleKey === 'admin';
              const isKitchenCard = isKitchenStaffRecord(viewingStaff);
              const designationLabel = getStaffDesignation(viewingStaff) || null;
              const displayDepartment = getDisplayDepartment(viewingStaff);
              const kitchenStation = viewingStaff.station || KITCHEN_STATION_OPTIONS[0];
              const kitchenShiftTime = normalizeShiftTime(viewingStaff.shiftTime, viewingStaff.shift);
              const kitchenExperienceTenure =
                viewingStaff.experienceTenure ||
                (viewingStaff.joined ? `4 Years (Joined ${viewingStaff.joined})` : '—');
              const displayStatus = isAttendancePage ? getDutyStatus(viewingStaff) : viewingStaff.status;

              return (
                <div className="space-y-2.5 text-xs max-h-[58vh] overflow-y-auto pr-1">
                  {!isAdminCard && getStaffEmployeeId(viewingStaff) && (
                    <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                      <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                        <Users size={13} /> Employee ID
                      </span>
                      <span className="font-semibold text-[#33151C]">{getStaffEmployeeId(viewingStaff)}</span>
                    </div>
                  )}
                  <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                    <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                      <Mail size={13} /> Email
                    </span>
                    <span className="font-semibold text-[#33151C]">{viewingStaff.email}</span>
                  </div>
                  <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                    <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                      <Phone size={13} /> Phone
                    </span>
                    <span className="font-semibold text-[#33151C]">{viewingStaff.phone}</span>
                  </div>
                  <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                    <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                      <Briefcase size={13} /> Department
                    </span>
                    <span className="font-semibold text-[#33151C]">{displayDepartment}</span>
                  </div>
                  {isKitchenCard && (
                    <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                      <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                        <UtensilsCrossed size={13} /> Station
                      </span>
                      <span className="font-semibold text-[#33151C]">{kitchenStation}</span>
                    </div>
                  )}
                  {designationLabel && (
                    <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                      <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                        <ShieldCheck size={13} /> Designation
                      </span>
                      <span className="font-semibold text-[#33151C]">{designationLabel}</span>
                    </div>
                  )}
                  {isAdminCard ? (
                    <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                      <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                        <Clock size={13} /> Shift
                      </span>
                      <span className="font-semibold text-[#33151C]">{viewingStaff.shift}</span>
                    </div>
                  ) : (() => {
                    const parsedViewShift = parseDualShiftTime(viewingStaff.shiftTime, viewingStaff.shift);
                    return (
                      <>
                        <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                          <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                            <Clock size={13} /> Shift (Tue - Fri)
                          </span>
                          <span className="font-semibold text-[#33151C]">{parsedViewShift.weekdayShift}</span>
                        </div>
                        <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                          <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                            <Clock size={13} /> Shift Time (Tue - Fri)
                          </span>
                          <span className="font-semibold text-[#33151C]">{parsedViewShift.weekdayTime}</span>
                        </div>
                        <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                          <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                            <Clock size={13} /> Shift (Sat - Sun)
                          </span>
                          <span className="font-semibold text-[#33151C]">{parsedViewShift.weekendShift}</span>
                        </div>
                        <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                          <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                            <Clock size={13} /> Shift Time (Sat - Sun)
                          </span>
                          <span className="font-semibold text-[#33151C]">{parsedViewShift.weekendTime}</span>
                        </div>
                      </>
                    );
                  })()}
                  {!isAdminCard && (
                    <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                      <span className="text-[#7A6E71]">Salary</span>
                      <span className="font-semibold text-[#33151C]">{viewingStaff.salary || '—'}</span>
                    </div>
                  )}
                  {!isAdminCard && (
                    <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                      <span className="text-[#7A6E71]">Joined</span>
                      <span className="font-semibold text-[#33151C]">{viewingStaff.joined || '—'}</span>
                    </div>
                  )}
                  {isKitchenCard && (
                    <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                      <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                        <Calendar size={13} /> Experience & Tenure
                      </span>
                      <span className="font-semibold text-[#33151C]">{kitchenExperienceTenure}</span>
                    </div>
                  )}
                  <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                    <span className="text-[#7A6E71] inline-flex items-center gap-1.5">
                      <ShieldCheck size={13} /> Status
                    </span>
                    <span className={`font-bold ${
                      displayStatus === 'Active' || displayStatus === 'On Duty'
                        ? 'text-[#16A34A]'
                        : displayStatus === 'On Leave'
                        ? 'text-[#2563EB]'
                        : displayStatus === 'Off Duty'
                        ? 'text-[#6B7280]'
                        : 'text-[#DC2626]'
                    }`}>
                      {displayStatus}
                    </span>
                  </div>
                </div>
              );
            })() : (() => {
              const report = buildStaffAttendanceReport(viewingStaff);
              const activePeriodData = report[attendancePeriod] || report.week;
              const { summary, rows } = activePeriodData;

              return (
                <div className="space-y-4 text-xs">
                  {/* Week / Month / Year Period Switcher */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide">
                      Period Summary
                    </span>
                    <div className="inline-flex items-center gap-1.5">
                      {[
                        { id: 'week', label: 'Week' },
                        { id: 'month', label: 'Month' },
                        { id: 'year', label: 'Year' }
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setAttendancePeriod(p.id)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                            attendancePeriod === p.id
                              ? 'bg-[#5B1123] text-white border-[#5B1123]'
                              : 'bg-white text-[#33151C] border-[#EFE6DE] hover:border-[#5B1123]/40'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Summary Metrics */}
                  <div className="grid grid-cols-4 gap-2">
                    <div className="p-2.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-center">
                      <p className="text-[10px] font-semibold text-[#15803D]">Present</p>
                      <p className="text-base font-bold text-[#16A34A] mt-0.5">{summary.present}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-center">
                      <p className="text-[10px] font-semibold text-[#1D4ED8]">On Leave</p>
                      <p className="text-base font-bold text-[#2563EB] mt-0.5">{summary.onLeave}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-center">
                      <p className="text-[10px] font-semibold text-[#4B5563]">Off Duty</p>
                      <p className="text-base font-bold text-[#6B7280] mt-0.5">{summary.offDuty}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FDF2F4] border border-[#F5D8DE] text-center">
                      <p className="text-[10px] font-semibold text-[#8B1E3F]">Rate</p>
                      <p className="text-base font-bold text-[#5B1123] mt-0.5">{summary.rate}%</p>
                    </div>
                  </div>

                  {/* Detailed Period Table */}
                  <div className="border border-[#EFE6DE] rounded-2xl overflow-hidden">
                    <div className="max-h-60 overflow-y-auto">
                      {attendancePeriod === 'week' && (
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="sticky top-0 bg-[#FDF2F4] text-[#5B1123] text-[10px] font-bold uppercase tracking-wider">
                            <tr>
                              <th className="py-2.5 px-3">Day</th>
                              <th className="py-2.5 px-3">Shift / Timing</th>
                              <th className="py-2.5 px-3 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE6DE]/70">
                            {rows.map((r) => (
                              <tr key={r.day} className="hover:bg-[#FAF4F0]/60">
                                <td className="py-2.5 px-3">
                                  <p className="font-semibold text-[#2D151E]">{r.day}</p>
                                  <p className="text-[10px] text-[#7A6E71]">{r.date}</p>
                                </td>
                                <td className="py-2.5 px-3">
                                  <p className="font-medium text-[#33151C]">{r.shift}</p>
                                  <p className="text-[10px] text-[#7A6E71]">{r.timing}</p>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                    r.status === 'Present'
                                      ? 'bg-[#DCFCE7] text-[#16A34A]'
                                      : r.status === 'On Leave'
                                      ? 'bg-[#EFF6FF] text-[#2563EB]'
                                      : 'bg-[#F3F4F6] text-[#6B7280]'
                                  }`}>
                                    {r.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}

                      {attendancePeriod === 'month' && (
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="sticky top-0 bg-[#FDF2F4] text-[#5B1123] text-[10px] font-bold uppercase tracking-wider">
                            <tr>
                              <th className="py-2.5 px-3">Week</th>
                              <th className="py-2.5 px-2.5 text-center">Present</th>
                              <th className="py-2.5 px-2.5 text-center">Leave</th>
                              <th className="py-2.5 px-2.5 text-center">Off</th>
                              <th className="py-2.5 px-3 text-right">Rate</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE6DE]/70">
                            {rows.map((r) => (
                              <tr key={r.week} className="hover:bg-[#FAF4F0]/60">
                                <td className="py-2.5 px-3 font-semibold text-[#2D151E]">{r.week}</td>
                                <td className="py-2.5 px-2.5 text-center font-bold text-[#16A34A]">{r.present}</td>
                                <td className="py-2.5 px-2.5 text-center font-bold text-[#2563EB]">{r.onLeave}</td>
                                <td className="py-2.5 px-2.5 text-center font-semibold text-[#6B7280]">{r.offDuty}</td>
                                <td className="py-2.5 px-3 text-right font-semibold text-[#5B1123]">{r.rate}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}

                      {attendancePeriod === 'year' && (
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="sticky top-0 bg-[#FDF2F4] text-[#5B1123] text-[10px] font-bold uppercase tracking-wider">
                            <tr>
                              <th className="py-2.5 px-3">Month</th>
                              <th className="py-2.5 px-2.5 text-center">Present</th>
                              <th className="py-2.5 px-2.5 text-center">Leave</th>
                              <th className="py-2.5 px-2.5 text-center">Off</th>
                              <th className="py-2.5 px-3 text-right">Rate</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE6DE]/70">
                            {rows.map((r) => (
                              <tr key={r.month} className="hover:bg-[#FAF4F0]/60">
                                <td className="py-2.5 px-3 font-semibold text-[#2D151E]">{r.month}</td>
                                <td className="py-2.5 px-2.5 text-center font-bold text-[#16A34A]">{r.present}</td>
                                <td className="py-2.5 px-2.5 text-center font-bold text-[#2563EB]">{r.onLeave}</td>
                                <td className="py-2.5 px-2.5 text-center font-semibold text-[#6B7280]">{r.offDuty}</td>
                                <td className="py-2.5 px-3 text-right font-semibold text-[#5B1123]">{r.rate}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingStaff(null)}
                className="px-5 py-2 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Staff Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-[#5B1123] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-white/80">Staff Directory</span>
                <h3 className="text-lg font-bold tracking-tight">
                  {editingStaff ? `Edit: ${editingStaff.name}` : 'Add New Staff Member'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => { setAddModalOpen(false); setEditingStaff(null); }}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} noValidate className="p-6 space-y-3.5 text-xs max-h-[82vh] overflow-y-auto">
              {formErrors.api && (
                <p role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]">
                  {formErrors.api}
                </p>
              )}
              <div className={isAdminRole(staffForm.role) ? '' : 'grid grid-cols-2 gap-3'}>
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                    Employee Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={staffForm.name}
                    onChange={(e) => {
                      setStaffForm({ ...staffForm, name: sanitizeAlphabets(e.target.value) });
                      if (formErrors.name) setFormErrors({ ...formErrors, name: '' });
                    }}
                    placeholder="e.g. Riya Verma"
                    className={`w-full px-3.5 py-2 rounded-xl border text-[#33151C] focus:outline-none focus:border-[#5B1123] ${
                      formErrors.name ? 'border-[#DC2626]' : 'border-[#EFE6DE]'
                    }`}
                  />
                  {formErrors.name && (
                    <p className="text-[10px] text-[#DC2626] mt-1 font-medium">{formErrors.name}</p>
                  )}
                </div>
                {!isAdminRole(staffForm.role) && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                      Employee ID
                    </label>
                    <input
                      type="text"
                      maxLength={8}
                      value={staffForm.employeeId}
                      onChange={(e) => {
                        setStaffForm({ ...staffForm, employeeId: sanitizeEmployeeId(e.target.value) });
                        if (formErrors.employeeId) setFormErrors({ ...formErrors, employeeId: '' });
                      }}
                      placeholder="e.g. EMP-1006"
                      className={`w-full px-3.5 py-2 rounded-xl border text-[#33151C] focus:outline-none focus:border-[#5B1123] ${
                        formErrors.employeeId ? 'border-[#DC2626]' : 'border-[#EFE6DE]'
                      }`}
                    />
                    {formErrors.employeeId && (
                      <p className="text-[10px] text-[#DC2626] mt-1 font-medium">{formErrors.employeeId}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={staffForm.email}
                    onChange={(e) => {
                      setStaffForm({ ...staffForm, email: e.target.value });
                      if (formErrors.email) setFormErrors({ ...formErrors, email: '' });
                    }}
                    placeholder="name@lunar.com"
                    className={`w-full px-3.5 py-2 rounded-xl border text-[#33151C] focus:outline-none focus:border-[#5B1123] ${
                      formErrors.email ? 'border-[#DC2626]' : 'border-[#EFE6DE]'
                    }`}
                  />
                  {formErrors.email && (
                    <p className="text-[10px] text-[#DC2626] mt-1 font-medium">{formErrors.email}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                    placeholder="+91 98765 00000"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                    Role
                  </label>
                  <select
                    value={staffForm.role}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      const prevDefault = DEFAULT_ROLE_DESIGNATIONS[String(staffForm.role || '').toLowerCase()];
                      const nextDefault = DEFAULT_ROLE_DESIGNATIONS[String(nextRole || '').toLowerCase()] || '';
                      const shouldUpdateDesig = !staffForm.designation || staffForm.designation === prevDefault;
                      setStaffForm({
                        ...staffForm,
                        role: nextRole,
                        designation: shouldUpdateDesig ? nextDefault : staffForm.designation
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                  >
                    <option value="waiter">waiter</option>
                    <option value="kitchen">kitchen</option>
                    <option value="receptionist">receptionist</option>
                    <option value="manager">manager</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                    Department
                  </label>
                  {isAdminRole(staffForm.role) ? (
                    <input
                      type="text"
                      value={staffForm.department}
                      onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
                      placeholder="Service"
                      className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                    />
                  ) : (
                    <select
                      value={staffForm.department}
                      onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                    >
                      {FORM_DEPARTMENT_OPTIONS.map((dept) => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                      {staffForm.department && !FORM_DEPARTMENT_OPTIONS.includes(staffForm.department) && (
                        <option value={staffForm.department}>{staffForm.department}</option>
                      )}
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                    {isAdminRole(staffForm.role) ? 'Shift' : 'Shift (Tue - Fri)'}
                  </label>
                  {isAdminRole(staffForm.role) ? (
                    <input
                      type="text"
                      value={staffForm.shift}
                      onChange={(e) => setStaffForm({ ...staffForm, shift: e.target.value })}
                      placeholder="General"
                      className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                    />
                  ) : (
                    <select
                      value={staffForm.shift}
                      onChange={(e) => setStaffForm({ ...staffForm, shift: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                    >
                      {FORM_SHIFT_OPTIONS.map((sh) => (
                        <option key={sh} value={sh}>{sh}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                    Status
                  </label>
                  {isAttendancePage ? (
                    <select
                      value={staffForm.attendanceStatus}
                      onChange={(e) => setStaffForm({ ...staffForm, attendanceStatus: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                    >
                      {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={staffForm.status}
                      onChange={(e) => setStaffForm({ ...staffForm, status: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  )}
                </div>
              </div>

              {isAdminRole(staffForm.role) && (
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={staffForm.designation}
                    onChange={(e) => {
                      setStaffForm({ ...staffForm, designation: sanitizeAlphabets(e.target.value) });
                      if (formErrors.designation) setFormErrors({ ...formErrors, designation: '' });
                    }}
                    placeholder="Admin"
                    className={`w-full px-3.5 py-2 rounded-xl border text-[#33151C] focus:outline-none focus:border-[#5B1123] ${
                      formErrors.designation ? 'border-[#DC2626]' : 'border-[#EFE6DE]'
                    }`}
                  />
                  {formErrors.designation && (
                    <p className="text-[10px] text-[#DC2626] mt-1 font-medium">{formErrors.designation}</p>
                  )}
                </div>
              )}

              {!isAdminRole(staffForm.role) && isKitchenStaffRecord(staffForm) && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                        Station
                      </label>
                      <select
                        value={staffForm.station}
                        onChange={(e) => setStaffForm({ ...staffForm, station: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                      >
                        {KITCHEN_STATION_OPTIONS.map((stn) => (
                          <option key={stn} value={stn}>{stn}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                        Designation
                      </label>
                      <select
                        value={staffForm.designation}
                        onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                      >
                        {KITCHEN_DESIGNATION_OPTIONS.map((desig) => (
                          <option key={desig} value={desig}>{desig}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                        Shift Time (Tue - Fri)
                      </label>
                      <select
                        value={staffForm.shiftTime}
                        onChange={(e) => setStaffForm({ ...staffForm, shiftTime: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                      >
                        {WEEKDAY_SHIFT_TIME_OPTIONS.map((time) => (
                          <option key={time} value={time}>{time}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                        Experience & Tenure
                      </label>
                      <input
                        type="text"
                        value={staffForm.experienceTenure}
                        onChange={(e) => setStaffForm({ ...staffForm, experienceTenure: e.target.value })}
                        placeholder="4 Years (Joined 10 Feb 2024)"
                        className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                      />
                    </div>
                  </div>
                </>
              )}

              {!isAdminRole(staffForm.role) && !isKitchenStaffRecord(staffForm) && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                      Designation
                    </label>
                    <input
                      type="text"
                      value={staffForm.designation}
                      onChange={(e) => {
                        setStaffForm({ ...staffForm, designation: sanitizeAlphabets(e.target.value) });
                        if (formErrors.designation) setFormErrors({ ...formErrors, designation: '' });
                      }}
                      placeholder={DEFAULT_ROLE_DESIGNATIONS[String(staffForm.role || '').toLowerCase()] || 'Designation'}
                      className={`w-full px-3.5 py-2 rounded-xl border text-[#33151C] focus:outline-none focus:border-[#5B1123] ${
                        formErrors.designation ? 'border-[#DC2626]' : 'border-[#EFE6DE]'
                      }`}
                    />
                    {formErrors.designation && (
                      <p className="text-[10px] text-[#DC2626] mt-1 font-medium">{formErrors.designation}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                      Shift Time (Tue - Fri)
                    </label>
                    <select
                      value={staffForm.shiftTime}
                      onChange={(e) => setStaffForm({ ...staffForm, shiftTime: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                    >
                      {WEEKDAY_SHIFT_TIME_OPTIONS.map((time) => (
                        <option key={time} value={time}>{time}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {!isAdminRole(staffForm.role) && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                      Shift (Sat - Sun)
                    </label>
                    <select
                      value={staffForm.weekendShift}
                      onChange={(e) => setStaffForm({ ...staffForm, weekendShift: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                    >
                      {FORM_SHIFT_OPTIONS.map((sh) => (
                        <option key={sh} value={sh}>{sh}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                      Shift Time (Sat - Sun)
                    </label>
                    <select
                      value={staffForm.weekendShiftTime}
                      onChange={(e) => setStaffForm({ ...staffForm, weekendShiftTime: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                    >
                      {WEEKEND_SHIFT_TIME_OPTIONS.map((time) => (
                        <option key={time} value={time}>{time}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {!isAdminRole(staffForm.role) && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                      Salary
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#33151C] font-semibold select-none">
                        ₹
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={staffForm.salary}
                        onChange={(e) => {
                          setStaffForm({ ...staffForm, salary: sanitizeSalaryNumber(e.target.value) });
                          if (formErrors.salary) setFormErrors({ ...formErrors, salary: '' });
                        }}
                        placeholder="45,000"
                        className={`w-full pl-7 pr-3.5 py-2 rounded-xl border text-[#33151C] focus:outline-none focus:border-[#5B1123] ${
                          formErrors.salary ? 'border-[#DC2626]' : 'border-[#EFE6DE]'
                        }`}
                      />
                    </div>
                    {formErrors.salary && (
                      <p className="text-[10px] text-[#DC2626] mt-1 font-medium">{formErrors.salary}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1">
                      Joined
                    </label>
                    <input
                      type="date"
                      value={staffForm.joined}
                      onChange={(e) => {
                        setStaffForm({ ...staffForm, joined: e.target.value });
                        if (formErrors.joined) setFormErrors({ ...formErrors, joined: '' });
                      }}
                      className={`w-full px-3.5 py-2 rounded-xl border text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123] ${
                        formErrors.joined ? 'border-[#DC2626]' : 'border-[#EFE6DE]'
                      }`}
                    />
                    {formErrors.joined && (
                      <p className="text-[10px] text-[#DC2626] mt-1 font-medium">{formErrors.joined}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => { setAddModalOpen(false); setEditingStaff(null); }}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] font-semibold text-gray-700 hover:bg-[#FAF4F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStaff}
                  className="px-5 py-2 rounded-xl bg-[#5B1123] text-white font-semibold hover:bg-[#73162C] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {savingStaff ? 'Saving…' : editingStaff ? 'Save Changes' : 'Save Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffDirectoryAdmin;

