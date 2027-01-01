// The site may live in a subfolder, as it does on GitHub Pages.
const siteUrl = (path = "") =>
  `${window.location.origin}${import.meta.env.BASE_URL}${path}`;

export default siteUrl;
