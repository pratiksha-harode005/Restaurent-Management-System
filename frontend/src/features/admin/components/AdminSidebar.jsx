import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Home, 
  Calendar, 
  CalendarDays, 
  Utensils, 
  Users, 
  BarChart3, 
  User, 
  ChevronDown,
  X,
  LogOut,
  ArrowLeft,
  Boxes,
  CreditCard
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';

export const AdminSidebar = ({ 
  isOpen = true, 
  onClose, 
  activeTab = 'dashboard', 
  activeSubTab = '', 
  onSelectTab,
  basePath = '/admin',
  showManagerTabs = false
}) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  // Accordion open/close state for the categories
  const [expandedGroups, setExpandedGroups] = useState({
    orders: true,
    reservations: false,
    menu: false,
    tables: false,
    staff: false,
    reports: false
  });

  const toggleGroup = (key) => {
    setExpandedGroups(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleItemClick = (tabId, subTabId = null) => {
    if (onSelectTab) {
      onSelectTab(tabId, subTabId);
    }
    if (onClose && window.innerWidth < 1024) {
      onClose();
    }
  };

  const navCategories = [
    {
      key: 'orders',
      label: 'Orders',
      icon: Calendar,
      tabId: 'orders',
      subItems: [
        { id: 'order-management', label: 'Order Management' },
        { id: 'order-history', label: 'Order History' }
      ]
    },
    {
      key: 'reservations',
      label: 'Reservations',
      icon: CalendarDays,
      tabId: 'reservations',
      subItems: [
        { id: 'reservation-management', label: 'Reservation Management' },
        { id: 'reservation-history', label: 'Reservation History' }
      ]
    },
    {
      key: 'menu',
      label: 'Menu Management',
      icon: Utensils,
      tabId: 'food-menu',
      subItems: [
        { id: 'food-items', label: 'Food Items' },
        { id: 'categories', label: 'Categories' }
      ]
    },
    {
      key: 'tables',
      label: 'Table Management',
      // Dining table with legs
      icon: (props) => (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
          <path d="M3 8h18" />
          <path d="M5 8v10" />
          <path d="M19 8v10" />
          <path d="M5 12h14" />
        </svg>
      ),
      tabId: 'table-mgmt',
      subItems: [
        { id: 'tables', label: 'Tables' },
        ...(showManagerTabs ? [{ id: 'table-assign', label: 'Table Assign' }] : []),
        { id: 'table-monitoring', label: 'Table Monitoring' },
        { id: 'table-sections', label: 'Table Sections' }
      ]
    },
    {
      key: 'staff',
      label: 'Staff Management',
      icon: Users,
      tabId: 'staff-mgmt',
      subItems: [
        { id: 'staff-directory', label: 'Staff Directory' },
        { id: 'roles-permissions', label: 'Roles & Permissions' },
        { id: 'attendance', label: 'Attendance' }
      ]
    },
    {
      key: 'reports',
      label: 'Reports',
      icon: BarChart3,
      tabId: 'reports',
      subItems: [
        { id: 'sales-reports', label: 'Sales Reports' },
        { id: 'order-reports', label: 'Order Reports' }
      ]
    }
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-[#2D2528]/50 z-40 lg:hidden backdrop-blur-2xs"
          onClick={onClose}
        />
      )}

      {/* Main Sidebar (Light warm ivory/cream with burgundy top banner) */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#FAF4F0] flex flex-col justify-between transition-transform duration-300 border-r border-[#EFE6DE] lg:translate-x-0 font-hanken ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col flex-1 overflow-hidden">
          
          {/* Top Header Card: Deep Wine Burgundy with Rounded Bottom-Right Curve */}
          <div className="relative bg-[#5B1123] text-white pt-6 pb-5 px-6 rounded-br-[42px] shadow-sm select-none shrink-0">
            <div className="flex items-center justify-between">
              <Link to={basePath} className="flex items-center gap-3">
                {/* Stylized Leaf Logo */}
                <svg className="w-8 h-8 text-white shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
                </svg>

                <div>
                  <h1 className="font-hanken font-bold text-2xl text-white tracking-tight leading-none">
                    Lunar
                  </h1>
                  <p className="text-[11px] font-medium text-white/80 mt-1 tracking-normal font-sans">
                    Restaurant OS
                  </p>
                </div>
              </Link>

              {onClose && (
                <button 
                  onClick={onClose}
                  className="lg:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
                  aria-label="Close sidebar"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Navigation Area */}
          <nav className="p-3.5 space-y-1 overflow-y-auto flex-1 custom-scrollbar">
            
            {/* 1. Dashboard (Active Solid Burgundy Pill) */}
            <button
              type="button"
              onClick={() => handleItemClick('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all cursor-pointer select-none text-left ${
                activeTab === 'dashboard'
                  ? 'bg-[#73162C] hover:bg-[#8B1E3F] text-white shadow-xs font-bold'
                  : 'text-[#33151C] hover:bg-[#FDF2F4] font-medium'
              }`}
            >
              <div className="w-5 flex items-center justify-center shrink-0">
                <Home className={`w-4 h-4 shrink-0 ${activeTab === 'dashboard' ? 'text-white' : 'text-[#33151C]'}`} />
              </div>
              <span>Dashboard</span>
            </button>

            {/* Expandable Accordion Menu Items */}
            {navCategories.map((cat) => {
              const Icon = cat.icon;
              const isGroupActive = activeTab === cat.tabId || cat.subItems.some(s => s.id === activeSubTab);
              // Active category is naturally expanded or when toggled
              const isExpanded = expandedGroups[cat.key] ?? (activeTab === cat.tabId);

              return (
                <div key={cat.key} className="space-y-0.5">
                  {/* Category Header Row - Solid burgundy when active matching Image 1 */}
                  <button
                    type="button"
                    onClick={() => {
                      toggleGroup(cat.key);
                      // Also activate main tab if not already active
                      if (activeTab !== cat.tabId) {
                        handleItemClick(cat.tabId, cat.subItems[0]?.id);
                      }
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all cursor-pointer select-none text-left ${
                      isGroupActive && activeTab !== 'dashboard'
                        ? 'bg-[#73162C] text-white shadow-xs font-bold'
                        : 'text-[#33151C] hover:bg-[#FDF2F4] font-semibold'
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <div className="w-5 flex items-center justify-center shrink-0">
                        <Icon className={`w-4 h-4 shrink-0 ${isGroupActive && activeTab !== 'dashboard' ? 'text-white' : 'text-[#33151C]'}`} />
                      </div>
                      <span className="truncate">{cat.label}</span>
                    </div>

                    <ChevronDown 
                      className={`w-4 h-4 transition-transform duration-200 shrink-0 stroke-[2.5] ${
                        isGroupActive && activeTab !== 'dashboard' ? 'text-white' : 'text-[#6C5A59]'
                      } ${isExpanded ? 'rotate-180' : ''}`} 
                    />
                  </button>

                  {/* Sub-items with pixel-perfect tree connectors matching Image 1 */}
                  {isExpanded && (
                    <div className="relative pt-1 pb-0.5 space-y-0.5 animate-in slide-in-from-top-1 duration-150">
                      {cat.subItems.map((sub, index) => {
                        const isLast = index === cat.subItems.length - 1;
                        const isSubActive = activeTab === cat.tabId && (
                          activeSubTab === sub.id || (!activeSubTab && sub.id === cat.subItems[0]?.id)
                        );

                        return (
                          <div key={sub.id} className="relative flex items-center min-h-[36px]">
                            {/* Vertical tree trunk guide line: centered exactly under icon at left-[24px] */}
                            <div 
                              className={`absolute left-[24px] w-[1.5px] bg-[#E8D5D8] ${
                                index === 0 ? '-top-1.5' : 'top-0'
                              } ${
                                isLast ? 'h-1/2' : 'h-full'
                              }`} 
                            />

                            {/* Horizontal branch line: touches active pill border or inactive text */}
                            <div 
                              className={`absolute left-[24px] top-1/2 -translate-y-1/2 h-[1.5px] bg-[#E8D5D8] ${
                                isSubActive ? 'w-3.5' : 'w-6'
                              }`} 
                            />

                            {/* Sub-item container */}
                            <div className="pl-[38px] pr-1.5 w-full">
                              <button
                                type="button"
                                onClick={() => handleItemClick(cat.tabId, sub.id)}
                                className={`w-full flex items-center px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer text-left select-none ${
                                  isSubActive
                                    ? 'text-[#73162C] font-bold bg-[#FFF5F6] border border-[#F2CBD3] shadow-2xs'
                                    : 'text-[#5F5257] font-medium hover:text-[#73162C] hover:bg-[#FDF2F4]/60'
                                }`}
                              >
                                <span className="truncate">{sub.label}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {showManagerTabs && (
              <button
                type="button"
                onClick={() => handleItemClick('stock-issues')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all cursor-pointer select-none text-left ${
                  activeTab === 'stock-issues'
                    ? 'bg-[#73162C] hover:bg-[#8B1E3F] text-white shadow-xs font-bold'
                    : 'text-[#33151C] hover:bg-[#FDF2F4] font-semibold'
                }`}
              >
                <div className="w-5 flex items-center justify-center shrink-0">
                  <Boxes className={`w-4 h-4 shrink-0 ${activeTab === 'stock-issues' ? 'text-white' : 'text-[#33151C]'}`} />
                </div>
                <span className="truncate">Stock &amp; Issues</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleItemClick('payments')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all cursor-pointer select-none text-left ${
                activeTab === 'payments'
                  ? 'bg-[#73162C] hover:bg-[#8B1E3F] text-white shadow-xs font-bold'
                  : 'text-[#33151C] hover:bg-[#FDF2F4] font-semibold'
              }`}
            >
              <div className="w-5 flex items-center justify-center shrink-0">
                <CreditCard className={`w-4 h-4 shrink-0 ${activeTab === 'payments' ? 'text-white' : 'text-[#33151C]'}`} />
              </div>
              <span className="truncate">Payments</span>
            </button>

          </nav>

        </div>

        {/* Bottom Section: My Profile */}
        <div className="p-3.5 border-t border-[#EFE6DE] space-y-1 shrink-0 bg-[#FAF4F0]">
          {/* My Profile */}
          <button
            type="button"
            onClick={() => handleItemClick('my-profile')}
            className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer select-none text-left ${
              activeTab === 'my-profile'
                ? 'text-[#5B1123] font-bold bg-[#FDF2F4]'
                : 'text-[#33151C] hover:bg-[#FDF2F4]'
            }`}
          >
            <User className="w-4 h-4 text-[#33151C] shrink-0" />
            <span>My Profile</span>
          </button>

        </div>

      </aside>
    </>
  );
};

export default AdminSidebar;
