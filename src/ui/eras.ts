/** Classic help, design 12.9. A book can sit in more than one era. This is not a puzzle schedule. */
export const ERA_BOOKS: readonly { era: string; books: string }[] = [
  { era: "Creation and early world", books: "Genesis" },
  { era: "Patriarchs", books: "Genesis, Job" },
  { era: "Exodus and wilderness", books: "Exodus, Leviticus, Numbers, Deuteronomy" },
  { era: "Conquest and judges", books: "Joshua, Judges, Ruth" },
  { era: "United kingdom", books: "1 Samuel, 2 Samuel, 1 Kings, 1 Chronicles, Psalms, Proverbs, Ecclesiastes, Song of Solomon" },
  {
    era: "Divided kingdom",
    books: "1 Kings, 2 Kings, 2 Chronicles, Psalms, Isaiah, Jeremiah, Hosea, Joel, Amos, Jonah, Micah, Nahum, Habakkuk, Zephaniah",
  },
  {
    era: "Exile and return",
    books: "2 Kings, 2 Chronicles, Ezra, Nehemiah, Esther, Psalms, Jeremiah, Lamentations, Ezekiel, Daniel, Obadiah, Haggai, Zechariah, Malachi",
  },
  { era: "Life of Jesus", books: "Matthew, Mark, Luke, John" },
  {
    era: "Early church",
    books:
      "Acts, Romans, 1 Corinthians, 2 Corinthians, Galatians, Ephesians, Philippians, Colossians, 1 Thessalonians, 2 Thessalonians, 1 Timothy, 2 Timothy, Titus, Philemon, Hebrews, James, 1 Peter, 2 Peter, 1 John, 2 John, 3 John, Jude, Revelation",
  },
];

export const ERA_NOTE =
  "Job is listed with the Patriarchs, which is where bibdle.app's own era for Job sits. Psalms is listed under the United kingdom, the Divided kingdom, and Exile and return, because the Psalms are not all from one era. 1 Kings and 2 Chronicles cross the united and divided kingdoms, and 2 Kings, 2 Chronicles and Jeremiah cross the divided kingdom and the exile.";
