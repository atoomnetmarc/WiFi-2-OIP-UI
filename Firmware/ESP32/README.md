# WiFi-2-OIP-UI ESP32

This proof of concept connects to WiFi and then to an MQTT broker. It publishes some device information to the broker. It shows its hostname on the display.

It subscribes to these topics, where `<mac>` is the WiFi MAC address in lowercase without colons:

- `lcd/<mac>/bitmap`: shows the payload on the display. The payload is a raw 128x64 XBM bitmap of exactly 1024 bytes. The firmware ignores a payload of another size.
- `lcd/<mac>/command`: parses the payload as JSON. The firmware does nothing with the result.

## Configuration

1.  Copy `local_env-example.ini` to `local_env.ini`.
2.  Edit `local_env.ini` and fill in your WiFi credentials, MQTT configuration, NTP server and OTA password.

The firmware stores these values in flash at the first boot. After that, the stored values take precedence over the values in `local_env.ini`. To store the values of newly flashed firmware, send `factoryreset confirm` over serial (115200 baud). This erases the whole stored configuration and reboots. You can also change the hostname, WiFi, MQTT, NTP and OTA settings with serial commands. Send `help` for a list. Put double quotes around a value with spaces, for example `wifi set 0 "My network" "my password"`.

## Build

Build the `Firmware/MCU` project first. That build generates `node_firmware.h` and `node_firmware_build_time.h`, which this firmware includes. Then build this project.
