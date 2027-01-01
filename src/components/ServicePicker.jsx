import { useState } from "react";
import { countryName } from "../lib/format";
import Choice, { toggle } from "./Choice";
import CountrySelect from "./CountrySelect";

const SHOWN = 12;

const listNames = (services) => {
  const names = services.slice(0, 3).map((service) => service.name);
  const more = services.length - names.length;
  return more > 0 ? `${names.join(", ")} and ${more} more` : names.join(", ");
};

function ServicePicker({ filters, services, countries, ready, failed, onChange }) {
  const [editing, setEditing] = useState(filters.services.length === 0);
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const chosen = services.filter((s) => filters.services.includes(s.slug));

  if (!editing) {
    return (
      <div className="setup">
        <p>
          {chosen.length > 0 && <strong>{listNames(chosen)}</strong>}
          {ready && chosen.length === 0 && "None of your services are here"}
          {` · ${countryName(filters.country)}`}
        </p>
        <button type="button" className="quiet" onClick={() => setEditing(true)}>
          Change services
        </button>
      </div>
    );
  }

  const wanted = search.trim().toLowerCase();
  const visible = services.filter((service, i) =>
    wanted
      ? service.name.toLowerCase().includes(wanted)
      : showAll || i < SHOWN || filters.services.includes(service.slug)
  );

  return (
    <section className="setup-panel">
      <h2>Which services do you have?</h2>
      <div className="fields">
        <CountrySelect
          countries={countries}
          value={filters.country}
          onChange={(country) => onChange({ country })}
        />
        <label className="field">
          <span>Find a service</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoComplete="off"
          />
        </label>
      </div>
      {!ready && !failed && <p className="muted">Loading services...</p>}
      <div className="choices" role="group" aria-label="Your services">
        {visible.map((service) => (
          <Choice
            key={service.slug}
            logo={service.logo}
            checked={filters.services.includes(service.slug)}
            onChange={() =>
              onChange({ services: toggle(filters.services, service.slug) })
            }
          >
            {service.name}
          </Choice>
        ))}
        {!wanted && services.length > SHOWN && (
          <button
            type="button"
            className="quiet"
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? "Show fewer" : `Show all ${services.length}`}
          </button>
        )}
      </div>
      {ready && wanted && visible.length === 0 && (
        <p className="muted">No service with that name in this country.</p>
      )}
      {chosen.length > 0 && (
        <button type="button" onClick={() => setEditing(false)}>
          Save my services
        </button>
      )}
    </section>
  );
}

export default ServicePicker;
