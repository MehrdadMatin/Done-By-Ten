// TMDB lists plans and add-on channels as separate providers, for example
// "Netflix" and "Netflix Standard with Ads". These rules merge the plans.
const BRANDS = [
  [/^netflix(?! kids)/i, "Netflix"],
  [/^amazon prime video/i, "Prime Video"],
  [/^disney (plus|\+)/i, "Disney+"],
  [/^paramount( plus|\+)/i, "Paramount+"],
  [/^peacock/i, "Peacock"],
  [/^amc( plus|\+)/i, "AMC+"],
  [/^mgm( plus|\+)/i, "MGM+"],
];
// TMDB's own ranking buries some of these, such as HBO Max in the US.
const BIG_SERVICES = new Set([
  "netflix",
  "prime-video",
  "disney-plus",
  "hulu",
  "hbo-max",
  "apple-tv",
  "paramount-plus",
  "peacock",
]);
const CHANNEL = / (amazon|apple tv|roku premium) channel$/i;
const STORES =
  /\bstore$|^amazon video$|^google play|^fandango at home$|^rakuten tv$|^youtube$/i;

const brandName = (name) =>
  BRANDS.find(([pattern]) => pattern.test(name))?.[1] ?? name;

const slugify = (name) =>
  name
    .toLowerCase()
    .replace(/\+/g, " plus")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

const isChannel = (provider) => CHANNEL.test(provider.provider_name);

const groupProviders = (providers) => {
  const groups = new Map();
  for (const provider of providers) {
    const name = isChannel(provider)
      ? provider.provider_name
      : brandName(provider.provider_name);
    const slug = slugify(name);
    if (!groups.has(slug)) {
      groups.set(slug, { slug, name, logo: provider.logo_path, ids: [] });
    }
    groups.get(slug).ids.push(provider.provider_id);
  }
  return [...groups.values()];
};

// Services someone can have: the big ones, then TMDB's order for the country.
const servicesForCountry = (providers, country) => {
  const rank = (p) => p.display_priorities?.[country] ?? Infinity;
  const services = groupProviders(
    providers
      .filter((p) => !isChannel(p) && !STORES.test(p.provider_name))
      .sort((a, b) => rank(a) - rank(b))
  );
  return [
    ...services.filter((s) => BIG_SERVICES.has(s.slug)),
    ...services.filter((s) => !BIG_SERVICES.has(s.slug)),
  ];
};

// What to show for one film. An add-on channel is only worth listing when the
// service itself isn't there.
const watchOptions = (listing = {}) => {
  const group = (...types) => {
    const all = groupProviders(types.flatMap((type) => listing[type] ?? []));
    const slugs = new Set(all.map((service) => service.slug));
    return all.filter(({ name }) => {
      if (!CHANNEL.test(name)) return true;
      return !slugs.has(slugify(brandName(name.replace(CHANNEL, ""))));
    });
  };
  return {
    subscription: group("flatrate"),
    free: group("free", "ads"),
    paid: group("rent", "buy"),
  };
};

export { servicesForCountry, watchOptions };
