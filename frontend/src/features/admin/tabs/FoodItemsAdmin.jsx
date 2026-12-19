import React, { useState, useMemo, useRef, useEffect } from 'react';
import MenuCategoryDropdownList, {
  getMenuCategoryOption,
  MENU_CATEGORY_OPTIONS
} from '../../../components/common/MenuCategoryOptions';
import { 
  Search, 
  ChevronDown, 
  RotateCcw, 
  X, 
  CheckCircle2, 
  XCircle, 
  Plus, 
  Pencil, 
  Trash2,
  UtensilsCrossed, 
  Soup, 
  LayoutGrid, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsUpDown,
  DollarSign,
  Clock,
  Sparkles
} from 'lucide-react';

const MODAL_CATEGORY_OPTIONS = [
  'Main Course',
  'Vegetarian',
  'Beverages',
  'Italian',
  'American',
  'Japanese',
  'Chinese',
  'Desserts',
  'Combo',
  'Promo',
  'Starters',
  'Pizza',
  'Salads'
];

export const FoodItemsAdmin = () => {
  // -----------------------------------------------------------
  // FILTER & SEARCH STATES
  // -----------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [foodTypeFilter, setFoodTypeFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [stationFilter, setStationFilter] = useState('All');
  const [activeMetricFilter, setActiveMetricFilter] = useState('All');

  // Dropdown open/close state: 'category' | 'foodType' | 'availability' | 'station' | null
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

  // Modal State for Add / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [modalCategoryOpen, setModalCategoryOpen] = useState(false);
  const modalCategoryRef = useRef(null);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    if (!modalCategoryOpen) return;
    const handleModalCategoryOutside = (event) => {
      if (modalCategoryRef.current && !modalCategoryRef.current.contains(event.target)) {
        setModalCategoryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleModalCategoryOutside);
    document.addEventListener('touchstart', handleModalCategoryOutside);
    return () => {
      document.removeEventListener('mousedown', handleModalCategoryOutside);
      document.removeEventListener('touchstart', handleModalCategoryOutside);
    };
  }, [modalCategoryOpen]);
  const [itemForm, setItemForm] = useState({
    name: '',
    category: 'Main Course',
    foodType: 'Veg',
    price: '',
    prepTime: '15 min',
    station: 'Main Kitchen',
    availability: 'Available'
  });

  // -----------------------------------------------------------
  // 8 FOOD ITEMS DATA MATCHING IMAGE 1 EXACTLY
  // -----------------------------------------------------------
  const ADMIN_FOOD_ITEMS_KEY = 'lunar_admin_food_items_v1';
  const ADMIN_CATEGORIES_KEY = 'lunar_admin_categories_v1';

  const INITIAL_FOOD_LIST = [
    {
      id: 'FOOD-001',
      name: 'Truffle Risotto',
      category: 'Main Course',
      foodType: 'Veg',
      price: 420,
      prepTime: '15 min',
      station: 'Main Kitchen',
      availability: 'Available'
    },
    {
      id: 'FOOD-002',
      name: 'Chicken Alfredo',
      category: 'Main Course',
      foodType: 'Non-Veg',
      price: 380,
      prepTime: '20 min',
      station: 'Main Kitchen',
      availability: 'Available'
    },
    {
      id: 'FOOD-003',
      name: 'Garlic Bread',
      category: 'Starters',
      foodType: 'Veg',
      price: 180,
      prepTime: '10 min',
      station: 'Bakery',
      availability: 'Available'
    },
    {
      id: 'FOOD-004',
      name: 'Margherita Pizza',
      category: 'Pizza',
      foodType: 'Veg',
      price: 340,
      prepTime: '18 min',
      station: 'Pizza Station',
      availability: 'Available'
    },
    {
      id: 'FOOD-005',
      name: 'Pepperoni Pizza',
      category: 'Pizza',
      foodType: 'Non-Veg',
      price: 420,
      prepTime: '18 min',
      station: 'Pizza Station',
      availability: 'Available'
    },
    {
      id: 'FOOD-006',
      name: 'Classic Caesar Salad',
      category: 'Salads',
      foodType: 'Veg',
      price: 260,
      prepTime: '12 min',
      station: 'Salad Station',
      availability: 'Available'
    },
    {
      id: 'FOOD-007',
      name: 'Tiramisu',
      category: 'Desserts',
      foodType: 'Veg',
      price: 220,
      prepTime: '12 min',
      station: 'Dessert Station',
      availability: 'Unavailable'
    },
    {
      id: 'FOOD-008',
      name: 'Chocolate Lava Cake',
      category: 'Desserts',
      foodType: 'Veg',
      price: 280,
      prepTime: '15 min',
      station: 'Dessert Station',
      availability: 'Available'
    },
    {
      id: 'FOOD-009',
      name: 'Chianti Classico',
      category: 'Beverages',
      foodType: 'Veg',
      price: 650,
      prepTime: '5 min',
      station: 'Main Kitchen',
      availability: 'Available'
    },
    {
      id: 'FOOD-010',
      name: 'Double Wagyu Smash Burger',
      category: 'American',
      foodType: 'Non-Veg',
      price: 450,
      prepTime: '18 min',
      station: 'Main Kitchen',
      availability: 'Available'
    },
    {
      id: 'FOOD-011',
      name: 'Hokkaido Salmon Aburi Roll',
      category: 'Japanese',
      foodType: 'Non-Veg',
      price: 490,
      prepTime: '15 min',
      station: 'Main Kitchen',
      availability: 'Available'
    },
    {
      id: 'FOOD-012',
      name: 'Artisan Truffle Xiao Long Bao',
      category: 'Chinese',
      foodType: 'Non-Veg',
      price: 360,
      prepTime: '14 min',
      station: 'Main Kitchen',
      availability: 'Available'
    },
    {
      id: 'FOOD-013',
      name: 'Pizza & Pasta Combo',
      category: 'Combo',
      foodType: 'Veg',
      price: 449,
      prepTime: '20 min',
      station: 'Pizza Station',
      availability: 'Available'
    },
    {
      id: 'FOOD-014',
      name: 'Weekend Brunch Offer',
      category: 'Promo',
      foodType: 'Veg',
      price: 449,
      prepTime: '18 min',
      station: 'Main Kitchen',
      availability: 'Available'
    },
    {
      id: 'FOOD-015',
      name: 'Caprese Salad',
      category: 'Vegetarian',
      foodType: 'Veg',
      price: 240,
      prepTime: '10 min',
      station: 'Salad Station',
      availability: 'Available'
    },
    {
      id: 'FOOD-016',
      name: 'Vegetariana Pizza',
      category: 'Italian',
      foodType: 'Veg',
      price: 350,
      prepTime: '16 min',
      station: 'Pizza Station',
      availability: 'Available'
    }
  ];

  const [foodList, setFoodList] = useState(() => {
    try {
      const saved = localStorage.getItem(ADMIN_FOOD_ITEMS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_FOOD_LIST;
  });

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_FOOD_ITEMS_KEY, JSON.stringify(foodList));
      window.dispatchEvent(new Event('lunar-food-items-updated'));
    } catch {
      // ignore storage errors
    }
  }, [foodList]);

  const readAdminCategories = () => {
    try {
      const saved = localStorage.getItem(ADMIN_CATEGORIES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((c) => c && c.name && c.status !== 'Inactive');
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
  };

  const [syncedCategories, setSyncedCategories] = useState(() => readAdminCategories());

  useEffect(() => {
    const syncCats = () => setSyncedCategories(readAdminCategories());
    const onStorage = (e) => {
      if (!e.key || e.key === ADMIN_CATEGORIES_KEY) syncCats();
    };
    window.addEventListener('lunar-categories-updated', syncCats);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lunar-categories-updated', syncCats);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const dynamicModalCategories = useMemo(() => {
    const base = syncedCategories.length > 0
      ? syncedCategories.map((c) => c.name)
      : MODAL_CATEGORY_OPTIONS;
    return Array.from(new Set([...base, ...MODAL_CATEGORY_OPTIONS]));
  }, [syncedCategories]);

  const dynamicFilterDropdownOptions = useMemo(() => {
    const allOpt = MENU_CATEGORY_OPTIONS[0];
    const items = dynamicModalCategories.map((name) => {
      const matched = getMenuCategoryOption(name);
      return matched || { id: name, label: name, icon: Soup };
    });
    return [allOpt, ...items];
  }, [dynamicModalCategories]);

  // -----------------------------------------------------------
  // 4 TOP METRIC CARDS (Real-time from foodList)
  // -----------------------------------------------------------
  const metricCards = useMemo(() => [
    {
      key: 'All',
      label: 'Total Food Items',
      count: foodList.length,
      icon: Soup,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#5B1123]',
      border: 'border-[#F5D8DE]'
    },
    {
      key: 'Available',
      label: 'Available Items',
      count: foodList.filter((i) => i.availability === 'Available').length,
      icon: CheckCircle2,
      bg: 'bg-[#DCFCE7]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      key: 'Unavailable',
      label: 'Unavailable Items',
      count: foodList.filter((i) => i.availability === 'Unavailable').length,
      icon: XCircle,
      bg: 'bg-[#FEE2E2]',
      text: 'text-[#DC2626]',
      border: 'border-[#FECACA]'
    },
    {
      key: 'Categories',
      label: 'Categories',
      count: new Set(foodList.map((i) => i.category).filter(Boolean)).size,
      icon: LayoutGrid,
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    }
  ], [foodList]);

  // -----------------------------------------------------------
  // FILTERING LOGIC
  // -----------------------------------------------------------
  const filteredFood = useMemo(() => {
    return foodList.filter(item => {
      // 1. Metric filter
      if (activeMetricFilter === 'Available' && item.availability !== 'Available') return false;
      if (activeMetricFilter === 'Unavailable' && item.availability !== 'Unavailable') return false;

      // 2. Category filter
      if (categoryFilter !== 'All') {
        if (categoryFilter === 'Vegetarian') {
          if (item.category !== 'Vegetarian' && item.foodType !== 'Veg') return false;
        } else if (categoryFilter === 'Italian') {
          if (item.category !== 'Italian' && item.category !== 'Pizza') return false;
        } else if (item.category !== categoryFilter) {
          return false;
        }
      }

      // 3. Food Type filter
      if (foodTypeFilter !== 'All' && item.foodType !== foodTypeFilter) return false;

      // 4. Availability filter
      if (availabilityFilter !== 'All' && item.availability !== availabilityFilter) return false;

      // 5. Kitchen Station filter
      if (stationFilter !== 'All' && item.station !== stationFilter) return false;

      // 6. Search input
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchName = item.name.toLowerCase().includes(query);
        const matchCategory = item.category.toLowerCase().includes(query);
        const matchStation = item.station.toLowerCase().includes(query);
        if (!matchName && !matchCategory && !matchStation) return false;
      }

      return true;
    });
  }, [foodList, activeMetricFilter, categoryFilter, foodTypeFilter, availabilityFilter, stationFilter, searchTerm]);

  // -----------------------------------------------------------
  // RESET ALL FILTERS
  // -----------------------------------------------------------
  const handleResetFilters = () => {
    setSearchTerm('');
    setCategoryFilter('All');
    setFoodTypeFilter('All');
    setAvailabilityFilter('All');
    setStationFilter('All');
    setActiveMetricFilter('All');
    setOpenDropdown(null);
  };

  // -----------------------------------------------------------
  // OPEN ADD / EDIT MODAL
  // -----------------------------------------------------------
  const handleOpenAdd = () => {
    setEditingItem(null);
    setModalCategoryOpen(false);
    setItemForm({
      name: '',
      category: 'Main Course',
      foodType: 'Veg',
      price: '',
      prepTime: '15 min',
      station: 'Main Kitchen',
      availability: 'Available'
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setModalCategoryOpen(false);
    setItemForm({
      name: item.name,
      category: item.category,
      foodType: item.foodType,
      price: item.price,
      prepTime: item.prepTime,
      station: item.station,
      availability: item.availability
    });
    setModalOpen(true);
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!itemForm.name || !itemForm.price) return;

    if (editingItem) {
      setFoodList(prev => prev.map(item => item.id === editingItem.id ? {
        ...item,
        ...itemForm,
        price: Number(itemForm.price),
        previousNames: item.name && item.name !== itemForm.name
          ? Array.from(new Set([...(item.previousNames || []), item.name]))
          : (item.previousNames || [])
      } : item));
    } else {
      const newItem = {
        id: `FOOD-${String(foodList.length + 1).padStart(3, '0')}`,
        ...itemForm,
        price: Number(itemForm.price)
      };
      setFoodList(prev => [newItem, ...prev]);
    }
    setModalCategoryOpen(false);
    setModalOpen(false);
  };

  const handleDeleteItem = (item) => {
    if (!item) return;
    try {
      const deletedKey = 'lunar_admin_deleted_food_names_v1';
      const existing = JSON.parse(localStorage.getItem(deletedKey) || '[]');
      const nextDeleted = new Set(Array.isArray(existing) ? existing : []);
      if (item.name) nextDeleted.add(String(item.name).trim().toLowerCase());
      (item.previousNames || []).forEach((n) => {
        if (n) nextDeleted.add(String(n).trim().toLowerCase());
      });
      localStorage.setItem(deletedKey, JSON.stringify(Array.from(nextDeleted)));
    } catch {
      // ignore storage errors
    }
    setFoodList(prev => prev.filter(f => f.id !== item.id));
  };

  const toggleAvailability = (itemId) => {
    setFoodList(prev => prev.map(item => {
      if (item.id === itemId) {
        return {
          ...item,
          availability: item.availability === 'Available' ? 'Unavailable' : 'Available'
        };
      }
      return item;
    }));
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken">
      
      {/* 
        ========================================================
        1. PAGE HEADER
        - Left: "Food Items", "Manage restaurant dishes, pricing and availability."
        - Right: "+ Add Food Item" (solid deep wine burgundy)
        ========================================================
      */}
      <div className="pt-1">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
          Food Items
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#6C5A59] mt-1">
          Manage restaurant dishes, pricing and availability.
        </p>
      </div>

      {/* 
        ========================================================
        2. TOP 4 METRIC CARDS (MATCHING IMAGE 1 EXACTLY)
        - Total Food Items: 186
        - Available Items: 168
        - Unavailable Items: 18
        - Categories: 12
        ========================================================
      */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          const isSelected = activeMetricFilter === card.key;

          return (
            <div
              key={card.key}
              onClick={() => setActiveMetricFilter(isSelected ? 'All' : card.key)}
              className={`bg-white rounded-2xl border p-4 shadow-xs flex items-center gap-3.5 transition-all cursor-pointer select-none ${
                isSelected 
                  ? 'border-[#5B1123] ring-2 ring-[#5B1123]/20 shadow-sm -translate-y-0.5' 
                  : 'border-[#EFE6DE] hover:border-[#5B1123]/30 hover:-translate-y-0.5'
              }`}
            >
              <div className={`w-9 h-9 rounded-full ${card.bg} ${card.text} flex items-center justify-center shrink-0 shadow-2xs`}>
                <Icon className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#6C5A59] leading-none">
                  {card.label}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#33151C] mt-1 leading-tight tracking-tight">
                  {card.count}
                </h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* 
        ========================================================
        3. UNIFIED FOOD ITEMS CONTAINER CARD (MATCHING IMAGE 1)
        - Row 1: Full-width Search Input
        - Row 2: 4 Filter Dropdowns + Reset Button
        - Table: Soft Pink Header (#FDF2F4) with Burgundy Labels
        - Rows: Exact 8 items, Food Type pills, Category pills, Availability pills, Edit buttons
        - Bottom: Pagination (Showing 1 - 8 of 246 food items, < 1 2 3 4 5 ... 31 >)
        ========================================================
      */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-xs overflow-visible">
        
        {/* Top: Search & Filter Controls Area */}
        <div className="p-4 sm:p-5 space-y-3.5">
          
          {/* Row 1: Search Input + Add Food Button */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A99B9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by Food Name..."
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] placeholder-[#A99B9A] focus:outline-none focus:border-[#5B1123]/50 focus:ring-1 focus:ring-[#5B1123]/20 transition-all font-medium shadow-2xs"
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

            <button
              type="button"
              onClick={handleOpenAdd}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] transition-colors shadow-xs cursor-pointer select-none whitespace-nowrap"
            >
              <Plus size={15} />
              <span>Add Food</span>
            </button>
          </div>

          {/* Row 2: Filter Dropdowns + Reset Button (Flexibly filling width with zero blank space) */}
          <div ref={filterControlsRef} className="flex flex-wrap lg:flex-nowrap items-center gap-3 justify-between w-full">
            
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              
              {/* Dropdown 1: Category */}
              <div className="relative flex-1 min-w-[140px]">
                {(() => {
                  const selectedOpt = categoryFilter !== 'All' ? getMenuCategoryOption(categoryFilter) : null;
                  const SelectedIcon = selectedOpt?.icon;
                  return (
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(openDropdown === 'category' ? null : 'category')}
                      className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                        categoryFilter !== 'All' 
                          ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                          : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        {SelectedIcon && <SelectedIcon className="w-3.5 h-3.5 text-[#5B1123] shrink-0" />}
                        <span className="truncate">{categoryFilter === 'All' ? 'Category' : categoryFilter}</span>
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                    </button>
                  );
                })()}
                {openDropdown === 'category' && (
                  <MenuCategoryDropdownList
                    value={categoryFilter}
                    allLabel="All"
                    onSelect={(cat) => { setCategoryFilter(cat); setOpenDropdown(null); }}
                    alignClass="left-0"
                    options={dynamicFilterDropdownOptions}
                  />
                )}
              </div>

              {/* Dropdown 2: Food Type */}
              <div className="relative flex-1 min-w-[120px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'foodType' ? null : 'foodType')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    foodTypeFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{foodTypeFilter === 'All' ? 'Food Type' : foodTypeFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'foodType' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                    {['All', 'Veg', 'Non-Veg'].map(ft => (
                      <button
                        key={ft}
                        type="button"
                        onClick={() => { setFoodTypeFilter(ft); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {ft === 'All' ? 'All Types' : ft}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 3: Availability */}
              <div className="relative flex-1 min-w-[130px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'availability' ? null : 'availability')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    availabilityFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{availabilityFilter === 'All' ? 'Availability' : availabilityFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'availability' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[170px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                    {['All', 'Available', 'Unavailable'].map(av => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => { setAvailabilityFilter(av); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {av === 'All' ? 'All Items' : av}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dropdown 4: Kitchen Station */}
              <div className="relative flex-1 min-w-[140px]">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'station' ? null : 'station')}
                  className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                    stationFilter !== 'All' 
                      ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                      : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                  }`}
                >
                  <span className="truncate">{stationFilter === 'All' ? 'Kitchen Station' : stationFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                </button>
                {openDropdown === 'station' && (
                  <div className="absolute left-0 top-full mt-1.5 w-full min-w-[180px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-20 py-1 text-xs text-[#33151C] animate-in fade-in duration-100">
                    {['All', 'Main Kitchen', 'Bakery', 'Pizza Station', 'Salad Station', 'Dessert Station'].map(st => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => { setStationFilter(st); setOpenDropdown(null); }}
                        className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                      >
                        {st === 'All' ? 'All Stations' : st}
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
          TABLE AREA WITH 8 COLUMNS MATCHING IMAGE 1 EXACTLY
          - Food Name ↕ (16%)
          - Category ↕ (12%)
          - Food Type ↕ (11%)
          - Price ↕ (10%)
          - Prep Time ↕ (11%)
          - Kitchen Station ↕ (14%)
          - Availability ↕ (14%)
          - Action (12%)
          ========================================================
        */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[960px]">
            
            {/* Table Header Row: Soft Pink Background (#FDF2F4) & Burgundy Text with Sort Arrows */}
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#EFE6DE] text-xs font-semibold select-none">
                <th className="w-[16%] py-3.5 px-6 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Food Name</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[12%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Category</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[11%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Food Type</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[10%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Price</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[11%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Prep Time</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[14%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Kitchen Station</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[14%] py-3.5 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>Availability</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>
                <th className="w-[12%] py-3.5 px-6 text-center whitespace-nowrap">
                  <span>Action</span>
                </th>
              </tr>
            </thead>

            {/* Table Body Rows */}
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {filteredFood.length > 0 ? (
                filteredFood.map((item) => (
                  <tr 
                    key={item.id} 
                    className="hover:bg-[#FAF4F0]/60 transition-colors"
                  >
                    {/* Food Name */}
                    <td className="py-3.5 px-6 font-semibold text-[#33151C] truncate" title={item.name}>
                      {item.name}
                    </td>

                    {/* Category Pill */}
                    <td className="py-3.5 px-4 whitespace-nowrap overflow-hidden">
                      <span
                        title={item.category}
                        className="inline-block max-w-full truncate align-middle px-2.5 py-0.5 rounded-md bg-[#FDF2F4] text-[#5B1123] font-semibold text-xs border border-[#F5D8DE]"
                      >
                        {item.category}
                      </span>
                    </td>

                    {/* Food Type Pill (Veg / Non-Veg) */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {item.foodType === 'Veg' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E6F8EF] text-[#16A34A] border border-[#BBF7D0]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
                          <span>Veg</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
                          <span>Non-Veg</span>
                        </span>
                      )}
                    </td>

                    {/* Price */}
                    <td className="py-3.5 px-4 font-bold text-[#33151C] whitespace-nowrap">
                      ₹{item.price}
                    </td>

                    {/* Prep Time */}
                    <td className="py-3.5 px-4 font-medium text-[#6C5A59] whitespace-nowrap">
                      {item.prepTime}
                    </td>

                    {/* Kitchen Station */}
                    <td className="py-3.5 px-4 font-medium text-[#33151C] whitespace-nowrap">
                      {item.station}
                    </td>

                    {/* Availability Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {item.availability === 'Available' ? (
                        <button
                          type="button"
                          onClick={() => toggleAvailability(item.id)}
                          title="Click to toggle availability"
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F8EF] text-[#16A34A] border border-[#BBF7D0] cursor-pointer hover:opacity-90"
                        >
                          <CheckCircle2 size={13} className="text-[#16A34A]" />
                          <span>Available</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleAvailability(item.id)}
                          title="Click to toggle availability"
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] cursor-pointer hover:opacity-90"
                        >
                          <XCircle size={13} className="text-[#DC2626]" />
                          <span>Unavailable</span>
                        </button>
                      )}
                    </td>

                    {/* Actions: [ ✏ Edit ] + [ 🗑 ] */}
                    <td className="py-3.5 px-6 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] hover:text-[#5B1123] transition-colors cursor-pointer shadow-2xs"
                        >
                          <Pencil size={12} className="text-[#6C5A59]" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item)}
                          aria-label={`Delete ${item.name}`}
                          title={`Delete ${item.name}`}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[#FECACA] bg-white text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer shadow-2xs"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#6C5A59] text-xs">
                    No food items match your current filter criteria.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

        {/* 
          ========================================================
          PAGINATION BAR (MATCHING IMAGE 1)
          - "Showing 1 - 8 of 246 food items"
          - < 1 2 3 4 5 ... 31 >
          ========================================================
        */}
        <div className="p-4 sm:p-5 border-t border-[#EFE6DE] flex flex-wrap items-center justify-end gap-4 text-xs select-none">
          <div className="flex items-center gap-1.5">
            {/* Prev button */}
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className="w-8 h-8 rounded-lg border border-[#EFE6DE] bg-white text-[#6C5A59] hover:bg-[#FDF2F4] hover:text-[#5B1123] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronLeft size={14} />
            </button>

            {/* Page 1 (Active) */}
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              className={`w-8 h-8 rounded-lg font-bold text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 1
                  ? 'bg-[#5B1123] text-white'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              1
            </button>

            {/* Page 2 */}
            <button
              type="button"
              onClick={() => setCurrentPage(2)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 2
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              2
            </button>

            {/* Page 3 */}
            <button
              type="button"
              onClick={() => setCurrentPage(3)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 3
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              3
            </button>

            {/* Page 4 */}
            <button
              type="button"
              onClick={() => setCurrentPage(4)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 4
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              4
            </button>

            {/* Page 5 */}
            <button
              type="button"
              onClick={() => setCurrentPage(5)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 5
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              5
            </button>

            {/* Ellipsis */}
            <span className="px-1 text-[#6C5A59] font-bold">...</span>

            {/* Page 31 */}
            <button
              type="button"
              onClick={() => setCurrentPage(31)}
              className={`w-8 h-8 rounded-lg font-medium text-xs flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
                currentPage === 31
                  ? 'bg-[#5B1123] text-white font-bold'
                  : 'bg-white border border-[#EFE6DE] text-[#6C5A59] hover:bg-[#FDF2F4]'
              }`}
            >
              31
            </button>

            {/* Next button */}
            <button
              type="button"
              disabled={currentPage === 31}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, 31))}
              className="w-8 h-8 rounded-lg border border-[#EFE6DE] bg-white text-[#6C5A59] hover:bg-[#FDF2F4] hover:text-[#5B1123] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronRight size={14} />
            </button>
          </div>

        </div>

      </div>

      {/* 
        ========================================================
        4. ADD / EDIT FOOD ITEM MODAL
        ========================================================
      */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] shadow-2xl max-w-lg w-full overflow-visible animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="bg-[#5B1123] text-white px-6 py-4 rounded-t-3xl flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-white/80">Menu Food Items</span>
                <h3 className="text-xl font-bold tracking-tight">
                  {editingItem ? `Edit: ${editingItem.name}` : 'Add New Food Item'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => { setModalOpen(false); setModalCategoryOpen(false); }}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveItem} className="p-6 space-y-4 text-xs text-[#33151C]">
              
              {/* Dish Name */}
              <div>
                <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                  Dish / Food Name *
                </label>
                <input
                  type="text"
                  required
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  placeholder="e.g. Truffle Mushroom Risotto"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50 focus:ring-1 focus:ring-[#5B1123]/20 transition-all font-medium"
                />
              </div>

              {/* Category & Food Type */}
              <div className="grid grid-cols-2 gap-3">
                <div className="relative" ref={modalCategoryRef}>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Category *
                  </label>
                  <button
                    type="button"
                    onClick={() => setModalCategoryOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] hover:border-[#5B1123]/40 focus:outline-none focus:border-[#5B1123]/50 transition-colors cursor-pointer"
                  >
                    <span className="truncate font-medium">{itemForm.category}</span>
                    <ChevronDown
                      size={14}
                      className={`text-[#6C5A59] shrink-0 transition-transform duration-150 ${modalCategoryOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {modalCategoryOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#EFE6DE] rounded-xl shadow-xl z-30 py-1 max-h-44 overflow-y-auto text-xs text-[#33151C] animate-in fade-in duration-100">
                      {dynamicModalCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setItemForm({ ...itemForm, category: cat });
                            setModalCategoryOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 transition-colors cursor-pointer ${
                            itemForm.category === cat
                              ? 'bg-[#FDF2F4] text-[#5B1123] font-bold'
                              : 'hover:bg-[#FAF4F0] text-[#33151C] font-medium'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Food Type *
                  </label>
                  <select
                    value={itemForm.foodType}
                    onChange={(e) => setItemForm({ ...itemForm, foodType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  >
                    <option value="Veg">Vegetarian (Veg)</option>
                    <option value="Non-Veg">Non-Vegetarian (Non-Veg)</option>
                  </select>
                </div>
              </div>

              {/* Price & Prep Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={itemForm.price}
                    onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                    placeholder="e.g. 420"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Prep Time *
                  </label>
                  <input
                    type="text"
                    value={itemForm.prepTime}
                    onChange={(e) => setItemForm({ ...itemForm, prepTime: e.target.value })}
                    placeholder="e.g. 15 min"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  />
                </div>
              </div>

              {/* Kitchen Station & Availability */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Kitchen Station *
                  </label>
                  <select
                    value={itemForm.station}
                    onChange={(e) => setItemForm({ ...itemForm, station: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  >
                    <option value="Main Kitchen">Main Kitchen</option>
                    <option value="Bakery">Bakery</option>
                    <option value="Pizza Station">Pizza Station</option>
                    <option value="Salad Station">Salad Station</option>
                    <option value="Dessert Station">Dessert Station</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#6C5A59] uppercase tracking-wide mb-1.5">
                    Availability Status *
                  </label>
                  <select
                    value={itemForm.availability}
                    onChange={(e) => setItemForm({ ...itemForm, availability: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs text-[#33151C] focus:outline-none focus:border-[#5B1123]/50"
                  >
                    <option value="Available">Available for Ordering</option>
                    <option value="Unavailable">Unavailable / 86'd</option>
                  </select>
                </div>
              </div>

              {/* Modal Footer Buttons */}
              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => { setModalOpen(false); setModalCategoryOpen(false); }}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] bg-white text-xs font-semibold text-[#6C5A59] hover:bg-[#FDF2F4] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#5B1123] text-white text-xs font-semibold hover:bg-[#73162C] transition-colors cursor-pointer shadow-xs"
                >
                  {editingItem ? 'Save Changes' : 'Add Item'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};

export default FoodItemsAdmin;

