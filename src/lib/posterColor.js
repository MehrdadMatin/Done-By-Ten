import { useEffect, useState } from "react";
import { imageUrl } from "./api";
import loadImage from "./loadImage";

const HUE_STEPS = 24;

// The most prominent vivid hue in some RGBA pixels, or null if there is none.
const mainHue = (pixels) => {
  const weight = Array.from({ length: HUE_STEPS }, () => 0);
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const max = Math.max(r, g, b);
    const spread = max - Math.min(r, g, b);
    if (max < 50 || spread < 40) continue;
    let hue;
    if (max === r) hue = ((g - b) / spread + 6) % 6;
    else if (max === g) hue = (b - r) / spread + 2;
    else hue = (r - g) / spread + 4;
    weight[Math.floor((hue / 6) * HUE_STEPS) % HUE_STEPS] += spread;
  }
  const best = Math.max(...weight);
  return best > 0 ? ((weight.indexOf(best) + 0.5) * 360) / HUE_STEPS : null;
};

// Lightness is fixed in OKLCH so any hue stays readable on the dark page.
const usePosterColor = (posterPath) => {
  const [color, setColor] = useState(null);

  useEffect(() => {
    if (!posterPath) return undefined;
    let active = true;
    loadImage(imageUrl(posterPath, "w92"))
      .then((image) => {
        if (!active) return;
        const canvas = document.createElement("canvas");
        canvas.width = 40;
        canvas.height = 60;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, 40, 60);
        const hue = mainHue(context.getImageData(0, 0, 40, 60).data);
        if (hue !== null) setColor(`hsl(${hue} 85% 65%)`);
      })
      .catch(() => {
        // The standard accent colour is fine.
      });
    return () => {
      active = false;
    };
  }, [posterPath]);

  return color && `oklch(from ${color} 0.82 0.13 h)`;
};

export { mainHue, usePosterColor };
