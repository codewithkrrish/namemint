/* NameMint UI wiring — vanilla ES module, no dependencies.
   Runs entirely in the browser: generation, favourites and history all
   live in localStorage on this device only. Names are suggestions only —
   the page links each name out to Instagram, X and GitHub so you can
   check availability on the platform itself. */
import {
  MODES,
  MAX_LENGTH_OPTIONS,
  DEFAULT_NAME_COUNT,
  SAMPLE_KEYWORDS,
  DEFAULT_KEYWORDS,
  generateNames,
  searchNames,
  buildCopyAll,
  profileLinks,
  modeLabel,
  parseKeyword,
  loadFavourites,
  saveFavourites,
  toggleFavouriteList,
  isFavourite,
  loadSettings,
  saveSettings,
  loadHistory,
  saveHistory,
  addHistoryEntry,
  FAVOURITES_KEY,
  HISTORY_KEY,
  SETTINGS_KEY,
} from "./engine.js";

const $ = (id) => document.getElementById(id);

const storage = typeof localStorage !== "undefined" ? localStorage : null;

const state = {
  keyword: "",
  mode: "gaming",
  numbers: true,
  separators: true,
  symbols: false,
  maxLength: 20,
  search: "",
  seed: 1,
  names: [], // [{ id, name }]
  favourites: [],
  history: [],
};

function persistSettings() {
  if (!storage) return;
  saveSettings(storage, {
    mode: state.mode,
    numbers: state.numbers,
    separators: state.separators,
    symbols: state.symbols,
    maxLength: state.maxLength,
  });
}

function persistFavourites() {
  if (!storage) return;
  saveFavourites(storage, state.favourites);
}

function persistHistory() {
  if (!storage) return;
  saveHistory(storage, state.history);
}

async function copyText(text) {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the textarea fallback below.
  }
  try {
    if (typeof document !== "undefined" && typeof document.execCommand === "function") {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return !!ok;
    }
  } catch {
    return false;
  }
  return false;
}

function setStatus(message) {
  const el = $("copy-status");
  if (el) el.textContent = message;
}

function setActivePill(containerId, attr, value) {
  const container = $(containerId);
  if (!container) return;
  container.querySelectorAll(".pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset[attr] === value);
    pill.setAttribute("aria-pressed", pill.dataset[attr] === value ? "true" : "false");
  });
}

function buildPills(containerId, items, attr, onPick) {
  const container = $(containerId);
  if (!container) return;
  container.innerHTML = "";
  for (const item of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill";
    btn.dataset[attr] = item.id;
    btn.textContent = item.label;
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => onPick(item.id));
    container.appendChild(btn);
  }
}

function buildSampleChips() {
  const container = $("sample-chips");
  if (!container) return;
  container.innerHTML = "";
  for (const word of SAMPLE_KEYWORDS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sample-chip";
    btn.dataset.keyword = word;
    btn.textContent = word;
    btn.addEventListener("click", () => {
      setKeyword(word);
      generate();
    });
    container.appendChild(btn);
  }
}

function nameCard(entry) {
  const card = document.createElement("article");
  card.className = "name-card";
  card.dataset.nameId = entry.id;

  const nameEl = document.createElement("p");
  nameEl.className = "name-text";
  nameEl.textContent = entry.name;
  card.appendChild(nameEl);

  const meta = document.createElement("p");
  meta.className = "name-meta";
  meta.textContent = `${entry.name.length} characters · ${modeLabel(entry.mode || state.mode)}`;
  card.appendChild(meta);

  const links = document.createElement("p");
  links.className = "name-links";
  const checkLabel = document.createElement("span");
  checkLabel.className = "check-label";
  checkLabel.textContent = "Check on:";
  links.appendChild(checkLabel);
  for (const link of profileLinks(entry.name)) {
    const anchor = document.createElement("a");
    anchor.className = "check-link";
    anchor.href = link.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = link.label;
    links.appendChild(anchor);
  }
  card.appendChild(links);

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "copy-name-btn";
  copyBtn.textContent = "Copy";
  copyBtn.addEventListener("click", () => copyName(entry.id));
  actions.appendChild(copyBtn);

  const favBtn = document.createElement("button");
  favBtn.type = "button";
  favBtn.className = "fav-btn";
  const saved = isFavourite(state.favourites, entry.id);
  favBtn.classList.toggle("active", saved);
  favBtn.setAttribute("aria-pressed", saved ? "true" : "false");
  favBtn.textContent = saved ? "Saved" : "Save";
  favBtn.addEventListener("click", () => toggleFavourite(entry.id));
  actions.appendChild(favBtn);

  card.appendChild(actions);
  return card;
}

function visibleNames() {
  return searchNames(state.names, state.search);
}

