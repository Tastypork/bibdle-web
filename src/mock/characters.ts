import type { CharacterEntry } from "../api/types";
import { BOOKS } from "./books";

export const ERAS = [
  "Creation and early world",
  "Patriarchs",
  "Exodus and wilderness",
  "Conquest and judges",
  "United kingdom",
  "Divided kingdom",
  "Exile and return",
  "Life of Jesus",
  "Early church",
] as const;

export interface ServerCharacter extends CharacterEntry {
  bookId: string;
  roles: string[] | null;
  people: string | null;
  israelite: boolean;
  era: string | null;
  gender: "Female" | "Male" | null;
}

function character(partial: ServerCharacter): ServerCharacter {
  return partial;
}

const CRAFTED: ServerCharacter[] = [
  character({
    id: "fig-quilliam-mill",
    name: "Quilliam Mill",
    same_name_label: "son of the mill",
    aliases: ["Quillias"],
    testament: "Old",
    bookId: "genesis",
    roles: ["Family line"],
    people: "Oakline",
    israelite: true,
    era: "Patriarchs",
    gender: "Male",
  }),
  character({
    id: "fig-quillias-ink",
    name: "Quillias Ink",
    same_name_label: "the ink bearer",
    aliases: ["Quillias"],
    testament: "New",
    bookId: "matthew",
    roles: ["Official"],
    people: "Riverfolk",
    israelite: false,
    era: "Life of Jesus",
    gender: "Male",
  }),
  character({
    id: "fig-quilliam-parchment",
    name: "Quilliam Parchment",
    same_name_label: "the letter writer",
    aliases: ["Quillias"],
    testament: "New",
    bookId: "jude",
    roles: ["Servant"],
    people: "Pinefold",
    israelite: true,
    era: "Early church",
    gender: "Male",
  }),
  character({
    id: "fig-lorem-hart",
    name: "Lorem Hart",
    aliases: ["Quillhart"],
    testament: "Old",
    bookId: "psalms",
    roles: ["Poet"],
    people: "Oakline",
    israelite: true,
    era: "United kingdom",
    gender: "Female",
  }),
  character({
    id: "fig-ipsum-wren",
    name: "Ipsum Wren",
    aliases: [],
    testament: "New",
    bookId: "john",
    roles: ["Poet", "Walker"],
    people: "Pinefold",
    israelite: true,
    era: "Divided kingdom",
    gender: "Female",
  }),
  character({
    id: "fig-dolor-vale",
    name: "Dolor Vale",
    aliases: [],
    testament: "Old",
    bookId: "exodus",
    roles: ["Leader"],
    people: "Oakline",
    israelite: true,
    era: "Exodus and wilderness",
    gender: "Male",
  }),
  character({
    id: "fig-sit-amet",
    name: "Sit Amet",
    aliases: [],
    testament: "Old",
    bookId: "genesis",
    roles: ["Patriarch"],
    people: "Oakline",
    israelite: true,
    era: "Patriarchs",
    gender: "Male",
  }),
  character({
    id: "fig-nulla-blank",
    name: "Nulla Blank",
    aliases: [],
    testament: "Old",
    bookId: "job",
    roles: null,
    people: null,
    israelite: false,
    era: null,
    gender: "Female",
  }),
  character({
    id: "fig-sample-north",
    name: "Sample Zeph North",
    same_name_label: "of the north mill",
    aliases: [],
    testament: "Old",
    bookId: "ruth",
    roles: ["Family line"],
    people: "Pinefold",
    israelite: true,
    era: "Conquest and judges",
    gender: "Female",
  }),
  character({
    id: "fig-sample-south",
    name: "Sample Zeph South",
    same_name_label: "of the south mill",
    aliases: [],
    testament: "New",
    bookId: "acts",
    roles: ["Servant"],
    people: "Riverfolk",
    israelite: false,
    era: "Early church",
    gender: "Male",
  }),
  character({
    id: "fig-gildor-moss",
    name: "Gildor Moss",
    aliases: ["Gild"],
    testament: "Old",
    bookId: "not-a-book",
    roles: null,
    people: null,
    israelite: false,
    era: null,
    gender: null,
  }),
  character({
    id: "fig-glenna-brook",
    name: "Glenna Brook",
    aliases: [],
    testament: "New",
    bookId: "not-a-book",
    roles: null,
    people: null,
    israelite: false,
    era: null,
    gender: null,
  }),
  character({
    id: "joseph",
    name: "Joseph",
    aliases: ["Zaph-sample"],
    testament: "Old",
    bookId: "not-a-book",
    roles: null,
    people: null,
    israelite: false,
    era: null,
    gender: null,
  }),
  character({
    id: "joseph-of-nazareth",
    name: "Joseph",
    aliases: ["Joseph the Carpenter"],
    testament: "New",
    bookId: "not-a-book",
    roles: null,
    people: null,
    israelite: false,
    era: null,
    gender: null,
  }),
  character({
    id: "joseph-of-arimathea",
    name: "Joseph of Arimathea",
    aliases: [],
    testament: "New",
    bookId: "not-a-book",
    roles: null,
    people: null,
    israelite: false,
    era: null,
    gender: null,
  }),
];

const FIRST = ["Tempor", "Labore", "Magna", "Aliqua", "Enim", "Minim", "Veniam", "Quis", "Nostrud", "Ullamco", "Nisi", "Aliquip", "Commodo", "Cupidatat", "Proident", "Officia", "Deserunt", "Mollit", "Culpa"];
const LAST = ["Moss", "Brook", "Clay", "Finch", "Glen", "Rowe", "Dale", "Fern", "Ash", "Reed", "Birch", "Cobble", "Pebble", "Thorn", "Marsh", "Heath", "Grove", "Lark", "Dove", "Otter"];
const ROLES = ["Walker", "Inkkeeper", "Official", "Servant", "Leader", "Family line", "Poet"];
const PEOPLES: { people: string; israelite: boolean }[] = [
  { people: "Oakline", israelite: true },
  { people: "Pinefold", israelite: true },
  { people: "Islander, tribe not stated", israelite: true },
  { people: "Riverfolk", israelite: false },
  { people: "None", israelite: false },
];

const filler: ServerCharacter[] = [];
let n = 0;
for (const first of FIRST) {
  for (const last of LAST) {
    if (filler.length >= 240) break;
    const people = PEOPLES[n % PEOPLES.length];
    const book = BOOKS[n % BOOKS.length];
    filler.push({
      id: `fig-filler-${String(n + 1).padStart(3, "0")}`,
      name: `${first} ${last}`,
      aliases: [],
      testament: book.testament,
      bookId: book.id,
      roles: [ROLES[n % ROLES.length]],
      people: people.people,
      israelite: people.israelite,
      era: ERAS[n % ERAS.length],
      gender: n % 2 === 0 ? "Female" : "Male",
    });
    n += 1;
  }
}

export const CHARACTERS: ServerCharacter[] = [...CRAFTED, ...filler];

export function characterById(id: string): ServerCharacter | undefined {
  return CHARACTERS.find((person) => person.id === id);
}

export function publicCharacters(): CharacterEntry[] {
  return CHARACTERS.map(({ id, name, same_name_label, aliases, testament }) => ({
    id,
    name,
    ...(same_name_label ? { same_name_label } : {}),
    aliases,
    testament,
  }));
}
