/* NameMint engine — pure, dependency-free username generation.
   Everything here runs in the browser: no network calls, no accounts,
   nothing leaves the device. Each style mode has its own word banks,
   separators, casing and affixes, so switching modes genuinely changes
   the names. Generation is seeded, so the same inputs reproduce a set
   and a new seed shuffles it into a different one. Names only ever use
   letters, digits, dots and underscores, so every name is safe to paste
   into a profile URL. There is no availability checking here — the page
   links each name out to Instagram, X and GitHub so you can check the
   name yourself, because only the platform can say if it is taken. */

export const MODES = [
  { id: "gaming", label: "Gaming" },
  { id: "aesthetic", label: "Aesthetic" },
  { id: "professional", label: "Professional" },
  { id: "minimal", label: "Minimal" },
];

export const MODE_IDS = MODES.map((m) => m.id);

export const DEFAULT_NAME_COUNT = 20;

export const MAX_LENGTH_OPTIONS = [12, 15, 20, 25, 30, 0]; // 0 = no limit

export const DEFAULT_KEYWORDS = {
  gaming: "shadow",
  aesthetic: "luna",
  professional: "alex",
  minimal: "nova",
};

export const SAMPLE_KEYWORDS = ["krrish", "nova", "midnight", "pixel", "wander", "echo"];

export const GAMING_PREFIXES = [
  "shadow", "dark", "neon", "cyber", "ghost", "blaze", "toxic", "void",
  "frost", "storm", "iron", "rogue", "pixel", "turbo", "phantom", "lunar",
  "chaos", "venom", "omega", "crimson", "midnight", "rapid", "savage",
  "hyper", "quantum", "stealth", "thunder", "ember", "onyx", "vortex",
];

export const GAMING_SUFFIXES = [
  "slayer", "gamer", "hunter", "beast", "wizard", "legend", "warrior",
  "ace", "wolf", "dragon", "fox", "eagle", "cobra", "raven", "titan",
  "blade", "king", "lord", "sniper", "reaper", "ninja", "hawk", "viper",
  "frost", "storm", "phantom", "vortex", "blaze", "ghost",
];

export const AESTHETIC_WORDS = [
  "moon", "cloud", "petal", "dream", "velvet", "luna", "aura", "mist",
  "bloom", "star", "sky", "lilac", "pearl", "sage", "willow", "hazel",
  "ember", "dawn", "breeze", "iris", "rose", "opal", "fern", "wren",
  "snow", "rain", "gold", "silk", "moth", "lake", "honey", "dew",
];

export const PROFESSIONAL_SUFFIXES = [
  "dev", "codes", "works", "studio", "labs", "builds", "writes",
  "creates", "designs", "makes", "media", "digital", "tech", "hq",
  "official", "online", "designer", "writer",
  "maker", "creator", "coder", "artist", "editor", "consulting",
];

/* --- small deterministic helpers -------------------------------------- */

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, seed) {
  const out = [...list];
  const rand = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function isValidMode(id) {
  return MODE_IDS.includes(id);
}

export function modeLabel(id) {
  const mode = MODES.find((m) => m.id === id);
  return mode ? mode.label : "Gaming";
}

/* --- keyword parsing ---------------------------------------------------- */

/* Split a keyword into up to two clean lowercase words. Anything that is
   not a letter or digit is dropped, so "Krrish!" becomes "krrish" and
   "my name" becomes ["my", "name"]. Empty or junk input returns []. */
export function parseKeyword(keyword) {
  if (typeof keyword !== "string") return [];
  return keyword
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0)
    .slice(0, 2);
}

/* --- name validation ----------------------------------------------------- */

export function isValidUsername(name) {
  if (typeof name !== "string" || name.length === 0 || name.length > 30) return false;
  if (!/^[A-Za-z0-9._]+$/.test(name)) return false;
  if (name.includes("..")) return false;
  if (name.startsWith(".") || name.endsWith(".")) return false;
  return true;
}

/* --- variant helpers ------------------------------------------------------ */

export function cap(word) {
  if (!word) return "";
  return word.charAt(0).toUpperCase() + word.slice(1);
}

const LEET_MAP = { a: "4", e: "3", o: "0", i: "1", s: "5" };

/* Swap one vowel in a word for its digit lookalike ("shadow" -> "sh4dow").
   Returns the word unchanged when it has no swappable letter. */
