const formatRuntime = (minutes) => {
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
};

const nameFrom = (type) => {
  const names = new Intl.DisplayNames(["en"], { type });
  return (code) => {
    try {
      return names.of(code) ?? code;
    } catch {
      return code;
    }
  };
};

const countryName = nameFrom("region");
const languageName = nameFrom("language");

export { countryName, formatRuntime, languageName };
