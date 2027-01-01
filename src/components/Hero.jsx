import { Link } from "react-router";
import { imageUrl } from "../lib/api";

function Hero({ movie }) {
  return (
    <section className="hero">
      <img
        className="backdrop"
        src={imageUrl(movie.backdrop_path, "w1280")}
        alt=""
        fetchPriority="high"
      />
      <div className="hero-content">
        <h1>{movie.title}</h1>
        {movie.overview && <p>{movie.overview}</p>}
        <Link to={`/movie/${movie.id}`} className="button">
          View details
        </Link>
      </div>
    </section>
  );
}

export default Hero;
