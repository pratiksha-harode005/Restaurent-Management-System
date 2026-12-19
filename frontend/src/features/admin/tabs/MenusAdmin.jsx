import React, { useState, useMemo } from 'react';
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
  Sun,
  Moon,
  Star,
  ChefHat,
  Clock,
  Calendar,
  Pencil,
  Coffee,
  Wine
} from 'lucide-react';

// Custom icons matching Image 1
const ClocheIcon = ({ size = 16, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 4v2" />
    <path d="M4 18h16a1 1 0 0 0 1-1v-1a8 8 0 0 0-8-8 8 8 0 0 0-8 8v1a1 1 0 0 0 1 1Z" />
    <path d="M4 18v2" />
    <path d="M20 18v2" />
  </svg>
);

const ProhibitedIcon = ({ size = 16, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="9" />
    <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
  </svg>
);

export const MenusAdmin = () => {
  // -----------------------------------------------------------
  // FILTER & SEARCH STATES
  // -----------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [menuTypeFilter, setMenuTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [scheduleFilter, setScheduleFilter] = useState('All');

  // Dropdowns open/close state: 'type' | 'status' | 'schedule' | null
  const [openDropdown, setOpenDropdown] = useState(null);

  // Pagination state: Page 1 shows 6 items (Showing 1 - 6 of 8 menus)
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Modal State for Create / Edit Menu
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [menuForm, setMenuForm] = useState({
    name: '',
    subtitle: '',
    type: 'Breakfast',
    foodItems: 12,
    schedule: '07:00 AM - 11:00 AM',
    availableDays: 'Mon - Sun',
    status: 'Active'
  });

  // -----------------------------------------------------------
  // 8 MENUS DATA MATCHING IMAGE 1 & 3 EXACTLY
  // -----------------------------------------------------------
  const [menusList, setMenusList] = useState([
    {
      id: 'MENU-001',
      name: 'Morning Specials',
      subtitle: 'A fresh start with our breakfast favorites.',
      type: 'Breakfast',
      foodItems: 18,
      schedule: '07:00 AM - 11:00 AM',
      scheduleType: 'time',
      availableDays: 'Mon - Sun',
      status: 'Active',
      icon: Sun,
      iconBg: 'bg-[#FFF4ED]',
      iconColor: 'text-[#EA580C]'
    },
    {
      id: 'MENU-002',
      name: 'Lunch Menu',
      subtitle: 'A wholesome selection for your midday meal.',
      type: 'Lunch',
      foodItems: 32,
      schedule: '12:00 PM - 04:00 PM',
      scheduleType: 'time',
      availableDays: 'Mon - Sun',
      status: 'Active',
      icon: ClocheIcon,
      iconBg: 'bg-[#FDF2F4]',
      iconColor: 'text-[#8B1E3F]'
    },
    {
      id: 'MENU-003',
      name: 'Dinner Menu',
      subtitle: 'Signature dishes for a perfect evening.',
      type: 'Dinner',
      foodItems: 28,
      schedule: '06:00 PM - 11:00 PM',
      scheduleType: 'time',
      availableDays: 'Mon - Sun',
      status: 'Active',
      icon: Moon,
      iconBg: 'bg-[#F5F3FF]',
      iconColor: 'text-[#7C3AED]'
    },
    {
      id: 'MENU-004',
      name: 'Weekend Specials',
      subtitle: 'Curated specials for a delightful weekend.',
      type: 'Special',
      foodItems: 12,
      schedule: 'All Day',
      scheduleType: 'allday',
      availableDays: 'Sat - Sun',
      status: 'Scheduled',
      icon: Star,
      iconBg: 'bg-[#FFF7ED]',
      iconColor: 'text-[#F97316]'
    },
    {
      id: 'MENU-005',
      name: 'Seasonal Menu',
      subtitle: 'Exclusive dishes made with seasonal ingredients.',
      type: 'Special',
      foodItems: 16,
      schedule: '12:00 PM - 10:00 PM',
      scheduleType: 'time',
      availableDays: 'Mon - Sun',
      status: 'Scheduled',
      icon: ProhibitedIcon,
      iconBg: 'bg-[#FDF2F4]',
      iconColor: 'text-[#E11D48]'
    },
    {
      id: 'MENU-006',
      name: 'Chef\'s Selection',
      subtitle: 'Handpicked favorites by our chef.',
      type: 'Special',
      foodItems: 10,
      schedule: '06:00 PM - 11:00 PM',
      scheduleType: 'time',
      availableDays: 'Fri - Sun',
      status: 'Inactive',
      icon: ChefHat,
      iconBg: 'bg-[#FDF2F4]',
      iconColor: 'text-[#E11D48]'
    },
    {
      id: 'MENU-007',
      name: 'Sunday Brunch',
      subtitle: 'Relaxed late morning feast.',
      type: 'Breakfast',
      foodItems: 15,
      schedule: '08:00 AM - 11:30 AM',
      scheduleType: 'time',
      availableDays: 'Sun',
      status: 'Active',
      icon: Coffee,
      iconBg: 'bg-[#FEF3C7]',
      iconColor: 'text-[#D97706]'
    },
    {
      id: 'MENU-008',
      name: 'Beverage Bar',
      subtitle: 'Refreshing drinks, shakes and spirits.',
      type: 'Special',
      foodItems: 24,
      schedule: '11:00 AM - 11:00 PM',
      scheduleType: 'time',
      availableDays: 'Mon - Sun',
      status: 'Active',
      icon: Wine,
      iconBg: 'bg-[#F5F3FF]',
      iconColor: 'text-[#7C3AED]'
    }
  ]);

  // -----------------------------------------------------------
  // 4 TOP METRIC CARDS MATCHING IMAGE 1 EXACTLY
  // Total Menus: 8
  // Active Menus: 5
  // Scheduled Menus: 2
  // Inactive Menus: 1
  // -----------------------------------------------------------
  const metricCards = [
    {
      label: 'Total Menus',
      count: '8',
      icon: ClocheIcon,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#8B1E3F]',
      border: 'border-[#F5D8DE]'
    },
    {
      label: 'Active Menus',
      count: '5',
      icon: Check,
      bg: 'bg-[#E6F8EF]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      label: 'Scheduled Menus',
      count: '2',
      icon: Calendar,
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    },
    {
      label: 'Inactive Menus',
      count: '1',
      icon: ProhibitedIcon,
      bg: 'bg-[#FEE2E2]',
      text: 'text-[#DC2626]',
      border: 'border-[#FECACA]'
    }
  ];

  // -----------------------------------------------------------
  // FILTERING LOGIC
  // -----------------------------------------------------------
  const filteredMenus = useMemo(() => {
    return menusList.filter(item => {
      // 1. Menu Type
      if (menuTypeFilter !== 'All' && item.type !== menuTypeFilter) return false;

      // 2. Status
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;

      // 3. Search input
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchName = item.name.toLowerCase().includes(query);
        const matchSub = item.subtitle.toLowerCase().includes(query);
        if (!matchName && !matchSub) return false;
      }

      return true;
    });
  }, [menusList, menuTypeFilter, statusFilter, searchTerm]);

  // Paginated Slices (6 per page)
  const totalPages = Math.ceil(filteredMenus.length / itemsPerPage);
  const displayedMenus = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredMenus.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredMenus, currentPage]);

  // -----------------------------------------------------------
  // RESET ALL FILTERS
  // -----------------------------------------------------------
  const handleResetFilters = () => {
    setSearchTerm('');
    setMenuTypeFilter('All');
    setStatusFilter('All');
    setScheduleFilter('All');
    setOpenDropdown(null);
    setCurrentPage(1);
  };

  // -----------------------------------------------------------
  // CREATE / EDIT MODAL LOGIC
  // -----------------------------------------------------------
  const handleOpenCreate = () => {
    setEditingMenu(null);
    setMenuForm({
      name: '',
      subtitle: '',
      type: 'Breakfast',
      foodItems: 10,
      schedule: '07:00 AM - 11:00 AM',
      availableDays: 'Mon - Sun',
      status: 'Active'
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (menu) => {
    setEditingMenu(menu);
    setMenuForm({
      name: menu.name,
      subtitle: menu.subtitle,
      type: menu.type,
      foodItems: menu.foodItems,
      schedule: menu.schedule,
      availableDays: menu.availableDays,
      status: menu.status
    });
    setModalOpen(true);
  };

  const handleSaveMenu = (e) => {
    e.preventDefault();
    if (!menuForm.name) return;

    if (editingMenu) {
      setMenusList(prev => prev.map(m => m.id === editingMenu.id ? {
        ...m,
        ...menuForm,
        foodItems: Number(menuForm.foodItems)
      } : m));
    } else {
      const newMenu = {
        id: `MENU-00${menusList.length + 1}`,
        ...menuForm,
        foodItems: Number(menuForm.foodItems),
        scheduleType: menuForm.schedule === 'All Day' ? 'allday' : 'time',
        icon: ClocheIcon,
        iconBg: 'bg-[#FDF2F4]',
        iconColor: 'text-[#8B1E3F]'
      };
      setMenusList(prev => [...prev, newMenu]);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken">
      
      {/* 
        ========================================================
        1. PAGE HEADER
        - Title: "Menus"
        - Subtitle: "Create and manage restaurant menus and their schedules."
        - Action Button: "+ Create Menu" (solid deep wine burgundy #5B1123)
        ========================================================
      */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
            Menus
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#7A6E71] mt-1">
            Create and manage restaurant menus and their schedules.
          </p>
        </div>

        {/* "+ Create Menu" Button matching Image 1 */}
        <button
          type="button"
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] transition-colors shadow-xs cursor-pointer select-none"
        >
          <Plus size={15} />
          <span>Create Menu</span>
        </button>
      </div>

      {/* 
        ========================================================
        2. TOP 4 METRIC CARDS (MATCHING IMAGE 1 EXACTLY)
        - Total Menus: 8
        - Active Menus: 5
        - Scheduled Menus: 2
        - Inactive Menus: 1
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
        3. UNIFIED TABLE CONTAINER (MATCHING IMAGE 1 & 3)
        - Top: Search Input full width
        - Middle: Menu Type, Status, Schedule date range, Reset
        - Table: 7 Columns with ChevronsUpDown sort arrows
        - Bottom: Pagination (Showing 1 - 6 of 8 menus, < 1 2 >)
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
              placeholder="Search by menu name..."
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

          {/* Row 2: Menu Type, Status, Schedule & Reset Button */}
          {/* Row 2: Menu Type, Status, Schedule Date Range Dropdowns & Reset Button (Flexibly filling width with zero blank space) */}
          <div className="flex items-center gap-3 justify-between w-full">
            
            <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              
              {/* Dropdown 1: Menu Type */}
              <div className="relative flex-1 min-w-[140px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'type' ? null : 'type')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    menuTypeFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{menuTypeFilter === 'All' ? 'Menu Type' : menuTypeFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'type' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C]">
                    {['All', 'Breakfast', 'Lunch', 'Dinner', 'Special'].map(tp => (
                      <button
                        key={tp}
                        type="button"
                        onClick={() => { setMenuTypeFilter(tp); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {tp === 'All' ? 'All Types' : tp}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 2: Status */}
              <div className="relative flex-1 min-w-[130px]">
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
                    {['All', 'Active', 'Scheduled', 'Inactive'].map(st => (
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

              {/* Dropdown 3: Schedule Date Range Filter */}
              <div className="relative flex-[1.25] min-w-[190px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'schedule' ? null : 'schedule')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    scheduleFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="text-[#7A6E71]">Schedule</span>
                    <Calendar className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0" />
                    <span className="truncate">{scheduleFilter === 'All' ? 'Select date range' : scheduleFilter}</span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'schedule' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[200px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C]">
                    {['All', 'Today', 'This Week', 'This Weekend', 'Custom Range'].map(sc => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => { setScheduleFilter(sc); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {sc === 'All' ? 'All Schedules' : sc}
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
          TABLE AREA WITH 7 COLUMNS MATCHING IMAGE 1 & 3 EXACTLY
          - MENU NAME ↕ (24%)
          - MENU TYPE ↕ (11%)
          - FOOD ITEMS ↕ (10%)
          - SCHEDULE (18%)
          - AVAILABLE DAYS ↕ (12%)
          - STATUS ↕ (13%)
          - ACTION (12%)
          ========================================================
        */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[840px]">
            
            {/* Table Header Row: Soft Pink Background (#FDF2F4) & Image 3 Sort Arrows */}
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#F5D8DE] text-[11px] font-bold uppercase tracking-wider select-none">
                
                {/* 1. MENU NAME */}
                <th className="w-[24%] py-3.5 px-6 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>MENU NAME</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 2. MENU TYPE */}
                <th className="w-[11%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>MENU TYPE</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 3. FOOD ITEMS */}
                <th className="w-[10%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>FOOD ITEMS</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 4. SCHEDULE */}
                <th className="w-[18%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>SCHEDULE</span>
                  </div>
                </th>

                {/* 5. AVAILABLE DAYS */}
                <th className="w-[12%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>AVAILABLE DAYS</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 6. STATUS */}
                <th className="w-[13%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>STATUS</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 7. ACTION */}
                <th className="w-[12%] py-3.5 px-6 whitespace-nowrap text-right">
                  <span>ACTION</span>
                </th>

              </tr>
            </thead>

            {/* Table Body Rows */}
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {displayedMenus.length > 0 ? (
                displayedMenus.map((menu) => {
                  const Icon = menu.icon || ClocheIcon;

                  return (
                    <tr 
                      key={menu.id} 
                      className="hover:bg-[#FAF4F0]/60 transition-colors"
                    >
                      {/* 1. Menu Name with Circular Icon Badge */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full ${menu.iconBg} ${menu.iconColor} flex items-center justify-center shrink-0`}>
                            <Icon size={16} strokeWidth={2} />
                          </div>
                          <div>
                            <span className="font-semibold text-xs text-[#2D151E] block">
                              {menu.name}
                            </span>
                            <span className="text-[11px] text-[#7A6E71] font-normal block mt-0.5">
                              {menu.subtitle}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 2. Menu Type Pill */}
                      <td className="py-4 px-4 whitespace-nowrap text-left">
                        {menu.type === 'Breakfast' && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FFF4ED] text-[#D97706]">
                            Breakfast
                          </span>
                        )}
                        {menu.type === 'Lunch' && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#2563EB]">
                            Lunch
                          </span>
                        )}
                        {menu.type === 'Dinner' && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FAF5FF] text-[#9333EA]">
                            Dinner
                          </span>
                        )}
                        {menu.type === 'Special' && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FFF1F2] text-[#E11D48]">
                            Special
                          </span>
                        )}
                      </td>

                      {/* 3. Food Items Count */}
                      <td className="py-4 px-4 font-semibold text-xs text-[#2D151E] whitespace-nowrap text-left">
                        {menu.foodItems}
                      </td>

                      {/* 4. Schedule */}
                      <td className="py-4 px-4 whitespace-nowrap text-left text-xs text-[#524446]">
                        {menu.scheduleType === 'allday' ? (
                          <div className="flex items-center gap-1.5 text-[#524446]">
                            <Calendar size={13} className="text-[#7A6E71] shrink-0" />
                            <span>All Day</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[#524446]">
                            <Clock size={13} className="text-[#7A6E71] shrink-0" />
                            <span>{menu.schedule}</span>
                          </div>
                        )}
                      </td>

                      {/* 5. Available Days */}
                      <td className="py-4 px-4 text-xs text-[#524446] font-normal whitespace-nowrap text-left">
                        {menu.availableDays}
                      </td>

                      {/* 6. Status Pill Badge */}
                      <td className="py-4 px-4 whitespace-nowrap text-left">
                        {menu.status === 'Active' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E8FAF0] text-[#16A34A] border border-[#BBF7D0]">
                            <Check size={11} strokeWidth={2.5} />
                            <span>Active</span>
                          </span>
                        )}
                        {menu.status === 'Scheduled' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]">
                            <Calendar size={11} strokeWidth={2.5} />
                            <span>Scheduled</span>
                          </span>
                        )}
                        {menu.status === 'Inactive' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                            <X size={11} strokeWidth={2.5} />
                            <span>Inactive</span>
                          </span>
                        )}
                      </td>

                      {/* 7. Action: [ ✎ Edit ] */}
                      <td className="py-4 px-6 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(menu)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#EFE6DE] bg-white text-xs font-medium text-[#33151C] hover:bg-[#FAF4F0] hover:border-[#5B1123]/30 transition-colors cursor-pointer shadow-2xs"
                          >
                            <Pencil size={12} className="text-[#7A6E71]" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#7A6E71]">
                    No menus found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 
          ========================================================
          PAGINATION BAR (MATCHING IMAGE 1 EXACTLY)
          - Left: Showing 1 - 6 of 8 menus
          - Right: < [ 1 ] 2 >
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
            <button 
              type="button" 
              onClick={() => setCurrentPage(1)}
              className={`w-7 h-7 flex items-center justify-center rounded-lg font-bold text-xs shadow-2xs transition-colors cursor-pointer ${
                currentPage === 1 ? 'bg-[#5B1123] text-white' : 'border border-[#EFE6DE] text-gray-700 hover:bg-[#FAF4F0]'
              }`}
            >
              1
            </button>
            {totalPages > 1 && (
              <button 
                type="button" 
                onClick={() => setCurrentPage(2)}
                className={`w-7 h-7 flex items-center justify-center rounded-lg font-bold text-xs shadow-2xs transition-colors cursor-pointer ${
                  currentPage === 2 ? 'bg-[#5B1123] text-white' : 'border border-[#EFE6DE] text-gray-700 hover:bg-[#FAF4F0]'
                }`}
              >
                2
              </button>
            )}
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
        CREATE / EDIT MENU MODAL
        ========================================================
      */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <h3 className="font-bold text-base text-[#33151C]">
                {editingMenu ? 'Edit Menu' : 'Create New Menu'}
              </h3>
              <button 
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveMenu} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#6C5A59] font-medium mb-1">Menu Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Morning Specials"
                  value={menuForm.name}
                  onChange={(e) => setMenuForm({...menuForm, name: e.target.value})}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                />
              </div>

              <div>
                <label className="block text-[#6C5A59] font-medium mb-1">Description / Subtitle</label>
                <input 
                  type="text" 
                  placeholder="e.g. A fresh start with our breakfast favorites."
                  value={menuForm.subtitle}
                  onChange={(e) => setMenuForm({...menuForm, subtitle: e.target.value})}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Menu Type</label>
                  <select 
                    value={menuForm.type}
                    onChange={(e) => setMenuForm({...menuForm, type: e.target.value})}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Dinner">Dinner</option>
                    <option value="Special">Special</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Food Items</label>
                  <input 
                    type="number" 
                    min="1"
                    value={menuForm.foodItems}
                    onChange={(e) => setMenuForm({...menuForm, foodItems: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Schedule Time</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 07:00 AM - 11:00 AM or All Day"
                    value={menuForm.schedule}
                    onChange={(e) => setMenuForm({...menuForm, schedule: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Available Days</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Mon - Sun"
                    value={menuForm.availableDays}
                    onChange={(e) => setMenuForm({...menuForm, availableDays: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#6C5A59] font-medium mb-1">Status</label>
                <select 
                  value={menuForm.status}
                  onChange={(e) => setMenuForm({...menuForm, status: e.target.value})}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                >
                  <option value="Active">Active</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] font-semibold text-gray-700 hover:bg-[#FAF4F0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#5B1123] text-white font-semibold hover:bg-[#73162C]"
                >
                  {editingMenu ? 'Save Changes' : 'Create Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default MenusAdmin;

