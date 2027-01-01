import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import App from "../App";
import { finishHours, finishTime, minutesUntil, suggestedHour } from "../lib/finish";

const movie = (id, title) => ({
  id,
  title,
  poster_path: null,
  release_date: "2001-02-03",
});

const details = {
  ...movie(7, "Alpha"),
  runtime: 125,
  vote_count: 10,
  vote_average: 7.25,
  overview: "A test movie.",
  genres: [{ id: 1, name: "Drama" }],
  credits: {
    cast: [{ credit_id: "c1", name: "Ann Actor", character: "Hero" }],
    crew: [{ job: "Director", name: "Dee Director" }],
  },
};

let requests;
let routes;

beforeEach(() => {
  localStorage.clear();
  vi.stubEnv("VITE_TMDB_API_KEY", "test-key");
  // Current browsers return a promise here.
  window.scrollTo = () => Promise.resolve();
  requests = [];
  routes = {
    "/3/movie/now_playing": () => ({
      results: [{ ...movie(7, "Alpha"), backdrop_path: "/alpha.jpg" }],
    }),
    "/3/genre/movie/list": () => ({
      genres: [
        { id: 1, name: "Drama" },
        { id: 2, name: "Western" },
      ],
    }),
    "/3/discover/movie": (params) =>
      params.get("with_genres") === "1"
        ? { results: [movie(8, "Beta")] }
        : null,
    "/3/movie/7": () => details,
    "/3/search/movie": (params) => ({
      total_pages: 2,
      results:
        params.get("page") === "1"
          ? [movie(1, "First")]
          : [movie(1, "First"), movie(2, "Second")],
    }),
  };
  global.fetch = vi.fn(async (input) => {
    const url = new URL(input);
    requests.push(url);
    const body = routes[url.pathname]?.(url.searchParams);
    return body
      ? { ok: true, status: 200, json: async () => body }
      : { ok: false, status: 404, json: async () => ({}) };
  });
});

const openAt = (path) => {
  window.history.pushState({}, "", path);
  render(
    <StrictMode>
      <App />
    </StrictMode>
  );
};

test("home shows new movies and genres, and survives a failed genre", async () => {
  openAt("/");
  expect(await screen.findByText("Now playing")).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Alpha");
  expect(screen.getByRole("link", { name: "View details" })).toHaveAttribute(
    "href",
    "/movie/7"
  );
  expect(screen.getByText("Drama")).toBeInTheDocument();
  expect(screen.getByText("Beta")).toBeInTheDocument();
  expect(screen.queryByText("Western")).not.toBeInTheDocument();
});

test("clicking a movie opens its details", async () => {
  openAt("/");
  await userEvent.click(await screen.findByRole("link", { name: /^Alpha/ }));
  expect(await screen.findByText("A test movie.")).toBeInTheDocument();
  expect(screen.getByText(/February 3, 2001 · 2h 5m/)).toBeInTheDocument();
  expect(screen.getByText("Ann Actor")).toBeInTheDocument();
  expect(document.title).toBe("Alpha | Done by Ten");
  expect(screen.getByText(/Dee Director/)).toBeInTheDocument();
});

test("search keeps special characters in the query", async () => {
  openAt("/movie/7");
  await userEvent.type(screen.getByRole("searchbox"), "Fast & Furious #1{enter}");
  expect(await screen.findByText("First")).toBeInTheDocument();
  expect(
    screen.getByText('Search results for "Fast & Furious #1"')
  ).toBeInTheDocument();
  const search = requests.find((url) => url.pathname === "/3/search/movie");
  expect(search.searchParams.get("query")).toBe("Fast & Furious #1");
});

test("load more adds the next page without duplicates", async () => {
  openAt("/search?query=x");
  await userEvent.click(await screen.findByText("Load more"));
  expect(await screen.findByText("Second")).toBeInTheDocument();
  expect(screen.getAllByText("First")).toHaveLength(1);
  expect(screen.queryByText("Load more")).not.toBeInTheDocument();
});

test("empty searches say so", async () => {
  routes["/3/search/movie"] = () => ({ total_pages: 0, results: [] });
  openAt("/search?query=zzz");
  expect(await screen.findByText(/No movies found/)).toBeInTheDocument();
});

test("an unknown movie shows an error", async () => {
  openAt("/movie/999");
  expect(await screen.findByText(/couldn't find that page/)).toBeInTheDocument();
});

test("a missing API key explains how to fix it", async () => {
  vi.stubEnv("VITE_TMDB_API_KEY", "");
  openAt("/");
  expect(await screen.findByText(/No TMDB API key/)).toBeInTheDocument();
});

const provider = (provider_id, provider_name, priority = 1) => ({
  provider_id,
  provider_name,
  logo_path: null,
  display_priorities: { US: priority, CA: priority },
});

const netflix = provider(8, "Netflix", 1);
const netflixAds = provider(1796, "Netflix Standard with Ads", 9);

const setUpTonight = (films) => {
  routes["/3/watch/providers/regions"] = () => ({
    results: [{ iso_3166_1: "US" }, { iso_3166_1: "CA" }],
  });
  routes["/3/watch/providers/movie"] = () => ({
    results: [
      netflixAds,
      netflix,
      provider(15, "Hulu", 2),
      provider(2, "Apple TV Store", 3),
      provider(1825, "HBO Max Amazon Channel", 4),
      ...Array.from({ length: 12 }, (_, i) =>
        provider(100 + i, `Small Service ${i}`, 5)
      ),
      provider(1899, "HBO Max", 90),
    ],
  });
  routes["/3/discover/movie"] = () => ({ total_pages: 1, results: films });
  for (const film of films) routes[`/3/movie/${film.id}`] = () => film;
};

const film = (id, title, runtime, flatrate = [netflix]) => ({
  ...details,
  id,
  title,
  runtime,
  "watch/providers": { results: { US: { flatrate } } },
});

const discoverRequests = () =>
  requests.filter((url) => url.pathname === "/3/discover/movie");

test("movie page shows where to watch, by country", async () => {
  routes["/3/movie/7"] = () => ({
    ...details,
    "watch/providers": {
      results: {
        US: {
          link: "https://www.themoviedb.org/movie/7/watch",
          flatrate: [netflix, netflixAds, provider(1, "Netflix Amazon Channel")],
          rent: [provider(2, "Apple TV Store")],
        },
        CA: { flatrate: [provider(230, "Crave")] },
      },
    },
  });
  openAt("/movie/7");
  expect(await screen.findByText("With a subscription")).toBeInTheDocument();
  expect(screen.getAllByText(/Netflix/)).toHaveLength(1);
  expect(screen.getByText("Apple TV Store")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "JustWatch" })).toBeInTheDocument();

  await userEvent.selectOptions(screen.getByLabelText("Country"), "CA");
  expect(screen.getByText("Crave")).toBeInTheDocument();
  expect(screen.queryByText("Netflix")).not.toBeInTheDocument();
  expect(screen.queryByText("Rent or buy")).not.toBeInTheDocument();
});

