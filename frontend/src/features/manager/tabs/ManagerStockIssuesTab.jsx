import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  ChevronDown,
  RotateCcw,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Boxes,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Plus,
  PackagePlus,
  Eye,
  ClipboardList,
  Award,
  Trash2
} from 'lucide-react';

export const INITIAL_INVENTORY_ITEMS = [
  { id: 'ING-01', name: 'Tomato', category: 'Vegetables', availableQty: 5.0, unit: 'Kg', minStock: 10.0 },
  { id: 'ING-02', name: 'Cheese', category: 'Dairy', availableQty: 0.0, unit: 'Kg', minStock: 5.0 },
  { id: 'ING-03', name: 'Flour', category: 'Grains', availableQty: 25.0, unit: 'Kg', minStock: 10.0 },
  { id: 'ING-04', name: 'Onion', category: 'Vegetables', availableQty: 18.0, unit: 'Kg', minStock: 8.0 },
  { id: 'ING-05', name: 'Green Chilli', category: 'Vegetables', availableQty: 1.5, unit: 'Kg', minStock: 3.0 },
  { id: 'ING-06', name: 'Milk', category: 'Dairy', availableQty: 0.0, unit: 'Litre', minStock: 10.0 },
  { id: 'ING-07', name: 'Garlic', category: 'Vegetables', availableQty: 1.0, unit: 'Kg', minStock: 2.5 },
  { id: 'ING-08', name: 'Butter', category: 'Dairy', availableQty: 1.8, unit: 'Kg', minStock: 5.0 },
  { id: 'ING-09', name: 'Fresh Basil', category: 'Produce', availableQty: 0.2, unit: 'Kg', minStock: 1.0 },
  { id: 'ING-10', name: 'Paneer', category: 'Dairy', availableQty: 0.0, unit: 'Kg', minStock: 4.0 },
  { id: 'ING-11', name: 'Potatoes', category: 'Vegetables', availableQty: 40.0, unit: 'Kg', minStock: 15.0 },
  { id: 'ING-12', name: 'Basmati Rice', category: 'Grains', availableQty: 50.0, unit: 'Kg', minStock: 20.0 },
  { id: 'ING-13', name: 'Ginger', category: 'Vegetables', availableQty: 6.0, unit: 'Kg', minStock: 3.0 },
  { id: 'ING-14', name: 'Olive Oil', category: 'Oils', availableQty: 15.0, unit: 'Litre', minStock: 5.0 },
  { id: 'ING-15', name: 'Salt', category: 'Spices', availableQty: 25.0, unit: 'Kg', minStock: 10.0 },
  { id: 'ING-16', name: 'Black Pepper', category: 'Spices', availableQty: 4.0, unit: 'Kg', minStock: 2.0 },
  { id: 'ING-17', name: 'Yogurt', category: 'Dairy', availableQty: 12.0, unit: 'Kg', minStock: 5.0 },
  { id: 'ING-18', name: 'Fresh Cream', category: 'Dairy', availableQty: 8.0, unit: 'Litre', minStock: 3.0 },
  { id: 'ING-19', name: 'Chicken Breast', category: 'Meat', availableQty: 20.0, unit: 'Kg', minStock: 8.0 },
  { id: 'ING-20', name: 'Eggs', category: 'Poultry', availableQty: 120.0, unit: 'Pcs', minStock: 40.0 },
  { id: 'ING-21', name: 'Penne Pasta', category: 'Grains', availableQty: 15.0, unit: 'Kg', minStock: 5.0 },
  { id: 'ING-22', name: 'Bread Loaves', category: 'Bakery', availableQty: 24.0, unit: 'Pcs', minStock: 10.0 },
  { id: 'ING-23', name: 'Cumin Seeds', category: 'Spices', availableQty: 5.0, unit: 'Kg', minStock: 2.0 },
  { id: 'ING-24', name: 'Turmeric Powder', category: 'Spices', availableQty: 6.0, unit: 'Kg', minStock: 2.0 },
  { id: 'ING-25', name: 'Red Chilli Powder', category: 'Spices', availableQty: 8.0, unit: 'Kg', minStock: 3.0 },
  { id: 'ING-26', name: 'Garam Masala', category: 'Spices', availableQty: 4.5, unit: 'Kg', minStock: 1.5 },
  { id: 'ING-27', name: 'Coriander Leaves', category: 'Vegetables', availableQty: 5.0, unit: 'Kg', minStock: 2.0 },
  { id: 'ING-28', name: 'Mint Leaves', category: 'Produce', availableQty: 3.0, unit: 'Kg', minStock: 1.0 },
  { id: 'ING-29', name: 'Bell Peppers', category: 'Vegetables', availableQty: 14.0, unit: 'Kg', minStock: 5.0 },
  { id: 'ING-30', name: 'Button Mushrooms', category: 'Vegetables', availableQty: 8.0, unit: 'Kg', minStock: 3.0 },
  { id: 'ING-31', name: 'Soy Sauce', category: 'Condiments', availableQty: 6.0, unit: 'Litre', minStock: 2.0 },
  { id: 'ING-32', name: 'White Vinegar', category: 'Condiments', availableQty: 10.0, unit: 'Litre', minStock: 3.0 },
  { id: 'ING-33', name: 'Granulated Sugar', category: 'Dry Pantry', availableQty: 30.0, unit: 'Kg', minStock: 10.0 },
  { id: 'ING-34', name: 'Green Cardamom', category: 'Spices', availableQty: 2.0, unit: 'Kg', minStock: 0.5 },
  { id: 'ING-35', name: 'Whole Cloves', category: 'Spices', availableQty: 1.5, unit: 'Kg', minStock: 0.5 },
  { id: 'ING-36', name: 'Cinnamon Sticks', category: 'Spices', availableQty: 2.5, unit: 'Kg', minStock: 1.0 },
  { id: 'ING-37', name: 'Cashew Nuts', category: 'Nuts', availableQty: 7.0, unit: 'Kg', minStock: 2.5 },
  { id: 'ING-38', name: 'Almonds', category: 'Nuts', availableQty: 6.0, unit: 'Kg', minStock: 2.0 },
  { id: 'ING-39', name: 'Mustard Seeds', category: 'Spices', availableQty: 4.0, unit: 'Kg', minStock: 1.0 },
  { id: 'ING-40', name: 'Dried Oregano', category: 'Herbs', availableQty: 1.8, unit: 'Kg', minStock: 0.5 },
  { id: 'ING-41', name: 'Rosemary', category: 'Herbs', availableQty: 1.2, unit: 'Kg', minStock: 0.5 },
  { id: 'ING-42', name: 'Mayonnaise', category: 'Condiments', availableQty: 9.0, unit: 'Kg', minStock: 3.0 }
];

