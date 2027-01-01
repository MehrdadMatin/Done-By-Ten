const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p";

const request = async (path, params = {}, signal) => {
  const apiKey = import.meta.env.VITE_TMDB_API_KEY;
  if (!apiKey) {
    throw new Error(
      "No TMDB API key found. Copy .env.example to .env.local, add your key and restart the app."
    );
  }

  const query = new URLSearchParams({
    api_key: apiKey,
    language: "en-US",
    ...params,
  });
  const response = await fetch(`${BASE_URL}${path}?${query}`, { signal });
  if (!response.ok) {
    const error = new Error(
      response.status === 404
        ? "We couldn't find that page in the movie database."
        : `The movie database returned an error (${response.status}).`
    );
    error.status = response.status;
    throw error;
  }
  return response.json();
};

const fetchNewMovies = (signal, country) =>
  request("/movie/now_playing", country ? { region: country } : {}, signal);

const fetchGenres = (signal) => request("/genre/movie/list", {}, signal);

const fetchMoviesByGenre = (genreId, signal) =>
  request(
    "/discover/movie",
    {
      sort_by: "popularity.desc",
      include_adult: "false",
      with_genres: genreId,
    },
    signal
  );

const fetchMovieDetails = (movieId, signal) =>
  request(
    `/movie/${encodeURIComponent(movieId)}`,
    { append_to_response: "credits,watch/providers,videos,recommendations" },
    signal
  );

const fetchMovieListing = (movieId, signal) =>
  request(
    `/movie/${movieId}`,
    { append_to_response: "watch/providers" },
    signal
  );

const fetchPerson = (personId, signal) =>
  request(
    `/person/${encodeURIComponent(personId)}`,
    { append_to_response: "movie_credits" },
    signal
  );

const discoverMovies = (params, signal) =>
  request("/discover/movie", params, signal);

const fetchProviders = (country, signal) =>
  request("/watch/providers/movie", { watch_region: country }, signal);

const fetchWatchCountries = (signal) =>
  request("/watch/providers/regions", {}, signal);

const searchMovies = (query, page = 1, signal) =>
  request("/search/movie", { query, page, include_adult: "false" }, signal);

const imageUrl = (path, size = "w342") =>
  path ? `${IMAGE_URL}/${size}${path}` : null;

export {
  discoverMovies,
  fetchMovieListing,
  fetchPerson,
  fetchProviders,
  fetchWatchCountries,
  fetchNewMovies,
  fetchGenres,
  fetchMoviesByGenre,
  fetchMovieDetails,
  searchMovies,
  imageUrl,
};
