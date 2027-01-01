import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { imageUrl } from "../lib/api";

const SHOW_FOR = 8000;
const SWIPE = 50;

const startingMode = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ? "off"
    : "auto";

// The mode is "auto" until someone takes over, then "on" or "off". Pointing at
// the showcase holds "auto", but not "on", which someone asked for.
function Hero({ movies }) {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState(startingMode);
  const [pointing, setPointing] = useState(false);
  const [focused, setFocused] = useState(false);
  const [furthest, setFurthest] = useState(0);
  const [ready, setReady] = useState(false);
  const [announced, setAnnounced] = useState("");
  const touch = useRef(null);

  const many = movies.length > 1;
  const running =
    many && (mode === "on" || (mode === "auto" && !pointing && !focused));

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      const next = (index + 1) % movies.length;
      setIndex(next);
      setFurthest((last) => Math.max(last, next));
    }, SHOW_FOR);
    return () => clearTimeout(timer);
  }, [running, index, movies.length]);

  const show = (next) => {
    const target = (next + movies.length) % movies.length;
    setIndex(target);
    setFurthest(Math.max(furthest, target));
    setMode("off");
    setAnnounced(movies[target].title);
  };

  const swipe = (e) => {
    if (!many || !touch.current) return;
    const { clientX, clientY } = e.changedTouches[0];
    const across = clientX - touch.current.x;
    const down = clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(across) > SWIPE && Math.abs(across) > Math.abs(down) * 1.5) {
      show(index + (across < 0 ? 1 : -1));
    }
  };

  return (
    // Swiping and pointing are extras: the buttons below do the same jobs.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      className="hero"
      aria-label="New in cinemas"
      aria-roledescription={many ? "carousel" : undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && setPointing(true)}
      onPointerLeave={() => setPointing(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) =>
        !e.currentTarget.contains(e.relatedTarget) && setFocused(false)
      }
      onTouchStart={(e) => {
        const { clientX: x, clientY: y } = e.touches[0];
        touch.current = { x, y };
      }}
      onTouchEnd={swipe}
    >
      {/* The next picture waits for the first, which people are looking at. */}
      {movies.slice(0, furthest + (ready ? 2 : 1)).map((movie, i) => (
        <img
          key={movie.id}
          className={i === index ? "backdrop" : "backdrop away"}
          src={imageUrl(movie.backdrop_path, "w1280")}
          alt=""
          fetchPriority={i === 0 ? "high" : "low"}
          onLoad={() => setReady(true)}
        />
      ))}
      {/* Every film is laid out, so the page doesn't jump between them. */}
      <div className="hero-slides">
        {movies.map((movie, i) => (
          <div
            key={movie.id}
            className={i === index ? "hero-content" : "hero-content away"}
            aria-hidden={i !== index}
            inert={i !== index}
          >
            <span className="hero-label">In cinemas</span>
            <h2>{movie.title}</h2>
            {movie.overview && <p>{movie.overview}</p>}
            <Link to={`/movie/${movie.id}`} className="button">
              View details
            </Link>
          </div>
        ))}
      </div>
      {many && (
        <div className="hero-controls">
          <button
            type="button"
            aria-label={mode === "off" ? "Play the showcase" : "Pause the showcase"}
            onClick={() => setMode(mode === "off" ? "on" : "off")}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path
                d={mode === "off" ? "M4 2l10 6-10 6z" : "M3 2h3.5v12H3zM9.5 2H13v12H9.5z"}
              />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Previous film"
            onClick={() => show(index - 1)}
          >
            ←
          </button>
          <div className="hero-markers">
            {movies.map((movie, i) => (
              <button
                key={movie.id}
                type="button"
                aria-label={`Show ${movie.title}`}
                aria-current={i === index}
                onClick={() => show(i)}
              >
                <span className={running && i === index ? "filling" : ""} />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Next film"
            onClick={() => show(index + 1)}
          >
            →
          </button>
        </div>
      )}
      <p className="visually-hidden" role="status">
        {announced}
      </p>
    </section>
  );
}

export default Hero;
