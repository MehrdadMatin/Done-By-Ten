import { useEffect, useRef, useState } from "react";
import loadImage from "../lib/loadImage";
import drawStill from "./pixelate";

const WIDTH = 960;
const HEIGHT = 540;

function PixelStill({ src, columns, label }) {
  const canvas = useRef(null);
  const [image, setImage] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadImage(src)
      .then((loaded) => active && setImage(loaded))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    const context = canvas.current.getContext("2d");
    if (image && context) drawStill(context, image, columns, 0, 0, WIDTH, HEIGHT);
  }, [image, columns]);

  return (
    <>
      <canvas
        ref={canvas}
        className="still"
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-label={label}
      />
      {failed && (
        <p role="alert">The picture didn't load. Refresh to try again.</p>
      )}
    </>
  );
}

export default PixelStill;
