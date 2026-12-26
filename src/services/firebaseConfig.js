/**
 * Cine Vault Firebase Configuration, Auth, Firestore, Messaging & Reminders Layer
 * -------------------------------------------------------------------------------
 * Connected to Firebase project: movie-watch-list-7aac8
 *
 * Collections:
 * - users/{uid}                       → { email, displayName, hasSeenWelcome, notificationsEnabled }
 * - users/{uid}/watchlist/{movieId}   → Private Watchlist (0 default items)
 * - users/{uid}/watched/{movieId}     → Private Watched list (0 default items)
 * - users/{uid}/meta/preferences      → Per-user searchHistory
 * - users/{uid}/fcmTokens/{tokenHash} → Web Push tokens for scheduled reminders
 * - reminders/{reminderId}            → Custom "Notify Me" scheduled movie reminders
 * - reviews/{movieId}/items/{id}      → Public 1–5 star ratings & reviews (owner delete)
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
  getDoc,
  query,
  where,
  orderBy,
} from 'firebase/firestore';
import {
  getMessaging,
  getToken,
  isSupported as isMessagingSupported,
} from 'firebase/messaging';

export const firebaseConfig = {
  apiKey: 'AIzaSyANqt7VDt-zZXXO29XBOH-fPqFLxzOuqxo',
  authDomain: 'movie-watch-list-7aac8.firebaseapp.com',
  projectId: 'movie-watch-list-7aac8',
  storageBucket: 'movie-watch-list-7aac8.firebasestorage.app',
  messagingSenderId: '494424228171',
  appId: '1:494424228171:web:65a0cfae473016676868ce',
  measurementId: 'G-9NQWZK3KEB',
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const IS_FIREBASE_CONFIGURED = true;

// Safely initialize Analytics in supported browser environments
export let analytics = null;
if (typeof window !== 'undefined') {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported) analytics = getAnalytics(app);
    })
    .catch(() => {});
}

function userStorageKey(uid, bucket) {
  return `cinevault.v3.user.${uid}.${bucket}`;
}

function safeReadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function sanitizeDocId(movieId) {
  return String(movieId).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);
}

function stripUndefined(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function hashShort(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return `tok_${Math.abs(hash).toString(36)}`;
}

function getInitials(displayName, email) {
  const source = (displayName || email || 'CV').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function mapFirebaseUser(firebaseUser) {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Cine Vault Member',
    email: firebaseUser.email || '',
    initials: getInitials(firebaseUser.displayName, firebaseUser.email),
    photoURL: firebaseUser.photoURL || undefined,
    provider: 'google',
  };
}

export function subscribeToAuthState(callback) {
  return onAuthStateChanged(auth, (firebaseUser) => {
    callback(mapFirebaseUser(firebaseUser));
  });
}

export function formatAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in prompt was already open. Please try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return `This domain (${window.location.hostname}) is not authorized in Firebase. Add it under Authentication → Settings → Authorized domains.`;
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled yet. Enable it under Firebase Console → Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Firebase Authentication. Check your connection and try again.';
    default:
      return error?.message || 'Unable to sign in with Google right now. Please try again.';
  }
}

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  return mapFirebaseUser(result.user);
}

export async function signOutUser() {
  await signOut(auth);
}

/* -------------------------------------------------------------------------- */
/*  User Profile & First-Time Login Welcome Flag (`hasSeenWelcome`)           */
/* -------------------------------------------------------------------------- */

export async function ensureUserProfile(user) {
  if (!user?.uid) return { hasSeenWelcome: true, notificationsEnabled: false };
  const localKey = userStorageKey(user.uid, 'profile');
  const localProfile = safeReadJson(localKey, null);

  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const data = snap.data();
      const profile = {
        hasSeenWelcome: Boolean(data.hasSeenWelcome) || Boolean(localProfile?.hasSeenWelcome),
        notificationsEnabled: Boolean(data.notificationsEnabled),
      };
      safeWriteJson(localKey, profile);
      return profile;
    }

    const freshProfile = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      hasSeenWelcome: Boolean(localProfile?.hasSeenWelcome),
      notificationsEnabled: false,
      createdAt: Date.now(),
    };
    await setDoc(userRef, freshProfile, { merge: true });
    safeWriteJson(localKey, freshProfile);
    return freshProfile;
  } catch {
    return localProfile || { hasSeenWelcome: false, notificationsEnabled: false };
  }
}

