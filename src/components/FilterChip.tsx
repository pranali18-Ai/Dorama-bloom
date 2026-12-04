import React from 'react';

interface FilterChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
  count?: number;
}

/**
 * Interactive filter button (not a static metadata badge).
 * Maintains single-line ergonomics and >=40px comfortable touch height.
 */
export function FilterChip({ label, active, onClick, count }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer border ${
        active
          ? 'bg-[#9E486E] text-white border-[#9E486E] shadow-sm'
          : 'bg-white text-[#493C43] border-[#E8A6BF]/45 hover:border-[#C66F95] hover:bg-[#F7E1EA]/40'
      }`}
    >
      <span>{label}</span>
      {typeof count === 'number' && (
        <>
          {' '}
          <span className={`ml-1.5 tabular-nums ${active ? 'text-white/85' : 'text-[#76656E]'}`}>
            {count}
          </span>
        </>
      )}
    </button>
  );
}
