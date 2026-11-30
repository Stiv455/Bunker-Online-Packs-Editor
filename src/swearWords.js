import { SECTIONS } from "./packModel.js";

const STORAGE_KEY = "bunker-swear-words";

const SEED = [
  "блять",
  "блядь",
  "бля",
  "сука",
  "суки",
  "суке",
  "суку",
  "сучка",
  "хуй",
  "хуя",
  "хуе",
  "хуи",
  "хуем",
  "пизда",
  "пизду",
  "пизде",
  "пиздец",
  "ебать",
  "ебал",
  "ебан",
  "ебло",
  "еблан",
  "мудак",
  "мудила",
  "пидор",
  "пидорас",
  "пидар",
  "говно",
  "говна",
  "жопа",
  "жопу",
  "заеб",
  "заебал",
  "похуй",
  "нахуй",
  "охуел",
  "охуеть",
  "хуйня",
  "блядина",
  "манда",
  "срака",
  "гондон",
  "шлюха",
  "шлюхи",
  "уебан",
  "уебок",
  "долбоеб",
  "долбоёб",
  "выебал",
  "проебал",
  "залупа",
];

const ONE_LETTER = [
  ["с", "c"],
  ["С", "C"],
  ["а", "a"],
  ["А", "A"],
  ["е", "e"],
  ["Е", "E"],
  ["о", "o"],
  ["О", "O"],
  ["р", "p"],
  ["Р", "P"],
  ["у", "y"],
  ["У", "Y"],
  ["х", "x"],
  ["Х", "X"],
  ["ё", "e"],
  ["Ё", "E"],
  ["к", "k"],
  ["К", "K"],
  ["м", "m"],
  ["М", "M"],
  ["т", "t"],
  ["Т", "T"],
  ["н", "h"],
  ["Н", "H"],
  ["в", "b"],
  ["В", "B"],
  ["ь", "b"],
  ["Ь", "B"],
  ["и", "u"],
  ["И", "U"],
  ["я", "ya"],
  ["Я", "ya"],
  ["л", "l"],
  ["Л", "L"],
  ["б", "6"],
  ["Б", "6"],
  ["д", "d"],
  ["Д", "D"],
  ["п", "n"],
  ["П", "N"],
  ["г", "r"],
  ["Г", "R"],
  ["з", "3"],
  ["З", "3"],
];

const FIELD_RU = {
  title: "название",
  description: "описание",
  stage: "стадия",
  timer: "таймер",
  age1: "возраст от",
  age2: "возраст до",
  height1: "рост от",
  height2: "рост до",
};

const TEXT_FIELDS = ["title", "description", "stage"];

function unique(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const word = String(item || "").trim();
    const key = word.toLowerCase();
    if (key.length < 2 || seen.has(key)) continue;
    seen.add(key);
    out.push(word);
  }
  return out;
}

