import { useEffect, useState } from "react";
import { searchMovies } from "../lib/api";

function FilmPicker({ onPick }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState({ query: "", films: [] });
  const [failed, setFailed] = useState(false);
  const query = text.trim();

  useEffect(() => {
    if (query.length < 2) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchMovies(query, 1, controller.signal)
        .then((data) => {
          setFailed(false);
          setFound({ query, films: data.results.slice(0, 7) });
        })
        .catch(() => {
          if (!controller.signal.aborted) setFailed(true);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const pick = (film) => {
    setText("");
    onPick(film);
  };
  const films = query.length >= 2 ? found.films : [];

  return (
    <div className="picker">
      <label className="field">
        <span>Your guess</span>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start typing a film title"
          autoComplete="off"
        />
      </label>
      {failed && <p role="alert">Search isn't working right now. Try again.</p>}
      {query.length >= 2 && found.query === query && films.length === 0 && (
        <p className="muted">No films with that title.</p>
      )}
      {films.length > 0 && (
        <ul>
          {films.map((film) => (
            <li key={film.id}>
              <button type="button" onClick={() => pick(film)}>
                {film.title}{" "}
                <span className="muted">{film.release_date?.slice(0, 4)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default FilmPicker;