export function leetSwap(word, rng) {
  if (typeof word !== "string" || word.length === 0) return word;
  const spots = [];
  for (let i = 0; i < word.length; i += 1) {
    if (LEET_MAP[word[i]]) spots.push(i);
  }
  if (spots.length === 0) return word;
  const at = spots[Math.floor((rng || Math.random)() * spots.length)];
  return word.slice(0, at) + LEET_MAP[word[at]] + word.slice(at + 1);
}

export function randomDigits(rng) {
  const roll = rng();
  if (roll < 0.4) return String(10 + Math.floor(rng() * 90)); // 2 digits
  if (roll < 0.8) return String(100 + Math.floor(rng() * 900)); // 3 digits
  return String(1000 + Math.floor(rng() * 9000)); // 4 digits
}

/* --- per-mode builders ----------------------------------------------------
   Every builder takes a context and returns a name string, or null when
   the pattern does not apply (needs a second word, needs numbers on, or
   needs symbols on). Every builder uses the first keyword word, so the
   keyword always shows up in the result. */

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

const BUILDERS = {
  gaming: [
    (c) => cap(c.w1) + cap(pick(c.rng, GAMING_SUFFIXES)),
    (c) => pick(c.rng, GAMING_PREFIXES) + cap(c.w1),
    (c) => c.w1 + c.sep + pick(c.rng, GAMING_SUFFIXES),
    (c) => (c.symbols ? `xX${c.sep}${cap(c.w1)}${cap(pick(c.rng, GAMING_SUFFIXES))}${c.sep}Xx` : null),
    (c) => (c.numbers ? c.w1 + randomDigits(c.rng) : null),
    (c) => (c.numbers ? cap(c.w1) + cap(pick(c.rng, GAMING_SUFFIXES)) + randomDigits(c.rng) : null),
    (c) => `the${cap(c.w1)}${cap(pick(c.rng, GAMING_SUFFIXES))}`,
    (c) => (c.numbers ? leetSwap(c.w1, c.rng) + cap(pick(c.rng, GAMING_SUFFIXES)) : null),
    (c) => c.w1 + "plays",
    (c) => c.w1 + "gaming",
    (c) => pick(c.rng, GAMING_PREFIXES) + c.sep + c.w1,
    (c) => (c.numbers ? pick(c.rng, GAMING_PREFIXES) + c.sep + c.w1 + randomDigits(c.rng) : null),
    (c) => `iAm${cap(c.w1)}`,
    (c) => (c.w2 ? c.w1 + c.sep + c.w2 : null),
    (c) => (c.w2 ? cap(c.w1) + cap(c.w2) : null),
    (c) => c.w1 + "ttv",
    (c) => c.w1 + "yt",
    (c) => (c.symbols ? `x${c.w1}${c.sep}x${pick(c.rng, GAMING_SUFFIXES)}` : null),
    (c) => cap(pick(c.rng, GAMING_PREFIXES)) + cap(c.w1) + cap(pick(c.rng, GAMING_SUFFIXES)),
    (c) => (c.numbers ? leetSwap(c.w1, c.rng) + randomDigits(c.rng) : null),
  ],
  aesthetic: [
    (c) => c.w1 + c.sep + pick(c.rng, AESTHETIC_WORDS),
    (c) => pick(c.rng, AESTHETIC_WORDS) + c.sep + c.w1,
    (c) => c.w1 + pick(c.rng, AESTHETIC_WORDS),
    (c) => cap(c.w1) + cap(pick(c.rng, AESTHETIC_WORDS)),
    (c) => `x${c.w1}x`,
    (c) => c.w1 + "xx",
    (c) => (c.w2 ? c.w1 + c.sep + c.w2 : null),
    (c) => (c.w2 ? cap(c.w1) + c.sep + cap(c.w2) : null),
    (c) => (c.numbers ? c.w1 + randomDigits(c.rng) : null),
    (c) => (c.symbols ? `_${c.w1}${c.sep}${pick(c.rng, AESTHETIC_WORDS)}_` : null),
    (c) => (c.numbers ? c.w1 + c.sep + pick(c.rng, AESTHETIC_WORDS) + randomDigits(c.rng) : null),
    (c) => pick(c.rng, AESTHETIC_WORDS) + c.w1,
    (c) => c.w1 + c.sep + pick(c.rng, AESTHETIC_WORDS) + c.sep + pick(c.rng, AESTHETIC_WORDS),
    (c) => `lil${c.w1}`,
    (c) => c.w1 + "xo",
    (c) => (c.w2 ? c.w2 + c.sep + c.w1 : null),
  ],
  professional: [
    (c) => c.w1 + c.sep + pick(c.rng, PROFESSIONAL_SUFFIXES),
    (c) => c.w1 + pick(c.rng, PROFESSIONAL_SUFFIXES),
    (c) => cap(c.w1) + cap(c.w2 || pick(c.rng, PROFESSIONAL_SUFFIXES)),
    (c) => `the${cap(c.w1)}`,
    (c) => c.w1 + "official",
    (c) => c.w1 + c.sep + "hq",
    (c) => (c.w2 ? c.w1 + c.sep + c.w2 : null),
    (c) => (c.numbers ? c.w1 + randomDigits(c.rng) : null),
    (c) => (c.numbers ? cap(c.w1) + cap(pick(c.rng, PROFESSIONAL_SUFFIXES)) + randomDigits(c.rng) : null),
    (c) => `real${cap(c.w1)}`,
    (c) => c.w1 + c.sep + pick(c.rng, PROFESSIONAL_SUFFIXES) + c.sep + "hq",
    (c) => (c.w2 ? cap(c.w1) + cap(c.w2) + (c.numbers ? randomDigits(c.rng) : "") : null),
    (c) => c.w1 + "writes",
    (c) => c.w1 + "creates",
  ],
  minimal: [
    (c) => c.w1,
    (c) => (c.w2 ? c.w1 + c.sep + c.w2 : null),
    (c) => (c.w2 ? c.w1 + c.w2 : null),
    (c) => (c.numbers ? c.w1 + randomDigits(c.rng) : null),
    (c) => `x${c.w1}`,
    (c) => c.w1 + "x",
    (c) => (c.numbers ? c.w1 + c.sep + randomDigits(c.rng) : null),
    (c) => cap(c.w1),
    (c) => c.w1 + "xo",
    (c) => (c.w2 ? c.w2 + c.sep + c.w1 : null),
    (c) => (c.symbols ? `_${c.w1}_` : null),
    (c) => (c.numbers ? leetSwap(c.w1, c.rng) : null),
    (c) => c.w1 + c.sep + "me",
    (c) => (c.w2 ? cap(c.w1) + cap(c.w2) : null),
  ],
};

