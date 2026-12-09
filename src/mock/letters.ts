/**
 * Mock server only. The play client renders `name_letters` and never calls this.
 * Only the leading letters are sent, so the hint never gives away the name's length.
 * The last letter is never revealed.
 */
export function leadingLetters(name: string, count: number): string {
  const letters = Array.from(name).filter((ch) => /\p{L}/u.test(ch));
  return letters.slice(0, Math.min(Math.max(0, count), letters.length - 1)).join("");
}

/** First letter after the second wrong guess, second letter after the fifth. */
export function classicRevealCount(wrong: number): number {
  if (wrong >= 5) return 2;
  if (wrong >= 2) return 1;
  return 0;
}
