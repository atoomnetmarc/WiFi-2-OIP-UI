// Demo page: runs the emulated ESP32-S2 and shows the device, the MQTT messages and the serial console.

import { pictureBitmap, textBitmap } from "./bitmap.js";
import { Device } from "./device.js";
import { clearSettings, loadSettings, saveSettings } from "./settings-store.js";

const CONSOLE_LINES = 500;

const statusElement = document.getElementById("status");
const sendButtons = document.getElementById("send");
const textForm = document.getElementById("text-form");
const textInput = document.getElementById("text");
const exampleButton = document.getElementById("example-button");
const pictureButton = document.getElementById("picture-button");
const pictureInput = document.getElementById("picture");
const messagesElement = document.getElementById("messages");
const consoleElement = document.getElementById("console");
const commandForm = document.getElementById("command-form");
const commandInput = document.getElementById("command");
const resetButton = document.getElementById("reset");

function showError(text) {
  statusElement.textContent = `The demo stopped: ${text}`;
  statusElement.className = "error";
}

function append(element, text) {
  element.textContent = (element.textContent + text).split("\n").slice(-CONSOLE_LINES).join("\n");
  element.scrollTop = element.scrollHeight;
}

async function load(file) {
  const response = await fetch(file);
  if (!response.ok) throw new Error(`cannot load ${file} (HTTP ${response.status})`);
  return response;
}

async function start() {
  const device = new Device(document.getElementById("device"));
  await device.load();
  const firmware = await (await load("firmware.bin")).arrayBuffer();
  const mcuBuildTime = Number(await (await load("mcu-build-time.txt")).text());
  const example = await (await load("images/example.png")).blob();

  const worker = new Worker("emulator-worker.js", { type: "module" });
  worker.onmessage = ({ data }) => {
    if (data.error) showError(data.error);
    else if (data.leds) device.showLeds(data.leds);
    else if (data.screen) device.showScreen(data.screen);
    else if (data.nvs) saveSettings(data.nvs);
    else if (data.message) append(messagesElement, `${data.message.topic} ${data.message.payload}\n`);
    else if (data.ready) {
      statusElement.textContent = "Running";
      sendButtons.disabled = false;
    } else append(consoleElement, data.output);
  };
  worker.onerror = (event) => showError(event.message);
  worker.postMessage({ firmware, mcuBuildTime, nvs: loadSettings() }, [firmware]);

  textForm.onsubmit = (event) => {
    event.preventDefault();
    worker.postMessage({ bitmap: textBitmap(textInput.value) });
  };
  const showPicture = async (file) => worker.postMessage({ bitmap: pictureBitmap(await createImageBitmap(file)) });
  exampleButton.onclick = () => showPicture(example);
  pictureButton.onclick = () => pictureInput.click();
  pictureInput.onchange = async () => {
    const [file] = pictureInput.files;
    if (!file) return;
    try {
      await showPicture(file);
    } catch {
      statusElement.textContent = "Your browser cannot read this picture";
    }
    pictureInput.value = ""; // So that the same file works again
  };
  commandForm.onsubmit = (event) => {
    event.preventDefault();
    worker.postMessage({ input: `${commandInput.value}\r` });
    commandInput.value = "";
  };
  resetButton.onclick = () => {
    worker.terminate(); // So that it does not save the settings again
    clearSettings();
    location.reload();
  };
  statusElement.textContent = "Starting...";
}

start().catch((error) => showError(error.message));
