import {
  clockLabel,
  isNextDay,
  shiftClock,
  suggestedFinish,
  toClock,
  viewingWindow,
} from "../lib/finish";
import { formatRuntime } from "../lib/format";
import { SHORTEST_FILM } from "../lib/tonight";
import TimeField from "./TimeField";

const SPANS = [
  [90, "1½ hours"],
  [120, "2 hours"],
  [150, "2½ hours"],
  [180, "3 hours"],
];

function Summary({ filters, now }) {
  const { start, end, minutes } = viewingWindow(filters, now);
  const begin = filters.from ? `Start at ${clockLabel(start)}` : "Start now";

  if (minutes === null) return <p>No finish time, so any length goes.</p>;
  if (minutes === 0) return <p>That time has already been tonight.</p>;
  if (minutes < SHORTEST_FILM) {
    return <p>That only leaves {minutes} minutes, which is too short for a film.</p>;
  }
  return (
    <p>
      {begin} and you have room for a film up to{" "}
      <strong>{formatRuntime(minutes)}</strong> long.
      {isNextDay(end, now) && " That's after midnight."}
    </p>
  );
}

function FinishPanel({ filters, now, onChange }) {
  const { from, by } = filters;
  const { start } = viewingWindow(filters, now);
  const nudge = (change) => onChange({ by: shiftClock(by, change) });

  return (
    <section className="finish">
      <h1 id="finish-title">When do you want to be done?</h1>
      {by ? (
        <div className="finish-time">
          <button
            type="button"
            className="nudge"
            aria-label="15 minutes earlier"
            onClick={() => nudge(-15)}
          >
            −15
          </button>
          <TimeField
            value={by}
            onChange={(next) => onChange({ by: next })}
            aria-labelledby="finish-title"
          />
          <button
            type="button"
            className="nudge"
            aria-label="15 minutes later"
            onClick={() => nudge(15)}
          >
            +15
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="set-finish"
          onClick={() => onChange({ by: suggestedFinish(now) })}
        >
          Set a finish time
        </button>
      )}
      <Summary filters={filters} now={now} />
      <div className="spans" role="group" aria-label="Or say how long you have">
        <span className="muted" aria-hidden="true">
          Or I have
        </span>
        {SPANS.map(([minutes, label]) => (
          <button
            key={minutes}
            type="button"
            className="pill"
            onClick={() => onChange({ by: toClock(start + minutes * 60_000) })}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className="pill"
          aria-pressed={!by}
          onClick={() => onChange({ by: "" })}
        >
          All night
        </button>
      </div>
      <div className="starting">
        {from ? (
          <>
            <label>
              Starting at{" "}
              <TimeField
                value={from}
                onChange={(next) => onChange({ from: next })}
              />
            </label>
            <button
              type="button"
              className="quiet"
              onClick={() => onChange({ from: "" })}
            >
              Start now instead
            </button>
          </>
        ) : (
          <button
            type="button"
            className="quiet"
            onClick={() => onChange({ from: shiftClock(toClock(now), 30) })}
          >
            Starting later?
          </button>
        )}
      </div>
    </section>
  );
}

export default FinishPanel;
