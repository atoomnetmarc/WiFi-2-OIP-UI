// NT7534 display controller: decodes the SPI commands and pixels of the firmware.
//
// The display is mounted for the scan directions that the firmware selects, so
// the commands for the scan directions need no handling here.

export const WIDTH = 128;
export const HEIGHT = 64;

const RAM_WIDTH = 132;
const PAGES = HEIGHT / 8;

const CONTRAST = 0x81;
const ALL_PIXELS = 0xa4; // Bit 0: turn on all pixels
const INVERT = 0xa6; // Bit 0: invert the pixels
const POWER = 0xae; // Bit 0: turn on the display
const PAGE = 0xb0;
const BOOSTER = 0xf8;

export class Nt7534 {
  constructor() {
    this.ram = new Uint8Array(RAM_WIDTH * PAGES);
    this.page = 0;
    this.column = 0;
    this.on = false;
    this.inverted = false;
    this.allPixels = false;
    this.skipArgument = false;
    this.changed = true;
  }

  /** Handle the bytes of one SPI transfer. `isData` is the level of the RS pin. */
  transfer(bytes, isData) {
    for (const byte of bytes) {
      if (isData) this.write(byte);
      else this.command(byte);
    }
    this.changed = true;
  }

  write(byte) {
    if (this.column < RAM_WIDTH && this.page < PAGES) this.ram[this.page * RAM_WIDTH + this.column] = byte;
    this.column++;
  }

  command(byte) {
    if (this.skipArgument) this.skipArgument = false;
    else if (byte === CONTRAST || byte === BOOSTER) this.skipArgument = true;
    else if (byte < 0x10) this.column = (this.column & 0xf0) | byte;
    else if (byte < 0x20) this.column = (this.column & 0x0f) | ((byte & 0x0f) << 4);
    else if ((byte & 0xf0) === PAGE) this.page = byte & 0x0f;
    else if ((byte & 0xfe) === ALL_PIXELS) this.allPixels = Boolean(byte & 1);
    else if ((byte & 0xfe) === INVERT) this.inverted = Boolean(byte & 1);
    else if ((byte & 0xfe) === POWER) this.on = Boolean(byte & 1);
  }

  /** One byte per pixel, 1 is dark, row by row from the top left. */
  pixels() {
    const pixels = new Uint8Array(WIDTH * HEIGHT);
    if (!this.on) return pixels;
    for (let i = 0; i < pixels.length; i++) {
      const y = Math.floor(i / WIDTH);
      const bit = (this.ram[(y >> 3) * RAM_WIDTH + (i % WIDTH)] >> (y & 7)) & 1;
      pixels[i] = this.allPixels ? 1 : bit ^ this.inverted;
    }
    return pixels;
  }
}
