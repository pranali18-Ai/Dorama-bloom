import React, { useState } from 'react';
import { Check, Database, Info, RotateCcw, Shield } from 'lucide-react';
import { ALL_GENRES, ALL_TROPES, SUPPORTED_COUNTRIES } from '../data/sampleDramas';
import { Country, Genre, PrivacySettings, Trope, UserProfile } from '../types/drama';
import { FilterChip } from '../components/FilterChip';
import { TmdbAttribution } from '../components/TmdbAttribution';

interface ProfileScreenProps {
  profile: UserProfile;
  rankTitle: string;
  completedCount: number;
  tmdbConfigured: boolean;
  onUpdateProfile: (next: UserProfile) => void;
  onResetDemoData: () => void;
}

export function ProfileScreen({
  profile,
  rankTitle,
  completedCount,
  tmdbConfigured,
  onUpdateProfile,
  onResetDemoData,
}: ProfileScreenProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [formError, setFormError] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const initials = profile.displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    const trimmedHandle = handle.trim();
    if (!trimmedName) {
      setFormError('Display name cannot be empty.');
      return;
    }
    if (!trimmedHandle) {
      setFormError('Handle cannot be empty.');
      return;
    }
    setFormError('');
    onUpdateProfile({
      ...profile,
      displayName: trimmedName,
      handle: trimmedHandle.startsWith('@') ? trimmedHandle : `@${trimmedHandle}`,
      bio: bio.trim(),
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2400);
  };

  const toggleCountry = (country: Country) => {
    const exists = profile.preferredCountries.includes(country);
    const next = exists
      ? profile.preferredCountries.filter((c) => c !== country)
      : [...profile.preferredCountries, country];
    onUpdateProfile({ ...profile, preferredCountries: next });
  };

  const toggleGenre = (genre: Genre) => {
    const exists = profile.favouriteGenres.includes(genre);
    const next = exists
      ? profile.favouriteGenres.filter((g) => g !== genre)
      : [...profile.favouriteGenres, genre];
    onUpdateProfile({ ...profile, favouriteGenres: next });
  };

  const toggleTrope = (trope: Trope) => {
    const exists = profile.favouriteTropes.includes(trope);
    const next = exists
      ? profile.favouriteTropes.filter((t) => t !== trope)
      : [...profile.favouriteTropes, trope];
    onUpdateProfile({ ...profile, favouriteTropes: next });
  };

  const togglePrivacy = (key: keyof PrivacySettings) => {
    onUpdateProfile({
      ...profile,
      privacy: {
        ...profile.privacy,
        [key]: !profile.privacy[key],
      },
    });
  };

  return (
    <div className="space-y-8 pb-6 max-w-5xl mx-auto">
      {/* Header */}
      <section>
        <p className="text-xs font-medium text-[#9E486E]">Taste &amp; Settings</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#493C43] tracking-tight">
          Profile
        </h1>
      </section>

      {/* Profile Identity Card */}
      <section className="rounded-3xl bg-white border border-[#E8A6BF]/40 p-6 sm:p-8 bloom-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#E8A6BF]/25">
          <div
            aria-hidden="true"
            className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F7E1EA] to-[#E9E1F5] border border-[#E8A6BF]/50 flex items-center justify-center font-display text-2xl font-semibold text-[#9E486E] shrink-0"
          >
            {initials || 'DB'}
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#493C43]">
              {profile.displayName}
            </h2>
            <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">
              {profile.handle} · {rankTitle} ·{' '}
              <span className="tabular-nums">{completedCount} completed</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveIdentity} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block text-xs font-medium text-[#493C43] mb-1.5"
              >
                Display Name
              </label>
              <input
                id="profile-display-name"
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (formError) setFormError('');
                }}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FFF9F6] border border-[#E8A6BF]/45 text-sm text-[#493C43] focus:border-[#C66F95] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-handle"
                className="block text-xs font-medium text-[#493C43] mb-1.5"
              >
                Username Handle
              </label>
              <input
                id="profile-handle"
                type="text"
                value={handle}
                onChange={(e) => {
                  setHandle(e.target.value);
                  if (formError) setFormError('');
                }}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FFF9F6] border border-[#E8A6BF]/45 text-sm text-[#493C43] focus:border-[#C66F95] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-medium text-[#493C43] mb-1.5">
              Drama Bio
            </label>
            <textarea
              id="profile-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[#FFF9F6] border border-[#E8A6BF]/45 text-sm text-[#493C43] focus:border-[#C66F95] focus:outline-none resize-none"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-[#9E486E]">
              {formError}
            </p>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#9E486E] text-white text-sm font-medium hover:bg-[#863B5C] transition-colors cursor-pointer"
            >
              Save Profile
            </button>
            {savedFeedback && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E486E]">
                <Check className="w-4 h-4" aria-hidden="true" />
                Profile saved locally
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Taste Preferences */}
      <section className="rounded-3xl bg-white border border-[#E8A6BF]/40 p-6 sm:p-8 bloom-shadow space-y-7">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#493C43]">
            Discovery Preferences
          </h2>
          <p className="text-xs sm:text-sm text-[#76656E] mt-1">
            Select your favourite countries, genres, and tropes to tailor your Home recommendations.
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[#493C43]">Preferred Countries</h3>
          <div className="flex flex-wrap gap-2">
            {SUPPORTED_COUNTRIES.map((country) => (
              <FilterChip
                key={country}
                label={country}
                active={profile.preferredCountries.includes(country)}
                onClick={() => toggleCountry(country)}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2.5 pt-5 border-t border-[#E8A6BF]/25">
          <h3 className="text-sm font-semibold text-[#493C43]">Favourite Genres</h3>
          <div className="flex flex-wrap gap-2">
            {ALL_GENRES.map((genre) => (
              <FilterChip
                key={genre}
                label={genre}
                active={profile.favouriteGenres.includes(genre)}
                onClick={() => toggleGenre(genre)}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2.5 pt-5 border-t border-[#E8A6BF]/25">
          <h3 className="text-sm font-semibold text-[#493C43]">Favourite Tropes</h3>
          <div className="flex flex-wrap gap-2">
            {ALL_TROPES.map((trope) => (
              <FilterChip
                key={trope}
                label={trope}
                active={profile.favouriteTropes.includes(trope)}
                onClick={() => toggleTrope(trope)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Account Settings */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white border border-[#E8A6BF]/40 p-6 sm:p-7 bloom-shadow space-y-5">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#9E486E]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-[#493C43]">
              Privacy Settings
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#493C43]">Private Profile</p>
                <p className="text-xs text-[#76656E]">
                  Keep your watchlists visible only to you once cloud accounts connect.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.privacy.privateProfile}
                aria-label="Toggle private profile"
                onClick={() => togglePrivacy('privateProfile')}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                  profile.privacy.privateProfile ? 'bg-[#9E486E]' : 'bg-[#E9E1F5]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    profile.privacy.privateProfile ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#E8A6BF]/20">
              <div>
                <p className="text-sm font-medium text-[#493C43]">Show Monthly Activity</p>
                <p className="text-xs text-[#76656E]">
                  Display your 6-month episode chart on the Journey dashboard.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.privacy.showActivityInJourney}
                aria-label="Toggle monthly activity visibility in Journey"
                onClick={() => togglePrivacy('showActivityInJourney')}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                  profile.privacy.showActivityInJourney ? 'bg-[#9E486E]' : 'bg-[#E9E1F5]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    profile.privacy.showActivityInJourney ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#E8A6BF]/20">
              <div>
                <p className="text-sm font-medium text-[#493C43]">Hide Plot Spoilers</p>
                <p className="text-xs text-[#76656E]">
                  Collapse optional story notes on Drama Details pages until clicked.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.privacy.hideSynopsisSpoilers}
                aria-label="Toggle hide plot spoilers"
                onClick={() => togglePrivacy('hideSynopsisSpoilers')}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                  profile.privacy.hideSynopsisSpoilers ? 'bg-[#9E486E]' : 'bg-[#E9E1F5]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    profile.privacy.hideSynopsisSpoilers ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-[#E8A6BF]/40 p-6 sm:p-7 bloom-shadow flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <Database className="w-5 h-5 text-[#9E486E]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[#493C43]">
                Account &amp; Catalog
              </h2>
            </div>

            <div className="rounded-2xl bg-[#FFF9F6] border border-[#E8A6BF]/35 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-[#9E486E]">
                {tmdbConfigured
                  ? 'TMDB Live Catalog Active · Local Watchlist Storage'
                  : 'TMDB Key Pending · Local Watchlist Storage'}
              </p>
              <p className="text-xs text-[#76656E] leading-relaxed">
                {tmdbConfigured
                  ? 'Asian TV dramas are fetched securely from TMDB through the server proxy. Watchlists, ratings, and preferences are stored locally in this browser until Supabase sync is added.'
                  : 'Configure TMDB_API_READ_ACCESS_TOKEN (or TMDB_API_KEY) in server Secrets to load live Asian TV dramas. Watchlists remain saved locally in this browser.'}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E8A6BF]/25">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-4 py-2 rounded-full bg-[#FFF9F6] border border-[#E8A6BF]/55 text-xs sm:text-sm font-medium text-[#493C43] hover:border-[#C66F95] hover:text-[#9E486E] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Reset Local Watchlist
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-medium text-[#493C43]">
                  Reset local watchlist data?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmReset(false);
                  }}
                  className="min-h-[40px] px-4 py-1.5 rounded-full bg-[#9E486E] text-white text-xs font-medium hover:bg-[#863B5C] cursor-pointer"
                >
                  Yes, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] px-4 py-1.5 rounded-full bg-[#FFF9F6] border border-[#E8A6BF]/50 text-xs font-medium text-[#493C43] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* About & Credits — Official TMDB Attribution */}
      <section
        aria-label="About and credits"
        className="rounded-3xl bg-white border border-[#E8A6BF]/40 p-6 sm:p-8 bloom-shadow space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <Info className="w-5 h-5 text-[#9E486E]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#493C43]">
            About &amp; Credits
          </h2>
        </div>

        <TmdbAttribution />
      </section>
    </div>
  );
}
