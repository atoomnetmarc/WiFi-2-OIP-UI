/*
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 */

#include "config.h"

#include <WiFi.h>

#include <cstdio>
#include <cstring>

namespace {
    void copyString(char *out, size_t outSize, const char *value) {
        if (outSize == 0) {
            return;
        }
        if (value == nullptr) {
            out[0] = '\0';
            return;
        }
        std::strncpy(out, value, outSize - 1);
        out[outSize - 1] = '\0';
    }
}

AppConfig appConfig;

AppConfig::AppConfig()
    : mStorage("wifi2oip"), mStore(mStorage) {
}

const char *AppConfig::Extension::name() const {
    return "wifi2oip";
}

bool AppConfig::Extension::load(config::Storage &storage) {
    char buffer[128];
    if (storage.getString("mqtt_host", buffer, sizeof(buffer))) {
        copyString(mqttHost, sizeof(mqttHost), buffer);
    }
    if (storage.getString("mqtt_user", buffer, sizeof(buffer))) {
        copyString(mqttUser, sizeof(mqttUser), buffer);
    }
    if (storage.getString("mqtt_pass", buffer, sizeof(buffer))) {
        copyString(mqttPass, sizeof(mqttPass), buffer);
    }
    if (storage.getString("ota_pass", buffer, sizeof(buffer))) {
        copyString(otaPassword, sizeof(otaPassword), buffer);
    }
    port = static_cast<uint16_t>(storage.getInt("mqtt_port", port));
    return true;
}

bool AppConfig::Extension::save(config::Storage &storage) const {
    bool ok = storage.putString("mqtt_host", mqttHost);
    ok = storage.putString("mqtt_user", mqttUser) && ok;
    ok = storage.putString("mqtt_pass", mqttPass) && ok;
    ok = storage.putString("ota_pass", otaPassword) && ok;
    ok = storage.putInt("mqtt_port", port) && ok;
    return ok;
}

void AppConfig::Extension::clear() {
    copyString(mqttHost, sizeof(mqttHost), MQTT_HOST);
    copyString(mqttUser, sizeof(mqttUser), MQTT_USER);
    copyString(mqttPass, sizeof(mqttPass), MQTT_PASS);
    copyString(otaPassword, sizeof(otaPassword), OTA_PASSWORD);
    port = MQTT_PORT;
}

bool AppConfig::begin() {
    String mac = WiFi.macAddress();
    mac.replace(":", "");
    mac.toLowerCase();
    std::snprintf(mDefaultHostname, sizeof(mDefaultHostname), "lcd-%s", mac.c_str());

    if (!mStorage.begin()) {
        return false;
    }

    if (!mStore.begin(&mExtension)) {
        return false;
    }

    if (mStore.hostname()[0] == '\0') {
        mStore.setHostname(mDefaultHostname);
    }

    if (mStore.wifiNetworkCount() == 0) {
        config::WifiNetwork networks[2] = {};
        copyString(networks[0].ssid, sizeof(networks[0].ssid), WIFI1_SSID);
        copyString(networks[0].pass, sizeof(networks[0].pass), WIFI1_PASSWORD);
        copyString(networks[1].ssid, sizeof(networks[1].ssid), WIFI2_SSID);
        copyString(networks[1].pass, sizeof(networks[1].pass), WIFI2_PASSWORD);
        mStore.setWifiNetworks(networks, 2);
    }

    if (mStore.timeConfig().ntpServer[0][0] == '\0') {
        config::TimeConfig time = {};
        copyString(time.ntpServer[0], sizeof(time.ntpServer[0]), NTP_SERVER);
        mStore.setTimeConfig(time);
    }

    char buffer[128];
    if (!mStorage.getString("mqtt_host", buffer, sizeof(buffer))) {
        mExtension.save(mStorage);
    }

    return true;
}

const char *AppConfig::hostname() const {
    return mStore.hostname();
}

const char *AppConfig::ntpServer() const {
    return mStore.timeConfig().ntpServer[0];
}

const char *AppConfig::otaPassword() const {
    return mExtension.otaPassword;
}

const char *AppConfig::mqttHost() const {
    return mExtension.mqttHost;
}

const char *AppConfig::mqttUser() const {
    return mExtension.mqttUser;
}

const char *AppConfig::mqttPass() const {
    return mExtension.mqttPass;
}

uint16_t AppConfig::mqttPort() const {
    return mExtension.port;
}

size_t AppConfig::wifiNetworkCount() const {
    return mStore.wifiNetworkCount();
}

const config::WifiNetwork &AppConfig::wifiNetwork(size_t index) const {
    return mStore.wifiNetwork(index);
}

bool AppConfig::setWifiNetwork(size_t index, const char *ssid, const char *password) {
    if (index >= config::CFG_MAX_WIFI_NETWORKS) {
        return false;
    }

    config::WifiNetwork networks[config::CFG_MAX_WIFI_NETWORKS] = {};
    size_t count = mStore.wifiNetworkCount();
    for (size_t i = 0; i < count; ++i) {
        networks[i] = mStore.wifiNetwork(i);
    }
    if (index >= count) {
        count = index + 1;
    }
    copyString(networks[index].ssid, sizeof(networks[index].ssid), ssid);
    copyString(networks[index].pass, sizeof(networks[index].pass), password);
    return mStore.setWifiNetworks(networks, count);
}

bool AppConfig::setMqttHost(const char *value) {
    copyString(mExtension.mqttHost, sizeof(mExtension.mqttHost), value);
    return mExtension.save(mStorage);
}

bool AppConfig::setMqttUser(const char *value) {
    copyString(mExtension.mqttUser, sizeof(mExtension.mqttUser), value);
    return mExtension.save(mStorage);
}

bool AppConfig::setMqttPass(const char *value) {
    copyString(mExtension.mqttPass, sizeof(mExtension.mqttPass), value);
    return mExtension.save(mStorage);
}

bool AppConfig::setMqttPort(uint16_t value) {
    mExtension.port = value;
    return mExtension.save(mStorage);
}

bool AppConfig::setOtaPassword(const char *value) {
    copyString(mExtension.otaPassword, sizeof(mExtension.otaPassword), value);
    return mExtension.save(mStorage);
}

bool AppConfig::setNtpServer(const char *value) {
    config::TimeConfig time = mStore.timeConfig();
    copyString(time.ntpServer[0], sizeof(time.ntpServer[0]), value);
    return mStore.setTimeConfig(time);
}

config::ConfigStore &AppConfig::store() {
    return mStore;
}
