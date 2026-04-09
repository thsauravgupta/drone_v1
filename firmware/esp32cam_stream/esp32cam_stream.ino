/*
 * ============================================================
 *  BIO-DRONE — ESP32-CAM Video Stream Firmware
 *  OV2640 Camera module — serves MJPEG stream on port 81
 * ============================================================
 *
 *  BOARD: "AI Thinker ESP32-CAM"
 *
 *  WIRING (ESP32-CAM):
 *    This board has the camera built-in, no extra wiring needed.
 *    Power via 5V + GND pins or USB.
 *
 *    For programming (no onboard USB):
 *      IO0  → GND  (during upload, then disconnect)
 *      Use a USB-to-Serial adapter:
 *        U0TXD → RX of adapter
 *        U0RXD → TX of adapter
 *        GND   → GND of adapter
 *
 *  LIBRARIES:
 *    Built-in with ESP32 board package — no extra installs needed.
 *
 *  BOARD SETUP in Arduino IDE:
 *    Board: "AI Thinker ESP32-CAM"
 *    Partition Scheme: "Huge APP (3MB No OTA)"
 */

#include "esp_camera.h"
#include <WiFi.h>
#include "esp_http_server.h"

// ==================== CONFIGURATION ====================
// >>> CHANGE THESE to your WiFi credentials <<<
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// AI Thinker ESP32-CAM pin definitions
#define PWDN_GPIO_NUM     32
#define RESET_GPIO_NUM    -1
#define XCLK_GPIO_NUM      0
#define SIOD_GPIO_NUM     26
#define SIOC_GPIO_NUM     27
#define Y9_GPIO_NUM       35
#define Y8_GPIO_NUM       34
#define Y7_GPIO_NUM       39
#define Y6_GPIO_NUM       36
#define Y5_GPIO_NUM       21
#define Y4_GPIO_NUM       19
#define Y3_GPIO_NUM       18
#define Y2_GPIO_NUM        5
#define VSYNC_GPIO_NUM    25
#define HREF_GPIO_NUM     23
#define PCLK_GPIO_NUM     22

// Flash LED
#define FLASH_LED_PIN      4

httpd_handle_t stream_httpd = NULL;

// ==================== SETUP ====================
void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("================================");
  Serial.println("  BIO-DRONE Camera Firmware");
  Serial.println("================================");

  // Flash LED off
  pinMode(FLASH_LED_PIN, OUTPUT);
  digitalWrite(FLASH_LED_PIN, LOW);

  // Initialize camera
  initCamera();

  // Connect to WiFi
  connectWiFi();

  // Start MJPEG stream server on port 81
  startStreamServer();

  Serial.println("[OK] Stream server started on port 81");
  Serial.println();
  Serial.print(">>> Stream URL: http://");
  Serial.print(WiFi.localIP());
  Serial.println(":81/stream");
  Serial.println();
  Serial.println(">>> Set this IP as cameraURL in your dashboard.");
  Serial.println("================================");
}

void loop() {
  // Stream is handled by the HTTP server task
  delay(10000);

  // Optional: print heap info
  Serial.printf("[INFO] Free heap: %d bytes\n", ESP.getFreeHeap());
}

