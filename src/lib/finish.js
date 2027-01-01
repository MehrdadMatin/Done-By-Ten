const MINUTE = 60_000;
const DAY = 24 * 60;
// A finish time further off than this has already passed tonight.
const TOO_FAR = 18 * 60;
const USUAL_FINISH = "22:00";

const isClock = (text) => /^([01]\d|2[0-3]):[0-5]\d$/.test(text ?? "");

const pad = (number) => String(number).padStart(2, "0");

const toClock = (time) => {
  const date = new Date(time);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const nextOccurrence = (clock, after) => {
  const [hours, minutes] = clock.split(":").map(Number);
  const date = new Date(after);
  date.setHours(hours, minutes, 0, 0);
  if (date.getTime() <= after) date.setDate(date.getDate() + 1);
  return date.getTime();
};

const minutesBetween = (start, end) => Math.floor((end - start) / MINUTE);

// A start time that has just gone means "now", not tomorrow.
const startTime = (from, now) => {
  if (!from) return now;
  const start = nextOccurrence(from, now);
  return minutesBetween(now, start) > TOO_FAR ? now : start;
};

// The time available. `minutes` is null with no finish time, and 0 if the
// finish time has already been.
const viewingWindow = ({ from, by }, now) => {
  const start = startTime(from, now);
  if (!by) return { start, end: null, minutes: null };
  const end = nextOccurrence(by, start);
  const minutes = minutesBetween(start, end);
  return { start, end, minutes: minutes > TOO_FAR ? 0 : minutes };
};

const shiftClock = (clock, change) => {
  const [hours, minutes] = clock.split(":").map(Number);
  const total = (hours * 60 + minutes + change + DAY) % DAY;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
};

// Ten in the evening while that leaves time for a film, otherwise two and a
// half hours from now, rounded up to a quarter of an hour.
const suggestedFinish = (now) => {
  const { minutes } = viewingWindow({ by: USUAL_FINISH }, now);
  if (minutes >= 90) return USUAL_FINISH;
  const quarter = 15 * MINUTE;
  return toClock(Math.ceil((now + 150 * MINUTE) / quarter) * quarter);
};

// Follows the browser's own clock style, as the time fields do.
const clockLabel = (time) =>
  new Date(time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

const finishTime = (runtime, start) => clockLabel(start + runtime * MINUTE);

const isNextDay = (time, now) =>
  new Date(time).toDateString() !== new Date(now).toDateString();

export {
  clockLabel,
  finishTime,
  isClock,
  isNextDay,
  shiftClock,
  suggestedFinish,
  toClock,
  viewingWindow,
};
