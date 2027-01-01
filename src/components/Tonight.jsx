import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { fetchGenres, fetchProviders, fetchWatchCountries } from "../lib/api";
import { savePrefs } from "../lib/prefs";
import { servicesForCountry } from "../lib/services";
import siteUrl from "../lib/siteUrl";
import { readFilters, startingFilters, writeFilters } from "../lib/tonight";
import useSettled from "../lib/useSettled";
import useTitle from "../lib/useTitle";
import FilterBar from "./FilterBar";
import FinishPanel from "./FinishPanel";
import JustWatchCredit from "./JustWatchCredit";
import ServicePicker from "./ServicePicker";
import TonightResults from "./TonightResults";

const STALE = 5 * 60_000;

function Tonight() {
  const [params, setParams] = useSearchParams();
  const [now, setNow] = useState(() => Date.now());
  const [countries, setCountries] = useState([]);
  const [genres, setGenres] = useState([]);
  const [available, setAvailable] = useState({ country: null, services: [] });
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);
  useTitle("Tonight");

  // A shared link wins over this browser's saved choices.
  const filters = params.size > 0 ? readFilters(params) : startingFilters(now);
  const { country } = filters;
  const address = writeFilters(filters).toString();
  const [settledNow, settledAddress] = useSettled(`${now} ${address}`).split(" ");
  const settled = readFilters(new URLSearchParams(settledAddress));

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    Promise.all([fetchWatchCountries(signal), fetchGenres(signal)])
      .then(([regions, genreList]) => {
        if (signal.aborted) return;
        setCountries(regions.results.map((region) => region.iso_3166_1));
        setGenres(genreList.genres);
      })
      .catch((err) => {
        if (!signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetchProviders(country, signal)
      .then((data) => {
        if (signal.aborted) return;
        setAvailable({
          country,
          services: servicesForCountry(data.results, country),
        });
      })
      .catch((err) => {
        if (!signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [country]);

  // Coming back to an old tab shouldn't show old finish times.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      setNow((last) => (Date.now() - last > STALE ? Date.now() : last));
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  const update = (changes) => {
    const next = { ...filters, ...changes };
    savePrefs(changes);
    setNow(Date.now());
    setCopied(false);
    setParams(writeFilters(next), { replace: true });
  };

  const copyLink = async () => {
    const url = `${siteUrl("tonight")}?${address}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  const ready = available.country === country;
  const services = ready ? available.services : [];
  const searched =
    available.country === settled.country
      ? available.services.filter((s) => settled.services.includes(s.slug))
      : [];

  return (
    <div className="page tonight">
      <FinishPanel filters={filters} now={now} onChange={update} />
      <ServicePicker
        filters={filters}
        services={services}
        countries={countries}
        ready={ready}
        failed={Boolean(error)}
        onChange={update}
      />
      {error && <p className="status" role="alert">{error.message}</p>}
      {/* Always on the page, so screen readers announce every new result. */}
      <p className="visually-hidden" role="status">
        {status}
      </p>
      {searched.length > 0 && (
        <>
          <FilterBar filters={filters} genres={genres} onChange={update} />
          <TonightResults
            key={`${settledNow} ${settledAddress}`}
            filters={settled}
            services={searched}
            genres={genres}
            now={Number(settledNow)}
            onChange={update}
            onStatus={setStatus}
          />
          <div className="results-bar">
            <JustWatchCredit />
            <button type="button" className="quiet" onClick={copyLink}>
              {copied ? "Link copied" : "Copy link to this search"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default Tonight;
