import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  RotateCw,
  UserRound
} from 'lucide-react';

const SCHEDULE_STORAGE_KEY = 'lunar_weekly_table_assignments_v1';
const LEGACY_ASSIGNMENTS_KEY = 'lunar_table_waiter_assignments_v1';
const DAY_KEYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKEND_KEYS = ['Sat', 'Sun'];
const SHIFT_OPTIONS = ['Morning', 'Evening', 'Morning_9_2', 'Evening_2_10'];
const SHIFT_TIMES = {
  Morning: { weekday: '10:00 AM - 03:00 PM', weekend: '10:00 AM - 03:00 PM' },
  Evening: { weekday: '03:00 PM - 09:00 PM', weekend: '03:00 PM - 09:00 PM' },
  Morning_9_2: { weekday: '09:00 AM - 02:00 PM', weekend: '09:00 AM - 02:00 PM' },
  Evening_2_10: { weekday: '02:00 PM - 10:00 PM', weekend: '02:00 PM - 10:00 PM' }
};
const SHIFT_TIME_LABELS = {
  Morning: { weekday: '10:00 AM – 3:00 PM', weekend: '10:00 AM – 3:00 PM' },
  Evening: { weekday: '3:00 PM – 9:00 PM', weekend: '3:00 PM – 9:00 PM' },
  Morning_9_2: { weekday: '9:00 AM – 2:00 PM', weekend: '9:00 AM – 2:00 PM' },
  Evening_2_10: { weekday: '2:00 PM – 10:00 PM', weekend: '2:00 PM – 10:00 PM' }
};
const FALLBACK_WAITERS = ['Rohit', 'Rahul Mehta', 'Priya Nair', 'Amit Sharma', 'Vikas Verma', 'Pooja Singh'];
const FALLBACK_SECTIONS = ['Indoor', 'Indoor', 'Outdoor', 'Private Dining', 'Indoor', 'Outdoor'];
const FALLBACK_CAPACITIES = [2, 4, 4, 6, 4, 2, 4, 8, 4, 2, 4, 6, 4, 2, 4, 4, 6, 2, 8, 4, 2, 4, 4, 6];

const normalizeTableNumber = (value) => {
  const text = String(value || '').trim();
  const digits = text.match(/\d+/)?.[0];
  return digits ? `T${digits.padStart(2, '0')}` : text;
};

const formatDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getWeekStart = (date) => {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - offset);
  return start;
};

const getWeekDates = (weekStart) => DAY_KEYS.map((_, index) => {
  const date = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index);
  return { key: DAY_KEYS[index], date, dateKey: formatDateKey(date) };
});

const getDefaultSchedule = () => ({ version: 1, patterns: {}, weeks: {}, tables: {} });

const readJson = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const normalizeLegacySchedule = (legacyMap) => {
  const schedule = getDefaultSchedule();
  if (!legacyMap || typeof legacyMap !== 'object') return schedule;

  Object.values(legacyMap).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const tableNumber = normalizeTableNumber(entry.number || entry.id);
    if (!tableNumber) return;
    schedule.tables[tableNumber] = {
      number: tableNumber,
      id: entry.id || tableNumber,
      section: entry.section || 'Indoor',
      capacity: Number(entry.capacity) || 4,
      status: entry.status || 'Available'
    };
    const days = Array.isArray(entry.workingDays) ? entry.workingDays : DAY_KEYS;
    const weekdayShift = entry.assignedShift === 'Evening' ? 'Evening' : 'Morning';
    const weekendShift = entry.weekendShift === 'Evening' ? 'Evening' :
      entry.weekendShift === 'Morning' ? 'Morning' : weekdayShift;
    const waiter = entry.assignedWaiter && entry.assignedWaiter !== 'Unassigned' ? entry.assignedWaiter : '';
    if (!waiter) return;
    schedule.patterns[tableNumber] = {};
    DAY_KEYS.forEach((day) => {
      if (!days.includes(day)) return;
      const shift = WEEKEND_KEYS.includes(day) ? weekendShift : weekdayShift;
      schedule.patterns[tableNumber][day] = { waiter, shift };
    });
  });
  return schedule;
};

