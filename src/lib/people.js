const DOCUMENTARY = 99;
const AS_THEMSELVES = /\b(self|himself|herself|themselves|archive)\b/i;

// Real acting roles in released films, best known first.
const filmography = (person) => {
  const today = new Date().toISOString().slice(0, 10);
  const films = new Map();
  for (const film of person.movie_credits?.cast ?? []) {
    const counts =
      film.release_date &&
      film.release_date <= today &&
      film.vote_count > 0 &&
      !film.genre_ids?.includes(DOCUMENTARY) &&
      !AS_THEMSELVES.test(film.character ?? "");
    if (counts && !films.has(film.id)) films.set(film.id, film);
  }
  return [...films.values()].sort((a, b) => b.vote_count - a.vote_count);
};

// Dates are YYYY-MM-DD, so they can be compared as text.
const ageAt = (birthday, date) => {
  if (!birthday || !date || date < birthday) return null;
  const years = Number(date.slice(0, 4)) - Number(birthday.slice(0, 4));
  return date.slice(5) < birthday.slice(5) ? years - 1 : years;
};

const latestAge = (person) =>
  ageAt(
    person.birthday,
    person.deathday || new Date().toISOString().slice(0, 10)
  );

export { ageAt, filmography, latestAge };
