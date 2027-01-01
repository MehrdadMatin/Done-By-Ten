import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { fetchGenres, fetchProviders, fetchWatchCountries } from "../lib/api";
import { finishHours, finishTime, hourName } from "../lib/finish";
import { languageName } from "../lib/format";
import { useLibrary } from "../lib/library";
import { loadPrefs, savePrefs } from "../lib/prefs";
import { servicesForCountry } from "../lib/services";
import { findTonight, readFilters, writeFilters } from "../lib/tonight";
import siteUrl from "../lib/siteUrl";
import useTitle from "../lib/useTitle";
import CountrySelect from "./CountrySelect";
import JustWatchCredit from "./JustWatchCredit";
import MovieCard from "./MovieCard";
import { PosterSkeletons } from "./Skeletons";

const RUNTIMES = [
  ["", "Any length"],
  ["90", "90 minutes or less"],
  ["100", "100 minutes or less"],
  ["120", "2 hours or less"],
  ["150", "2½ hours or less"],
];
const LANGUAGES =
  "ar da de en es fa fr hi id it ja ko nl no pl pt ru sv ta te th tr zh"
    .split(" ")
    .map((code) => [code, languageName(code)])
    .sort((a, b) => a[1].localeCompare(b[1]));
const SHOWN_SERVICES = 12;

function Results({ filters, services }) {
  const [now] = useState(() => Date.now());
  const [page, setPage] = useState(1);
  const [movies, setMovies] = useState([]);
  const [nextPage, setNextPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hideSeen, setHideSeen] = useState(false);
  const { seen: seenFilms } = useLibrary();
  const seenIds = new Set(seenFilms.map((movie) => movie.id));
  const shown = hideSeen ? movies.filter((m) => !seenIds.has(m.id)) : movies;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    findTonight(filters, services, page, signal, now)
      .then((found) => {
        if (signal.aborted) return;
        setMovies((current) => {
          const seen = new Set(current.map((movie) => movie.id));
          return [...current, ...found.movies.filter((m) => !seen.has(m.id))];
        });
        setNextPage(found.nextPage);
        setLoading(false);
      })
      .catch((err) => {
        if (signal.aborted) return;
        setError(err);
        setLoading(false);
      });
    return () => controller.abort();
    // The parent remounts this component when the filters change.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const loadMore = () => {
    setLoading(true);
    setPage(nextPage);
  };

  return (
    <>
      {movies.length > 0 && (
        <div className="actions">
          {seenFilms.length > 0 && (
            <Choice
              checked={hideSeen}
              onChange={() => setHideSeen(!hideSeen)}
            >
              Hide films I've seen
            </Choice>
          )}
          {shown.length >= 2 && (
            <Link
              to="/play/showdown"
              state={{
                movies: shown.map(({ id, title, poster_path }) => ({
                  id,
                  title,
                  poster_path,
                })),
              }}
              className="button outline"
            >
              Can't decide? Start a showdown
            </Link>
          )}
        </div>
      )}
      <div className="movie-grid">
        {shown.map((movie) => (
          <MovieCard
            key={movie.id}
            movie={movie}
            note={filters.by && `Done by ${finishTime(movie.runtime, now)}`}
          />
        ))}
        {loading && <PosterSkeletons count={movies.length > 0 ? 6 : 12} />}
      </div>
      {error && <p className="status" role="alert">{error.message}</p>}
      {!loading && !error && shown.length === 0 && (
        <p className="status">
          {filters.by
            ? `Nothing here finishes by ${hourName(filters.by)} if you start now. Try a later time or another service.`
            : "No films matched. Try a longer runtime or another service."}
        </p>
      )}
      {!loading && !error && nextPage && (
        <button type="button" className="load-more" onClick={loadMore}>
          Load more
        </button>
      )}
    </>
  );
}

function Choice({ checked, onChange, children }) {
  return (
    <label className="choice">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{children}</span>
    </label>
  );
}

const toggle = (list, item) =>
  list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

