import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { CareerOSState } from '../types/career';
import { createEmptyCareerOSState } from './defaults';

const GUEST_STORAGE_KEY = 'careeros_guest_state_v1';
const DEV_USER_STORAGE_KEY = 'careeros_dev_account_v1';
const ORB_POS_STORAGE_KEY = 'careeros_orb_position_v1';

export function loadGuestState(): CareerOSState | null {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CareerOSState;
  } catch {
    return null;
  }
}

export function saveGuestState(state: CareerOSState): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearGuestState(): void {
  try {
    localStorage.removeItem(GUEST_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export interface LocalDevAccount {
  uid: string;
  email: string;
  displayName: string;
}

export function loadLocalDevSession(): LocalDevAccount | null {
  try {
    const raw = localStorage.getItem(DEV_USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalDevAccount;
  } catch {
    return null;
  }
}

export function saveLocalDevSession(account: LocalDevAccount | null): void {
  try {
    if (!account) {
      localStorage.removeItem(DEV_USER_STORAGE_KEY);
    } else {
      localStorage.setItem(DEV_USER_STORAGE_KEY, JSON.stringify(account));
    }
  } catch {
    // Ignore
  }
}

export function loadLocalDevUserState(uid: string): CareerOSState | null {
  try {
    const raw = localStorage.getItem(`careeros_dev_data_${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as CareerOSState;
  } catch {
    return null;
  }
}

export function saveLocalDevUserState(uid: string, state: CareerOSState): void {
  try {
    localStorage.setItem(`careeros_dev_data_${uid}`, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export async function loadFirestoreUserState(uid: string): Promise<CareerOSState | null> {
  if (!db) return null;
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data() as CareerOSState;
}

export async function saveFirestoreUserState(uid: string, state: CareerOSState): Promise<void> {
  if (!db) return;
  const payload: CareerOSState = state.preferences.saveOrbitHistory
    ? state
    : { ...state, orbitHistory: [] };
  const ref = doc(db, 'users', uid);
  await setDoc(ref, payload, { merge: true });
}

export async function migrateGuestWorkToUser(
  uid: string,
  displayName: string,
  isFirebaseUser: boolean
): Promise<{ state: CareerOSState; migrated: boolean }> {
  const guestData = loadGuestState();

  const existingRemote = isFirebaseUser
    ? await loadFirestoreUserState(uid)
    : loadLocalDevUserState(uid);

  if (existingRemote) {
    return { state: existingRemote, migrated: false };
  }

  if (guestData && (guestData.profile.onboardingCompleted || guestData.selectedCareer || guestData.projects.length > 0)) {
    const merged: CareerOSState = {
      ...guestData,
      profile: {
        ...guestData.profile,
        displayName: guestData.profile.displayName || displayName,
      },
    };
    if (isFirebaseUser) {
      await saveFirestoreUserState(uid, merged);
    } else {
      saveLocalDevUserState(uid, merged);
    }
    clearGuestState();
    return { state: merged, migrated: true };
  }

  const fresh = createEmptyCareerOSState(displayName);
  if (isFirebaseUser) {
    await saveFirestoreUserState(uid, fresh);
  } else {
    saveLocalDevUserState(uid, fresh);
  }
  return { state: fresh, migrated: false };
}

export function loadOrbPosition(): { x: number; y: number } | null {
  try {
    const raw = localStorage.getItem(ORB_POS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { x: number; y: number };
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveOrbPosition(pos: { x: number; y: number }): void {
  try {
    localStorage.setItem(ORB_POS_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // Ignore
  }
}
