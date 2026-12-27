#pragma once
#define WIFI_SSID "replace-me"
#define WIFI_PASSWORD "replace-me"
#define API_URL "https://parking.example.com/api/sensor-readings"
#define DEVICE_TOKEN "replace-with-registered-device-token"
// PEM root CA for the HTTPS endpoint. Paste the issuing root certificate here.
static const char API_ROOT_CA[] = R"EOF(-----BEGIN CERTIFICATE-----
REPLACE_WITH_ROOT_CA_PEM
-----END CERTIFICATE-----
)EOF";
// Enable only on an isolated development network.
static const bool ALLOW_INSECURE_HTTP = false;
