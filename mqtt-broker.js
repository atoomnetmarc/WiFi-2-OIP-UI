// A very small MQTT 3.1.1 broker for one client: the firmware. It supports QoS 0 only.
//
// The emulator hands the TCP connections of the firmware to the page as events, see
// docs/guides/BROWSER.md ("Browser NAT API") in the esp-emulator repository.

const MQTT_PORT = 1883;
const EVENT = { open: 1, data: 2, close: 3 };
const PACKET = { connect: 1, connack: 2, publish: 3, subscribe: 8, suback: 9, pingreq: 12, pingresp: 13 };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Text with its length in front, as MQTT sends it. */
function mqttString(text) {
  const bytes = encoder.encode(text);
  return [bytes.length >> 8, bytes.length & 0xff, ...bytes];
}

/** Reads the text at `at`. Returns the text and the position after it. */
function readString(bytes, at) {
  const end = at + 2 + ((bytes[at] << 8) | bytes[at + 1]);
  return [decoder.decode(bytes.subarray(at + 2, end)), end];
}

function packet(type, body) {
  const length = [];
  let rest = body.length;
  do {
    length.push((rest & 0x7f) | (rest > 0x7f ? 0x80 : 0));
    rest >>= 7;
  } while (rest);
  return Uint8Array.of(type << 4, ...length, ...body);
}

export class MqttBroker {
  /**
   * @param {import("./emulator/pkg/esp_emu.js").WasmEmulator} emulator
   * @param {(topic: string) => void} onSubscribe called when the firmware subscribes to a topic
   * @param {(topic: string, payload: string) => void} onPublish called when the firmware publishes a message
   */
  constructor(emulator, onSubscribe, onPublish) {
    this.emulator = emulator;
    this.onSubscribe = onSubscribe;
    this.onPublish = onPublish;
    this.connection = null;
    this.buffer = [];
    emulator.net_enable(true);
  }

  /** Sends a message to the firmware. */
  publish(topic, payload) {
    this.send(PACKET.publish, [...mqttString(topic), ...payload]);
  }

  send(type, body) {
    if (this.connection !== null) this.emulator.net_tcp_send(this.connection, packet(type, body));
  }

  /** Handles the network events of the emulator. */
  poll() {
    const events = this.emulator.net_event_drain();
    const view = new DataView(events.buffer, events.byteOffset, events.byteLength);
    for (let at = 0; at < events.length;) {
      const end = at + 4 + view.getUint32(at, true);
      const type = events[at + 4];
      if (type === EVENT.open) this.onOpen(view.getUint32(at + 5, true), view.getUint16(at + 13, true));
      else if (type === EVENT.data) this.onData(view.getUint32(at + 5, true), events.subarray(at + 9, end));
      else if (type === EVENT.close) this.onClose(view.getUint32(at + 5, true));
      at = end;
    }
  }

  onOpen(id, port) {
    this.emulator.net_tcp_opened(id, port === MQTT_PORT);
    if (port !== MQTT_PORT) return;
    this.connection = id;
    this.buffer = [];
  }

  onClose(id) {
    if (id !== this.connection) return;
    this.connection = null;
    this.emulator.net_tcp_close(id, false);
  }

  onData(id, bytes) {
    if (id !== this.connection) return;
    this.buffer.push(...bytes);
    while (this.readPacket());
  }

  /** Handles the first packet in the buffer. Returns false when the packet is not complete. */
  readPacket() {
    let length = 0;
    let at = 1;
    do {
      if (at >= this.buffer.length) return false;
      length |= (this.buffer[at] & 0x7f) << (7 * (at - 1));
    } while (this.buffer[at++] & 0x80);
    if (this.buffer.length < at + length) return false;
    const [type, ...body] = [this.buffer[0] >> 4, ...this.buffer.slice(at, at + length)];
    this.buffer.splice(0, at + length);
    this.onPacket(type, Uint8Array.from(body));
    return true;
  }

  onPacket(type, body) {
    if (type === PACKET.connect) this.send(PACKET.connack, [0, 0]);
    else if (type === PACKET.pingreq) this.send(PACKET.pingresp, []);
    else if (type === PACKET.subscribe) {
      this.send(PACKET.suback, [body[0], body[1], 0]);
      this.onSubscribe(readString(body, 2)[0]);
    } else if (type === PACKET.publish) {
      const [topic, end] = readString(body, 0);
      this.onPublish(topic, decoder.decode(body.subarray(end)));
    }
  }
}
