# Movie Showcase

Browse what's in cinemas, explore popular movies by genre, search by title and
see details and streaming options for any movie. The Tonight page finds films on
the services you have, in your country, that fit the time you've got. Built with React, Vite and the
[TMDB API](https://developer.themoviedb.org/).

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

Set `VITE_TMDB_API_KEY` when building, and have the host serve
`index.html` for unknown paths so links like `/movie/603` work. The key is
included in the built JavaScript, so anyone using the site can see it.

This website uses TMDB and the TMDB APIs but is not endorsed, certified, or
otherwise approved by TMDB.
Streaming data is provided by JustWatch.