// ==================== Camera Init ====================
void initCamera() {
  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer   = LEDC_TIMER_0;
  config.pin_d0       = Y2_GPIO_NUM;
  config.pin_d1       = Y3_GPIO_NUM;
  config.pin_d2       = Y4_GPIO_NUM;
  config.pin_d3       = Y5_GPIO_NUM;
  config.pin_d4       = Y6_GPIO_NUM;
  config.pin_d5       = Y7_GPIO_NUM;
  config.pin_d6       = Y8_GPIO_NUM;
  config.pin_d7       = Y9_GPIO_NUM;
  config.pin_xclk     = XCLK_GPIO_NUM;
  config.pin_pclk     = PCLK_GPIO_NUM;
  config.pin_vsync    = VSYNC_GPIO_NUM;
  config.pin_href     = HREF_GPIO_NUM;
  config.pin_sccb_sda = SIOD_GPIO_NUM;
  config.pin_sccb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn     = PWDN_GPIO_NUM;
  config.pin_reset    = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;
  config.grab_mode    = CAMERA_GRAB_LATEST;

  // Use lower resolution for smoother streaming
  if (psramFound()) {
    config.frame_size   = FRAMESIZE_VGA;      // 640x480
    config.jpeg_quality = 12;
    config.fb_count     = 2;
    Serial.println("[OK] PSRAM found — using VGA resolution");
  } else {
    config.frame_size   = FRAMESIZE_QVGA;     // 320x240
    config.jpeg_quality = 15;
    config.fb_count     = 1;
    Serial.println("[WARN] No PSRAM — using QVGA resolution");
  }

  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("[FAIL] Camera init failed with error 0x%x\n", err);
    Serial.println("[FAIL] Check camera ribbon cable connection!");
    // Restart after delay
    delay(3000);
    ESP.restart();
  }

  // Adjust camera settings for better image
  sensor_t * s = esp_camera_sensor_get();
  s->set_brightness(s, 1);     // -2 to 2
  s->set_contrast(s, 1);       // -2 to 2
  s->set_saturation(s, 0);     // -2 to 2
  s->set_whitebal(s, 1);       // 0 = disable, 1 = enable
  s->set_awb_gain(s, 1);       // 0 = disable, 1 = enable
  s->set_wb_mode(s, 0);        // 0 to 4
  s->set_hmirror(s, 0);        // 0 = disable, 1 = mirror
  s->set_vflip(s, 0);          // 0 = disable, 1 = flip

  Serial.println("[OK] Camera initialized successfully");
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
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.print("[OK] WiFi connected! IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n[FAIL] WiFi connection failed! Restarting...");
    delay(2000);
    ESP.restart();
  }
}

// ==================== MJPEG Stream Handler ====================
#define PART_BOUNDARY "123456789000000000000987654321"
static const char* STREAM_CONTENT_TYPE = "multipart/x-mixed-replace;boundary=" PART_BOUNDARY;
static const char* STREAM_BOUNDARY = "\r\n--" PART_BOUNDARY "\r\n";
static const char* STREAM_PART = "Content-Type: image/jpeg\r\nContent-Length: %u\r\n\r\n";

static esp_err_t stream_handler(httpd_req_t *req) {
  camera_fb_t * fb = NULL;
  esp_err_t res = ESP_OK;
  char part_buf[64];

  // Add CORS header
  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
  
  res = httpd_resp_set_type(req, STREAM_CONTENT_TYPE);
  if (res != ESP_OK) return res;

  Serial.println("[STREAM] Client connected");

  while (true) {
    fb = esp_camera_fb_get();
    if (!fb) {
      Serial.println("[WARN] Camera capture failed");
      res = ESP_FAIL;
      break;
    }

    size_t hlen = snprintf(part_buf, 64, STREAM_PART, fb->len);
    
    res = httpd_resp_send_chunk(req, STREAM_BOUNDARY, strlen(STREAM_BOUNDARY));
    if (res == ESP_OK)
      res = httpd_resp_send_chunk(req, part_buf, hlen);
    if (res == ESP_OK)
      res = httpd_resp_send_chunk(req, (const char *)fb->buf, fb->len);
    
    esp_camera_fb_return(fb);

    if (res != ESP_OK) {
      Serial.println("[STREAM] Client disconnected");
      break;
    }
  }
  return res;
}

// ==================== Start Stream Server ====================
void startStreamServer() {
  httpd_config_t config = HTTPD_DEFAULT_CONFIG();
  config.server_port = 81;
  config.ctrl_port = 32769;

  httpd_uri_t stream_uri = {
    .uri       = "/stream",
    .method    = HTTP_GET,
    .handler   = stream_handler,
    .user_ctx  = NULL
  };

  if (httpd_start(&stream_httpd, &config) == ESP_OK) {
    httpd_register_uri_handler(stream_httpd, &stream_uri);
  }
}
