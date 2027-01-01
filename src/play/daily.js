import { createStore } from "../lib/store";
import FILMS from "./films";

const MAX_GUESSES = 6;
const DAY = 24 * 60 * 60 * 1000;
const FIRST_DAY = Date.UTC(2026, 11, 31);

// results: puzzle number -> guesses used, or 0 for a loss.
const dailyStore = createStore("movie-showcase:daily", {
  results: {},
  current: null,
});

// Uses the player's own calendar, so the puzzle changes at their midnight.
const puzzleNumber = (date = new Date()) =>
  Math.round(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      FIRST_DAY) /
      DAY
  ) + 1;

const filmForPuzzle = (number) =>
  FILMS[(((number - 1) % FILMS.length) + FILMS.length) % FILMS.length];

const randomFilm = () => FILMS[Math.floor(Math.random() * FILMS.length)];

// Missing a single day doesn't end a streak. Losing does.
const dailyStats = (results, today) => {
  const days = Object.keys(results)
    .map(Number)
    .sort((a, b) => b - a);
  let streak = 0;
  let previous = today;
  for (const day of days) {
    if (previous - day > 2 || results[day] === 0) break;
    streak++;
    previous = day;
  }
  return {
    played: days.length,
    won: days.filter((day) => results[day] > 0).length,
    streak,
  };
};

const shareText = (number, guesses, won) => {
  const marks = guesses.map((_, i) =>
    won && i === guesses.length - 1 ? "🟩" : "🟥"
  );
  const score = won ? guesses.length : "X";
  return `Done by Ten #${number} ${score}/${MAX_GUESSES}\n🎬 ${marks.join("")}`;
};

export {
  MAX_GUESSES,
  dailyStats,
  dailyStore,
  filmForPuzzle,
  puzzleNumber,
  randomFilm,
  shareText,
};
