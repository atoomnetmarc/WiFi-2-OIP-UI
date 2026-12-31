// The ATmega48 on the display board. It drives the LEDs and the backlight.
//
// This does the same as Firmware/MCU/src/main.c. The names and numbers of the
// instructions and LED states come from Firmware/Shared.

const INSTRUCTION_SYSTEMINFO_READ = 0x01;
const INSTRUCTION_MESSAGE_WRITE = 0x11;
const MESSAGE_ID_LEDS = 1;
const HEADER_LENGTH = 3; // Instruction, message ID and length

const LED_COUNT = 41; // 20 red, 20 green and the backlight
const BACKLIGHT = 40;
export const LED_PWM_MAX = 100;

const STATE = {
  off: 0,
  on: 1,
  fadeOff: 2,
  fadeOn: 3,
  fadeSlowOff: 4,
  fadeSlowOn: 5,
  fadeBlinkOn: 6,
  fadeBlinkOff: 7,
  fadeBlinkSlowOn: 8,
  fadeBlinkSlowOff: 9,
};

// Milliseconds between two steps of a fade
const FAST_STEP_MS = 500 / LED_PWM_MAX;
const SLOW_STEP_MS = 5000 / LED_PWM_MAX;

export class Atmega48 {
  /** @param {number} buildTime the firmware of the ESP32-S2 flashes the ATmega48 when this differs */
  constructor(buildTime) {
    this.buildTime = Uint8Array.of(buildTime, buildTime >> 8, buildTime >> 16, buildTime >> 24);
    this.states = new Uint8Array(LED_COUNT);
    this.states[BACKLIGHT] = STATE.fadeOn;
    this.pwm = new Uint8Array(LED_COUNT);
    this.milliseconds = 0;
    this.received = [];
    this.reply = [];
  }

  /** Handles the falling edge of the chip select. */
  select() {
    this.received = [];
  }

  /** Handles one SPI byte. Returns the byte that goes back at the same time. */
  exchange(byte) {
    const answer = this.reply.shift() ?? 0xff;
    if (!this.received.length && byte === INSTRUCTION_SYSTEMINFO_READ) this.reply = [...this.buildTime];
    this.received.push(byte);
    return answer;
  }

  /** Handles the rising edge of the chip select. */
  deselect() {
    this.reply = [];
    const [instruction, messageId] = this.received;
    if (instruction === INSTRUCTION_MESSAGE_WRITE && messageId === MESSAGE_ID_LEDS) {
      this.states.set(this.received.slice(HEADER_LENGTH, HEADER_LENGTH + LED_COUNT));
    }
  }

  /** Handles one millisecond. */
  tick() {
    this.milliseconds++;
    if (this.milliseconds % FAST_STEP_MS === 0) this.states.forEach((state, i) => this.fastStep(state, i));
    if (this.milliseconds % SLOW_STEP_MS === 0) this.states.forEach((state, i) => this.slowStep(state, i));
  }

  fastStep(state, i) {
    if (state === STATE.off) this.pwm[i] = 0;
    else if (state === STATE.on) this.pwm[i] = LED_PWM_MAX;
    else if (state === STATE.fadeOff) this.down(i);
    else if (state === STATE.fadeOn) this.up(i);
    else if (state === STATE.fadeBlinkOn) this.up(i, STATE.fadeBlinkOff);
    else if (state === STATE.fadeBlinkOff) this.down(i, STATE.fadeBlinkOn);
  }

  slowStep(state, i) {
    if (state === STATE.fadeSlowOff) this.down(i);
    else if (state === STATE.fadeSlowOn) this.up(i);
    else if (state === STATE.fadeBlinkSlowOn) this.up(i, STATE.fadeBlinkSlowOff);
    else if (state === STATE.fadeBlinkSlowOff) this.down(i, STATE.fadeBlinkSlowOn);
  }

  /** One step brighter. At full brightness, change to the state `next`. */
  up(i, next = this.states[i]) {
    if (this.pwm[i] < LED_PWM_MAX) this.pwm[i]++;
    else this.states[i] = next;
  }

  /** One step darker. When the LED is off, change to the state `next`. */
  down(i, next = this.states[i]) {
    if (this.pwm[i] > 0) this.pwm[i]--;
    else this.states[i] = next;
  }
}