export async function markWelcomeSeen(uid) {
  if (!uid) return;
  const localKey = userStorageKey(uid, 'profile');
  const current = safeReadJson(localKey, {});
  safeWriteJson(localKey, { ...current, hasSeenWelcome: true });
  try {
    await setDoc(doc(db, 'users', uid), { hasSeenWelcome: true, updatedAt: Date.now() }, { merge: true });
  } catch {
    // Keep uid-scoped local backup
  }
}

/* -------------------------------------------------------------------------- */
/*  Web Push Notifications (FCM + Service Worker + Weekend Opt-In)            */
/* -------------------------------------------------------------------------- */

export function getNotificationPermissionState() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestPushNotificationPermission(uid) {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { granted: false, status: 'unsupported', tokenSaved: false };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return { granted: false, status: permission, tokenSaved: false };
  }

  let tokenSaved = false;
  try {
    let registration;
    if ('serviceWorker' in navigator) {
      registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    }

    const supported = await isMessagingSupported();
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;

    if (supported && registration && vapidKey && uid) {
      const messaging = getMessaging(app);
      const token = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration: registration,
      });

      if (token) {
        const tokenId = hashShort(token);
        await setDoc(
          doc(db, 'users', uid, 'fcmTokens', tokenId),
          {
            token,
            userAgent: navigator.userAgent.slice(0, 180),
            updatedAt: Date.now(),
          },
          { merge: true }
        );
        tokenSaved = true;
      }
    }

    if (uid) {
      await setDoc(
        doc(db, 'users', uid),
        { notificationsEnabled: true, updatedAt: Date.now() },
        { merge: true }
      );
      const localKey = userStorageKey(uid, 'profile');
      const current = safeReadJson(localKey, {});
      safeWriteJson(localKey, { ...current, notificationsEnabled: true });
    }
  } catch {
    // Browser notifications still work locally even before VAPID key / Cloud Functions are configured
  }

  return { granted: true, status: 'granted', tokenSaved };
}

export async function disablePushNotifications(uid) {
  if (!uid) return;
  const localKey = userStorageKey(uid, 'profile');
  const current = safeReadJson(localKey, {});
  safeWriteJson(localKey, { ...current, notificationsEnabled: false });
  try {
    await setDoc(
      doc(db, 'users', uid),
      { notificationsEnabled: false, updatedAt: Date.now() },
      { merge: true }
    );
  } catch {
    // Ignore
  }
}

export async function showBrowserNotification(title, body, movieId, mediaType = 'movie') {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return false;
  }

  const safeType = mediaType === 'tv' ? 'tv' : 'movie';
  const targetUrl = movieId
    ? `/?type=${safeType}&id=${encodeURIComponent(movieId)}`
    : '/';
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('/firebase-messaging-sw.js');
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          data: { url: targetUrl },
        });
        return true;
      }
    }
    const notif = new Notification(title, { body });
    notif.onclick = () => {
      window.focus();
      window.location.href = targetUrl;
    };
    return true;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*  User-Specific Watchlist & Watched Subcollections (0 Default Items)        */
/* -------------------------------------------------------------------------- */

export function subscribeToUserLists(uid, onWatchlist, onWatched, onError) {
  if (!uid) {
    onWatchlist([]);
    onWatched([]);
    return () => {};
  }

  const watchlistCol = collection(db, 'users', uid, 'watchlist');
  const watchedCol = collection(db, 'users', uid, 'watched');

  const unsubWatchlist = onSnapshot(
    watchlistCol,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            movieId: data.movieId || d.id,
            mediaType: data.mediaType === 'tv' || data.movie?.mediaType === 'tv' ? 'tv' : 'movie',
            addedAt: typeof data.addedAt === 'number' ? data.addedAt : Date.now(),
            movie: data.movie
              ? { ...data.movie, mediaType: data.mediaType === 'tv' || data.movie?.mediaType === 'tv' ? 'tv' : 'movie' }
              : undefined,
          };
        })
        .sort((a, b) => b.addedAt - a.addedAt);
      safeWriteJson(userStorageKey(uid, 'watchlist'), items);
      onWatchlist(items);
    },
    (error) => {
      onWatchlist(safeReadJson(userStorageKey(uid, 'watchlist'), []));
      if (onError) onError(error);
    }
  );

  const unsubWatched = onSnapshot(
    watchedCol,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            movieId: data.movieId || d.id,
            mediaType: data.mediaType === 'tv' || data.movie?.mediaType === 'tv' ? 'tv' : 'movie',
            addedAt: typeof data.addedAt === 'number' ? data.addedAt : Date.now(),
            movie: data.movie
              ? { ...data.movie, mediaType: data.mediaType === 'tv' || data.movie?.mediaType === 'tv' ? 'tv' : 'movie' }
              : undefined,
          };
        })
        .sort((a, b) => b.addedAt - a.addedAt);
      safeWriteJson(userStorageKey(uid, 'watched'), items);
      onWatched(items);
    },
    (error) => {
      onWatched(safeReadJson(userStorageKey(uid, 'watched'), []));
      if (onError) onError(error);
    }
  );

  return () => {
    unsubWatchlist();
    unsubWatched();
  };
}