function render() {
  const list = $("names-list");
  const countEl = $("names-count");
  const noteEl = $("results-note");
  const visible = visibleNames();

  if (list) {
    list.innerHTML = "";
    for (const entry of visible) list.appendChild(nameCard(entry));
  }
  if (countEl) {
    countEl.textContent = state.search.trim()
      ? `${visible.length} of ${state.names.length} names`
      : `${state.names.length} names`;
  }
  if (noteEl) {
    noteEl.textContent = state.search.trim() && visible.length === 0
      ? `No names match "${state.search.trim()}". Try another word.`
      : state.names.length === 0
        ? "No names fit the current settings — try a shorter keyword or a longer max length."
        : state.names.length < DEFAULT_NAME_COUNT
          ? `Only ${state.names.length} names fit within ${state.maxLength} characters — raise the max length for more.`
          : "";
  }

  // Favourites.
  const favSection = $("favourites-section");
  const favList = $("favourites-list");
  const clearFavBtn = $("clear-favourites-btn");
  if (favSection && favList) {
    favList.innerHTML = "";
    for (const entry of state.favourites) favList.appendChild(nameCard(entry));
    favSection.hidden = state.favourites.length === 0;
  }
  if (clearFavBtn) clearFavBtn.hidden = state.favourites.length === 0;

  // History.
  const histSection = $("history-section");
  const histList = $("history-list");
  const clearHistBtn = $("clear-history-btn");
  if (histSection && histList) {
    histList.innerHTML = "";
    for (const entry of state.history) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-item";
      btn.textContent = entry.text;
      btn.title = "Click to copy this name";
      btn.addEventListener("click", async () => {
        if (await copyText(entry.text)) setStatus("Copied that name to the clipboard.");
        else setStatus("Copy did not work in this browser — select the text manually.");
      });
      li.appendChild(btn);
      const meta = document.createElement("span");
      meta.className = "history-meta";
      const when = entry.at ? new Date(entry.at).toLocaleTimeString() : "";
      meta.textContent = [entry.keyword, entry.mode, when].filter(Boolean).join(" · ");
      li.appendChild(meta);
      histList.appendChild(li);
    }
    histSection.hidden = state.history.length === 0;
  }
  if (clearHistBtn) clearHistBtn.hidden = state.history.length === 0;

  setActivePill("mode-pills", "mode", state.mode);
  const numbersToggle = $("numbers-toggle");
  if (numbersToggle) numbersToggle.checked = state.numbers;
  const separatorsToggle = $("separators-toggle");
  if (separatorsToggle) separatorsToggle.checked = state.separators;
  const symbolsToggle = $("symbols-toggle");
  if (symbolsToggle) symbolsToggle.checked = state.symbols;
  const maxLengthSelect = $("max-length-select");
  if (maxLengthSelect) maxLengthSelect.value = String(state.maxLength);
}

function runGeneration() {
  state.names = generateNames({
    keyword: state.keyword,
    mode: state.mode,
    numbers: state.numbers,
    separators: state.separators,
    symbols: state.symbols,
    maxLength: state.maxLength,
    count: DEFAULT_NAME_COUNT,
    seed: state.seed,
  });
  if (state.names.length > 0) {
    const words = parseKeyword(state.keyword);
    state.history = addHistoryEntry(state.history, {
      text: state.names[0].name,
      keyword: words.join(" ") || DEFAULT_KEYWORDS[state.mode],
      mode: modeLabel(state.mode),
      at: Date.now(),
    });
    persistHistory();
  }
  render();
  return state.names;
}

export function generate() {
  state.seed = (Date.now() % 2147483647) || 1;
  const names = runGeneration();
  setStatus(`Generated ${names.length} usernames.`);
  return names;
}

export function regenerate() {
  state.seed = (state.seed + 1) % 2147483647 || 1;
  const names = runGeneration();
  setStatus(`Shuffled — ${names.length} fresh usernames.`);
  return names;
}

export function setMode(id) {
  const valid = MODES.some((m) => m.id === id);
  if (!valid) return state.mode;
  state.mode = id;
  persistSettings();
  runGeneration();
  return state.mode;
}

export function setNumbers(value) {
  state.numbers = !!value;
  persistSettings();
  runGeneration();
  return state.numbers;
}

export function setSeparators(value) {
  state.separators = !!value;
  persistSettings();
  runGeneration();
  return state.separators;
}

export function setSymbols(value) {
  state.symbols = !!value;
  persistSettings();
  runGeneration();
  return state.symbols;
}

export function setMaxLength(value) {
  const n = Number(value);
  if (!MAX_LENGTH_OPTIONS.includes(n)) return state.maxLength;
  state.maxLength = n;
  persistSettings();
  runGeneration();
  return state.maxLength;
}

export function setKeyword(value) {
  state.keyword = typeof value === "string" ? value.trim() : "";
  const input = $("keyword-input");
  if (input) input.value = state.keyword;
  return state.keyword;
}

