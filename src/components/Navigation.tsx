import React from 'react';
import { Bookmark, Compass, Home, Sparkles, User } from 'lucide-react';
import { AppTab } from '../types/drama';
import { BlossomEmblem } from './BloomMotifs';

interface NavigationProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onQuickExplore: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'mylist', label: 'My List', icon: Bookmark },
  { id: 'journey', label: 'Journey', icon: Sparkles },
  { id: 'profile', label: 'Profile', icon: User },
];

/**
 * Responsive navigation:
 * - Desktop (lg+): Clean 3-zone Top Bar Contract (Brand — 5 concise text links — 1 primary CTA).
 * - Mobile/Tablet (<lg): Ergonomic 5-tab fixed bottom bar within 15% sticky height cap.
 */
export function Navigation({ activeTab, onSelectTab, onQuickExplore }: NavigationProps) {
  return (
    <>
      {/* Desktop Top Navigation Bar */}
      <header className="hidden lg:block sticky top-0 z-40 bg-[#FFF9F6]/92 backdrop-blur-md border-b border-[#E8A6BF]/30">
        <div className="max-w-7xl mx-auto px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 rounded-lg"
            aria-label="Dorama Bloom Home"
          >
            <BlossomEmblem className="w-6 h-6 transition-transform duration-200 group-hover:scale-105" />
            <span className="font-display text-xl font-semibold tracking-tight text-[#493C43]">
              Dorama Bloom
            </span>
          </button>

          {/* Zone 2: 5 clean single-line text links */}
          <nav aria-label="Primary navigation" className="flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'text-[#9E486E]'
                      : 'text-[#76656E] hover:text-[#493C43]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#C66F95]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onQuickExplore}
              className="px-4 py-2 rounded-full bg-[#9E486E] text-white text-sm font-medium whitespace-nowrap shrink-0 hover:bg-[#863B5C] active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              Find by Mood
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Fixed 5-Tab Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E8A6BF]/35 shadow-[0_-6px_24px_-12px_rgba(73,60,67,0.12)]"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-xl mx-auto px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors duration-150 cursor-pointer ${
                  isActive ? 'text-[#9E486E]' : 'text-[#76656E] hover:text-[#493C43]'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-9 h-7 rounded-full transition-colors duration-150 ${
                    isActive ? 'bg-[#F7E1EA]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