export async function upsertUserListItem(uid, listName, movie, addedAt = Date.now()) {
  if (!uid || (listName !== 'watchlist' && listName !== 'watched')) return;
  const mediaType = movie.mediaType === 'tv' ? 'tv' : 'movie';
  const docId = sanitizeDocId(movie.id);
  const payload = stripUndefined({
    movieId: movie.id,
    mediaType,
    addedAt,
    movie: { ...movie, mediaType },
  });

  const key = userStorageKey(uid, listName);
  const current = safeReadJson(key, []).filter((e) => e.movieId !== movie.id);
  safeWriteJson(key, [payload, ...current]);

  try {
    await setDoc(doc(db, 'users', uid, listName, docId), payload);
  } catch {
    // Keep uid-scoped local backup
  }
}

export async function removeUserListItem(uid, listName, movieId) {
  if (!uid || (listName !== 'watchlist' && listName !== 'watched')) return;
  const docId = sanitizeDocId(movieId);

  const key = userStorageKey(uid, listName);
  const next = safeReadJson(key, []).filter((e) => e.movieId !== movieId);
  safeWriteJson(key, next);

  try {
    await deleteDoc(doc(db, 'users', uid, listName, docId));
  } catch {
    // Keep uid-scoped local backup
  }
}

/* -------------------------------------------------------------------------- */
/*  Custom "Notify Me" Movie Reminders (`reminders/{userId_movieId}`)         */
/* -------------------------------------------------------------------------- */

export function subscribeToUserReminders(uid, callback) {
  if (!uid) {
    callback([]);
    return () => {};
  }

  const localKey = userStorageKey(uid, 'reminders');
  const q = query(collection(db, 'reminders'), where('userId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => Number(a.remindAt) - Number(b.remindAt));
      safeWriteJson(localKey, items);
      callback(items);
    },
    () => {
      callback(safeReadJson(localKey, []));
    }
  );
}

export async function saveMovieReminder(uid, movieId, movieTitle, remindAt, mediaType = 'movie') {
  if (!uid || !movieId) return null;
  const safeType = mediaType === 'tv' ? 'tv' : 'movie';
  const docId = sanitizeDocId(`${uid}_${safeType}_${movieId}`);
  const record = {
    id: docId,
    userId: uid,
    movieId: String(movieId),
    mediaType: safeType,
    movieTitle: String(movieTitle),
    remindAt: Number(remindAt),
    sent: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const localKey = userStorageKey(uid, 'reminders');
  const current = safeReadJson(localKey, []).filter((r) => r.id !== docId);
  safeWriteJson(localKey, [...current, record]);

  try {
    await setDoc(doc(db, 'reminders', docId), record);
  } catch {
    // Keep uid-scoped local backup
  }
  return record;
}

export async function deleteMovieReminder(uid, reminderId) {
  if (!uid || !reminderId) return;
  const localKey = userStorageKey(uid, 'reminders');
  const next = safeReadJson(localKey, []).filter((r) => r.id !== reminderId);
  safeWriteJson(localKey, next);

  try {
    await deleteDoc(doc(db, 'reminders', reminderId));
  } catch {
    // Keep uid-scoped local backup
  }
}

export async function markReminderSent(uid, reminderId) {
  if (!uid || !reminderId) return;
  const localKey = userStorageKey(uid, 'reminders');
  const next = safeReadJson(localKey, []).map((r) =>
    r.id === reminderId ? { ...r, sent: true } : r
  );
  safeWriteJson(localKey, next);

  try {
    await setDoc(doc(db, 'reminders', reminderId), { sent: true, sentAt: Date.now() }, { merge: true });
  } catch {
    // Ignore
  }
}

/* -------------------------------------------------------------------------- */
/*  Public Star Ratings & Reviews (`reviews/{movieId}/items/{reviewId}`)      */
/* -------------------------------------------------------------------------- */

function reviewLocalKey(movieId) {
  return `cinevault.reviews.${sanitizeDocId(movieId)}`;
}

export function subscribeToMovieReviews(movieId, callback) {
  if (!movieId) {
    callback([]);
    return () => {};
  }

  const safeMovieId = sanitizeDocId(movieId);
  const colRef = collection(db, 'reviews', safeMovieId, 'items');
  const q = query(colRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      safeWriteJson(reviewLocalKey(safeMovieId), items);
      callback(items);
    },
    () => {
      callback(safeReadJson(reviewLocalKey(safeMovieId), []));
    }
  );
}

