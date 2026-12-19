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
  ArrowUpDown,
  Users,
  Calendar,
  TreePine,
  Home,
  Shield,
  Layers
} from 'lucide-react';

// Custom icons matching Image 1
const TreeOutdoorIcon = ({ size = 16, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 22v-8" />
    <path d="M12 2a7 7 0 0 0-7 7c0 2.5 1.3 4.7 3.3 6h7.4c2-1.3 3.3-3.5 3.3-6a7 7 0 0 0-7-7Z" />
    <line x1="8" y1="14" x2="16" y2="14" />
  </svg>
);

const ArchIndoorIcon = ({ size = 16, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M4 21V10a8 8 0 0 1 16 0v11" />
    <path d="M4 21h16" />
    <path d="M8 21v-8a4 4 0 0 1 8 0v8" />
  </svg>
);

const PrivateDiningIcon = ({ size = 16, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M4 7h16" />
    <path d="M6 7v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7" />
    <path d="M10 11h4" />
    <path d="M12 4v3" />
  </svg>
);

export const TableSectionsAdmin = () => {
  // -----------------------------------------------------------
  // FILTER & SEARCH STATES
  // -----------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [sectionTypeFilter, setSectionTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Dropdowns open/close state: 'type' | 'status' | null
  const [openDropdown, setOpenDropdown] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Modal State for Add & View Section
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [viewingSection, setViewingSection] = useState(null);
  const [sectionForm, setSectionForm] = useState({
    id: '',
    name: '',
    type: 'Indoor',
    tables: 6,
    capacity: 24,
    reservations: 'Enabled',
    status: 'Active'
  });

  // -----------------------------------------------------------
  // 3 SECTIONS DATA MATCHING IMAGE 1 & 3 EXACTLY
  // -----------------------------------------------------------
  const [sectionsList, setSectionsList] = useState([
    {
      id: 'SEC-001',
      name: 'Indoor Dining',
      type: 'Indoor',
      tables: 12,
      capacity: 48,
      reservations: 'Enabled',
      status: 'Active'
    },
    {
      id: 'SEC-002',
      name: 'Outdoor Dining',
      type: 'Outdoor',
      tables: 6,
      capacity: 24,
      reservations: 'Enabled',
      status: 'Active'
    },
    {
      id: 'SEC-003',
      name: 'Private Dining',
      type: 'Private',
      tables: 3,
      capacity: 18,
      reservations: 'Enabled',
      status: 'Active'
    }
  ]);

  // -----------------------------------------------------------
  // 4 TOP METRIC CARDS MATCHING IMAGE 1 EXACTLY
  // Total Sections: 3
  // Indoor Tables: 12
  // Outdoor Tables: 6
  // Private Dining Tables: 3
  // -----------------------------------------------------------
  const metricCards = [
    {
      label: 'Total Sections',
      count: '3',
      icon: Layers,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#8B1E3F]',
      border: 'border-[#F5D8DE]'
    },
    {
      label: 'Indoor Tables',
      count: '12',
      icon: ArchIndoorIcon,
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    },
    {
      label: 'Outdoor Tables',
      count: '6',
      icon: TreeOutdoorIcon,
      bg: 'bg-[#E6F8EF]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      label: 'Private Dining Tables',
      count: '3',
      icon: PrivateDiningIcon,
      bg: 'bg-[#F5F3FF]',
      text: 'text-[#7C3AED]',
      border: 'border-[#DDD6FE]'
    }
  ];

  // -----------------------------------------------------------
  // FILTERING LOGIC
  // -----------------------------------------------------------
  const filteredSections = useMemo(() => {
    return sectionsList.filter(item => {
      // 1. Section Type
      if (sectionTypeFilter !== 'All' && item.type !== sectionTypeFilter) return false;

      // 2. Status
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;

      // 3. Search input
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchName = item.name.toLowerCase().includes(query);
        const matchId = item.id.toLowerCase().includes(query);
        if (!matchName && !matchId) return false;
      }

      return true;
    });
  }, [sectionsList, sectionTypeFilter, statusFilter, searchTerm]);

  // -----------------------------------------------------------
  // RESET ALL FILTERS
  // -----------------------------------------------------------
  const handleResetFilters = () => {
    setSearchTerm('');
    setSectionTypeFilter('All');
    setStatusFilter('All');
    setOpenDropdown(null);
  };

  // -----------------------------------------------------------
  // ADD MODAL LOGIC
  // -----------------------------------------------------------
  const handleOpenAdd = () => {
    const nextNum = sectionsList.length + 1;
    setSectionForm({
      id: `SEC-00${nextNum}`,
      name: '',
      type: 'Indoor',
      tables: 4,
      capacity: 16,
      reservations: 'Enabled',
      status: 'Active'
    });
    setAddModalOpen(true);
  };

  const handleSaveSection = (e) => {
    e.preventDefault();
    if (!sectionForm.name) return;

    const newSection = {
      ...sectionForm,
      tables: Number(sectionForm.tables),
      capacity: Number(sectionForm.capacity)
    };
    setSectionsList(prev => [...prev, newSection]);
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken">
      
      {/* 
        ========================================================
        1. PAGE HEADER
        - Left: "Table Sections", "Manage dining areas and their assigned tables."
        - Right: "+ Add Section" (solid deep burgundy #5B1123)
        ========================================================
      */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
            Table Sections
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#7A6E71] mt-1">
            Manage dining areas and their assigned tables.
          </p>
        </div>

        {/* "+ Add Section" Button matching Image 1 */}
        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] transition-colors shadow-xs cursor-pointer select-none"
        >
          <Plus size={15} />
          <span>Add Section</span>
        </button>
      </div>

      {/* 
        ========================================================
        2. TOP 4 METRIC CARDS (MATCHING IMAGE 1 EXACTLY)
        - Total Sections: 3
        - Indoor Tables: 12
        - Outdoor Tables: 6
        - Private Dining Tables: 3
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
        - Top: Search Input on left, Section Type, Status & Reset button on right in one flex row
        - Table: 8 Columns with ChevronsUpDown sort arrows
        - Bottom: Pagination
        ========================================================
      */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-2xs overflow-hidden">
        
        {/* Top: Search & Filter Controls Area (Single Flex Row Matching Image 1) */}
        <div className="p-5 pb-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            
            {/* Search Input on Left */}
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 text-[#A99B9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by section name..."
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

            {/* Filter Controls on Right */}
            <div className="flex items-center gap-3 flex-wrap">
              
              {/* Dropdown 1: Section Type */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'type' ? null : 'type')}
                  className={`w-[190px] flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    sectionTypeFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{sectionTypeFilter === 'All' ? 'Section Type' : sectionTypeFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'type' && (
                  <div className="absolute left-0 top-full mt-1.5 w-[190px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C]">
                    {['All', 'Indoor', 'Outdoor', 'Private'].map(tp => (
                      <button
                        key={tp}
                        type="button"
                        onClick={() => { setSectionTypeFilter(tp); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {tp === 'All' ? 'All Types' : tp}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 2: Status */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'status' ? null : 'status')}
                  className={`w-[180px] flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    statusFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{statusFilter === 'All' ? 'Status' : statusFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'status' && (
                  <div className="absolute left-0 top-full mt-1.5 w-[180px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C]">
                    {['All', 'Active', 'Inactive'].map(st => (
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

              {/* Reset Button (Matching Image 1: [ 🔄 Reset ]) */}
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] transition-colors cursor-pointer shadow-2xs"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#8B1E3F]" />
                <span>Reset</span>
              </button>

            </div>

          </div>
        </div>

        {/* 
          ========================================================
          TABLE AREA WITH 8 COLUMNS MATCHING IMAGE 1 & 3 EXACTLY
          - SECTION ID ↕ (11%)
          - SECTION NAME ↕ (16%)
          - SECTION TYPE ↕ (13%)
          - TABLES ↕ (10%)
          - SEATING CAPACITY ↕ (15%)
          - RESERVATIONS ↕ (13%)
          - STATUS ↕ (11%)
          - ACTION (11%)
          ========================================================
        */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[840px]">
            
            {/* Table Header Row: Soft Pink Background (#FDF2F4) & Sort Arrows (ChevronsUpDown) */}
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#F5D8DE] text-[11px] font-bold uppercase tracking-wider select-none">
                
                {/* 1. SECTION ID */}
                <th className="w-[11%] py-3.5 px-6 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>SECTION ID</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 2. SECTION NAME */}
                <th className="w-[16%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>SECTION NAME</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 3. SECTION TYPE */}
                <th className="w-[13%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>SECTION TYPE</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 4. TABLES */}
                <th className="w-[10%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>TABLES</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 5. SEATING CAPACITY */}
                <th className="w-[15%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>SEATING CAPACITY</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 6. RESERVATIONS */}
                <th className="w-[13%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>RESERVATIONS</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 7. STATUS */}
                <th className="w-[11%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>STATUS</span>
                    <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 8. ACTION */}
                <th className="w-[11%] py-3.5 px-6 whitespace-nowrap text-right">
                  <span>ACTION</span>
                </th>

              </tr>
            </thead>

            {/* Table Body Rows */}
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {filteredSections.length > 0 ? (
                filteredSections.map((sec) => (
                  <tr 
                    key={sec.id} 
                    className="hover:bg-[#FAF4F0]/60 transition-colors"
                  >
                    {/* 1. Section ID */}
                    <td className="py-4 px-6 font-bold text-xs text-[#5B1123] whitespace-nowrap">
                      {sec.id}
                    </td>

                    {/* 2. Section Name */}
                    <td className="py-4 px-4 font-semibold text-xs text-[#2D151E] whitespace-nowrap">
                      {sec.name}
                    </td>

                    {/* 3. Section Type Pill */}
                    <td className="py-4 px-4 whitespace-nowrap text-left">
                      {sec.type === 'Indoor' && (
                        <span className="inline-block px-3 py-0.5 rounded-full text-xs font-medium bg-[#FEF3C7]/70 text-[#D97706]">
                          Indoor
                        </span>
                      )}
                      {sec.type === 'Outdoor' && (
                        <span className="inline-block px-3 py-0.5 rounded-full text-xs font-medium bg-[#E6F8EF] text-[#16A34A] border border-[#BBF7D0]">
                          Outdoor
                        </span>
                      )}
                      {sec.type === 'Private' && (
                        <span className="inline-block px-3 py-0.5 rounded-full text-xs font-medium bg-[#F3E8FF] text-[#9333EA]">
                          Private
                        </span>
                      )}
                    </td>

                    {/* 4. Tables Count */}
                    <td className="py-4 px-4 font-semibold text-xs text-[#2D151E] whitespace-nowrap text-left">
                      {sec.tables}
                    </td>

                    {/* 5. Seating Capacity with Users Icon */}
                    <td className="py-4 px-4 font-medium text-xs text-[#2D151E] whitespace-nowrap text-left">
                      <div className="flex items-center gap-1.5">
                        <Users size={13} className="text-[#7A6E71] shrink-0" />
                        <span>{sec.capacity}</span>
                      </div>
                    </td>

                    {/* 6. Reservations (📅 Enabled) */}
                    <td className="py-4 px-4 whitespace-nowrap text-left">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F5F3FF] text-[#7C3AED] border border-[#DDD6FE]">
                        <Calendar size={11} strokeWidth={2.5} />
                        <span>Enabled</span>
                      </span>
                    </td>

                    {/* 7. Status Pill Badge */}
                    <td className="py-4 px-4 whitespace-nowrap text-left">
                      {sec.status === 'Active' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E8FAF0] text-[#16A34A] border border-[#BBF7D0]">
                          <Check size={11} strokeWidth={2.5} />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                          <X size={11} strokeWidth={2.5} />
                          <span>Inactive</span>
                        </span>
                      )}
                    </td>

                    {/* 8. Action: [ View ] */}
                    <td className="py-4 px-6 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => setViewingSection(sec)}
                          className="inline-flex items-center px-3 py-1 rounded-lg border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FAF4F0] hover:border-[#5B1123]/30 transition-colors cursor-pointer shadow-2xs"
                        >
                          View
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-[#7A6E71]">
                    No table sections found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 
          ========================================================
          PAGINATION BAR (MATCHING IMAGE 1 EXACTLY)
          - Left: Showing 1 - 3 of 3 sections
          - Right: < [ 1 ] >
          ========================================================
        */}
        <div className="px-6 py-4 border-t border-[#EFE6DE]/60 flex items-center justify-end">
          <div className="flex items-center gap-1.5 select-none">
            <button 
              type="button" 
              disabled
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-400 opacity-40 cursor-not-allowed"
            >
              <ChevronLeft size={14} />
            </button>
            <button 
              type="button" 
              className="w-7 h-7 flex items-center justify-center rounded-lg bg-[#5B1123] text-white font-bold text-xs shadow-2xs"
            >
              1
            </button>
            <button 
              type="button" 
              disabled
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-400 opacity-40 cursor-not-allowed"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

      </div>

      {/* 
        ========================================================
        ADD SECTION MODAL
        ========================================================
      */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <h3 className="font-bold text-base text-[#33151C]">Add Table Section</h3>
              <button 
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSection} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Section ID</label>
                  <input 
                    type="text" 
                    required
                    value={sectionForm.id}
                    onChange={(e) => setSectionForm({...sectionForm, id: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Section Type</label>
                  <select 
                    value={sectionForm.type}
                    onChange={(e) => setSectionForm({...sectionForm, type: e.target.value})}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                  >
                    <option value="Indoor">Indoor</option>
                    <option value="Outdoor">Outdoor</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#6C5A59] font-medium mb-1">Section Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Rooftop Lounge"
                  value={sectionForm.name}
                  onChange={(e) => setSectionForm({...sectionForm, name: e.target.value})}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Assigned Tables</label>
                  <input 
                    type="number" 
                    min="1"
                    value={sectionForm.tables}
                    onChange={(e) => setSectionForm({...sectionForm, tables: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Seating Capacity</label>
                  <input 
                    type="number" 
                    min="1"
                    value={sectionForm.capacity}
                    onChange={(e) => setSectionForm({...sectionForm, capacity: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Reservations</label>
                  <select 
                    value={sectionForm.reservations}
                    onChange={(e) => setSectionForm({...sectionForm, reservations: e.target.value})}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                  >
                    <option value="Enabled">Enabled</option>
                    <option value="Disabled">Disabled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Status</label>
                  <select 
                    value={sectionForm.status}
                    onChange={(e) => setSectionForm({...sectionForm, status: e.target.value})}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] font-semibold text-gray-700 hover:bg-[#FAF4F0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#5B1123] text-white font-semibold hover:bg-[#73162C]"
                >
                  Add Section
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 
        ========================================================
        VIEW SECTION DETAILS MODAL
        ========================================================
      */}
      {viewingSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#FDF2F4] text-[#8B1E3F] flex items-center justify-center font-bold text-xs">
                  {viewingSection.id.slice(-3)}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#33151C]">{viewingSection.name}</h3>
                  <p className="text-[11px] text-[#7A6E71]">{viewingSection.id} • {viewingSection.type}</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setViewingSection(null)}
                className="w-7 h-7 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#EFE6DE]/60">
                <span className="text-[#7A6E71]">Assigned Tables:</span>
                <span className="font-semibold text-[#33151C]">{viewingSection.tables} Tables</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#EFE6DE]/60">
                <span className="text-[#7A6E71]">Seating Capacity:</span>
                <span className="font-semibold text-[#33151C]">{viewingSection.capacity} Guests</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#EFE6DE]/60">
                <span className="text-[#7A6E71]">Reservations:</span>
                <span className="font-semibold text-[#7C3AED]">{viewingSection.reservations}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#EFE6DE]/60">
                <span className="text-[#7A6E71]">Status:</span>
                <span className={`font-semibold ${viewingSection.status === 'Active' ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                  {viewingSection.status}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingSection(null)}
                className="px-4 py-2 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C]"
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

export default TableSectionsAdmin;

