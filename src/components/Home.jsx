import { useEffect, useState } from "react";
import { fetchGenres, fetchMoviesByGenre, fetchNewMovies } from "../lib/api";
import { pickFeatured } from "../lib/featured";
import { loadPrefs } from "../lib/prefs";
import FinishForm from "./FinishForm";
import Hero from "./Hero";
import MovieRow from "./MovieRow";
import { RowSkeletons } from "./Skeletons";

function Home() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const load = async () => {
      const [newMovies, { genres }] = await Promise.all([
        fetchNewMovies(signal, loadPrefs().country),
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

  const newRow = rows?.find((row) => row.id === "new");
  const featured = pickFeatured(newRow?.movies ?? []);

  return (
    <>
      <FinishForm />
      {!rows && <div className="hero skeleton" />}
      {featured.length > 0 && <Hero movies={featured} />}
      <div className="rows">
        {rows ? (
          rows.map((row) => (
            <MovieRow key={row.id} name={row.name} movies={row.movies} />
          ))
        ) : (
          <RowSkeletons />
        )}
      </div>
    </>
  );
}

export default Home;
