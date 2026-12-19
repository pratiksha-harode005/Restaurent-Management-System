import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  Table2,
  Users,
  X
} from 'lucide-react';
import { useAppStore } from '../../../store/store';
import {
  buildReservationMonitoringRows,
  normalizeTableNumber,
  readTableStatusOverrides,
  writeTableStatusOverride,
  TABLE_STATUS_OVERRIDES_KEY
} from '../../../utils/tableReservations';

const ITEMS_PER_PAGE = 5;

const statusStyles = {
  Available: 'bg-[#DCFCE7] text-[#15803D]',
  Reserved: 'bg-[#FEF0E4] text-[#C2410C]',
  Occupied: 'bg-[#FDE8EC] text-[#B91C1C]',
  Cleaning: 'bg-[#E0F2FE] text-[#0369A1]'
};

const MonitoringStatus = ({ status }) => {
  const dotStyles = {
    Available: 'bg-[#16A34A]',
    Reserved: 'bg-[#EA580C]',
    Occupied: 'bg-[#E11D48]',
    Cleaning: 'bg-[#0284C7]'
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyles[status] || 'bg-gray-100 text-gray-700'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[status] || 'bg-gray-500'}`} />
      {status}
    </span>
  );
};

const MetricCard = ({ label, count, icon: Icon, iconClass }) => (
  <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#F2D8DE] bg-white p-4 shadow-2xs">
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconClass}`}>
      <Icon size={18} strokeWidth={2.2} />
    </div>
    <div className="min-w-0">
      <p className="text-2xl font-bold leading-none tracking-tight text-[#5B1123]">{count}</p>
      <p className="mt-1 truncate text-xs font-medium text-[#6C5A59]">{label}</p>
    </div>
  </div>
);

