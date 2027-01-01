import { Link } from "react-router";
import { imageUrl } from "../lib/api";
import { formatRuntime } from "../lib/format";

function MovieCard({ movie, note }) {
  const poster = imageUrl(movie.poster_path);
  const facts = [
    movie.release_date?.slice(0, 4),
    movie.runtime > 0 && formatRuntime(movie.runtime),
  ].filter(Boolean);

  return (
    <Link to={`/movie/${movie.id}`} className="movie-card">
      <div className="poster">
        {poster ? (
          <img src={poster} alt="" loading="lazy" />
        ) : (
          <span aria-hidden="true">No poster</span>
        )}
      </div>
      <span className="movie-title">{movie.title}</span>
      {note && <span className="movie-note">{note}</span>}
      {facts.length > 0 && (
        <span className="movie-year">{facts.join(" · ")}</span>
      )}
      {movie.on && <span className="movie-on">{movie.on.join(", ")}</span>}
    </Link>
  );
}

export default MovieCard;
