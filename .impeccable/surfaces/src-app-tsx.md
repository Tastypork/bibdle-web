---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/screens","src/ui","src/styles.css"]
---

# Bibdle Activity app (all screens)

Scope: the whole web app in `src/`: Today, the five game screens, result, satchel, Guide, Leaderboard, and practice mode. Mode: Operate. Build path this session: code-led (the owner asked for no sign-off checkpoints; not stored as a default).

Audience and job: a Discord member on a phone, one-handed, plays today's five puzzles in a few minutes, shares a card, checks friends' rows.

Content: today's puzzle number and date, daily streak, time to the next puzzles, five games with state and result, guesses and tiles, hints, the reveal, the result card, server leaderboard rows, the how-to-play guide.

Constraints: the existing drawn art stays. The page never scrolls; panels scroll by touch with no scrollbar. Nothing is shrunk to fit. 360 by 640 is the floor. Light and dark both work.

Memorable moment: tap a stall on Today and that stall is standing at the top of the game you just opened.

Unresolved: tab icons are drawn outline icons until the owner supplies art.

## Direction contract

THESIS: A real phone app that happens to live at a meadow fair. It refuses the full-screen illustrated map where stalls are scattered tap targets and text floats over art.

OWN-WORLD: Warm paper ground, ink-brown 2px outlines taken from the art's line, five game colors (Classic blue, Quote clay, Emoji violet, Verse leaf, Scripture or Shakespeare plum) used as whole fields behind each stall, wordmark gold for the active tab and primary button. Fredoka for titles and numbers, the device's own fonts for everything else. Rounded 18px cards, 16px on the smaller plates and rows. Depth is one device taken from the art's line: a hard 3px ink lip under anything that presses, which moves down on press. Surfaces that do not press carry the outline alone. Sheets and the desktop board frame cast one soft shadow because they float over the screen.

STORY: The player sees what is left today, taps a game, guesses with the board always in view, gets the reveal, shares, and moves to the next game.

FIRST VIEWPORT: Phone. A meadow band about a fifth of the screen with the wordmark, the sheep, the puzzle number, the streak flame, and the countdown. Below it today's five boxes in one row. Then five full-width stall cards, each with its stall on a field of its color, the name, a status line, and Play or the result box. A three-tab bar pinned at the bottom. Nothing scrolls.

FORM: App-style home with stall cards and a bottom tab bar. Pinned by the owner's approved plan, so there was no roll and no seed key. Signature move: the stall on a card travels into the game header when the game opens, and that game's color tints the header band.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
