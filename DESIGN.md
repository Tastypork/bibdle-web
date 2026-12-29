---
name: Bibdle
description: Five daily Bible puzzles in a Discord Activity, laid out as a phone app and drawn as a meadow fair.
colors:
  # Surfaces, light scheme
  ground: "#e6eac6"
  paper: "#f5f4e1"
  paper-raised: "#fbfaee"
  paper-sunk: "#e9e8cf"
  veil: "rgba(26, 18, 16, 0.5)"
  # Ink, light scheme
  ink: "#231a12"
  ink-2: "#54463a"
  ink-3: "#6f6050"
  edge: "#231a12"
  hair: "rgba(35, 26, 18, 0.16)"
  # Brand, same in both schemes
  gold: "#e8c04a"
  gold-hi: "#f3d470"
  gold-lo: "#c99a26"
  on-gold: "#231a12"
  flame: "#e78d48"
  flame-core: "#fcf04c"
  # Result states, sampled from the box and tile art, same in both schemes
  green: "#33a357"
  yellow: "#e8c04a"
  orange: "#cb7c3f"
  red: "#d23232"
  gray: "#8d8d8d"
  miss: "#7b706c"
  unstated: "#b9b3a8"
  white-tile: "#f1f1db"
  danger: "#a3271f"
  danger-wash: "#f6d9d2"
  # Surfaces and ink, dark indigo scheme
  ground-dark: "#1a1930"
  paper-dark: "#25233d"
  paper-raised-dark: "#2f2c4a"
  paper-sunk-dark: "#1b1a2e"
  veil-dark: "rgba(8, 7, 16, 0.68)"
  ink-dark: "#f2f0da"
  ink-2-dark: "#cdcabb"
  ink-3-dark: "#aba89b"
  edge-dark: "#0b0a14"
  hair-dark: "rgba(242, 240, 218, 0.16)"
  danger-dark: "#ff9d8f"
  danger-wash-dark: "#4a211c"
  unstated-dark: "#8f8a80"
  # Game colour sets. The live properties are --game, --game-field, --game-deep, switched by [data-game].
  game-default: "#7c8a56"
  game-default-field: "#dfe6ba"
  game-default-deep: "#5d6a3d"
  game-default-dark: "#5d6a3d"
  game-default-field-dark: "#333d2a"
  game-classic: "#516a96"
  game-classic-field: "#c0cde4"
  game-classic-deep: "#435379"
  game-classic-dark: "#435379"
  game-classic-field-dark: "#2b3656"
  game-quote: "#cb9e7b"
  game-quote-field: "#f0dcc9"
  game-quote-deep: "#a37e64"
  game-quote-dark: "#8a6850"
  game-quote-field-dark: "#4b392f"
  game-emoji: "#9682ab"
  game-emoji-field: "#ddd4ea"
  game-emoji-deep: "#796889"
  game-emoji-dark: "#6b5a7d"
  game-emoji-field-dark: "#3b3352"
  game-verse: "#a5c561"
  game-verse-field: "#dcebb6"
  game-verse-deep: "#849c4d"
  game-verse-dark: "#6d8340"
  game-verse-field-dark: "#35452a"
  game-scripture-or-shakespeare: "#b79a94"
  game-scripture-or-shakespeare-field: "#ecdcd7"
  game-scripture-or-shakespeare-deep: "#937b75"
  game-scripture-or-shakespeare-dark: "#7d6660"
  game-scripture-or-shakespeare-field-dark: "#46383b"
  # Literals in the stylesheets, not custom properties
  meadow-sky: "#cfe0c0"
  wood-frame: "#6e461e"
  medal-silver: "#cfd3d6"
  medal-bronze: "#dba878"
  badge-night: "#1a1428"
  badge-cream: "#f4ead2"
  reveal-disc: "#f4efe0"
typography:
  display:
    fontFamily: "Fredoka, ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.1
  headline:
    fontFamily: "Fredoka, ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    lineHeight: 1.15
  title-lg:
    fontFamily: "Fredoka, ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.15
  title:
    fontFamily: "Fredoka, ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.1
  button:
    fontFamily: "Fredoka, ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.4
  row:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.25
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
  status:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.25
  tab:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.2
  micro:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  passage:
    fontFamily: "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', 'Noto Serif', Georgia, serif"
    fontSize: "1.0938rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  card: "18px"
  card-compact: "16px"
  ctl: "14px"
  row: "12px"
  sm: "10px"
  sheet: "24px"
  focus: "6px"
  pill: "999px"
