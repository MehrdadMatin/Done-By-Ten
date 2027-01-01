// Draws the image as blocks, `columns` wide. No columns means full detail.
const drawStill = (context, image, columns, x, y, width, height) => {
  if (!columns) {
    context.drawImage(image, x, y, width, height);
    return;
  }
  const rows = Math.round((columns * height) / width);
  const small = document.createElement("canvas");
  small.width = columns;
  small.height = rows;
  const smallContext = small.getContext("2d");
  smallContext.imageSmoothingQuality = "high";
  smallContext.drawImage(image, 0, 0, columns, rows);
  context.imageSmoothingEnabled = false;
  context.drawImage(small, x, y, width, height);
  context.imageSmoothingEnabled = true;
};

export default drawStill;
