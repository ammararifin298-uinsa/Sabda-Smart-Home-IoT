/**
 * SABDA (Smart AI-Based Device Assistant) - Firmware ESP32 V1 IoT Node
 * Kelompok 3 - Prodi Sistem Informasi, FST UIN Sunan Ampel Surabaya
 *
 * Fitur:
 * - Koneksi WebSocket SSL ke Xiaozhi AI MCP Server (tools: set_lampu, baca_suhu)
 * - Kontrol 3 lampu LED melalui GPIO (Ruang Tamu: GPIO 23, Kamar: GPIO 4, Dapur: GPIO 19)
 * - Pembacaan sensor suhu dan kelembapan DHT22 (GPIO 27)
 * - Telemetri HTTP POST ke SABDA Gateway (/api/telemetry) dengan mDNS + fallback IP
 * - Eksekusi perintah dari dashboard web beserta deduplikasi ID dan ACK otomatis
 * - Auto-reconnect Wi-Fi dan backoff telemetri agar perintah suara Xiaozhi tetap lancar
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ESPmDNS.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include "secrets.h"

// === KONFIGURASI PIN HARDWARE ===
#define PIN_RUANG_TAMU  23    // LED Ruang Tamu
#define PIN_KAMAR       4     // LED Kamar
#define PIN_DAPUR       19    // LED Dapur
#define PIN_DHT         27    // Sensor DHT22
#define LED_AKTIF_LOW   false

DHT dht(PIN_DHT, DHT22);
WebSocketsClient ws;

float suhu = NAN, lembap = NAN;
unsigned long bacaTerakhir = 0;
unsigned long kirimTerakhir = 0;
unsigned long wifiCekTerakhir = 0;
unsigned long intervalKirim = 5000; // Otomatis jadi 30000 ms jika server sedang offline

bool stRuangTamu = false;
bool stKamar = false;
bool stDapur = false;
bool perluKirimPerubahan = false;
bool perluKirimCekSuhu = false;
bool wifiSebelumnyaAktif = true;

String serverUrl = "";
bool mdnsAktif = false;

int executedIds[16] = {0};
int executedIdx = 0;

bool sudahDieksekusi(int cmdId) {
  for (int i = 0; i < 16; i++) {
    if (executedIds[i] == cmdId) return true;
  }
  return false;
}

void tandaiDieksekusi(int cmdId) {
  executedIds[executedIdx] = cmdId;
  executedIdx = (executedIdx + 1) % 16;
}

int pinLampu(String nama) {
  nama.toLowerCase();
  if (nama.indexOf("tamu")  >= 0) return PIN_RUANG_TAMU;
  if (nama.indexOf("kamar") >= 0) return PIN_KAMAR;
  if (nama.indexOf("dapur") >= 0) return PIN_DAPUR;
  return -1;
}

void tulisLed(int pin, bool on) {
  bool level = LED_AKTIF_LOW ? !on : on;
  digitalWrite(pin, level ? HIGH : LOW);
  if (pin == PIN_RUANG_TAMU) stRuangTamu = on;
  else if (pin == PIN_KAMAR) stKamar = on;
  else if (pin == PIN_DAPUR) stDapur = on;
}

bool setLampuByKey(const String& key, bool on) {
  if (key == "ruang_tamu") { tulisLed(PIN_RUANG_TAMU, on); return true; }
  if (key == "kamar")      { tulisLed(PIN_KAMAR, on);      return true; }
  if (key == "dapur")      { tulisLed(PIN_DAPUR, on);      return true; }
  return false;
}

void bacaDHT() {
  if (millis() - bacaTerakhir < 2500 && !isnan(suhu)) return;
  bacaTerakhir = millis();
  suhu = dht.readTemperature();
  lembap = dht.readHumidity();
}

void temukanServerLaptop() {
  if (!mdnsAktif) {
    MDNS.end();
    mdnsAktif = MDNS.begin(DEVICE_ID);
  }
  IPAddress ip = MDNS.queryHost(SERVER_MDNS_HOST);
  if (ip.toString() != "0.0.0.0") {
    serverUrl = "http://" + ip.toString() + ":" + String(SERVER_PORT) + "/api/telemetry";
    Serial.println("[SABDA] Server ditemukan via mDNS: " + serverUrl);
  } else {
    serverUrl = "http://" + String(FALLBACK_SERVER_IP) + ":" + String(SERVER_PORT) + "/api/telemetry";
    Serial.println("[SABDA] mDNS tidak merespons, pakai fallback: " + serverUrl);
  }
}

void kirimTelemetri(const char* eventType, const int* ackList = nullptr, int ackCount = 0) {
  if (WiFi.status() != WL_CONNECTED) return;
  if (serverUrl.length() == 0) temukanServerLaptop();

  bacaDHT();

  JsonDocument doc;
  doc["device_id"] = DEVICE_ID;
  doc["rssi"]      = WiFi.RSSI();
  doc["uptime_s"]  = millis() / 1000;
  doc["event"]     = eventType;

  if (isnan(suhu) || isnan(lembap)) {
    doc["sensor"]["status"] = "error";
  } else {
    doc["sensor"]["status"] = "ok";
    doc["sensor"]["suhu"]   = round(suhu * 10.0) / 10.0;
    doc["sensor"]["lembap"] = round(lembap);
  }

  doc["lampu"]["ruang_tamu"] = stRuangTamu;
  doc["lampu"]["kamar"]      = stKamar;
  doc["lampu"]["dapur"]      = stDapur;

  if (ackList != nullptr && ackCount > 0) {
    JsonArray ackArr = doc["ack"].to<JsonArray>();
    for (int i = 0; i < ackCount; i++) {
      ackArr.add(ackList[i]);
    }
  }

  String body;
  serializeJson(doc, body);

  HTTPClient http;
  http.setTimeout(3000);
  http.begin(serverUrl);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Token", DEVICE_TOKEN);

  int code = http.POST(body);
  if (code == 200) {
    intervalKirim = 5000;
    String resp = http.getString();
    JsonDocument res;
    if (deserializeJson(res, resp) == DeserializationError::Ok) {
      JsonArray perintah = res["perintah"].as<JsonArray>();
      if (!perintah.isNull() && perintah.size() > 0) {
        int newAcks[8];
        int newAckCount = 0;
        for (JsonObject cmd : perintah) {
          int cmdId = cmd["id"] | 0;
          String lampuKey = cmd["lampu"] | "";
          bool nyala = cmd["nyala"] | false;
          if (cmdId > 0) {
            if (!sudahDieksekusi(cmdId)) {
              if (setLampuByKey(lampuKey, nyala)) {
                tandaiDieksekusi(cmdId);
                Serial.printf("[SABDA] Perintah #%d: %s = %s\n", cmdId, lampuKey.c_str(), nyala ? "ON" : "OFF");
              }
            }
            if (newAckCount < 8) newAcks[newAckCount++] = cmdId;
          }
        }
        http.end();
        if (newAckCount > 0) {
          kirimTelemetri("perubahan", newAcks, newAckCount);
        }
        return;
      }
    }
  } else {
    Serial.printf("[SABDA] HTTP POST gagal (code=%d), coba lagi 5 dtk\n", code);
    intervalKirim = 5000;
  }
  http.end();
}

void kirim(JsonDocument& d) {
  String s;
  serializeJson(d, s);
  ws.sendTXT(s);
}

void jawabTeks(JsonVariantConst id, const String& teks, bool error = false) {
  JsonDocument r;
  r["jsonrpc"] = "2.0";
  r["id"] = id;
  JsonObject res = r["result"].to<JsonObject>();
  JsonArray c = res["content"].to<JsonArray>();
  JsonObject t = c.add<JsonObject>();
  t["type"] = "text";
  t["text"] = teks;
  res["isError"] = error;
  kirim(r);
}

void tanganiPesan(const String& payload) {
  JsonDocument d;
  if (deserializeJson(d, payload)) return;
  const char* method = d["method"] | "";
  JsonVariantConst id = d["id"];

  if (!strcmp(method, "initialize")) {
    JsonDocument r;
    r["jsonrpc"] = "2.0";
    r["id"] = id;
    JsonObject res = r["result"].to<JsonObject>();
    res["protocolVersion"] = "2024-11-05";
    res["capabilities"]["tools"].to<JsonObject>();
    res["serverInfo"]["name"] = "sabda-node";
    res["serverInfo"]["version"] = "1.4.0";
    kirim(r);

  } else if (!strcmp(method, "ping")) {
    JsonDocument r;
    r["jsonrpc"] = "2.0";
    r["id"] = id;
    r["result"].to<JsonObject>();
    kirim(r);

  } else if (!strcmp(method, "tools/list")) {
    JsonDocument r;
    r["jsonrpc"] = "2.0";
    r["id"] = id;
    JsonArray tools = r["result"]["tools"].to<JsonArray>();

    JsonObject t1 = tools.add<JsonObject>();
    t1["name"] = "set_lampu";
    t1["description"] = "Menyalakan atau mematikan lampu di rumah: lampu ruang tamu, lampu kamar, lampu dapur, atau semua lampu.";
    JsonObject s1 = t1["inputSchema"].to<JsonObject>();
    s1["type"] = "object";
    JsonObject p1 = s1["properties"].to<JsonObject>();
    p1["lampu"]["type"] = "string";
    p1["lampu"]["description"] = "Nama lampu yang dikontrol";
    JsonArray en = p1["lampu"]["enum"].to<JsonArray>();
    en.add("lampu ruang tamu");
    en.add("lampu kamar");
    en.add("lampu dapur");
    en.add("semua");
    p1["nyala"]["type"] = "boolean";
    p1["nyala"]["description"] = "true untuk menyalakan, false untuk mematikan";
    s1["required"].add("lampu");
    s1["required"].add("nyala");

    JsonObject t2 = tools.add<JsonObject>();
    t2["name"] = "baca_suhu";
    t2["description"] = "Membaca suhu (derajat Celsius) dan kelembapan (persen) di ruangan sensor.";
    JsonObject s2 = t2["inputSchema"].to<JsonObject>();
    s2["type"] = "object";
    s2["properties"].to<JsonObject>();
    kirim(r);

  } else if (!strcmp(method, "tools/call")) {
    String nama = d["params"]["name"] | "";
    if (nama == "set_lampu") {
      String lampu = d["params"]["arguments"]["lampu"] | "";
      bool on = d["params"]["arguments"]["nyala"] | false;
      String l = lampu;
      l.toLowerCase();
      if (l.indexOf("semua") >= 0) {
        tulisLed(PIN_RUANG_TAMU, on);
        tulisLed(PIN_KAMAR, on);
        tulisLed(PIN_DAPUR, on);
        perluKirimPerubahan = true;
        jawabTeks(id, String("Semua lampu ") + (on ? "dinyalakan" : "dimatikan"));
      } else {
        int pin = pinLampu(lampu);
        if (pin < 0) jawabTeks(id, "Nama lampu tidak dikenal", true);
        else {
          tulisLed(pin, on);
          perluKirimPerubahan = true;
          jawabTeks(id, lampu + (on ? " dinyalakan" : " dimatikan"));
        }
      }
    } else if (nama == "baca_suhu") {
      bacaDHT();
      perluKirimCekSuhu = true;
      if (isnan(suhu) || isnan(lembap)) jawabTeks(id, "Sensor DHT22 gagal dibaca", true);
      else jawabTeks(id, "Suhu " + String(suhu, 1) + " derajat Celsius, kelembapan " + String(lembap, 0) + " persen");
    } else {
      jawabTeks(id, "Alat tidak dikenal", true);
    }
  }
}

void wsEvent(WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED) Serial.println("MCP tersambung");
  else if (type == WStype_DISCONNECTED) Serial.println("MCP terputus");
  else if (type == WStype_TEXT) {
    Serial.printf("Masuk: %s\n", (char*)payload);
    tanganiPesan(String((char*)payload));
  }
}

void setup() {
  Serial.begin(115200);
  int pins[] = {PIN_RUANG_TAMU, PIN_KAMAR, PIN_DAPUR};
  for (int p : pins) {
    pinMode(p, OUTPUT);
    tulisLed(p, false);
  }
  dht.begin();

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWi-Fi OK: " + WiFi.localIP().toString());

  temukanServerLaptop();

  ws.beginSSL(MCP_HOST, 443, MCP_PATH);
  ws.onEvent(wsEvent);
  ws.setReconnectInterval(5000);
  ws.enableHeartbeat(15000, 3000, 2);
}

void loop() {
  ws.loop();

  if (WiFi.status() != WL_CONNECTED) {
    wifiSebelumnyaAktif = false;
    if (millis() - wifiCekTerakhir >= 10000) {
      wifiCekTerakhir = millis();
      Serial.println("[SABDA] Wi-Fi putus, scan ulang hotspot...");
      WiFi.disconnect();
      WiFi.begin(WIFI_SSID, WIFI_PASS);
    }
    return;
  }

  // Baru tersambung ulang setelah hotspot mati-nyala
  if (!wifiSebelumnyaAktif) {
    wifiSebelumnyaAktif = true;
    mdnsAktif = false;
    serverUrl = "";
    intervalKirim = 5000;
    Serial.println("[SABDA] Wi-Fi tersambung kembali: " + WiFi.localIP().toString());
    temukanServerLaptop();
  }

  if (perluKirimPerubahan) {
    perluKirimPerubahan = false;
    kirimTerakhir = millis();
    kirimTelemetri("perubahan");
  }

  if (perluKirimCekSuhu) {
    perluKirimCekSuhu = false;
    kirimTerakhir = millis();
    kirimTelemetri("baca_suhu");
  }

  if (millis() - kirimTerakhir >= intervalKirim) {
    kirimTerakhir = millis();
    kirimTelemetri("periodik");
  }
}