export const INITIAL_STOCK_ISSUES = [
  { id: 'REQ-01', ingredient: 'Cheese', requiredQty: '10.0 Kg', currentStock: '0.0 Kg', priority: 'Urgent', requestedBy: 'Rahul Mehta', status: 'Pending', time: '02:30 PM', department: 'Pizza & Pasta Station', notes: 'Zero stock in walk-in fridge. Required for pizza & pasta dinner service.' },
  { id: 'REQ-02', ingredient: 'Tomato', requiredQty: '20.0 Kg', currentStock: '5.0 Kg', priority: 'High', requestedBy: 'Priya Sharma', status: 'Processing', time: '01:45 PM', department: 'Sauté Station', notes: 'Below minimum threshold. Needed for red sauces and gravies.' },
  { id: 'REQ-03', ingredient: 'Milk', requiredQty: '3.0 L', currentStock: '0.0 L', priority: 'High', requestedBy: 'Amit Verma', status: 'Resolved', time: '11:15 AM', department: 'Beverage & Dessert', notes: 'Urgent batch for iced beverages and dessert prep. Fulfilled by vendor.' },
  { id: 'REQ-04', ingredient: 'Green Chilli', requiredQty: '1.0 Kg', currentStock: '1.5 Kg', priority: 'Medium', requestedBy: 'Sneha Reddy', status: 'Under Review', time: '10:30 AM', department: 'Starter Station', notes: 'Reviewing against evening service guest forecast.' },
  { id: 'REQ-05', ingredient: 'Paneer', requiredQty: '8.0 Kg', currentStock: '0.0 Kg', priority: 'Urgent', requestedBy: 'Sandeep Yadav', status: 'Pending', time: '10:15 AM', department: 'Main Course', notes: 'Fresh cottage cheese required for evening banquet orders.' },
  { id: 'REQ-06', ingredient: 'Butter', requiredQty: '5.0 Kg', currentStock: '1.8 Kg', priority: 'High', requestedBy: 'Priya Sharma', status: 'Processing', time: '09:50 AM', department: 'Bakery & Pastas', notes: 'Unsalted cooking butter for garlic bread and sautéing.' },
  { id: 'REQ-07', ingredient: 'Fresh Basil', requiredQty: '2.0 Kg', currentStock: '0.2 Kg', priority: 'Medium', requestedBy: 'Amit Verma', status: 'Under Review', time: '09:30 AM', department: 'Garnish & Salads', notes: 'Hydroponic sweet basil for caprese and garnishing.' },
  { id: 'REQ-08', ingredient: 'Basmati Rice', requiredQty: '25.0 Kg', currentStock: '50.0 Kg', priority: 'Low', requestedBy: 'Rahul Mehta', status: 'Resolved', time: '09:10 AM', department: 'Biryani & Main Course', notes: 'Regular bulk replenishment.' },
  { id: 'REQ-09', ingredient: 'Garlic', requiredQty: '4.0 Kg', currentStock: '1.0 Kg', priority: 'High', requestedBy: 'Neha Gupta', status: 'Processing', time: '08:45 AM', department: 'Prep Station', notes: 'Peeled garlic cloves for daily paste making.' },
  { id: 'REQ-10', ingredient: 'Potatoes', requiredQty: '30.0 Kg', currentStock: '40.0 Kg', priority: 'Low', requestedBy: 'Sandeep Yadav', status: 'Resolved', time: '08:20 AM', department: 'Fry & Sides', notes: 'Russet potatoes for french fries and mash.' },
  { id: 'REQ-11', ingredient: 'Heavy Cream', requiredQty: '6.0 L', currentStock: '0.5 L', priority: 'Urgent', requestedBy: 'Rahul Mehta', status: 'Pending', time: '08:00 AM', department: 'Dessert & Sauces', notes: '35% dairy cream for Alfredo and mousses.' },
  { id: 'REQ-12', ingredient: 'Olive Oil', requiredQty: '10.0 L', currentStock: '2.0 L', priority: 'High', requestedBy: 'Priya Sharma', status: 'Processing', time: 'Yesterday', department: 'Sauté & Dressing', notes: 'Extra virgin olive oil for cold plates and salads.' },
  { id: 'REQ-13', ingredient: 'Onions', requiredQty: '20.0 Kg', currentStock: '18.0 Kg', priority: 'Low', requestedBy: 'Sneha Reddy', status: 'Resolved', time: 'Yesterday', department: 'Base Gravy', notes: 'Standard red onion replenishment.' },
  { id: 'REQ-14', ingredient: 'Mushroom', requiredQty: '5.0 Kg', currentStock: '0.8 Kg', priority: 'High', requestedBy: 'Amit Verma', status: 'Under Review', time: 'Yesterday', department: 'Pizza & Risotto', notes: 'Button and cremini mushrooms.' },
  { id: 'REQ-15', ingredient: 'Flour (Maida)', requiredQty: '25.0 Kg', currentStock: '25.0 Kg', priority: 'Low', requestedBy: 'Rahul Mehta', status: 'Resolved', time: 'Yesterday', department: 'Bakery', notes: 'Type 00 flour for pizza dough.' },
  { id: 'REQ-16', ingredient: 'Red Capsicum', requiredQty: '3.0 Kg', currentStock: '0.4 Kg', priority: 'Medium', requestedBy: 'Neha Gupta', status: 'Processing', time: 'Yesterday', department: 'Salad Station', notes: 'Bell peppers for salad and sizzlers.' },
  { id: 'REQ-17', ingredient: 'Yellow Capsicum', requiredQty: '3.0 Kg', currentStock: '0.3 Kg', priority: 'Medium', requestedBy: 'Neha Gupta', status: 'Processing', time: 'Yesterday', department: 'Salad Station', notes: 'Bell peppers for pasta bowls.' },
  { id: 'REQ-18', ingredient: 'Coriander Fresh', requiredQty: '2.0 Kg', currentStock: '0.5 Kg', priority: 'Medium', requestedBy: 'Sandeep Yadav', status: 'Resolved', time: '2 days ago', department: 'Garnish', notes: 'Fresh green herb bunch.' },
  { id: 'REQ-19', ingredient: 'Ginger', requiredQty: '3.0 Kg', currentStock: '6.0 Kg', priority: 'Low', requestedBy: 'Amit Verma', status: 'Resolved', time: '2 days ago', department: 'Base Prep', notes: 'Fresh ginger root.' },
  { id: 'REQ-20', ingredient: 'Truffle Oil', requiredQty: '1.0 L', currentStock: '0.1 L', priority: 'Urgent', requestedBy: 'Rahul Mehta', status: 'Under Review', time: '2 days ago', department: 'Specialty Finishing', notes: 'White truffle oil for risottos and gourmet fries.' },
  { id: 'REQ-21', ingredient: 'Parmesan Wedge', requiredQty: '4.0 Kg', currentStock: '0.5 Kg', priority: 'High', requestedBy: 'Priya Sharma', status: 'Processing', time: '2 days ago', department: 'Pasta Station', notes: '24-month aged Parmigiano Reggiano.' },
  { id: 'REQ-22', ingredient: 'Yogurt / Curd', requiredQty: '10.0 Kg', currentStock: '3.0 Kg', priority: 'Medium', requestedBy: 'Sandeep Yadav', status: 'Resolved', time: '3 days ago', department: 'Marinades', notes: 'Thick curd for tandoori prep.' },
  { id: 'REQ-23', ingredient: 'Lemon', requiredQty: '5.0 Kg', currentStock: '1.0 Kg', priority: 'Medium', requestedBy: 'Amit Verma', status: 'Resolved', time: '3 days ago', department: 'Beverage & Pass', notes: 'Fresh yellow lemons.' },
  { id: 'REQ-24', ingredient: 'Cooking Chocolate', requiredQty: '4.0 Kg', currentStock: '0.8 Kg', priority: 'High', requestedBy: 'Neha Gupta', status: 'Processing', time: '3 days ago', department: 'Pastry', notes: '54% dark Belgian chocolate buttons.' },
  { id: 'REQ-25', ingredient: 'Oregano Dry', requiredQty: '1.0 Kg', currentStock: '0.2 Kg', priority: 'Low', requestedBy: 'Rahul Mehta', status: 'Resolved', time: '4 days ago', department: 'Herb Rack', notes: 'Dry aromatic herbs.' },
  { id: 'REQ-26', ingredient: 'Black Pepper Corns', requiredQty: '2.0 Kg', currentStock: '1.2 Kg', priority: 'Low', requestedBy: 'Priya Sharma', status: 'Resolved', time: '4 days ago', department: 'Spice Rack', notes: 'Whole tellicherry black pepper.' },
  { id: 'REQ-27', ingredient: 'Sea Salt Flakes', requiredQty: '5.0 Kg', currentStock: '2.0 Kg', priority: 'Low', requestedBy: 'Sandeep Yadav', status: 'Resolved', time: '5 days ago', department: 'All Stations', notes: 'Flaky finishing sea salt.' },
  { id: 'REQ-28', ingredient: 'Yeast Instant', requiredQty: '1.0 Kg', currentStock: '0.1 Kg', priority: 'Urgent', requestedBy: 'Rahul Mehta', status: 'Resolved', time: '5 days ago', department: 'Bakery', notes: 'Dry active yeast for bread and doughs.' }
];

