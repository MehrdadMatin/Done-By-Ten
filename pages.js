import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const NAME = "Done by Ten";
const HOME = {
  title: NAME,
  description:
    "Find a film that fits your night: on your services, in your country, done by the time you choose.",
};
// GitHub Pages serves a real file for each of these, so links to them have
// their own preview. Everything else falls back to 404.html, which still
// starts the app.
const PAGES = {
  "tonight.html": {
    title: `Tonight | ${NAME}`,
    description: "See what's on your streaming services that ends on time.",
  },
  "play/index.html": {
    title: `Play | ${NAME}`,
    description: "Three quick film games, including a new puzzle every day.",
  },
  "play/daily.html": {
    title: `Guess the film | ${NAME}`,
    description: "One pixelated film still a day. Six guesses. Can you get it?",
  },
  "play/connect.html": {
    title: `Six degrees | ${NAME}`,
    description: "Get from one film to another through the actors they share.",
  },
  "play/showdown.html": {
    title: `Showdown | ${NAME}`,
    description: "Can't pick a film? Let them fight it out.",
  },
  "my-films.html": { ...HOME, title: `My films | ${NAME}` },
  "search.html": HOME,
  "404.html": HOME,
};

const tags = ({ title, description }, siteUrl) =>
  [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${NAME}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    // Previews only accept a full address for the picture.
    siteUrl && `<meta property="og:image" content="${siteUrl}/preview.png" />`,
    siteUrl && `<meta property="og:image:width" content="1200" />`,
    siteUrl && `<meta property="og:image:height" content="630" />`,
    siteUrl && `<meta property="og:image:alt" content="${NAME}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ]
    .filter(Boolean)
    .join("\n    ");

const TAGS = /<title>[\s\S]*<meta name="twitter:card"[^>]*>/;

// Set SITE_URL when building to include the preview picture.
const pages = () => {
  const siteUrl = (process.env.SITE_URL ?? "").replace(/\/$/, "");
  const homeTags = tags(HOME, siteUrl);
  let outDir;
  return {
    name: "pages",
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    transformIndexHtml: (html) => html.replace("<!-- page tags -->", homeTags),
    async closeBundle() {
      const html = await readFile(join(outDir, "index.html"), "utf8").catch(
        () => null
      );
      if (!html) return;
      if (!TAGS.test(html)) throw new Error("No page tags in index.html");
      await Promise.all(
        Object.entries(PAGES).map(async ([file, page]) => {
          const path = join(outDir, file);
          await mkdir(dirname(path), { recursive: true });
          await writeFile(path, html.replace(TAGS, tags(page, siteUrl)));
        })
      );
    },
  };
};

export default pages;
