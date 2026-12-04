import React, { useMemo, useState } from 'react';
import { FolderPlus, Heart, Plus, Trash2, X } from 'lucide-react';
import { CustomList, Drama, UserDramaEntry, WatchStatus } from '../types/drama';
import { DramaCard } from '../components/DramaCard';
import { EmptyState } from '../components/StateViews';

type MyListSection = WatchStatus | 'favourites' | 'custom_lists';

interface MyListScreenProps {
  dramas: Drama[];
  entries: Record<string, UserDramaEntry>;
  customLists: CustomList[];
  onSelectDrama: (dramaId: string) => void;
  onToggleFavourite: (dramaId: string) => void;
  onIncrementEpisode: (dramaId: string) => void;
  onSetStatus: (dramaId: string, status: WatchStatus | undefined) => void;
  onCreateCustomList: (name: string, description: string) => void;
  onDeleteCustomList: (listId: string) => void;
  onRemoveFromCustomList: (listId: string, dramaId: string) => void;
  onOpenExplore: () => void;
}

const TABS: { id: MyListSection; label: string }[] = [
  { id: 'watching', label: 'Currently Watching' },
  { id: 'want_to_watch', label: 'Want to Watch' },
  { id: 'completed', label: 'Completed' },
  { id: 'dropped', label: 'Dropped' },
  { id: 'favourites', label: 'Favourites' },
  { id: 'custom_lists', label: 'Custom Lists' },
];

