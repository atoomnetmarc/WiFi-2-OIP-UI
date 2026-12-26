/*

Copyright 2024-2026 Marc Ketel
SPDX-License-Identifier: Apache-2.0

*/

#ifndef message_h
#define message_h

#include <stdint.h>

/**
 * Header with basic data about the message.
 *
 * After the header come length bytes of data.
 */
typedef struct __attribute__((packed)) {
    uint8_t id; // ID of the message that follows this header.
    uint8_t length;
} MessageHeader_t;

typedef union {
    MessageHeader_t messageHeader;
    uint8_t array[sizeof(MessageHeader_t)];
} MessageHeader_u;

/**
 * System information
 */
typedef struct __attribute__((packed)) {
    uint32_t buildTime;
} MessageSystemInformation_t;

typedef union {
    MessageSystemInformation_t messageSystemInformationData;
    uint8_t array[sizeof(MessageSystemInformation_t)];
} MessageSystemInformation_u;

/**
 * Set the state of all 40 LEDs and the LCD backlight
 */
#define MESSAGE_ID_LEDS 1

enum ledState {
    ledStateOff = 0,
    ledStateOn = 1,
    ledStateFadeOff = 2,
    ledStateFadeOn = 3,
    ledStateFadeSlowOff = 4,
    ledStateFadeSlowOn = 5,

    // When fully on, automatically fade off.
    ledStateFadeBlinkOn = 6,
    // When fully off, automatically fade on.
    ledStateFadeBlinkOff = 7,

    // When fully on, automatically fade off.
    ledStateFadeBlinkSlowOn = 8,
    // When fully off, automatically fade on.
    ledStateFadeBlinkSlowOff = 9,
};

typedef struct __attribute__((packed)) {
    uint8_t red[20];
    uint8_t green[20];
    uint8_t backlight;
} MessageLeds_t;

typedef union {
    MessageLeds_t messageLeds;
    uint8_t array[sizeof(MessageLeds_t)];
} MessageLeds_u;

/**
 * Reset the LCD
 */
#define MESSAGE_ID_LCD_RESET 2
// This message has no payload.

#endif