export async function addMovieReview(movieId, user, rating, comment, mediaType = 'movie') {
  if (!movieId || !user?.uid) {
    throw new Error('Please sign in to post a review.');
  }
  const safeType = mediaType === 'tv' ? 'tv' : 'movie';
  const safeMovieId = sanitizeDocId(movieId);
  const cleanComment = String(comment || '').trim().slice(0, 1000);
  const safeRating = Math.min(5, Math.max(1, Math.round(Number(rating))));

  if (!cleanComment) {
    throw new Error('Please write a short review before posting.');
  }

  const payload = stripUndefined({
    movieId: safeMovieId,
    mediaType: safeType,
    userId: user.uid,
    userName: user.displayName || 'Cine Vault Member',
    userEmail: user.email || '',
    userPhotoURL: user.photoURL || undefined,
    rating: safeRating,
    comment: cleanComment,
    createdAt: Date.now(),
  });

  try {
    const ref = await addDoc(collection(db, 'reviews', safeMovieId, 'items'), payload);
    const saved = { id: ref.id, ...payload };
    const existing = safeReadJson(reviewLocalKey(safeMovieId), []);
    safeWriteJson(reviewLocalKey(safeMovieId), [saved, ...existing.filter((r) => r.id !== saved.id)]);
    return saved;
  } catch {
    // Local fallback when Firestore rules aren't yet deployed
    const saved = { id: `local_${Date.now()}`, ...payload };
    const existing = safeReadJson(reviewLocalKey(safeMovieId), []);
    safeWriteJson(reviewLocalKey(safeMovieId), [saved, ...existing]);
    return saved;
  }
}

export async function deleteMovieReview(movieId, reviewId, currentUid) {
  if (!movieId || !reviewId || !currentUid) return;
  const safeMovieId = sanitizeDocId(movieId);
  const existing = safeReadJson(reviewLocalKey(safeMovieId), []);
  safeWriteJson(
    reviewLocalKey(safeMovieId),
    existing.filter((r) => !(r.id === reviewId && r.userId === currentUid))
  );

  try {
    if (!String(reviewId).startsWith('local_')) {
      await deleteDoc(doc(db, 'reviews', safeMovieId, 'items', reviewId));
    }
  } catch {
    // Ignore
  }
}

/* -------------------------------------------------------------------------- */
/*  Per-User Search History (`users/{uid}/meta/preferences`)                  */
/* -------------------------------------------------------------------------- */

export async function loadUserSearchHistory(uid) {
  if (!uid) return [];
  const local = safeReadJson(userStorageKey(uid, 'searchHistory'), []);
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'meta', 'preferences'));
    if (snap.exists() && Array.isArray(snap.data().searchHistory)) {
      const remote = snap.data().searchHistory.slice(0, 6);
      safeWriteJson(userStorageKey(uid, 'searchHistory'), remote);
      return remote;
    }
    return Array.isArray(local) ? local : [];
  } catch {
    return Array.isArray(local) ? local : [];
  }
}

export async function saveUserSearchHistory(uid, history) {
  if (!uid) return;
  const trimmed = history.slice(0, 6);
  safeWriteJson(userStorageKey(uid, 'searchHistory'), trimmed);
  try {
    await setDoc(
      doc(db, 'users', uid, 'meta', 'preferences'),
      { searchHistory: trimmed, updatedAt: Date.now() },
      { merge: true }
    );
  } catch {
    // Gracefully keep uid-scoped local backup
  }
}