export function setSearch(value) {
  state.search = typeof value === "string" ? value : "";
  const input = $("search-input");
  if (input) input.value = state.search;
  render();
  return state.search;
}

function findName(id) {
  return state.names.find((n) => n.id === id)
    || state.favourites.find((n) => n.id === id)
    || null;
}

export function toggleFavourite(id) {
  const entry = findName(id);
  if (!entry) return [...state.favourites];
  state.favourites = toggleFavouriteList(state.favourites,
    { id: entry.id, name: entry.name, mode: entry.mode || state.mode });
  persistFavourites();
  render();
  return [...state.favourites];
}

export async function copyName(id) {
  const entry = findName(id);
  if (!entry) return false;
  if (await copyText(entry.name)) {
    setStatus("Username copied to the clipboard.");
    return true;
  }
  setStatus("Copy did not work in this browser — select the text manually.");
  return false;
}

export async function copyAllNames() {
  if (state.names.length === 0) {
    setStatus("Nothing to copy yet — generate some usernames first.");
    return false;
  }
  if (await copyText(buildCopyAll(state.names))) {
    setStatus(`Copied all ${state.names.length} usernames to the clipboard.`);
    return true;
  }
  setStatus("Copy did not work in this browser — select the text manually.");
  return false;
}

export function clearFavourites() {
  state.favourites = [];
  persistFavourites();
  render();
  setStatus("Favourites cleared.");
  return [];
}

export function clearHistory() {
  state.history = [];
  persistHistory();
  render();
  setStatus("History cleared.");
  return [];
}

export function getState() {
  return {
    keyword: state.keyword,
    mode: state.mode,
    numbers: state.numbers,
    separators: state.separators,
    symbols: state.symbols,
    maxLength: state.maxLength,
    search: state.search,
    seed: state.seed,
    names: state.names.map((n) => ({ ...n })),
    visibleCount: visibleNames().length,
    totalCount: state.names.length,
    favourites: state.favourites.map((f) => ({ ...f })),
    history: state.history.map((h) => ({ ...h })),
  };
}

function init() {
  const saved = storage ? loadSettings(storage) : null;
  if (saved) {
    state.mode = saved.mode;
    state.numbers = saved.numbers;
    state.separators = saved.separators;
    state.symbols = saved.symbols;
    state.maxLength = saved.maxLength;
  }
  state.favourites = storage ? loadFavourites(storage) : [];
  state.history = storage ? loadHistory(storage) : [];

  buildPills("mode-pills", MODES, "mode", setMode);
  buildSampleChips();

  const numbersToggle = $("numbers-toggle");
  if (numbersToggle) {
    numbersToggle.checked = state.numbers;
    numbersToggle.addEventListener("change", () => setNumbers(numbersToggle.checked));
  }
  const separatorsToggle = $("separators-toggle");
  if (separatorsToggle) {
    separatorsToggle.checked = state.separators;
    separatorsToggle.addEventListener("change", () => setSeparators(separatorsToggle.checked));
  }
  const symbolsToggle = $("symbols-toggle");
  if (symbolsToggle) {
    symbolsToggle.checked = state.symbols;
    symbolsToggle.addEventListener("change", () => setSymbols(symbolsToggle.checked));
  }

  const maxLengthSelect = $("max-length-select");
  if (maxLengthSelect) {
    maxLengthSelect.innerHTML = "";
    for (const n of MAX_LENGTH_OPTIONS) {
      const option = document.createElement("option");
      option.value = String(n);
      option.textContent = n === 0 ? "No limit" : `Up to ${n} characters`;
      maxLengthSelect.appendChild(option);
    }
    maxLengthSelect.value = String(state.maxLength);
    maxLengthSelect.addEventListener("change", () => setMaxLength(maxLengthSelect.value));
  }

  const keywordInput = $("keyword-input");
  if (keywordInput) {
    keywordInput.addEventListener("input", () => { state.keyword = keywordInput.value; });
  }

  const searchInput = $("search-input");
  if (searchInput) {
    searchInput.addEventListener("input", () => setSearch(searchInput.value));
  }

  const generateBtn = $("generate-btn");
  if (generateBtn) generateBtn.addEventListener("click", generate);

  const shuffleBtn = $("shuffle-btn");
  if (shuffleBtn) shuffleBtn.addEventListener("click", regenerate);

  const copyAllBtn = $("copy-all-btn");
  if (copyAllBtn) copyAllBtn.addEventListener("click", copyAllNames);

  const clearFavBtn = $("clear-favourites-btn");
  if (clearFavBtn) clearFavBtn.addEventListener("click", clearFavourites);

  const clearHistBtn = $("clear-history-btn");
  if (clearHistBtn) clearHistBtn.addEventListener("click", clearHistory);

  state.seed = 7;
  runGeneration();
}

if (typeof document !== "undefined") init();

export { FAVOURITES_KEY, HISTORY_KEY, SETTINGS_KEY };
