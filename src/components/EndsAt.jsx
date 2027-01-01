import { useEffect, useState } from "react";

function EndsAt({ runtime }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const end = new Date(now + runtime * 60_000).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  return (
    <p className="ends-at">
      Start now and you'll be done by <strong>{end}</strong>
    </p>
  );
}

export default EndsAt;
