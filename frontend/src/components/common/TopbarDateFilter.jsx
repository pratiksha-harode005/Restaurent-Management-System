import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Calendar, ChevronDown, X } from 'lucide-react';

export const TopbarDateFilter = ({
  defaultStartDate = '2026-11-24',
  onOpen,
  onDateChange
}) => {
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [filterStartDate, setFilterStartDate] = useState(defaultStartDate);
  const [filterEndDate, setFilterEndDate] = useState('');
  const [dateFilterApplied, setDateFilterApplied] = useState({
    startDate: defaultStartDate,
    endDate: ''
  });
  const dateDropdownRef = useRef(null);

  useEffect(() => {
    if (!dateDropdownOpen) return;
    const handleOutsideClick = (e) => {
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(e.target)) {
        setDateDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [dateDropdownOpen]);

  const displayDateLabel = useMemo(() => {
    if (!dateFilterApplied.startDate) return 'All Dates';
    const formatD = (ds) => {
      if (!ds) return '';
      const d = new Date(ds + 'T00:00:00');
      return isNaN(d.getTime())
        ? ds
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    if (dateFilterApplied.endDate && dateFilterApplied.endDate !== dateFilterApplied.startDate) {
      return `${formatD(dateFilterApplied.startDate)} - ${formatD(dateFilterApplied.endDate)}`;
    }
    return formatD(dateFilterApplied.startDate);
  }, [dateFilterApplied]);

  return (
    <div className="relative" ref={dateDropdownRef}>
      <button
        type="button"
        onClick={() => {
          setDateDropdownOpen((prev) => {
            const next = !prev;
            if (next && onOpen) onOpen();
            return next;
          });
        }}
        className={`bg-white rounded-full border px-2.5 sm:px-4 py-1 sm:py-1.5 text-[11px] sm:text-[13px] text-[#3C3031] font-medium flex items-center gap-1.5 sm:gap-2 shadow-2xs transition-colors cursor-pointer select-none whitespace-nowrap ${
          dateDropdownOpen
            ? 'border-[#B5662C]'
            : 'border-[#EAE3DF] hover:border-[#B5662C]'
        }`}
        title="Select Date or Date Range"
      >
        <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#B5662C] shrink-0" />
        <span>{displayDateLabel}</span>
        <ChevronDown
          className={`w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#817773] shrink-0 transition-transform ${
            dateDropdownOpen ? 'rotate-180 text-[#B5662C]' : ''
          }`}
        />
      </button>

      {dateDropdownOpen && (
        <div className="fixed left-3 right-3 top-24 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 bg-white rounded-2xl border border-[#EAE3DF] shadow-xl p-4 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#EAE3DF]">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#B5662C]" />
              <span className="font-bold text-sm text-[#3C3031]">Date Filter</span>
            </div>
            <button
              type="button"
              onClick={() => setDateDropdownOpen(false)}
              className="text-[#817773] hover:text-[#3C3031] p-1 rounded-md cursor-pointer"
              aria-label="Close date filter"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const nextRange = {
                startDate: filterStartDate,
                endDate: filterEndDate
              };
              setDateFilterApplied(nextRange);
              if (onDateChange) onDateChange(nextRange);
              setDateDropdownOpen(false);
            }}
            className="mt-3 space-y-3"
          >
            <div>
              <label className="block text-[11px] font-bold text-[#3C3031] mb-1">
                Start Date <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="date"
                required
                value={filterStartDate}
                onChange={(e) => setFilterStartDate(e.target.value)}
                className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-1.5 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-[#3C3031]">
                  End Date
                </label>
                <span className="text-[10px] text-[#817773] italic">(Optional)</span>
              </div>
              <input
                type="date"
                value={filterEndDate}
                min={filterStartDate || undefined}
                onChange={(e) => setFilterEndDate(e.target.value)}
                className="w-full bg-[#F8F4F2] border border-[#EAE3DF] rounded-xl px-3 py-1.5 text-xs text-[#3C3031] font-semibold focus:outline-none focus:ring-2 focus:ring-[#B5662C] focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#EAE3DF]">
              <button
                type="button"
                onClick={() => {
                  setFilterStartDate(defaultStartDate);
                  setFilterEndDate('');
                  const resetRange = { startDate: defaultStartDate, endDate: '' };
                  setDateFilterApplied(resetRange);
                  if (onDateChange) onDateChange(resetRange);
                  setDateDropdownOpen(false);
                }}
                className="flex-1 py-1.5 px-3 rounded-xl border border-[#EAE3DF] text-[#817773] hover:bg-[#F8F4F2] font-semibold text-xs transition-colors cursor-pointer"
              >
                Reset (Today)
              </button>
              <button
                type="submit"
                className="flex-1 py-1.5 px-3 rounded-xl bg-[#B5662C] hover:bg-[#9A4A22] text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
              >
                Apply Filter
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default TopbarDateFilter;