function readStored() {
  try {
    if (typeof localStorage === "undefined") return [];
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function swearWords() {
  return unique([...SEED, ...readStored()]);
}

function writeStored(words) {
  const next = unique(words);
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* останется в памяти до перезапуска */
  }
  return next;
}

export function customSwears() {
  return unique(readStored());
}

export function saveCustomSwears(words) {
  return writeStored(words);
}

export function rememberSwears(words) {
  writeStored([...readStored(), ...words]);
  return swearWords();
}

export function maskSwearLetter(word) {
  const chars = [...String(word)];
  for (const [from, to] of ONE_LETTER) {
    const index = chars.indexOf(from);
    if (index >= 0 && from !== to) {
      chars[index] = to;
      return chars.join("");
    }
  }
  if (chars.length) chars[chars.length - 1] = chars[chars.length - 1] === "a" ? "o" : "a";
  return chars.join("");
}

function escapeReg(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function maskText(text, words) {
  let out = String(text ?? "");
  const changes = [];
  const sorted = unique(words).sort((a, b) => [...b].length - [...a].length);
  for (const word of sorted) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeReg(word)}(?![\\p{L}\\p{N}])`, "giu");
    out = out.replace(re, (found) => {
      const next = maskSwearLetter(found);
      if (next !== found) changes.push({ from: found, to: next });
      return next;
    });
  }
  return { text: out, changes };
}

function clonePack(pack) {
  const sections = {};
  for (const section of SECTIONS) {
    const src = pack.sections?.[section.key];
    if (!src) continue;
    sections[section.key] = {
      ...src,
      data: (src.data || []).map((card) => ({ ...card })),
      stage: Array.isArray(src.stage) ? [...src.stage] : src.stage,
    };
  }
  return { ...pack, sections };
}

function maskFields(holder, fields, words, changes) {
  let changed = false;
  for (const field of fields) {
    if (typeof holder[field] !== "string") continue;
    const masked = maskText(holder[field], words);
    if (masked.text === holder[field]) continue;
    holder[field] = masked.text;
    changes.push(...masked.changes);
    changed = true;
  }
  return changed;
}

export function applySwearMask(pack, words = swearWords()) {
  const next = clonePack(pack);
  const changes = [];
  maskFields(next, ["title", "description"], words, changes);
  for (const section of SECTIONS) {
    const src = next.sections[section.key];
    if (!src) continue;
    if (Array.isArray(src.stage)) {
      src.stage = src.stage.map((item) => {
        const masked = maskText(item, words);
        changes.push(...masked.changes);
        return masked.text;
      });
    }
    for (const card of src.data || []) maskFields(card, TEXT_FIELDS, words, changes);
  }
  return { pack: next, changes };
}

function wordsOf(body) {
  return Array.isArray(body?.blacklist) ? body.blacklist.map(String) : [];
}

export function readValidation(raw) {
  const errors = raw?.errors;
  if (!errors || typeof errors !== "object" || Array.isArray(errors)) return null;
  const hits = [];
  for (const [section, body] of Object.entries(errors)) {
    if (!body || typeof body !== "object" || Array.isArray(body)) continue;
    const words = wordsOf(body);
    const spots = [];
    if (body.data && typeof body.data === "object" && !Array.isArray(body.data)) {
      for (const [index, info] of Object.entries(body.data)) {
        const fields = Array.isArray(info?.errors) ? info.errors.map(String) : [];
        const localWords = wordsOf(info);
        spots.push({
          index: Number(index),
          fields,
          words: localWords.length ? localWords : words,
        });
      }
    }
    if (!words.length && !spots.length) continue;
    hits.push({ section, words, spots });
  }
  if (!hits.length) return null;
  return { message: String(raw.message || "Ошибка валидации поля"), hits };
}

export function formatValidation(validation) {
  if (!validation?.hits?.length) return validation?.message || "Ошибка валидации поля";
  const parts = [];
  for (const hit of validation.hits) {
    const where = SECTIONS.find((section) => section.key === hit.section)?.title || hit.section;
    const words = unique(hit.words);
    if (!hit.spots.length) {
      parts.push(`${where}: ${words.map((word) => `«${word}»`).join(", ")}`);
      continue;
    }
    for (const spot of hit.spots) {
      const names = spot.fields.map((field) => FIELD_RU[field] || field).filter(Boolean);
      const card = Number.isFinite(spot.index) ? `, карточка ${spot.index + 1}` : "";
      const shown = unique(spot.words.length ? spot.words : words);
      parts.push(`${where}${card}${names.length ? `, ${names.join(", ")}` : ""}: ${shown.map((word) => `«${word}»`).join(", ")}`);
    }
  }
  return `Ошибка валидации. ${parts.join("; ")}`;
}

export function learnFromValidation(validation) {
  const learned = [];
  for (const hit of validation?.hits || []) {
    learned.push(...hit.words);
    for (const spot of hit.spots) learned.push(...spot.words);
  }
  const words = unique(learned);
  if (words.length) rememberSwears(words);
  return words;
}

export function describeSwaps(changes) {
  const seen = new Set();
  const rows = [];
  for (const change of changes) {
    const key = `${change.from}→${change.to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(`${change.from} → ${change.to}`);
  }
  if (!rows.length) return "";
  const shown = rows.slice(0, 6).join(", ");
  return rows.length > 6 ? `${shown} и ещё ${rows.length - 6}` : shown;
}
