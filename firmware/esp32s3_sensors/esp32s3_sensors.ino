/*
 * ============================================================
 *  BIO-DRONE — ESP32-S3 Sensor Firmware
 *  Reads DHT22 (Temp/Humidity) + MQ135 (Air Quality)
 *  Serves JSON API on GET /sensor-data
 * ============================================================
 *
 *  WIRING (ESP32-S3 DevKit):
 *  ┌─────────────────────────────────────────────┐
 *  │  DHT22 Sensor                               │
 *  │    VCC  → 3.3V                              │
 *  │    GND  → GND                               │
 *  │    DATA → GPIO 4  (with 10kΩ pull-up to 3.3V)│
 *  │                                             │
 *  │  MQ135 Sensor (Analog Output)               │
 *  │    VCC  → 5V (VIN pin)                      │
 *  │    GND  → GND                               │
 *  │    AOUT → GPIO 1  (ADC1 channel)            │
 *  │                                             │
 *  │  Status LED (optional)                      │
 *  │    LED+ → GPIO 2  (with 220Ω resistor)      │
 *  │    LED- → GND                               │
 *  └─────────────────────────────────────────────┘
 *
 *  LIBRARIES REQUIRED (install via Arduino Library Manager):
 *    1. "DHT sensor library" by Adafruit
 *    2. "Adafruit Unified Sensor" by Adafruit
 *    3. "ArduinoJson" by Benoit Blanchon
 *    (WebServer is built-in for ESP32)
 *
 *  BOARD SETUP:
 *    Arduino IDE → Boards Manager → "esp32 by Espressif Systems"
 *    Select: "ESP32S3 Dev Module"
 */

#include <WiFi.h>
#include <WebServer.h>
#include <DHT.h>
#include <ArduinoJson.h>

// ==================== CONFIGURATION ====================
// >>> CHANGE THESE to your WiFi credentials <<<
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// >>> CHANGE THIS to your ESP32-CAM IP (if separate board) <<<
const char* CAMERA_IP = "192.168.1.45";

// Pin definitions
#define DHT_PIN        4      // GPIO4 — DHT22 data pin
#define DHT_TYPE       DHT22
#define MQ135_PIN      1      // GPIO1 — MQ135 analog output (ADC1)
#define LED_PIN        2      // GPIO2 — Status LED (optional)

// Web server on port 80
WebServer server(80);

// Sensor objects
DHT dht(DHT_PIN, DHT_TYPE);

// Sensor data variables
float temperature = 0.0;
float humidity    = 0.0;
int   airQuality  = 0;

// Timing
unsigned long lastSensorRead = 0;
const unsigned long SENSOR_INTERVAL = 2000;  // Read every 2 seconds

// ==================== SETUP ====================
void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println();
  Serial.println("================================");
  Serial.println("  BIO-DRONE Sensor Firmware");
  Serial.println("================================");

  // Initialize LED
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  // Initialize DHT22
  dht.begin();
  Serial.println("[OK] DHT22 initialized on GPIO " + String(DHT_PIN));

  // Initialize MQ135 ADC
  analogReadResolution(12);  // 12-bit ADC (0-4095)
  pinMode(MQ135_PIN, INPUT);
  Serial.println("[OK] MQ135 initialized on GPIO " + String(MQ135_PIN));

  // Connect to WiFi
  connectWiFi();

  // Setup API routes
  setupRoutes();

  // Start web server
  server.begin();
  Serial.println("[OK] HTTP server started on port 80");
  Serial.println("================================");

  // Blink LED to indicate ready
  for (int i = 0; i < 3; i++) {
    digitalWrite(LED_PIN, HIGH);
    delay(150);
    digitalWrite(LED_PIN, LOW);
    delay(150);
  }
}

// ==================== MAIN LOOP ====================
void loop() {
  server.handleClient();

  // Read sensors at fixed interval
  if (millis() - lastSensorRead >= SENSOR_INTERVAL) {
    lastSensorRead = millis();
    readSensors();
  }
}

// ==================== WiFi ====================
void connectWiFi() {
  Serial.print("[..] Connecting to WiFi: ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    digitalWrite(LED_PIN, !digitalRead(LED_PIN));  // Blink while connecting
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.println("[OK] WiFi connected!");
    Serial.print("[OK] IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.println();
    Serial.println(">>> Open your dashboard and set API URL to:");
    Serial.print(">>> http://");
    Serial.println(WiFi.localIP());
    Serial.println();
    digitalWrite(LED_PIN, HIGH);  // LED ON = connected
  } else {
    Serial.println();
    Serial.println("[FAIL] WiFi connection failed!");
    Serial.println("[FAIL] Check SSID and password, then restart.");
    // Blink rapidly to indicate error
    while (true) {
      digitalWrite(LED_PIN, HIGH);
      delay(100);
      digitalWrite(LED_PIN, LOW);
      delay(100);
    }
  }
}

// ==================== Sensor Reading ====================
void readSensors() {
  // Read DHT22
  float h = dht.readHumidity();
  float t = dht.readTemperature();  // Celsius

  if (!isnan(h) && !isnan(t)) {
    humidity    = h;
    temperature = t;
  } else {
    Serial.println("[WARN] DHT22 read failed — using last known values");
  }

  // Read MQ135 (analog)
  // Raw ADC value: 0-4095 (12-bit)
  // Convert to approximate PPM (simplified formula)
  int rawADC = analogRead(MQ135_PIN);
  
  // Simple linear mapping: ADC 0-4095 → PPM 0-500
  // NOTE: For accurate PPM, calibrate with known gas concentration
  airQuality = map(rawADC, 0, 4095, 0, 500);

  // Debug output
  Serial.printf("[DATA] Temp: %.1f°C | Humidity: %.1f%% | Air Quality: %d PPM (raw: %d)\n",
                temperature, humidity, airQuality, rawADC);
}

// ==================== API Routes ====================
void setupRoutes() {

  // CORS headers for browser access
  server.enableCORS(true);

  // GET /sensor-data — Main API endpoint (matches dashboard format)
  server.on("/sensor-data", HTTP_GET, []() {
    JsonDocument doc;
    doc["temperature"] = round(temperature * 10.0) / 10.0;  // 1 decimal
    doc["humidity"]    = round(humidity * 10.0) / 10.0;
    doc["airQuality"]  = airQuality;
    
    // Build camera URL
    String camURL = "http://";
    camURL += CAMERA_IP;
    doc["cameraURL"] = camURL;

    String json;
    serializeJson(doc, json);

    server.send(200, "application/json", json);
  });

  // GET / — Simple status page
  server.on("/", HTTP_GET, []() {
    String html = "<html><head><title>BIO-DRONE Sensor Node</title>";
    html += "<style>body{font-family:monospace;background:#0a0e1a;color:#00d4ff;padding:40px;}</style></head>";
    html += "<body><h1>BIO-DRONE Sensor Node</h1>";
    html += "<p>Temperature: " + String(temperature, 1) + " &deg;C</p>";
    html += "<p>Humidity: " + String(humidity, 1) + " %</p>";
    html += "<p>Air Quality: " + String(airQuality) + " PPM</p>";
    html += "<p><br><a href='/sensor-data' style='color:#8b5cf6;'>View JSON API →</a></p>";
    html += "</body></html>";
    server.send(200, "text/html", html);
  });

  // Handle 404
  server.onNotFound([]() {
    server.send(404, "application/json", "{\"error\":\"Not found\"}");
  });
}
