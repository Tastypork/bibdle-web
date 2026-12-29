# Product

<!-- impeccable:product-schema 1 -->

Recorded on 2026-12-08 from the owner's brief, the approved redesign plan, and the code. There was no separate interview. Lines marked (inferred) come from the code and were not stated by the owner.

## Platform

web

## Users

People in a Discord server who open Bibdle from the Apps launcher or from the bot's Play button. Most of them are on a phone, holding it in one hand, inside the Discord mobile app. They play for a few minutes, once a day, and they want to see how their friends in the same server did.

A second audience plays practice puzzles in a normal browser at bibdle.jdoc.cc, with no Discord account.

## Product Purpose

Bibdle is a Discord Activity with five daily Bible puzzles: Classic, Quote, Emoji, Verse, and Scripture or Shakespeare. Everyone gets the same puzzles each day. A day's result is a row of five colored boxes, and the bot keeps one message in the channel that shows each player's row.

Success is a player who opens it on a phone, finishes all five games without fighting the layout, shares a result card, and comes back the next day.

## Positioning

It is the Wordle Activity's daily habit, with Bible content from the King James Version and five different games behind one daily row. Results belong to the Discord server the player is in.

## Operating Context

- Runs in an iframe inside Discord on iOS, Android, and desktop. Discord owns the surrounding chrome. On phones the on-screen keyboard covers about half the screen while a player types a guess.
- Discord can shrink the Activity to a small picture-in-picture tile.
- The daily puzzle changes at midnight Pacific time.
- A game left open at midnight with at least one guess closes as a miss.
- In a direct message there is no server, so there is no leaderboard and no channel post.
- The same site, opened outside Discord, is practice mode. Nothing is saved there, and there are no boxes, streaks, or leaderboards.

## Capabilities and Constraints

- Classic, Quote, Emoji, and Verse allow 6 guesses. Scripture or Shakespeare has 3 rounds.
- Classic shows six comparison tiles for each guess: Testament, Book, Role, People, Era, Gender. Era tiles can carry an earlier or later arrow.
- Guesses come from a fixed list of names or books. The player types and picks from a list, or browses the satchel.
- Hints and revealed letters are sent by the server. The client never works them out from an answer.
- Each finished game earns one box: green, yellow, orange, red. Gray means not played. Emoji is pass/fail: solved on any guess from 1 to 6 is green, missed after 6 guesses is red, and Emoji never earns yellow or orange.
- A finished Emoji result is ✓ when solved and ✗ when missed. Share text uses ✅ or ❌. While Emoji is still open, the hub shows guesses used out of 6.
- Streaks are counted by the server. The daily streak is days in a row with at least one finished game.
- The result card is a 1200 by 1200 PNG drawn in the browser. It never shows an answer, a guess, a prompt, or points.
- Leaderboards and scoreboards belong to one Discord server. Points are never shown.
- The API lives in `bibdle-server`. This repo calls it under `/api/*`.
- The page itself never scrolls. Lists inside panels scroll by touch with no visible scrollbar. (owner)
- No sound effects in this version. (owner)

## Brand Commitments

- Name: Bibdle. The wordmark is the drawn gold lettering in `src/assets/art/a2-wordmark-*.webp`.
- The existing drawn art stays: the meadow, the five game stalls, the sheep guide, the tiles and boxes, the result card frames. (owner)
- Game names are written in full. "Scripture or Shakespeare" is never shortened.
- Bible text is always the King James Version, quoted exactly.
- Voice: plain, friendly, short. It tells the player what happened and what to do next.

## Evidence on Hand

- Art and layout specs: `src/assets/art`, `src/assets/spec`.
- Mock API with made-up characters and puzzles for development and tests: `src/mock`.
- No testimonials, player counts, or press. Do not invent any.

## Product Principles

1. The phone comes first. Every screen has to work one-handed at 360 by 640.
2. The game is the point. Art gives each game its place and never crowds the board.
3. Nothing a player earned is ever hidden behind a failure. A result is saved before anything tries to draw or share it.
4. No spoilers leave the app. Cards, share text, and channel posts never carry answers.
5. It should feel like an app the player already knows how to use: tabs, a back button, sheets that scroll.

## Accessibility & Inclusion

- Touch targets are at least 44 px.
- Tile and box colors always come with a shape or a word, so color is never the only signal.
- Every tile, box, and card has a spoken name for screen readers.
- Motion respects the reduced-motion setting.
- Text is at least 11 px on the smallest supported phone.
