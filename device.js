// Draws the device on a canvas: a photo with the live display and LEDs on top.

import { LED_PWM_MAX } from "./atmega48.js";
import { HEIGHT, WIDTH } from "./nt7534.js";

const PHOTO = "images/device.webp";

// Positions in the photo
const GLASS = { x: 566, y: 65, width: 510, height: 266 };
const PIXEL = 3.8;
const PIXELS = { x: GLASS.x + (GLASS.width - WIDTH * PIXEL) / 2, y: GLASS.y + (GLASS.height - HEIGHT * PIXEL) / 2 };
const LEDS = [
  { x: 167, color: "255 30 15", core: "#ffb8a0" },
  { x: 212.5, color: "90 255 40", core: "#eaffc0" },
];
const LEDS_PER_COLOR = 20;
const LEDS_TOP = 320;
const LED_PITCH = 23.25;
const LED_SIZE = { width: 22, height: 13 };
const GLOW_RADIUS = 44;

/** The light of one LED at full brightness. */
function drawGlow({ color, core }) {
  const glow = new OffscreenCanvas(2 * GLOW_RADIUS, 2 * GLOW_RADIUS);
  const context = glow.getContext("2d");
  const light = context.createRadialGradient(GLOW_RADIUS, GLOW_RADIUS, 0, GLOW_RADIUS, GLOW_RADIUS, GLOW_RADIUS);
  light.addColorStop(0.25, `rgb(${color} / 0.95)`);
  light.addColorStop(0.5, `rgb(${color} / 0.45)`);
  light.addColorStop(1, `rgb(${color} / 0)`);
  context.fillStyle = light;
  context.fillRect(0, 0, glow.width, glow.height);
  context.filter = "blur(2px)";
  context.fillStyle = core;
  context.fillRect(
    GLOW_RADIUS - LED_SIZE.width / 2, GLOW_RADIUS - LED_SIZE.height / 2, LED_SIZE.width, LED_SIZE.height);
  return glow;
}

export class Device {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.context = canvas.getContext("2d");
    this.glows = LEDS.map(drawGlow);
    this.screen = new OffscreenCanvas(canvas.width, canvas.height);
    this.leds = new Uint8Array(2 * LEDS_PER_COLOR + 1);
  }

  async load() {
    this.photo = new Image();
    this.photo.src = PHOTO;
    await this.photo.decode();
    this.draw();
  }

  /** @param {Uint8Array} pixels one byte per pixel, 1 is dark, row by row from the top left */
  showScreen(pixels) {
    const context = this.screen.getContext("2d");
    context.clearRect(0, 0, this.screen.width, this.screen.height);
    context.fillStyle = "#1c2a1a";
    pixels.forEach((dark, i) => {
      if (!dark) return;
      const x = PIXELS.x + (i % WIDTH) * PIXEL;
      const y = PIXELS.y + Math.floor(i / WIDTH) * PIXEL;
      context.fillRect(x, y, PIXEL - 0.3, PIXEL - 0.3);
    });
    this.draw();
  }

  /** @param {Uint8Array} leds brightness of the 20 red LEDs, the 20 green LEDs and the backlight */
  showLeds(leds) {
    this.leds = leds;
    this.draw();
  }

  draw() {
    const { context } = this;
    const { canvas } = context;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(this.photo, 0, 0);
    this.drawBacklight(this.leds.at(-1) / LED_PWM_MAX);
    context.globalAlpha = 0.25; // The shadow of the pixels on the back of the display
    context.drawImage(this.screen, 2, 2);
    context.globalAlpha = 0.92;
    context.drawImage(this.screen, 0, 0);

    for (let i = 0; i < 2 * LEDS_PER_COLOR; i++) {
      const column = Math.floor(i / LEDS_PER_COLOR);
      const y = LEDS_TOP + (i % LEDS_PER_COLOR) * LED_PITCH;
      context.globalAlpha = Math.sqrt(this.leds[i] / LED_PWM_MAX); // The eye is more sensitive to weak light
      context.drawImage(this.glows[column], LEDS[column].x - GLOW_RADIUS, y - GLOW_RADIUS);
    }
    context.globalAlpha = 1;
  }

  drawBacklight(brightness) {
    const { context } = this;
    const { x, y, width, height } = GLASS;
    const light = context.createLinearGradient(x, y, x + width, y + height);
    light.addColorStop(0, "#a9cf2f");
    light.addColorStop(0.5, "#bfe03c");
    light.addColorStop(1, "#a4c92b");
    context.save();
    context.globalAlpha = 0.93 * brightness;
    context.fillStyle = light;
    context.shadowColor = "#b7dc38";
    context.shadowBlur = 24;
    context.fillRect(x, y, width, height);
    context.restore();
  }
}