const STOCK_ISSUE_STATUS_OPTIONS = [
  'Quality Issue',
  'Expired / Spoilage',
  'Shortage / Missing',
  'Damaged Packaging',
  'Other'
];

const REQUEST_STATUS_OPTIONS = ['Pending', 'Processing', 'Under Review', 'Resolved'];

const getRequestStatus = (item) => {
  if (REQUEST_STATUS_OPTIONS.includes(item?.issueStatus)) return item.issueStatus;
  if (REQUEST_STATUS_OPTIONS.includes(item?.status)) return item.status;
  return 'Pending';
};

const computeStockStatus = (availableQty, minStock, idx = 0) => {
  if (Number(availableQty) <= 0) return 'Shortage / Missing';
  if (Number(availableQty) < Number(minStock)) {
    return idx % 2 === 0 ? 'Quality Issue' : 'Expired / Spoilage';
  }
  const normalStatuses = ['Damaged Packaging', 'Other', 'Quality Issue', 'Expired / Spoilage'];
  return normalStatuses[idx % normalStatuses.length];
};

export const sortInventoryNewestFirst = (list = []) => {
  return [...list].sort((a, b) => {
    const createdAtA = Date.parse(a?.createdAt || '');
    const createdAtB = Date.parse(b?.createdAt || '');
    const hasA = Number.isFinite(createdAtA);
    const hasB = Number.isFinite(createdAtB);
    if (hasA && hasB && createdAtB !== createdAtA) return createdAtB - createdAtA;
    if (hasA && !hasB) return -1;
    if (!hasA && hasB) return 1;
    return 0;
  });
};

