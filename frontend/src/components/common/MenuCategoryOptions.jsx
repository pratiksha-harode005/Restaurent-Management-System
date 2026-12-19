import React from 'react';
import {
  LayoutGrid,
  Utensils,
  Leaf,
  Wine,
  Pizza,
  Flame,
  Fish,
  Soup,
  Cake,
  Boxes,
  BadgePercent
} from 'lucide-react';

/** Exact 11 menu category options with icons matching the Menu Category pill bar. */
export const MENU_CATEGORY_OPTIONS = [
  { id: 'All', label: 'All', icon: LayoutGrid },
  { id: 'Main Course', label: 'Main Course', icon: Utensils },
  { id: 'Vegetarian', label: 'Vegetarian', icon: Leaf },
  { id: 'Beverages', label: 'Beverages', icon: Wine },
  { id: 'Italian', label: 'Italian', icon: Pizza },
  { id: 'American', label: 'American', icon: Flame },
  { id: 'Japanese', label: 'Japanese', icon: Fish },
  { id: 'Chinese', label: 'Chinese', icon: Soup },
  { id: 'Desserts', label: 'Desserts', icon: Cake },
  { id: 'Combo', label: 'Combo', icon: Boxes },
  { id: 'Promo', label: 'Promo', icon: BadgePercent }
];

export const getMenuCategoryOption = (id) =>
  MENU_CATEGORY_OPTIONS.find((opt) => opt.id === id) || null;

/** Dropdown menu listing all 11 icon-badged category pills. */
export const MenuCategoryDropdownList = ({
  value,
  onSelect,
  allLabel = 'All',
  alignClass = 'left-0',
  options = MENU_CATEGORY_OPTIONS
}) => (
  <div
    className={`absolute ${alignClass} top-full mt-1.5 w-56 max-w-[calc(100vw-2rem)] bg-white border border-[#EFE6DE] rounded-2xl shadow-xl z-30 p-2 space-y-1 max-h-72 overflow-y-auto text-xs animate-in fade-in duration-100`}
  >
    {options.map((cat) => {
      const IconComp = cat.icon || Utensils;
      const isActive = value === cat.id;
      const displayLabel = cat.id === 'All' ? allLabel : cat.label;

      return (
        <button
          key={cat.id}
          type="button"
          onClick={() => onSelect(cat.id)}
          className={`w-full flex items-center gap-2.5 px-3.5 py-2 rounded-full text-left font-medium transition-all cursor-pointer ${
            isActive
              ? 'bg-[#5B1A28] text-white shadow-xs font-semibold'
              : 'bg-[#FAF3EB]/70 hover:bg-[#F0E4D5] text-[#4C1824] border border-[#E8DACB]/70'
          }`}
        >
          <IconComp className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#5B1A28]'}`} />
          <span className="truncate">{displayLabel}</span>
        </button>
      );
    })}
  </div>
);

export default MenuCategoryDropdownList;

