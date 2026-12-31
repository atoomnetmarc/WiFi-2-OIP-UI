// The parts around the ESP32-S2: the display and the ATmega48. Both are on the same SPI bus.
//
// The board talks to the emulator with the co-simulation messages of esp-emu
// (proto/esp_cosim.proto in the esp-emulator repository).

import protobuf from "./emulator/vendor/esp_cosim_pb.js";
import { unpackFrame } from "./emulator/cosim.js";

const { BusOp, EmulatorMessage, ProtoVersion } = protobuf.esp_cosim.v1;

// Same pins as Firmware/ESP32/include/config.h
const PIN = { sck: 7, mosi: 11, miso: 9, mcuCs: 12, lcdCs: 14, lcdRs: 4 };

const MILLISECOND_NS = 1e6;

const isHigh = (levels, pin) => Boolean((BigInt(levels.toString()) >> BigInt(pin)) & 1n);

export class Board {
  /**
   * @param {MessagePort} port channel to the emulator
   * @param {import("./nt7534.js").Nt7534} display
   * @param {import("./atmega48.js").Atmega48} mcu
   * @param {(reason: string) => void} onError called when the emulator refuses the board
   */
  constructor(port, display, mcu, onError) {
    this.port = port;
    this.display = display;
    this.mcu = mcu;
    this.onError = onError;
    this.milliseconds = 0;
    port.onmessage = (event) => this.receive(new Uint8Array(event.data));
    const bus = { clkPin: PIN.sck, mosiPin: PIN.mosi };
    this.send({
      register: {
        protoVersion: ProtoVersion.PROTO_VERSION_CURRENT,
        name: "display-board",
        claims: [
          { spi: { ...bus, csPin: PIN.lcdCs } },
          { spi: { ...bus, csPin: PIN.mcuCs, misoPin: PIN.miso } },
          { gpio: { watchPins: 1 << PIN.mcuCs } },
        ],
      },
    });
  }

  send(message) {
    const bytes = EmulatorMessage.encode(EmulatorMessage.create(message)).finish().slice();
    this.port.postMessage(bytes.buffer, [bytes.buffer]);
  }

  receive(frame) {
    const message = EmulatorMessage.decode(unpackFrame(frame).payload);
    if (message.busRequest) this.onSpi(message.busRequest);
    else if (message.gpioLevel?.pin === PIN.mcuCs) this.onMcuSelect(message.gpioLevel.level);
    else if (message.clockSync) this.onClock(Number(message.simTimeNs));
    else if (message.chipReset) this.milliseconds = 0; // Emulated time starts at zero again
    else if (message.registerAck && !message.registerAck.accepted) this.onError(message.registerAck.rejectReason);
  }

  onSpi({ correlationId, spi }) {
    let data = new Uint8Array(spi.rxLen);
    if (isHigh(spi.pinLevels, PIN.mcuCs)) this.display.transfer(spi.tx, isHigh(spi.pinLevels, PIN.lcdRs));
    else data = Uint8Array.from(spi.tx, (byte) => this.mcu.exchange(byte));
    if (spi.rxLen) this.send({ busReply: { correlationId, ack: true, data, op: BusOp.BUS_OP_SPI } });
  }

  onMcuSelect(level) {
    if (level) this.mcu.deselect();
    else this.mcu.select();
  }

  onClock(nowNs) {
    for (; this.milliseconds < Math.floor(nowNs / MILLISECOND_NS); this.milliseconds++) this.mcu.tick();
  }
}
