import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  clockLabel,
  finishTime,
  shiftClock,
  suggestedFinish,
  viewingWindow,
} from "../lib/finish";
import { useLibrary } from "../lib/library";
import { SHORTEST_FILM, findTonight } from "../lib/tonight";
import Choice from "./Choice";
import { NO_FILTERS, activeFilters } from "./FilterBar";
import MovieCard from "./MovieCard";
import { PosterSkeletons } from "./Skeletons";

// Nothing matched, so offer the changes most likely to help.
function NoFilms({ filters, genres, now, onChange }) {
  const { minutes } = viewingWindow(filters, now);
  const active = activeFilters(filters, genres);
  const tooShort = minutes !== null && minutes < SHORTEST_FILM;
  const later = tooShort ? suggestedFinish(now) : shiftClock(filters.by || "00:00", 30);

  return (
    <div className="status no-films">
      <p>
        {tooShort
          ? "There isn't time for a film before then."
          : "No films fit all of that."}
      </p>
      <div className="actions">
        {filters.by && (
          <button
            type="button"
            onClick={() =>
              onChange(tooShort ? { by: later, from: "" } : { by: later })
            }
          >
            {tooShort
              ? `Finish by ${clockLabel(new Date(`2000-01-01T${later}`))} instead`
              : "Finish 30 minutes later"}
          </button>
        )}
        {active.slice(0, 3).map(([label, change]) => (
          <button
            key={label}
            type="button"
            className="outline"
            onClick={() => onChange(change)}
          >
            Remove "{label}"
          </button>
        ))}
        {active.length > 1 && (
          <button
            type="button"
            className="quiet"
            onClick={() => onChange(NO_FILTERS)}
          >
            Remove all filters
          </button>
        )}
      </div>
    </div>
  );
}

// The parent remounts this whenever the filters change.
function TonightResults({
  filters,
  services,
  genres,
  now,
  onChange,
  onStatus,
}) {
  const [page, setPage] = useState(1);
  const [movies, setMovies] = useState([]);
  const [nextPage, setNextPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hideSeen, setHideSeen] = useState(false);
  const { seen: seenFilms } = useLibrary();
  const seenIds = new Set(seenFilms.map((movie) => movie.id));
  const shown = hideSeen ? movies.filter((m) => !seenIds.has(m.id)) : movies;
  const { start, end } = viewingWindow(filters, now);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    findTonight(filters, services, page, signal, now)
      .then((found) => {
        if (signal.aborted) return;
        setMovies((current) => {
          const known = new Set(current.map((movie) => movie.id));
          return [...current, ...found.movies.filter((m) => !known.has(m.id))];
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
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const loadMore = () => {
    setLoading(true);
    setPage(nextPage);
  };

  const count = `${shown.length}${nextPage ? "+" : ""} ${
    shown.length === 1 && !nextPage ? "film" : "films"
  }`;

  const found = end ? `${count} done by ${clockLabel(end)}` : count;
  const heading = loading && movies.length === 0 ? "Finding films..." : found;
  const status = error ? "" : heading;
  useEffect(() => onStatus(status), [status, onStatus]);

  return (
    <>
      <div className="results-head">
        <h2>{(loading || shown.length > 0) && heading}</h2>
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
      </div>
      <div className="movie-grid">
        {shown.map((movie) => (
          <MovieCard
            key={movie.id}
            movie={movie}
            note={movie.runtime > 0 && `Ends ${finishTime(movie.runtime, start)}`}
          />
        ))}
        {loading && <PosterSkeletons count={movies.length > 0 ? 6 : 12} />}
      </div>
      {error && <p className="status" role="alert">{error.message}</p>}
      {!loading && !error && shown.length === 0 && (
        <NoFilms
          filters={filters}
          genres={genres}
          now={now}
          onChange={onChange}
        />
      )}
      {!loading && !error && nextPage && (
        <button type="button" className="load-more" onClick={loadMore}>
          Load more
        </button>
      )}
    </>
  );
}

export default TonightResults;
