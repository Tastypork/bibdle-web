import type { BookEntry } from "../api/types";

type Testament = "Old" | "New";

interface Spec {
  name: string;
  testament: Testament;
  section: string;
  chapters: number;
  aliases?: string[];
}

function numeral(name: string): string[] {
  const match = /^([123]) (.+)$/.exec(name);
  if (!match) return [];
  const [, n, word] = match;
  const roman = n === "1" ? "I" : n === "2" ? "II" : "III";
  const short = word.slice(0, Math.min(3, word.length));
  return [`${roman} ${word}`, `${n} ${short}`, `${n}${short}`, `${n}${word}`, name.replace(" ", "")];
}

const SPECS: Spec[] = [
  ["Genesis", "Old", "Law", 50],
  ["Exodus", "Old", "Law", 40],
  ["Leviticus", "Old", "Law", 27],
  ["Numbers", "Old", "Law", 36],
  ["Deuteronomy", "Old", "Law", 34],
  ["Joshua", "Old", "History", 24],
  ["Judges", "Old", "History", 21],
  ["Ruth", "Old", "History", 4],
  ["1 Samuel", "Old", "History", 31],
  ["2 Samuel", "Old", "History", 24],
  ["1 Kings", "Old", "History", 22],
  ["2 Kings", "Old", "History", 25],
  ["1 Chronicles", "Old", "History", 29],
  ["2 Chronicles", "Old", "History", 36],
  ["Ezra", "Old", "History", 10],
  ["Nehemiah", "Old", "History", 13],
  ["Esther", "Old", "History", 10],
  ["Job", "Old", "Wisdom", 42],
  ["Psalms", "Old", "Wisdom", 150, ["Psalm", "Ps", "Pslam"]],
  ["Proverbs", "Old", "Wisdom", 31],
  ["Ecclesiastes", "Old", "Wisdom", 12],
  ["Song of Solomon", "Old", "Wisdom", 8, ["Song of Songs", "Canticles"]],
  ["Isaiah", "Old", "Prophets", 66],
  ["Jeremiah", "Old", "Prophets", 52],
  ["Lamentations", "Old", "Prophets", 5],
  ["Ezekiel", "Old", "Prophets", 48],
  ["Daniel", "Old", "Prophets", 12],
  ["Hosea", "Old", "Prophets", 14],
  ["Joel", "Old", "Prophets", 3],
  ["Amos", "Old", "Prophets", 9],
  ["Obadiah", "Old", "Prophets", 1],
  ["Jonah", "Old", "Prophets", 4],
  ["Micah", "Old", "Prophets", 7],
  ["Nahum", "Old", "Prophets", 3],
  ["Habakkuk", "Old", "Prophets", 3],
  ["Zephaniah", "Old", "Prophets", 3],
  ["Haggai", "Old", "Prophets", 2],
  ["Zechariah", "Old", "Prophets", 14],
  ["Malachi", "Old", "Prophets", 4],
  ["Matthew", "New", "Gospels", 28],
  ["Mark", "New", "Gospels", 16],
  ["Luke", "New", "Gospels", 24],
  ["John", "New", "Gospels", 21],
  ["Acts", "New", "Acts and Epistles", 28],
  ["Romans", "New", "Acts and Epistles", 16],
  ["1 Corinthians", "New", "Acts and Epistles", 16],
  ["2 Corinthians", "New", "Acts and Epistles", 13],
  ["Galatians", "New", "Acts and Epistles", 6],
  ["Ephesians", "New", "Acts and Epistles", 6],
  ["Philippians", "New", "Acts and Epistles", 4],
  ["Colossians", "New", "Acts and Epistles", 4],
  ["1 Thessalonians", "New", "Acts and Epistles", 5],
  ["2 Thessalonians", "New", "Acts and Epistles", 3],
  ["1 Timothy", "New", "Acts and Epistles", 6],
  ["2 Timothy", "New", "Acts and Epistles", 4],
  ["Titus", "New", "Acts and Epistles", 3],
  ["Philemon", "New", "Acts and Epistles", 1],
  ["Hebrews", "New", "Acts and Epistles", 13],
  ["James", "New", "Acts and Epistles", 5],
  ["1 Peter", "New", "Acts and Epistles", 5],
  ["2 Peter", "New", "Acts and Epistles", 3],
  ["1 John", "New", "Acts and Epistles", 5],
  ["2 John", "New", "Acts and Epistles", 1],
  ["3 John", "New", "Acts and Epistles", 1],
  ["Jude", "New", "Acts and Epistles", 1],
  ["Revelation", "New", "Revelation", 22],
].map((row) => {
  const [name, testament, section, chapters, aliases] = row as [string, Testament, string, number, string[]?];
  return { name, testament, section, chapters, aliases };
});

export const BOOKS: BookEntry[] = SPECS.map((spec, index) => ({
  id: spec.name.toLowerCase().replace(/\s+/g, "-"),
  name: spec.name,
  aliases: [...new Set([...(spec.aliases ?? []), ...numeral(spec.name)])],
  testament: spec.testament,
  section: spec.section,
  order: index + 1,
  chapters: spec.chapters,
}));

export const BOOK_SECTIONS = ["Law", "History", "Wisdom", "Prophets", "Gospels", "Acts and Epistles", "Revelation"] as const;

export function bookById(id: string): BookEntry | undefined {
  return BOOKS.find((book) => book.id === id);
}
