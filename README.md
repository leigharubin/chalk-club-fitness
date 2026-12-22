# Gym Club

A lifting log for two people. Every week has one push, one pull and one leg day, with different exercises each time, and both phones stay in step while you train.

Live at https://kinileighton.com/gym/ (a copy of `dist/` in the `wiener-dash` repo) and at https://leigharubin.github.io/chalk-club-fitness/ (published on every push to `main`).

## Work on it

```
npm ci
npm run dev                      # local app
npm test                         # planner, coach, sync and update tests
npm run site -- ../wiener-dash   # build and copy into the website repo, then commit and push there
```

`npm test` runs the sync tests against a small fake of Firebase in `scripts/mock-firebase.mjs`. To run them against the real Firebase emulator instead, set `FIREBASE_EMULATOR=http://127.0.0.1:9000/any-name`.

## How the week is planned

Each day is a list of slots (main press, shoulders, triceps and so on), and each slot has a pool of exercises in `src/data/days.ts`. A slot takes the exercise that has waited longest, counting what each of you did and not only what was planned. Main lifts come from small pools so you repeat them often enough to get stronger. Ties are settled by a hash of the week, so two phones build the same plan without asking each other. The code is `src/lib/plan.ts`.

To change what can come up, edit the pools. To add an exercise, add it to `src/data/exercises.ts` and put its id in a pool. Never rename an id: history points at it.

## How the phones stay in step

`src/lib/sync/` cuts the shared state into small documents, each with a time stamp, and the newest one wins. Three rules keep people from overwriting each other:

- Sets belong to a person, so starting, finishing or discarding only ever touches your own.
- Suggested weights are marked as suggestions and always lose to something a person typed or checked off.
- When a phone wakes up it starts a new connection, because the old one usually looks open but is dead.

New versions of the app install by themselves (`src/lib/update.ts`). The new files are downloaded first and the app reloads only once they are all there, never in the middle of a workout.

Setting or changing the password is in [SYNC_SETUP.md](SYNC_SETUP.md). How the screens should look is in [DESIGN.md](DESIGN.md).

## Credits

- Exercise animations and their stills in `public/gifs` and `public/thumbs` are © [Gym visual](https://gymvisual.com/). They are not covered by this repo and need their own license if you use them elsewhere. Exercises added since then use a drawn muscle map and written steps instead.
- Body outlines in `src/data/figure.ts` are from [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter), MIT License, © 2022 ELABBASSI Hicham.
- Icons are [Lucide](https://lucide.dev/), ISC License.
