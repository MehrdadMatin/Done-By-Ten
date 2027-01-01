import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { fetchMovieDetails, imageUrl } from "../api";
import { formatRuntime } from "../format";
import useTitle from "../useTitle";
import WhereToWatch from "./WhereToWatch";

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

function Details({ id }) {
  const [movie, setMovie] = useState(null);
  const [error, setError] = useState(null);
  useTitle(movie?.title);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetchMovieDetails(id, signal)
      .then((data) => {
        if (!signal.aborted) setMovie(data);
      })
      .catch((err) => {
        if (!signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [id]);

  if (error) {
    return (
      <div className="status" role="alert">
        <p>{error.message}</p>
        <Link to="/">Back to all movies</Link>
      </div>
    );
  }
  if (!movie) {
    return <p className="status">Loading...</p>;
  }

  const poster = imageUrl(movie.poster_path, "w500");
  const backdrop = imageUrl(movie.backdrop_path, "w1280");
  const cast = movie.credits.cast.slice(0, 6);
  const directors = movie.credits.crew
    .filter((person) => person.job === "Director")
    .map((person) => person.name);
  const facts = [
    movie.release_date && formatDate(movie.release_date),
    movie.runtime > 0 && formatRuntime(movie.runtime),
    movie.vote_count > 0 && `★ ${movie.vote_average.toFixed(1)} / 10`,
  ].filter(Boolean);

  return (
    <article className="detail">
      {backdrop && <img className="backdrop" src={backdrop} alt="" />}
      <div className="page detail-content">
        <div className="poster">
          {poster ? (
            <img src={poster} alt={`${movie.title} poster`} />
          ) : (
            "No poster"
          )}
        </div>
        <div>
          <h1>{movie.title}</h1>
          {movie.tagline && <p className="tagline">{movie.tagline}</p>}
          <p className="facts">{facts.join(" · ")}</p>
          {movie.genres.length > 0 && (
            <ul className="genres">
              {movie.genres.map((genre) => (
                <li key={genre.id}>{genre.name}</li>
              ))}
            </ul>
          )}
          {movie.overview && <p className="overview">{movie.overview}</p>}
          {directors.length > 0 && (
            <p>
              <span className="muted">Directed by</span> {directors.join(", ")}
            </p>
          )}
          <WhereToWatch listings={movie["watch/providers"]?.results ?? {}} />
          {cast.length > 0 && (
            <>
              <h2>Main cast</h2>
              <ul className="cast">
                {cast.map((actor) => (
                  <li key={actor.credit_id}>
                    <div className="avatar">
                      {actor.profile_path ? (
                        <img
                          src={imageUrl(actor.profile_path, "w185")}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        <span aria-hidden="true">{actor.name[0]}</span>
                      )}
                    </div>
                    <div>
                      <strong>{actor.name}</strong>
                      {actor.character && (
                        <span className="muted">{actor.character}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

function MovieDetail() {
  const { id } = useParams();
  // The key starts fresh whenever the movie changes.
  return <Details key={id} id={id} />;
}

export default MovieDetail;