const readSchedule = () => {
  const saved = readJson(SCHEDULE_STORAGE_KEY);
  if (saved && typeof saved === 'object') {
    return {
      ...getDefaultSchedule(),
      ...saved,
      patterns: saved.patterns || {},
      weeks: saved.weeks || {},
      tables: saved.tables || {}
    };
  }
  return normalizeLegacySchedule(readJson(LEGACY_ASSIGNMENTS_KEY));
};

const getTableRecords = (schedule) => {
  const records = { ...(schedule.tables || {}) };
  const legacyMap = readJson(LEGACY_ASSIGNMENTS_KEY);
  if (legacyMap && typeof legacyMap === 'object') {
    Object.values(legacyMap).forEach((entry) => {
      if (!entry) return;
      const number = normalizeTableNumber(entry.number || entry.id);
      if (!number || records[number]) return;
      records[number] = {
        number,
        id: entry.id || number,
        section: entry.section || 'Indoor',
        capacity: Number(entry.capacity) || 4,
        status: entry.status || 'Available'
      };
    });
  }
  if (Object.keys(records).length) {
    return Object.values(records)
      .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }))
      .slice(0, 16);
  }
  return Array.from({ length: 16 }, (_, index) => ({
    id: `TB-${String(index + 1).padStart(3, '0')}`,
    number: `T${String(index + 1).padStart(2, '0')}`,
    section: index < 10 ? 'Indoor' : 'Outdoor',
    capacity: FALLBACK_CAPACITIES[index] || 4,
    status: 'Available'
  }));
};

const getAssignmentForDay = (schedule, scope, weekKey, tableNumber, day) => {
  const patternEntry = schedule.patterns?.[tableNumber]?.[day] || null;
  if (scope === 'pattern') return patternEntry;
  const weekEntry = schedule.weeks?.[weekKey]?.[tableNumber];
  if (weekEntry && Object.prototype.hasOwnProperty.call(weekEntry, day)) {
    return weekEntry[day] || null;
  }
  return null;
};

const formatWeekRange = (dates) => {
  if (!dates.length) return '';
  const start = dates[0].date;
  const end = dates[dates.length - 1].date;
  const monthYear = (date) => date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const startText = `${start.getDate()} ${start.toLocaleDateString('en-US', { month: 'short' })}`;
  const endText = `${end.getDate()} ${end.toLocaleDateString('en-US', { month: 'short' })}`;
  return monthYear(start) === monthYear(end)
    ? `${start.getDate()} – ${end.getDate()} ${end.toLocaleDateString('en-US', { month: 'short' })} ${end.getFullYear()}`
    : `${startText} ${start.getFullYear()} – ${endText} ${end.getFullYear()}`;
};

const getShiftTime = (shift, day) => SHIFT_TIMES[shift]?.[WEEKEND_KEYS.includes(day) ? 'weekend' : 'weekday'] || '';

