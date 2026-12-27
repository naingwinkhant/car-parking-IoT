#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClientSecureBearSSL.h>
extern "C" {
#include <user_interface.h>
}
#include "secrets.h"

struct Sample {
  uint8_t channel;
  uint16_t distance;
  unsigned long sequence;
};
const uint8_t capacity = 16;
Sample queueSamples[capacity];
uint8_t head = 0, count = 0;
unsigned long sequenceNumber = 0, lastAttempt = 0;
unsigned long retryInterval = 250;
String lineBuffer, bootId;
bool overflowLine = false;

void setup() {
  Serial.begin(9600);
  bootId = String(ESP.getChipId(), HEX) + "-" + String(os_random(), HEX);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");
}

void enqueueLine(String line) {
  line.trim();
  int comma = line.indexOf(',');
  if (comma < 1 || comma != line.lastIndexOf(',') || comma == (int)line.length()-1) return;
  for (unsigned int i = 0; i < line.length(); i++) {
    if (i != (unsigned int)comma && !isDigit(line[i])) return;
  }
  int channel = line.substring(0, comma).toInt();
  int distance = line.substring(comma + 1).toInt();
  if (channel < 0 || channel > 255 || distance < 20 || distance > 4000) return;
  if (count == capacity) return; // Drop newest while the bounded queue is full.
  uint8_t tail = (head + count) % capacity;
  queueSamples[tail] = {(uint8_t)channel, (uint16_t)distance, ++sequenceNumber};
  count++;
}

int sendReading(const Sample &sample) {
  if (WiFi.status() != WL_CONNECTED) return 0;
  String body = "{\"channel\":" + String(sample.channel) + ",\"distance_mm\":" + String(sample.distance)
      + ",\"reading_id\":\"" + bootId + "-" + String(sample.sequence) + "\"}";
  HTTPClient http;
  BearSSL::WiFiClientSecure client;
  WiFiClient plainClient;
  String url = API_URL;
  bool started = false;
  if (url.startsWith("https://")) {
    if (time(nullptr) < 1700000000) return 0;
    static BearSSL::X509List trustAnchor(API_ROOT_CA);
    client.setTrustAnchors(&trustAnchor);
    started = http.begin(client, url);
  } else if (ALLOW_INSECURE_HTTP && url.startsWith("http://")) {
    started = http.begin(plainClient, url);
  }
  if (!started) return 0;
  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Accept", "application/json");
  http.addHeader("Authorization", String("Bearer ") + DEVICE_TOKEN);
  int result = http.POST(body);
  http.end();
  return result;
}

void loop() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n') {
      if (!overflowLine) enqueueLine(lineBuffer);
      lineBuffer = "";
      overflowLine = false;
    } else if (c != '\r' && !overflowLine) {
      if (lineBuffer.length() < 16) lineBuffer += c;
      else overflowLine = true;
    }
  }
  if (count && millis() - lastAttempt >= retryInterval) {
    lastAttempt = millis();
    int result = sendReading(queueSamples[head]);
    // Discard accepted samples and permanent client/configuration failures.
    // Retrying a 401/403 forever would block the queue after a token is rotated
    // or the device is disabled. Keep the same reading ID for transient errors.
    if ((result >= 200 && result < 300) ||
        result == 400 || result == 401 || result == 403 || result == 404 ||
        result == 405 || result == 409 || result == 422) {
      head = (head + 1) % capacity;
      count--;
      retryInterval = 250;
    } else {
      retryInterval = 3000;
    }
  }
  delay(5);
}
