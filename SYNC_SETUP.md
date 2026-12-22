# Password and sync

Both phones unlock with one shared password. After that they stay unlocked, also without signal, and share the plan, your sets, history and settings. Theme, sounds and whose phone it is stay on each phone.

## Set the password

1. Open https://kinileighton.com/gym/ and type the password you want.
2. Tap **Set or change the password**, then **Copy rules**.
3. In the [Firebase console](https://console.firebase.google.com/) go to **Build, Realtime Database, Rules**, paste, and tap **Publish**.
4. Back in the app, tap **Unlock**. Do this first on the phone that has your history, then on the other one.

## Change it later

Tap the cloud at the top of the plan, then **Lock this phone**, and follow the same steps with the new password. The first phone to unlock brings its history along.

## How it stays private

The password never leaves the phone and is not in this repo. The app turns it into `SHA-256("gym-club-v1:" + password)`, which is the name of your room in the database (`gymclub/<hash>/docs`). The rules open that one path and nothing else, so Firebase itself turns away a wrong password.

## If something looks out of date

The cloud at the top of the plan is quiet when all is well and says so when it is not. Tap it to see when the phones last talked, when the other phone was last open, and which version each one runs.
