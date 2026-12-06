/*
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 */

#pragma once

#include <Arduino.h>

#include <ConfigStore.h>
#include <esp32/PreferencesStorage.h>

class AppConfig {
public:
    AppConfig();

    bool begin();

    const char *hostname() const;
    const char *ntpServer() const;
    const char *otaPassword() const;
    const char *mqttHost() const;
    const char *mqttUser() const;
    const char *mqttPass() const;
    uint16_t mqttPort() const;

    size_t wifiNetworkCount() const;
    const config::WifiNetwork &wifiNetwork(size_t index) const;
    bool setWifiNetwork(size_t index, const char *ssid, const char *password);

    bool setMqttHost(const char *value);
    bool setMqttUser(const char *value);
    bool setMqttPass(const char *value);
    bool setMqttPort(uint16_t value);
    bool setOtaPassword(const char *value);
    bool setNtpServer(const char *value);

    config::ConfigStore &store();

private:
    class Extension : public config::Extension {
    public:
        const char *name() const override;
        bool load(config::Storage &storage) override;
        bool save(config::Storage &storage) const override;
        void clear() override;

        char mqttHost[65] = MQTT_HOST;
        char mqttUser[65] = MQTT_USER;
        char mqttPass[65] = MQTT_PASS;
        char otaPassword[65] = OTA_PASSWORD;
        uint16_t port = MQTT_PORT;
    };

    config::esp32::PreferencesStorage mStorage;
    config::ConfigStore mStore;
    Extension mExtension;
    char mDefaultHostname[33] = {};
};

extern AppConfig appConfig;

#define M_INT   0
#define M_RESET 5
#define M_SCK   7
#define M_MOSI  11
#define M_MISO  9
#define M_CS    12
#define LCD_CS  14
#define LCD_DC  4
