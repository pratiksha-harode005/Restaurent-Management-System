import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

export const RESERVATION_SERVICE_OPTIONS = [
  'Buffet Dining',
  'Breakfast Service',
  'Lunch Service',
  'Dinner Service',
  'Brunch Service',
  'Private Dining',
  'Candlelight Dinner',
  'Anniversary Celebration',
  'Birthday Celebration',
  'Live Cooking'
];

export const ServiceDropdown = ({
  value = 'Dinner Service',
  onChange,
  variant = 'admin',
  className = ''
}) => {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState({});
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const selectedValue = RESERVATION_SERVICE_OPTIONS.includes(value)
    ? value
    : RESERVATION_SERVICE_OPTIONS[3];

  const updateMenuPosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, 200);
    const estimatedHeight = 280;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpwards = spaceBelow < estimatedHeight && rect.top > spaceBelow;

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - menuWidth - 12);
    }

    setMenuStyle({
      position: 'fixed',
      left: `${left}px`,
      width: `${menuWidth}px`,
      ...(openUpwards
        ? { bottom: `${window.innerHeight - rect.top + 6}px` }
        : { top: `${rect.bottom + 6}px` }),
      zIndex: 9999
    });
  };

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();

    const handleClickOutside = (event) => {
      if (
        buttonRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleScrollOrResize = (event) => {
      if (menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const isReception = variant === 'reception';
  const buttonClasses = isReception
    ? 'inline-flex items-center justify-between gap-1.5 min-w-[152px] max-w-[185px] px-2.5 py-1 rounded-full border border-[#FAE0E1] bg-white hover:border-[#AC1F3D] hover:bg-[#FAF0F2] text-[#2D2528] text-[11px] font-semibold transition-colors cursor-pointer shadow-2xs'
    : 'inline-flex items-center justify-between gap-1.5 min-w-[162px] max-w-[195px] px-3 py-1 rounded-full border border-[#F2D8DE] bg-white hover:border-[#5B1123]/40 hover:bg-[#FDF2F4] text-[#33151C] text-xs font-semibold transition-colors cursor-pointer shadow-2xs';

  const activeItemClasses = isReception
    ? 'bg-[#FAE0E1]/40 text-[#8F1533] font-bold'
    : 'bg-[#FDF2F4] text-[#5B1123] font-bold';

  const hoverItemClasses = isReception
    ? 'hover:bg-[#FAE0E1]/25 hover:text-[#8F1533]'
    : 'hover:bg-[#FDF2F4] hover:text-[#5B1123]';

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={`${buttonClasses} ${className}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={selectedValue}
      >
        <span className="truncate">{selectedValue}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 transition-transform duration-150 ${
            isReception ? 'text-[#AC1F3D]' : 'text-[#8B1E3F]'
          } ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            role="listbox"
            className="bg-white border border-[#EFE6DE] rounded-2xl shadow-xl py-1.5 max-h-64 overflow-y-auto text-xs text-[#33151C]"
          >
            {RESERVATION_SERVICE_OPTIONS.map((option) => {
              const isSelected = option === selectedValue;
              return (
                <button
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onChange) onChange(option);
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 font-medium transition-colors cursor-pointer ${
                    isSelected ? activeItemClasses : `text-[#33151C] ${hoverItemClasses}`
                  }`}
                >
                  <span className="truncate">{option}</span>
                  {isSelected && (
                    <Check
                      size={13}
                      className={isReception ? 'text-[#8F1533] shrink-0' : 'text-[#5B1123] shrink-0'}
                    />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};

export default ServiceDropdown;

