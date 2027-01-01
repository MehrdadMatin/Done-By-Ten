import { useEffect, useState } from "react";
import { fetchGenres, fetchMoviesByGenre, fetchNewMovies } from "../api";
import Hero from "./Hero";
import MovieRow from "./MovieRow";

function Home() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const load = async () => {
      const [newMovies, { genres }] = await Promise.all([
        fetchNewMovies(signal),
        fetchGenres(signal),
      ]);
      // One genre failing shouldn't take down the whole page.
      const byGenre = await Promise.allSettled(
        genres.map((genre) => fetchMoviesByGenre(genre.id, signal))
      );
      if (signal.aborted) return;

      const genreRows = genres.map((genre, i) => ({
        id: genre.id,
        name: genre.name,
        movies: byGenre[i].value?.results ?? [],
      }));
      setRows(
        [
          { id: "new", name: "Now playing", movies: newMovies.results },
          ...genreRows,
        ].filter((row) => row.movies.length > 0)
      );
    };

    load().catch((err) => {
      if (!signal.aborted) setError(err);
    });
    return () => controller.abort();
  }, []);

  if (error) {
    return <p className="status" role="alert">{error.message}</p>;
  }
  if (!rows) {
    return <p className="status">Loading...</p>;
  }

  const featured = rows[0]?.movies.find((movie) => movie.backdrop_path);

  return (
    <>
      {featured ? (
        <Hero movie={featured} />
      ) : (
        <h1 className="visually-hidden">Browse movies</h1>
      )}
      <div className="rows">
        {rows.map((row) => (
          <MovieRow key={row.id} name={row.name} movies={row.movies} />
        ))}
      </div>
    </>
  );
}

export default Home;
