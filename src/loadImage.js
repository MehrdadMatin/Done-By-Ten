// Loads an image so a canvas can read it, which needs CORS permission. TMDB only
// sends that when asked, so a copy the browser saved from an ordinary <img>
// won't do. The extra parameter keeps the two copies apart.
const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The picture didn't load."));
    image.src = `${src}?canvas`;
  });

export default loadImage;
