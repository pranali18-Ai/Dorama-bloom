export type AppTab = 'home' | 'explore' | 'mylist' | 'journey' | 'profile';

export type Country =
  | 'South Korea'
  | 'China'
  | 'Japan'
  | 'Thailand'
  | 'Taiwan'
  | 'Philippines'
  | 'India'
  | 'Hong Kong'
  | 'Other Asia';

export type Genre =
  | 'Romance'
  | 'Fantasy'
  | 'Historical'
  | 'Slice of Life'
  | 'Melodrama'
  | 'Comedy'
  | 'Thriller'
  | 'Youth'
  | 'Mystery';

export type MoodId =
  | 'cute-fluffy'
  | 'enemies-to-lovers'
  | 'cold-ml'
  | 'green-flag-ml'
  | 'school-romance'
  | 'office-romance'
  | 'rich-ml'
  | 'fantasy'
  | 'healing-comfort'
  | 'emotional'
  | 'historical'
  | 'happy-ending';

export type Trope =
  | 'Enemies to Lovers'
  | 'Fake Dating'
  | 'Contract Marriage'
  | 'Time Travel'
  | 'Second Chance'
  | 'Childhood Friends'
  | 'Secret Identity'
  | 'Healing Small Town'
  | 'Palace Intrigue'
  | 'Co-habitation'
  | 'Slow Burn'
  | 'Found Family';

export type WatchStatus = 'want_to_watch' | 'watching' | 'completed' | 'dropped';

export type YearRange = 'all' | '2024-2026' | '2020-2023' | '2016-2019' | 'classic';

export type SortOption = 'popularity.desc' | 'vote_average.desc' | 'first_air_date.desc';

export interface CastMember {
  id?: number;
  actor: string;
  role: string;
  initials: string;
  profileImage?: string | null;
}

export interface CrewMember {
  id?: number;
  name: string;
  job: string;
  department?: string;
}

export interface DramaSeasonSummary {
  id: number;
  seasonNumber: number;
  name: string;
  episodeCount: number;
  airDate: string | null;
  overview: string | null;
  posterImage: string | null;
}

export interface DramaEpisode {
  id: number;
  episodeNumber: number;
  seasonNumber: number;
  name: string;
  overview: string | null;
  airDate: string | null;
  runtimeMinutes: number | null;
  rating: number | null;
  stillImage: string | null;
}

export interface DramaExternalIds {
  imdbId?: string | null;
  wikidataId?: string | null;
  instagramId?: string | null;
  twitterId?: string | null;
}

export type PosterMotif =
  | 'blossom'
  | 'lanterns'
  | 'waves'
  | 'umbrella'
  | 'archway'
  | 'cassette'
  | 'moon'
  | 'lotus'
  | 'skyline'
  | 'teacup'
  | 'letter'
  | 'palace';

export interface PosterTheme {
  gradientFrom: string;
  gradientVia?: string;
  gradientTo: string;
  accent: string;
  motif: PosterMotif;
  aspectVariant: 'tall' | 'portrait' | 'editorial';
}

/**
 * Normalized Asian TV Drama model decoupled from TMDB's raw wire format
 * so additional data providers can be added without changing UI components.
 * Nullable fields represent metadata that TMDB may omit for certain titles — never fabricated.
 */
export interface Drama {
  id: string;
  tmdbId?: number;
  mediaType?: 'tv';
  dataSource?: 'tmdb' | 'sample';
  title: string;
  nativeTitle: string;
  country: Country;
  originCountryLabel?: string;
  originCountryCodes?: string[];
  originalLanguage?: string;
  year: number | null;
  firstAirDate?: string | null;
  seriesStatus?: string | null;
  rating: number | null;
  voteCount?: number;
  popularity?: number;
  episodes: number | null;
  seasons: number | null;
  runtimeMinutes: number | null;
  network: string | null;
  genres: Genre[];
  rawGenres?: string[];
  moods: MoodId[];
  tropes: Trope[];
  synopsis: string | null;
  spoilerNote?: string;
  cast: CastMember[];
  crew?: CrewMember[];
  seasonsList?: DramaSeasonSummary[];
  externalIds?: DramaExternalIds;
  galleryBackdrops?: string[];
  recommendations?: Drama[];
  posterImage?: string | null;
  backdropImage?: string | null;
  posterTheme: PosterTheme;
  isFeatured?: boolean;
  isTrending?: boolean;
  isHiddenGem?: boolean;
  happyEnding: boolean;
}

