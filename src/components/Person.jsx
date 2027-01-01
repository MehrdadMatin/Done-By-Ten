import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { fetchPerson, imageUrl } from "../lib/api";
import { ageAt, filmography, latestAge } from "../lib/people";
import useTitle from "../lib/useTitle";
import MovieCard from "./MovieCard";
import { GridSkeleton } from "./Skeletons";

const FIRST = 24;

function PersonDetails({ id }) {
  const [person, setPerson] = useState(null);
  const [error, setError] = useState(null);
  const [showAll, setShowAll] = useState(false);
  useTitle(person?.name);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetchPerson(id, signal)
      .then((data) => {
        if (!signal.aborted) setPerson(data);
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
  if (!person) return <GridSkeleton />;

  const films = filmography(person);
  const age = latestAge(person);
  const facts = [
    age !== null && (person.deathday ? `Died aged ${age}` : `Aged ${age}`),
    person.place_of_birth && `Born in ${person.place_of_birth}`,
  ].filter(Boolean);

  return (
    <div className="page">
      <div className="person">
        {person.profile_path && (
          <img src={imageUrl(person.profile_path, "w342")} alt={person.name} />
        )}
        <div>
          <h1>{person.name}</h1>
          {facts.length > 0 && <p className="muted">{facts.join(" · ")}</p>}
          {person.biography && (
            <details>
              <summary>Biography</summary>
              <p className="biography">{person.biography}</p>
            </details>
          )}
        </div>
      </div>
      <h2>{films.length > 0 ? "Best-known films" : "No films listed"}</h2>
      <div className="movie-grid">
        {(showAll ? films : films.slice(0, FIRST)).map((film) => {
          const then = ageAt(person.birthday, film.release_date);
          return (
            <MovieCard
              key={film.id}
              movie={film}
              note={then === null ? film.character : `At age ${then}`}
            />
          );
        })}
      </div>
      {!showAll && films.length > FIRST && (
        <button
          type="button"
          className="load-more"
          onClick={() => setShowAll(true)}
        >
          Show all {films.length}
        </button>
      )}
    </div>
  );
}

function Person() {
  const { id } = useParams();
  return <PersonDetails key={id} id={id} />;
}

export default Person;