const TableAssignManager = () => {
  const [schedule, setSchedule] = useState(readSchedule);
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [scope] = useState('week');
  const [selectedTables, setSelectedTables] = useState([]);
  const [selectedDays, setSelectedDays] = useState([]);
  const [selectedWaiter, setSelectedWaiter] = useState(FALLBACK_WAITERS[0]);
  const [selectedShift, setSelectedShift] = useState('Morning');
  const [notice, setNotice] = useState('');

  const weekKey = formatDateKey(weekStart);
  const weekDates = useMemo(() => getWeekDates(weekStart), [weekStart]);
  const tableRecords = useMemo(() => getTableRecords(schedule), [schedule]);
  const waiterOptions = useMemo(() => {
    const names = new Set(FALLBACK_WAITERS);
    const legacy = readJson(LEGACY_ASSIGNMENTS_KEY);
    Object.values(legacy || {}).forEach((entry) => {
      if (entry?.assignedWaiter && entry.assignedWaiter !== 'Unassigned') names.add(entry.assignedWaiter);
    });
    const adminStaff = readJson('lunar_admin_staff');
    (Array.isArray(adminStaff) ? adminStaff : []).forEach((staff) => {
      if (String(staff?.role || '').toLowerCase() === 'waiter' && staff.name) names.add(staff.name);
    });
    Object.values(schedule.patterns || {}).forEach((dayMap) => {
      Object.values(dayMap || {}).forEach((assignment) => assignment?.waiter && names.add(assignment.waiter));
    });
    Object.values(schedule.weeks || {}).forEach((tableMap) => {
      Object.values(tableMap || {}).forEach((dayMap) => {
        Object.values(dayMap || {}).forEach((assignment) => assignment?.waiter && names.add(assignment.waiter));
      });
    });
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [schedule]);

  useEffect(() => {
    if (!waiterOptions.includes(selectedWaiter)) setSelectedWaiter(waiterOptions[0] || '');
  }, [waiterOptions, selectedWaiter]);

  useEffect(() => {
    const refresh = () => setSchedule(readSchedule());
    window.addEventListener('storage', refresh);
    window.addEventListener('lunar-weekly-table-assignments-updated', refresh);
    window.addEventListener('lunar-waiter-assignments-updated', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('lunar-weekly-table-assignments-updated', refresh);
      window.removeEventListener('lunar-waiter-assignments-updated', refresh);
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timeoutId = window.setTimeout(() => setNotice(''), 3200);
    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  const saveSchedule = (nextSchedule) => {
    const scheduleToSave = { ...nextSchedule, activeWeekKey: weekKey };
    try {
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(scheduleToSave));
      const existingTables = readJson('lunar_tables');
      if (Array.isArray(existingTables) && existingTables.length > 0) {
        const todayDayKey = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
        const weekTables = nextSchedule?.weeks?.[weekKey] || {};
        const updatedTables = existingTables.map((table) => {
          const tableKey = table?.number || table?.table_number || table?.id;
          const pattern = weekTables?.[tableKey] || nextSchedule?.patterns?.[tableKey] || nextSchedule?.tables?.[tableKey] || {};
          const assignedEntries = Object.entries(pattern).filter(([, slot]) => slot?.waiter);
          if (assignedEntries.length === 0) {
            return { ...table, assignedWaiter: 'Unassigned', workingDays: [] };
          }
          const todayEntry = pattern[todayDayKey]?.waiter ? pattern[todayDayKey] : assignedEntries[0][1];
          const weekdayEntry = ['Tue', 'Wed', 'Thu', 'Fri', 'Mon'].map((d) => pattern[d]).find((s) => s?.waiter) || assignedEntries[0][1];
          const weekendEntry = ['Sat', 'Sun'].map((d) => pattern[d]).find((s) => s?.waiter) || weekdayEntry;
          const weekdayShift = weekdayEntry.shift || table.assignedShift || 'Morning';
          const weekendShift = weekendEntry.shift || weekdayShift;
          return {
            ...table,
            assignedWaiter: todayEntry.waiter,
            assignedShift: weekdayShift,
            assignedTime: getShiftTime(weekdayShift, 'Tue'),
            weekendShift,
            weekendTime: getShiftTime(weekendShift, 'Sat'),
            workingDays: assignedEntries.map(([day]) => day),
          };
        });
        localStorage.setItem('lunar_tables', JSON.stringify(updatedTables));
      }
    } catch {
      setNotice('Could not save assignments in this browser.');
      return false;
    }
    setSchedule(nextSchedule);
    window.dispatchEvent(new Event('lunar-tables-updated'));
    window.dispatchEvent(new Event('lunar-weekly-table-assignments-updated'));
    window.dispatchEvent(new Event('lunar-waiter-assignments-updated'));
    return true;
  };

  const toggleTable = (tableNumber) => {
    setSelectedTables((previous) => previous.includes(tableNumber)
      ? previous.filter((number) => number !== tableNumber)
      : [...previous, tableNumber]);
  };

  const toggleDay = (day) => {
    setSelectedDays((previous) => previous.includes(day)
      ? previous.filter((selected) => selected !== day)
      : DAY_KEYS.filter((option) => option === day || previous.includes(option)));
  };

  const selectCell = (tableNumber, day, assignment) => {
    setSelectedTables((previous) => previous.includes(tableNumber) ? previous : [...previous, tableNumber]);
    setSelectedDays([day]);
    if (assignment) {
      setSelectedWaiter(assignment.waiter);
      setSelectedShift(assignment.shift || 'Morning');
    }
  };

  const applyAssignment = () => {
    if (!selectedTables.length) {
      setNotice('Select at least one table first.');
      return;
    }
    if (!selectedDays.length) {
      setNotice('Select at least one day first.');
      return;
    }
    const nextSchedule = {
      ...schedule,
      tables: Object.fromEntries(tableRecords.map((table) => [table.number, {
        number: table.number,
        id: table.id,
        section: table.section,
        capacity: table.capacity,
        status: table.status
      }]))
    };
    const target = scope === 'pattern'
      ? { ...nextSchedule.patterns }
      : { ...nextSchedule.weeks, [weekKey]: { ...(nextSchedule.weeks?.[weekKey] || {}) } };
    selectedTables.forEach((tableNumber) => {
      const tableSchedule = scope === 'pattern'
        ? { ...(target[tableNumber] || {}) }
        : { ...(target[weekKey]?.[tableNumber] || {}) };
      selectedDays.forEach((day) => {
        tableSchedule[day] = { waiter: selectedWaiter, shift: selectedShift };
      });
      if (scope === 'pattern') target[tableNumber] = tableSchedule;
      else target[weekKey][tableNumber] = tableSchedule;
    });
    if (scope === 'pattern') nextSchedule.patterns = target;
    else nextSchedule.weeks = target;
    if (saveSchedule(nextSchedule)) {
      setNotice(`${selectedTables.length} table${selectedTables.length === 1 ? '' : 's'} assigned to ${selectedWaiter}.`);
      setSelectedTables([]);
    }
  };

  const copyLastWeek = () => {
    const previousWeekStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 7);
    const previousWeekKey = formatDateKey(previousWeekStart);
    const copied = {};
    tableRecords.forEach((table) => {
      copied[table.number] = {};
      DAY_KEYS.forEach((day) => {
        copied[table.number][day] = getAssignmentForDay(schedule, 'week', previousWeekKey, table.number, day);
      });
    });
    const nextSchedule = {
      ...schedule,
      tables: Object.fromEntries(tableRecords.map((table) => [table.number, {
        number: table.number,
        id: table.id,
        section: table.section,
        capacity: table.capacity,
        status: table.status
      }]))
    };
    if (scope === 'pattern') {
      nextSchedule.patterns = { ...schedule.patterns, ...copied };
    } else {
      nextSchedule.weeks = { ...schedule.weeks, [weekKey]: copied };
    }
    if (saveSchedule(nextSchedule)) setNotice(`Copied assignments from ${formatWeekRange(getWeekDates(previousWeekStart))}.`);
  };

  const autoAssign = () => {
    const targetTables = selectedTables.length ? selectedTables : tableRecords.map((table) => table.number);
    const targetDays = selectedDays.length ? selectedDays : DAY_KEYS;
    const loads = Object.fromEntries(waiterOptions.map((waiter) => [waiter, 0]));
    tableRecords.forEach((table) => DAY_KEYS.forEach((day) => {
      const assignment = getAssignmentForDay(schedule, scope, weekKey, table.number, day);
      if (assignment?.waiter && loads[assignment.waiter] !== undefined) loads[assignment.waiter] += 1;
    }));
    const nextSchedule = {
      ...schedule,
      tables: Object.fromEntries(tableRecords.map((table) => [table.number, {
        number: table.number,
        id: table.id,
        section: table.section,
        capacity: table.capacity,
        status: table.status
      }]))
    };
    const target = scope === 'pattern'
      ? { ...nextSchedule.patterns }
      : { ...nextSchedule.weeks, [weekKey]: { ...(nextSchedule.weeks?.[weekKey] || {}) } };
    const prevWeekStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 7);
    const prevWeekKey = formatDateKey(prevWeekStart);
    const prevWeekData = nextSchedule.weeks?.[prevWeekKey] || {};
    const hasPrevWeekAssignments = Object.values(prevWeekData).some((days) =>
      Object.values(days || {}).some((slot) => Boolean(slot?.waiter))
    );
    let assignedCount = 0;
    targetTables.forEach((tableNumber) => {
      const tableSchedule = scope === 'pattern'
        ? { ...(target[tableNumber] || {}) }
        : { ...(target[weekKey]?.[tableNumber] || {}) };
      targetDays.forEach((day) => {
        if (offDays.includes(day)) return;
        if (getAssignmentForDay(schedule, scope, weekKey, tableNumber, day)) return;
        if (hasPrevWeekAssignments) {
          const prevSlot = prevWeekData?.[tableNumber]?.[day];
          if (prevSlot?.waiter) {
            tableSchedule[day] = { waiter: prevSlot.waiter, shift: prevSlot.shift || selectedShift };
            if (loads[prevSlot.waiter] !== undefined) loads[prevSlot.waiter] += 1;
            assignedCount += 1;
            return;
          }
        }
        const waiter = [...waiterOptions].sort((a, b) => loads[a] - loads[b] || a.localeCompare(b))[0];
        if (!waiter) return;
        tableSchedule[day] = { waiter, shift: selectedShift };
        loads[waiter] = (loads[waiter] || 0) + 1;
        assignedCount += 1;
      });
      if (scope === 'pattern') target[tableNumber] = tableSchedule;
      else target[weekKey][tableNumber] = tableSchedule;
    });
    if (!assignedCount) {
      setNotice('There are no empty slots in the selected tables and days.');
      return;
    }
    if (scope === 'pattern') nextSchedule.patterns = target;
    else nextSchedule.weeks = target;
    if (saveSchedule(nextSchedule)) setNotice(`Auto-assigned ${assignedCount} empty table slots across ${waiterOptions.length} waiters.`);
  };

  const [offDays, setOffDays] = useState(() => {
    const saved = readJson('lunar_restaurant_off_days_v1');
    return Array.isArray(saved) ? saved : ['Mon'];
  });
  const [daySchedules, setDaySchedules] = useState(() => {
    const saved = readJson('lunar_restaurant_day_schedules_v1');
    if (saved && typeof saved === 'object') return saved;
    return DAY_KEYS.reduce((acc, d) => {
      acc[d] = { open: '09:00 AM', close: '10:00 PM' };
      return acc;
    }, {});
  });
  const [customShiftLabels, setCustomShiftLabels] = useState(() => {
    const saved = readJson('lunar_restaurant_shift_labels_v1');
    if (saved && typeof saved === 'object') return saved;
    return {
      Morning: '10:00 AM – 3:00 PM',
      Evening: '3:00 PM – 9:00 PM',
      Morning_9_2: '9:00 AM – 2:00 PM',
      Evening_2_10: '2:00 PM – 10:00 PM'
    };
  });
  const [manageOffModalOpen, setManageOffModalOpen] = useState(false);

  const updateDaySchedule = (day, field, value) => {
    setDaySchedules((prev) => {
      const next = { ...prev, [day]: { ...(prev[day] || { open: '09:00 AM', close: '10:00 PM' }), [field]: value } };
      try {
        localStorage.setItem('lunar_restaurant_day_schedules_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const updateShiftLabel = (shiftKey, value) => {
    setCustomShiftLabels((prev) => {
      const next = { ...prev, [shiftKey]: value };
      try {
        localStorage.setItem('lunar_restaurant_shift_labels_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleOffDay = (day) => {
    setOffDays((prev) => {
      const next = prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day];
      try {
        localStorage.setItem('lunar_restaurant_off_days_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearCellAssignment = (tableNumber, dayKey) => {
    const nextSchedule = { ...schedule };
    if (scope === 'pattern') {
      const nextPatterns = { ...(nextSchedule.patterns || {}) };
      const tablePat = { ...(nextPatterns[tableNumber] || {}) };
      delete tablePat[dayKey];
      nextPatterns[tableNumber] = tablePat;
      nextSchedule.patterns = nextPatterns;
    } else {
      const nextWeeks = { ...(nextSchedule.weeks || {}) };
      const weekData = { ...(nextWeeks[weekKey] || {}) };
      const tableWeek = { ...(weekData[tableNumber] || {}) };
      tableWeek[dayKey] = null;
      weekData[tableNumber] = tableWeek;
      nextWeeks[weekKey] = weekData;
      nextSchedule.weeks = nextWeeks;
    }
    saveSchedule(nextSchedule);
    setNotice(`Unassigned ${tableNumber} on ${dayKey}.`);
  };

  const getShiftOptionLabel = (shift) => {
    const baseName = shift.startsWith('Morning') ? 'Morning' : 'Evening';
    const time = customShiftLabels[shift] || SHIFT_TIME_LABELS[shift]?.weekday || '';
    return `${baseName} · ${time}`;
  };
  const [tablePage, setTablePage] = useState(1);
  const TABLES_PER_PAGE = 5;
  const totalTablePages = Math.max(1, Math.ceil(tableRecords.length / TABLES_PER_PAGE));
  const safeTablePage = Math.min(tablePage, totalTablePages);
  const paginatedTableRecords = tableRecords.slice(
    (safeTablePage - 1) * TABLES_PER_PAGE,
    safeTablePage * TABLES_PER_PAGE
  );
  return (
    <section className="space-y-5 pb-4 text-[#33151C]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-3 rounded-full border border-[#E8D5D8] bg-white px-2 py-1.5 shadow-2xs">
            <button type="button" onClick={() => setWeekStart((date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - 7))} aria-label="Previous week" className="rounded-full p-2 text-[#5B1123] hover:bg-[#FDF2F4]"><ChevronLeft size={17} /></button>
            <span className="min-w-[160px] text-center text-sm font-semibold text-[#33151C]">{formatWeekRange(weekDates)}</span>
            <button type="button" onClick={() => setWeekStart((date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7))} aria-label="Next week" className="rounded-full p-2 text-[#5B1123] hover:bg-[#FDF2F4]"><ChevronRight size={17} /></button>
          </div>
          <button type="button" onClick={autoAssign} className="inline-flex items-center gap-2 rounded-full bg-[#5B1123] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#73162C] cursor-pointer"><RotateCw size={14} />Auto-assign</button>
        </div>
        <button
          type="button"
          onClick={() => setManageOffModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[#5B1123] bg-white px-4 py-2.5 text-xs font-semibold text-[#5B1123] transition-colors hover:bg-[#FDF2F4] cursor-pointer"
        >
          Manage Off Days & Shifts
        </button>
      </div>

      <div className="rounded-2xl border border-[#F2D8DE] bg-white p-4 text-[#33151C] shadow-2xs sm:p-5">
        <div className="grid gap-4 xl:grid-cols-[minmax(150px,1fr)_minmax(190px,0.9fr)_minmax(250px,1.2fr)_minmax(310px,2fr)_auto] xl:items-end">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#33151C]">{selectedTables.length} {selectedTables.length === 1 ? 'table' : 'tables'} selected</p>
            <p className="mt-1 truncate text-xs text-[#8A6F75]">{selectedTables.length ? selectedTables.join(', ') : 'Select table rows below'}</p>
          </div>
          <label className="block text-xs font-semibold text-[#6A1B2E]">Waiter
            <span className="relative mt-1.5 block">
              <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C5A59]" />
              <select value={selectedWaiter} onChange={(event) => setSelectedWaiter(event.target.value)} className="w-full appearance-none rounded-full border border-[#E8D5D8] bg-white py-2.5 pl-9 pr-9 text-sm font-medium text-[#33151C] outline-none focus:border-[#5B1123]">
                {waiterOptions.map((waiter) => <option key={waiter} value={waiter}>{waiter}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C5A59]" />
            </span>
          </label>
          <label className="block text-xs font-semibold text-[#6A1B2E]">Shift
            <span className="relative mt-1.5 block">
              <select value={selectedShift} onChange={(event) => setSelectedShift(event.target.value)} title={`Weekday: ${SHIFT_TIMES[selectedShift].weekday}; weekend: ${SHIFT_TIMES[selectedShift].weekend}`} className="w-full appearance-none rounded-full border border-[#E8D5D8] bg-white px-4 py-2.5 pr-9 text-sm font-medium text-[#33151C] outline-none focus:border-[#5B1123]">
                {SHIFT_OPTIONS.map((shift) => <option key={shift} value={shift}>{getShiftOptionLabel(shift)}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C5A59]" />
            </span>
          </label>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-[#6A1B2E]">Days</p>
            <div className="flex flex-wrap gap-1.5">
              {DAY_KEYS.map((day) => {
                const isOff = offDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isOff}
                    onClick={() => !isOff && toggleDay(day)}
                    aria-pressed={!isOff && selectedDays.includes(day)}
                    title={isOff ? `${day} is Off` : undefined}
                    className={`h-9 min-w-9 rounded-full px-3 text-xs font-semibold transition-colors ${
                      isOff
                        ? 'border border-[#F1E4E3] bg-[#FBF7F8] text-[#B8A3A8] cursor-not-allowed line-through'
                        : selectedDays.includes(day)
                        ? 'bg-[#5B1123] text-white'
                        : 'border border-[#E8D5D8] bg-white text-[#5B1123] hover:bg-[#FDF2F4]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
          <button type="button" onClick={applyAssignment} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#5B1123] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#73162C] cursor-pointer"><Check size={16} />Apply</button>
        </div>
      </div>

      {notice && <div role="status" className="fixed bottom-5 right-5 z-[80] max-w-[calc(100vw-2.5rem)] rounded-xl border border-[#F2D8DE] bg-white px-4 py-3 text-sm font-medium text-[#5B1123] shadow-lg">{notice}</div>}

      <div className="overflow-hidden rounded-2xl border border-[#F2D8DE] bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#FFF5F7] text-[11px] font-semibold uppercase tracking-wider text-[#6A1B2E]">
                <th className="sticky left-0 z-20 w-[225px] bg-[#FFF5F7] px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={tableRecords.length > 0 && tableRecords.every((t) => selectedTables.includes(t.number))}
                      onChange={() => {
                        const allSelected = tableRecords.length > 0 && tableRecords.every((t) => selectedTables.includes(t.number));
                        setSelectedTables(allSelected ? [] : tableRecords.map((t) => t.number));
                      }}
                      aria-label="Select all tables"
                      className="h-4 w-4 accent-[#5B1123] cursor-pointer"
                    />
                    <span>TABLE</span>
                  </div>
                </th>
                {weekDates.map(({ key, date }) => (
                  <th key={key} className="min-w-[150px] px-2.5 py-3.5 text-center">
                    {key} {date.getDate()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1E4E3]">
              {paginatedTableRecords.map((table) => {
                const selected = selectedTables.includes(table.number);
                return (
                  <tr key={table.number} className="bg-white">
                    <td className="sticky left-0 z-10 border-r border-[#F1E4E3] bg-white px-4 py-3">
                      <div className="flex items-center gap-3">
                        <input type="checkbox" checked={selected} onChange={() => toggleTable(table.number)} aria-label={`Select ${table.number}`} className="h-4 w-4 accent-[#5B1123]" />
                        <div className="min-w-0">
                          <p className="font-bold text-[#33151C]">{table.number}</p>
                          <p className="truncate text-xs text-[#7A6E71]">{table.section || 'Indoor'} · {table.capacity || 4}</p>
                        </div>
                      </div>
                    </td>
                    {weekDates.map(({ key }) => {
                      if (offDays.includes(key)) {
                        return (
                          <td key={key} className="px-1.5 py-1.5">
                            <div className="flex h-[54px] w-full items-center justify-center rounded-2xl bg-[#FAF6F2] border border-[#E8D5D8] text-xs font-semibold text-[#9A8A8D] select-none">
                              Off (Closed)
                            </div>
                          </td>
                        );
                      }
                      const assignment = getAssignmentForDay(schedule, scope, weekKey, table.number, key);
                      return (
                        <td key={key} className="px-1.5 py-1.5">
                          {assignment ? (
                            <button type="button" onClick={() => selectCell(table.number, key, assignment)} onDoubleClick={() => clearCellAssignment(table.number, key)} title={`${assignment.waiter} · ${assignment.shift} (Double-click to unassign)`} className={`flex h-[54px] w-full items-center justify-between gap-2 rounded-2xl px-3 text-left transition-shadow hover:shadow-sm ${assignment.shift === 'Morning' || assignment.shift === 'Morning_9_2' ? 'bg-[#FFF1D7] text-[#765000]' : 'bg-[#F7E2E8] text-[#5B1123]'}`}>
                              <span className="truncate font-medium">{assignment.waiter}</span>
                              <span className="shrink-0 text-xs font-bold">{assignment.shift.startsWith('Evening') ? 'E' : 'M'}</span>
                            </button>
                          ) : (
                            <button type="button" onClick={() => selectCell(table.number, key, null)} className="flex h-[54px] w-full items-center justify-center rounded-2xl border-2 border-dashed border-[#D98EA1] bg-white px-2 text-sm font-medium text-[#A52C4C] transition-colors hover:bg-[#FFF7F8]">+ Assign</button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-[#F1E4E3] bg-white px-4 py-3 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeTablePage <= 1}
              onClick={() => setTablePage((p) => Math.max(1, p - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E8D5D8] text-[#5B1123] hover:bg-[#FDF2F4] disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalTablePages }, (_, idx) => idx + 1).map((pg) => (
              <button
                key={pg}
                type="button"
                onClick={() => setTablePage(pg)}
                className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs transition-colors ${
                  safeTablePage === pg
                    ? 'bg-[#5B1123] font-bold text-white shadow-xs'
                    : 'font-medium text-[#33151C] hover:bg-[#FDF2F4]'
                }`}
              >
                {pg}
              </button>
            ))}
            <button
              type="button"
              disabled={safeTablePage >= totalTablePages}
              onClick={() => setTablePage((p) => Math.min(totalTablePages, p + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E8D5D8] text-[#5B1123] hover:bg-[#FDF2F4] disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {manageOffModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setManageOffModalOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[#E8D5D8] bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F1E4E3] pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6E71]">Restaurant Schedule</p>
                <h3 className="font-serif text-xl font-bold text-[#5B1123]">Manage Off Days & Shifts</h3>
              </div>
              <button
                type="button"
                onClick={() => setManageOffModalOpen(false)}
                className="rounded-lg bg-[#FDF2F4] px-2.5 py-1 text-xs font-bold text-[#5B1123] hover:bg-[#F7E2E8] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="text-xs font-bold uppercase text-[#7A6E71] mb-2">Day-Wise Restaurant Timing & Off Days</p>
              <div className="space-y-2">
                {DAY_KEYS.map((day) => {
                  const isOff = offDays.includes(day);
                  const sched = daySchedules[day] || { open: '09:00 AM', close: '10:00 PM' };
                  return (
                    <div key={day} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F1E4E3] bg-[#FAF6F2]/70 px-3 py-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-9 font-bold text-[#5B1123]">{day}</span>
                        <button
                          type="button"
                          onClick={() => toggleOffDay(day)}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                            isOff
                              ? 'bg-[#5B1123] text-white'
                              : 'bg-[#DCFCE7] text-[#15803D]'
                          }`}
                        >
                          {isOff ? 'Off (Closed)' : 'Open'}
                        </button>
                      </div>
                      {!isOff && (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={sched.open}
                            onChange={(e) => updateDaySchedule(day, 'open', e.target.value)}
                            placeholder="09:00 AM"
                            className="w-24 rounded-lg border border-[#E8D5D8] bg-white px-2 py-1 text-[11px] font-semibold text-[#33151C] outline-none focus:border-[#5B1123]"
                          />
                          <span className="text-[#7A6E71]">to</span>
                          <input
                            type="text"
                            value={sched.close}
                            onChange={(e) => updateDaySchedule(day, 'close', e.target.value)}
                            placeholder="10:00 PM"
                            className="w-24 rounded-lg border border-[#E8D5D8] bg-white px-2 py-1 text-[11px] font-semibold text-[#33151C] outline-none focus:border-[#5B1123]"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase text-[#7A6E71] mb-2">Edit Shift Timings</p>
              <div className="space-y-2 text-xs">
                {SHIFT_OPTIONS.map((shift) => {
                  const baseName = shift.startsWith('Morning') ? 'Morning' : 'Evening';
                  return (
                    <div key={shift} className="flex items-center justify-between gap-3 rounded-xl border border-[#F1E4E3] bg-[#FAF6F2] px-3 py-2 font-semibold text-[#33151C]">
                      <span className="w-20 text-[#5B1123] font-bold">{baseName}</span>
                      <input
                        type="text"
                        value={customShiftLabels[shift] || ''}
                        onChange={(e) => updateShiftLabel(shift, e.target.value)}
                        className="flex-1 rounded-lg border border-[#E8D5D8] bg-white px-2.5 py-1 text-xs font-semibold text-[#33151C] outline-none focus:border-[#5B1123]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#F1E4E3]">
              <button
                type="button"
                onClick={() => setManageOffModalOpen(false)}
                className="rounded-xl bg-[#5B1123] px-5 py-2 text-xs font-bold text-white hover:bg-[#73162C] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default TableAssignManager;
