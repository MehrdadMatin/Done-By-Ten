import { StrictMode } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { importLibrary, libraryStats } from "../lib/library";
import { ageAt, filmography } from "../lib/people";
import { actorCount, findRoute } from "../play/connect";
import {
  dailyStats,
  filmForPuzzle,
  puzzleNumber,
  shareText,
} from "../play/daily";
import loadImage from "../lib/loadImage";
import { mainHue } from "../lib/posterColor";

const person = (id, name) => ({ id, name, credit_id: `c${id}` });
const film = (id, title, cast = []) => ({
  id,
  title,
  poster_path: null,
  backdrop_path: "/still.jpg",
  release_date: "2001-02-03",
  runtime: 90,
  vote_count: 100,
  vote_average: 7,
  genres: [{ id: 18, name: "Drama" }],
  credits: {
    cast,
    crew: [{ job: "Director", name: "Dee Director" }],
  },
});
const withFilms = (who, films) => ({
  ...who,
  birthday: "1970-06-15",
  movie_credits: { cast: films },
});

let routes;

beforeEach(() => {
  localStorage.clear();
  vi.stubEnv("VITE_TMDB_API_KEY", "test-key");
  window.scrollTo = () => {};
  HTMLCanvasElement.prototype.getContext = () => null;
  routes = {};
  global.fetch = vi.fn(async (input) => {
    const body = routes[new URL(input).pathname.slice(2)];
    return body
      ? { ok: true, status: 200, json: async () => body }
      : { ok: false, status: 404, json: async () => ({}) };
  });
});

const openAt = (path) => {
  window.history.pushState({}, "", path);
  return render(
    <StrictMode>
      <App />
    </StrictMode>
  );
};

test("puzzle numbers follow the calendar and never run out of films", () => {
  expect(puzzleNumber(new Date(2026, 11, 31, 23, 59))).toBe(1);
  expect(puzzleNumber(new Date(2027, 0, 1, 0, 1))).toBe(2);
  expect(puzzleNumber(new Date(2027, 6, 1))).toBe(183);
  expect(filmForPuzzle(1)).toBe(filmForPuzzle(366));
  expect(filmForPuzzle(-5)).toBeGreaterThan(0);
});

test("a streak survives one missed day but not two, or a loss", () => {
  expect(dailyStats({ 1: 3, 2: 1, 4: 6 }, 5).streak).toBe(3);
  expect(dailyStats({ 1: 3, 2: 1, 5: 6 }, 5).streak).toBe(1);
  expect(dailyStats({ 1: 3, 2: 0, 3: 2 }, 3)).toEqual({
    played: 3,
    won: 2,
    streak: 1,
  });
  expect(dailyStats({ 1: 3 }, 9).streak).toBe(0);
});

test("the shared result doesn't give the film away", () => {
  const guesses = [{ id: 1, title: "Nope" }, { id: 2, title: "Secret" }];
  expect(shareText(4, guesses, true)).toBe("Done by Ten #4 2/6\n🎬 🟥🟩");
});

test("daily puzzle: wrong guesses add clues, and a win is remembered", async () => {
  const id = filmForPuzzle(puzzleNumber());
  const answer = film(id, "The Answer", [person(1, "Lead One")]);
  routes[`/movie/${id}`] = answer;
  routes["/search/movie"] = {
    total_pages: 1,
    results: [film(999999999, "Wrong One"), answer],
  };
  const { unmount } = openAt("/play/daily");
  await userEvent.click(await screen.findByText("Skip this guess"));
  expect(screen.getByText("2001")).toBeInTheDocument();
  expect(screen.queryByText(/Dee Director/)).not.toBeInTheDocument();

  await userEvent.type(screen.getByLabelText("Your guess"), "the");
  await userEvent.click(await screen.findByRole("button", { name: /The Answer/ }));
  expect(screen.getByText("You got it!")).toBeInTheDocument();
  expect(screen.getByText(/Played 1, won 1, streak 1/)).toBeInTheDocument();

  unmount();
  openAt("/play/daily");
  expect(await screen.findByText("You got it!")).toBeInTheDocument();
});

test("daily puzzle ends after six misses", async () => {
  const id = filmForPuzzle(puzzleNumber());
  routes[`/movie/${id}`] = film(id, "The Answer");
  openAt("/play/daily");
  for (let i = 0; i < 6; i++) {
    await userEvent.click(await screen.findByText("Skip this guess"));
  }
  expect(screen.getByText("Not this time.")).toBeInTheDocument();
  expect(screen.getByText(/won 0, streak 0/)).toBeInTheDocument();
});

const setUpConnection = () => {
  const [ann, bob] = [person(1, "Ann"), person(2, "Bob")];
  const [start, middle, end] = [
    film(10, "Start", [ann]),
    film(20, "Middle", [ann, bob]),
    film(30, "End", [bob]),
  ];
  for (const f of [start, middle, end]) routes[`/movie/${f.id}`] = f;
  routes["/person/1"] = withFilms(ann, [start, middle]);
  routes["/person/2"] = withFilms(bob, [middle, end]);
};

