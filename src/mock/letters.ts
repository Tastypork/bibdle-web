/**
 * Mock server only. The play client renders `name_letters` and never calls this.
 * Eligible letters run left to right, skipping spaces and punctuation, and
 * skipping the last letter of the display name.
 */
export function letterMask(name: string, revealCount: number): string {
  const chars = Array.from(name);
  const letters: number[] = [];
  chars.forEach((ch, index) => {
    if (/\p{L}/u.test(ch)) letters.push(index);
  });
  const eligible = letters.slice(0, -1);
  const show = new Set(eligible.slice(0, Math.max(0, revealCount)));
  return chars.map((ch, index) => (/\p{L}/u.test(ch) ? (show.has(index) ? ch : "_") : ch)).join("");
}

/** Letters already showing while the player makes the next guess. */
export function classicRevealCount(wrong: number): number {
  if (wrong >= 4) return 3;
  if (wrong >= 3) return 2;
  if (wrong >= 1) return 1;
  return 0;
}