spacing:
  "2": "2px"
  "4": "4px"
  "6": "6px"
  "8": "8px"
  "10": "10px"
  "12": "12px"
  "14": "14px"
  gutter: "14px"
  gutter-game: "12px"
  gutter-game-wide: "16px"
  gutter-desktop: "28px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    typography: "{typography.button}"
    rounded: "{rounded.ctl}"
    padding: "0 18px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.gold-hi}"
  button-secondary:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.ctl}"
    padding: "0 18px"
    height: "46px"
  button-secondary-hover:
    backgroundColor: "{colors.paper}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    padding: "0 18px"
    height: "46px"
  button-sm:
    rounded: "{rounded.row}"
    padding: "0 12px"
    height: "36px"
  button-lg:
    rounded: "{rounded.ctl}"
    padding: "0 22px"
    height: "52px"
  icon-button:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "44px"
  icon-button-hover:
    backgroundColor: "{colors.hair}"
  icon-button-float:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "44px"
  segmented:
    backgroundColor: "{colors.paper-sunk}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    rounded: "{rounded.ctl}"
    padding: "3px"
  segment-on:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    rounded: "{rounded.sm}"
    height: "38px"
  pill-stat:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 11px 0 8px"
    height: "32px"
  pill-topic:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "40px"
  pill-topic-on:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
  pill-hint:
    backgroundColor: "{colors.game-default-field}"
    textColor: "{colors.ink}"
    typography: "{typography.status}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  today-row:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "6px 8px 6px 14px"
    height: "58px"
  stall-card:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.card}"
  stall-field:
    backgroundColor: "{colors.game-default-field}"
  stall-go:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "36px"
  stall-go-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
  plate:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.card-compact}"
    height: "56px"
  prompt-card:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "10px 12px"
  guess-row:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.row}"
    rounded: "{rounded.ctl}"
    height: "44px"
  tile:
    typography: "{typography.micro}"
    width: "60px"
  field:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.ctl}"
    padding: "0 12px"
    height: "48px"
  combo-row-active:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    rounded: "{rounded.sm}"
    height: "44px"
  choice:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.card}"
    padding: "8px"
    height: "68px"
  tabbar:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-2}"
    typography: "{typography.tab}"
    padding: "4px 8px"
    height: "58px"
  tab-on:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    rounded: "{rounded.pill}"
    width: "58px"
    height: "30px"
  topnav-tab-on:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "42px"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    width: "min(100%, 560px)"
  board-frame:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.sheet}"
    padding: "14px 16px 0"
    width: "min(calc(100% - 48px), 660px)"
  board-row:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.row}"
    rounded: "{rounded.card-compact}"
    padding: "8px 12px 8px 8px"
    height: "62px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.row}"
    rounded: "{rounded.ctl}"
    padding: "10px 16px"
  reveal-round:
    backgroundColor: "{colors.reveal-disc}"
    rounded: "{rounded.pill}"
    width: "min(300px, 68%, 36dvh)"
---

# Design System: Bibdle

## Overview

**Creative North Star: "The Meadow Fair"**

Bibdle is a phone app that sits in a drawn meadow. The structure is the one a phone user already knows: a band at the top, a column of cards, a tab bar at the bottom, sheets that rise over the screen. The drawing supplies the place. Each of the five games is a fair stall, the sheep guide stands in the meadow band and says what to do next, and results are drawn boxes and tiles.

The interface takes its materials from the art. The outline is the art's ink line at 2px. Buttons are the drawn gold key with a short ink lip under it. Paper surfaces are the cream of the drawn panels over a paper texture. Each game owns one colour, used as a whole field behind its stall and behind its game screen. In the dark scheme the paper becomes indigo, the meadow and the game backdrops lose their daylight, and the art, the gold, and the result colours stay as drawn.

The app is dense where the game needs it (six tiles across a 360px screen, text down to 11px) and roomy on Today, where five stall cards share the screen equally. Text never sits directly on a drawing. On the meadow it sits in a paper pill or the sheep's speech bubble.

**Key Characteristics:**
- App structure first: band, cards, tab bar, sheets. The page never scrolls.
- One 2px ink outline on every container and control.
- One hard ink lip under push buttons and pressable cards. It moves down on press.
- Gold for the next action and the current selection.
- One colour field per game, switched by `data-game`.
- Fredoka for names and counts, the device's fonts for the rest, a serif for Bible text.
- Drawn raster art for stalls, boxes, tiles, the sheep, and the reveal. Outline SVG icons for controls.

## Colors

Warm paper and ink brown by day, indigo by night, with wordmark gold for action and five muted game colours used as fields.

