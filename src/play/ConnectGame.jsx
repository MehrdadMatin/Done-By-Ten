import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { fetchMovieDetails, imageUrl } from "../lib/api";
import { OptionSkeletons } from "../components/Skeletons";
import useTitle from "../lib/useTitle";
import { actorCount, asFilm, findRoute, nextSteps, randomPair } from "./connect";

const plural = (count) => `${count} ${count === 1 ? "actor" : "actors"}`;

function Chain({ steps }) {
  return (
    <ol className="chain">
      {steps.map((step, i) => (
        <li key={i} className={step.type}>
          {step.image && <img src={imageUrl(step.image, "w92")} alt="" />}
          <span>{step.name}</span>
        </li>
      ))}
    </ol>
  );
}

function Options({ step, onPick }) {
  const [options, setOptions] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    nextSteps(step, controller.signal)
      .then(setOptions)
      .catch((err) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [step]);

  if (error) return <p className="status" role="alert">{error.message}</p>;
  if (!options) return <OptionSkeletons />;

  const wanted = filter.trim().toLowerCase();
  const shown = options.filter((o) => o.name.toLowerCase().includes(wanted));
  const isFilm = step.type === "film";

  return (
    <section>
      <h2>
        {isFilm
          ? `Pick someone from ${step.name}`
          : `Pick a film with ${step.name}`}
      </h2>
      <label className="field narrow">
        <span>Filter this list</span>
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </label>
      <ul className="options">
        {shown.map((option) => (
          <li key={option.id}>
            <button type="button" onClick={() => onPick(option)}>
              {option.image ? (
                <img src={imageUrl(option.image, "w92")} alt="" loading="lazy" />
              ) : (
                <span className="blank" />
              )}
              <span>
                {option.name}{" "}
                {option.year && <span className="muted">{option.year}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="muted">Nothing matches.</p>}
    </section>
  );
}

function Round({ fromId, toId, onNew }) {
  const [ends, setEnds] = useState(null);
  const [error, setError] = useState(null);
  const [picks, setPicks] = useState([]);
  const [route, setRoute] = useState(undefined);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([fetchMovieDetails(fromId, signal), fetchMovieDetails(toId, signal)])
      .then(([from, to]) => setEnds({ from: asFilm(from), to: asFilm(to) }))
      .catch((err) => {
        if (!signal.aborted) setError(err);
      });
    findRoute(fromId, toId, signal)
      .then(setRoute)
      .catch(() => {
        if (!signal.aborted) setRoute(null);
      });
    return () => controller.abort();
  }, [fromId, toId]);

  if (error) return <p className="status" role="alert">{error.message}</p>;
  if (!ends) return <OptionSkeletons />;

  const chain = [ends.from, ...picks];
  const last = chain.at(-1);
  const won = last.type === "film" && last.id === ends.to.id;
  const used = actorCount(chain);
  const best = route ? actorCount(route) : null;

  return (
    <>
      <p>
        Get from <strong>{ends.from.name}</strong> to{" "}
        <strong>{ends.to.name}</strong> by hopping between actors and the films
        they share.
        {best && ` It can be done with ${plural(best)}.`}
      </p>
      <Chain steps={won ? chain : [...chain, { type: "gap", name: "…" }, ends.to]} />
      {won && (
        <div role="status">
          <h2>Connected with {plural(used)}!</h2>
          {best && used <= best && <p>That's as short as the route we found.</p>}
        </div>
      )}
      <div className="actions">
        {!won && picks.length > 0 && (
          <button
            type="button"
            className="outline"
            onClick={() => setPicks(picks.slice(0, -1))}
          >
            Undo
          </button>
        )}
        {!won && route && !gaveUp && (
          <button
            type="button"
            className="outline"
            onClick={() => setGaveUp(true)}
          >
            Show me a route
          </button>
        )}
        <button type="button" className={won ? "" : "outline"} onClick={onNew}>
          New pair
        </button>
        {won && (
          <Link to={`/movie/${ends.to.id}`} className="button outline">
            About {ends.to.name}
          </Link>
        )}
      </div>
      {gaveUp && (
        <section>
          <h2>One way to do it</h2>
          <Chain steps={route} />
        </section>
      )}
      {!won && !gaveUp && (
        <Options
          key={`${last.type}-${last.id}-${picks.length}`}
          step={last}
          onPick={(option) => setPicks([...picks, option])}
        />
      )}
    </>
  );
}

const validId = (value) => (/^\d+$/.test(value ?? "") ? Number(value) : null);

function ConnectGame() {
  const [params, setParams] = useSearchParams();
  const [fallback] = useState(randomPair);
  useTitle("Six degrees");

  // The pair lives in the address, so a round can be sent to someone else.
  const from = validId(params.get("from")) ?? fallback[0];
  const to = validId(params.get("to")) ?? fallback[1];
  const newPair = () => {
    const [nextFrom, nextTo] = randomPair();
    setParams({ from: nextFrom, to: nextTo });
  };

  return (
    <div className="page">
      <h1 className="search-title">Six degrees</h1>
      <Round key={`${from}-${to}`} fromId={from} toId={to} onNew={newPair} />
    </div>
  );
}

export default ConnectGame;
