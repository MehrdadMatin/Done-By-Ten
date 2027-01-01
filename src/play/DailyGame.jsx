import { useEffect, useState } from "react";
import { Link } from "react-router";
import { fetchMovieDetails, imageUrl } from "../lib/api";
import { BoardSkeleton } from "../components/Skeletons";
import { formatRuntime } from "../lib/format";
import siteUrl from "../lib/siteUrl";
import useTitle from "../lib/useTitle";
import {
  MAX_GUESSES,
  dailyStats,
  dailyStore,
  filmForPuzzle,
  puzzleNumber,
  randomFilm,
  shareText,
} from "./daily";
import FilmPicker from "./FilmPicker";
import PixelStill from "./PixelStill";
import SharePicture from "./SharePicture";

// One step sharper after every wrong guess.
const COLUMNS = [9, 14, 22, 34, 54, 90];

const cluesFor = (movie) => [
  ["Released", movie.release_date?.slice(0, 4)],
  [
    "Genre and length",
    `${movie.genres.map((g) => g.name).join(", ")}, ${formatRuntime(movie.runtime)}`,
  ],
  [
    "Directed by",
    movie.credits.crew
      .filter((person) => person.job === "Director")
      .map((person) => person.name)
      .join(", "),
  ],
  ["Supporting cast", movie.credits.cast.slice(2, 5).map((a) => a.name).join(", ")],
  ["Starring", movie.credits.cast.slice(0, 2).map((a) => a.name).join(" and ")],
];

function Board({ movie, guesses, onGuess, children }) {
  const won = guesses.at(-1)?.id === movie.id;
  const over = won || guesses.length >= MAX_GUESSES;
  const clues = cluesFor(movie).slice(0, over ? undefined : guesses.length);

  return (
    <div className="board">
      <div>
        <PixelStill
          src={imageUrl(movie.backdrop_path, "w1280")}
          columns={over ? null : COLUMNS[guesses.length]}
          label={over ? `A still from ${movie.title}` : "A pixelated film still"}
        />
        <ol className="guesses" aria-label="Your guesses">
          {guesses.map((guess, i) => (
            <li key={i} className={guess.id === movie.id ? "right" : "wrong"}>
              {guess.title ?? "Skipped"}
            </li>
          ))}
        </ol>
      </div>
      <div>
        {over ? (
          <div role="status">
            <h2>{won ? "You got it!" : "Not this time."}</h2>
            <p>
              It was{" "}
              <Link to={`/movie/${movie.id}`}>
                {movie.title} ({movie.release_date?.slice(0, 4)})
              </Link>
              .
            </p>
          </div>
        ) : (
          <>
            <p>
              Guess {guesses.length + 1} of {MAX_GUESSES}. A wrong guess sharpens
              the picture and adds a clue.
            </p>
            <FilmPicker
              onPick={(film) => onGuess({ id: film.id, title: film.title })}
            />
            <button
              type="button"
              className="quiet"
              onClick={() => onGuess({ id: null })}
            >
              Skip this guess
            </button>
          </>
        )}
        {clues.length > 0 && (
          <dl className="clues">
            {clues.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value || "Unknown"}</dd>
              </div>
            ))}
          </dl>
        )}
        {over && children}
      </div>
    </div>
  );
}

function useMovie(id) {
  const [state, setState] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    fetchMovieDetails(id, controller.signal)
      .then((movie) => setState({ movie }))
      .catch((error) => {
        if (!controller.signal.aborted) setState({ error });
      });
    return () => controller.abort();
  }, [id]);
  return state.movie?.id === id ? state : { error: state.error };
}

function Waiting({ error }) {
  return error ? (
    <p className="status" role="alert">{error.message}</p>
  ) : (
    <BoardSkeleton />
  );
}

function Daily({ number, onPractice }) {
  const id = filmForPuzzle(number);
  const { movie, error } = useMovie(id);
  const { results, current } = dailyStore.use();
  const [copied, setCopied] = useState(false);
  const guesses = current?.number === number ? current.guesses : [];

  if (!movie) return <Waiting error={error} />;

  const guess = (next) => {
    const all = [...guesses, next];
    const won = next.id === id;
    const over = won || all.length >= MAX_GUESSES;
    dailyStore.set({
      current: { number, guesses: all },
      results: over ? { ...results, [number]: won ? all.length : 0 } : results,
    });
  };

  const stats = dailyStats(results, number);
  const share = async () => {
    const text = `${shareText(number, guesses, results[number] > 0)}\n${siteUrl("play/daily")}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      window.prompt("Copy your result:", text);
    }
  };

  return (
    <Board movie={movie} guesses={guesses} onGuess={guess}>
      <p>
        Played {stats.played}, won {stats.won}, streak {stats.streak}. Missing
        one day won't break your streak.
      </p>
      <div className="actions">
        <button type="button" onClick={share}>
          {copied ? "Result copied" : "Copy result to share"}
        </button>
        <SharePicture
          movie={movie}
          number={number}
          guesses={guesses}
          won={results[number] > 0}
        />
        <button type="button" className="outline" onClick={onPractice}>
          Play a random film
        </button>
      </div>
    </Board>
  );
}

function Practice({ id, onPractice }) {
  const { movie, error } = useMovie(id);
  const [guesses, setGuesses] = useState([]);
  if (!movie) return <Waiting error={error} />;
  return (
    <Board
      movie={movie}
      guesses={guesses}
      onGuess={(next) => setGuesses([...guesses, next])}
    >
      <button type="button" onClick={onPractice}>
        Play another
      </button>
    </Board>
  );
}

function DailyGame() {
  const [number] = useState(() => puzzleNumber());
  const [practice, setPractice] = useState(null);
  useTitle("Guess the film");

  const startPractice = () =>
    setPractice((last) => ({ id: randomFilm(), round: (last?.round ?? 0) + 1 }));

  return (
    <div className="page">
      <h1 className="search-title">
        {practice ? "Guess the film: practice" : `Guess the film #${number}`}
      </h1>
      {practice ? (
        <Practice
          key={practice.round}
          id={practice.id}
          onPractice={startPractice}
        />
      ) : (
        <Daily number={number} onPractice={startPractice} />
      )}
    </div>
  );
}

export default DailyGame;
