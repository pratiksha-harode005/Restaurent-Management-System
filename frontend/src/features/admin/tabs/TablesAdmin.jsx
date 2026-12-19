import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  ChevronDown, 
  RotateCcw, 
  X, 
  Check, 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsUpDown,
  ArrowUpDown,
  Users,
  UserCheck,
  Calendar
} from 'lucide-react';

// Custom icons matching Image 1
const TableDiningIcon = ({ size = 16, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M3 8h18" />
    <path d="M5 8v10" />
    <path d="M19 8v10" />
    <path d="M5 12h14" />
  </svg>
);

const OccupiedChairIcon = ({ size = 14, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3" />
    <path d="M3 16a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2H3v-2Z" />
    <path d="M6 18v3" />
    <path d="M18 18v3" />
  </svg>
);

const TABLE_WAITER_STORAGE_KEY = 'lunar_table_waiter_assignments_v1';

const WAITER_STAFF_OPTIONS = [
  'Rohit',
  'Rahul Mehta',
  'Priya Nair',
  'Amit Sharma',
  'Vikas Verma',
  'Pooja Singh',
  'Unassigned'
];

const WORK_SHIFT_OPTIONS = ['Morning', 'Evening'];
const WEEKDAY_SHIFT_TIME_OPTIONS = ['10:00 AM - 03:00 PM', '03:00 PM - 09:00 PM'];
const DEFAULT_WEEKDAY_TIME_BY_SHIFT = {
  Morning: '10:00 AM - 03:00 PM',
  Evening: '03:00 PM - 09:00 PM'
};
const DEFAULT_WEEKEND_TIME_BY_SHIFT = {
  Morning: '09:00 AM - 02:00 PM',
  Evening: '02:00 PM - 10:00 PM'
};
const WEEKDAY_WORKING_DAYS = ['Tue', 'Wed', 'Thu', 'Fri'];
const WEEKEND_WORKING_DAYS = ['Sat', 'Sun'];
const WORKING_DAY_OPTIONS = [...WEEKDAY_WORKING_DAYS, ...WEEKEND_WORKING_DAYS];
const DEFAULT_SHIFT = 'Morning';
const DEFAULT_SHIFT_TIME = DEFAULT_WEEKDAY_TIME_BY_SHIFT[DEFAULT_SHIFT];
const DEFAULT_WORKING_DAYS = [...WORKING_DAY_OPTIONS];
const getDefaultShiftTime = (shift) => DEFAULT_WEEKDAY_TIME_BY_SHIFT[shift] || DEFAULT_SHIFT_TIME;
const getDefaultWeekendTime = (shift) => DEFAULT_WEEKEND_TIME_BY_SHIFT[shift] || DEFAULT_WEEKEND_TIME_BY_SHIFT[DEFAULT_SHIFT];
const hasWeekdayDays = (days) => Array.isArray(days) && days.some((day) => WEEKDAY_WORKING_DAYS.includes(day));
const hasWeekendDays = (days) => Array.isArray(days) && days.some((day) => WEEKEND_WORKING_DAYS.includes(day));
const getShiftForTime = (time) =>
  WEEKDAY_SHIFT_TIME_OPTIONS[0] === time ? 'Morning' : 'Evening';
const normalizeShift = (shift) => {
  if (shift === 'Morning' || shift === 'General Shift' || shift === 'Weekday Shift') return 'Morning';
  if (shift === 'Evening' || shift === 'Night' || shift === 'Weekend Shift') return 'Evening';
  return 'Morning';
};
const formatWorkingDaysLabel = (days) => {
  if (!Array.isArray(days) || days.length === 0) return 'No days selected';
  const ordered = WORKING_DAY_OPTIONS.filter((day) => days.includes(day));
  if (ordered.length === WORKING_DAY_OPTIONS.length) return 'Tue – Sun (All 6 Days)';
  return ordered.join(', ');
};

const formatAssignedShiftTimes = (days, weekdayShift, weekdayTime, weekendShift, weekendTime) => {
  const selectedDays = Array.isArray(days) ? days : [];
  const selectedWeekdays = WEEKDAY_WORKING_DAYS.filter((day) => selectedDays.includes(day));
  const selectedWeekendDays = WEEKEND_WORKING_DAYS.filter((day) => selectedDays.includes(day));
  const weekdayLabel = selectedWeekdays.length === WEEKDAY_WORKING_DAYS.length
    ? 'Tue - Fri'
    : selectedWeekdays.join(', ');
  const weekendLabel = selectedWeekendDays.length === WEEKEND_WORKING_DAYS.length
    ? 'Sat - Sun'
    : selectedWeekendDays.join(', ');
  const parts = [];
  if (selectedWeekdays.length) parts.push(`${weekdayLabel} ${weekdayShift}: ${weekdayTime}`);
  if (selectedWeekendDays.length) parts.push(`${weekendLabel} ${weekendShift}: ${weekendTime}`);
  return parts.join(' • ') || weekdayTime;
};

const BASE_TABLES_DATA = [
  { id: 'TB-001', number: 'T01', section: 'Indoor', type: 'Standard', capacity: 2, status: 'Available', assignedWaiter: 'Rohit', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-002', number: 'T02', section: 'Indoor', type: 'Standard', capacity: 2, status: 'Occupied', assignedWaiter: 'Rohit', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-003', number: 'T03', section: 'Indoor', type: 'Standard', capacity: 2, status: 'Reserved', assignedWaiter: 'Rohit', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-004', number: 'T04', section: 'Indoor', type: 'Standard', capacity: 4, status: 'Available', assignedWaiter: 'Rohit', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-005', number: 'T05', section: 'Indoor', type: 'Standard', capacity: 4, status: 'Occupied', assignedWaiter: 'Rohit', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-006', number: 'T06', section: 'Indoor', type: 'Standard', capacity: 4, status: 'Available', assignedWaiter: 'Rohit', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-007', number: 'T07', section: 'Indoor', type: 'Booth', capacity: 6, status: 'Available', assignedWaiter: 'Rohit', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-008', number: 'T08', section: 'Indoor', type: 'Standard', capacity: 4, status: 'Reserved', assignedWaiter: 'Rohit', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-009', number: 'T09', section: 'Indoor', type: 'Booth', capacity: 6, status: 'Occupied', assignedWaiter: 'Rohit', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-010', number: 'T10', section: 'Indoor', type: 'Booth', capacity: 6, status: 'Available', assignedWaiter: 'Rahul Mehta', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-011', number: 'T11', section: 'Outdoor', type: 'Standard', capacity: 2, status: 'Occupied', assignedWaiter: 'Rahul Mehta', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-012', number: 'T12', section: 'Outdoor', type: 'Standard', capacity: 2, status: 'Available', assignedWaiter: 'Rahul Mehta', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-013', number: 'T13', section: 'Outdoor', type: 'Standard', capacity: 4, status: 'Reserved', assignedWaiter: 'Rahul Mehta', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-014', number: 'T14', section: 'Outdoor', type: 'Standard', capacity: 4, status: 'Available', assignedWaiter: 'Rahul Mehta', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-015', number: 'T15', section: 'Outdoor', type: 'Standard', capacity: 4, status: 'Occupied', assignedWaiter: 'Priya Nair', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-016', number: 'T16', section: 'Outdoor', type: 'Booth', capacity: 6, status: 'Available', assignedWaiter: 'Priya Nair', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-017', number: 'T17', section: 'Private Dining', type: 'Booth', capacity: 6, status: 'Available', assignedWaiter: 'Priya Nair', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-018', number: 'T18', section: 'Outdoor', type: 'Standard', capacity: 2, status: 'Reserved', assignedWaiter: 'Priya Nair', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-019', number: 'T19', section: 'Indoor', type: 'Standard', capacity: 8, status: 'Occupied', assignedWaiter: 'Priya Nair', assignedShift: 'Morning', assignedTime: '10:00 AM - 03:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-020', number: 'T20', section: 'Indoor', type: 'Standard', capacity: 4, status: 'Available', assignedWaiter: 'Amit Sharma', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-021', number: 'T21', section: 'Outdoor', type: 'Standard', capacity: 2, status: 'Available', assignedWaiter: 'Amit Sharma', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-022', number: 'T22', section: 'Indoor', type: 'Standard', capacity: 4, status: 'Available', assignedWaiter: 'Amit Sharma', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-023', number: 'T23', section: 'Private Dining', type: 'Booth', capacity: 4, status: 'Occupied', assignedWaiter: 'Amit Sharma', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS },
  { id: 'TB-024', number: 'T24', section: 'Outdoor', type: 'Standard', capacity: 6, status: 'Available', assignedWaiter: 'Amit Sharma', assignedShift: 'Evening', assignedTime: '03:00 PM - 09:00 PM', workingDays: DEFAULT_WORKING_DAYS }
];

const INITIAL_TABLES_DATA = BASE_TABLES_DATA.map((table) => {
  const assignedShift = normalizeShift(table.assignedShift);
  return {
    ...table,
    assignedShift,
    weekendShift: assignedShift,
    assignedTime: getDefaultShiftTime(assignedShift),
    weekendTime: getDefaultWeekendTime(assignedShift),
    workingDays: DEFAULT_WORKING_DAYS
  };
});

export const TablesAdmin = ({ isManagerPortal = false } = {}) => {
  // -----------------------------------------------------------
  // FILTER & SEARCH STATES
  // -----------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [capacityFilter, setCapacityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Dropdowns open/close state: 'section' | 'capacity' | 'status' | null
  const [openDropdown, setOpenDropdown] = useState(null);

  // Pagination state: Page 1 shows 5 items (Showing 1 - 5 of 24 tables)
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Modal State for Add & View Table
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [viewingTable, setViewingTable] = useState(null);
  const [assignWaiterInput, setAssignWaiterInput] = useState('Rohit');
  const [assignShiftInput, setAssignShiftInput] = useState(DEFAULT_SHIFT);
  const [assignWeekendShiftInput, setAssignWeekendShiftInput] = useState(DEFAULT_SHIFT);
  const [assignTimeInput, setAssignTimeInput] = useState(DEFAULT_SHIFT_TIME);
  const [assignWorkingDaysInput, setAssignWorkingDaysInput] = useState(DEFAULT_WORKING_DAYS);
  const [assignSuccessMsg, setAssignSuccessMsg] = useState('');
  const hasWeekdaySelection = hasWeekdayDays(assignWorkingDaysInput);
  const hasWeekendSelection = hasWeekendDays(assignWorkingDaysInput);
  const [tableForm, setTableForm] = useState({
    id: '',
    number: '',
    section: 'Indoor',
    type: 'Standard',
    capacity: 4,
    status: 'Available'
  });

  // -----------------------------------------------------------
  // 24 TABLES DATA WITH WAITER ASSIGNMENTS (PERSISTED)
  // -----------------------------------------------------------
  const [tablesList, setTablesList] = useState(() => {
    try {
      const saved = localStorage.getItem(TABLE_WAITER_STORAGE_KEY);
      if (saved) {
        const assignmentMap = JSON.parse(saved);
        if (assignmentMap && typeof assignmentMap === 'object') {
          return INITIAL_TABLES_DATA.map((tbl) => {
            const savedEntry = assignmentMap[tbl.number];
            if (!savedEntry) return tbl;
            const normalizedShift = normalizeShift(savedEntry.assignedShift || tbl.assignedShift);
            const savedWeekendShift = savedEntry.weekendShift || (
              savedEntry.weekendTime === '02:00 PM - 10:00 PM' ? 'Evening' :
                savedEntry.weekendTime === '09:00 AM - 02:00 PM' ? 'Morning' : normalizedShift
            );
            const normalizedWeekendShift = normalizeShift(savedWeekendShift);
            const savedDays = Array.isArray(savedEntry.workingDays)
              ? WORKING_DAY_OPTIONS.filter((day) => savedEntry.workingDays.includes(day))
              : [];
            const wasLegacyMonToSatWeek =
              !savedEntry.workingDays?.includes('Sun') &&
              ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].every((day) => savedEntry.workingDays?.includes(day));
            return {
              ...tbl,
              assignedWaiter: savedEntry.assignedWaiter ?? tbl.assignedWaiter,
              assignedShift: normalizedShift,
              weekendShift: normalizedWeekendShift,
              assignedTime: WEEKDAY_SHIFT_TIME_OPTIONS.includes(savedEntry.assignedTime)
                ? savedEntry.assignedTime
                : getDefaultShiftTime(normalizedShift),
              weekendTime: getDefaultWeekendTime(normalizedWeekendShift),
              workingDays: wasLegacyMonToSatWeek
                ? DEFAULT_WORKING_DAYS
                : savedDays.length ? savedDays : tbl.workingDays
            };
          });
        }
      }
    } catch {
      // Ignore storage errors and use defaults
    }
    return INITIAL_TABLES_DATA;
  });

  useEffect(() => {
    try {
      const assignmentMap = {};
      tablesList.forEach((tbl) => {
        assignmentMap[tbl.number] = {
          id: tbl.id,
          number: tbl.number,
          section: tbl.section,
          capacity: tbl.capacity,
          status: tbl.status,
          assignedWaiter: tbl.assignedWaiter || 'Unassigned',
          assignedShift: tbl.assignedShift || DEFAULT_SHIFT,
          weekendShift: tbl.weekendShift || tbl.assignedShift || DEFAULT_SHIFT,
          assignedTime: tbl.assignedTime || getDefaultShiftTime(tbl.assignedShift || DEFAULT_SHIFT),
          weekendTime: getDefaultWeekendTime(tbl.weekendShift || tbl.assignedShift || DEFAULT_SHIFT),
          workingDays: Array.isArray(tbl.workingDays) ? tbl.workingDays : DEFAULT_WORKING_DAYS
        };
      });
      localStorage.setItem(TABLE_WAITER_STORAGE_KEY, JSON.stringify(assignmentMap));
      window.dispatchEvent(new Event('lunar-waiter-assignments-updated'));
    } catch {
      // Ignore storage quota errors
    }
  }, [tablesList]);

  const handleOpenViewTable = (table) => {
    const shift = normalizeShift(table.assignedShift || DEFAULT_SHIFT);
    const weekendShift = normalizeShift(table.weekendShift || shift);
    const selectedDays = Array.isArray(table.workingDays)
      ? WORKING_DAY_OPTIONS.filter((day) => table.workingDays.includes(day))
      : [];
    const daysForAssignment = selectedDays.length ? selectedDays : DEFAULT_WORKING_DAYS;
    const validTime = WEEKDAY_SHIFT_TIME_OPTIONS.includes(table.assignedTime)
      ? table.assignedTime
      : getDefaultShiftTime(shift);
    setViewingTable({
      ...table,
      assignedShift: shift,
      weekendShift,
      assignedTime: validTime,
      weekendTime: getDefaultWeekendTime(weekendShift),
      workingDays: daysForAssignment
    });
    setAssignWaiterInput(table.assignedWaiter || 'Rohit');
    setAssignShiftInput(shift);
    setAssignWeekendShiftInput(weekendShift);
    setAssignTimeInput(validTime);
    setAssignWorkingDaysInput(daysForAssignment);
    setAssignSuccessMsg('');
  };

  const toggleWorkingDay = (day) => {
    const nextDays = assignWorkingDaysInput.includes(day)
      ? assignWorkingDaysInput.filter((selectedDay) => selectedDay !== day)
      : WORKING_DAY_OPTIONS.filter((option) => option === day || assignWorkingDaysInput.includes(option));
    setAssignWorkingDaysInput(nextDays);
    setAssignSuccessMsg('');
  };

  const toggleAllWorkingDays = () => {
    const nextDays = assignWorkingDaysInput.length === WORKING_DAY_OPTIONS.length
      ? []
      : DEFAULT_WORKING_DAYS;
    setAssignWorkingDaysInput(nextDays);
    setAssignSuccessMsg('');
  };

  const handleAssignWaiterToTable = (e) => {
    e.preventDefault();
    if (!viewingTable) return;
    if (assignWaiterInput !== 'Unassigned' && assignWorkingDaysInput.length === 0) {
      alert('Please select at least one working day (Tue - Sun).');
      return;
    }
    const selectedDays = assignWaiterInput === 'Unassigned' ? [] : assignWorkingDaysInput;
    const assignedShift = hasWeekdayDays(selectedDays)
      ? assignShiftInput
      : hasWeekendDays(selectedDays) ? assignWeekendShiftInput : assignShiftInput;
    const weekdayTime = hasWeekdayDays(selectedDays) ? assignTimeInput : getDefaultShiftTime(assignedShift);
    const weekendShift = assignWeekendShiftInput;
    const weekendTime = getDefaultWeekendTime(weekendShift);
    setTablesList((prev) =>
      prev.map((tbl) =>
        tbl.id === viewingTable.id
          ? {
              ...tbl,
              assignedWaiter: assignWaiterInput,
              assignedShift,
              weekendShift,
              assignedTime: weekdayTime,
              weekendTime,
              workingDays: selectedDays
            }
          : tbl
      )
    );
    setViewingTable((prev) =>
      prev
        ? {
            ...prev,
            assignedWaiter: assignWaiterInput,
            assignedShift,
            weekendShift,
            assignedTime: weekdayTime,
            weekendTime,
            workingDays: selectedDays
          }
        : prev
    );
    setAssignSuccessMsg(
      assignWaiterInput === 'Unassigned'
        ? `Waiter unassigned from Table ${viewingTable.number}.`
        : `Table ${viewingTable.number} assigned to ${assignWaiterInput} (${formatAssignedShiftTimes(selectedDays, assignedShift, weekdayTime, weekendShift, weekendTime)}) • ${formatWorkingDaysLabel(selectedDays)}.`
    );
  };

  // -----------------------------------------------------------
  // 4 TOP METRIC CARDS MATCHING IMAGE 1 EXACTLY
  // Total Tables: 24
  // Available: 12
  // Occupied: 8
  // Reserved: 4
  // -----------------------------------------------------------
  const metricCards = [
    {
      label: 'Total Tables',
      count: '24',
      icon: TableDiningIcon,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#8B1E3F]',
      border: 'border-[#F5D8DE]'
    },
    {
      label: 'Available',
      count: '12',
      icon: Check,
      bg: 'bg-[#E6F8EF]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      label: 'Occupied',
      count: '8',
      icon: Users,
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    },
    {
      label: 'Reserved',
      count: '4',
      icon: Calendar,
      bg: 'bg-[#F5F3FF]',
      text: 'text-[#7C3AED]',
      border: 'border-[#DDD6FE]'
    }
  ];

  // -----------------------------------------------------------
  // FILTERING LOGIC
  // -----------------------------------------------------------
  const filteredTables = useMemo(() => {
    return tablesList.filter(item => {
      // 1. Table Section
      if (sectionFilter !== 'All' && item.section !== sectionFilter) return false;

      // 2. Capacity
      if (capacityFilter !== 'All') {
        if (capacityFilter === '2' && item.capacity !== 2) return false;
        if (capacityFilter === '4' && item.capacity !== 4) return false;
        if (capacityFilter === '6' && item.capacity !== 6) return false;
        if (capacityFilter === '8+' && item.capacity < 8) return false;
      }

      // 3. Status
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;

      // 4. Search input
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchNumber = item.number.toLowerCase().includes(query);
        const matchId = item.id.toLowerCase().includes(query);
        const matchSection = item.section.toLowerCase().includes(query);
        if (!matchNumber && !matchId && !matchSection) return false;
      }

      return true;
    });
  }, [tablesList, sectionFilter, capacityFilter, statusFilter, searchTerm]);

  // Paginated Slices (5 per page)
  const totalPages = Math.ceil(filteredTables.length / itemsPerPage);
  const displayedTables = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredTables.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredTables, currentPage]);

  // -----------------------------------------------------------
  // RESET ALL FILTERS
  // -----------------------------------------------------------
  const handleResetFilters = () => {
    setSearchTerm('');
    setSectionFilter('All');
    setCapacityFilter('All');
    setStatusFilter('All');
    setOpenDropdown(null);
    setCurrentPage(1);
  };

  // -----------------------------------------------------------
  // ADD MODAL LOGIC
  // -----------------------------------------------------------
  const handleOpenAdd = () => {
    setEditingTable(null);
    const nextNum = tablesList.length + 1;
    setTableForm({
      id: `TB-${String(nextNum).padStart(3, '0')}`,
      number: `T${String(nextNum).padStart(2, '0')}`,
      section: 'Indoor',
      type: 'Standard',
      capacity: 4,
      status: 'Available'
    });
    setAddModalOpen(true);
  };

  const handleOpenEditTable = (table) => {
    setEditingTable(table);
    setTableForm({
      id: table.id,
      number: table.number,
      section: table.section || 'Indoor',
      type: table.type || 'Standard',
      capacity: Number(table.capacity) || 4,
      status: table.status || 'Available'
    });
    setAddModalOpen(true);
  };

  const handleSaveTable = (e) => {
    e.preventDefault();
    if (!tableForm.number) return;

    if (editingTable) {
      setTablesList(prev =>
        prev.map(t =>
          t.id === editingTable.id
            ? { ...t, ...tableForm, capacity: Number(tableForm.capacity) }
            : t
        )
      );
    } else {
      const newTable = {
        ...tableForm,
        capacity: Number(tableForm.capacity)
      };
      setTablesList(prev => [...prev, newTable]);
    }
    setEditingTable(null);
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken">
      
      {/* 
        ========================================================
        1. PAGE HEADER
        - Left: "Tables", "Manage restaurant tables, seating capacity and availability."
        - Right: "+ Add Table" (solid deep burgundy #5B1123)
        ========================================================
      */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
            Tables
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#7A6E71] mt-1">
            Manage restaurant tables, seating capacity and availability.
          </p>
        </div>

        {/* "+ Add Table" Button matching Image 1 */}
        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] transition-colors shadow-xs cursor-pointer select-none"
        >
          <Plus size={15} />
          <span>Add Table</span>
        </button>
      </div>

      {/* 
        ========================================================
        2. TOP 4 METRIC CARDS (MATCHING IMAGE 1 EXACTLY)
        - Total Tables: 24
        - Available: 12
        - Occupied: 8
        - Reserved: 4
        ========================================================
      */}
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

      {/* 
        ========================================================
        3. UNIFIED TABLE CONTAINER (MATCHING IMAGE 1)
        - Top: Search Input full width
        - Middle: Table Section, Table Type, Capacity, Status dropdowns & Reset button
        - Table: 6 Columns with ChevronsUpDown sort arrows
        - Bottom: Pagination (Showing 1 - 5 of 24 tables, < 1 2 3 4 5 >)
        ========================================================
      */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-2xs overflow-hidden">
        
        {/* Top: Search & Filter Controls Area */}
        <div className="p-5 pb-4 space-y-3.5">
          
          {/* Row 1: Full-width Search Input */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-[#A99B9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by table number or ID..."
              className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] placeholder-[#A99B9A] focus:outline-none focus:border-[#5B1123]/50 focus:ring-1 focus:ring-[#5B1123]/20 transition-all font-medium"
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

          {/* Row 2: Table Section, Capacity, Status Dropdowns & Reset Button (Flexibly filling width with zero blank space) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 justify-between w-full">
            
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              
              {/* Dropdown 1: Table Section (Wide Pill) */}
              <div className="relative min-w-0 sm:flex-[1.15] sm:min-w-[150px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'section' ? null : 'section')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    sectionFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{sectionFilter === 'All' ? 'Table Section' : sectionFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'section' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[180px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C]">
                    {['All', 'Indoor', 'Outdoor'].map(st => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => { setSectionFilter(st); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {st === 'All' ? 'All Sections' : st}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 2: Capacity (Wide Pill) */}
              <div className="relative min-w-0 sm:flex-1 sm:min-w-[130px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'capacity' ? null : 'capacity')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    capacityFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{capacityFilter === 'All' ? 'Capacity' : `${capacityFilter} Persons`}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'capacity' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C]">
                    {['All', '2', '4', '6', '8+'].map(cap => (
                      <button
                        key={cap}
                        type="button"
                        onClick={() => { setCapacityFilter(cap); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {cap === 'All' ? 'All Capacities' : `${cap} Persons`}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 4: Status (Wide Pill — hidden in Manager Portal) */}
              {!isManagerPortal && (
                <div className="relative min-w-0 sm:flex-1 sm:min-w-[130px]">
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
                    <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C]">
                      {['All', 'Available', 'Occupied', 'Reserved'].map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => { setStatusFilter(st); setOpenDropdown(null); }}
                          className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                        >
                          {st === 'All' ? 'All Status' : st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* Reset Button (Matching Image 1: [ 🔄 Reset ]) */}
            <button
              type="button"
              onClick={handleResetFilters}
              className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] transition-colors cursor-pointer shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8B1E3F]" />
              <span>Reset</span>
            </button>

          </div>

        </div>

        {/* 
          ========================================================
          TABLE AREA WITH 6 COLUMNS MATCHING IMAGE 1 EXACTLY
          - TABLE ID ↕ (16%)
          - TABLE NUMBER ↕ (16%)
          - SECTION ↕ (18%)
          - CAPACITY ↕ (16%)
          - STATUS ↕ (18%)
          - ACTION (16%)
          ========================================================
        */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[900px]">
            
            {/* Table Header Row: Soft Pink Background (#FDF2F4) & Sort Arrows (ArrowUpDown ↑↓ matching Image 1) */}
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#F5D8DE] text-[11px] font-bold uppercase tracking-wider select-none">
                
                {/* 1. TABLE ID */}
                <th className={`${isManagerPortal ? 'w-[20%]' : 'w-[15%]'} py-3.5 px-6 whitespace-nowrap text-left`}>
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>TABLE ID</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 2. TABLE NUMBER */}
                <th className={`${isManagerPortal ? 'w-[20%] text-center' : 'w-[16%] text-left'} py-3.5 px-4 whitespace-nowrap`}>
                  <div className={`flex items-center gap-1.5 cursor-pointer ${isManagerPortal ? 'justify-center' : ''}`}>
                    <span>TABLE NUMBER</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 3. SECTION */}
                <th className={`${isManagerPortal ? 'w-[20%] text-center' : 'w-[16%] text-left'} py-3.5 px-4 whitespace-nowrap`}>
                  <div className={`flex items-center gap-1.5 cursor-pointer ${isManagerPortal ? 'justify-center' : ''}`}>
                    <span>SECTION</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 4. CAPACITY */}
                <th className={`${isManagerPortal ? 'w-[20%] text-center' : 'w-[14%] text-left'} py-3.5 px-4 whitespace-nowrap`}>
                  <div className={`flex items-center gap-1.5 cursor-pointer ${isManagerPortal ? 'justify-center' : ''}`}>
                    <span>CAPACITY</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 5. STATUS (Admin Portal only) */}
                {!isManagerPortal && (
                  <th className="w-[17%] py-3.5 px-4 whitespace-nowrap text-left">
                    <div className="flex items-center gap-1.5 cursor-pointer">
                      <span>STATUS</span>
                      <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                    </div>
                  </th>
                )}

                {/* 6. ACTION */}
                <th className={`${isManagerPortal ? 'w-[20%]' : 'w-[22%]'} py-3.5 px-6 whitespace-nowrap text-right`}>
                  <span>ACTION</span>
                </th>

              </tr>
            </thead>

            {/* Table Body Rows */}
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {displayedTables.length > 0 ? (
                displayedTables.map((table) => (
                  <tr 
                    key={table.id} 
                    className="hover:bg-[#FAF4F0]/60 transition-colors"
                  >
                    {/* 1. Table ID */}
                    <td className="py-4 px-6 font-bold text-xs text-[#5B1123] whitespace-nowrap">
                      {table.id}
                    </td>

                    {/* 2. Table Number */}
                    <td className={`py-4 px-4 font-semibold text-xs text-[#2D151E] whitespace-nowrap ${isManagerPortal ? 'text-center' : ''}`}>
                      {table.number}
                    </td>

                    {/* 3. Section Pill Badge (Matching Image 1: rounded-full pill) */}
                    <td className={`py-4 px-4 whitespace-nowrap ${isManagerPortal ? 'text-center' : 'text-left'}`}>
                      {table.section === 'Indoor' && (
                        <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold bg-[#FDF0F3] text-[#8B1E3F] border border-[#F5D8DE]">
                          Indoor
                        </span>
                      )}
                      {table.section === 'Outdoor' && (
                        <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold bg-[#E6F8EF] text-[#16A34A] border border-[#BBF7D0]">
                          Outdoor
                        </span>
                      )}
                      {table.section === 'Private Dining' && (
                        <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                          Private Dining
                        </span>
                      )}
                    </td>

                    {/* 4. Capacity with Person/Users Icon in Deep Wine */}
                    <td className={`py-4 px-4 whitespace-nowrap ${isManagerPortal ? 'text-center' : 'text-left'}`}>
                      <div className={`flex items-center gap-1.5 ${isManagerPortal ? 'justify-center' : ''}`}>
                        <Users size={14} className="text-[#8B1E3F] shrink-0" />
                        <span className="font-semibold text-xs text-[#2D151E]">{table.capacity}</span>
                      </div>
                    </td>

                    {/* 5. Status Pill Badge (Admin Portal only) */}
                    {!isManagerPortal && (
                      <td className="py-4 px-4 whitespace-nowrap text-left">
                        {table.status === 'Available' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
                            <Check size={12} strokeWidth={2.5} />
                            <span>Available</span>
                          </span>
                        )}
                        {table.status === 'Occupied' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                            <OccupiedChairIcon size={12} className="text-[#DC2626]" />
                            <span>Occupied</span>
                          </span>
                        )}
                        {table.status === 'Reserved' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F5F3FF] text-[#7C3AED] border border-[#DDD6FE]">
                            <Calendar size={12} strokeWidth={2.5} />
                            <span>Reserved</span>
                          </span>
                        )}
                      </td>
                    )}

                    {/* 6. Action: Pill Buttons [ View ] [ Edit ] */}
                    <td className="py-4 px-6 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenViewTable(table)}
                          className="inline-flex items-center px-4 py-1 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] hover:border-[#5B1123]/40 transition-colors cursor-pointer shadow-2xs"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditTable(table)}
                          className="inline-flex items-center px-4 py-1 rounded-full border border-[#EFE6DE] bg-[#FAF4F0] text-xs font-semibold text-[#33151C] hover:bg-[#5B1123] hover:text-white hover:border-[#5B1123] transition-colors cursor-pointer shadow-2xs"
                        >
                          Edit
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-[#7A6E71]">
                    No tables found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 
          ========================================================
          PAGINATION BAR (MATCHING IMAGE 1 EXACTLY)
          - Left: Showing 1 - 5 of 24 tables
          - Right: < [ 1 ] 2 3 4 5 >
          ========================================================
        */}
        <div className="px-6 py-4 border-t border-[#EFE6DE]/60 flex items-center justify-end">
          <div className="flex items-center gap-1.5 select-none">
            <button 
              type="button" 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className={`w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-500 transition-colors ${
                currentPage === 1 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#FAF4F0] cursor-pointer'
              }`}
            >
              <ChevronLeft size={14} />
            </button>
            
            {[1, 2, 3, 4, 5].slice(0, totalPages || 1).map((pageNum) => (
              <button 
                key={pageNum}
                type="button" 
                onClick={() => setCurrentPage(pageNum)}
                className={`w-7 h-7 flex items-center justify-center rounded-lg font-bold text-xs shadow-2xs transition-colors cursor-pointer ${
                  currentPage === pageNum ? 'bg-[#5B1123] text-white' : 'border border-[#EFE6DE] text-gray-700 hover:bg-[#FAF4F0]'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button 
              type="button" 
              disabled={currentPage === totalPages || totalPages <= 1}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              className={`w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-500 transition-colors ${
                currentPage === totalPages || totalPages <= 1 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#FAF4F0] cursor-pointer'
              }`}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

      </div>

      {/* 
        ========================================================
        ADD TABLE MODAL
        ========================================================
      */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <h3 className="font-bold text-base text-[#33151C]">{editingTable ? 'Edit Table' : 'Add New Table'}</h3>
              <button 
                type="button"
                onClick={() => { setAddModalOpen(false); setEditingTable(null); }}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveTable} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Table ID</label>
                  <input 
                    type="text" 
                    required
                    value={tableForm.id}
                    onChange={(e) => setTableForm({...tableForm, id: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Table Number</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. T25"
                    value={tableForm.number}
                    onChange={(e) => setTableForm({...tableForm, number: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Section</label>
                  <select 
                    value={tableForm.section}
                    onChange={(e) => setTableForm({...tableForm, section: e.target.value})}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                  >
                    <option value="Indoor">Indoor</option>
                    <option value="Outdoor">Outdoor</option>
                    <option value="Private Dining">Private Dining</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Capacity</label>
                  <select 
                    value={tableForm.capacity}
                    onChange={(e) => setTableForm({...tableForm, capacity: Number(e.target.value)})}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                  >
                    <option value="2">2 Persons</option>
                    <option value="4">4 Persons</option>
                    <option value="6">6 Persons</option>
                    <option value="8">8 Persons</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#6C5A59] font-medium mb-1">Status</label>
                <select 
                  value={tableForm.status}
                  onChange={(e) => setTableForm({...tableForm, status: e.target.value})}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                >
                  <option value="Available">Available</option>
                  <option value="Occupied">Occupied</option>
                  <option value="Reserved">Reserved</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => { setAddModalOpen(false); setEditingTable(null); }}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] font-semibold text-gray-700 hover:bg-[#FAF4F0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#5B1123] text-white font-semibold hover:bg-[#73162C]"
                >
                  {editingTable ? 'Save Changes' : 'Add Table'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 
        ========================================================
        VIEW TABLE DETAILS MODAL
        ========================================================
      */}
      {viewingTable && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200"
          onClick={() => setViewingTable(null)}
        >
          <div
            className={`bg-white rounded-3xl border border-[#EFE6DE] p-6 ${isManagerPortal ? 'max-w-md' : 'max-w-3xl'} w-full shadow-2xl space-y-5`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-[#EFE6DE]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FDF2F4] text-[#8B1E3F] flex items-center justify-center font-bold text-xs border border-[#F5D8DE]">
                  {viewingTable.number}
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#33151C]">Table {viewingTable.number}</h3>
                  <p className="text-[11px] text-[#7A6E71]">{viewingTable.id} • {viewingTable.section}</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setViewingTable(null)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className={`grid grid-cols-1 ${isManagerPortal ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-2.5 text-xs`}>
              <div className="px-3.5 py-2.5 rounded-2xl bg-[#FAF4F0]/60 border border-[#EFE6DE]/80">
                <p className="text-[11px] text-[#7A6E71]">Section</p>
                <p className="font-semibold text-[#33151C] mt-0.5">{viewingTable.section}</p>
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl bg-[#FAF4F0]/60 border border-[#EFE6DE]/80">
                <p className="text-[11px] text-[#7A6E71]">Capacity</p>
                <p className="font-semibold text-[#33151C] mt-0.5">{viewingTable.capacity} Persons</p>
              </div>
              {!isManagerPortal && (
                <>
                  <div className="px-3.5 py-2.5 rounded-2xl bg-[#FAF4F0]/60 border border-[#EFE6DE]/80">
                    <p className="text-[11px] text-[#7A6E71]">Current Status</p>
                    <p className={`font-semibold mt-0.5 ${
                      viewingTable.status === 'Available' ? 'text-[#16A34A]' : 
                      viewingTable.status === 'Occupied' ? 'text-[#DC2626]' : 'text-[#7C3AED]'
                    }`}>
                      {viewingTable.status}
                    </p>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-2xl bg-[#FAF4F0]/60 border border-[#EFE6DE]/80">
                    <p className="text-[11px] text-[#7A6E71]">Assigned Waiter</p>
                    <p className="font-semibold text-[#5B1123] mt-0.5">
                      {viewingTable.assignedWaiter || 'Unassigned'}
                    </p>
                  </div>
                  {viewingTable.assignedWaiter && viewingTable.assignedWaiter !== 'Unassigned' && (
                    <>
                      <div className="px-3.5 py-2.5 rounded-2xl bg-[#FAF4F0]/60 border border-[#EFE6DE]/80">
                        <p className="text-[11px] text-[#7A6E71]">Waiter Shift &amp; Time</p>
                        <p className="font-semibold text-[#33151C] mt-0.5">
                          {formatAssignedShiftTimes(
                            viewingTable.workingDays,
                            viewingTable.assignedShift || DEFAULT_SHIFT,
                            viewingTable.assignedTime || getDefaultShiftTime(viewingTable.assignedShift || DEFAULT_SHIFT),
                            viewingTable.weekendShift || viewingTable.assignedShift || DEFAULT_SHIFT,
                            viewingTable.weekendTime || getDefaultWeekendTime(viewingTable.weekendShift || viewingTable.assignedShift || DEFAULT_SHIFT)
                          )}
                        </p>
                      </div>
                      <div className="px-3.5 py-2.5 rounded-2xl bg-[#FAF4F0]/60 border border-[#EFE6DE]/80">
                        <p className="text-[11px] text-[#7A6E71]">Working Days</p>
                        <p className="font-semibold text-[#33151C] mt-0.5">
                          {formatWorkingDaysLabel(viewingTable.workingDays)}
                        </p>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>


            {false && isManagerPortal && (
              <form
                onSubmit={handleAssignWaiterToTable}
                className="p-4 rounded-2xl bg-[#FAF4F0] border border-[#EFE6DE] space-y-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#5B1123] font-bold text-xs">
                    <UserCheck size={15} />
                    <span>Assign Table to Waiter</span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#5B1123] bg-white px-2.5 py-1 rounded-full border border-[#EFE6DE]">
                    {assignWorkingDaysInput.length} / {WORKING_DAY_OPTIONS.length} Days Selected
                  </span>
                </div>

                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${hasWeekdaySelection && hasWeekendSelection ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6C5A59] mb-1">Select Waiter</label>
                    <select
                      value={assignWaiterInput}
                      onChange={(e) => {
                        setAssignWaiterInput(e.target.value);
                        setAssignSuccessMsg('');
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-[#33151C] font-semibold focus:outline-none focus:border-[#5B1123]"
                    >
                      {WAITER_STAFF_OPTIONS.map((waiter) => (
                        <option key={waiter} value={waiter}>{waiter}</option>
                      ))}
                    </select>
                  </div>

                  {(hasWeekdaySelection || !hasWeekendSelection) && (
                    <>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6C5A59] mb-1">
                          {hasWeekendSelection ? 'Weekday Work Shift' : 'Work Shift'}
                        </label>
                        <select
                          value={assignShiftInput}
                          onChange={(e) => {
                            const nextShift = e.target.value;
                            setAssignShiftInput(nextShift);
                            setAssignTimeInput(getDefaultShiftTime(nextShift));
                            setAssignSuccessMsg('');
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-[#33151C] font-semibold focus:outline-none focus:border-[#5B1123]"
                        >
                          {WORK_SHIFT_OPTIONS.map((shift) => (
                            <option key={shift} value={shift}>{shift}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#6C5A59] mb-1">
                          {hasWeekendSelection ? 'Weekday Shift Time (Tue - Fri)' : 'Shift Time'}
                        </label>
                        <select
                          value={assignTimeInput}
                          onChange={(e) => {
                            const nextTime = e.target.value;
                            setAssignTimeInput(nextTime);
                            setAssignShiftInput(getShiftForTime(nextTime));
                            setAssignSuccessMsg('');
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-[#33151C] font-semibold focus:outline-none focus:border-[#5B1123]"
                        >
                          {WEEKDAY_SHIFT_TIME_OPTIONS.map((time) => (
                            <option key={time} value={time}>{time}</option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}

                  {hasWeekendSelection && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[#6C5A59] mb-1">
                        {hasWeekdaySelection ? 'Weekend Work Shift (Sat - Sun)' : 'Work Shift'}
                      </label>
                      <select
                        value={assignWeekendShiftInput}
                        onChange={(e) => {
                          setAssignWeekendShiftInput(e.target.value);
                          setAssignSuccessMsg('');
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-[#33151C] font-semibold focus:outline-none focus:border-[#5B1123]"
                      >
                        {WORK_SHIFT_OPTIONS.map((shift) => (
                          <option key={shift} value={shift}>{shift}</option>
                        ))}
                      </select>
                      <p className="mt-1 text-[10px] leading-4 text-[#7A6E71]">
                        Weekend hours: {getDefaultWeekendTime(assignWeekendShiftInput)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-0.5">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-semibold text-[#6C5A59]">Working Days (Tue - Sun)</label>
                      <button
                        type="button"
                        onClick={() => {
                          toggleAllWorkingDays();
                        }}
                        className="text-[11px] font-bold text-[#5B1123] hover:underline cursor-pointer"
                      >
                        {assignWorkingDaysInput.length === WORKING_DAY_OPTIONS.length ? 'Clear All' : 'Select All'}
                      </button>
                    </div>
                    <div className="grid grid-cols-6 gap-2">
                      {WORKING_DAY_OPTIONS.map((day) => {
                        const isSelected = assignWorkingDaysInput.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleWorkingDay(day)}
                            className={`py-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#5B1123] text-white border-[#5B1123] shadow-2xs'
                                : 'bg-white text-[#6C5A59] border-[#EFE6DE] hover:border-[#5B1123]/40 hover:text-[#5B1123]'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className={`px-5 py-2 rounded-xl text-white font-semibold text-xs transition-colors cursor-pointer shadow-2xs shrink-0 h-[34px] flex items-center gap-1.5 ${
                      assignSuccessMsg
                        ? 'bg-[#15803D] hover:bg-[#166534]'
                        : 'bg-[#D97706] hover:bg-[#B45309]'
                    }`}
                  >
                    {assignSuccessMsg ? <Check size={14} /> : <UserCheck size={14} />}
                    <span>{assignSuccessMsg ? 'Assigned' : 'Assign Waiter'}</span>
                  </button>
                </div>
                {assignSuccessMsg && (
                  <div className="p-2.5 rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] font-semibold flex items-center gap-2">
                    <Check size={14} className="shrink-0" />
                    <span>{assignSuccessMsg}</span>
                  </div>
                )}
              </form>
            )}

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingTable(null)}
                className="px-4 py-2 rounded-xl border border-[#EFE6DE] bg-white text-[#33151C] font-semibold text-xs hover:bg-[#FDF2F4] cursor-pointer"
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

export default TablesAdmin;

