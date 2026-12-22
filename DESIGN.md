# Design

Gym Club should feel like the lifting apps people already use (Hevy and Strong first, Fitbod and Ladder for planning), not like a dashboard. If a screen here has a well-known version there, match it before inventing something.

## Visual world

A gym log at 6 pm: one hand, sweaty, a minute between sets. Black background, big white numbers, nothing decorative. The body figure is the only illustration, and it always means "these muscles".

## Color

Colors have jobs. Tokens are at the top of `src/styles.css`, for dark and light.

- **Accent** is a person. Leighton starts blue, Kini starts pink, and either can switch to orange or purple, but never to the other's color. In a workout the accent follows whose sets are on screen. It is also what you can tap.
- **Green** is a finished set, nothing else, so nobody can pick it.
- **Gold** is a record, nothing else, so nobody can pick it either.
- **Red** removes or warns.
- Orange, purple and red letters mark warm-up, drop and failure sets, as in Strong and Hevy.

Use `--accent` for text and icons, `--fill` with `--on-fill` for solid buttons.

## Type

The phone's own font. 40px for the day on the plan, 30 for page titles, 20 for a workout or an exercise, 17 for section heads and exercise names, 16 for lists, 14 for the second line, 12 for table heads. Numbers use tabular figures so they do not jump.

## Layout

- 4px steps, 16px side padding, one column up to 560px.
- Lists run edge to edge with hairlines. No cards inside cards, no badges, no gradients, no shadows, no left stripes.
- Corners are 12px on anything you press and 16px on sheets. Circles are for people and exercise pictures.
- Touch targets are at least 44px, even when the button is drawn smaller. Sets are 48px tall.
- Pages slide in from the right, choices come up in a sheet from the bottom, and the rest timer and keypad stay docked at the bottom of a workout.

## Motion

Short and only to explain: a set filling with green, a sheet arriving, muscles lighting up after a workout. All of it is off when the phone asks for reduced motion.

## Words

Plain and short, like a training partner. Say what happened and what it means ("5 lb up. You hit 10 on every set."). No slogans, no exclamation marks, no emoji.

## Checks

Look at every change at 360 and 390px, in dark and light, as Leighton and as Kini. `impeccable detect src` should report nothing.