export const MODE_SEPARATORS = {
  gaming: ["_", ""],
  aesthetic: [".", "_"],
  professional: [".", "_"],
  minimal: [".", "_", ""],
};

export function usernameId(name) {
  return `name-${hashString(name).toString(36)}`;
}

/* --- generation ----------------------------------------------------------- */

export function generateNames(options = {}) {
  const mode = isValidMode(options.mode) ? options.mode : "gaming";
  const numbers = typeof options.numbers === "boolean" ? options.numbers : true;
  const separators = typeof options.separators === "boolean" ? options.separators : true;
  const symbols = typeof options.symbols === "boolean" ? options.symbols : false;
  const maxLength = MAX_LENGTH_OPTIONS.includes(options.maxLength) ? options.maxLength : 20;
  const count = Number.isFinite(options.count) && options.count > 0
    ? Math.floor(options.count)
    : DEFAULT_NAME_COUNT;
  const seed = Number.isFinite(options.seed) ? Math.floor(options.seed) : 0;

  const words = parseKeyword(options.keyword);
  const w1 = words[0] || DEFAULT_KEYWORDS[mode];
  const w2 = words[1] || null;

  const rng = mulberry32(seed);
  const builders = BUILDERS[mode];
  const seps = MODE_SEPARATORS[mode];

  // Build a pool bigger than the requested count, so the seeded shuffle
  // picks a different slice when the seed changes.
  const pool = [];
  const seen = new Set();
  const attempts = builders.length * 8;
  for (let i = 0; i < attempts; i += 1) {
    const builder = builders[i % builders.length];
    const sep = separators ? pick(rng, seps) : "";
    const ctx = { w1, w2, rng, numbers, separators, symbols, sep };
    let name = null;
    try {
      name = builder(ctx);
    } catch {
      name = null;
    }
    if (typeof name !== "string" || name.length === 0) continue;
    if (!isValidUsername(name)) continue;
    if (maxLength > 0 && name.length > maxLength) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    pool.push(name);
  }

  return shuffle(pool, seed)
    .slice(0, count)
    .map((name) => ({ id: usernameId(name), name }));
}

