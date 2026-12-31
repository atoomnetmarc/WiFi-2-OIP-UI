// Makes the bitmaps that the firmware shows: 128x64 pixels, 1024 bytes in the XBM format.

import { HEIGHT, WIDTH } from "./nt7534.js";

const MAX_FONT_SIZE = 40;
const MIN_FONT_SIZE = 9;

/** A white canvas with the size of the display. */
function newPage() {
  const context = new OffscreenCanvas(WIDTH, HEIGHT).getContext("2d", { willReadFrequently: true });
  context.fillStyle = "white";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "black";
  return context;
}

/** Grey values from 0 (black) to 255 (white). */
function greyValues(context) {
  const { data } = context.getImageData(0, 0, WIDTH, HEIGHT);
  return Float32Array.from({ length: WIDTH * HEIGHT }, (_, i) =>
    0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]);
}

/** Packs the pixels for which `isBlack(i)` is true. */
function toXbm(isBlack) {
  const xbm = new Uint8Array((WIDTH * HEIGHT) / 8);
  for (let i = 0; i < WIDTH * HEIGHT; i++) if (isBlack(i)) xbm[i >> 3] |= 1 << (i & 7);
  return xbm;
}

function wrap(context, text) {
  const lines = [];
  for (const word of text.trim().split(/\s+/)) {
    const longer = `${lines.at(-1)} ${word}`;
    if (lines.length && context.measureText(longer).width <= WIDTH) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** The text in the middle of the display, as large as possible. */
export function textBitmap(text) {
  const context = newPage();
  context.textAlign = "center";
  context.textBaseline = "middle";
  let lines;
  let size = MAX_FONT_SIZE + 1;
  do {
    size--;
    context.font = `bold ${size}px sans-serif`;
    lines = wrap(context, text);
  } while (size > MIN_FONT_SIZE
    && (lines.length * size > HEIGHT || lines.some((line) => context.measureText(line).width > WIDTH)));
  lines.forEach((line, i) => context.fillText(line, WIDTH / 2, HEIGHT / 2 + (i - (lines.length - 1) / 2) * size));
  const grey = greyValues(context);
  return toXbm((i) => grey[i] < 128);
}

/** The picture in the middle of the display, with Floyd-Steinberg dithering. */
export function pictureBitmap(picture) {
  const context = newPage();
  const scale = Math.min(WIDTH / picture.width, HEIGHT / picture.height);
  const width = picture.width * scale;
  const height = picture.height * scale;
  context.imageSmoothingQuality = "high";
  context.drawImage(picture, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);

  const grey = greyValues(context);
  return toXbm((i) => {
    const black = grey[i] < 128;
    const error = (grey[i] - (black ? 0 : 255)) / 16;
    const x = i % WIDTH;
    if (x < WIDTH - 1) grey[i + 1] += 7 * error;
    if (x > 0) grey[i + WIDTH - 1] += 3 * error;
    grey[i + WIDTH] += 5 * error;
    if (x < WIDTH - 1) grey[i + WIDTH + 1] += error;
    return black;
  });
}
