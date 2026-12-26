/* eslint-disable no-undef */
/**
 * Firebase Cloud Messaging Service Worker for Cine Vault
 * Handles background push notifications (weekend watchlist nudges & custom movie reminders)
 * and opens the exact movie modal via `?movie=<id>` when clicked.
 */

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyANqt7VDt-zZXXO29XBOH-fPqFLxzOuqxo',
  authDomain: 'movie-watch-list-7aac8.firebaseapp.com',
  projectId: 'movie-watch-list-7aac8',
  storageBucket: 'movie-watch-list-7aac8.firebasestorage.app',
  messagingSenderId: '494424228171',
  appId: '1:494424228171:web:65a0cfae473016676868ce',
  measurementId: 'G-9NQWZK3KEB',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || payload.data?.title || 'Cine Vault';
  const body =
    payload.notification?.body ||
    payload.data?.body ||
    'Your weekend movie night awaits! Check your Watchlist.';
  const movieId = payload.data?.movieId || '';
  const mediaType = payload.data?.mediaType === 'tv' ? 'tv' : 'movie';

  self.registration.showNotification(title, {
    body,
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    data: {
      url: movieId ? `/?type=${mediaType}&id=${encodeURIComponent(movieId)}` : '/',
    },
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
