/*
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 */

#include "SerialCliCommands.h"

#include <Arduino.h>
#include <WiFi.h>

#include <ConfigStoreCli.h>

#include <cstdlib>
#include <cstring>

#include "config.h"

namespace {
    void cmdStatus(cli::SerialCli &cli, int argc, char **argv) {
        (void)argc;
        (void)argv;
        cli.writef("HOSTNAME: %s\r\n", appConfig.hostname());
        cli.writef("IP: %s\r\n", WiFi.localIP().toString().c_str());
        cli.writef("NTP: %s\r\n", appConfig.ntpServer());
        cli.writef("MQTT: %s:%u\r\n", appConfig.mqttHost(), appConfig.mqttPort());
        cli.writef("WIFI NETWORKS: %zu\r\n", appConfig.wifiNetworkCount());
    }

    void cmdWifi(cli::SerialCli &cli, int argc, char **argv) {
        if (argc == 1) {
            for (size_t i = 0; i < appConfig.wifiNetworkCount(); ++i) {
                cli.writef("WIFI %zu: %s\r\n", i, appConfig.wifiNetwork(i).ssid);
            }
            return;
        }

        if (argc == 5 && std::strcmp(argv[1], "set") == 0) {
            const long index = std::strtol(argv[2], nullptr, 10);
            if (index < 0 || index > 1) {
                cli.write("ERROR: index must be 0 or 1\r\n");
                return;
            }
            cli.writef("WIFI SET: %s\r\n",
                       appConfig.setWifiNetwork(static_cast<size_t>(index), argv[3], argv[4]) ? "OK" : "FAILED");
            return;
        }

        cli.write("usage: wifi | wifi set <0|1> <ssid> <pass>. Put double quotes around a value with spaces.\r\n");
    }

    void cmdMqtt(cli::SerialCli &cli, int argc, char **argv) {
        if (argc == 1) {
            cli.writef("MQTT HOST: %s\r\n", appConfig.mqttHost());
            cli.writef("MQTT USER: %s\r\n", appConfig.mqttUser());
            cli.writef("MQTT PORT: %u\r\n", appConfig.mqttPort());
            return;
        }

        if (argc == 3 && std::strcmp(argv[1], "host") == 0) {
            cli.writef("MQTT HOST: %s\r\n", appConfig.setMqttHost(argv[2]) ? "OK" : "FAILED");
            return;
        }

        if (argc == 3 && std::strcmp(argv[1], "user") == 0) {
            cli.writef("MQTT USER: %s\r\n", appConfig.setMqttUser(argv[2]) ? "OK" : "FAILED");
            return;
        }

        if (argc == 3 && std::strcmp(argv[1], "pass") == 0) {
            cli.writef("MQTT PASS: %s\r\n", appConfig.setMqttPass(argv[2]) ? "OK" : "FAILED");
            return;
        }

        if (argc == 3 && std::strcmp(argv[1], "port") == 0) {
            const long value = std::strtol(argv[2], nullptr, 10);
            if (value <= 0 || value > 65535) {
                cli.write("ERROR: invalid port\r\n");
                return;
            }
            cli.writef("MQTT PORT: %s\r\n",
                       appConfig.setMqttPort(static_cast<uint16_t>(value)) ? "OK" : "FAILED");
            return;
        }

        cli.write("usage: mqtt | mqtt host|user|pass|port <value>\r\n");
    }

    void cmdOta(cli::SerialCli &cli, int argc, char **argv) {
        if (argc == 1) {
            cli.writef("OTA PASSWORD: %s\r\n", appConfig.otaPassword()[0] != '\0' ? "set" : "(unset)");
            return;
        }

        if (argc == 3 && std::strcmp(argv[1], "pass") == 0) {
            cli.writef("OTA PASSWORD: %s\r\n", appConfig.setOtaPassword(argv[2]) ? "OK" : "FAILED");
            return;
        }

        cli.write("usage: ota | ota pass <password>\r\n");
    }

    void cmdNtp(cli::SerialCli &cli, int argc, char **argv) {
        if (argc == 1) {
            cli.writef("NTP: %s\r\n", appConfig.ntpServer());
            return;
        }

        if (argc == 2) {
            cli.writef("NTP: %s\r\n", appConfig.setNtpServer(argv[1]) ? "OK" : "FAILED");
            return;
        }

        cli.write("usage: ntp [server]\r\n");
    }

    void cmdReboot(cli::SerialCli &cli, int argc, char **argv) {
        (void)argc;
        (void)argv;
        cli.write("REBOOTING...\r\n");
        delay(100);
        ESP.restart();
    }

    void cmdFactoryReset(cli::SerialCli &cli, int argc, char **argv) {
        if (argc < 2 || std::strcmp(argv[1], "confirm") != 0) {
            cli.write("usage: factoryreset confirm\r\n");
            return;
        }
        cli.writef("FACTORY RESET: %s\r\n",
                   appConfig.store().factoryReset() ? "OK" : "FAILED");
        delay(100);
        ESP.restart();
    }
}

void registerSerialCliCommands(cli::SerialCli &cli) {
    config::registerConfigCommands(cli, appConfig.store());
    cli.registerCommand({"status", [&cli](int argc, char **argv) { cmdStatus(cli, argc, argv); },
                         "Show hostname, IP, NTP and MQTT configuration"});
    cli.registerCommand({"wifi", [&cli](int argc, char **argv) { cmdWifi(cli, argc, argv); },
                         "List or set WiFi: wifi | wifi set <0|1> <ssid> <pass>"});
    cli.registerCommand({"mqtt", [&cli](int argc, char **argv) { cmdMqtt(cli, argc, argv); },
                         "Show or set MQTT configuration"});
    cli.registerCommand({"ota", [&cli](int argc, char **argv) { cmdOta(cli, argc, argv); },
                         "Show or set the OTA password"});
    cli.registerCommand({"ntp", [&cli](int argc, char **argv) { cmdNtp(cli, argc, argv); },
                         "Show or set the NTP server"});
    cli.registerCommand({"reboot", [&cli](int argc, char **argv) { cmdReboot(cli, argc, argv); },
                         "Reboot the device"});
    cli.registerCommand({"factoryreset", [&cli](int argc, char **argv) { cmdFactoryReset(cli, argc, argv); },
                         "Erase all configuration and reboot: factoryreset confirm"});
}
