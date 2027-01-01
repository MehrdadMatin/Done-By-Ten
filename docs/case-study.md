# Case study: Done by Ten

**Find a film that fits your night.**

## The problem

Film sites are good at telling you what exists. They are less good at the
question people have on the sofa: what can I watch, on the services I pay for,
that ends before I need to sleep?

## What it does

- **Tonight** finds films on your streaming services, in your country, that
  finish by the time you choose.
- **Movie pages** show where to watch, trailers, cast and when you'd be done if
  you started now.
- **Play** has a daily pixelated-still puzzle, a six degrees game and a showdown
  for groups that can't decide.
- **My films** keeps a watchlist, a seen list and stats.

## Where it started

This was an unfinished Create React App project that no longer built on a
current version of Node. It was rebuilt with Vite, React 19 and React Router,
with a new design, and has no backend.

## Decisions

**Check every film's length.** TMDB can filter by runtime, but in a test of 60
results, 19 were longer than the limit. The app now loads each film's own
details and checks it before showing it.

**Test the streaming data before building on it.** For US listings, 20 of 20
streaming originals appeared on the right service, and 84 of 100 popular films
had listings. That was good enough to build on, with a note that listings can be
out of date.

**Skip accounts.** Preferences, streaks and lists are saved in the browser, and
My films can be backed up to a file. The cost is that nothing follows you to
another device.

**Put filters in the address.** Any Tonight search or six degrees round can be
sent to someone as a link.

**Keep poster colours readable.** Movie pages take their accent colour from the
poster. Only the hue comes from the poster; the lightness is fixed, so text
stays legible on the dark background.

## Trade-offs

- It is hosted as static files, so the TMDB key is visible in the browser.
  Hiding it would need a small server.
- The puzzle's answer can be found by anyone who reads the code.
- TMDB's free access covers non-commercial use only.

## What's next

Accounts, so streaks and lists work across devices, and then a shared
leaderboard.