export const ManagerStockIssuesTab = () => {
  const [viewMode, setViewMode] = useState('stock'); // 'stock' | 'issues'
  const [inventoryItems, setInventoryItems] = useState(() => {
    try {
      const saved = localStorage.getItem('lunar_manager_stock_items_v2');
      return saved ? JSON.parse(saved) : INITIAL_INVENTORY_ITEMS;
    } catch {
      return INITIAL_INVENTORY_ITEMS;
    }
  });
  const [stockIssues, setStockIssues] = useState(() => {
    try {
      const saved = localStorage.getItem('lunar_manager_stock_issues_v2');
      return saved ? JSON.parse(saved) : INITIAL_STOCK_ISSUES;
    } catch {
      return INITIAL_STOCK_ISSUES;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('lunar_manager_stock_items_v2', JSON.stringify(inventoryItems));
      window.dispatchEvent(new CustomEvent('lunar-manager-stock-updated'));
    } catch {
      // ignore storage errors
    }
  }, [inventoryItems]);

  useEffect(() => {
    try {
      localStorage.setItem('lunar_manager_stock_issues_v2', JSON.stringify(stockIssues));
      window.dispatchEvent(new CustomEvent('lunar-manager-stock-updated'));
    } catch {
      // ignore storage errors
    }
  }, [stockIssues]);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockStatusFilter, setStockStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [issueStatusFilter, setIssueStatusFilter] = useState('All');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const [openDropdown, setOpenDropdown] = useState(null);
  const filterControlsRef = useRef(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [viewingIssue, setViewingIssue] = useState(null);
  const [viewingIngredient, setViewingIngredient] = useState(null);
  const [restockingItem, setRestockingItem] = useState(null);
  const [restockAmount, setRestockAmount] = useState('10');

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [issueForm, setIssueForm] = useState({
    ingredient: '',
    requiredQty: '',
    currentStock: '',
    priority: 'High',
    department: 'Main Kitchen',
    requestedBy: 'Kitchen Supervisor',
    notes: ''
  });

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

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(inventoryItems.map((i) => i.category)))],
    [inventoryItems]
  );

  const enrichedInventory = useMemo(
    () => inventoryItems.map((item, idx) => {
      const legacyIssueType = STOCK_ISSUE_STATUS_OPTIONS.includes(item.issueStatus)
        ? item.issueStatus
        : '';
      const issueType = item.issueType || legacyIssueType || computeStockStatus(item.availableQty, item.minStock, idx);
      const status = getRequestStatus(item);

      return { ...item, issueType, status };
    }),
    [inventoryItems]
  );

  const filteredStock = useMemo(() => {
    const list = enrichedInventory.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (stockStatusFilter !== 'All' && item.issueType !== stockStatusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        if (
          !item.id.toLowerCase().includes(q) &&
          !item.name.toLowerCase().includes(q) &&
          !item.category.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    if (!sortConfig.key) {
      return sortInventoryNewestFirst(list);
    }
    return [...list].sort((a, b) => {
      const valA = a[sortConfig.key];
      const valB = b[sortConfig.key];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
      }
      return sortConfig.direction === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [enrichedInventory, categoryFilter, stockStatusFilter, searchTerm, sortConfig]);

  const filteredIssues = useMemo(() => {
    const list = stockIssues.filter((req) => {
      if (priorityFilter !== 'All' && req.priority !== priorityFilter) return false;
      if (issueStatusFilter !== 'All' && req.status !== issueStatusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        if (
          !req.id.toLowerCase().includes(q) &&
          !req.ingredient.toLowerCase().includes(q) &&
          !req.requestedBy.toLowerCase().includes(q) &&
          !req.department.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    if (!sortConfig.key) {
      return sortInventoryNewestFirst(list);
    }
    return [...list].sort((a, b) => {
      const valA = a[sortConfig.key];
      const valB = b[sortConfig.key];
      return sortConfig.direction === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [stockIssues, priorityFilter, issueStatusFilter, searchTerm, sortConfig]);

  const stats = useMemo(() => {
    const totalIngredients = enrichedInventory.length;
    const alertStock = enrichedInventory.filter((i) => i.status !== 'Available').length;
    const openIssues = stockIssues.filter((i) => i.status !== 'Resolved').length;
    const resolvedIssues = stockIssues.filter((i) => i.status === 'Resolved').length;
    return { totalIngredients, alertStock, openIssues, resolvedIssues };
  }, [enrichedInventory, stockIssues]);

  const summaryCards = [
    {
      label: 'Stock Request',
      value: 28,
      hint: 'Total stock requests',
      icon: ClipboardList,
      bg: 'bg-[#EFF6FF]',
      text: 'text-[#2563EB]',
      border: 'border-[#DBEAFE]'
    },
    {
      label: 'Pending Stock',
      value: 15,
      hint: 'Needs replenishment',
      icon: Clock,
      bg: 'bg-[#FFFBEB]',
      text: 'text-[#D97706]',
      border: 'border-[#FDE68A]'
    },
    {
      label: 'Resolved stock',
      value: 13,
      hint: 'Verified completed',
      icon: CheckCircle2,
      bg: 'bg-[#F0FDF4]',
      text: 'text-[#16A34A]',
      border: 'border-[#BBF7D0]'
    },
    {
      label: 'Quality Issues',
      value: 2,
      hint: 'Flagged quality checks',
      icon: Award,
      bg: 'bg-[#F5F3FF]',
      text: 'text-[#7C3AED]',
      border: 'border-[#DDD6FE]'
    }
  ];

  const activeList = viewMode === 'issues' ? filteredIssues : filteredStock;
  const totalPages = Math.max(1, Math.ceil(activeList.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const displayedRows = activeList.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setCategoryFilter('All');
    setStockStatusFilter('All');
    setPriorityFilter('All');
    setIssueStatusFilter('All');
    setSortConfig({ key: null, direction: 'asc' });
    setOpenDropdown(null);
    setCurrentPage(1);
  };

  const handleUpdateIssueStatus = (issueId, nextStatus) => {
    setStockIssues((prev) => {
      const updated = prev.map((item) => (item.id === issueId ? { ...item, status: nextStatus } : item));
      try {
        localStorage.setItem('lunar_manager_stock_issues_v2', JSON.stringify(updated));
        window.dispatchEvent(new Event('lunar-manager-stock-requests-updated'));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
    if (viewingIssue?.id === issueId) {
      setViewingIssue((prev) => ({ ...prev, status: nextStatus }));
    }
  };

  useEffect(() => {
    const syncRequestsFromKitchen = () => {
      try {
        const saved = localStorage.getItem('lunar_manager_stock_issues_v2');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setStockIssues(parsed);
        }
      } catch {
        // ignore storage errors
      }
    };
    const onStorage = (e) => {
      if (!e.key || e.key === 'lunar_manager_stock_issues_v2') syncRequestsFromKitchen();
    };
    window.addEventListener('lunar-kitchen-stock-requests-updated', syncRequestsFromKitchen);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('lunar-kitchen-stock-requests-updated', syncRequestsFromKitchen);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const syncFromKitchen = () => {
      try {
        const saved = localStorage.getItem('lunar_manager_stock_items_v2');
        const reported = JSON.parse(localStorage.getItem('lunar_kitchen_reported_issues_v1') || '[]');
        setInventoryItems((prev) => {
          const baseRaw = saved ? (JSON.parse(saved) || prev) : prev;
          const reportedList = Array.isArray(reported) ? reported : [];
          const reportedById = new Map(reportedList.filter((iss) => iss?.id).map((iss) => [iss.id, iss]));
          const base = baseRaw.map((item) => {
            if (!item?.createdAt && item?.reportedIssueId && reportedById.has(item.reportedIssueId)) {
              const matched = reportedById.get(item.reportedIssueId);
              return matched?.createdAt ? { ...item, createdAt: matched.createdAt } : item;
            }
            return item;
          });
          if (!reportedList.length) return base;
          const existingIds = new Set(base.map((item) => item.reportedIssueId).filter(Boolean));
          const missingRows = reportedList
            .filter((iss) => iss?.id && !existingIds.has(iss.id))
            .map((iss) => ({
              id: `ING-${iss.id}`,
              name: iss.ingredient || 'Custom Ingredient',
              category: 'Other',
              availableQty: parseFloat(iss.currentStock) || 0,
              minStock: parseFloat(iss.requiredQty) || 0,
              unit: 'Kg',
              issueType: iss.issueType || 'Other',
              issueStatus: iss.status || 'Pending',
              createdAt: iss.createdAt || new Date().toISOString(),
              description: iss.notes || '',
              image: iss.image || '',
              reportedIssueId: iss.id,
            }));
          return missingRows.length ? [...missingRows, ...base] : base;
        });
      } catch {
        // ignore storage errors
      }
    };
    syncFromKitchen();
    const intervalId = window.setInterval(syncFromKitchen, 2000);
    const onStorage = (e) => {
      if (!e.key || e.key === 'lunar_manager_stock_items_v2' || e.key === 'lunar_kitchen_reported_issues_v1') syncFromKitchen();
    };
    window.addEventListener('lunar-kitchen-stock-issues-updated', syncFromKitchen);
    window.addEventListener('storage', onStorage);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('lunar-kitchen-stock-issues-updated', syncFromKitchen);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleResolveIngredient = (ingredientId) => {
    const targetItem = inventoryItems.find((item) => item.id === ingredientId);
    const updatedInventory = inventoryItems.map((item) =>
      item.id === ingredientId
        ? {
            ...item,
            issueType: item.issueType || (STOCK_ISSUE_STATUS_OPTIONS.includes(item.issueStatus) ? item.issueStatus : ''),
            issueStatus: 'Resolved',
            status: 'Resolved',
          }
        : item
    );
    setInventoryItems(updatedInventory);
    setViewingIngredient((prev) =>
      prev && prev.id === ingredientId ? { ...prev, issueStatus: 'Resolved', status: 'Resolved' } : prev
    );
    try {
      localStorage.setItem('lunar_manager_stock_items_v2', JSON.stringify(updatedInventory));
      const savedIssues = JSON.parse(localStorage.getItem('lunar_kitchen_reported_issues_v1') || '[]');
      if (Array.isArray(savedIssues) && targetItem) {
        const targetName = String(targetItem.name || '').trim().toLowerCase();
        const updatedIssues = savedIssues.map((iss) => {
          const matches = targetItem.reportedIssueId
            ? iss.id === targetItem.reportedIssueId
            : String(iss.ingredient || '').trim().toLowerCase() === targetName;
          return matches ? { ...iss, status: 'Resolved' } : iss;
        });
        localStorage.setItem('lunar_kitchen_reported_issues_v1', JSON.stringify(updatedIssues));
        window.dispatchEvent(new Event('lunar-manager-stock-resolved'));
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleRemoveIngredientRequest = (ingredientId) => {
    const targetItem = inventoryItems.find((item) => item.id === ingredientId);
    if (!targetItem?.reportedIssueId) return;
    if (!window.confirm(`Remove the stock issue request for ${targetItem.name}?`)) return;

    const updatedInventory = inventoryItems.filter((item) => item.id !== ingredientId);
    setInventoryItems(updatedInventory);
    setCurrentPage(1);
    setViewingIngredient((prev) => (prev?.id === ingredientId ? null : prev));
    try {
      localStorage.setItem('lunar_manager_stock_items_v2', JSON.stringify(updatedInventory));
      const savedIssues = JSON.parse(localStorage.getItem('lunar_kitchen_reported_issues_v1') || '[]');
      if (Array.isArray(savedIssues)) {
        const updatedIssues = savedIssues.filter((issue) => issue.id !== targetItem.reportedIssueId);
        localStorage.setItem('lunar_kitchen_reported_issues_v1', JSON.stringify(updatedIssues));
      }
      window.dispatchEvent(new Event('lunar-kitchen-stock-issues-updated'));
    } catch {
      // ignore storage errors
    }
  };

  const handleConfirmRestock = (e) => {
    e.preventDefault();
    if (!restockingItem) return;
    const delta = parseFloat(restockAmount);
    if (Number.isNaN(delta) || delta <= 0) return;

    setInventoryItems((prev) =>
      prev.map((item) =>
        item.id === restockingItem.id
          ? { ...item, availableQty: Number((item.availableQty + delta).toFixed(1)) }
          : item
      )
    );
    setRestockingItem(null);
  };

  const handleCreateIssue = (e) => {
    e.preventDefault();
    if (!issueForm.ingredient.trim()) return;
    const nextNum = stockIssues.length + 1;
    const newIssue = {
      id: `ISS-${String(nextNum).padStart(3, '0')}`,
      ingredient: issueForm.ingredient.trim(),
      requiredQty: issueForm.requiredQty.trim() || '5.0 Kg',
      currentStock: issueForm.currentStock.trim() || '0.0 Kg',
      priority: issueForm.priority,
      requestedBy: issueForm.requestedBy.trim() || 'Manager',
      department: issueForm.department.trim() || 'Main Kitchen',
      status: 'Pending',
      time: 'Just now',
      createdAt: new Date().toISOString(),
      notes: issueForm.notes.trim() || 'Reported from Manager Portal.'
    };
    setStockIssues((prev) => [newIssue, ...prev]);
    setReportModalOpen(false);
    setIssueForm({
      ingredient: '',
      requiredQty: '',
      currentStock: '',
      priority: 'High',
      department: 'Main Kitchen',
      requestedBy: 'Kitchen Supervisor',
      notes: ''
    });
    setViewMode('issues');
    setCurrentPage(1);
  };

  const getPriorityBadge = (priority) => {
    if (priority === 'Urgent') return 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
    if (priority === 'High') return 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]';
    if (priority === 'Medium') return 'bg-[#EFF6FF] text-[#2563EB] border-[#DBEAFE]';
    return 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]';
  };

  const getIssueStatusBadge = (status) => {
    if (status === 'Resolved') return 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';
    if (status === 'Processing') return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
    if (status === 'Under Review') return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
    return 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
  };

  const getStockStatusBadge = (status) => {
    if (status === 'Resolved') return 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';
    if (status === 'Quality Issue') return 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
    if (status === 'Expired / Spoilage') return 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]';
    if (status === 'Shortage / Missing') return 'bg-[#FDF2F4] text-[#8B1E3F] border-[#F5D8DE]';
    if (status === 'Damaged Packaging') return 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]';
    return 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]';
  };

  return (
    <div className="space-y-6 font-['Hanken_Grotesk'] font-hanken animate-in fade-in duration-200">
      {/* Header */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#33151C] tracking-tight leading-snug">
            Stock &amp; Issues
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#7A6E71] mt-1">
            Monitor ingredient inventory levels, approve replenishment, and resolve kitchen stock issues.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-[#EFE6DE] p-4 shadow-2xs flex items-center gap-3.5"
            >
              <div
                className={`w-10 h-10 rounded-full ${card.bg} ${card.text} border ${card.border} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-5 h-5 stroke-[2]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#7A6E71] leading-none truncate">
                  {card.label}
                </p>
                <h3 className="text-xl font-bold text-[#2D151E] mt-1.5 leading-tight tracking-tight truncate">
                  {card.value}
                </h3>
                <p className="text-[10px] font-semibold text-[#6C5A59] mt-0.5 truncate">
                  {card.hint}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Unified Card: Sub-tab Switcher + Search + Filters + Table */}
      <div className="bg-white rounded-2xl border border-[#EFE6DE] shadow-2xs overflow-visible">
        <div className="p-5 pb-4 space-y-3.5">
          {/* Sub-view Toggle Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 rounded-full bg-[#FAF4F0] border border-[#EFE6DE]">
              <button
                type="button"
                onClick={() => {
                  setViewMode('stock');
                  setSortConfig({ key: null, direction: 'asc' });
                  setOpenDropdown(null);
                  setCurrentPage(1);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'stock'
                    ? 'bg-[#5B1123] text-white shadow-2xs'
                    : 'text-[#6C5A59] hover:text-[#33151C]'
                }`}
              >
                Ingredient Stock ({inventoryItems.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('issues');
                  setSortConfig({ key: null, direction: 'asc' });
                  setOpenDropdown(null);
                  setCurrentPage(1);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'issues'
                    ? 'bg-[#5B1123] text-white shadow-2xs'
                    : 'text-[#6C5A59] hover:text-[#33151C]'
                }`}
              >
                Stock Issues &amp; Requests ({stockIssues.length})
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#A99B9A] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={
                viewMode === 'issues'
                  ? 'Search by issue ID, ingredient, staff name, or department...'
                  : 'Search by ingredient ID, name, or category...'
              }
              className="w-full pl-11 pr-8 py-2.5 rounded-full border border-[#F2D8DE] bg-white text-xs text-[#33151C] placeholder-[#8E7C81] focus:outline-none focus:border-[#5B1123]/40 transition-all font-normal"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filter Dropdowns + Reset */}
          <div ref={filterControlsRef} className="flex flex-wrap lg:flex-nowrap items-center gap-3 justify-between w-full">
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              {viewMode === 'issues' ? (
                <>
                  {/* Priority Filter */}
                  <div className="relative flex-1 min-w-[140px]">
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(openDropdown === 'priority' ? null : 'priority')}
                      className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                        priorityFilter !== 'All'
                          ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                          : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                      }`}
                    >
                      <span className="truncate">{priorityFilter === 'All' ? 'Priority' : priorityFilter}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                    </button>
                    {openDropdown === 'priority' && (
                      <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                        {['All', 'Urgent', 'High', 'Medium', 'Low'].map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => {
                              setPriorityFilter(p);
                              setCurrentPage(1);
                              setOpenDropdown(null);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                          >
                            {p === 'All' ? 'All Priorities' : p}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Issue Status Filter */}
                  <div className="relative flex-1 min-w-[140px]">
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(openDropdown === 'issueStatus' ? null : 'issueStatus')}
                      className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                        issueStatusFilter !== 'All'
                          ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                          : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                      }`}
                    >
                      <span className="truncate">{issueStatusFilter === 'All' ? 'Status' : issueStatusFilter}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                    </button>
                    {openDropdown === 'issueStatus' && (
                      <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                        {['All', 'Pending', 'Processing', 'Under Review', 'Resolved'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setIssueStatusFilter(st);
                              setCurrentPage(1);
                              setOpenDropdown(null);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                          >
                            {st === 'All' ? 'All Statuses' : st}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Category Filter */}
                  <div className="relative flex-1 min-w-[140px]">
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(openDropdown === 'category' ? null : 'category')}
                      className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                        categoryFilter !== 'All'
                          ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                          : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                      }`}
                    >
                      <span className="truncate">{categoryFilter === 'All' ? 'Category' : categoryFilter}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                    </button>
                    {openDropdown === 'category' && (
                      <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] max-h-56 overflow-y-auto bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setCategoryFilter(cat);
                              setCurrentPage(1);
                              setOpenDropdown(null);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                          >
                            {cat === 'All' ? 'All Categories' : cat}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Stock Status Filter */}
                  <div className="relative flex-1 min-w-[140px]">
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(openDropdown === 'stockStatus' ? null : 'stockStatus')}
                      className={`w-full flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none bg-white ${
                        stockStatusFilter !== 'All'
                          ? 'border-[#5B1123] text-[#5B1123] bg-[#FDF2F4]'
                          : 'border-[#F2D8DE] text-[#33151C] hover:border-[#5B1123]/30'
                      }`}
                    >
                      <span className="truncate">{stockStatusFilter === 'All' ? 'Stock Status' : stockStatusFilter}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#8B1E3F] shrink-0 ml-2" />
                    </button>
                    {openDropdown === 'stockStatus' && (
                      <div className="absolute left-0 top-full mt-1.5 w-full min-w-[160px] bg-white border border-[#EFE6DE] rounded-2xl shadow-lg z-30 py-1 text-xs text-[#33151C]">
                        {['All', ...STOCK_ISSUE_STATUS_OPTIONS].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setStockStatusFilter(st);
                              setCurrentPage(1);
                              setOpenDropdown(null);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-[#FDF2F4] hover:text-[#5B1123] font-medium cursor-pointer"
                          >
                            {st === 'All' ? 'All Statuses' : st}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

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

        {/* Data Table */}
        <div className="overflow-x-auto">
          {viewMode === 'issues' ? (
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-[#FAF1F3] border-y border-[#F2E4E7] text-[11px] font-bold text-[#7A5B63] uppercase tracking-wider select-none">
                  <th onClick={() => handleSort('ingredient')} className="py-3.5 px-6 whitespace-nowrap cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <span>INGREDIENT</span>
                      <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4 whitespace-nowrap">REQUIRED QUANTITY</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">CURRENT STOCK</th>
                  <th onClick={() => handleSort('priority')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <span>PRIORITY</span>
                      <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                    </div>
                  </th>
                  <th onClick={() => handleSort('requestedBy')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <span>REQUESTED BY</span>
                      <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                    </div>
                  </th>
                  <th onClick={() => handleSort('status')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <span>STATUS</span>
                      <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                    </div>
                  </th>
                  <th className="py-3.5 px-5 whitespace-nowrap text-center">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
                {displayedRows.length > 0 ? (
                  displayedRows.map((req) => (
                    <tr key={req.id} className="hover:bg-[#FAF4F0]/60 transition-colors">
                      <td className="py-3.5 px-6 font-semibold text-[#2D151E] whitespace-nowrap">
                        {req.ingredient}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#2D151E] whitespace-nowrap">
                        {req.requiredQty}
                      </td>
                      <td className="py-3.5 px-4 text-[#7A6E71] font-medium whitespace-nowrap">
                        {req.currentStock}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getPriorityBadge(req.priority)}`}>
                          {req.priority}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#2D151E] whitespace-nowrap">
                        {req.requestedBy}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getIssueStatusBadge(req.status)}`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap text-center">
                        <button
                          type="button"
                          onClick={() => setViewingIssue(req)}
                          className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] transition-colors cursor-pointer shadow-2xs"
                        >
                          <Eye size={12} className="text-[#8B1E3F]" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-xs text-[#7A6E71]">
                      No stock issues found matching your selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-[#FAF1F3] border-y border-[#F2E4E7] text-[11px] font-bold text-[#7A5B63] uppercase tracking-wider select-none">
                  <th onClick={() => handleSort('name')} className="py-3.5 px-6 whitespace-nowrap cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <span>INGREDIENT NAME</span>
                      <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                    </div>
                  </th>
                  <th onClick={() => handleSort('category')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <span>CATEGORY</span>
                      <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                    </div>
                  </th>
                  <th onClick={() => handleSort('availableQty')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <span>AVAILABLE QUANTITY</span>
                      <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-center">REQUIRED QUANTITY</th>
                  <th onClick={() => handleSort('issueType')} className="py-3.5 px-4 whitespace-nowrap cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <span>ISSUE TYPE</span>
                      <ArrowUpDown size={12} className="text-[#8B1E3F] shrink-0" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4 whitespace-nowrap">STATUS</th>
                  <th className="py-3.5 px-6 whitespace-nowrap text-center">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE6DE]/60 text-xs">
                {displayedRows.length > 0 ? (
                  displayedRows.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAF4F0]/60 transition-colors">
                      <td className="py-3.5 px-6 font-semibold text-[#2D151E] whitespace-nowrap">{item.name}</td>
                      <td className="py-3.5 px-4 text-[#7A6E71] font-medium whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#2D151E] whitespace-nowrap text-center">
                        {item.availableQty.toFixed(1)}
                      </td>
                      <td className="py-3.5 px-4 text-[#7A6E71] font-medium whitespace-nowrap text-center">
                        {item.minStock.toFixed(1)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {(() => {
                          const displayIssueType = item.issueType;
                          return displayIssueType ? (
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getStockStatusBadge(displayIssueType)}`}>
                              {displayIssueType}
                            </span>
                          ) : (
                            <span className="text-[#7A6E71] font-medium">—</span>
                          );
                        })()}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {(() => {
                          const currentStatus = getRequestStatus(item);
                          return (
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getIssueStatusBadge(currentStatus)}`}>
                              {currentStatus}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap text-center">
                        <div className="inline-flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingIngredient({ ...item, status: getRequestStatus(item) })}
                            className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full border border-[#F2D8DE] bg-white text-xs font-semibold text-[#5B1123] hover:bg-[#FDF2F4] transition-colors cursor-pointer shadow-2xs"
                          >
                            <Eye size={12} className="text-[#8B1E3F]" />
                            <span>View</span>
                          </button>
                          {item.reportedIssueId && (
                            <button
                              type="button"
                              onClick={() => handleRemoveIngredientRequest(item.id)}
                              title={`Remove ${item.name} request`}
                              aria-label={`Remove ${item.name} request`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#FECACA] bg-white text-[10px] font-semibold text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            >
                              <Trash2 size={12} />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-xs text-[#7A6E71]">
                      No ingredients found matching your selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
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

      {/* View Issue Modal */}
      {viewingIssue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#5B1123] text-white font-bold flex items-center justify-center text-xs">
                  {viewingIssue.id}
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#33151C]">{viewingIssue.ingredient}</h3>
                  <p className="text-[11px] text-[#7A6E71]">{viewingIssue.department} • {viewingIssue.time}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingIssue(null)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <span className="text-[#7A6E71]">Reported By</span>
                <span className="font-semibold text-[#33151C]">{viewingIssue.requestedBy}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <span className="text-[#7A6E71]">Required / Current Stock</span>
                <span className="font-semibold text-[#33151C]">
                  {viewingIssue.requiredQty} / {viewingIssue.currentStock}
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE]">
                <span className="text-[#7A6E71]">Priority</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getPriorityBadge(viewingIssue.priority)}`}>
                  {viewingIssue.priority}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE] space-y-1">
                <span className="text-[#7A6E71] block">Notes</span>
                <p className="font-medium text-[#33151C]">{viewingIssue.notes}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF4F0] border border-[#EFE6DE] flex items-center justify-between gap-2">
                <span className="text-[#7A6E71]">Update Status</span>
                <select
                  value={viewingIssue.status}
                  onChange={(e) => handleUpdateIssueStatus(viewingIssue.id, e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-[#EFE6DE] bg-white text-xs font-semibold text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                >
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setViewingIssue(null)}
                className="px-5 py-2 rounded-xl bg-[#5B1123] text-white font-semibold text-xs hover:bg-[#73162C] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Ingredient Details Modal */}
      {viewingIngredient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <div>
                <h3 className="font-bold text-base text-[#33151C]">{viewingIngredient.name}</h3>
                <p className="text-[11px] text-[#7A6E71]">
                  {viewingIngredient.id} • {viewingIngredient.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingIngredient(null)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#EFE6DE]/60">
                <span className="text-[#7A6E71]">Category</span>
                <span className="font-semibold text-[#33151C]">{viewingIngredient.category}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#EFE6DE]/60">
                <span className="text-[#7A6E71]">Available Quantity</span>
                <span className="font-semibold text-[#33151C]">
                  {viewingIngredient.availableQty.toFixed(1)} {viewingIngredient.unit}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#EFE6DE]/60">
                <span className="text-[#7A6E71]">Required Quantity</span>
                <span className="font-semibold text-[#5B1123]">
                  {viewingIngredient.minStock.toFixed(1)} {viewingIngredient.unit}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F1E4E3]">
                <span className="text-[#7A6E71]">Stock Status</span>
                <span className={`inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold border ${getIssueStatusBadge(getRequestStatus(viewingIngredient))}`}>
                  {getRequestStatus(viewingIngredient)}
                </span>
              </div>
              {(() => {
                let matchedIssue = null;
                try {
                  const saved = JSON.parse(localStorage.getItem('lunar_kitchen_reported_issues_v1') || '[]');
                  if (Array.isArray(saved)) {
                    matchedIssue = saved.find(
                      (iss) => String(iss?.ingredient || '').trim().toLowerCase() === String(viewingIngredient.name || '').trim().toLowerCase()
                    );
                  }
                } catch {
                  matchedIssue = null;
                }
                const desc = viewingIngredient.description || viewingIngredient.notes || matchedIssue?.notes || '—';
                const imgUrl = viewingIngredient.image || matchedIssue?.image || '';
                return (
                  <>
                    <div className="flex justify-between gap-4 py-1.5 border-b border-[#F1E4E3]">
                      <span className="text-[#7A6E71] shrink-0">Description</span>
                      <span className="font-medium text-[#5B1123] text-right">{desc}</span>
                    </div>
                    <div className="flex justify-between gap-4 py-1.5">
                      <span className="text-[#7A6E71] shrink-0">Image</span>
                      {imgUrl ? (
                        <a
                          href={imgUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => {
                            if (String(imgUrl).startsWith('data:')) {
                              e.preventDefault();
                              const win = window.open('', '_blank');
                              if (win) {
                                win.document.write(`<html><body style="margin:0;display:flex;align-items:center;justify-content:center;background:#111;"><img src="${imgUrl}" style="max-width:100%;max-height:100vh;" /></body></html>`);
                                win.document.close();
                              }
                            }
                          }}
                          className="max-w-[220px] truncate font-semibold text-[#5B1123] underline cursor-pointer text-right"
                        >
                          {imgUrl}
                        </a>
                      ) : (
                        <span className="text-[#9E8B8F]">No image uploaded</span>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              {getRequestStatus(viewingIngredient) !== 'Resolved' && (
                <button
                  type="button"
                  onClick={() => handleResolveIngredient(viewingIngredient.id)}
                  className="px-4 py-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 size={13} />
                  <span>Resolve</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewingIngredient(null)}
                className="px-4 py-2 rounded-xl bg-[#5B1123] text-white text-xs font-semibold hover:bg-[#73162C] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restock Ingredient Modal */}
      {restockingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <div>
                <h3 className="font-bold text-base text-[#33151C]">Restock {restockingItem.name}</h3>
                <p className="text-[11px] text-[#7A6E71]">
                  Current: {restockingItem.availableQty.toFixed(1)} {restockingItem.unit} • Min: {restockingItem.minStock.toFixed(1)} {restockingItem.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRestockingItem(null)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmRestock} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">
                  Add Quantity ({restockingItem.unit})
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  required
                  value={restockAmount}
                  onChange={(e) => setRestockAmount(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#EFE6DE] text-xs font-semibold text-[#33151C] focus:outline-none focus:border-[#5B1123]"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRestockingItem(null)}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] text-xs font-semibold text-[#7A6E71] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#5B1123] text-white text-xs font-semibold hover:bg-[#73162C] cursor-pointer"
                >
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report New Stock Issue Modal */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#EFE6DE] p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6DE]">
              <div>
                <h3 className="font-bold text-base text-[#33151C]">Report Stock / Quality Issue</h3>
                <p className="text-[11px] text-[#7A6E71]">Log shortage, spoilage, or urgent kitchen supply request.</p>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FAF4F0] text-gray-500 hover:text-black flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateIssue} className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase text-[#7A6E71] block mb-1">Ingredient Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mozzarella Cheese"
                  value={issueForm.ingredient}
                  onChange={(e) => setIssueForm({ ...issueForm, ingredient: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#EFE6DE] font-semibold focus:outline-none focus:border-[#5B1123]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#7A6E71] block mb-1">Required Qty</label>
                  <input
                    type="text"
                    placeholder="e.g. 10.0 Kg"
                    value={issueForm.requiredQty}
                    onChange={(e) => setIssueForm({ ...issueForm, requiredQty: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE6DE] font-semibold focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#7A6E71] block mb-1">Current Stock</label>
                  <input
                    type="text"
                    placeholder="e.g. 1.0 Kg"
                    value={issueForm.currentStock}
                    onChange={(e) => setIssueForm({ ...issueForm, currentStock: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE6DE] font-semibold focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#7A6E71] block mb-1">Priority</label>
                  <select
                    value={issueForm.priority}
                    onChange={(e) => setIssueForm({ ...issueForm, priority: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE6DE] font-semibold focus:outline-none focus:border-[#5B1123]"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#7A6E71] block mb-1">Station / Dept</label>
                  <input
                    type="text"
                    value={issueForm.department}
                    onChange={(e) => setIssueForm({ ...issueForm, department: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE6DE] font-semibold focus:outline-none focus:border-[#5B1123]"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-[#7A6E71] block mb-1">Issue Details</label>
                <textarea
                  rows={2}
                  placeholder="Describe quality or shortage concern..."
                  value={issueForm.notes}
                  onChange={(e) => setIssueForm({ ...issueForm, notes: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#EFE6DE] font-medium focus:outline-none focus:border-[#5B1123]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EFE6DE] font-semibold text-[#7A6E71] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#5B1123] text-white font-semibold hover:bg-[#73162C] cursor-pointer"
                >
                  Submit Issue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerStockIssuesTab;

