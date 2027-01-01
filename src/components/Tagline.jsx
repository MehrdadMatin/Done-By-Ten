import { useState } from "react";
import { Link } from "react-router";
import { hourName, suggestedHour } from "../lib/finish";
import { loadPrefs, savePrefs } from "../lib/prefs";

function Tagline() {
  const [hour] = useState(() => suggestedHour(Date.now()));

  return (
    <section className="tagline-strip">
      <h2>Find a film that fits your night.</h2>
      <Link
        to="/tonight"
        className="button"
        onClick={() => savePrefs({ ...loadPrefs(), by: hour })}
      >
        Show films done by {hourName(hour)}
      </Link>
    </section>
  );
}

export default Tagline;
