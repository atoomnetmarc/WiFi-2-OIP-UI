// Runs the ESP32-S2 emulator, the virtual board and the MQTT broker, so that the page stays responsive.
//
// Receives { firmware: ArrayBuffer, mcuBuildTime: number, nvs: Uint8Array | null } once,
// then { input: string } for serial input and { bitmap: Uint8Array } for the display.
// Posts { output: string } for serial output, { leds: Uint8Array } and { screen: Uint8Array } for the device,
// { message: { topic: string, payload: string } } for an MQTT message of the firmware,
// { ready: true } when the firmware waits for bitmaps, { nvs: Uint8Array } when the settings change
// and { error: string } when the emulator stops.

import init, { WasmEmulator } from "./emulator/pkg/esp_emu.js";
import { CosimPump } from "./emulator/cosim.js";
import { Atmega48 } from "./atmega48.js";
import { Board } from "./board.js";
import { MqttBroker } from "./mqtt-broker.js";
import { Nt7534 } from "./nt7534.js";

// Same network as the environment "demo" in Firmware/ESP32/platformio.ini
const WIFI_SSID = "WiFi-2-OIP-UI-demo";
const CLOCK_INTERVAL_US = 10000;
const BATCH_INSTRUCTIONS = 20000;
const FRAME_INTERVAL_MS = 40;

// From the partition table
const NVS_OFFSET = 0x9000;
const NVS_SIZE = 0x5000;
const NVS_CHECK_INTERVAL_MS = 1000;

let emulator;
let broker;
let bitmapTopic;

const postError = (error) => postMessage({ error: String(error?.message ?? error) });

const readNvs = () => emulator.flash_state().slice(NVS_OFFSET, NVS_OFFSET + NVS_SIZE);

/** Returns a function that runs `task`, at most once per interval. */
function throttled(intervalMs, task) {
  let next = 0;
  return () => {
    if (performance.now() < next) return;
    next = performance.now() + intervalMs;
    task();
  };
}

/** Returns a function that posts the settings when they differ from the last time. */
function nvsWatcher() {
  let last = readNvs();
  return throttled(NVS_CHECK_INTERVAL_MS, () => {
    const nvs = readNvs();
    if (nvs.every((byte, i) => byte === last[i])) return;
    last = nvs;
    postMessage({ nvs });
  });
}

function onSubscribe(topic) {
  if (!topic.endsWith("/bitmap")) return;
  bitmapTopic = topic;
  postMessage({ ready: true });
}

async function run({ firmware, mcuBuildTime, nvs }) {
  await init();
  const flash = new Uint8Array(firmware);
  if (nvs) flash.set(nvs, NVS_OFFSET);

  const machine = new WasmEmulator("esp32s2");
  machine.load_default_rom();
  machine.set_wifi_config(WIFI_SSID, "");
  machine.load_firmware(flash);
  emulator = machine;
  broker = new MqttBroker(emulator, onSubscribe, (topic, payload) => postMessage({ message: { topic, payload } }));

  const channel = new MessageChannel();
  const display = new Nt7534();
  const mcu = new Atmega48(mcuBuildTime);
  new Board(channel.port1, display, mcu, postError);
  const pump = new CosimPump(emulator, { board: channel.port2 }, CLOCK_INTERVAL_US);
  if (!(await pump.waitForDevice())) throw new Error("The virtual board does not respond");

  const postFrame = throttled(FRAME_INTERVAL_MS, () => {
    postMessage({ leds: mcu.pwm });
    if (!display.changed) return;
    display.changed = false;
    postMessage({ screen: display.pixels() });
  });
  const watchNvs = nvsWatcher();
  const onBatch = () => {
    broker.poll();
    postFrame();
    watchNvs();
  };
  pump.start((output) => postMessage({ output }), postError, { onBatch, batchInstructions: BATCH_INSTRUCTIONS });
}

onmessage = ({ data }) => {
  if (data.firmware) run(data).catch(postError);
  else if (data.bitmap) broker.publish(bitmapTopic, data.bitmap);
  else emulator?.uart_input(new TextEncoder().encode(data.input));
};
