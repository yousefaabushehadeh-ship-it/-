// =====================================================================
//  Smart Posture Seat - ESP32 + 4 x HX711 + 4 x 50kg half-bridge load cells
//  Library: "HX711 Arduino Library" by Bogdan Necula (bogde)
//
//  Cell layout (seen from above, the electronics box is at the BACK):
//        BL (k=1) ----- BR (k=0)     <- back (box side)
//          |              |
//        FL (k=2) ----- FR (k=3)     <- front (knees)
// =====================================================================
#include "HX711.h"

// Each HX711 gets its own DT/SCK pair (don't share SCK).
const int DT_PIN[4]  = {16, 18, 21, 23};   // BR, BL, FL, FR
const int SCK_PIN[4] = {17, 19, 22, 25};

// Calibration factors: put a known weight (e.g. 5 kg) right above each
// corner, read the raw value, and set CAL[i] = raw / kg.
float CAL[4] = {21000.0, 21000.0, 21000.0, 21000.0};

const int   BUZZER_PIN = 26;
const int   LED_OK     = 27;
const int   LED_BAD    = 14;

const float HALF_SPAN_MM  = 164.6;   // distance from seat centre to each cell (x and y)
const float MIN_SIT_KG    = 20.0;    // below this: nobody is sitting
const float LEAN_LIMIT_MM = 25.0;    // allowed shift of the centre of pressure
const unsigned long BAD_TIME_MS = 5000;  // warn only if bad posture lasts this long

HX711 cell[4];
float baseX = 0, baseY = 0;
bool  haveBaseline = false;
unsigned long badSince = 0;

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_OK, OUTPUT);
  pinMode(LED_BAD, OUTPUT);

  for (int i = 0; i < 4; i++) {
    cell[i].begin(DT_PIN[i], SCK_PIN[i]);
    cell[i].set_scale(CAL[i]);
  }
  Serial.println("Taring... keep the seat EMPTY");
  delay(1500);
  for (int i = 0; i < 4; i++) cell[i].tare(20);
  Serial.println("Ready. Sit upright for 5 seconds to record your baseline.");
}

void loop() {
  float w[4];
  for (int i = 0; i < 4; i++) w[i] = cell[i].get_units(3);
  float BR = w[0], BL = w[1], FL = w[2], FR = w[3];
  float total = BR + BL + FL + FR;

  if (total < MIN_SIT_KG) {               // empty seat
    haveBaseline = false;
    badSince = 0;
    setOutputs(false, false);
    Serial.printf("empty  total=%.1f kg\n", total);
    delay(300);
    return;
  }

  // Centre of pressure in mm (+x = right, +y = back)
  float x = ((BR + FR) - (BL + FL)) / total * HALF_SPAN_MM;
  float y = ((BR + BL) - (FR + FL)) / total * HALF_SPAN_MM;

  if (!haveBaseline) { recordBaseline(); return; }

  float dx = x - baseX, dy = y - baseY;
  const char *msg = "OK - upright";
  bool bad = false;
  if (fabs(dx) > LEAN_LIMIT_MM || fabs(dy) > LEAN_LIMIT_MM) {
    bad = true;
    if (fabs(dx) >= fabs(dy)) msg = dx > 0 ? "leaning RIGHT" : "leaning LEFT";
    else                      msg = dy > 0 ? "leaning BACK"  : "leaning FORWARD";
  }

  if (bad) { if (!badSince) badSince = millis(); }
  else badSince = 0;
  bool alarm = bad && (millis() - badSince > BAD_TIME_MS);
  setOutputs(true, alarm);

  Serial.printf("total=%.1fkg  FL=%.1f FR=%.1f BL=%.1f BR=%.1f  dx=%+.0fmm dy=%+.0fmm  %s\n",
                total, FL, FR, BL, BR, dx, dy, msg);
  delay(200);
}

void recordBaseline() {
  Serial.println("Recording baseline - sit upright...");
  float sx = 0, sy = 0; int n = 0;
  unsigned long t0 = millis();
  while (millis() - t0 < 5000) {
    float w[4];
    for (int i = 0; i < 4; i++) w[i] = cell[i].get_units(2);
    float total = w[0] + w[1] + w[2] + w[3];
    if (total < MIN_SIT_KG) return;       // stood up: try again later
    sx += ((w[0] + w[3]) - (w[1] + w[2])) / total * HALF_SPAN_MM;
    sy += ((w[0] + w[1]) - (w[3] + w[2])) / total * HALF_SPAN_MM;
    n++;
  }
  baseX = sx / n; baseY = sy / n;
  haveBaseline = true;
  Serial.printf("Baseline saved: x=%.0fmm y=%.0fmm\n", baseX, baseY);
  tone(BUZZER_PIN, 2000, 100);
}

void setOutputs(bool seated, bool alarm) {
  digitalWrite(LED_OK,  seated && !alarm);
  digitalWrite(LED_BAD, alarm);
  if (alarm) tone(BUZZER_PIN, 1500, 150);
}
