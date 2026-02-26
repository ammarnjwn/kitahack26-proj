/**
 * Reset all players' scores and game state (Firestore).
 * Run with Node; requires Firebase Admin SDK and a service account key.
 *
 * Usage:
 *   1. Get a service account key: Firebase Console → Project Settings → Service accounts → Generate new private key.
 *   2. Save as serviceAccountKey.json in project root (or set GOOGLE_APPLICATION_CREDENTIALS to its path).
 *   3. Set FIREBASE_PROJECT_ID to your project ID (or use same as in .env EXPO_PUBLIC_FIREBASE_PROJECT_ID).
 *   4. Run: node scripts/reset-all-scores.js
 *
 * What it does:
 *   - Sets every leaderboard entry to 0 points, 0 territories claimed (keeps display names).
 *   - Deletes all documents in the "games" collection so each user gets a fresh game on next app open.
 *   - Clears all room game territory claims (roomGames collection).
 *   - Optionally sets users/user_${uid} totalPoints to 0 for uids that appear in leaderboard.
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
if (!projectId) {
  console.error('Set FIREBASE_PROJECT_ID or EXPO_PUBLIC_FIREBASE_PROJECT_ID');
  process.exit(1);
}

// Prefer explicit key file in project root, then env
const keyPath = path.join(__dirname, '..', 'serviceAccountKey.json');
if (!admin.apps.length) {
  if (fs.existsSync(keyPath)) {
    admin.initializeApp({ projectId, credential: admin.credential.cert(require(keyPath)) });
  } else {
    admin.initializeApp({ projectId });
  }
}

const db = admin.firestore();

async function resetAllScores() {
  console.log('Resetting all scores and game state...\n');

  // 1) Leaderboard: set everyone to 0 points, 0 territories
  const leaderboardSnap = await db.collection('leaderboard').get();
  const uids = [];
  for (const doc of leaderboardSnap.docs) {
    await doc.ref.update({
      territoryPoints: 0,
      territoriesClaimed: 0,
    });
    uids.push(doc.id);
  }
  console.log(`Leaderboard: reset ${leaderboardSnap.size} entries to 0 points.`);

  // 2) Games: delete all docs (app will create fresh game on next load)
  const gamesSnap = await db.collection('games').get();
  const BATCH_SIZE = 500;
  for (let i = 0; i < gamesSnap.docs.length; i += BATCH_SIZE) {
    const batch = db.batch();
    gamesSnap.docs.slice(i, i + BATCH_SIZE).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  console.log(`Games: deleted ${gamesSnap.size} game documents.`);

  // 3) World state: clear all territory/mission claims (conquered tiles on the map)
  const worldRef = db.doc('world/global');
  const worldSnap = await worldRef.get();
  if (worldSnap.exists) {
    await worldRef.set({
      territoryClaims: {},
      missionClaims: {},
      playerColors: {},
      playerNames: {},
    }, { merge: true });
    console.log('World: cleared all territory and mission claims.');
  } else {
    console.log('World: no global state document found (ok).');
  }

  // 4) Room games: clear territory and mission claims so rooms start fresh
  const roomGamesSnap = await db.collection('roomGames').get();
  for (const doc of roomGamesSnap.docs) {
    await doc.ref.update({ territoryClaims: {}, missionClaims: {} });
  }
  console.log(`Room games: cleared claims in ${roomGamesSnap.size} rooms.`);

  // 5) Optional: zero out users totalPoints (if you use users/user_${uid})
  for (const uid of uids) {
    const userRef = db.doc(`users/user_${uid}`);
    const snap = await userRef.get();
    if (snap.exists && snap.get('totalPoints') != null) {
      await userRef.update({ totalPoints: 0 });
    }
  }
  console.log('Users: ensured totalPoints=0 for leaderboard uids.\n');
  console.log('Done. All players will see a fresh game and zero scores.');
}

resetAllScores().catch((err) => {
  console.error(err);
  process.exit(1);
});
