# Live Sync Setup (Firebase Realtime Database)

Live Sync lets Leighton and Kini use Gym Club on two phones at the same time — sets, workout history, exercise swaps, equipment toggles, and profile calibration updates sync in near real time (and queue offline until reconnected). Theme and the active profile switcher stay per-phone.

Sync uses Firebase Realtime Database's free Spark plan over plain HTTPS + Server-Sent Events (no login or backend server required).

## 1. Create a Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com/) and click **Create a project** (or **Add project**).
2. Name it (e.g. `gym-club-sync`). You can disable Google Analytics.

## 2. Create a Realtime Database

1. In the left sidebar, open **Build → Realtime Database** and click **Create Database**.
2. Choose a region near you (e.g. United States).
3. Start in **locked mode** (you will set the rules in the next step).
4. Copy the database URL shown at the top of the Data tab — it looks like:
   ```
   https://your-project-default-rtdb.firebaseio.com
   ```
   *(Non-US regions look like `https://your-project-default-rtdb.europe-west1.firebasedatabase.app`.)*

## 3. Generate a room code and set Database Rules

1. Open Gym Club on one phone → **Settings → Live Sync** → tap **Generate** to create a long random room code (or pick your own 12–64 character secret using letters, numbers, `-`, or `_`).
2. In Firebase Console, open the **Rules** tab of your Realtime Database, replace the rules with the snippet below (substituting your generated room code), and click **Publish**:

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "gymclub": {
      "PASTE_YOUR_ROOM_CODE_HERE": {
        "docs": {
          ".read": true,
          ".write": true
        }
      }
    }
  }
}
```

> Why this is safe: `.read`/`.write` are `false` at the root so nobody can list rooms or touch anything outside your exact random room path. Treat the room code like a shared password between the two phones.
>
> Optional: if you prefer to protect the room with a database secret / token instead, set `.read` / `.write` to `auth != null` and paste the token in the **Auth token (optional)** field in Settings.

## 4. Connect both phones

On **both** Leighton's and Kini's phones:

1. Open **Settings → Live Sync**.
2. Paste the **Firebase Realtime Database URL**.
3. Enter the exact same **Room code**.
4. Leave **Auth token** blank (unless your rules require one).
5. Tap **Turn Sync On**.

The pill next to **Live Sync** (and the small dot next to `Leighton & Kini` in the header) turns **green (`Connected`)**.

- The first phone uploads its existing history and settings.
- When the second phone joins the room, its workout history is merged in while the room's profile settings take precedence.
- If a phone loses signal in the gym, edits stay saved locally (`Offline · N to send`) and sync automatically when signal returns.

## Local testing (without Firebase)

You can run a local mock Firebase Realtime Database server included in this repo:

```bash
node scripts/mock-firebase.mjs --port 9000
```

Then enter `http://localhost:9000` (or `http://<your-computer-LAN-IP>:9000` from a phone on the same Wi-Fi) as the database URL in **Settings → Live Sync**.
