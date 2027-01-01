const DAY = 24 * 60 * 60 * 1000;
const NEW_FOR = 60 * DAY;
const MOST = 6;

// The cinema list also holds long runs and re-releases, so new films come
// first and the others only fill in when there are too few.
const pickFeatured = (movies, now = Date.now()) => {
  const usable = movies.filter((movie) => movie.backdrop_path);
  const isNew = (movie) =>
    now - new Date(`${movie.release_date}T00:00`).getTime() <= NEW_FOR;
  const recent = usable.filter(isNew);
  const rest = usable.filter((movie) => !isNew(movie));
  return [...recent, ...rest].slice(0, Math.min(MOST, Math.max(3, recent.length)));
};

export { pickFeatured };
