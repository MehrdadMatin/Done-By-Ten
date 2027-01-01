import { useState } from "react";
import { imageUrl } from "../lib/api";
import { countryName } from "../lib/format";
import { loadPrefs, savePrefs } from "../lib/prefs";
import { watchOptions } from "../lib/services";
import CountrySelect from "./CountrySelect";
import JustWatchCredit from "./JustWatchCredit";

const GROUPS = [
  ["subscription", "With a subscription"],
  ["free", "Free"],
  ["paid", "Rent or buy"],
];

function WhereToWatch({ listings }) {
  const [country, setCountry] = useState(() => loadPrefs().country);
  const listing = listings[country];
  const options = watchOptions(listing);
  const shown = GROUPS.filter(([key]) => options[key].length > 0);

  const changeCountry = (next) => {
    setCountry(next);
    savePrefs({ country: next });
  };

  return (
    <section className="watch" aria-labelledby="watch-heading">
      <div className="watch-header">
        <h2 id="watch-heading">Where to watch</h2>
        <CountrySelect
          countries={Object.keys(listings)}
          value={country}
          onChange={changeCountry}
        />
      </div>
      {shown.length === 0 && (
        <p>No listings for {countryName(country)} right now.</p>
      )}
      {shown.map(([key, label]) => (
        <div key={key} className="watch-group">
          <h3>{label}</h3>
          <ul>
            {options[key].map((service) => (
              <li key={service.slug}>
                {service.logo && (
                  <img src={imageUrl(service.logo, "w92")} alt="" loading="lazy" />
                )}
                {service.name}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {listing?.link && (
        <p>
          <a href={listing.link}>See links to each service on TMDB</a>
        </p>
      )}
      <JustWatchCredit />
    </section>
  );
}

export default WhereToWatch;
