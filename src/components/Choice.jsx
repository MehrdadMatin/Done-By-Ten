import { imageUrl } from "../lib/api";

function Choice({ checked, onChange, logo, children }) {
  return (
    <label className="choice">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>
        {logo && <img src={imageUrl(logo, "w92")} alt="" loading="lazy" />}
        {children}
      </span>
    </label>
  );
}

const toggle = (list, item) =>
  list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

export { toggle };
export default Choice;
