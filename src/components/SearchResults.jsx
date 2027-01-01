import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { searchMovies } from "../lib/api";
import useTitle from "../lib/useTitle";
import MovieCard from "./MovieCard";
import { PosterSkeletons } from "./Skeletons";

function Results({ query }) {
  const [page, setPage] = useState(1);
  const [movies, setMovies] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useTitle(query);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    searchMovies(query, page, signal)
      .then((data) => {
        if (signal.aborted) return;
        // TMDB can repeat a movie across pages.
        setMovies((current) => {
          const seen = new Set(current.map((movie) => movie.id));
          return [...current, ...data.results.filter((m) => !seen.has(m.id))];
        });
        setTotalPages(data.total_pages);
        setLoading(false);
      })
      .catch((err) => {
        if (signal.aborted) return;
        setError(err);
        setLoading(false);
      });
    return () => controller.abort();
  }, [query, page]);

  const loadMore = () => {
    setLoading(true);
    setPage(page + 1);
  };

  return (
    <div className="page">
      <h1 className="search-title">Search results for "{query}"</h1>
      <div className="movie-grid">
        {movies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
        {loading && <PosterSkeletons count={movies.length > 0 ? 6 : 12} />}
      </div>
      {error && <p className="status" role="alert">{error.message}</p>}
      {!loading && !error && movies.length === 0 && (
        <p className="status">No movies found. Try a different title.</p>
      )}
      {!loading && !error && page < totalPages && (
        <button className="load-more" onClick={loadMore}>
          Load more
        </button>
      )}
    </div>
  );
}

function SearchResults() {
  const [params] = useSearchParams();
  const query = (params.get("query") || "").trim();

  if (!query) {
    return <p className="status">Type a movie title above to search.</p>;
  }
  // The key resets results and paging whenever the query changes.
  return <Results key={query} query={query} />;
}

export default SearchResults;
