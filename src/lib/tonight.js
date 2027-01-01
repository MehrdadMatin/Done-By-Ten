import { discoverMovies, fetchMovieListing } from "./api";
import { minutesUntil } from "./finish";
import { watchOptions } from "./services";

const ENOUGH = 12;
const MAX_PAGES_PER_LOAD = 5;
const LAST_PAGE = 500; // TMDB doesn't serve results past this.

const readFilters = (params) => {
  const list = (name) => (params.get(name) || "").split(",").filter(Boolean);
  const runtime = params.get("runtime") || "";
  const by = params.get("by") || "";
  return {
    country: /^[A-Z]{2}$/.test(params.get("country"))
      ? params.get("country")
      : "US",
    services: list("services"),
    runtime: /^\d{1,3}$/.test(runtime) ? runtime : "",
    by: /^(1?\d|2[0-3])$/.test(by) ? by : "",
    language: params.get("language") || "",
    hide: list("hide"),
  };
};

const writeFilters = (filters) => {
  const params = new URLSearchParams({ country: filters.country });
  if (filters.services.length) params.set("services", filters.services.join());
  if (filters.runtime) params.set("runtime", filters.runtime);
  if (filters.by) params.set("by", filters.by);
  if (filters.language) params.set("language", filters.language);
  if (filters.hide.length) params.set("hide", filters.hide.join());
  return params;
};

// The longest film that fits, in minutes, or null for no limit.
const runtimeLimit = (filters, now) => {
  const limits = [];
  if (filters.runtime) limits.push(Number(filters.runtime));
  if (filters.by) limits.push(minutesUntil(Number(filters.by), now));
  return limits.length ? Math.min(...limits) : null;
};

const toQuery = (filters, services, limit) => {
  const query = {
    sort_by: "popularity.desc",
    include_adult: "false",
    "vote_count.gte": 50,
    watch_region: filters.country,
    with_watch_providers: services.flatMap((s) => s.ids).join("|"),
    with_watch_monetization_types: "flatrate|free|ads",
  };
  if (limit !== null) query["with_runtime.lte"] = limit;
  if (filters.language) query.with_original_language = filters.language;
  if (filters.hide.length) query.without_genres = filters.hide.join();
  return query;
};

// TMDB's runtime filter lets through films whose listed runtime is longer, so
// every film is checked against its own details before it is shown.
const findTonight = async (
  filters,
  services,
  startPage,
  signal,
  now = Date.now()
) => {
  const limit = runtimeLimit(filters, now);
  if (limit !== null && limit <= 0) return { movies: [], nextPage: null };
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
        limit === null || (movie.runtime > 0 && movie.runtime <= limit);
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

export { findTonight, readFilters, writeFilters };
