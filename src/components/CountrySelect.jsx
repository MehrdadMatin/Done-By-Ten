import { countryName } from "../lib/format";

function CountrySelect({ countries, value, onChange }) {
  const options = [...new Set([value, ...countries])]
    .map((code) => ({ code, name: countryName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <label className="field">
      <span>Country</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(({ code, name }) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export default CountrySelect;
