import { useState } from "react";
import { useNavigate } from "react-router";
import { savePrefs } from "../lib/prefs";
import { startingFilters } from "../lib/tonight";
import { suggestedFinish } from "../lib/finish";
import TimeField from "./TimeField";

// The site's main question, asked on the home page.
function FinishForm() {
  const navigate = useNavigate();
  const [by, setBy] = useState(
    () => startingFilters(Date.now()).by || suggestedFinish(Date.now())
  );

  const submit = (event) => {
    event.preventDefault();
    savePrefs({ by });
    navigate("/tonight");
  };

  return (
    <section className="finish-form">
      <h1>Find a film that fits your night.</h1>
      <form onSubmit={submit}>
        <label htmlFor="finish-by">
          <span>I want to be done by</span>
          <TimeField id="finish-by" value={by} onChange={setBy} required />
        </label>
        <button type="submit">Find films</button>
      </form>
    </section>
  );
}

export default FinishForm;
