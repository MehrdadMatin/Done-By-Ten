import { useState } from "react";
import { Link } from "react-router";
import {
  exportLibrary,
  importLibrary,
  libraryStats,
  useLibrary,
} from "../lib/library";
import useTitle from "../lib/useTitle";
import MovieCard from "./MovieCard";

function Ranking({ title, items }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3>{title}</h3>
      <ol>
        {items.map(([name, count]) => (
          <li key={name}>
            <span>{name}</span>
            <span className="muted">
              {count} {count === 1 ? "film" : "films"}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Stats({ seen }) {
  const stats = libraryStats(seen);
  return (
    <section>
      <h2>
        {stats.films} {stats.films === 1 ? "film" : "films"} seen, about{" "}
        {stats.hours} {stats.hours === 1 ? "hour" : "hours"} of your life
      </h2>
      <div className="rankings">
        <Ranking title="Genres" items={stats.genres} />
        <Ranking title="Directors" items={stats.directors} />
        <Ranking title="Decades" items={stats.decades} />
      </div>
    </section>
  );
}

function Shelf({ title, movies, empty }) {
  return (
    <section>
      <h2>{title}</h2>
      {movies.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <div className="movie-grid">
          {movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}
    </section>
  );
}

function MyFilms() {
  const { watchlist, seen } = useLibrary();
  const [message, setMessage] = useState("");
  useTitle("My films");

  const download = () => {
    const url = URL.createObjectURL(
      new Blob([exportLibrary()], { type: "application/json" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-films.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const restore = async (event) => {
    const input = event.target;
    try {
      const added = importLibrary(await input.files[0].text());
      setMessage(`Added ${added} ${added === 1 ? "film" : "films"}.`);
    } catch {
      setMessage("That file isn't a Done by Ten backup.");
    }
    input.value = "";
  };

  return (
    <div className="page shelves">
      <h1 className="search-title">My films</h1>
      {seen.length > 0 && <Stats seen={seen} />}
      <Shelf
        title="Watchlist"
        movies={watchlist}
        empty="Nothing here yet. Add films from their pages."
      />
      {watchlist.length >= 2 && (
        <Link to="/play/showdown" className="button">
          Can't decide? Start a showdown
        </Link>
      )}
      <Shelf
        title="Seen"
        movies={seen}
        empty="Mark films as seen to build your stats."
      />
      <section>
        <h2>Backup</h2>
        <p className="muted">
          Your films are saved only in this browser. Save a copy to move them or
          keep them safe.
        </p>
        <div className="actions">
          <button type="button" className="outline" onClick={download}>
            Save a copy
          </button>
          <label className="button outline file">
            Restore a copy
            <input
              type="file"
              accept="application/json,.json"
              onChange={restore}
            />
          </label>
        </div>
        <p role="status">{message}</p>
      </section>
    </div>
  );
}

export default MyFilms;
