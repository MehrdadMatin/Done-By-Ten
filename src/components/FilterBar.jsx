import { useState } from "react";
import { formatRuntime, languageName } from "../lib/format";
import { SORTS } from "../lib/tonight";
import Choice, { toggle } from "./Choice";

const LANGUAGES =
  "ar da de en es fa fr hi id it ja ko nl no pl pt ru sv ta te th tr zh"
    .split(" ")
    .map((code) => [code, languageName(code)])
    .sort((a, b) => a[1].localeCompare(b[1]));

const NO_FILTERS = { min: "", max: "", language: "", genres: [], hide: [] };

function MinutesField({ label, value, onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="minutes">
        <input
          type="text"
          inputMode="numeric"
          value={value}
          placeholder="Any"
          onChange={(e) =>
            onChange(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 3))
          }
        />{" "}
        minutes{value >= 60 && ` (${formatRuntime(Number(value))})`}
      </span>
    </label>
  );
}

// Everything switched on, each with the change that switches it off.
const activeFilters = (filters, genres) => {
  const genreName = (id) =>
    genres.find((genre) => String(genre.id) === id)?.name ?? "genre";
  const without = (name, id) => ({
    [name]: filters[name].filter((item) => item !== id),
  });
  return [
    filters.min && [`At least ${filters.min} min`, { min: "" }],
    filters.max && [`At most ${filters.max} min`, { max: "" }],
    filters.language && [languageName(filters.language), { language: "" }],
    ...filters.genres.map((id) => [genreName(id), without("genres", id)]),
    ...filters.hide.map((id) => [`No ${genreName(id)}`, without("hide", id)]),
  ].filter(Boolean);
};

function FilterBar({ filters, genres, onChange }) {
  const [open, setOpen] = useState(null);
  const active = activeFilters(filters, genres);
  const backwards =
    filters.min && filters.max && Number(filters.min) > Number(filters.max);

  const pill = (name, label) => (
    <button
      type="button"
      className="pill"
      aria-expanded={open === name}
      aria-controls="filter-panel"
      onClick={() => setOpen(open === name ? null : name)}
    >
      {label} <span aria-hidden="true">{open === name ? "▴" : "▾"}</span>
    </button>
  );
  // A genre can be wanted or hidden, never both.
  const genreChoices = (name, other) => (
    <div className="choices">
      {genres.map((genre) => {
        const id = String(genre.id);
        return (
          <Choice
            key={id}
            checked={filters[name].includes(id)}
            onChange={() =>
              onChange({
                [name]: toggle(filters[name], id),
                [other]: filters[other].filter((item) => item !== id),
              })
            }
          >
            {genre.name}
          </Choice>
        );
      })}
    </div>
  );

  return (
    <section className="filter-bar" aria-label="More filters">
      <div className="pills">
        {pill("genres", "In the mood for")}
        {pill("hide", "Not tonight")}
        {pill("length", "Length")}
        <select
          className="pill"
          aria-label="Original language"
          value={filters.language}
          onChange={(e) => onChange({ language: e.target.value })}
        >
          <option value="">Any language</option>
          {LANGUAGES.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
        <select
          className="pill"
          aria-label="Sort by"
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value })}
        >
          {Object.entries(SORTS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div id="filter-panel" className="filter-panel" hidden={!open}>
        {open === "genres" && (
          <>
            <p className="muted">Show films in any of these genres.</p>
            {genreChoices("genres", "hide")}
          </>
        )}
        {open === "hide" && (
          <>
            <p className="muted">Leave these genres out.</p>
            {genreChoices("hide", "genres")}
          </>
        )}
        {open === "length" && (
          <>
            <div className="fields">
              <MinutesField
                label="At least"
                value={filters.min}
                onChange={(min) => onChange({ min })}
              />
              <MinutesField
                label="At most"
                value={filters.max}
                onChange={(max) => onChange({ max })}
              />
            </div>
            {backwards && (
              <p role="alert">"At least" is longer than "at most".</p>
            )}
          </>
        )}
      </div>
      {active.length > 0 && (
        <div className="active-filters" role="group" aria-label="Filters in use">
          {active.map(([label, change]) => (
            <button
              key={label}
              type="button"
              className="pill on"
              aria-label={`Remove ${label}`}
              onClick={() => onChange(change)}
            >
              {label} <span aria-hidden="true">×</span>
            </button>
          ))}
          <button
            type="button"
            className="quiet"
            onClick={() => onChange(NO_FILTERS)}
          >
            Clear all
          </button>
        </div>
      )}
    </section>
  );
}

export { NO_FILTERS, activeFilters };
export default FilterBar;