### Primary
- **Wordmark Gold** (`gold`, #e8c04a): the primary button, the active tab pill, the selected segment and topic, the Play pill on the next stall, revealed letters, the highlighted row in the name list, the completed day strip, text selection, and the input focus ring. Text on gold is always `on-gold` (#231a12), in both schemes.
- **Gold Highlight** (`gold-hi`, #f3d470): hover fill for the primary button and for a stall's Play pill.
- **Gold Shade** (`gold-lo`, #c99a26): the underline of the quiet button, the caret, and native form accents.

### Secondary
The five game colours. Each game sets three properties through `[data-game]`: `--game` (the ground under the stall), `--game-field` (the field behind it), and `--game-deep`. Fields fill the square behind a stall on its card, the header plate, the top of the game screen, hint pills, shown emoji slots, and the whole game screen from tablet size up.
- **Classic Blue** (`game-classic` #516a96, field #c0cde4): dark scheme #435379 on #2b3656.
- **Quote Clay** (`game-quote` #cb9e7b, field #f0dcc9): dark scheme #8a6850 on #4b392f.
- **Emoji Violet** (`game-emoji` #9682ab, field #ddd4ea): dark scheme #6b5a7d on #3b3352.
- **Verse Leaf** (`game-verse` #a5c561, field #dcebb6): dark scheme #6d8340 on #35452a.
- **Scripture or Shakespeare Plum** (`game-scripture-or-shakespeare` #b79a94, field #ecdcd7): dark scheme #7d6660 on #46383b.
- **Meadow Default** (`game-default` #7c8a56, field #dfe6ba): used when no game is set. Dark scheme #5d6a3d on #333d2a.

`--game-deep` is declared for each game in the light scheme only and no stylesheet reads it yet.

### Tertiary
Result colours. They are sampled from the drawn boxes and tiles, which are raster art, so these tokens name what the art shows. No stylesheet reads them directly.
- **Green** (`green`, #33a357), **Yellow** (`yellow`, #e8c04a, the same value as gold), **Orange** (`orange`, #cb7c3f), **Not Solved Red** (`red`, #d23232), **Not Played Gray** (`gray`, #8d8d8d): the five box colours. On Classic, Quote and Verse, green is a solve in 1 or 2 guesses, yellow in 3 or 4, orange in 5 or 6, and red is a miss. Emoji is pass/fail: a solve on any guess from 1 to 6 is a green box and ✓, a miss after 6 guesses is a red box and ✗, and Emoji never uses yellow or orange. Scripture or Shakespeare is 3 right green, 2 yellow, 1 orange, and none red.
- **Tile Miss** (`miss`, #7b706c), **Not Stated** (`unstated`, #b9b3a8, dark #8f8a80), **Verse White** (`white-tile`, #f1f1db): tile fills.
- **Flame** (`flame` #e78d48, core `flame-core` #fcf04c): the streak flame icon.
- **Error Red** (`danger` #a3271f on `danger-wash` #f6d9d2; dark #ff9d8f on #4a211c): the note above the guess row when a guess is refused.

### Neutral
- **Meadow Ground** (`ground`, #e6eac6; dark #1a1930): the page, under a paper texture image.
- **Paper** (`paper`, #f5f4e1; dark #25233d): the tab bar, the top bar, sheets, the board frame interior, the Play pill at rest.
- **Raised Paper** (`paper-raised`, #fbfaee; dark #2f2c4a): cards, guess rows, the input, secondary buttons, floating icon buttons.
- **Sunk Paper** (`paper-sunk`, #e9e8cf; dark #1b1a2e): the segmented track, blank letter slots, hidden emoji slots, list rows inside the reveal, the guess number disc.
- **Ink** (`ink`, #231a12; dark #f2f0da): text. `ink-2` (#54463a; dark #cdcabb) for secondary text, `ink-3` (#6f6050; dark #aba89b) for placeholders, chevrons, and tile captions.
- **Edge** (`edge`, #231a12; dark #0b0a14): every outline and every lip. In the dark scheme it is darker than the surfaces, so the line reads as a cut edge.
- **Hairline** (`hair`, rgba(35, 26, 18, 0.16); dark rgba(242, 240, 218, 0.16)): dividers inside sheets, the sheet grip, the border of name rows, icon button hover, skeletons.
- **Veil** (`veil`, rgba(26, 18, 16, 0.5); dark rgba(8, 7, 16, 0.68)): the scrim behind a sheet.

### Fixed colours
Some elements keep one colour in both schemes because they sit on art or copy a drawn object. These are literals in the stylesheets.
- Paper pills on the meadow, the speech bubble, the splash label, and the minimized tile's box strip: #231a12 on #fbfaee.
- Meadow sky behind the band art (`meadow-sky`, #cfe0c0).
- Board frame wood (`wood-frame`, #6e461e).
- Rank discs: gold for first, `medal-silver` (#cfd3d6) for second, `medal-bronze` (#dba878) for third, each with an inset 2px ring in #231a12.
- Streak badge: `badge-cream` (#f4ead2) on `badge-night` (#1a1428) with a 2px ring of raised paper.
- The disc behind the reveal picture (`reveal-disc`, #f4efe0).

### Named Rules
**The Field Rule.** A game colour fills an area. It is never a text colour, an outline colour, or a button fill.

**The Gold Means Next Rule.** Gold marks the next action and the current selection. On Today only the next unfinished game gets a gold Play pill; the others are paper. Practice mode is the exception: every Play pill is gold there.

**The Art Stays As Drawn Rule.** The dark scheme recolours surfaces, ink, and game fields. It does not recolour art, gold, or result colours. The meadow band gets an indigo wash (rgba(30, 29, 50, 0.42) to 0.66) and the game backdrop is dimmed with brightness(0.58) saturate(0.82).

## Typography

**Display Font:** Fredoka, bundled at weights 600 and 700 (with ui-rounded, SF Pro Rounded, Arial Rounded MT Bold as fallbacks)
**Body Font:** the device's system UI stack (system-ui, -apple-system, Segoe UI, Roboto, Noto Sans, Helvetica Neue, Arial)
**Reading Font:** the device's serif (Iowan Old Style, Palatino Linotype, Palatino, Book Antiqua, Noto Serif, Georgia)

**Character:** Fredoka's round, heavy letters match the hand lettering of the wordmark and carry names, headings, button labels, and counts. Everything a player reads at length uses the font the phone already uses. Bible and Shakespeare passages are set in a serif so quoted text looks different from interface text.

### Hierarchy
- **Display** (Fredoka 700, 1.875rem, 1.1): the answer name on the reveal. 1.5rem when the viewport is under 480px tall.
- **Headline** (Fredoka 700, 1.625rem, 1.15): the title of a tab screen. Other headings step down from it: guide topic 1.5rem, empty and error states 1.375rem, sheet titles and the result heading 1.3125rem, the puzzle number on Today 1.25rem.
- **Title** (Fredoka 600 to 700, 1.125rem, 1.1): game names on stall cards (600) and on the header plate (700). The prompt question is 1.0625rem.
- **Button** (Fredoka 600, 1.0625rem, 1): button labels, answer choices, the next-game label, desktop top tabs. Small buttons 0.9375rem, large 1.1875rem.
- **Body** (system 400, 1rem, 1.4): paragraphs and the text input. Guide prose is 0.9688rem at 1.5 with a 64ch cap.
- **Row** (system 600 to 700, 0.9375rem, 1.25): guess names, leaderboard names, name list rows, the toast.
- **Label** (system 600 to 700, 0.875rem): segments, topic pills, stat pills.
- **Status** (system 400, 0.8125rem, 1.25, in `ink-2`): the line under a game name, leaderboard notes, the date, hint pills. This is the most used size in the build.
- **Tab** (system 600, 0.75rem, 1.2): tab bar labels, the header plate's second line, guess numbers.
- **Micro** (system 600, 0.6875rem, 1.2, letter-spacing -0.02em): tile category captions and tile values. 11px is the floor.
- **Passage** (serif 400, 1.0938rem, 1.5, `text-wrap: pretty`): quoted text. 1.25rem in Scripture or Shakespeare and from 700px by 700px up. Verse references on the reveal are serif italic at 1.0625rem.

All counts use tabular figures. Headings use `text-wrap: balance`.

### Named Rules
**The Three Weights Rule.** The build uses 400, 600, and 700 and nothing else. Fredoka is only loaded at 600 and 700, so it is never set lighter.

**The Full Name Rule.** "Scripture or Shakespeare" is never cut or abbreviated. On the phone header plate it drops to 0.9375rem and wraps to two lines on its stall card instead.

**The Plain Case Rule.** No uppercase labels and no added letter-spacing. The only tracking in the build is the slight negative on 11px tile text.

## Layout

The page is a fixed frame the size of the visual viewport and never scrolls. `html`, `body`, and `#root` hide overflow, and the body follows the on-screen keyboard through `--vv-height` and `--vv-offset-top`. Content that can be longer than its space sits in a scroll panel: touch scrolling, no scrollbar, and a 22px fade at the top or bottom edge while more content lies in that direction. All four safe-area insets are respected.

Spacing has one named token, the gutter (`--gutter`, 14px; 12px on the game screen; 16px on the game screen from 700px wide). Gaps between items run on 2, 4, 6, 8, 10, 12, 14px, with 8px between cards and 6px between rows the most common. Buttons are 46px tall, and icon buttons, list rows, guess heads, and suggestion rows are 44px. Three controls are drawn smaller and extend their touch area to 44px or more with an unseen 4px margin above and below: segments (38px), topic pills (40px), and small buttons (36px). The letter index in the name list is 26px wide, as on a phone's contact list.

Screens by size:
- **Portrait phone (base, 360 by 640 floor).** Today is a column: the meadow band (height `clamp(132px, 21dvh, 196px)` plus the top inset), the Today row (58px), five stall cards sharing the remaining height equally (8px apart, at most 112px each), and the tab bar. A game screen is a header (`clamp(92px, 15dvh, 148px)` tall, backdrop art fading into the paper), the prompt card, the guess list, and the guess row pinned at the bottom. Content columns cap at 620px, tab screens at 680px.
- **Keyboard up.** While the player types, the game header folds to a 44px plate with no backdrop, long prompts clamp to two lines, and closed guess rows show small tile chips so the list stays in view.
- **Small portrait (`max-height: 700px` and portrait).** The band is a fixed 136px, the Today row 52px, card gaps 6px, the game header 72px, share buttons 42px, emoji slots 46px.
- **Narrow phones.** At 379px and under, guess chips shrink to 20px. At 380px and under, leaderboard boxes shrink to 20px. At 420px and under, the two answer choices stack icon over label.
- **Landscape phone (`max-height: 480px` and landscape).** Today becomes two columns: the meadow on the left with a rounded right edge, the Today row and stalls on the right. Stall cards drop to a 14px radius and a 2px lip. Tabs lay icon and label side by side at 40px. The game screen puts the prompt on the left and the guesses and guess row on the right. Sheets take the full height with 16px top corners.
- **Tablet (`min-width: 600px`).** Today keeps the phone column, centred at 620px, and the meadow switches to the landscape drawing. From 700px by 560px the game screen fills with the game field and backdrop, and the board sits in a wooden frame 660px wide. From 700px by 700px every guess row stays open and tiles grow to 68px.
- **Desktop (`min-width: 900px` and `min-height: 560px`).** The tab bar is replaced by a top bar with the wordmark and pill tabs. Today's stalls stand side by side as five tall cards (art on top, name, full-width Play pill) in a column up to 1120px, and the band grows to `clamp(170px, 30dvh, 280px)`. Sheets become centred dialogs (up to 560px wide, 640px for the reveal, and 760px tall), and the name list opens as a side panel on the right (`min(440px, 42vw)`).
- **Minimized.** Under 260px wide or 200px tall, or when Discord reports its picture-in-picture layout, the app shows only the wordmark and today's five boxes over the meadow.

### Named Rules
**The No Page Scroll Rule.** The page never scrolls and never shows a scrollbar. Only panels scroll, and a fading edge is the only sign of more content.

**The Reflow Rule.** When space runs out, the layout changes shape: columns split, the header folds, rows close to chips. Type does not drop below 11px to make things fit.

## Elevation & Depth

Depth is drawn, not lit. A surface is a flat paper fill with a 2px ink outline. Things that push carry a hard ink lip under them, the same lip the button art is drawn with. Soft shadow is kept for things that float over the screen.

### Shadow Vocabulary
- **Lip** (`--lip`, `box-shadow: 0 3px 0 var(--edge)`): under medium and large buttons, stall cards, the two answer choices, and the next-game card. On press the element moves down 2px and the lip shrinks to `0 1px 0 var(--edge)` over 90ms.
- **Short lip** (`box-shadow: 0 2px 0 var(--edge)`): the same device on smaller things: small buttons, floating icon buttons, the Play pill, and stall cards on a landscape phone.
- **Lift** (`--lift`, `box-shadow: 0 10px 22px -12px rgba(26, 18, 16, 0.45)`; dark `0 12px 26px -12px rgba(0, 0, 0, 0.7)`): dialogs and the side panel on wide screens, the toast, and the suggestion list above the guess field.
- **Phone sheet** (`box-shadow: 0 -12px 30px -18px rgba(0, 0, 0, 0.55)`): the upward shadow of a bottom sheet.
- **Board frame** (`box-shadow: 0 0 0 2px #231a12, inset 0 0 0 2px #231a12, 0 18px 30px -16px rgba(26, 18, 16, 0.6)`): ink lines inside and outside the 10px wood border, plus one soft shadow under the frame.
- **Rings** (`inset 0 0 0 2px var(--edge)`): the outline of a filled chip that sits inside another control, such as the selected segment, a revealed letter, and the top three rank discs.
- **Focus** (`outline: 3px solid var(--ink)`, offset 2px; gold in the dark scheme): keyboard focus on any control. The guess field shows `0 0 0 3px var(--gold)` while focused.

### Named Rules
**The Lip Rule.** A lip means "this pushes". Buttons, stall cards, answer choices, and the next-game card have one. Cards that only show information have the outline alone. Controls that switch a view (tabs, segments, topic pills, list rows) show their state with a gold fill and have no lip.

**The Float Rule.** A soft shadow belongs only to something that floats over the screen: a sheet, a dialog, the toast, the suggestion list, the board frame. Cards on the page cast none.

## Shapes

Everything is rounded and outlined. Radii step with size: 24px for sheets and the board frame, 18px for cards (`--r-card`: stall cards, the Today row, prompt cards, answer choices, guide pictures), 16px for compact cards (the header plate, the speech bubble, leaderboard rows, the next-game card), 14px for controls (`--r-ctl`: buttons, the guess field, the segmented track, guess rows, the toast), 12px for small buttons and list rows, 10px for chips inside a control. Pills (999px) are used for stat pills, topic pills, hint pills, the Play pill, and the active tab. Circles are used for icon buttons, avatars, rank discs, guess numbers, and guess pips.

The outline is `--line` (2px) in `edge`, solid. A dashed 2px line in `ink-3` marks a slot that is waiting: a hidden emoji and the result card while it is being drawn. Hairlines (1px, `hair`) appear only inside sheets, as the footer divider and the border of name rows.

A stall's colour field is a flat field of `--game-field` with a curved ground of `--game` rising from the bottom edge (a radial gradient with a hard stop), so the stall stands on a small hill. The field is separated from the card's text by a 2px ink line.

Icons are outline SVGs on a 24px grid with a 2.2px round stroke in the current text colour. The streak flame is the one filled icon.

### Named Rules
**The Ink Line Rule.** Every card and control is closed by a solid 2px line in `edge` (`--line`). Nothing is separated from the page by a fill alone, except chips that sit inside an outlined control.

## Components

### Buttons
Round Fredoka labels on a drawn key.
- **Shape:** 14px radius, 2px ink outline, 46px tall, 0 18px padding, 8px between icon and label. Small is 36px tall with a 12px radius and a 2px lip. Large is 52px tall.
- **Primary:** gold fill, ink text, 3px lip. One per view.
- **Secondary:** raised paper fill, ink text, 3px lip. Hover fill is paper.
- **Quiet:** no fill, no outline, no lip. Underlined label with a 2px `gold-lo` underline at 4px offset. It is defined in the kit and no screen uses it yet.
- **Hover / Press / Disabled:** hover lightens the fill over 140ms (only on devices that hover). Press moves the button down 2px and shrinks the lip to 1px over 90ms. Disabled is 50% opacity.
- **Icon button:** a 44px circle. Plain has no outline and a hairline hover fill. Float (the back and help buttons over the game backdrop) is raised paper with the outline and a 2px lip. Both scale to 0.94 on press.
- **Satchel button:** the drawn satchel, 48px, beside the guess field. It scales to 0.92 on press.

### Pills
- **Stat pill:** 32px tall, 2px outline, ink on cream in both schemes, bold 0.875rem with tabular figures. Used on the meadow for the streak (flame art plus a Fredoka count) and the countdown (clock icon). The practice marker is the same pill filled gold.
- **Topic pill:** 40px tall, raised paper, 2px outline. The selected topic is gold. They sit in a row that scrolls sideways.
- **Hint pill:** 28px tall, filled with the game field, no outline. Label in `ink-2` at 600, value at 700. The written hint is a full-width block with a 12px radius.
- **Segmented control:** a sunk paper track (14px radius, 2px outline, 3px padding) with equal segments 38px tall. The selected segment is gold with an inset 2px ink ring and a 10px radius.
- **Streak badge:** cream on near-black, 22px tall (18px on avatars), with a 2px ring of raised paper.
- **Guess pips:** 9px circles with a 1.5px ink line, filled ink when used.

### Cards and Stalls
- **Stall card:** the main control on Today. A full-width button with an 18px radius, 2px outline, 3px lip, raised paper fill. Left: the stall art on its game field (aspect 1.12, at most 34vw wide), divided by a 2px line. Middle: the game name (Fredoka 600, 1.125rem) and a status line. Right: a Play or Resume pill, or the result box (40px) with a chevron once the game is finished. The pill is a label inside the card, not a second target: 36px tall, paper fill, 2px lip, gold for the next game. Unavailable cards drop to 55% opacity.
- **Today row:** a 58px card with the puzzle number, the date, and today's five boxes at 28px. It has the outline and no lip. When all five are done it takes a 28% gold wash.
- **Header plate:** the stall card in small, centred in the game header: the stall on its field (64px wide), the game name, the puzzle number, and the guess pips. 16px radius, outline only.
- **Prompt card:** the question, with letter slots, emoji slots, hints, or a passage. 18px radius, outline only, 10px 12px padding.
- **Speech bubble:** cream, 2px outline, 16px radius, with a small square tail toward the sheep. System 600 at 0.8438rem.
- **Next-game card:** a 52px pressable row on the result: the next stall on its field (68px), a Fredoka label, a chevron. 16px radius, 3px lip.
- **State message:** a drawn picture (18px radius, outlined), a heading, one sentence capped at 34ch, and an optional primary button, centred.

### Inputs
- **Guess field:** 48px tall, raised paper, 2px outline, 14px radius, 1rem system text, placeholder in `ink-3`. Focus adds a 3px gold ring outside the outline.
- **Suggestion list:** opens above the field. Raised paper, 2px outline, 14px radius, lift shadow, 4px padding, at most `min(292px, 44dvh)` tall. Rows are 44px with a 10px radius. The highlighted row is gold. Names already guessed are struck through in `ink-3` with the words "already guessed".
- **Error note:** `danger` text on `danger-wash`, 10px radius, above the guess row. The guess row shakes for 340ms when a guess is refused.
- **Answer choices (Scripture or Shakespeare):** two equal buttons, 68px tall, 18px radius, 3px lip, Fredoka 600. Hover fills with the game field.

### Navigation
- **Tab bar:** paper with a 2px ink line on top, equal columns, pinned at the bottom above the safe area. Each tab is at least 50px tall: an icon in a 58 by 30px pill over a 0.75rem label in `ink-2`. The current tab's pill is gold with the ink outline and its label is ink. The pill colour changes over 200ms. Three tabs in a server (Today, Leaderboard, Guide), two in practice mode and in direct messages.
- **Top bar (desktop):** paper with a 2px ink line below, the wordmark at 34px, and pill tabs 42px tall in Fredoka 600. The current tab is gold with the outline. Others get a hairline hover fill.
- **Screen title:** a Fredoka 700 heading at 1.625rem, with an optional control under it (the leaderboard's period segments).

### Sheets
A sheet is a paper panel over a veil. It holds the name list, help, the reveal, and the day card.
- **Phone:** rises from the bottom, up to 560px wide, 24px top corners, 2px outline on three sides, a 40 by 5px hairline grip, a title row (Fredoka 700, 1.3125rem) with a close button, a scrolling body, and an optional footer above the safe area with a hairline divider. It can be dragged down by its header to close (past 110px, or 40px with a quick flick). Tapping the veil or pressing Escape closes it. Focus is trapped inside.
- **Wide (900px and up):** a centred dialog with a full outline, 24px corners, and the lift shadow. The name list is a side panel on the right with rounded left corners.
- **Motion:** in 320ms ease-out from 60% down (dialog: 18px and 0.98 scale; side panel: from the right), veil 200ms, out 180ms ease-in.
- **Name list:** a search field, a testament segmented control, names grouped by letter in a grid of 44px rows (1px hairline border, 12px radius, gold on press or hover), and a letter index on the right edge.

### Tiles and Guess Rows
- **Guess row:** a raised paper card with a 14px radius and the outline. Its head is 44px: a numbered disc on sunk paper, the guessed name (system 600, 0.9375rem), and a chevron. Newest guess first.
- **Closed row (Classic):** shows the six results as 22px tile chips beside the name. Tapping the head opens it.
- **Open row (Classic):** six columns, each with a category caption (11px, `ink-3`), a square tile up to 60px (68px on wide screens), and the guessed value under it (11px, up to three lines). Rows open over 240ms.
- **Tile:** drawn raster art, one per result: match (green, check), partial (yellow, dash), miss (gray, cross), not stated, and Verse's white tile. Scripture or Shakespeare uses a drawn right and wrong mark. An Era tile can carry a drawn earlier or later arrow. Every tile has a spoken name. Colour is never the only signal.
- **Plain row (Quote, Emoji, Verse):** the name, a few words about the result, and one 30px tile at the right. Verse rows are 52px with two lines.
- **New guess motion:** the row drops in over 320ms, then its tiles turn over one after another (460ms each, 80ms apart) and their values fade in.
- **Letter slots:** 24 by 30px, 7px radius. Blank slots are sunk paper with a 3px hairline underline inside. Revealed letters are gold with an inset ink ring and a Fredoka 700 letter.
- **Emoji slots:** 52px, 14px radius, outlined, filled with the game field. A hidden slot is sunk paper with a dashed `ink-3` line and a question mark.

### Reveal
A full-height sheet that covers the board when a game ends. It cannot be dismissed except by its button.
- **Round picture:** layered drawn art in a square of `min(300px, 68%, 36dvh)`: a burst, the answer's portrait (or the game's stall) in a circular window, an outline ring, confetti for a solve or drizzle for a miss, and the sheep at the lower right.
- **Text:** the answer in Fredoka 700 at 1.875rem, a verdict line in Fredoka 600 at 1rem in `ink-2`, then facts: a description capped at 36ch, a serif italic reference, emoji meanings or round results as rows on sunk paper. A finished Emoji verdict is ✓ when solved and ✗ when missed.
- **Footer:** one large primary button across the width.
- **Motion:** the burst spins in over 900ms, the window pops at 80ms, confetti falls from 160ms, the sheep pops at 380ms, and the text rises in from 260ms.

### Result
The heading with the earned box, a Card or Your guesses segmented control, the drawn 1200 by 1200 card (or a dashed placeholder while it is drawn), today's row of boxes with one line of text, the next-game card, and the share buttons: one full-width button, then Save image and Copy text side by side. When the day's fifth game is finished the row turns into a gold strip. A finished Emoji heading and card show ✓ or ✗. Share text uses ✅ or ❌, with the guess grid underneath.

### Leaderboard Rows
- **Row:** a raised paper card, 62px tall, 16px radius, outline only, in a list with 6px gaps. Four columns: rank (26px), avatar (40px), name and note, and the five boxes at 22px (20px on narrow phones, 28px from 600px).
- **Rank:** a Fredoka 700 number. First, second, and third sit on gold, silver, and bronze discs with an inset ink ring.
- **Avatar:** a circle with the 2px outline. A missing picture becomes a Fredoka initial on a coloured disc. A streak badge hangs off the lower right.
- **Your row:** a 30% gold wash and a small ink "You" pill before the note. When it scrolls out of view, a copy is pinned above the tab bar under a 2px ink line.
- **Loading:** six rows of shimmer placeholders in the same shape.

### Toast
Paper text on ink, 14px radius, 2px outline, lift shadow, centred 84px above the bottom inset. It rises in over 260ms and leaves after 3.2 seconds.

### Motion
One easing does most of the work: `--ease-out`, `cubic-bezier(0.16, 1, 0.3, 1)`. Presses take 90ms, colour changes 140 to 200ms, rows and sheets 220 to 320ms, tile flips 460ms, the reveal up to 1.1 seconds. Opening a game slides the old screen out left and the new one in from the right over 280ms while the stall art travels from its card to the header plate over 420ms. Back reverses it. Tab changes cross-fade in 160ms.

With reduced motion on, every keyframe animation and every view transition is off: screens change at once, nothing flips, slides in, shakes, or pops, and the streak count is shown without counting up. Short CSS transitions on press, colour, and the opening of a guess row still run.

## Do's and Don'ts

### Do:
- **Do** outline every card and control with the 2px `edge` line and fill it with `paper`, `paper-raised`, or `paper-sunk`.
- **Do** give a push button or a pressable card the lip (`0 3px 0 var(--edge)`, or 2px on small ones), and move it down 2px on press.
- **Do** keep gold for the next action and the current selection, with `on-gold` text.
- **Do** set the game colour by putting `data-game` on a container and reading `--game` and `--game-field`.
- **Do** set names, headings, button labels, and counts in Fredoka at 600 or 700, and everything else in the system font.
- **Do** set Bible and Shakespeare text in the serif reading stack.
- **Do** put text that sits on a drawing inside a cream pill or bubble with ink text, in both schemes.
- **Do** put long content in a scroll panel with fading edges, and keep the page itself fixed.
- **Do** change the layout when space runs out: fold the header, close rows to chips, split into columns.
- **Do** wrap every animation in `prefers-reduced-motion: no-preference`.
- **Do** give every tile, box, and avatar a spoken name, and pair every result colour with a mark or a word.

### Don't:
- **Don't** let the page scroll or show a scrollbar.
- **Don't** put a lip on a surface that does not press, or a soft shadow on a card that sits on the page.
- **Don't** use a game colour for text, outlines, or button fills.
- **Don't** recolour the art, the gold, or the result colours for the dark scheme.
- **Don't** set text directly on the meadow or a game backdrop.
- **Don't** set Fredoka lighter than 600, and don't use it for running text.
- **Don't** shrink text below 11px to make a layout fit.
- **Don't** shorten "Scripture or Shakespeare".
- **Don't** use uppercase labels or added letter-spacing.
