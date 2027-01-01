# Done by Ten

**Find a film that fits your night.** Pick your streaming services and when you
want to be finished, and see what fits.

- **Tonight:** films on your services, in your country, that end on time
- **Movie pages:** where to watch, trailers, cast and similar films
- **Play:** a daily guess-the-film puzzle, six degrees and a showdown for picking
  tonight's film
- **My films:** a watchlist, a seen list and stats, saved in your browser

Built with React, Vite and the [TMDB API](https://developer.themoviedb.org/).
Read the [case study](docs/case-study.md) for how and why it was built.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and add a free
   [TMDB API key](https://www.themoviedb.org/settings/api)
3. Start the app: `npm run dev`, then open http://localhost:5173

## Scripts

- `npm run dev` runs the app in development
- `npm test` runs the tests
- `npm run lint` checks the code
- `npm run build` creates a production build in `dist/`
- `npm run preview` serves that build locally

## Deploying

Every push is linted, tested and built. Pushes to `main` are then published to
GitHub Pages, which needs two settings in the repository:

1. Under **Settings > Pages**, set the source to **GitHub Actions**
2. Under **Settings > Secrets and variables > Actions**, add a secret named
   `VITE_TMDB_API_KEY`

The key is included in the built JavaScript, so anyone using the site can see
it.

This website uses TMDB and the TMDB APIs but is not endorsed, certified, or
otherwise approved by TMDB.
Streaming data is provided by JustWatch.