test("finds a route between two films", async () => {
  setUpConnection();
  const route = await findRoute(10, 30);
  expect(route.map((s) => s.name)).toEqual([
    "Start", "Ann", "Middle", "Bob", "End",
  ]);
  expect(actorCount(route)).toBe(2);
});

test("six degrees can be played through to the end", async () => {
  setUpConnection();
  openAt("/play/connect?from=10&to=30");
  expect(await screen.findByText(/done with 2 actors/)).toBeInTheDocument();
  for (const name of ["Ann", /Middle/, "Bob", /End/]) {
    await userEvent.click(await screen.findByRole("button", { name }));
  }
  expect(screen.getByText("Connected with 2 actors!")).toBeInTheDocument();
});

test("showdown runs a bracket down to one film", async () => {
  routes["/movie/now_playing"] = {
    results: [1, 2, 3, 4, 5].map((id) => film(id, `Film ${id}`)),
  };
  openAt("/play/showdown");
  await userEvent.click(await screen.findByText("In cinemas now"));
  for (const round of [/Semi-final 1 of 2/, /Semi-final 2 of 2/, /^Final/]) {
    expect(screen.getByText(round)).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: /^Film/ })[0]);
  }
  expect(screen.getByText("Tonight you're watching")).toBeInTheDocument();
});

test("films move from the watchlist to seen, and count in the stats", async () => {
  routes["/movie/7"] = film(7, "Alpha");
  openAt("/movie/7");
  await userEvent.click(await screen.findByText("+ Watchlist"));
  expect(screen.getByText("✓ On your watchlist")).toBeInTheDocument();
  await userEvent.click(screen.getByText("I've seen it"));
  await userEvent.click(screen.getByRole("link", { name: "My films" }));
  expect(screen.getByText(/1 film seen, about 2 hours/)).toBeInTheDocument();
  expect(screen.getByText("Dee Director")).toBeInTheDocument();
  expect(screen.getByText(/Nothing here yet/)).toBeInTheDocument();
});

test("restoring a backup adds films and ignores bad entries", () => {
  const entry = { id: 5, title: "Kept", genres: [], directors: [] };
  const text = JSON.stringify({ seen: [entry, { id: "x" }, null] });
  expect(importLibrary(text)).toBe(1);
  expect(importLibrary(text)).toBe(0);
  expect(() => importLibrary("not json")).toThrow();
  expect(libraryStats([]).hours).toBe(0);
});

test("actor pages show acting roles with their age at the time", async () => {
  const ann = withFilms(person(1, "Ann"), [
    { ...film(1, "Real Role"), character: "Hero" },
    { ...film(2, "Talk Show"), character: "Self" },
    { ...film(3, "A Documentary"), genre_ids: [99] },
  ]);
  routes["/person/1"] = ann;
  openAt("/person/1");
  const card = await screen.findByRole("link", { name: /Real Role/ });
  expect(within(card).getByText("At age 30")).toBeInTheDocument();
  expect(filmography(ann)).toHaveLength(1);
  expect(ageAt("1970-06-15", "2001-06-15")).toBe(31);
});

test("poster colour picks the vivid hue and ignores greys", () => {
  const px = (r, g, b, n) => Array.from({ length: n }, () => [r, g, b, 255]).flat();
  const hue = mainHue([...px(128, 128, 128, 50), ...px(20, 40, 220, 5)]);
  expect(hue).toBeGreaterThan(210);
  expect(hue).toBeLessThan(260);
  expect(mainHue(px(90, 90, 90, 10))).toBeNull();
});

test("plays the original trailer rather than a re-release one", async () => {
  HTMLDialogElement.prototype.showModal = () => {};
  const video = (key, name, published_at, official = true) => ({
    key, name, published_at, official, site: "YouTube", type: "Trailer",
  });
  routes["/movie/7"] = {
    ...film(7, "Alpha"),
    videos: {
      results: [
        video("c", "Official Trailer 2", "2015-01-01"),
        video("a", "20th Anniversary Trailer", "2010-01-01"),
        video("b", "Official Trailer", "2012-01-01"),
      ],
    },
  };
  openAt("/movie/7");
  await userEvent.click(await screen.findByText(/Play trailer/));
  expect(screen.getByTitle("Official Trailer")).toBeInTheDocument();
});

test("images for a canvas don't share a saved copy with ordinary ones", () => {
  const made = [];
  vi.stubGlobal("Image", function FakeImage() {
    made.push(this);
  });
  loadImage("https://image.tmdb.org/t/p/w1280/a.jpg");
  vi.unstubAllGlobals();
  expect(made[0].crossOrigin).toBe("anonymous");
  expect(made[0].src).toBe("https://image.tmdb.org/t/p/w1280/a.jpg?canvas");
});