export function MyListScreen({
  dramas,
  entries,
  customLists,
  onSelectDrama,
  onToggleFavourite,
  onIncrementEpisode,
  onSetStatus,
  onCreateCustomList,
  onDeleteCustomList,
  onRemoveFromCustomList,
  onOpenExplore,
}: MyListScreenProps) {
  const [activeSection, setActiveSection] = useState<MyListSection>('watching');
  const [selectedCustomListId, setSelectedCustomListId] = useState<string | null>(
    customLists[0]?.id ?? null
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [listName, setListName] = useState('');
  const [listDesc, setListDesc] = useState('');
  const [formError, setFormError] = useState('');

  const dramaById = useMemo(() => new Map(dramas.map((d) => [d.id, d])), [dramas]);

  const counts = useMemo(() => {
    const map: Record<MyListSection, number> = {
      watching: 0,
      want_to_watch: 0,
      completed: 0,
      dropped: 0,
      favourites: 0,
      custom_lists: customLists.length,
    };
    for (const entry of Object.values(entries)) {
      if (entry.status) {
        map[entry.status] += 1;
      }
      if (entry.isFavourite) {
        map.favourites += 1;
      }
    }
    return map;
  }, [entries, customLists]);

  const displayedDramas = useMemo(() => {
    if (activeSection === 'custom_lists') return [];
    if (activeSection === 'favourites') {
      return dramas.filter((d) => entries[d.id]?.isFavourite);
    }
    return dramas.filter((d) => entries[d.id]?.status === activeSection);
  }, [dramas, entries, activeSection]);

  const activeCustomList = useMemo(() => {
    if (customLists.length === 0) return null;
    return customLists.find((l) => l.id === selectedCustomListId) ?? customLists[0];
  }, [customLists, selectedCustomListId]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = listName.trim();
    if (!trimmedName) {
      setFormError('Please enter a name for your custom list.');
      return;
    }
    onCreateCustomList(
      trimmedName,
      listDesc.trim() || 'A hand-picked collection of favourite Asian dramas.'
    );
    setListName('');
    setListDesc('');
    setFormError('');
    setShowCreateForm(false);
    setActiveSection('custom_lists');
  };

  return (
    <div className="space-y-8 pb-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#9E486E]">Personal Watchlist</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#493C43] tracking-tight">
            My List
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm((prev) => !prev);
            setActiveSection('custom_lists');
          }}
          className="min-h-[44px] px-4 py-2 rounded-full bg-[#9E486E] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#863B5C] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <FolderPlus className="w-4 h-4" aria-hidden="true" />
          New Custom List
        </button>
      </section>

      {/* Tracking Category Tabs */}
      <div
        role="tablist"
        aria-label="Watchlist categories"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {TABS.map((tab) => {
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveSection(tab.id)}
              className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                isActive
                  ? 'bg-[#9E486E] text-white border-[#9E486E] shadow-sm'
                  : 'bg-white text-[#493C43] border-[#E8A6BF]/45 hover:border-[#C66F95]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`ml-1.5 tabular-nums ${
                  isActive ? 'text-white/85' : 'text-[#76656E]'
                }`}
              >
                {counts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Create Custom List Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          aria-label="Create a custom drama list"
          className="rounded-3xl bg-white border border-[#E8A6BF]/50 p-6 bloom-shadow space-y-4 max-w-2xl"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#493C43]">
              Create Custom List
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              aria-label="Close create list form"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#76656E] hover:bg-[#FFF9F6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="custom-list-name" className="block text-xs font-medium text-[#493C43] mb-1">
                List Name
              </label>
              <input
                id="custom-list-name"
                type="text"
                value={listName}
                onChange={(e) => {
                  setListName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="e.g., Autumn Cozy K-Dramas"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FFF9F6] border border-[#E8A6BF]/45 text-sm text-[#493C43] placeholder:text-[#8E7B85] focus:border-[#C66F95] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="custom-list-desc" className="block text-xs font-medium text-[#493C43] mb-1">
                Short Description (optional)
              </label>
              <input
                id="custom-list-desc"
                type="text"
                value={listDesc}
                onChange={(e) => setListDesc(e.target.value)}
                placeholder="What mood or theme connects these dramas?"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FFF9F6] border border-[#E8A6BF]/45 text-sm text-[#493C43] placeholder:text-[#8E7B85] focus:border-[#C66F95] focus:outline-none"
              />
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-[#9E486E]">
                {formError}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-full bg-[#9E486E] text-white text-sm font-medium hover:bg-[#863B5C] transition-colors cursor-pointer"
            >
              Save List
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="min-h-[44px] px-4 py-2 rounded-full bg-[#FFF9F6] border border-[#E8A6BF]/45 text-sm font-medium text-[#493C43] hover:border-[#C66F95] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Content View: Standard Status / Favourites */}
      {activeSection !== 'custom_lists' ? (
        displayedDramas.length === 0 ? (
          <EmptyState
            title={`No dramas in ${TABS.find((t) => t.id === activeSection)?.label}`}
            description="Browse the Explore board to discover Korean, Chinese, Japanese, Thai, and more Asian dramas to add here."
            actionLabel="Explore Dramas"
            onAction={onOpenExplore}
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
            {displayedDramas.map((drama) => (
              <div key={drama.id} className="flex flex-col gap-2">
                <DramaCard
                  drama={drama}
                  entry={entries[drama.id]}
                  onSelect={onSelectDrama}
                  onToggleFavourite={onToggleFavourite}
                  onIncrementEpisode={
                    activeSection === 'watching' ? onIncrementEpisode : undefined
                  }
                  showProgress={activeSection === 'watching'}
                />

                {/* Quick status switcher directly under card */}
                <label className="sr-only" htmlFor={`status-select-${drama.id}`}>
                  Change status for {drama.title}
                </label>
                <select
                  id={`status-select-${drama.id}`}
                  value={entries[drama.id]?.status ?? ''}
                  onChange={(e) => {
                    const val = e.target.value as WatchStatus | '';
                    onSetStatus(drama.id, val === '' ? undefined : val);
                  }}
                  className="h-9 px-2.5 rounded-xl bg-white border border-[#E8A6BF]/40 text-xs text-[#493C43] focus:border-[#C66F95] focus:outline-none cursor-pointer"
                >
                  <option value="want_to_watch">Want to Watch</option>
                  <option value="watching">Currently Watching</option>
                  <option value="completed">Completed</option>
                  <option value="dropped">Dropped</option>
                  <option value="">Remove from List</option>
                </select>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Custom Lists View */
        <div className="space-y-6">
          {customLists.length === 0 ? (
            <EmptyState
              title="No custom lists yet"
              description="Curate themed shelves like Rainy Day Comfort, Slow Burn Classics, or Best Historical OSTs."
              actionLabel="Create Your First List"
              onAction={() => setShowCreateForm(true)}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Custom Lists Sidebar */}
              <div className="lg:col-span-4 space-y-3">
                {customLists.map((list) => {
                  const isSelected = activeCustomList?.id === list.id;
                  return (
                    <div
                      key={list.id}
                      className={`rounded-2xl border p-4 transition-all ${
                        isSelected
                          ? 'bg-white border-[#C66F95] bloom-shadow'
                          : 'bg-[#FFF9F6] border-[#E8A6BF]/35 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomListId(list.id)}
                          className="text-left flex-1 cursor-pointer focus-visible:outline-2 rounded"
                        >
                          <h3 className="font-display text-lg font-semibold text-[#493C43]">
                            {list.name}
                          </h3>
                          <p className="text-xs text-[#76656E] mt-1 line-clamp-2">
                            {list.description}
                          </p>
                          <p className="text-xs font-medium text-[#9E486E] mt-2 tabular-nums">
                            {list.dramaIds.length}{' '}
                            {list.dramaIds.length === 1 ? 'drama' : 'dramas'}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomList(list.id)}
                          aria-label={`Delete custom list ${list.name}`}
                          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#76656E] hover:text-[#9E486E] hover:bg-[#F7E1EA]/60 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Active Custom List Dramas */}
              <div className="lg:col-span-8 space-y-5">
                {activeCustomList && (
                  <>
                    <div className="rounded-2xl bg-white border border-[#E8A6BF]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#493C43]">
                          {activeCustomList.name}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">
                          {activeCustomList.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenExplore}
                        className="min-h-[40px] px-4 py-2 rounded-full bg-[#F7E1EA] text-[#9E486E] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#E8A6BF]/50 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Add from Explore
                      </button>
                    </div>

                    {activeCustomList.dramaIds.length === 0 ? (
                      <EmptyState
                        title="This list is empty"
                        description="Open any drama's details page and tap Custom Lists to pin stories into this collection."
                        actionLabel="Browse Dramas"
                        onAction={onOpenExplore}
                      />
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                        {activeCustomList.dramaIds
                          .map((id) => dramaById.get(id))
                          .filter((d): d is Drama => Boolean(d))
                          .map((drama) => (
                            <div key={drama.id} className="space-y-2">
                              <DramaCard
                                drama={drama}
                                entry={entries[drama.id]}
                                onSelect={onSelectDrama}
                                onToggleFavourite={onToggleFavourite}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onRemoveFromCustomList(activeCustomList.id, drama.id)
                                }
                                className="w-full min-h-[36px] rounded-xl text-xs font-medium text-[#76656E] hover:text-[#9E486E] hover:bg-[#F7E1EA]/50 transition-colors cursor-pointer"
                              >
                                Remove from list
                              </button>
                            </div>
                          ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subtle Favourites Summary Banner when on main lists */}
      {activeSection !== 'favourites' && counts.favourites > 0 && (
        <section className="rounded-2xl bg-[#F3EEFA]/65 border border-[#E9E1F5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-white text-[#9E486E] flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-[#E8A6BF]" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#493C43]">
                You have {counts.favourites} saved{' '}
                {counts.favourites === 1 ? 'favourite' : 'favourites'}
              </p>
              <p className="text-xs text-[#76656E]">
                Revisit your all-time comfort watches anytime.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('favourites')}
            className="min-h-[42px] px-4 py-2 rounded-full bg-white border border-[#E8A6BF]/50 text-xs sm:text-sm font-medium text-[#9E486E] hover:border-[#C66F95] cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            View Favourites
          </button>
        </section>
      )}
    </div>
  );
}
