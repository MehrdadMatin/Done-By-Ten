import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import App from "../App";
import TimeField from "../components/TimeField";
import {
  finishTime,
  isNextDay,
  shiftClock,
  suggestedFinish,
  viewingWindow,
} from "../lib/finish";
import { pickFeatured } from "../lib/featured";
import { readFilters, writeFilters } from "../lib/tonight";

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
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Find a film that fits your night."
  );
  expect(screen.getByRole("heading", { name: "Alpha" })).toBeInTheDocument();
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

test("tonight keeps looking when a whole page is filtered out", async () => {
  const long = film(1, "Too Long", 170);
  const short = film(2, "Short", 80);
  setUpTonight([long, short]);
  routes["/3/discover/movie"] = (params) => ({
    total_pages: 2,
    results: params.get("page") === "1" ? [long] : [short],
  });
  openAt("/tonight?country=US&services=netflix&max=90");
  expect(await screen.findByText("Short")).toBeInTheDocument();
  expect(screen.queryByText("Load more")).not.toBeInTheDocument();
});

const at = (hour, minute = 0) => new Date(2027, 0, 5, hour, minute).getTime();
const minutes = (from, by, now) => viewingWindow({ from, by }, now).minutes;

test("the time available handles midnight, later starts and missed times", () => {
  expect(minutes("", "22:07", at(20, 15))).toBe(112);
  expect(minutes("", "01:00", at(23))).toBe(120);
  expect(minutes("", "22:00", at(22, 5))).toBe(0);
  expect(minutes("", "", at(20))).toBeNull();
  expect(minutes("20:00", "22:00", at(17))).toBe(120);
  expect(minutes("23:30", "01:00", at(17))).toBe(90);
  // A start time that has just gone means now.
  expect(minutes("20:00", "22:00", at(20, 10))).toBe(110);
  expect(isNextDay(at(25), at(20))).toBe(true);
});

test("times can be nudged past midnight and suggested sensibly", () => {
  expect(shiftClock("23:50", 15)).toBe("00:05");
  expect(shiftClock("00:05", -15)).toBe("23:50");
  expect(suggestedFinish(at(19))).toBe("22:00");
  expect(suggestedFinish(at(21, 5))).toBe("23:45");
  expect(finishTime(100, at(20, 15))).toMatch(/^9:55.p\.?m\.?$/i);
});

test("filters survive the trip through a link, including older links", () => {
  const link =
    "country=CA&services=netflix&genres=18&hide=27&from=20%3A00&by=22%3A07&min=80&max=125&language=ko&sort=rated";
  expect(writeFilters(readFilters(new URLSearchParams(link))).toString()).toBe(
    link
  );
  const old = readFilters(new URLSearchParams("by=22&runtime=100"));
  expect(old).toMatchObject({ by: "22:00", max: "100" });
  const bad = readFilters(new URLSearchParams("by=99:99&min=-5&sort=toString"));
  expect(bad).toMatchObject({ by: "", min: "", sort: "popular" });
});

