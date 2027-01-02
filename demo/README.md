# WiFi-2-OIP-UI browser demo

This demo runs the ESP32-S2 firmware on an emulated chip in the browser. The page shows the display board with the live LCD and LEDs, the MQTT messages and the serial console. The visitor sends text, an example picture or their own picture to the display. The visitor installs nothing.

`www/demo.css` gives the page the look of [DevicePortal](https://github.com/atoomnetmarc/DevicePortal).

# Build and run

You need PlatformIO and curl. Python 3 serves the site.

```
./build.sh
python3 -m http.server -d dist
```

Open <http://localhost:8000>. The folder `dist` is a static site, so any web server can host it.

PlatformIO needs the file `Firmware/ESP32/local_env.ini`. If it does not exist, `build.sh` makes it from the example file. The demo does not use its values.

# How it works

| File | Purpose |
| ---- | ------- |
| `build.sh` | Builds the firmware, downloads the emulator and puts the site in `dist` |
| `www/main.js` | Connects the page and the emulator |
| `www/emulator-worker.js` | Runs the emulator in a web worker |
| `www/board.js` | Virtual display board: connects the LCD and the ATmega48 to the SPI bus |
| `www/nt7534.js` | Decodes the display commands and pixels |
| `www/atmega48.js` | Does the same as the firmware in `Firmware/MCU`: drives the LEDs and the backlight |
| `www/mqtt-broker.js` | Very small MQTT broker for the firmware |
| `www/bitmap.js` | Makes a bitmap for the display from text or a picture |
| `www/device.js` | Draws the LCD and the LEDs on the photo of the device |
| `www/images/example.png` | The example picture |
| `www/settings-store.js` | Keeps the settings in the browser |

The emulator is [esp-emu](https://github.com/espressif/esp-emulator) by Espressif (Apache-2.0). The PlatformIO environment `demo` has its own WiFi and MQTT settings and uses UART0 for the console. The source code of the firmware is the same as for the real device.

The ATmega48 is simulated in JavaScript. It reports the build time that the ESP32-S2 firmware expects, so the ESP32-S2 does not flash it. When you change `Firmware/MCU`, build that project first. `build.sh` builds it only when `Firmware/MCU/include/node_firmware.h` does not exist.

The firmware sends a fixed test pattern to the LEDs each second. On the page, the left column has the red LEDs and the right column has the green LEDs, with the first LED at the top. This order is an assumption.

The page sends each text and picture as a bitmap to the MQTT topic `lcd/<mac>/bitmap`.

The browser keeps the settings partition (NVS) of the firmware in `localStorage`, so settings survive a page reload. The button "Reset the demo" restores the settings.

The emulated WiFi network has no internet access.
