// UNO R3: HC-SR04 sensors. Each channel has its own TRIG and ECHO pin.
// D11 transmits 5 V serial through a level shifter to ESP8266 RX.
#include <SoftwareSerial.h>

SoftwareSerial linkToEsp(10, 11); // RX unused, TX
const byte trigPins[] = {2, 4, 6, 8};
const byte echoPins[] = {3, 5, 7, 9};
const byte channelCount = sizeof(trigPins) / sizeof(trigPins[0]);

void setup() {
  for (byte i = 0; i < channelCount; i++) {
    pinMode(trigPins[i], OUTPUT);
    digitalWrite(trigPins[i], LOW);
    pinMode(echoPins[i], INPUT);
  }
  linkToEsp.begin(9600);
}

void loop() {
  for (byte i = 0; i < channelCount; i++) {
    digitalWrite(trigPins[i], LOW);
    delayMicroseconds(3);
    digitalWrite(trigPins[i], HIGH);
    delayMicroseconds(10);
    digitalWrite(trigPins[i], LOW);
    unsigned long duration = pulseIn(echoPins[i], HIGH, 25000UL);
    if (duration > 0) {
      unsigned long mm = duration * 343UL / 2000UL;
      if (mm >= 20 && mm <= 4000) {
        linkToEsp.print(i);
        linkToEsp.print(',');
        linkToEsp.println(mm);
      }
    }
    delay(100); // Reduce cross-talk between adjacent ultrasonic sensors.
  }
  delay(2000);
}