describe("with the clock at 8:15 PM", () => {
  beforeEach(() => vi.spyOn(Date, "now").mockReturnValue(at(20, 15)));
  afterEach(() => vi.restoreAllMocks());

  const time = () => screen.findByLabelText("When do you want to be done?");

  test("a first visit asks for services, then finds films that end in time", async () => {
    setUpTonight([film(1, "Short", 95), film(2, "Just Over", 106)]);
    openAt("/tonight");
    expect(await time()).toHaveValue("22:00");
    expect(await screen.findByLabelText("HBO Max")).toBeInTheDocument();
    expect(screen.queryByText("Apple TV Store")).not.toBeInTheDocument();
    expect(screen.queryByText(/Amazon Channel/)).not.toBeInTheDocument();

    // In this test setup, React drops the effects of a click made while the first
    // delayed update is still waiting. Browsers don't.
    await new Promise((resolve) => setTimeout(resolve, 600));
    await userEvent.click(screen.getByLabelText("Netflix"));
    expect(await screen.findByText("Short")).toBeInTheDocument();
    expect(screen.getByText(/Ends 9:50.p\.?m/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /1 film done by 10:00.p\.?m/i })
    ).toBeInTheDocument();
    expect(screen.queryByText("Just Over")).not.toBeInTheDocument();
    const sent = discoverRequests().at(-1).searchParams;
    expect(sent.get("with_watch_providers")).toBe("8|1796");
    expect(sent.get("with_runtime.lte")).toBe("105");

    await userEvent.click(screen.getByText("Save my services"));
    expect(screen.queryByLabelText("Netflix")).not.toBeInTheDocument();
    expect(screen.getByText("Netflix", { selector: "strong" })).toBeVisible();
  });

  test("any finish time works, and typing one searches once", async () => {
    setUpTonight([film(1, "Short", 95), film(2, "Just Over", 106)]);
    openAt("/tonight?country=US&services=netflix&by=22:00");
    expect(await screen.findByText("Short")).toBeInTheDocument();
    const before = discoverRequests().length;
    fireEvent.change(await time(), { target: { value: "01:01" } });
    fireEvent.change(await time(), { target: { value: "22:03" } });
    expect(await screen.findByText("Just Over")).toBeInTheDocument();
    const after = discoverRequests().slice(before);
    expect(after.map((url) => url.searchParams.get("with_runtime.lte"))).toEqual(
      expect.not.arrayContaining(["286"])
    );
    await userEvent.click(screen.getByLabelText("15 minutes later"));
    await waitFor(async () => expect(await time()).toHaveValue("22:18"));
  });

  test("a later start leaves less time", async () => {
    setUpTonight([film(1, "Short", 85), film(2, "Medium", 95)]);
    openAt("/tonight?country=US&services=netflix&by=22:00&from=20:30");
    expect(await screen.findByText("Short")).toBeInTheDocument();
    expect(screen.getByText(/Ends 9:55.p\.?m/i)).toBeInTheDocument();
    expect(screen.queryByText("Medium")).not.toBeInTheDocument();
  });

  test("length takes any minutes, and filters in use can be removed", async () => {
    setUpTonight([film(1, "Short", 62), film(2, "Longer", 93)]);
    openAt("/tonight?country=US&services=netflix&by=22:00");
    await userEvent.click(await screen.findByRole("button", { name: /^Length/ }));
    await userEvent.type(screen.getByLabelText(/At least/), "73");
    await userEvent.click(
      await screen.findByRole("button", { name: "Remove At least 73 min" })
    );
    expect(screen.getByLabelText(/At least/)).toHaveValue("");
    await userEvent.type(screen.getByLabelText(/At least/), "73");
    await waitFor(() =>
      expect(screen.queryByText("Short")).not.toBeInTheDocument()
    );
    expect(await screen.findByText("Longer")).toBeInTheDocument();
  });

  test("with no matches, it names the filters to remove", async () => {
    setUpTonight([film(1, "Short", 62)]);
    openAt("/tonight?country=US&services=netflix&by=22:00&min=80");
    await userEvent.click(
      await screen.findByRole("button", { name: 'Remove "At least 80 min"' })
    );
    expect(await screen.findByText("Short")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("1 film done by")
    );
  });

  test("a genre is wanted or hidden, never both", async () => {
    setUpTonight([film(1, "Short", 95)]);
    openAt("/tonight?country=US&services=netflix&by=22:00");
    await userEvent.click(
      await screen.findByRole("button", { name: /In the mood for/ })
    );
    await userEvent.click(await screen.findByLabelText("Western"));
    await userEvent.click(screen.getByRole("button", { name: /Not tonight/ }));
    await userEvent.click(screen.getByLabelText("Western"));
    expect(screen.getByRole("button", { name: "Remove No Western" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Remove Western" })
    ).not.toBeInTheDocument();
  });

  test("too little time offers a finish that works", async () => {
    setUpTonight([film(1, "Short", 95)]);
    openAt("/tonight?country=US&services=netflix&by=20:30");
    await userEvent.click(
      await screen.findByRole("button", { name: /Finish by 10:00.p\.?m\.? instead/i })
    );
    expect(await screen.findByText("Short")).toBeInTheDocument();
  });

  test("lasting choices are remembered, and a shared link doesn't replace them", async () => {
    localStorage.setItem(
      "movie-showcase:prefs",
      JSON.stringify({ services: ["hulu"], runtime: "90", by: "22" })
    );
    setUpTonight([film(1, "Short", 95, [netflix, provider(15, "Hulu")])]);
    openAt("/tonight?country=US&services=netflix");
    expect(await screen.findByText("Netflix", { selector: "strong" })).toBeVisible();
    await userEvent.click(screen.getByRole("link", { name: "Tonight" }));
    expect(await screen.findByText("Hulu", { selector: "strong" })).toBeVisible();
    expect(await time()).toHaveValue("22:00");
  });

  test("the home page asks for a time and carries it over", async () => {
    setUpTonight([]);
    openAt("/");
    const field = await screen.findByLabelText("I want to be done by");
    expect(field).toHaveValue("22:00");
    fireEvent.change(field, { target: { value: "23:37" } });
    await userEvent.click(screen.getByRole("button", { name: "Find films" }));
    expect(await time()).toHaveValue("23:37");
  });
});

test("typing a time keeps each keystroke, even before the page catches up", () => {
  const typed = [];
  const at = (value) => (
    <TimeField value={value} onChange={(v) => typed.push(v)} aria-label="t" />
  );
  const { rerender } = render(at("00:40"));
  const field = screen.getByLabelText("t");
  for (const value of ["01:40", "11:40", "", "23:07"]) {
    fireEvent.change(field, { target: { value } });
    expect(field).toHaveValue(value);
  }
  expect(typed).toEqual(["01:40", "11:40", "23:07"]);
  rerender(at("11:40"));
  expect(field).toHaveValue("23:07");
  // A change from elsewhere wins, even if the field still has focus.
  rerender(at("23:22"));
  expect(field).toHaveValue("23:22");
});

describe("the home page showcase", () => {
  const cinema = (id, title, release_date = "2027-01-01") => ({
    ...movie(id, title),
    release_date,
    backdrop_path: `/${id}.jpg`,
  });

  const openShowcase = async () => {
    routes["/3/movie/now_playing"] = () => ({
      results: [cinema(1, "One"), cinema(2, "Two"), cinema(3, "Three")],
    });
    openAt("/");
    await screen.findByRole("heading", { name: "One" });
    // Let the showcase start its timer before the clock is moved.
    await act(async () => {});
  };
  const wait = (ms) => act(async () => vi.advanceTimersByTime(ms));
  const showing = (name) =>
    expect(screen.getByRole("heading", { name })).toBeInTheDocument();

  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => {
    vi.useRealTimers();
    delete window.matchMedia;
  });

  test("moves on by itself, goes round, and only shows one film at a time", async () => {
    await openShowcase();
    await wait(8000);
    showing("Two");
    expect(screen.queryByRole("heading", { name: "One" })).not.toBeInTheDocument();
    await wait(8000);
    showing("Three");
    await wait(8000);
    showing("One");
  });

  test("choosing a film stops it, and play starts it again", async () => {
    await openShowcase();
    fireEvent.click(screen.getByRole("button", { name: "Previous film" }));
    showing("Three");
    fireEvent.click(screen.getByRole("button", { name: "Show Two" }));
    await wait(30000);
    showing("Two");
    fireEvent.click(screen.getByRole("button", { name: "Play the showcase" }));
    await wait(8000);
    showing("Three");
    fireEvent.click(screen.getByRole("button", { name: "Pause the showcase" }));
    await wait(30000);
    showing("Three");
  });

  test("waits while someone is using it", async () => {
    await openShowcase();
    const link = screen.getByRole("link", { name: "View details" });
    fireEvent.focus(link);
    await wait(30000);
    showing("One");
    fireEvent.blur(link);
    await wait(8000);
    showing("Two");
  });

  test("a sideways swipe changes the film, a scroll doesn't", async () => {
    await openShowcase();
    const area = screen.getByRole("region", { name: "New in cinemas" });
    const drag = (x, y) => {
      fireEvent.touchStart(area, { touches: [{ clientX: 200, clientY: 200 }] });
      fireEvent.touchEnd(area, {
        changedTouches: [{ clientX: 200 + x, clientY: 200 + y }],
      });
    };
    drag(-60, 150);
    showing("One");
    drag(-90, 10);
    showing("Two");
  });

  test("stays still for people who turned off animations", async () => {
    window.matchMedia = () => ({ matches: true });
    await openShowcase();
    await wait(30000);
    showing("One");
  });

  test("uses the visitor's country, and prefers new films to re-releases", async () => {
    localStorage.setItem("movie-showcase:prefs", JSON.stringify({ country: "CA" }));
    await openShowcase();
    const asked = requests.find((url) => url.pathname.endsWith("now_playing"));
    expect(asked.searchParams.get("region")).toBe("CA");

    const now = new Date(2027, 0, 5).getTime();
    const titles = (list) => pickFeatured(list, now).map((m) => m.title);
    const old = cinema(9, "Old", "2006-12-08");
    const fresh = [1, 2, 3, 4].map((id) => cinema(id, `New ${id}`));
    expect(titles([old, ...fresh])).toEqual(["New 1", "New 2", "New 3", "New 4"]);
    expect(titles([old, fresh[0]])).toEqual(["New 1", "Old"]);
  });
});
