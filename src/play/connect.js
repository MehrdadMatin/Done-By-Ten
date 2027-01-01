import { fetchMovieDetails, fetchPerson } from "../lib/api";
import { filmography } from "../lib/people";
import FILMS from "./films";

const CAST_CHECKED = 20;

const randomPair = () => {
  const from = Math.floor(Math.random() * FILMS.length);
  const step = 1 + Math.floor(Math.random() * (FILMS.length - 1));
  return [FILMS[from], FILMS[(from + step) % FILMS.length]];
};

const asFilm = (film) => ({
  type: "film",
  id: film.id,
  name: film.title,
  image: film.poster_path,
  year: film.release_date?.slice(0, 4),
});
const asPerson = (person) => ({
  type: "person",
  id: person.id,
  name: person.name,
  image: person.profile_path,
});

// What can come next after a film (its cast) or a person (their films).
const nextSteps = async (step, signal) => {
  if (step.type === "film") {
    const movie = await fetchMovieDetails(step.id, signal);
    const cast = new Map(movie.credits.cast.map((p) => [p.id, asPerson(p)]));
    return [...cast.values()].slice(0, 40);
  }
  return filmography(await fetchPerson(step.id, signal)).map(asFilm);
};

// A short route: one shared actor if there is one, otherwise two actors who
// were in the same film. Well-known films nearly always have one or the other.
const findRoute = async (fromId, toId, signal) => {
  const [from, to] = await Promise.all([
    fetchMovieDetails(fromId, signal),
    fetchMovieDetails(toId, signal),
  ]);
  const castOf = (movie) => movie.credits.cast.slice(0, CAST_CHECKED);

  const toCast = new Set(to.credits.cast.map((person) => person.id));
  const shared = from.credits.cast.find((person) => toCast.has(person.id));
  if (shared) return [asFilm(from), asPerson(shared), asFilm(to)];

  const filmsByPerson = async (movie) => {
    const people = await Promise.allSettled(
      castOf(movie).map((person) => fetchPerson(person.id, signal))
    );
    signal?.throwIfAborted();
    const films = new Map();
    for (const { value: person } of people) {
      for (const film of person ? filmography(person) : []) {
        if (!films.has(film.id)) films.set(film.id, { film, person });
      }
    }
    return films;
  };
  const [fromFilms, toFilms] = await Promise.all([
    filmsByPerson(from),
    filmsByPerson(to),
  ]);

  let best = null;
  for (const [id, start] of fromFilms) {
    const end = toFilms.get(id);
    if (!end || id === from.id || id === to.id) continue;
    if (!best || start.film.vote_count > best.start.film.vote_count) {
      best = { start, end };
    }
  }
  return (
    best && [
      asFilm(from),
      asPerson(best.start.person),
      asFilm(best.start.film),
      asPerson(best.end.person),
      asFilm(to),
    ]
  );
};

const actorCount = (route) => route.filter((s) => s.type === "person").length;

export { actorCount, asFilm, findRoute, nextSteps, randomPair };