export function searchNames(names, query) {
  if (!Array.isArray(names)) return [];
  if (typeof query !== "string" || query.trim() === "") return [...names];
  const needle = query.trim().toLowerCase();
  return names.filter((n) => n.name.toLowerCase().includes(needle));
}

export function buildCopyAll(names) {
  if (!Array.isArray(names) || names.length === 0) return "";
  return names.map((n) => n.name).filter(Boolean).join("\n");
}

/* Profile URLs for a name, so the user can check it on each platform.
   These are plain links — they do not check anything themselves. */
export function profileLinks(name) {
  const safe = typeof name === "string" ? name : "";
  return [
    { label: "Instagram", url: `https://www.instagram.com/${safe}` },
    { label: "X", url: `https://x.com/${safe}` },
    { label: "GitHub", url: `https://github.com/${safe}` },
  ];
}

/* --- settings ------------------------------------------------------------ */

export const DEFAULT_SETTINGS = {
  mode: "gaming",
  numbers: true,
  separators: true,
  symbols: false,
  maxLength: 20,
};

export function normalizeSettings(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ...DEFAULT_SETTINGS };
  return {
    mode: isValidMode(input.mode) ? input.mode : DEFAULT_SETTINGS.mode,
    numbers: typeof input.numbers === "boolean" ? input.numbers : DEFAULT_SETTINGS.numbers,
    separators: typeof input.separators === "boolean" ? input.separators : DEFAULT_SETTINGS.separators,
    symbols: typeof input.symbols === "boolean" ? input.symbols : DEFAULT_SETTINGS.symbols,
    maxLength: MAX_LENGTH_OPTIONS.includes(input.maxLength) ? input.maxLength : DEFAULT_SETTINGS.maxLength,
  };
}

export function parseSettings(raw) {
  try {
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/* --- favourites + history (plain storage objects, try/catch safe) -------- */

export const FAVOURITES_KEY = "namemint:favourites:v1";
export const HISTORY_KEY = "namemint:history:v1";
export const SETTINGS_KEY = "namemint:settings:v1";
export const MAX_HISTORY = 8;

export function isValidFavourite(entry) {
  return !!entry && typeof entry === "object" && !Array.isArray(entry)
    && typeof entry.id === "string" && entry.id.length > 0
    && typeof entry.name === "string" && isValidUsername(entry.name)
    && typeof entry.mode === "string" && isValidMode(entry.mode);
}

export function parseFavourites(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const out = [];
    for (const entry of parsed) {
      if (isValidFavourite(entry) && !seen.has(entry.id)) {
        seen.add(entry.id);
        out.push({ id: entry.id, name: entry.name, mode: entry.mode });
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function loadFavourites(storage) {
  try {
    return parseFavourites(storage.getItem(FAVOURITES_KEY));
  } catch {
    return [];
  }
}

export function saveFavourites(storage, list) {
  try {
    storage.setItem(FAVOURITES_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function toggleFavouriteList(list, entry) {
  const base = Array.isArray(list) ? [...list] : [];
  if (!isValidFavourite(entry)) return base;
  const at = base.findIndex((f) => f.id === entry.id);
  if (at >= 0) base.splice(at, 1);
  else base.push({ id: entry.id, name: entry.name, mode: entry.mode });
  return base;
}

export function isFavourite(list, id) {
  return Array.isArray(list) && list.some((f) => f.id === id);
}

export function loadSettings(storage) {
  try {
    return parseSettings(storage.getItem(SETTINGS_KEY));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage, settings) {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(settings)));
    return true;
  } catch {
    return false;
  }
}

export function parseHistory(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e) => e && typeof e === "object"
      && typeof e.text === "string" && e.text.length > 0).slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

export function loadHistory(storage) {
  try {
    return parseHistory(storage.getItem(HISTORY_KEY));
  } catch {
    return [];
  }
}

export function saveHistory(storage, list) {
  try {
    storage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_HISTORY)));
    return true;
  } catch {
    return false;
  }
}

export function addHistoryEntry(list, entry) {
  const base = Array.isArray(list) ? [...list] : [];
  if (!entry || typeof entry.text !== "string" || entry.text.length === 0) return base;
  base.unshift({
    text: entry.text,
    keyword: entry.keyword || "",
    mode: entry.mode || "",
    at: typeof entry.at === "number" ? entry.at : Date.now(),
  });
  return base.slice(0, MAX_HISTORY);
}
