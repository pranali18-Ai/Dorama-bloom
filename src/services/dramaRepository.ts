import { INITIAL_USER_STATE, SAMPLE_DRAMAS } from '../data/sampleDramas';
import { Drama, DramaCatalogRepository, UserAppState } from '../types/drama';

const STORAGE_KEY = 'dorama_bloom_user_state_v1';

/**
 * SampleDramaRepository isolates catalog access from UI components.
 * In Milestone 2, swap this adapter with a TMDB + Supabase implementation
 * without changing screen or component contracts.
 */
class SampleDramaRepository implements DramaCatalogRepository {
  async getAllDramas(): Promise<Drama[]> {
    return SAMPLE_DRAMAS;
  }

  async getDramaById(id: string): Promise<Drama | undefined> {
    return SAMPLE_DRAMAS.find((drama) => drama.id === id);
  }
}

export const dramaRepository: DramaCatalogRepository = new SampleDramaRepository();

export function loadUserState(): UserAppState {
  if (typeof window === 'undefined') {
    return INITIAL_USER_STATE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return INITIAL_USER_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<UserAppState>;
    return {
      entries: parsed.entries ?? INITIAL_USER_STATE.entries,
      savedDramas: parsed.savedDramas ?? {},
      customLists: parsed.customLists ?? INITIAL_USER_STATE.customLists,
      profile: {
        ...INITIAL_USER_STATE.profile,
        ...(parsed.profile ?? {}),
        privacy: {
          ...INITIAL_USER_STATE.profile.privacy,
          ...(parsed.profile?.privacy ?? {}),
        },
      },
      monthlyActivity: parsed.monthlyActivity ?? INITIAL_USER_STATE.monthlyActivity,
    };
  } catch {
    return INITIAL_USER_STATE;
  }
}

export function saveUserState(state: UserAppState): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted iframe sandboxes
  }
}

export function resetUserState(): UserAppState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return INITIAL_USER_STATE;
}
