import { useState } from "react";

// While someone is typing, the field keeps its own copy. Writing a value back
// mid-way would reset the browser's place in the time, and a half-typed time
// has no value at all. `known` holds the values this typing accounts for, so a
// change from anywhere else, such as the +15 button, still shows at once.
function TimeField({ value, onChange, ...props }) {
  const [draft, setDraft] = useState(null);
  const typing = draft?.known.includes(value);

  return (
    <input
      type="time"
      {...props}
      value={typing ? draft.text : value}
      onChange={(e) => {
        const text = e.target.value;
        setDraft({ text, known: [...(typing ? draft.known : [value]), text] });
        if (text) onChange(text);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

export default TimeField;
