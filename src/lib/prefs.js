import { isClock } from "./finish";

const KEY = "movie-showcase:prefs";

// `by` is null until someone chooses a finish time, and "" for no limit.
// Only lasting choices are kept: tonight's mood shouldn't shape tomorrow's.
const DEFAULTS = {
  country: "US",
  services: [],
  by: null,
  language: "",
  hide: [],
};

const pickSaved = (values) =>
  Object.fromEntries(
    Object.keys(DEFAULTS)
      .filter((name) => values?.[name] !== undefined)
      .map((name) => [name, values[name]])
  );

// Storage can be blocked or hold something unexpected, so never rely on it.
const loadPrefs = () => {
  try {
    const saved = pickSaved(JSON.parse(localStorage.getItem(KEY)));
    if (saved.by !== "" && !isClock(saved.by)) saved.by = null;
    return { ...DEFAULTS, ...saved };
  } catch {
    return DEFAULTS;
  }
};

const savePrefs = (changes) => {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...loadPrefs(), ...pickSaved(changes) })
    );
  } catch {
    // The page still works; the choice just isn't remembered.
  }
};

export { loadPrefs, savePrefs };