const TableMonitoringAdmin = () => {
  const { tables = [], bookings = [], updateTableStatus } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [capacityFilter, setCapacityFilter] = useState('All Capacities');
  const [capacityDropdownOpen, setCapacityDropdownOpen] = useState(false);
  const capacityDropdownRef = useRef(null);
  const [areaFilter, setAreaFilter] = useState('All Areas');
  const [areaDropdownOpen, setAreaDropdownOpen] = useState(false);
  const areaDropdownRef = useRef(null);
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const statusDropdownRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewingTable, setViewingTable] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('Available');
  const [statusOverrides, setStatusOverrides] = useState(readTableStatusOverrides);

  const [lunarTablesVersion, setLunarTablesVersion] = useState(0);
  useEffect(() => {
    const bump = () => setLunarTablesVersion((v) => v + 1);
    const syncTableOverrides = () => setStatusOverrides(readTableStatusOverrides());
    const onStorage = (e) => {
      if (!e.key || e.key === 'lunar_tables' || e.key === 'lunar_weekly_table_assignments_v1') bump();
      if (!e.key || e.key === TABLE_STATUS_OVERRIDES_KEY) syncTableOverrides();
    };
    window.addEventListener('lunar-tables-updated', bump);
    window.addEventListener('lunar-weekly-table-assignments-updated', bump);
    window.addEventListener('lunar-waiter-assignments-updated', bump);
    window.addEventListener('lunar-table-status-updated', syncTableOverrides);
    window.addEventListener('storage', onStorage);
    const handleOutsideClick = (event) => {
      if (capacityDropdownRef.current && !capacityDropdownRef.current.contains(event.target)) {
        setCapacityDropdownOpen(false);
      }
      if (areaDropdownRef.current && !areaDropdownRef.current.contains(event.target)) {
        setAreaDropdownOpen(false);
      }
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target)) {
        setStatusDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      window.removeEventListener('lunar-tables-updated', bump);
      window.removeEventListener('lunar-weekly-table-assignments-updated', bump);
      window.removeEventListener('lunar-waiter-assignments-updated', bump);
      window.removeEventListener('lunar-table-status-updated', syncTableOverrides);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  const monitoringTables = useMemo(() => {
    const storeTableIds = new Map(tables.map((table) => [
      normalizeTableNumber(table.id || table.number),
      table.id
    ]));
    const waiterByTable = new Map();
    try {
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
    } catch {
      // ignore storage errors
    }
    return buildReservationMonitoringRows(bookings, statusOverrides)
      .map((table) => {
        const syncedWaiter = waiterByTable.get(String(table.id || '').toUpperCase());
        return {
          ...table,
          ...(syncedWaiter ? { assignedWaiter: syncedWaiter } : {}),
          storeTableId: storeTableIds.get(table.id)
        };
      })
      .sort((a, b) => {
        const tA = a.bookingCreatedAt ? new Date(a.bookingCreatedAt).getTime() || 0 : 0;
        const tB = b.bookingCreatedAt ? new Date(b.bookingCreatedAt).getTime() || 0 : 0;
        return tB - tA;
      });
  }, [tables, bookings, statusOverrides, lunarTablesVersion]);

  const tableStats = useMemo(() => ({
    total: monitoringTables.length,
    available: monitoringTables.filter((table) => table.status === 'Available').length,
    reserved: monitoringTables.filter((table) => table.status === 'Reserved').length,
    occupied: monitoringTables.filter((table) => table.status === 'Occupied').length,
    cleaning: monitoringTables.filter((table) => table.status === 'Cleaning').length
  }), [monitoringTables]);

  const filteredTables = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return monitoringTables.filter((table) => {
      const matchesSearch = !query || [
        table.id,
        table.guestName,
        table.bookingId,
        table.assignedWaiter,
        table.diningArea
      ].some((value) => String(value).toLowerCase().includes(query));
      const matchesCapacity = capacityFilter === 'All Capacities' || table.baseCapacity === Number(capacityFilter);
      const matchesArea = areaFilter === 'All Areas' || table.diningArea === areaFilter;
      const matchesStatus = statusFilter === 'All Status' || table.status === statusFilter;
      return matchesSearch && matchesCapacity && matchesArea && matchesStatus;
    });
  }, [monitoringTables, searchTerm, capacityFilter, areaFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTables.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageStart = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const displayedTables = filteredTables.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  const resetFilters = () => {
    setSearchTerm('');
    setCapacityFilter('All Capacities');
    setAreaFilter('All Areas');
    setAreaDropdownOpen(false);
    setStatusFilter('All Status');
    setStatusDropdownOpen(false);
    setCurrentPage(1);
  };

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setCurrentPage(1);
  };

  return (
    <div className="space-y-5 pb-2 font-hanken animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#5B1123] sm:text-3xl">Table Monitoring</h1>
        <p className="mt-1 text-sm text-[#6C5A59]">Manage table status and allocate tables to guests.</p>
      </div>

      <section aria-label="Table status summary" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 sm:gap-4">
        <MetricCard label="Total Tables" count={tableStats.total} icon={Table2} iconClass="bg-[#7E1D2D] text-white" />
        <MetricCard label="Available" count={tableStats.available} icon={Check} iconClass="bg-[#DCFCE7] text-[#15803D]" />
        <MetricCard label="Reserved" count={tableStats.reserved} icon={CalendarDays} iconClass="bg-[#FEF0E4] text-[#C2410C]" />
        <MetricCard label="Occupied" count={tableStats.occupied} icon={Users} iconClass="bg-[#FDE8EC] text-[#B91C1C]" />
        <MetricCard label="Cleaning" count={tableStats.cleaning} icon={Sparkles} iconClass="bg-[#E0F2FE] text-[#0369A1]" />
      </section>

      <section aria-label="Filter tables" className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative" ref={capacityDropdownRef}>
            <button
              type="button"
              aria-label="Filter by table capacity"
              aria-expanded={capacityDropdownOpen}
              onClick={() => {
                setCapacityDropdownOpen((open) => !open);
                setAreaDropdownOpen(false);
                setStatusDropdownOpen(false);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#73162C] hover:bg-[#5B1123] px-4 text-xs font-semibold text-white shadow-2xs transition-colors cursor-pointer select-none"
            >
              <Filter size={14} className="shrink-0" />
              <span>{capacityFilter === 'All Capacities' ? 'Table Capacity' : `${capacityFilter} Seater`}</span>
              <ChevronDown size={14} className={`shrink-0 transition-transform ${capacityDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            {capacityDropdownOpen && (
              <div className="absolute left-0 top-full mt-2 w-44 rounded-2xl border border-[#F2D8DE] bg-white py-1.5 shadow-xl z-30 text-xs text-[#33151C]">
                {[
                  { value: 'All Capacities', label: 'Table Capacity' },
                  { value: '2', label: '2 Seater' },
                  { value: '4', label: '4 Seater' },
                  { value: '6', label: '6 Seater' }
                ].map((opt) => {
                  const isSelected = String(capacityFilter) === String(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setCapacityFilter(opt.value);
                        setCapacityDropdownOpen(false);
                        setCurrentPage(1);
                      }}
                      className={`w-full px-3.5 py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FDF2F4] text-[#5B1123] font-bold'
                          : 'font-medium hover:bg-[#FDF5F6] hover:text-[#5B1123]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check size={14} className="text-[#5B1123] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="relative" ref={areaDropdownRef}>
            <button
              type="button"
              aria-label="Filter by dining area"
              aria-expanded={areaDropdownOpen}
              onClick={() => {
                setAreaDropdownOpen((open) => !open);
                setCapacityDropdownOpen(false);
                setStatusDropdownOpen(false);
              }}
              className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold shadow-2xs transition-colors cursor-pointer select-none ${
                areaFilter !== 'All Areas'
                  ? 'border-[#8B1E3F]/40 bg-[#FDF2F4] text-[#5B1123]'
                  : 'border-[#F2D8DE] bg-white text-[#33151C] hover:bg-[#FAF5F0]'
              }`}
            >
              <MapPin size={14} className="text-[#8B1E3F] shrink-0" />
              <span>{areaFilter}</span>
              <ChevronDown size={14} className={`text-[#7A6E71] shrink-0 transition-transform ${areaDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            {areaDropdownOpen && (
              <div className="absolute left-0 top-full mt-2 w-40 rounded-2xl border border-[#F2D8DE] bg-white py-1.5 shadow-xl z-30 text-xs text-[#33151C]">
                {['Indoor', 'Outdoor'].map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => {
                      setAreaFilter(area);
                      setAreaDropdownOpen(false);
                      setCurrentPage(1);
                    }}
                    className={`w-full px-3.5 py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${
                      areaFilter === area
                        ? 'bg-[#FDF2F4] text-[#5B1123] font-bold'
                        : 'font-medium hover:bg-[#FDF5F6] hover:text-[#5B1123]'
                    }`}
                  >
                    <span>{area}</span>
                    {areaFilter === area && <Check size={14} className="text-[#5B1123] shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative" ref={statusDropdownRef}>
            <button
              type="button"
              aria-label="Filter by status"
              aria-expanded={statusDropdownOpen}
              onClick={() => {
                setStatusDropdownOpen((open) => !open);
                setCapacityDropdownOpen(false);
                setAreaDropdownOpen(false);
              }}
              className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold shadow-2xs transition-colors cursor-pointer select-none ${
                statusFilter !== 'All Status'
                  ? 'border-[#8B1E3F]/40 bg-[#FDF2F4] text-[#5B1123]'
                  : 'border-[#F2D8DE] bg-white text-[#33151C] hover:bg-[#FAF5F0]'
              }`}
            >
              <CalendarDays size={14} className="text-[#8B1E3F] shrink-0" />
              <span>{statusFilter}</span>
              <ChevronDown size={14} className={`text-[#7A6E71] shrink-0 transition-transform ${statusDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            {statusDropdownOpen && (
              <div className="absolute left-0 top-full mt-2 w-44 rounded-2xl border border-[#F2D8DE] bg-white py-1.5 shadow-xl z-30 text-xs text-[#33151C]">
                {['Available', 'Occupied', 'Cleaning'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      setStatusFilter(status);
                      setStatusDropdownOpen(false);
                      setCurrentPage(1);
                    }}
                    className={`w-full px-3.5 py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${
                      statusFilter === status
                        ? 'bg-[#FDF2F4] text-[#5B1123] font-bold'
                        : 'font-medium hover:bg-[#FDF5F6] hover:text-[#5B1123]'
                    }`}
                  >
                    <span>{status}</span>
                    {statusFilter === status && <Check size={14} className="text-[#5B1123] shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-2.5">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-[#F2D8DE] bg-white px-4 text-sm text-[#6C5A59] shadow-2xs xl:w-[360px] xl:flex-none">
            <Search size={17} className="shrink-0 text-[#8A7A78]" />
            <input
              type="search"
              aria-label="Search tables"
              value={searchTerm}
              onChange={(event) => { setSearchTerm(event.target.value); setCurrentPage(1); }}
              placeholder="Search by Table ID, Guest Name..."
              className="min-w-0 flex-1 bg-transparent text-xs text-[#33151C] outline-none placeholder:text-[#8A7A78]"
            />
          </label>
          <button type="button" onClick={resetFilters} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#73162C] px-4 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#8B1E3F]">
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </section>

      <section aria-label="Table monitoring list" className="overflow-hidden rounded-2xl border border-[#F2D8DE] bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#8F1533] font-bold text-white">
                <th className="px-4 py-4">Table Number</th>
                <th className="px-4 py-4">Dining Area</th>
                <th className="px-4 py-4">Capacity</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-4 py-4">Guest Name</th>
                <th className="px-4 py-4">Booking ID</th>
                <th className="px-4 py-4">Assigned Waiter</th>
                <th className="px-4 py-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2D8DE] text-[#33151C]">
              {displayedTables.length ? displayedTables.map((table) => (
                <tr key={table.id} className="transition-colors hover:bg-[#FAF4F0]/70">
                  <td className="whitespace-nowrap px-4 py-4 font-bold">{table.id}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-[#4A4545]">{table.diningArea}</td>
                  <td className="whitespace-nowrap px-4 py-4 font-medium">{table.displayCapacity}</td>
                  <td className="whitespace-nowrap px-4 py-4"><MonitoringStatus status={table.status} /></td>
                  <td className="whitespace-nowrap px-4 py-4 font-medium">{table.guestName}</td>
                  <td className="whitespace-nowrap px-4 py-4 font-bold text-[#8F1533]">{table.bookingId}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-[#4A4545]">{table.assignedWaiter}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-center">
                    <button type="button" onClick={() => { setViewingTable(table); setSelectedStatus(table.status); }} className="inline-flex items-center gap-1 rounded-full border border-[#D94B68]/60 bg-white px-3.5 py-1.5 font-semibold text-[#8F1533] transition-colors hover:bg-[#8F1533] hover:text-white">
                      View <ChevronDown size={13} />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={8} className="px-4 py-14 text-center text-sm text-[#7A6E71]">No tables match your search and filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-end gap-3 border-t border-[#F2D8DE] px-4 py-4 text-xs sm:flex-row sm:px-5">
          <div className="flex items-center gap-1.5" aria-label="Table pages">
            <button type="button" aria-label="Previous page" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F2D8DE] text-[#7A6E71] transition-colors hover:bg-[#FAF4F0] disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronLeft size={15} />
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
              <button key={page} type="button" aria-current={safeCurrentPage === page ? 'page' : undefined} onClick={() => setCurrentPage(page)} className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-colors ${safeCurrentPage === page ? 'bg-[#8F1533] text-white' : 'text-[#33151C] hover:bg-[#FAF4F0]'}`}>
                {page}
              </button>
            ))}
            <button type="button" aria-label="Next page" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F2D8DE] text-[#7A6E71] transition-colors hover:bg-[#FAF4F0] disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {viewingTable && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2D2528]/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewingTable(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="table-monitoring-dialog-title" className="max-h-[calc(100vh-2rem)] w-full max-w-[500px] overflow-y-auto overflow-x-hidden rounded-2xl border border-[#F2D8DE] bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 bg-[#AC1F3D] px-5 py-3.5 text-white">
              <h2 id="table-monitoring-dialog-title" className="flex min-w-0 items-center gap-2.5 text-base font-bold">
                <Table2 size={18} className="shrink-0" />
                <span className="truncate">Table Details &amp; Allocation - {viewingTable.id}</span>
              </h2>
              <button type="button" aria-label="Close table details" onClick={() => setViewingTable(null)} className="shrink-0 rounded-full p-1 text-white/90 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>

            <div className="space-y-3.5 p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#F5D8DE] bg-[#FDF5F6] px-4 py-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-base font-bold text-[#33151C]">{viewingTable.id} ({viewingTable.diningArea})</h3>
                  <p className="mt-0.5 text-xs text-[#7A6E71]">Capacity: {viewingTable.displayCapacity} Guests</p>
                </div>
                <MonitoringStatus status={viewingTable.status} />
              </div>

              <dl className="grid grid-cols-1 gap-x-5 gap-y-3 rounded-xl border border-[#F5D8DE] bg-[#FFFAFA] p-4 text-xs sm:grid-cols-2">
                <div><dt className="text-[11px] font-medium text-[#7A6E71]">Guest Name</dt><dd className="mt-0.5 font-semibold text-[#33151C]">{viewingTable.guestName}</dd></div>
                <div><dt className="text-[11px] font-medium text-[#7A6E71]">Assigned Waiter</dt><dd className="mt-0.5 font-semibold text-[#8F1533]">{viewingTable.assignedWaiter}</dd></div>
                <div><dt className="text-[11px] font-medium text-[#7A6E71]">Booking ID</dt><dd className="mt-0.5 font-semibold text-[#8F1533]">{viewingTable.bookingId}</dd></div>
                <div><dt className="text-[11px] font-medium text-[#7A6E71]">Reservation ID</dt><dd className="mt-0.5 font-semibold text-[#33151C]">{viewingTable.reservationId && viewingTable.reservationId !== 'Available' ? viewingTable.reservationId : 'No active reservation'}</dd></div>
                <div><dt className="text-[11px] font-medium text-[#7A6E71]">Booking Date</dt><dd className="mt-0.5 font-semibold text-[#33151C]">{(() => {
                  if (!viewingTable.bookingDate) return '—';
                  const d = new Date(viewingTable.bookingDate);
                  return Number.isNaN(d.getTime()) ? viewingTable.bookingDate : d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
                })()}</dd></div>
                <div><dt className="text-[11px] font-medium text-[#7A6E71]">Reserved Time</dt><dd className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-[#8F1533]">{viewingTable.bookingTime ? <><Clock3 size={13} />{viewingTable.bookingTime}</> : 'No active reservation'}</dd></div>
                <div><dt className="text-[11px] font-medium text-[#7A6E71]">Booking Duration</dt><dd className="mt-0.5 font-semibold text-[#33151C]">{viewingTable.bookingDuration || 'No active reservation'}</dd></div>
              </dl>

              <div>
                <h3 className="mb-2 text-xs font-semibold text-[#33151C]">Change Table Status:</h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {['Available', 'Occupied', 'Cleaning'].map((status) => (
                    <button key={status} type="button" aria-pressed={selectedStatus === status} onClick={() => setSelectedStatus(status)} className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${selectedStatus === status ? 'border-[#AC1F3D] bg-[#AC1F3D] text-white' : 'border-[#F2D8DE] bg-white text-[#33151C] hover:bg-[#FDF5F6]'}`}>
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <button type="button" onClick={() => {
                const nextOverrides = writeTableStatusOverride(viewingTable.id, selectedStatus);
                setStatusOverrides(nextOverrides);
                updateTableStatus?.(viewingTable.storeTableId || viewingTable.id, selectedStatus);
                setViewingTable(null);
              }} className="w-full rounded-xl bg-[#AC1F3D] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#8F1533] cursor-pointer">
                Done
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default TableMonitoringAdmin;
