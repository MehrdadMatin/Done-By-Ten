import { useEffect, useRef, useState } from "react";
import { toggleIn, useLibrary } from "../lib/library";

const RERELEASE = /anniversary|re-?release|remaster|\b4k\b|imax/i;

const findTrailer = (videos = []) => {
  // Oldest first, and originals ahead of trailers for a re-release.
  const trailers = videos
    .filter((video) => video.site === "YouTube" && video.type === "Trailer")
    .sort((a, b) =>
      (a.published_at ?? "").localeCompare(b.published_at ?? "")
    );
  const originals = trailers.filter((video) => !RERELEASE.test(video.name));
  const choices = originals.length > 0 ? originals : trailers;
  return choices.find((video) => video.official) ?? choices[0];
};

function Trailer({ video, onClose }) {
  const dialog = useRef(null);
  useEffect(() => dialog.current.showModal(), []);

  return (
    <dialog ref={dialog} className="trailer" onClose={onClose}>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${video.key}?autoplay=1`}
        title={video.name}
        allow="autoplay; encrypted-media; fullscreen"
        allowFullScreen
      />
      <button type="button" onClick={() => dialog.current.close()}>
        Close trailer
      </button>
    </dialog>
  );
}

function MovieActions({ movie }) {
  const [playing, setPlaying] = useState(false);
  const library = useLibrary();
  const trailer = findTrailer(movie.videos?.results);
  const inList = (name) => library[name].some((m) => m.id === movie.id);
  const seen = inList("seen");
  const listed = inList("watchlist");

  return (
    <div className="actions">
      {trailer && (
        <button type="button" onClick={() => setPlaying(true)}>
          ▶ Play trailer
        </button>
      )}
      {!seen && (
        <button
          type="button"
          className="outline"
          aria-pressed={listed}
          onClick={() => toggleIn("watchlist", movie)}
        >
          {listed ? "✓ On your watchlist" : "+ Watchlist"}
        </button>
      )}
      <button
        type="button"
        className="outline"
        aria-pressed={seen}
        onClick={() => toggleIn("seen", movie)}
      >
        {seen ? "✓ Seen" : "I've seen it"}
      </button>
      {playing && <Trailer video={trailer} onClose={() => setPlaying(false)} />}
    </div>
  );
}

export default MovieActions;
