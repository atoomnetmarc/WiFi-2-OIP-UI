#!/bin/sh
# Build the browser demo in demo/dist. Set PIO to use another PlatformIO command.
set -eu

EMULATOR_VERSION=1.7.0
EMULATOR_SHA256=de48ea776db8b91761fbb6391e6da060d19b20170d7da05eba759cfac81702b1

cd "$(dirname "$0")"
mkdir -p build
build=$PWD/build
pio=${PIO:-pio}

# Firmware. The firmware of the ESP32-S2 contains the firmware of the ATmega48.
mcu=../Firmware/MCU
[ -f $mcu/include/node_firmware.h ] || PLATFORMIO_BUILD_DIR="$build/pio-mcu" "$pio" run -d $mcu
esp32=../Firmware/ESP32
[ -f $esp32/local_env.ini ] || cp $esp32/local_env-example.ini $esp32/local_env.ini # PlatformIO needs it, the demo does not use it
PLATFORMIO_BUILD_DIR="$build/pio" "$pio" run -d $esp32 -e demo

# Emulator
archive=build/esp-emu-$EMULATOR_VERSION-wasm.tar.gz
[ -f "$archive" ] || curl -fsSL -o "$archive" \
  "https://github.com/espressif/esp-emulator/releases/download/v$EMULATOR_VERSION/$(basename "$archive")"
echo "$EMULATOR_SHA256  $archive" | sha256sum -c -
tar xzf "$archive" -C build

# Site
rm -rf dist
cp -r www dist
mkdir dist/emulator
emulator=build/esp-emu-$EMULATOR_VERSION-wasm/www
cp -r "$emulator/pkg" "$emulator/vendor" "$emulator/cosim.js" dist/emulator/
rm dist/emulator/pkg/.gitignore
sed -n 's/^#define NODE_FIRMWARE_BUILD_TIME \([0-9]*\)UL$/\1/p' $mcu/include/node_firmware_build_time.h > dist/mcu-build-time.txt

# Flash image: the offsets come from the ESP32-S2 and the partition table
image=dist/firmware.bin
head -c 65536 /dev/zero | tr '\0' '\377' > $image
put() { dd if="build/pio/demo/$1" of=$image bs=4096 seek=$(($2 / 4096)) conv=notrunc status=none; }
put bootloader.bin 0x1000
put partitions.bin 0x8000
put firmware.bin 0x10000

echo "Done. Start the demo with: python3 -m http.server -d demo/dist"
