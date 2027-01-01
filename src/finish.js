const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const SHORTEST = 75; // Few films are shorter than this, in minutes.
const OFFERED_HOURS = 12;
// A time further off than this has already passed tonight.
const TOO_FAR = 18 * 60;

const nextOccurrence = (hour, now) => {
  const date = new Date(now);
  date.setHours(hour, 0, 0, 0);
  if (date <= now) date.setDate(date.getDate() + 1);
  return date;
};

// Minutes from now until the given hour (0 to 23), or 0 if it's gone.
const minutesUntil = (hour, now) => {
  const minutes = Math.floor((nextOccurrence(hour, now) - now) / MINUTE);
  return minutes > TOO_FAR ? 0 : minutes;
};

// Hours worth offering as a finish time, soonest first. A chosen hour that is
// no longer worth offering stays in the list so the menu can still show it.
const finishHours = (now, chosen = "") => {
  const first = new Date(now + SHORTEST * MINUTE);
  if (first.getMinutes() > 0) first.setHours(first.getHours() + 1);
  const hours = Array.from({ length: OFFERED_HOURS }, (_, i) =>
    String(new Date(first.getTime() + i * HOUR).getHours())
  );
  return chosen && !hours.includes(chosen) ? [chosen, ...hours] : hours;
};

// Ten in the evening while that still leaves time for a film.
const suggestedHour = (now) =>
  minutesUntil(22, now) >= SHORTEST ? "22" : finishHours(now)[0];

const timeOf = (date, options) => date.toLocaleTimeString("en-US", options);

const hourName = (hour) =>
  timeOf(new Date(2000, 0, 1, Number(hour)), { hour: "numeric" });

const finishTime = (runtime, now) =>
  timeOf(new Date(now + runtime * MINUTE), {
    hour: "numeric",
    minute: "2-digit",
  });

export { finishHours, finishTime, hourName, minutesUntil, suggestedHour };