export interface PaginatedDramas {
  dramas: Drama[];
  page: number;
  totalPages: number;
  totalResults: number;
}

export interface TmdbStatusResponse {
  configured: boolean;
  authMethod: 'bearer_token' | 'api_key' | 'none';
}

export interface MoodDefinition {
  id: MoodId;
  label: string;
  subtitle: string;
  tone: 'blush' | 'lavender' | 'cream' | 'rose';
  motif: 'heart' | 'spark' | 'crown' | 'leaf' | 'book' | 'briefcase' | 'gem' | 'moon' | 'sun' | 'cloud' | 'scroll' | 'ribbon';
}

export interface UserDramaEntry {
  dramaId: string;
  status?: WatchStatus;
  isFavourite: boolean;
  episodesWatched: number;
  userRating?: number; // 1 to 5
  updatedAt: string;
}

export interface CustomList {
  id: string;
  name: string;
  description: string;
  dramaIds: string[];
  createdAt: string;
}

export interface PrivacySettings {
  privateProfile: boolean;
  showActivityInJourney: boolean;
  hideSynopsisSpoilers: boolean;
}

export interface UserProfile {
  displayName: string;
  handle: string;
  bio: string;
  preferredCountries: Country[];
  favouriteGenres: Genre[];
  favouriteTropes: Trope[];
  privacy: PrivacySettings;
}

export interface MonthlyActivityPoint {
  month: string;
  episodes: number;
  dramasCompleted: number;
}

export interface UserAppState {
  entries: Record<string, UserDramaEntry>;
  /**
   * Snapshot of dramas the user interacted with (tracked, favourited, or added to custom lists)
   * so My List and Journey render reliably across sessions without redundant API calls.
   */
  savedDramas?: Record<string, Drama>;
  customLists: CustomList[];
  profile: UserProfile;
  monthlyActivity: MonthlyActivityPoint[];
}

export interface ExploreFilters {
  query: string;
  country: Country | 'All';
  genre: Genre | 'All';
  yearRange: YearRange;
  mood: MoodId | 'All';
  trope: Trope | 'All';
  sortBy?: SortOption;
}

export interface RankTier {
  id: string;
  title: string;
  minCompleted: number;
  maxCompleted: number | null;
  tagline: string;
}

export interface RankProgress {
  current: RankTier;
  next: RankTier | null;
  completedCount: number;
  dramasToNext: number;
  progressPercent: number;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: string;
  unlocked: boolean;
  progressLabel: string;
  icon: 'bloom' | 'globe' | 'heart' | 'moon' | 'gem' | 'crown' | 'star' | 'tea';
}

export interface DramaDnaTrait {
  label: string;
  percentage: number;
  tone: 'rose' | 'blush' | 'lavender' | 'ink';
}

export interface JourneyStats {
  rank: RankProgress;
  completedCount: number;
  watchingCount: number;
  wantToWatchCount: number;
  totalEpisodesWatched: number;
  averageRating: number | null;
  countriesExplored: Country[];
  countryCounts: { country: Country; count: number }[];
  favouriteGenres: { genre: Genre; count: number; percentage: number }[];
  dramaDna: DramaDnaTrait[];
  badges: AchievementBadge[];
}

export interface DramaCatalogRepository {
  getAllDramas(): Promise<Drama[]>;
  getDramaById(id: string): Promise<Drama | undefined>;
}
