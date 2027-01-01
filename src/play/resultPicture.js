import { imageUrl } from "../lib/api";
import loadImage from "../lib/loadImage";
import { MAX_GUESSES } from "./daily";
import drawStill from "./pixelate";

const WIDTH = 1200;
const HEIGHT = 1000;
const STILL_HEIGHT = 675;
// The blocks everyone sees on their first guess, so it gives nothing away.
const COLUMNS = 9;
const COLORS = { page: "#14110f", empty: "#3a322c", miss: "#a8483a", hit: "#3f9a63" };

const makeResultPicture = async ({ movie, number, guesses, won }) => {
  const [still] = await Promise.all([
    loadImage(imageUrl(movie.backdrop_path, "w1280")),
    document.fonts.ready,
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  context.fillStyle = COLORS.page;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  drawStill(context, still, COLUMNS, 0, 0, WIDTH, STILL_HEIGHT);

  context.textBaseline = "alphabetic";
  context.fillStyle = "#f6f1ea";
  context.font = '700 72px "Bricolage Grotesque Variable", sans-serif';
  context.fillText(`Guess the film #${number}`, 60, 790);
  context.textAlign = "right";
  context.fillStyle = "#f5b942";
  context.fillText(`${won ? guesses.length : "X"}/${MAX_GUESSES}`, 1140, 790);

  for (let i = 0; i < MAX_GUESSES; i++) {
    const hit = won && i === guesses.length - 1;
    context.fillStyle =
      i >= guesses.length ? COLORS.empty : hit ? COLORS.hit : COLORS.miss;
    context.beginPath();
    context.roundRect(60 + i * 84, 850, 68, 68, 12);
    context.fill();
  }
  context.fillStyle = "#b5aba0";
  context.font = '500 40px "Instrument Sans Variable", sans-serif';
  context.fillText("Done by Ten", 1140, 898);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No picture"))),
      "image/png"
    )
  );
};

export default makeResultPicture;
