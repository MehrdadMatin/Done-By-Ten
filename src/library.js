import { createStore } from "./store";

const LISTS = ["watchlist", "seen"];
const store = createStore("movie-showcase:library", { watchlist: [], seen: [] });

// Keep only what the lists and stats need.
const toEntry = (movie) => ({
  id: movie.id,
  title: movie.title,
  poster_path: movie.poster_path ?? null,
  release_date: movie.release_date ?? "",
  runtime: movie.runtime ?? 0,
  genres: (movie.genres ?? []).map((genre) => genre.name),
  directors: (movie.credits?.crew ?? [])
    .filter((person) => person.job === "Director")
    .map((person) => person.name),
});

const without = (list, id) => list.filter((movie) => movie.id !== id);

const toggleIn = (name, movie) => {
  const library = store.get();
  const listed = library[name].some((m) => m.id === movie.id);
  const next = {
    ...library,
    [name]: listed
      ? without(library[name], movie.id)
      : [toEntry(movie), ...library[name]],
  };
  // Once it's seen, it no longer belongs on the watchlist.
  if (name === "seen" && !listed) {
    next.watchlist = without(next.watchlist, movie.id);
  }
  store.set(next);
};

const isEntry = (movie) =>
  Number.isInteger(movie?.id) &&
  typeof movie.title === "string" &&
  Array.isArray(movie.genres) &&
  Array.isArray(movie.directors);

// Adds a backup to what's already here; it never removes anything.
const importLibrary = (text) => {
  const data = JSON.parse(text);
  const library = { ...store.get() };
  let added = 0;
  for (const name of LISTS) {
    const known = new Set(library[name].map((movie) => movie.id));
    const fresh = (Array.isArray(data?.[name]) ? data[name] : []).filter(
      (movie) => isEntry(movie) && !known.has(movie.id)
    );
    library[name] = [...library[name], ...fresh];
    added += fresh.length;
  }
  store.set(library);
  return added;
};

const topOf = (values, limit = 5) => {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, limit);
};

const libraryStats = (seen) => ({
  films: seen.length,
  hours: Math.round(seen.reduce((sum, m) => sum + (m.runtime || 0), 0) / 60),
  genres: topOf(seen.flatMap((movie) => movie.genres)),
  directors: topOf(seen.flatMap((movie) => movie.directors)),
  decades: topOf(
    seen
      .filter((movie) => movie.release_date)
      .map((movie) => `${movie.release_date.slice(0, 3)}0s`)
  ),
});

const useLibrary = store.use;
const exportLibrary = () => JSON.stringify(store.get(), null, 2);

export { exportLibrary, importLibrary, libraryStats, toggleIn, useLibrary };
