/**
 * Cine Vault Scheduled Cloud Functions
 * ------------------------------------
 * Deploy with: `firebase deploy --only functions`
 * Requires Blaze plan for scheduled Cloud Functions + FCM Web Push.
 *
 * 1. `sendWeekendWatchlistReminders`:
 *    Runs Fri evening, Sat afternoon, and Sun evening (Asia/Kolkata).
 *    Sends 1 to 3 gentle random reminders to users with pending Watchlist movies.
 *
 * 2. `dispatchDueMovieReminders`:
 *    Runs every minute to deliver custom "Notify Me" scheduled movie reminders.
 */

const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

function currentWeekendKey(now = new Date()) {
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const day = ist.getDay();
  const fridayOffset = day === 0 ? -2 : 5 - day;
  const friday = new Date(ist);
  friday.setDate(ist.getDate() + fridayOffset);
  return `${friday.getFullYear()}-${String(friday.getMonth() + 1).padStart(2, '0')}-${String(friday.getDate()).padStart(2, '0')}`;
}

async function getUserTokens(uid) {
  const snap = await db.collection('users').doc(uid).collection('fcmTokens').get();
  return snap.docs.map((d) => ({ id: d.id, token: d.data().token })).filter((t) => Boolean(t.token));
}

async function sendToUser(uid, notification, data = {}) {
  const tokens = await getUserTokens(uid);
  if (tokens.length === 0) return false;

  const response = await messaging.sendEachForMulticast({
    tokens: tokens.map((t) => t.token),
    notification,
    data,
    webpush: {
      fcmOptions: {
        link: data.movieId
          ? `/?type=${data.mediaType === 'tv' ? 'tv' : 'movie'}&id=${encodeURIComponent(data.movieId)}`
          : '/',
      },
    },
  });

  // Clean up expired/invalid FCM tokens automatically
  const cleanup = [];
  response.responses.forEach((res, idx) => {
    if (!res.success && res.error?.code?.includes('registration-token-not-registered')) {
      cleanup.push(db.collection('users').doc(uid).collection('fcmTokens').doc(tokens[idx].id).delete());
    }
  });
  await Promise.all(cleanup);
  return response.successCount > 0;
}

const WEEKEND_MESSAGES = [
  (count, pick) => ({
    title: 'Your weekend movie night awaits',
    body: `You have ${count} pending ${count === 1 ? 'movie' : 'movies'} in your Watchlist — maybe tonight is for ${pick}?`,
  }),
  (count, pick) => ({
    title: 'Time to press play',
    body: `${pick} is still waiting in your Cine Vault Watchlist (${count} saved).`,
  }),
  (count, pick) => ({
    title: 'Weekend cinema pick',
    body: `Grab some popcorn — ${count} queued ${count === 1 ? 'title' : 'titles'} ready to watch, starting with ${pick}.`,
  }),
];

/**
 * Automated Weekend Watchlist Notifications (Fri, Sat, Sun at 19:00 IST)
 * Randomized delivery ensures 1–3 gentle notifications between Friday evening & Sunday night.
 */
exports.sendWeekendWatchlistReminders = onSchedule(
  {
    schedule: '0 19 * * 5,6,0',
    timeZone: 'Asia/Kolkata',
  },
  async () => {
    const weekendKey = currentWeekendKey();
    const usersSnap = await db.collection('users').where('notificationsEnabled', '==', true).get();

    for (const userDoc of usersSnap.docs) {
      const uid = userDoc.id;
      const userData = userDoc.data();
      const sentCount = userData.weekendReminderKey === weekendKey ? Number(userData.weekendReminderCount || 0) : 0;

      // Hard cap: max 3 notifications per weekend
      if (sentCount >= 3) continue;

      // Guarantee at least 1 notification on Sunday if 0 sent so far; otherwise randomize ~65%
      const isSunday = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })).getDay() === 0;
      const shouldSend = (sentCount === 0 && isSunday) || Math.random() < 0.65;
      if (!shouldSend) continue;

      const watchlistSnap = await db.collection('users').doc(uid).collection('watchlist').limit(10).get();
      if (watchlistSnap.empty) continue;

      const pickDoc = watchlistSnap.docs[Math.floor(Math.random() * watchlistSnap.docs.length)];
      const pickData = pickDoc.data();
      const pickTitle = pickData.movie?.title || 'a saved movie';
      const template = WEEKEND_MESSAGES[Math.floor(Math.random() * WEEKEND_MESSAGES.length)];
      const msg = template(watchlistSnap.size, pickTitle);

      const delivered = await sendToUser(uid, msg, {
        movieId: String(pickData.movie?.tmdbId || pickData.movieId || ''),
        mediaType: pickData.mediaType === 'tv' || pickData.movie?.mediaType === 'tv' ? 'tv' : 'movie',
        type: 'weekend',
      });

      if (delivered) {
        await userDoc.ref.set(
          {
            weekendReminderKey: weekendKey,
            weekendReminderCount: sentCount + 1,
            lastWeekendReminderAt: Date.now(),
          },
          { merge: true }
        );
      }
    }
  }
);

/**
 * Custom "Notify Me" Movie Reminders — checks every minute for due timestamps.
 */
exports.dispatchDueMovieReminders = onSchedule('* * * * *', async () => {
  const now = Date.now();
  const dueSnap = await db
    .collection('reminders')
    .where('sent', '==', false)
    .where('remindAt', '<=', now)
    .limit(50)
    .get();

  if (dueSnap.empty) return;

  for (const reminderDoc of dueSnap.docs) {
    const data = reminderDoc.data();
    await sendToUser(
      data.userId,
      {
        title: `Movie reminder: ${data.movieTitle}`,
        body: `It’s showtime! Tap to open ${data.movieTitle} in Cine Vault.`,
      },
      {
        movieId: String(data.movieId || ''),
        mediaType: data.mediaType === 'tv' ? 'tv' : 'movie',
        type: 'custom_reminder',
      }
    );

    await reminderDoc.ref.set(
      { sent: true, sentAt: Date.now() },
      { merge: true }
    );
  }
});
