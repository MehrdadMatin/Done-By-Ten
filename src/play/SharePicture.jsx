import { useState } from "react";
import makeResultPicture from "./resultPicture";

// Phones get their share sheet. Computers save the file.
const canShare = (data) =>
  window.matchMedia?.("(pointer: coarse)").matches &&
  Boolean(navigator.canShare?.(data));

function SharePicture({ movie, number, guesses, won }) {
  const [label, setLabel] = useState("Get a picture of it");

  const share = async () => {
    try {
      const blob = await makeResultPicture({ movie, number, guesses, won });
      const name = `done-by-ten-${number}.png`;
      const data = { files: [new File([blob], name, { type: "image/png" })] };
      if (canShare(data)) {
        await navigator.share(data);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setLabel("Picture saved");
    } catch (error) {
      // Closing the share sheet isn't a failure.
      if (error.name !== "AbortError") setLabel("That didn't work. Try again");
    }
  };

  return (
    <button type="button" className="outline" onClick={share}>
      {label}
    </button>
  );
}

export default SharePicture;
