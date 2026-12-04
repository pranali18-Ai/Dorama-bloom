import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  label?: string;
  id?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search dramas, actors, countries, or tropes...',
  label = 'Search Asian dramas',
  id = 'drama-search-input',
}: SearchBarProps) {
  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSubmit?.();
  };

  return (
    <form onSubmit={handleFormSubmit} role="search" className="w-full">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative flex items-center">
        <Search
          aria-hidden="true"
          className="w-[18px] h-[18px] text-[#9E486E] absolute left-4 pointer-events-none"
        />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-12 pl-11 pr-11 rounded-2xl bg-white border border-[#E8A6BF]/45 text-sm text-[#493C43] placeholder:text-[#8E7B85] bloom-shadow focus:border-[#C66F95] focus:ring-2 focus:ring-[#E8A6BF]/35 focus:outline-none transition-all duration-150"
        />
        {value.trim().length > 0 && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search query"
            className="absolute right-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#76656E] hover:text-[#493C43] hover:bg-[#FFF9F6] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </form>
  );
}
