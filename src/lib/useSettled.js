import { useEffect, useState } from "react";

// The value once it has stopped changing, so typing a time or tapping +15 a few
// times causes one search.
const useSettled = (value, delay = 450) => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
};

export default useSettled;
