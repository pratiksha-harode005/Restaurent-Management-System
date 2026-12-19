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
  Check, 
  Plus, 
  Pencil,
  Trash2,
  Upload,
  Image as ImageIcon,
  Layers, 
  CheckCircle2, 
  XCircle, 
  LayoutGrid, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsUpDown,
  Soup,
  Pizza,
  Cake,
  Utensils,
  Leaf,
  Wine,
  Flame,
  Fish,
  Boxes,
  BadgePercent,
  UtensilsCrossed
} from 'lucide-react';

const CATEGORIES_PER_PAGE = 8;

// Custom icons matching Image 1 precisely
const MeatMainCourseIcon = ({ size = 15, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M19 12c-1.2 3.5-4 6-7.5 6a6.5 6.5 0 0 1-6.5-6.5C5 8 7.5 5 11 5c3 0 5.5 2 6.8 5 1.2.3 2.2 1.3 2.2 2.8 0 1.2-.5 2.2-1 2.7" />
    <circle cx="10.5" cy="11.5" r="1.5" />
  </svg>
);

export const CategoriesAdmin = () => {
  // -----------------------------------------------------------
  // FILTER & SEARCH STATES
  // -----------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // Dropdowns open/close state: 'status' | 'type' | null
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

  // Modal State for Add / Edit Category
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    subcategoriesCount: 3,
    displayOrder: 1,
    status: 'Active',
    categoryType: 'Main Course',
    image: ''
  });

  // -----------------------------------------------------------
  // CATEGORIES DATA COVERING ALL MENU CATEGORIES
  // -----------------------------------------------------------
  const ADMIN_CATEGORIES_KEY = 'lunar_admin_categories_v1';
  const ADMIN_FOOD_ITEMS_KEY = 'lunar_admin_food_items_v1';

  const INITIAL_CATEGORIES = [
    {
      id: 'CAT-001',
      name: 'Main Course',
      icon: Utensils,
      subcategories: 6,
      foodItems: 42,
      displayOrder: 1,
      status: 'Active',
      createdDate: 'Oct 15, 2026',
      type: 'Main Course'
    },
    {
      id: 'CAT-002',
      name: 'Vegetarian',
      icon: Leaf,
      subcategories: 4,
      foodItems: 24,
      displayOrder: 2,
      status: 'Active',
      createdDate: 'Oct 15, 2026',
      type: 'Vegetarian'
    },
    {
      id: 'CAT-003',
      name: 'Beverages',
      icon: Wine,
      subcategories: 3,
      foodItems: 20,
      displayOrder: 3,
      status: 'Active',
      createdDate: 'Oct 16, 2026',
      type: 'Beverages'
    },
    {
      id: 'CAT-004',
      name: 'Italian',
      icon: Pizza,
      subcategories: 3,
      foodItems: 16,
      displayOrder: 4,
      status: 'Active',
      createdDate: 'Oct 16, 2026',
      type: 'Italian'
    },
    {
      id: 'CAT-005',
      name: 'American',
      icon: Flame,
      subcategories: 2,
      foodItems: 10,
      displayOrder: 5,
      status: 'Active',
      createdDate: 'Oct 17, 2026',
      type: 'American'
    },
    {
      id: 'CAT-006',
      name: 'Japanese',
      icon: Fish,
      subcategories: 2,
      foodItems: 8,
      displayOrder: 6,
      status: 'Active',
      createdDate: 'Oct 17, 2026',
      type: 'Japanese'
    },
    {
      id: 'CAT-007',
      name: 'Chinese',
      icon: Soup,
      subcategories: 3,
      foodItems: 12,
      displayOrder: 7,
      status: 'Active',
      createdDate: 'Oct 18, 2026',
      type: 'Chinese'
    },
    {
      id: 'CAT-008',
      name: 'Desserts',
      icon: Cake,
      subcategories: 4,
      foodItems: 14,
      displayOrder: 8,
      status: 'Active',
      createdDate: 'Oct 18, 2026',
      type: 'Desserts'
    },
    {
      id: 'CAT-009',
      name: 'Combo',
      icon: Boxes,
      subcategories: 3,
      foodItems: 6,
      displayOrder: 9,
      status: 'Active',
      createdDate: 'Oct 19, 2026',
      type: 'Combo'
    },
    {
      id: 'CAT-010',
      name: 'Promo',
      icon: BadgePercent,
      subcategories: 2,
      foodItems: 6,
      displayOrder: 10,
      status: 'Inactive',
      createdDate: 'Oct 19, 2026',
      type: 'Promo'
    }
  ];

  const readAdminFoodItems = () => {
    try {
      const saved = localStorage.getItem(ADMIN_FOOD_ITEMS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  };

  const [foodItemsSnapshot, setFoodItemsSnapshot] = useState(() => readAdminFoodItems());

  useEffect(() => {
    const syncFoodItems = () => setFoodItemsSnapshot(readAdminFoodItems());
    const onStorage = (e) => {
      if (!e.key || e.key === ADMIN_FOOD_ITEMS_KEY) syncFoodItems();
    };
    window.addEventListener('lunar-food-items-updated', syncFoodItems);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lunar-food-items-updated', syncFoodItems);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const resolveCategoryIcon = (cat) => {
    if (typeof cat?.icon === 'function' || (cat?.icon && typeof cat.icon === 'object' && cat.icon.$$typeof)) {
      return cat.icon;
    }
    const fallbackDef = INITIAL_CATEGORIES.find((def) => def.id === cat?.id || def.name === cat?.name);
    if (fallbackDef?.icon) return fallbackDef.icon;
    return getMenuCategoryOption(cat?.type || cat?.name)?.icon || UtensilsCrossed;
  };

  const [categoriesList, setCategoriesList] = useState(() => {
    try {
      const saved = localStorage.getItem(ADMIN_CATEGORIES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((cat) => ({
            ...cat,
            icon: resolveCategoryIcon(cat)
          }));
        }
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_CATEGORIES;
  });

  const getNextCategoryId = (categories) => {
    const existingIds = new Set(categories.map((category) => String(category.id)));
    const highestId = categories.reduce((highest, category) => {
      const match = String(category.id || '').match(/^CAT-(\d+)$/);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);

    let nextNumber = highestId + 1;
    let nextId = `CAT-${String(nextNumber).padStart(3, '0')}`;
    while (existingIds.has(nextId)) {
      nextNumber += 1;
      nextId = `CAT-${String(nextNumber).padStart(3, '0')}`;
    }
    return nextId;
  };

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_CATEGORIES_KEY, JSON.stringify(categoriesList));
      window.dispatchEvent(new Event('lunar-categories-updated'));
    } catch {
      // ignore storage errors
    }
  }, [categoriesList]);

  const syncedCategoriesList = useMemo(() => {
    if (!Array.isArray(foodItemsSnapshot) || foodItemsSnapshot.length === 0) {
      return categoriesList;
    }
    const countsByCat = new Map();
    const rawNamesByCat = new Map();
    foodItemsSnapshot.forEach((food) => {
      const catName = String(food.category || '').trim();
      if (!catName) return;
      const key = catName.toLowerCase();
      countsByCat.set(key, (countsByCat.get(key) || 0) + 1);
      if (!rawNamesByCat.has(key)) rawNamesByCat.set(key, catName);
    });

    const updated = categoriesList.map((cat) => {
      const key = String(cat.name || '').trim().toLowerCase();
      return countsByCat.has(key)
        ? { ...cat, foodItems: countsByCat.get(key) }
        : { ...cat, foodItems: 0 };
    });

    const existingKeys = new Set(updated.map((c) => String(c.name || '').trim().toLowerCase()));
    rawNamesByCat.forEach((rawName, key) => {
      if (!existingKeys.has(key)) {
        updated.push({
          id: getNextCategoryId(updated),
          name: rawName,
          type: 'Food',
          subcategories: 1,
          foodItems: countsByCat.get(key) || 0,
          displayOrder: updated.length + 1,
          status: 'Active',
          createdDate: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
        });
      }
    });
    return updated;
  }, [categoriesList, foodItemsSnapshot]);

  const categoryTypeOptions = useMemo(() => {
    const options = [...MENU_CATEGORY_OPTIONS];
    const existingNames = new Set(
      options.map((option) => String(option.id).trim().toLowerCase())
    );

    syncedCategoriesList.forEach((category) => {
      const name = String(category.name || '').trim();
      const key = name.toLowerCase();
      if (!name || existingNames.has(key)) return;

      const categoryOption = getMenuCategoryOption(category.type || name);
      options.push({
        id: name,
        label: name,
        icon: categoryOption?.icon || UtensilsCrossed
      });
      existingNames.add(key);
    });

    return options;
  }, [syncedCategoriesList]);

  // -----------------------------------------------------------
  // 4 TOP METRIC CARDS (Real-time from syncedCategoriesList)
  // -----------------------------------------------------------
  const metricCards = useMemo(() => [
    {
      label: 'Total Categories',
      count: syncedCategoriesList.length,
      icon: Layers,
      bg: 'bg-[#FDF2F4]',
      text: 'text-[#8B1E3F]',
      border: 'border-[#F5D8DE]'
    },
    {
      label: 'Active Categories',
      count: syncedCategoriesList.filter((c) => c.status === 'Active').length,
      icon: CheckCircle2,
      bg: 'bg-[#E6F8EF]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      label: 'Inactive Categories',
      count: syncedCategoriesList.filter((c) => c.status !== 'Active').length,
      icon: XCircle,
      bg: 'bg-[#FEE2E2]',
      text: 'text-[#DC2626]',
      border: 'border-[#FECACA]'
    },
    {
      label: 'Total Subcategories',
      count: syncedCategoriesList.reduce((sum, c) => sum + (Number(c.subcategories) || 0), 0),
      icon: LayoutGrid,
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    }
  ], [syncedCategoriesList]);

  // -----------------------------------------------------------
  // FILTERING LOGIC
  // -----------------------------------------------------------
  const filteredCategories = useMemo(() => {
    return syncedCategoriesList.filter(item => {
      // 1. Status dropdown
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;

      // 2. Category Type dropdown
      if (typeFilter !== 'All' && item.type !== typeFilter && item.name !== typeFilter) return false;

      // 3. Search input
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchName = item.name.toLowerCase().includes(query);
        if (!matchName) return false;
      }

      return true;
    });
  }, [syncedCategoriesList, statusFilter, typeFilter, searchTerm]);

  const totalPages = Math.ceil(filteredCategories.length / CATEGORIES_PER_PAGE);
  const safeCurrentPage = totalPages === 0 ? 1 : Math.min(currentPage, totalPages);
  const pageStartIndex = (safeCurrentPage - 1) * CATEGORIES_PER_PAGE;
  const paginatedCategories = filteredCategories.slice(
    pageStartIndex,
    pageStartIndex + CATEGORIES_PER_PAGE
  );
  const visiblePageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages = [1];
    const firstVisiblePage = Math.max(2, safeCurrentPage - 1);
    const lastVisiblePage = Math.min(totalPages - 1, safeCurrentPage + 1);

    if (firstVisiblePage > 2) pages.push('start-ellipsis');
    for (let page = firstVisiblePage; page <= lastVisiblePage; page += 1) pages.push(page);
    if (lastVisiblePage < totalPages - 1) pages.push('end-ellipsis');
    pages.push(totalPages);
    return pages;
  }, [safeCurrentPage, totalPages]);

  useEffect(() => {
    if (currentPage !== safeCurrentPage) setCurrentPage(safeCurrentPage);
  }, [currentPage, safeCurrentPage]);

  // -----------------------------------------------------------
  // RESET ALL FILTERS
  // -----------------------------------------------------------
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setTypeFilter('All');
    setCurrentPage(1);
    setOpenDropdown(null);
  };

  // -----------------------------------------------------------
  // ADD / EDIT MODAL LOGIC
  // -----------------------------------------------------------
  const handleOpenAdd = () => {
    setEditingCategory(null);
    setCategoryForm({
      name: '',
      subcategoriesCount: 3,
      displayOrder: 1,
      status: 'Active',
      categoryType: 'Main Course',
      image: ''
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (cat) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      subcategoriesCount: cat.subcategories,
      displayOrder: cat.displayOrder,
      status: cat.status,
      categoryType: cat.type || 'Main Course',
      image: cat.image || ''
    });
    setModalOpen(true);
  };

  const handleCategoryImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCategoryForm((prev) => ({ ...prev, image: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteCategory = (cat) => {
    if (!cat) return;
    try {
      const deletedKey = 'lunar_admin_deleted_categories_v1';
      const existing = JSON.parse(localStorage.getItem(deletedKey) || '[]');
      const nextDeleted = new Set(Array.isArray(existing) ? existing : []);
      if (cat.name) nextDeleted.add(String(cat.name).trim().toLowerCase());
      (cat.previousNames || []).forEach((n) => {
        if (n) nextDeleted.add(String(n).trim().toLowerCase());
      });
      localStorage.setItem(deletedKey, JSON.stringify(Array.from(nextDeleted)));
    } catch {
      // ignore storage errors
    }
    setCategoriesList((prev) => prev.filter((c) => c.id !== cat.id));
  };

  const handleSaveCategory = (e) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;

    const matchedOption = getMenuCategoryOption(categoryForm.categoryType);
    const trimmedName = categoryForm.name.trim();

    try {
      const deletedKey = 'lunar_admin_deleted_categories_v1';
      const existing = JSON.parse(localStorage.getItem(deletedKey) || '[]');
      if (Array.isArray(existing)) {
        const filtered = existing.filter((n) => String(n).trim().toLowerCase() !== trimmedName.toLowerCase());
        localStorage.setItem(deletedKey, JSON.stringify(filtered));
      }
    } catch {
      // ignore storage errors
    }

    if (editingCategory) {
      setCategoriesList(prev =>
        prev.map(cat =>
          cat.id === editingCategory.id
            ? {
                ...cat,
                name: trimmedName,
                icon: matchedOption?.icon || cat.icon || UtensilsCrossed,
                subcategories: Number(categoryForm.subcategoriesCount),
                displayOrder: Number(categoryForm.displayOrder),
                status: categoryForm.status,
                type: categoryForm.categoryType,
                image: categoryForm.image || '',
                previousNames: cat.name && cat.name !== trimmedName
                  ? Array.from(new Set([...(cat.previousNames || []), cat.name]))
                  : (cat.previousNames || [])
              }
            : cat
        )
      );
    } else {
      setCategoriesList((prev) => {
        const displayOrder = Math.min(
          Math.max(1, Number(categoryForm.displayOrder) || 1),
          prev.length + 1
        );
        const newCat = {
          id: getNextCategoryId(prev),
          name: trimmedName,
          icon: matchedOption?.icon || UtensilsCrossed,
          subcategories: Number(categoryForm.subcategoriesCount),
          foodItems: 0,
          displayOrder,
          status: categoryForm.status,
          type: categoryForm.categoryType,
          image: categoryForm.image || '',
          createdDate: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
        };
        const updated = prev.map((category) => ({
          ...category,
          displayOrder: Number(category.displayOrder) >= displayOrder
            ? Number(category.displayOrder) + 1
            : category.displayOrder
        }));
        updated.splice(displayOrder - 1, 0, newCat);
        return updated;
      });
      setSearchTerm('');
      setStatusFilter('All');
      setTypeFilter('All');
      setCurrentPage(1);
    }
    setModalOpen(false);
    setEditingCategory(null);
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken">
      
      {/* 
        ========================================================
        1. PAGE HEADER
        - Left: "Categories", "Manage food categories and organize your menu items effectively."
        - Right: "+ Add Category" button in deep burgundy
        ========================================================
      */}
      <div className="pt-1">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
          Categories
        </h1>
        <p className="text-xs sm:text-sm font-medium text-[#7A6E71] mt-1">
          Manage food categories and organize your menu items effectively.
        </p>
      </div>

      {/* 
        ========================================================
        2. TOP 4 METRIC CARDS (MATCHING IMAGE 1 EXACTLY)
        - Total Categories: 12
        - Active Categories: 10
        - Inactive Categories: 2
        - Total Subcategories: 28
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
        3. UNIFIED WHITE CONTAINER (MATCHING IMAGE 1)
        - Top: Search Input full width
        - Middle: Status dropdown, Category Type dropdown, Reset button
        - Table: 6 Columns with ChevronsUpDown sort arrows
        - Bottom: Pagination
        ========================================================
      */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-2xs overflow-visible">
        
        {/* Top: Search & Filter Controls Area */}
        <div className="p-5 pb-4 space-y-3.5">
          
          {/* Row 1: Search Input + Add Category Button */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A99B9A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by category name..."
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

            <button
              type="button"
              onClick={handleOpenAdd}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] transition-colors shadow-xs cursor-pointer select-none whitespace-nowrap"
            >
              <Plus size={15} />
              <span>Add Category</span>
            </button>
          </div>

          {/* Row 2: Status, Category Type Dropdowns & Reset Button */}
          {/* Row 2: Status, Category Type Dropdowns & Reset Button (Flexibly filling width with zero blank space) */}
          <div ref={filterControlsRef} className="flex flex-wrap lg:flex-nowrap items-center gap-3 justify-between w-full">
            
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              
              {/* Dropdown 1: Status */}
              <div className="relative flex-1 min-w-[150px]">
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
                    {['All', 'Active', 'Inactive'].map(st => (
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

              {/* Dropdown 2: Category Type */}
              <div className="relative flex-1 min-w-[150px]">
                {(() => {
                  const selectedOpt = typeFilter !== 'All'
                    ? categoryTypeOptions.find((option) => option.id === typeFilter)
                    : null;
                  const SelectedIcon = selectedOpt?.icon;
                  return (
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(openDropdown === 'type' ? null : 'type')}
                      className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                        typeFilter !== 'All' 
                          ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]' 
                          : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        {SelectedIcon && <SelectedIcon className="w-3.5 h-3.5 text-[#5B1123] shrink-0" />}
                        <span className="truncate">{typeFilter === 'All' ? 'Category Type' : typeFilter}</span>
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                    </button>
                  );
                })()}
                {openDropdown === 'type' && (
                  <MenuCategoryDropdownList
                    value={typeFilter}
                    allLabel="All"
                    options={categoryTypeOptions}
                    onSelect={(tp) => { setTypeFilter(tp); setCurrentPage(1); setOpenDropdown(null); }}
                    alignClass="left-0"
                  />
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
          TABLE AREA WITH 7 COLUMNS (INCLUDING ACTION -> EDIT)
          - CATEGORY NAME ↕ (22%)
          - SUBCATEGORIES ↕ (13%)
          - FOOD ITEMS ↕ (12%)
          - DISPLAY ORDER ↕ (13%)
          - STATUS ↕ (13%)
          - CREATED DATE ↕ (15%)
          - ACTION (12%)
          ========================================================
        */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[840px]">
            
            {/* Table Header Row: Soft Pink Background (#FDF2F4) & Sort Arrows (ChevronsUpDown) */}
            <thead>
              <tr className="bg-[#FDF2F4] text-[#5B1123] border-y border-[#F5D8DE] text-[11px] font-bold uppercase tracking-wider select-none">
                
                {/* 1. CATEGORY NAME */}
                <th className="w-[22%] py-3.5 px-6 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>CATEGORY NAME</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 2. SUBCATEGORIES */}
                <th className="w-[13%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>SUBCATEGORIES</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 3. FOOD ITEMS */}
                <th className="w-[12%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>FOOD ITEMS</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 4. DISPLAY ORDER */}
                <th className="w-[13%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>DISPLAY ORDER</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 5. STATUS */}
                <th className="w-[13%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>STATUS</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 6. CREATED DATE */}
                <th className="w-[15%] py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="flex items-center gap-1.5 cursor-pointer">
                    <span>CREATED DATE</span>
                    <ChevronsUpDown size={12} className="text-[#8B1E3F] shrink-0" strokeWidth={2} />
                  </div>
                </th>

                {/* 7. ACTION */}
                <th className="w-[12%] py-3.5 px-6 whitespace-nowrap text-center">
                  <span>ACTION</span>
                </th>

              </tr>
            </thead>

            {/* Table Body Rows */}
            <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
              {paginatedCategories.length > 0 ? (
                paginatedCategories.map((cat) => {
                  const Icon = resolveCategoryIcon(cat);

                  return (
                    <tr 
                      key={cat.id} 
                      className="hover:bg-[#FAF4F0]/60 transition-colors"
                    >
                      {/* Category Name with Square Icon Badge */}
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#FDF2F4] text-[#8B1E3F] border border-[#F5D8DE] flex items-center justify-center shrink-0">
                            <Icon size={15} strokeWidth={2} />
                          </div>
                          <span className="font-semibold text-xs text-[#2D151E]">
                            {cat.name}
                          </span>
                        </div>
                      </td>

                      {/* Subcategories Count */}
                      <td className="py-3.5 px-4 font-medium text-xs text-[#33151C] whitespace-nowrap text-left">
                        {cat.subcategories}
                      </td>

                      {/* Food Items Count */}
                      <td className="py-3.5 px-4 font-medium text-xs text-[#33151C] whitespace-nowrap text-left">
                        {cat.foodItems}
                      </td>

                      {/* Display Order */}
                      <td className="py-3.5 px-4 font-medium text-xs text-[#33151C] whitespace-nowrap text-left">
                        {cat.displayOrder}
                      </td>

                      {/* Status Pill Badge */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-left">
                        {cat.status === 'Active' ? (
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

                      {/* Created Date */}
                      <td className="py-3.5 px-4 font-normal text-xs text-[#7A6E71] whitespace-nowrap text-left">
                        {cat.createdDate}
                      </td>

                      {/* Action: Edit + Delete Buttons */}
                      <td className="py-3.5 px-6 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(cat)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] hover:bg-[#FDF2F4] hover:text-[#5B1123] transition-colors cursor-pointer shadow-2xs"
                          >
                            <Pencil size={12} className="text-[#6C5A59]" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            aria-label={`Delete ${cat.name}`}
                            title={`Delete ${cat.name}`}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[#FECACA] bg-white text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer shadow-2xs"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#7A6E71]">
                    No categories found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination for the filtered category list. */}
        <div className="px-6 py-4 border-t border-[#EFE6DE]/60 flex items-center justify-end">
          <div className="flex items-center gap-1.5 select-none">
            <button 
              type="button" 
              onClick={() => setCurrentPage(safeCurrentPage - 1)}
              disabled={safeCurrentPage <= 1}
              aria-label="Previous page"
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-500 hover:bg-[#FAF4F0] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            {visiblePageNumbers.map((page) => (
              typeof page === 'number' ? (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  aria-label={`Go to page ${page}`}
                  aria-current={page === safeCurrentPage ? 'page' : undefined}
                  className={`w-7 h-7 flex items-center justify-center rounded-lg font-medium text-xs transition-colors cursor-pointer ${
                    page === safeCurrentPage
                      ? 'bg-[#5B1123] text-white font-bold shadow-2xs'
                      : 'border border-[#EFE6DE] text-gray-700 hover:bg-[#FAF4F0]'
                  }`}
                >
                  {page}
                </button>
              ) : (
                <span key={page} className="px-1 text-xs text-[#7A6E71]" aria-hidden="true">…</span>
              )
            ))}
            <button 
              type="button" 
              onClick={() => setCurrentPage(safeCurrentPage + 1)}
              disabled={safeCurrentPage >= totalPages}
              aria-label="Next page"
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#EFE6DE] text-gray-500 hover:bg-[#FAF4F0] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

      </div>

      {/* 
        ========================================================
        ADD CATEGORY MODAL
        ========================================================
      */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <h3 className="font-bold text-base text-[#33151C]">
                {editingCategory ? `Edit: ${editingCategory.name}` : 'Add New Category'}
              </h3>
              <button 
                type="button"
                onClick={() => { setModalOpen(false); setEditingCategory(null); }}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#6C5A59] font-medium mb-1">Category Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Appetizers"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({...categoryForm, name: e.target.value})}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Subcategories Count</label>
                  <input 
                    type="number" 
                    min="0"
                    value={categoryForm.subcategoriesCount}
                    onChange={(e) => setCategoryForm({...categoryForm, subcategoriesCount: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
                <div>
                  <label className="block text-[#6C5A59] font-medium mb-1">Display Order</label>
                  <input 
                    type="number" 
                    min="1"
                    value={categoryForm.displayOrder}
                    onChange={(e) => setCategoryForm({...categoryForm, displayOrder: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#6C5A59] font-medium mb-1">Status</label>
                <select 
                  value={categoryForm.status}
                  onChange={(e) => setCategoryForm({...categoryForm, status: e.target.value})}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#EFE6DE] text-[#33151C] bg-white focus:outline-none focus:border-[#5B1123]"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label className="block text-[#6C5A59] font-medium mb-1.5">Category Image (Shown on Menu Page)</label>
                <div className="flex items-center gap-3">
                  <label className="flex-1 flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-[#D9C8BF] bg-[#FAF4F0]/60 text-[#5B1123] font-semibold hover:bg-[#FDF2F4] transition-colors cursor-pointer">
                    <Upload size={14} />
                    <span>{categoryForm.image ? 'Change Image' : 'Upload Category Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCategoryImageUpload}
                      className="hidden"
                    />
                  </label>
                  {categoryForm.image ? (
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-[#EFE6DE] shrink-0">
                      <img src={categoryForm.image} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setCategoryForm((prev) => ({ ...prev, image: '' }))}
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/60 text-white flex items-center justify-center text-[10px] cursor-pointer"
                        title="Remove image"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-xl border border-[#EFE6DE] bg-[#FAF4F0] flex items-center justify-center text-[#8A7A78] shrink-0">
                      <ImageIcon size={16} />
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#EFE6DE]">
                <button
                  type="button"
                  onClick={() => { setModalOpen(false); setEditingCategory(null); }}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] font-semibold text-gray-700 hover:bg-[#FAF4F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#5B1123] text-white font-semibold hover:bg-[#73162C] cursor-pointer"
                >
                  {editingCategory ? 'Save Changes' : 'Add Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default CategoriesAdmin;
