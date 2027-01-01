import { useEffect, useState } from "react";
import { finishTime } from "../lib/finish";

function EndsAt({ runtime }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className="ends-at">
      Start now and you'll be done by <strong>{finishTime(runtime, now)}</strong>
    </p>
  );
}

export default EndsAt;
