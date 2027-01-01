import { discoverMovies, fetchMovieListing } from "./api";
import { isClock, suggestedFinish, viewingWindow } from "./finish";
import { loadPrefs } from "./prefs";
import { watchOptions } from "./services";

const ENOUGH = 12;
const MAX_PAGES_PER_LOAD = 5;
const LAST_PAGE = 500; // TMDB doesn't serve results past this.
const SHORTEST_FILM = 40; // The usual definition of a feature, in minutes.

const SORTS = {
  popular: { label: "Most popular", query: { sort_by: "popularity.desc" } },
  rated: {
    label: "Highest rated",
    // Enough votes that a few fans can't put a film on top.
    query: { sort_by: "vote_average.desc", "vote_count.gte": 500 },
  },
  newest: { label: "Newest", query: { sort_by: "primary_release_date.desc" } },
};

// Earlier links used whole hours, such as by=22.
const readClock = (text) => {
  if (/^\d{1,2}$/.test(text ?? "")) text = `${text.padStart(2, "0")}:00`;
  return isClock(text) ? text : "";
};
const readMinutes = (text) => (/^[1-9]\d{0,2}$/.test(text ?? "") ? text : "");

const readFilters = (params) => {
  const list = (name) => (params.get(name) || "").split(",").filter(Boolean);
  const sort = params.get("sort");
  return {
    country: /^[A-Z]{2}$/.test(params.get("country"))
      ? params.get("country")
      : "US",
    services: list("services"),
    from: readClock(params.get("from")),
    by: readClock(params.get("by")),
    min: readMinutes(params.get("min")),
    max: readMinutes(params.get("max") ?? params.get("runtime")),
    language: params.get("language") || "",
    genres: list("genres"),
    hide: list("hide"),
    sort: Object.hasOwn(SORTS, sort ?? "") ? sort : "popular",
  };
};

const writeFilters = (filters) => {
  const params = new URLSearchParams({ country: filters.country });
  for (const name of ["services", "genres", "hide"]) {
    if (filters[name].length) params.set(name, filters[name].join());
  }
  for (const name of ["from", "by", "min", "max", "language"]) {
    if (filters[name]) params.set(name, filters[name]);
  }
  if (filters.sort !== "popular") params.set("sort", filters.sort);
  return params;
};

// What to start with when the address has no filters. A usual finish time that
// no longer leaves room for a film is replaced for tonight.
const startingFilters = (now) => {
  const prefs = loadPrefs();
  const tooLate =
    prefs.by === null ||
    (prefs.by && viewingWindow({ by: prefs.by }, now).minutes < 60);
  return {
    ...readFilters(new URLSearchParams()),
    ...prefs,
    by: tooLate ? suggestedFinish(now) : prefs.by,
  };
};

// The longest film that fits, in minutes, or null for no limit.
const runtimeLimit = (filters, now) => {
  const limits = [
    viewingWindow(filters, now).minutes,
    filters.max ? Number(filters.max) : null,
  ].filter((limit) => limit !== null);
  return limits.length ? Math.min(...limits) : null;
};

const toQuery = (filters, services, limit) => {
  const query = {
    include_adult: "false",
    "vote_count.gte": 50,
    "primary_release_date.lte": toDate(Date.now()),
    watch_region: filters.country,
    with_watch_providers: services.flatMap((s) => s.ids).join("|"),
    with_watch_monetization_types: "flatrate|free|ads",
    ...SORTS[filters.sort].query,
  };
  if (limit !== null) query["with_runtime.lte"] = limit;
  if (filters.min) query["with_runtime.gte"] = filters.min;
  if (filters.language) query.with_original_language = filters.language;
  if (filters.genres.length) query.with_genres = filters.genres.join("|");
  if (filters.hide.length) query.without_genres = filters.hide.join();
  return query;
};

const toDate = (time) => new Date(time).toISOString().slice(0, 10);

// TMDB's runtime filter lets through films whose listed runtime is longer, so
// every film is checked against its own details before it is shown.
const findTonight = async (filters, services, startPage, signal, now) => {
  const limit = runtimeLimit(filters, now);
  const min = Number(filters.min) || 0;
  if (limit !== null && limit < Math.max(min, 1)) {
    return { movies: [], nextPage: null };
  }
  const query = toQuery(filters, services, limit);
  const wanted = new Set(services.map((service) => service.slug));
  const movies = [];
  let page = startPage;
  let lastPage = startPage;

  for (let i = 0; i < MAX_PAGES_PER_LOAD && page <= lastPage; i++) {
    const found = await discoverMovies({ ...query, page }, signal);
    lastPage = Math.min(found.total_pages, LAST_PAGE);
    page++;

    const details = await Promise.allSettled(
      found.results.map((movie) => fetchMovieListing(movie.id, signal))
    );
    signal?.throwIfAborted();
    if (details.length && details.every((d) => d.status === "rejected")) {
      throw details[0].reason;
    }

    for (const { value: movie } of details) {
      if (!movie) continue;
      const fits =
        (limit === null && !min) ||
        (movie.runtime > 0 &&
          movie.runtime >= min &&
          movie.runtime <= (limit ?? Infinity));
      const { subscription, free } = watchOptions(
        movie["watch/providers"]?.results?.[filters.country]
      );
      const on = [
        ...new Set(
          [...subscription, ...free]
            .filter((service) => wanted.has(service.slug))
            .map((service) => service.name)
        ),
      ];
      if (fits && on.length) movies.push({ ...movie, on });
    }
    if (movies.length >= ENOUGH) break;
  }

  return { movies, nextPage: page <= lastPage ? page : null };
};

export {
  SHORTEST_FILM,
  SORTS,
  findTonight,
  readFilters,
  startingFilters,
  writeFilters,
};