test("tonight asks for services, then drops films that run too long", async () => {
  setUpTonight([film(1, "Short", 95), film(2, "Scarface", 170)]);
  openAt("/tonight");
  expect(await screen.findByText(/Pick the services/)).toBeInTheDocument();
  expect(screen.getByLabelText("HBO Max")).toBeInTheDocument();
  expect(screen.queryByText("Apple TV Store")).not.toBeInTheDocument();
  expect(screen.queryByText(/Amazon Channel/)).not.toBeInTheDocument();

  await userEvent.click(screen.getByLabelText("Netflix"));
  expect(await screen.findByText("Scarface")).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText("Length"), "100");
  expect(await screen.findByText("Short")).toBeInTheDocument();
  expect(screen.queryByText("Scarface")).not.toBeInTheDocument();

  const sent = discoverRequests().at(-1).searchParams;
  expect(sent.get("with_watch_providers")).toBe("8|1796");
  expect(sent.get("with_runtime.lte")).toBe("100");
  expect(window.location.search).toContain("services=netflix");
});

test("tonight remembers choices, and a shared link doesn't replace them", async () => {
  localStorage.setItem(
    "movie-showcase:prefs",
    JSON.stringify({ services: ["hulu"] })
  );
  setUpTonight([film(1, "Short", 95, [netflix, provider(15, "Hulu")])]);
  openAt("/tonight?country=US&services=netflix");
  expect(await screen.findByText("Short")).toBeInTheDocument();
  expect(screen.getByLabelText("Netflix")).toBeChecked();
  expect(screen.getByLabelText("Hulu")).not.toBeChecked();

  await userEvent.click(screen.getByRole("link", { name: "Tonight" }));
  expect(await screen.findByLabelText("Hulu")).toBeChecked();
  expect(screen.getByLabelText("Netflix")).not.toBeChecked();
});

test("tonight keeps looking when a whole page is filtered out", async () => {
  const long = film(1, "Too Long", 170);
  const short = film(2, "Short", 80);
  setUpTonight([long, short]);
  routes["/3/discover/movie"] = (params) => ({
    total_pages: 2,
    results: params.get("page") === "1" ? [long] : [short],
  });
  openAt("/tonight?country=US&services=netflix&runtime=90");
  expect(await screen.findByText("Short")).toBeInTheDocument();
  expect(screen.queryByText("Load more")).not.toBeInTheDocument();
});

const at = (hour, minute = 0) => new Date(2027, 0, 5, hour, minute).getTime();

test("finish times cross midnight and know when they've passed", () => {
  expect(minutesUntil(22, at(20, 15))).toBe(105);
  expect(minutesUntil(1, at(23))).toBe(120);
  expect(minutesUntil(22, at(22, 5))).toBe(0);
  expect(finishHours(at(20, 15)).slice(0, 4)).toEqual(["22", "23", "0", "1"]);
  expect(finishHours(at(23), "22")[0]).toBe("22");
  expect(suggestedHour(at(19))).toBe("22");
  expect(suggestedHour(at(21, 30))).toBe("23");
  expect(finishTime(100, at(20, 15))).toMatch(/^9:55.PM$/);
});

describe("with the clock at 8:15 PM", () => {
  beforeEach(() => vi.spyOn(Date, "now").mockReturnValue(at(20, 15)));
  afterEach(() => vi.restoreAllMocks());

  test("finish by 10 PM keeps only films that end in time", async () => {
    setUpTonight([film(1, "Short", 95), film(2, "Just Over", 106)]);
    openAt("/tonight?country=US&services=netflix&by=22");
    expect(await screen.findByText("Short")).toBeInTheDocument();
    expect(screen.getByText(/Done by 9:50.PM/)).toBeInTheDocument();
    expect(screen.queryByText("Just Over")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Finish by")).toHaveValue("22");
    const sent = discoverRequests().at(-1).searchParams;
    expect(sent.get("with_runtime.lte")).toBe("105");
  });

  test("the home page leads to films done by ten", async () => {
    setUpTonight([]);
    openAt("/");
    await userEvent.click(
      await screen.findByRole("link", { name: /Show films done by 10.PM/ })
    );
    expect(await screen.findByLabelText("Finish by")).toHaveValue("22");
  });
});