function Tonight() {
  const [params, setParams] = useSearchParams();
  const [countries, setCountries] = useState([]);
  const [genres, setGenres] = useState([]);
  const [available, setAvailable] = useState({ country: null, services: [] });
  const [showAll, setShowAll] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now] = useState(() => Date.now());
  const [error, setError] = useState(null);
  useTitle("Tonight");

  // A shared link wins over this browser's saved choices.
  const filters = params.size > 0 ? readFilters(params) : loadPrefs();
  const { country } = filters;
  const filterKey = writeFilters(filters).toString();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    Promise.all([fetchWatchCountries(signal), fetchGenres(signal)])
      .then(([regions, genreList]) => {
        if (signal.aborted) return;
        setCountries(regions.results.map((region) => region.iso_3166_1));
        setGenres(genreList.genres);
      })
      .catch((err) => {
        if (!signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetchProviders(country, signal)
      .then((data) => {
        if (signal.aborted) return;
        setAvailable({
          country,
          services: servicesForCountry(data.results, country),
        });
      })
      .catch((err) => {
        if (!signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [country]);

  const update = (changes) => {
    const next = { ...filters, ...changes };
    savePrefs(next);
    setCopied(false);
    setParams(writeFilters(next), { replace: true });
  };

  const copyLink = async () => {
    const url = `${siteUrl("tonight")}?${filterKey}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  const ready = available.country === country;
  const services = ready ? available.services : [];
  const selected = services.filter((s) => filters.services.includes(s.slug));
  const visible = showAll
    ? services
    : services.filter(
        (s, i) => i < SHOWN_SERVICES || filters.services.includes(s.slug)
      );

  return (
    <div className="page">
      <h1 className="search-title">What can you watch tonight?</h1>
      <form className="filters" onSubmit={(e) => e.preventDefault()}>
        <fieldset>
          <legend>Your services</legend>
          {!ready && !error && <p className="muted">Loading services...</p>}
          <div className="choices">
            {visible.map((service) => (
              <Choice
                key={service.slug}
                checked={filters.services.includes(service.slug)}
                onChange={() =>
                  update({ services: toggle(filters.services, service.slug) })
                }
              >
                {service.name}
              </Choice>
            ))}
            {services.length > SHOWN_SERVICES && (
              <button
                type="button"
                className="quiet"
                onClick={() => setShowAll(!showAll)}
              >
                {showAll ? "Show fewer" : `Show all ${services.length}`}
              </button>
            )}
          </div>
        </fieldset>
        <div className="fields">
          <CountrySelect
            countries={countries}
            value={country}
            onChange={(next) => update({ country: next })}
          />
          <label className="field">
            <span>Finish by</span>
            <select
              value={filters.by}
              onChange={(e) => update({ by: e.target.value })}
            >
              <option value="">Any time</option>
              {finishHours(now, filters.by).map((hour) => (
                <option key={hour} value={hour}>
                  {hourName(hour)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Length</span>
            <select
              value={filters.runtime}
              onChange={(e) => update({ runtime: e.target.value })}
            >
              {RUNTIMES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Original language</span>
            <select
              value={filters.language}
              onChange={(e) => update({ language: e.target.value })}
            >
              <option value="">Any language</option>
              {LANGUAGES.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {genres.length > 0 && (
          <details>
            <summary>
              Hide genres{filters.hide.length > 0 && ` (${filters.hide.length})`}
            </summary>
            <div className="choices">
              {genres.map((genre) => (
                <Choice
                  key={genre.id}
                  checked={filters.hide.includes(String(genre.id))}
                  onChange={() =>
                    update({ hide: toggle(filters.hide, String(genre.id)) })
                  }
                >
                  {genre.name}
                </Choice>
              ))}
            </div>
          </details>
        )}
      </form>
      {error && <p className="status" role="alert">{error.message}</p>}
      {ready && selected.length === 0 && (
        <p className="status">Pick the services you have to see films.</p>
      )}
      {selected.length > 0 && (
        <>
          <div className="results-bar">
            <JustWatchCredit />
            <button type="button" className="quiet" onClick={copyLink}>
              {copied ? "Link copied" : "Copy link to these filters"}
            </button>
          </div>
          <Results key={filterKey} filters={filters} services={selected} />
        </>
      )}
    </div>
  );
}

export default Tonight;
