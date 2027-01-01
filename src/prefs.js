const KEY = "movie-showcase:prefs";

const DEFAULTS = {
  country: "US",
  services: [],
  runtime: "",
  by: "",
  language: "",
  hide: [],
};

// Storage can be blocked or hold something unexpected, so never rely on it.
const loadPrefs = () => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return DEFAULTS;
  }
};

const savePrefs = (changes) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadPrefs(), ...changes }));
  } catch {
    // The page still works; the choice just isn't remembered.
  }
};

export { loadPrefs, savePrefs };
