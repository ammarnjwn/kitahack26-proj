# Scripts

## Reset all players' scores

Resets every player's game state and leaderboard to zero so everyone starts fresh.

**Requirements**

- Node.js
- Firebase project (same as the app)
- A **service account key** with Firestore read/write:
  1. Open [Firebase Console](https://console.firebase.google.com) → your project → **Project settings** (gear) → **Service accounts**.
  2. Click **Generate new private key** and save the JSON file.
  3. Put the file in the project root as `serviceAccountKey.json` (this path is in `.gitignore` so it won't be committed).

**Run**

From the project root:

```bash
# Install dependencies once (adds firebase-admin)
npm install

# Set project ID (use your Firebase project ID, or the one from .env EXPO_PUBLIC_FIREBASE_PROJECT_ID)
# Windows (PowerShell):
$env:FIREBASE_PROJECT_ID="your-project-id"; npm run reset-scores

# Windows (CMD):
set FIREBASE_PROJECT_ID=your-project-id && npm run reset-scores

# macOS / Linux:
FIREBASE_PROJECT_ID=your-project-id npm run reset-scores
```

If you have `serviceAccountKey.json` in the project root, the script will use it. Otherwise set `GOOGLE_APPLICATION_CREDENTIALS` to the full path of your key file.

**What gets reset**

- **Leaderboard:** All entries set to 0 points and 0 territories claimed (names kept).
- **Games:** All documents in the `games` collection are deleted; each user gets a new game the next time they open the app.
- **World:** All territory and mission claims (conquered tiles on the map) are cleared.
- **Room games:** Territory and mission claims are cleared so room play starts fresh.
- **Users:** `totalPoints` set to 0 for any user that had a leaderboard entry.
