# Password Lock & Automatic Live Sync Setup

Gym Club is password-protected and automatically live-syncs across every phone that unlocks it — no database URL or room code to type on either phone.

## How it works (zero secrets in the repo)
- The app points to `https://gym-club-sync-default-rtdb.firebaseio.com` by default.
- When you enter the shared password on the lock screen, the app computes `SHA-256("gym-club-v1:" + password)` in the browser and checks access to `/gymclub/<hash>/docs.json` in Firebase Realtime Database.
- Firebase Security Rules only allow reading/writing that exact `<hash>` path, so Firebase itself verifies the password without storing any secret or hash in this public repository.
- Once unlocked on a phone, it stays unlocked (including offline in the gym) and syncs sets, workout history, exercise overrides, equipment, and profile settings automatically. Theme and active profile stay per-phone.

## One-time setup (about 30 seconds)
1. Open the app (`https://kinileighton.com/gym/`) on your phone or computer.
2. Type the password you want to share with Kini into the **Enter Password** box.
3. Tap **First-time setup? Set or change the password** at the bottom of the screen, then tap **Copy Firebase Rules**.
4. Open [Firebase Console](https://console.firebase.google.com/) → **Build → Realtime Database → Rules**, paste the copied JSON, and click **Publish**.
5. Go back to the app on **your phone first** and tap **Unlock & Sync** — your existing local workout history uploads automatically.
6. Give Kini the password. She opens `https://kinileighton.com/gym/`, enters the password once, taps **Unlock & Sync**, and both phones are synced live from then on.

## Changing the password later
1. Tap **Settings → Live Sync → Lock App** on your phone.
2. Type the new password, expand **First-time setup**, copy the new Firebase Rules, and publish them in Firebase Console.
3. Unlock on both phones with the new password (the first phone to unlock uploads its history to the new room).
