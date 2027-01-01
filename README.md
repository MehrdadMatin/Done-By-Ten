<div align="center">

<a href="https://mehrdadmatin.github.io/Done-By-Ten/"><img src="public/preview.png" alt="Done by Ten: find a film that fits your night" width="720"></a>

<br>

[![Site](https://github.com/MehrdadMatin/Done-By-Ten/actions/workflows/site.yml/badge.svg?branch=main)](https://github.com/MehrdadMatin/Done-By-Ten/actions/workflows/site.yml)
![React 19](https://img.shields.io/badge/React-19-f5b942?labelColor=14110f)
![Vite 8](https://img.shields.io/badge/Vite-8-f5b942?labelColor=14110f)

### [Try it live](https://mehrdadmatin.github.io/Done-By-Ten/) · [Play today's puzzle](https://mehrdadmatin.github.io/Done-By-Ten/play/daily) · [Read the case study](docs/case-study.md)

</div>

Pick your streaming services and the exact time you want to be finished. Done by
Ten shows the films that fit, and when each one ends.

![Films on Netflix and Disney+ that finish by 11 PM, each with its end time](docs/images/tonight.jpg)

## What's inside

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/images/movie.jpg" alt="The Matrix page, with green accents taken from its poster">
<h3>Movie pages</h3>
Where to watch in your country, trailers, cast and similar films. Each page takes
its colour from the poster and tells you when you'd be done if you started now.
</td>
<td width="50%" valign="top">
<img src="docs/images/daily.jpg" alt="The daily puzzle showing a heavily pixelated film still">
<h3>Guess the film</h3>
A new pixelated still every day. You get six guesses, and every miss sharpens the
picture and adds a clue.
</td>
</tr>
</table>

- **Six degrees:** get from one film to another through the actors they share
- **Showdown:** films go head to head until one is left, for when nobody can decide
- **My films:** a watchlist, a seen list and stats, with no account needed
- **Shareable links:** send someone your exact filters or a six degrees round

## How it works

- **No backend.** The browser talks to the
  [TMDB API](https://developer.themoviedb.org/) directly, and lists, streaks and
  preferences stay in the browser.
- **Every length is checked.** TMDB's runtime filter lets through films that are
  too long, so each film's own details are checked before it's shown.
- **Streaming services are tidied up.** Different plans from one service become a
  single choice, and stores and add-on channels are left out.
- **Every push is tested.** GitHub Actions lints, tests and builds each push, then
  publishes `main` to GitHub Pages.

```text
src/
  components/   pages and shared pieces
  play/         the games
  lib/          TMDB requests, filters, saved data and helpers
  tests/        tests for the whole app
```

## Run it yourself

You need Node 22.13 or newer and a free
[TMDB API key](https://www.themoviedb.org/settings/api).

```bash
git clone https://github.com/MehrdadMatin/Done-By-Ten.git
cd Done-By-Ten
npm install
cp .env.example .env.local   # then add your key
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the app at http://localhost:5173 |
| `npm test` | Runs the tests |
| `npm run lint` | Checks the code |
| `npm run build` | Builds the site into `dist/` |

<details>
<summary><strong>Publishing your own copy</strong></summary>

1. Under **Settings > Pages**, set the source to **GitHub Actions**.
2. Under **Settings > Secrets and variables > Actions**, add a secret named
   `VITE_TMDB_API_KEY`.
3. Push to `main`.

The key ends up in the built JavaScript, so anyone using the site can see it.

</details>

## Credits

<img src="src/assets/tmdb.svg" alt="TMDB" width="120">

This website uses TMDB and the TMDB APIs but is not endorsed, certified, or
otherwise approved by TMDB. Streaming data is provided by
[JustWatch](https://www.justwatch.com/).
