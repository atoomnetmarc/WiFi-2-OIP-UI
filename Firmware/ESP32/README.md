# WiFi-2-OIP-UI ESP32

This proof of concept connects to WiFi and then to an MQTT broker. It publishes some device information to the broker. It also subscribes to the `clockall/solartime` topic and shows the payload on a small display.

## Configuration

1.  Copy `include/config-example.h` to `include/config.h`.
2.  Edit `include/config.h` and fill in your WiFi credentials and MQTT configuration.
