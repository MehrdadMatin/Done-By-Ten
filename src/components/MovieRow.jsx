import { useRef, useState } from "react";
import MovieCard from "./MovieCard";

function MovieRow({ name, movies }) {
  const track = useRef(null);
  const [edge, setEdge] = useState("start");

  const updateEdge = () => {
    const { scrollLeft, clientWidth, scrollWidth } = track.current;
    if (scrollLeft <= 1) setEdge("start");
    else if (scrollLeft + clientWidth >= scrollWidth - 1) setEdge("end");
    else setEdge(null);
  };

  const scroll = (direction) =>
    track.current.scrollBy({ left: direction * track.current.clientWidth * 0.8 });

  return (
    <section className="movie-row">
      <div className="row-header">
        <h2>{name}</h2>
        <div className="row-controls">
          <button
            type="button"
            aria-label={`Scroll ${name} back`}
            disabled={edge === "start"}
            onClick={() => scroll(-1)}
          >
            ←
          </button>
          <button
            type="button"
            aria-label={`Scroll ${name} forward`}
            disabled={edge === "end"}
            onClick={() => scroll(1)}
          >
            →
          </button>
        </div>
      </div>
      <div className="row-track" ref={track} onScroll={updateEdge}>
        {movies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </div>
    </section>
  );
}

export default MovieRow;
