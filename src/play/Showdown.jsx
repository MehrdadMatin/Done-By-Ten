import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { fetchNewMovies, imageUrl } from "../lib/api";
import { PosterSkeletons } from "../components/Skeletons";
import { useLibrary } from "../lib/library";
import useTitle from "../lib/useTitle";

const ROUND_NAMES = { 2: "Final", 4: "Semi-final", 8: "Quarter-final" };

const shuffle = (items) => {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

// A bracket needs 2, 4 or 8 films.
const drawFilms = (films) => {
  const size = [8, 4, 2].find((n) => films.length >= n) ?? 0;
  return shuffle(films).slice(0, size);
};

function Contender({ film, onPick }) {
  return (
    <button type="button" className="contender" onClick={onPick}>
      <span className="poster">
        {film.poster_path && (
          <img src={imageUrl(film.poster_path, "w500")} alt="" />
        )}
      </span>
      <span>{film.title}</span>
    </button>
  );
}

function Bracket({ films, onRestart }) {
  const [round, setRound] = useState(films);
  const [winners, setWinners] = useState([]);

  if (round.length === 1) {
    const [winner] = round;
    return (
      <div className="winner" role="status">
        <div className="poster">
          {winner.poster_path && (
            <img src={imageUrl(winner.poster_path, "w500")} alt="" />
          )}
        </div>
        <div>
          <p className="muted">Tonight you're watching</p>
          <h2>{winner.title}</h2>
          <div className="actions">
            <Link to={`/movie/${winner.id}`} className="button">
              See where to watch it
            </Link>
            <button type="button" className="outline" onClick={onRestart}>
              Start over
            </button>
          </div>
        </div>
      </div>
    );
  }

  const match = winners.length;
  const pair = [round[match * 2], round[match * 2 + 1]];
  const pick = (film) => {
    const next = [...winners, film];
    if (next.length * 2 === round.length) {
      setRound(next);
      setWinners([]);
    } else {
      setWinners(next);
    }
  };

  return (
    <>
      <p role="status">
        {ROUND_NAMES[round.length]}
        {round.length > 2 && ` ${match + 1} of ${round.length / 2}`}. Which would
        you rather watch?
      </p>
      <div className="match">
        <Contender key={pair[0].id} film={pair[0]} onPick={() => pick(pair[0])} />
        <span className="versus">or</span>
        <Contender key={pair[1].id} film={pair[1]} onPick={() => pick(pair[1])} />
      </div>
    </>
  );
}

function Showdown() {
  const { state } = useLocation();
  const { watchlist, seen } = useLibrary();
  const [playing, setPlaying] = useState({ films: null, game: 0 });
  const [current, setCurrent] = useState([]);
  const [error, setError] = useState(null);
  useTitle("Showdown");

  useEffect(() => {
    const controller = new AbortController();
    fetchNewMovies(controller.signal)
      .then((data) => setCurrent(data.results))
      .catch((err) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, []);

  const start = (films) =>
    setPlaying(({ game }) => ({ films: drawFilms(films), game: game + 1 }));

  const seenIds = new Set(seen.map((movie) => movie.id));
  const sources = [
    ["Your Tonight results", state?.movies ?? []],
    ["Your watchlist", watchlist],
    ["In cinemas now", current.filter((movie) => !seenIds.has(movie.id))],
  ].filter(([, films]) => films.length >= 2);

  return (
    <div className="page">
      <h1 className="search-title">Showdown</h1>
      {playing.films ? (
        <Bracket
          key={playing.game}
          films={playing.films}
          onRestart={() => setPlaying({ films: null, game: playing.game })}
        />
      ) : (
        <>
          <p>
            Can't decide? Up to eight films go head to head until one is left.
            Where should they come from?
          </p>
          <div className="actions">
            {sources.map(([name, films]) => (
              <button key={name} type="button" onClick={() => start(films)}>
                {name}
              </button>
            ))}
          </div>
          {sources.length === 0 && !error && (
            <div className="movie-grid">
              <PosterSkeletons count={6} />
            </div>
          )}
          {error && <p role="alert">{error.message}</p>}
        </>
      )}
    </div>
  );
}

export default Showdown;
