# Grab the Mic - Grego Edition

A companion web app for the [Grab the Mic](https://www.luckyegg.co/products/grab-the-mic)
party game. It replaces the word cards with 12 themed expansion decks. Everything
else (grabbing the mic, singing, scoring, the mute token) happens off the app.

## What it does

1. Pick an expansion from the carousel at the top.
2. Press the button. A card flips over and shows one word and its difficulty.
3. Kids grab the mic and sing. Press again for the next word.

Not included: scores, timers, player names, accounts, sound, song lookup.

## Tech and files

Plain HTML, CSS and JavaScript (ES modules). No build step, dependencies, CDN or
web fonts. Served by GitHub Pages at `www.drfloob.com/grab-the-mic/`, so all
paths are relative. Target: iPad Safari 16+; must also work on phones and laptops.

    decks.json    the decks, owned by Grego. Never modified by code or tooling
    index.html    page skeleton and meta tags
    style.css     layout, carousel, card and animation. No per-deck rules
    app.js        state and behavior
    themes.js     per-deck colors, font and SVG art. No behavior

## Deck data

    { "difficulty_key": { "easy": { "microphones": 1, "song_options": "7+" }, ... },
      "categories": [ { "name": "Rock", "easy": [...], "medium": [...], "hard": [...] } ] }

- Carousel order is file order. Words are shown exactly as typed.
- A card is `{word, level}`. Its microphone count is `difficulty_key[level].microphones`;
  do not hardcode it. Iterate the keys of `difficulty_key` to find the levels.
- Never rely on `total_categories` or `cards_per_category`; use real lengths.
- Words repeat across decks, and can repeat within one, even at different levels.
  Treat every entry as its own card; never look a card up by its word.

### Hints (optional)

A top-level `"hints"` object maps a word to one related word. It is shared by all
decks and matched ignoring case. Missing, blank or non-text entries mean "no hint".

    "hints": { "Tomorrow": "Annie", "Thunder": "Lightning" }

### Everything deck

A built-in deck called "Everything", first in the carousel, built by app.js from
all categories. It is not stored in decks.json.

- Each word appears once, matched ignoring case, using the first spelling found.
- When decks disagree on difficulty, use the fewest microphones: with every genre
  allowed, a word is as easy as its easiest deck.
- It has its own shuffle and progress, separate from the other decks.
- Its internal id is `*`, so it can't clash with a category name. Other decks keep
  using their name as id, so progress already saved stays valid.
- Its theme is `getTheme("Everything")`. It is the default on a first visit.

## Screen

    +--------------------------------------------------+
    |  Grab the Mic  Grego Edition                [=]  |  title, menu
    |  [ Deck A ]  [ DECK B ]  [ Deck C ]  [ De        |  carousel
    |            +------------------------+            |
    |            |          WORD          |            |  card, 3:2
    |            |         mic mic        |            |
    |            +------------------------+            |
    |                 [ Flip a card ]                  |  button
    |                    12 of 50                      |
    +--------------------------------------------------+

- `100dvh` column, no page scrolling or rubber-banding, safe-area insets respected.
- Card is landscape 3:2, as large as fits: about `min(92vw, available height * 1.5)`,
  capped near 960px. It must fit at 1180x820, 820x1180, 1024x768, 390x844 and 844x390
  with the button fully visible.
- Phones (500px tall or less in landscape) use three columns instead: decks
  scrolling vertically, card at full height, then title, menu, button and count.
  Check with the browser bar showing: about 863x327 and 667x280, not the full screen.
- Full screen: on phones the first flip enters it and locks landscape where the
  browser allows (Android). The menu toggles it. iPhone Safari can't, so its menu
  says to use Add to Home Screen, which opens without browser bars.
- Always landscape on touch devices: held upright, CSS turns the whole app 90deg
  clockwise (iOS has no orientation lock for web pages). The replay dialog is in
  the top layer, so it is turned separately.
- Word starts at about 30% of card height and shrinks until it fits 80% of card
  width on one line. Refit on resize. Longest word: "Superstition"/"Frankenstein".
- Button is at least 64px tall (48px on short screens). Tapping the card does the same.
- Carousel: horizontal scroll with snap, hidden scrollbar. Each item is a
  `<button>` with a mini card back above the full deck name (may wrap to two
  lines), at least 44px. The selected one is larger with a clear ring and
  `aria-pressed="true"`, and is scrolled to center by setting the carousel's own
  scrollLeft (not `scrollIntoView`, which can move the page).
- `touch-action: manipulation`, no text selection, no tap highlight, visible
  keyboard focus.

## Behavior

State per deck: `{order: [{word, level}...], pos}` where `pos` is how many have been drawn.
Saved in localStorage under `gtm-grego-v1` with the selected deck name. All storage
access is in try/catch. A saved deck is discarded if its cards no longer match
decks.json (compare sorted word+level lists, so duplicates count).

- **Shuffle:** Fisher-Yates. No card comes up twice until the deck runs out.
- **First flip:** card starts face down showing the deck's back, then turns over (600ms).
- **Next flip:** the shown card slides off to the side and fades (about 280ms),
  revealing the deck underneath, which is a static card back. The card element then
  resets to face down with no animation, gets the new word, and flips. The new word
  must not enter the DOM until the old card is gone.
- **Double taps:** ignored while animating.
- **Deck switch:** always allowed, even mid-animation: cancel the animation, apply
  the theme, show the new deck face down. Late completions from the canceled
  animation must do nothing (use a run token). The deck keeps its place, but the
  old word is not shown, so nobody races for a stale word. Selecting the current
  deck again does nothing.
- **Reload:** restores the selected deck, with its last drawn word face up if one
  was showing. Save a `faceUp` flag for this.
- **Button labels:** "Flip a card" when face down, "Next card" when face up,
  "Shuffle and start again" when the last card is showing. That last press slides
  the card off, reshuffles, and leaves the deck face down at 0.
- **Counter:** "12 of 50", or "50 cards" at 0.
- **Animation:** Web Animations API with `.finished`, catching the cancel rejection.
- **Reduced motion:** 150ms cross-fades in place of slide and flip.
- **Screen reader:** an `aria-live="polite"` element announces "Word, N microphones"
  after the flip. Card faces are `aria-hidden`.
- **Wake lock:** request on the first tap and again when the page becomes visible;
  ignore errors and missing support.
- **Load failure:** if decks.json fails to load or parse, show a plain message in
  place of the card.
- Insert deck names and words with `textContent`, never `innerHTML`. Only theme art
  from themes.js goes through `innerHTML`.

## Menu

A burger button (at least 44x44, `aria-label="Menu"`, `aria-expanded`) at the top
right of the header opens a small panel below it with two items, icon plus label:

- **Hint** (light bulb icon). Shows the hint on the card, closes the menu.
  Disabled when the card is face down or animating ("Flip a card first") or the word
  has no hint ("No hint for this card"); that reason is a small second line.
- **Replay** (circular arrow icon). Closes the menu and opens the replay dialog.

The menu closes on an outside tap, Escape, or choosing an item. An outside tap only
closes it: it must not also flip a card or switch decks (use a transparent backdrop).
On short screens (max-height 500px) the button must not cover the carousel or shrink
the card; reserve space at the carousel's right instead.

**Hint on the card:** "Hint: Annie" on one line above the word, inside y 85-120 of the
600x400 art (about 21-30% of the card height), in `--ink`, shrinking to fit 75% of
the width. It leaves with the card and is not saved. It is announced through the
live region.

**Replay dialog:** a native `<dialog>` opened with `showModal()`. Title "Start over?".
Buttons, each at least 48px tall:

- "This deck", with the deck name and progress below, such as "Rock, 12 of 50"
- "All decks", with "All 13 decks go back to 0" below (use the real number)
- "Cancel", which has initial focus. Escape and tapping the backdrop also cancel.

"All decks" does not reset right away. It switches the same dialog to a second step:
title "Are you sure?", text "This resets all 13 decks. You can't undo it." (real
number), and buttons "Yes, reset all decks" and "Go back". "Go back" has initial
focus and returns to the first step. Escape and tapping the backdrop close the
dialog without resetting. The dialog always opens on the first step. "Yes" must not
sit where "All decks" was, so a double tap can't confirm by accident. "This deck"
has no second step.

Resetting reshuffles the deck, sets it to 0 and shows it face down, canceling any
animation in the same way as a deck switch. "All decks" does this for every deck,
including Everything, and stays on the current deck. Resetting only this deck leaves
all other progress alone.

Menu and dialog use the current deck's colors: `--card` background, `--ink` text.

## Interface between app.js and themes.js

    export function getTheme(deckName)
    // returns { stage, stageInk, card, ink, accent, button, buttonInk,
    //           font, weight, transform, face, back }

- Colors are hex strings. `stage` is the page background, `stageInk` text on it,
  `card` the face background, `ink` the word, `accent` the microphones and ring.
- `font` is a CSS font-family list, `weight` a font-weight, `transform` is
  `"none"` or `"uppercase"`.
- `face` and `back` are complete `<svg viewBox="0 0 600 400"
  preserveAspectRatio="xMidYMid slice" aria-hidden="true">` strings.
- Unknown names return a plain default theme, so new decks work right away.
- app.js sets the values as CSS variables on `<html>`: `--stage --stage-ink --card
  --ink --accent --button --button-ink --word-font --word-weight --word-transform`.
  It also updates `<meta name="theme-color">`. Carousel items show their own `back`.

Art rules:

- No `id`, `<defs>`, gradients, filters, `<text>`, `<image>` or external references.
  The same SVG appears several times on a page, so ids would collide.
- Flat shapes, small helper functions for repeats, deterministic (no Math.random).
  At most about 120 shapes per SVG.
- `back` fills the whole 600x400 with one bold centered motif that still reads at
  120px wide.
- `face` keeps the box x 70-530, y 85-325 empty for the word and microphones. Art
  lives at the edges. The face background is already `card`.
- The word needs at least 7:1 contrast with `card`; `accent` at least 3:1 with both
  `card` and `stage`; button and stage text at least 4.5:1.
- Original artwork only: no logos, characters or lookalikes.

## Deck designs

Fonts are ones built into iPadOS, with sensible fallbacks for other devices.
Colors below are starting points; adjust them to meet the contrast rules.

| Deck | Stage / card / ink / accent | Font | Face art | Card back |
|---|---|---|---|---|
| Everything | `#1a1040` / `#ffffff` / `#1a1040` / `#c2187a` | Avenir Next, heavy | Kaleidoscope: mirrored jewel-colored triangles and diamonds framing all four edges | Full-bleed kaleidoscope with 12 mirrored sectors: rings of triangles, diamonds and petals in jewel colors around a central star |
| Broadway Musicals | `#3b0a14` / `#fff4dc` / `#5a0f1c` / `#c8860d` | Didot, bold | Red curtains gathered at both sides, scalloped valance on top | Closed red curtain folds, ring of marquee bulbs around a gold star |
| 90s-2000s | `#1f1b5c` / `#e6f4ff` / `#1f1b5c` / `#e0218a` | Futura, bold | Squiggles, triangles and dots in the corners | A shiny CD made of pastel wedges on hot pink |
| Throwbacks (60s-80s) | `#4a2412` / `#fbe8c4` / `#4a2412` / `#d2521a` | Rockwell, bold | Orange, mustard and brown rainbow stripes sweeping through two corners | Vinyl record with an orange label on mustard |
| 2010s | `#12343b` / `#f4f7f5` / `#12343b` / `#e8574a` | Avenir Next, heavy | Low-poly triangles in mint, coral and navy on left and right edges | Bold chevrons with a pair of headphones |
| Christmas | `#0d3b2a` / `#fbfdfb` / `#0d3b2a` / `#c9242f` | Cochin, bold | Snowbanks and small pine trees along the bottom, snowflakes on top | Red gift wrap with a wide gold ribbon and bow |
| Halloween | `#1b1026` / `#f58a1f` / `#1b1026` / `#1b1026` on card, orange on stage | Chalkduster | Black hills, gravestones and a bare tree at the bottom, bats on top | Glowing jack-o'-lantern on purple |
| Girl Power & Power Ballads | `#5b0f4d` / `#ffe3f1` / `#5b0f4d` / `#d6187f` | Avenir Next Condensed, heavy, uppercase | Bold rays from the bottom corners, small hearts and stars | Big heart with a lightning bolt on magenta rays |
| Rock | `#141414` / `#1f1f1f` / `#ffffff` / `#ff3b2f` | HelveticaNeue-CondensedBlack, uppercase | Jagged red lightning on both sides, metal studs along the edges | Speaker cabinet: grille dots, corner caps, one large cone |
| Pop Anthems | `#0b4fd6` / `#ffe11a` / `#101010` / `#d81e2c` | Arial Rounded MT Bold | Halftone dots shrinking in from the corners, thick black border | Comic burst in red, white and yellow on halftone blue |
| Movie Soundtracks | `#20242c` / `#f3ead7` / `#20242c` / `#b3261e` | American Typewriter, bold | Black film strips with sprocket holes on top and bottom | Clapperboard on theater red |
| Summer Hits | `#006d77` / `#fff7e0` / `#075057` / `#e4572e` | Marker Felt | Layered waves on the bottom, sun in a top corner, palm leaf in the other | Big watermelon slice on turquoise |
| Bailey's Playlist 2026 | `#4a5a4c` / `#f7f1e8` / `#3c4a3e` / `#b4553a` | Noteworthy, bold | Leafy sprigs curling in from two opposite corners | Cassette tape on dusty rose with small leaves |

Where one accent cannot pass on both card and stage (Halloween), themes may add
`stageAccent`; app.js exposes it as `--stage-accent`, defaulting to `accent`.

## Build order

1. **Playable with designs:** everything above.
2. **Menu and Everything deck:** replay, hints, kaleidoscope theme.
3. **iPad polish:** home screen icon, full screen, offline play, testing on the
   real iPad.
