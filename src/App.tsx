/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SAMPLE_DRAMAS } from './data/sampleDramas';
import {
  AppTab,
  Country,
  Drama,
  ExploreFilters,
  MoodId,
  Trope,
  UserAppState,
  UserProfile,
  WatchStatus,
} from './types/drama';
import {
  loadUserState,
  resetUserState,
  saveUserState,
} from './services/dramaRepository';
import { dedupeDramasByTmdbId, dramaService } from './services/dramaService';
import { computeJourneyStats } from './utils/dramaLogic';
import { Navigation } from './components/Navigation';
import { TmdbAttribution } from './components/TmdbAttribution';
import { HomeScreen } from './screens/HomeScreen';
import { ExploreScreen } from './screens/ExploreScreen';
import { DramaDetailsScreen } from './screens/DramaDetailsScreen';
import { MyListScreen } from './screens/MyListScreen';
import { JourneyScreen } from './screens/JourneyScreen';
import { ProfileScreen } from './screens/ProfileScreen';

const DEFAULT_FILTERS: ExploreFilters = {
  query: '',
  country: 'All',
  genre: 'All',
  yearRange: 'all',
  mood: 'All',
  trope: 'All',
  sortBy: 'popularity.desc',
};

export default function App() {
  const [tmdbConfigured, setTmdbConfigured] = useState(false);
  const [isCheckingTmdb, setIsCheckingTmdb] = useState(true);
  const [useSamplePreview, setUseSamplePreview] = useState(false);

  const [userState, setUserState] = useState<UserAppState>(() => loadUserState());
  const [sessionDramas, setSessionDramas] = useState<Record<string, Drama>>({});

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedDramaId, setSelectedDramaId] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExploreFilters>(DEFAULT_FILTERS);
  const [exploreFocusMoods, setExploreFocusMoods] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const checkTmdbStatus = useCallback(async () => {
    setIsCheckingTmdb(true);
    try {
      const status = await dramaService.checkStatus();
      setTmdbConfigured(status.configured);
      if (status.configured) {
        setUseSamplePreview(false);
      }
    } catch {
      setTmdbConfigured(false);
    } finally {
      setIsCheckingTmdb(false);
    }
  }, []);

  useEffect(() => {
    void checkTmdbStatus();
  }, [checkTmdbStatus]);

  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleRegisterDramas = useCallback((items: Drama[]) => {
    setSessionDramas((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const item of items) {
        if (!next[item.id]) {
          next[item.id] = item;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  // Combined drama registry for resolving tracked items in My List, Journey, and Details.
  // Strictly never mixes sample drama records with live TMDB data once TMDB is connected.
  const knownDramaMap = useMemo(() => {
    const map: Record<string, Drama> = {};
    if (useSamplePreview) {
      for (const s of SAMPLE_DRAMAS) {
        map[s.id] = s;
      }
    }
    if (userState.savedDramas) {
      for (const [id, drama] of Object.entries(userState.savedDramas)) {
        if (!tmdbConfigured || useSamplePreview || drama.dataSource === 'tmdb') {
          map[id] = drama;
        }
      }
    }
    for (const [id, drama] of Object.entries(sessionDramas)) {
      if (!tmdbConfigured || useSamplePreview || drama.dataSource === 'tmdb') {
        map[id] = drama;
      }
    }
    return map;
  }, [tmdbConfigured, useSamplePreview, userState.savedDramas, sessionDramas]);

  const activeEntries = useMemo(() => {
    if (useSamplePreview) return userState.entries;
    const filtered: typeof userState.entries = {};
    for (const [id, entry] of Object.entries(userState.entries)) {
      if (knownDramaMap[id]) {
        filtered[id] = entry;
      }
    }
    return filtered;
  }, [useSamplePreview, userState.entries, knownDramaMap]);

  const allKnownDramas = useMemo(
    () => dedupeDramasByTmdbId(Object.values(knownDramaMap)),
    [knownDramaMap]
  );

  const selectedInitialDrama = selectedDramaId ? knownDramaMap[selectedDramaId] ?? null : null;

  const journeyStats = useMemo(
    () => computeJourneyStats(allKnownDramas, activeEntries, userState.monthlyActivity),
    [allKnownDramas, activeEntries, userState.monthlyActivity]
  );

  const handleSelectTab = (tab: AppTab) => {
    setSelectedDramaId(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDrama = (drama: Drama) => {
    handleRegisterDramas([drama]);
    setSelectedDramaId(drama.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDramaById = (dramaId: string) => {
    setSelectedDramaId(dramaId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const rememberDramaSnapshot = (
    prevSaved: Record<string, Drama> | undefined,
    drama?: Drama
  ): Record<string, Drama> => {
    const base = prevSaved ?? {};
    if (!drama) return base;
    return {
      ...base,
      [drama.id]: drama,
    };
  };

  const handleToggleFavourite = (drama: Drama) => {
    setUserState((prev) => {
      const existing = prev.entries[drama.id];
      const nextFav = !existing?.isFavourite;
      showToast(
        nextFav
          ? `Saved "${drama.title}" to Favourites`
          : `Removed "${drama.title}" from Favourites`
      );
      return {
        ...prev,
        savedDramas: rememberDramaSnapshot(prev.savedDramas, drama),
        entries: {
          ...prev.entries,
          [drama.id]: {
            dramaId: drama.id,
            status: existing?.status,
            isFavourite: nextFav,
            episodesWatched: existing?.episodesWatched ?? 0,
            userRating: existing?.userRating,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleSetStatus = (drama: Drama, status: WatchStatus | undefined) => {
    setUserState((prev) => {
      const existing = prev.entries[drama.id];
      const nextEntries = { ...prev.entries };

      if (!status && !existing?.isFavourite && !existing?.userRating) {
        delete nextEntries[drama.id];
      } else {
        let nextEpisodes = existing?.episodesWatched ?? 0;
        if (status === 'completed' && drama.episodes !== null) {
          nextEpisodes = drama.episodes;
        }
        nextEntries[drama.id] = {
          dramaId: drama.id,
          status,
          isFavourite: existing?.isFavourite ?? false,
          episodesWatched: nextEpisodes,
          userRating: existing?.userRating,
          updatedAt: new Date().toISOString(),
        };
      }

      const labelMap: Record<WatchStatus, string> = {
        want_to_watch: 'Want to Watch',
        watching: 'Currently Watching',
        completed: 'Completed',
        dropped: 'Dropped',
      };

      showToast(
        status
          ? `Moved "${drama.title}" to ${labelMap[status]}`
          : `Removed "${drama.title}" from watchlist`
      );

      return {
        ...prev,
        savedDramas: rememberDramaSnapshot(prev.savedDramas, drama),
        entries: nextEntries,
      };
    });
  };

  const handleSetEpisodes = (drama: Drama, episodesWatched: number) => {
    const maxEp = drama.episodes;
    const clamped =
      maxEp !== null ? Math.max(0, Math.min(maxEp, episodesWatched)) : Math.max(0, episodesWatched);

    setUserState((prev) => {
      const existing = prev.entries[drama.id];
      let nextStatus: WatchStatus | undefined = existing?.status;
      if (maxEp !== null && clamped >= maxEp) {
        nextStatus = 'completed';
      } else if (
        clamped > 0 &&
        (!nextStatus || nextStatus === 'want_to_watch' || nextStatus === 'completed')
      ) {
        nextStatus = 'watching';
      }

      return {
        ...prev,
        savedDramas: rememberDramaSnapshot(prev.savedDramas, drama),
        entries: {
          ...prev.entries,
          [drama.id]: {
            dramaId: drama.id,
            status: nextStatus,
            isFavourite: existing?.isFavourite ?? false,
            episodesWatched: clamped,
            userRating: existing?.userRating,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });

    if (maxEp !== null && clamped >= maxEp) {
      showToast(`Completed "${drama.title}"!`);
    }
  };

  const handleIncrementEpisode = (drama: Drama) => {
    const existing = userState.entries[drama.id];
    handleSetEpisodes(drama, (existing?.episodesWatched ?? 0) + 1);
  };

  const handleSetUserRating = (drama: Drama, rating: number) => {
    setUserState((prev) => {
      const existing = prev.entries[drama.id];
      return {
        ...prev,
        savedDramas: rememberDramaSnapshot(prev.savedDramas, drama),
        entries: {
          ...prev.entries,
          [drama.id]: {
            dramaId: drama.id,
            status: existing?.status,
            isFavourite: existing?.isFavourite ?? false,
            episodesWatched: existing?.episodesWatched ?? 0,
            userRating: rating,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
    showToast(`Rated "${drama.title}" ${rating}/5 stars`);
  };

  const handleCreateCustomList = (name: string, description: string, initialDrama?: Drama) => {
    const newList = {
      id: `list-${Date.now()}`,
      name,
      description,
      dramaIds: initialDrama ? [initialDrama.id] : [],
      createdAt: new Date().toISOString(),
    };
    setUserState((prev) => ({
      ...prev,
      savedDramas: rememberDramaSnapshot(prev.savedDramas, initialDrama),
      customLists: [newList, ...prev.customLists],
    }));
    showToast(`Created custom list "${name}"`);
  };

  const handleDeleteCustomList = (listId: string) => {
    setUserState((prev) => ({
      ...prev,
      customLists: prev.customLists.filter((l) => l.id !== listId),
    }));
    showToast('Custom list deleted');
  };

  const handleToggleCustomListMembership = (listId: string, drama: Drama) => {
    setUserState((prev) => ({
      ...prev,
      savedDramas: rememberDramaSnapshot(prev.savedDramas, drama),
      customLists: prev.customLists.map((list) => {
        if (list.id !== listId) return list;
        const exists = list.dramaIds.includes(drama.id);
        return {
          ...list,
          dramaIds: exists
            ? list.dramaIds.filter((id) => id !== drama.id)
            : [...list.dramaIds, drama.id],
        };
      }),
    }));
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    setUserState((prev) => ({ ...prev, profile }));
  };

  const handleResetDemoData = () => {
    const fresh = resetUserState();
    setUserState(fresh);
    showToast('Reset local watchlist data');
  };

  const openExploreWith = (
    nextFilters: Partial<ExploreFilters>,
    options?: { focusMoods?: boolean }
  ) => {
    setFilters({ ...DEFAULT_FILTERS, ...nextFilters });
    setExploreFocusMoods(Boolean(options?.focusMoods));
    setSelectedDramaId(null);
    setActiveTab('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FFF9F6] text-[#493C43] flex flex-col">
      <Navigation
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onQuickExplore={() => openExploreWith({}, { focusMoods: true })}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 lg:pb-12">
        {selectedDramaId ? (
          <DramaDetailsScreen
            dramaId={selectedDramaId}
            initialDrama={selectedInitialDrama}
            allKnownDramas={allKnownDramas}
            entry={activeEntries[selectedDramaId]}
            entries={activeEntries}
            customLists={userState.customLists}
            hideSpoilersByDefault={userState.profile.privacy.hideSynopsisSpoilers}
            onBack={() => setSelectedDramaId(null)}
            onSetStatus={handleSetStatus}
            onToggleFavourite={handleToggleFavourite}
            onSetEpisodes={handleSetEpisodes}
            onSetUserRating={handleSetUserRating}
            onToggleCustomListMembership={handleToggleCustomListMembership}
            onCreateCustomList={handleCreateCustomList}
            onSelectDrama={handleSelectDrama}
            onExploreMood={(mood: MoodId) => openExploreWith({ mood }, { focusMoods: true })}
            onExploreTrope={(trope: Trope) => openExploreWith({ trope })}
          />
        ) : activeTab === 'home' ? (
          <HomeScreen
            tmdbConfigured={tmdbConfigured}
            isCheckingTmdb={isCheckingTmdb}
            useSamplePreview={useSamplePreview}
            sampleDramas={SAMPLE_DRAMAS}
            savedDramas={knownDramaMap}
            entries={activeEntries}
            profile={userState.profile}
            onRegisterDramas={handleRegisterDramas}
            onRetryTmdbStatus={() => void checkTmdbStatus()}
            onEnableSamplePreview={() => setUseSamplePreview(true)}
            onSelectDrama={handleSelectDrama}
            onToggleFavourite={handleToggleFavourite}
            onSetStatus={(drama, status) => handleSetStatus(drama, status)}
            onIncrementEpisode={handleIncrementEpisode}
            onSearchSubmit={(query) => openExploreWith({ query })}
            onSelectMood={(mood) => openExploreWith({ mood }, { focusMoods: true })}
            onOpenExplore={(opts) =>
              openExploreWith(
                opts?.country ? { country: opts.country } : {},
                { focusMoods: opts?.focusMoods }
              )
            }
          />
        ) : activeTab === 'explore' ? (
          <ExploreScreen
            tmdbConfigured={tmdbConfigured}
            useSamplePreview={useSamplePreview}
            sampleDramas={SAMPLE_DRAMAS}
            entries={activeEntries}
            filters={filters}
            initialMoodsOpen={exploreFocusMoods}
            onRegisterDramas={handleRegisterDramas}
            onRetryTmdbStatus={() => void checkTmdbStatus()}
            onEnableSamplePreview={() => setUseSamplePreview(true)}
            onUpdateFilters={(partial) => setFilters((prev) => ({ ...prev, ...partial }))}
            onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            onSelectDrama={handleSelectDrama}
            onToggleFavourite={handleToggleFavourite}
          />
        ) : activeTab === 'mylist' ? (
          <MyListScreen
            dramas={allKnownDramas}
            entries={activeEntries}
            customLists={userState.customLists}
            onSelectDrama={handleSelectDramaById}
            onToggleFavourite={(id) => {
              const found = knownDramaMap[id];
              if (found) handleToggleFavourite(found);
            }}
            onIncrementEpisode={(id) => {
              const found = knownDramaMap[id];
              if (found) handleIncrementEpisode(found);
            }}
            onSetStatus={(id, status) => {
              const found = knownDramaMap[id];
              if (found) handleSetStatus(found, status);
            }}
            onCreateCustomList={(name, desc) => handleCreateCustomList(name, desc)}
            onDeleteCustomList={handleDeleteCustomList}
            onRemoveFromCustomList={(listId, dramaId) => {
              const found = knownDramaMap[dramaId];
              if (found) handleToggleCustomListMembership(listId, found);
            }}
            onOpenExplore={() => openExploreWith({})}
          />
        ) : activeTab === 'journey' ? (
          <JourneyScreen
            dramas={allKnownDramas}
            entries={activeEntries}
            profile={userState.profile}
            monthlyActivity={userState.monthlyActivity}
            onExploreCountry={(country: Country) => openExploreWith({ country })}
            onOpenProfileSettings={() => handleSelectTab('profile')}
          />
        ) : (
          <ProfileScreen
            profile={userState.profile}
            rankTitle={journeyStats.rank.current.title}
            completedCount={journeyStats.completedCount}
            tmdbConfigured={tmdbConfigured}
            onUpdateProfile={handleUpdateProfile}
            onResetDemoData={handleResetDemoData}
          />
        )}
      </main>

      {/* Quiet Editorial Footer with Official TMDB Attribution */}
      <footer className="hidden lg:block border-t border-[#E8A6BF]/25 bg-[#FFF9F6]">
        <div className="max-w-7xl mx-auto px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#76656E]">
          <p>Dorama Bloom · Asian TV Drama Discovery</p>
          <TmdbAttribution compact />
        </div>
      </footer>

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#493C43] text-[#FFF9F6] text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
