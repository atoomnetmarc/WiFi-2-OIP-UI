![](WiFi-2-OIP-UI.jpg)

# Status

Unfinished. Untested.

# What?

This is a **WiFi-connected display with LEDs** that gives new life to a reclaimed display board from an obsolete [Octalarm-IP](https://www.adesys.nl/en/product-octalarm-ip-adesys2).

The project consists of:

- A custom PCB that hosts an **ESP32-S2** microcontroller with WiFi connectivity
- A **128x64 LCD display** (Crystal Clear Technology G64128S18YBW00 with NT7534 controller)
- **20 red and 20 green LEDs** for status indication
- **Backlight control** for the LCD

The ESP32-S2 controls the display and LEDs via SPI.

# BOM

See: [Kicad/bom/ibom.html](Kicad/bom/ibom.html)

## BOM remarks

U1 is a 5V buck converter with a TO-220 footprint. It must be able to supply 5V at 1A and accept an input voltage greater than 12V.

For J201, use 2 pieces of 1x05 2.54mm pp low profile (7.5mm) pin header instead of a Micro-MaTch connector.

You need 2cm of red wire to connect TP203.

The ESP32-S2 normally comes with 2 pieces of 2x08 2.54mm pin headers. Discard them and order 4 pieces of 1x08 2.54mm pp low profile (7.5mm) pin headers.

J2 Phoenix contact 1803277+1851999 can also be 1803277+1803578.

# Soldering and assembly instructions

## Prepare the ESP32-S2

Solder the pin headers on the ESP32-S2. Use some old IDC connectors to align the headers perfectly, like this:

![](esp32-s2-idc.jpg)

## Solder and test the power supply

1. Solder F1 and D1.
2. Solder U1 (the buck converter) lying flat, so that both PCBs are on the same plane.
3. Cut the pins of U1 (6 cuts) flush with the PCB.
4. Solder J2, C1 and C2.
5. Cut the pins of J2 flush with the PCB.
6. Solder one end of the red wire to TP203 on the bottom.

The right side of the PCB now looks like this:

![](WiFi-2-OIP-UI-flat-U1.jpg)

Test the power supply:

1. Set your lab power supply to 12V CV (constant voltage), 0.25A CC (constant current).
2. Connect 12V to J2. The current must be less than 10mA.
3. Measure the voltage between TP203 and ground. It must be 5V.
4. Disconnect the power supply.

Continue only if the test passes.

## Solder and test the ESP32-S2

1. If you do not use low profile pin headers, cut the pins so that they are flush with the PCB. This works best before soldering.
2. Solder A1 (the ESP32-S2 module).
3. Connect the power supply again. The current is about 10mA if the ESP32-S2 is new and empty, or about 40mA if it is flashed with firmware.
4. Disconnect the power supply.

## Connect the display board

1. Desolder the J201 MicroMatch 1.27mm socket from the display board.
2. Gently clean the PCB and the ESP32-S2 if you want.
3. Connect this PCB to the back of the display board. Put 2 pieces of low profile 1x5 2.54mm pin headers in the J201 footprints of both PCBs. Do not solder these headers yet. The J202 holes on both PCBs should almost align.
4. Solder a 1x02 2.54mm pin header on J202 of both PCBs to keep the PCBs separated.
5. Solder the J201 pin headers.
6. Solder the red wire onto the TP203 pad of the display board.
7. Connect the power supply again. The current is about 20mA, or 50mA if the ESP32-S2 is flashed.
8. Disconnect the power supply.

Make sure that none of the pins (ESP32-S2, U1, J2) of this PCB touch the display board:

![](WiFi-2-OIP-UI-side.jpg)

# Firmware

You only flash the ESP32-S2. Its firmware contains the firmware for the ATmega48 MCU on the display board, and the ESP32-S2 flashes that MCU for you.

# 3D-printed stand

You can 3D-print [a stand](3d/WiFi-2-OIP-UI%20stand.stl) for this contraption.

![](3d/WiFi-2-OIP-UI%20stand%20printed.jpg)

# Demo

Try WiFi-2-OIP-UI in your browser: <https://atoomnetmarc.github.io/WiFi-2-OIP-UI/>

The [browser demo](demo/README.md) runs the firmware of the ESP32-S2 on an emulated chip.

# Display board

## Pinout J201

| #   | name          | remarks    | ESP32 pin |
| --- | ------------- | ---------- | --------- |
| 1   | GND           |            |
| 2   | V+            | unused     |
| 3   | MCU reset     |            | IO5       |
| 4   | MCU interrupt | active low | IO1       |
| 5   | LCD RS        |            | IO4       |
| 6   | SPI clock     |            | IO7       |
| 7   | SPI MISO      |            | IO9       |
| 8   | SPI MOSI      |            | IO11      |
| 9   | SPI SS LCD    | active low | IO14      |
| 10  | SPI SS MCU    | active low | IO12      |

## LCD

The LCD is a 128x64 Crystal Clear Technology [G64128S18YBW00](https://www.arrow.com/en/products/g64128s18ybw00/crystal-clear-technology-sdn-bhd). It contains a [Novatek NT7534](https://www.crystalfontz.com/controllers/Novatek/NT7534/) controller.

The LCD works with [U8g2](https://github.com/olikraus/u8g2) and U8G2_ST7565_ERC12864_ALT.

## MCU

The MCU is a TQFP-32 [Atmega48](https://www.microchip.com/en-us/product/atmega48) that drives the 20 red and 20 green LEDs and the backlight of the LCD.

## Testpoints

| #     | name          | remarks  |
| ----- | ------------- | -------- |
| TP201 | MCU PD1       | not used |
| TP202 | V+            | not used |
| TP203 | 5V            |
| TP204 | 3.3V          |
| TP205 | MCU PC5, PC6  | not used |
| TP206 | SPI clock     |
| TP207 | SPI MISO      |
| TP208 | SPI MOSI      |
| TP209 | MCU SS        |
| TP210 | MCU reset     |
| TP211 | MCU interrupt |
| TP212 | 5V            |
| TP213 | GND           |
| TP214 | 3.3V          |
| TP301 |               | not used |
| TP302 |               | not used |
| TP303 |               | not used |
| TP304 |               | not used |
| TP305 |               | not used |
| TP306 |               | not used |
| TP307 |               | not used |
| TP308 |               | not used |
| TP309 |               | not used |
| TP310 |               | not used |
| TP402 | LCD reset     |
| TP404 | LCD SS        |
| TP405 | LCD RS        |
| TP501 |               | not used |
| TP502 |               | not used |
| TP503 | MCU ADC7      | not used |
| TP504 | MCU PB1       | not used |
| TP506 |               | not used |
| TP507 |               | not used |
| TP508 |               | not used |

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
