/* ============================================================
   Types — Bio-Drone Telemetry + Suspicious Behavior Detection
   ============================================================ */

// ---------- Sensor Types ----------
export interface SensorData {
  temperature: number;
  humidity: number;
  airQuality: number;
  cameraURL: string;
}

export interface HistoricalDataPoint {
  time: string;
  temperature: number;
  humidity: number;
  airQuality: number;
}

export type ConnectionStatus = 'connected' | 'disconnected' | 'connecting';

export type AirQualityLevel = 'Good' | 'Moderate' | 'Poor';

export function getAirQualityLevel(ppm: number): AirQualityLevel {
  if (ppm < 200) return 'Good';
  if (ppm < 350) return 'Moderate';
  return 'Poor';
}

export function getAirQualityColor(level: AirQualityLevel): string {
  switch (level) {
    case 'Good': return 'var(--emerald)';
    case 'Moderate': return 'var(--amber)';
    case 'Poor': return 'var(--red)';
  }
}

export function getTemperatureColor(temp: number): string {
  if (temp < 15) return 'var(--blue)';
  if (temp < 25) return 'var(--cyan)';
  if (temp < 35) return 'var(--amber)';
  return 'var(--red)';
}

// ---------- Suspicious Behavior Detection Types ----------

export type RiskLevel = 'safe' | 'suspicious' | 'high-suspicious' | 'emergency';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectionResult {
  personDetected: boolean;
  maskDetected: boolean;
  runningDetected: boolean;
  fireDetected: boolean;
  confidence: number;
  boundingBoxes: BoundingBox[];
  timestamp: number;
}

export interface SuspiciousAlert {
  id: string;
  type: 'mask' | 'running' | 'mask+running' | 'fire';
  message: string;
  riskLevel: RiskLevel;
  timestamp: Date;
  acknowledged: boolean;
}

export interface WhatsAppConfig {
  phoneNumber: string;
  apiKey: string;
  enabled: boolean;
}

// ---------- Risk Level Utilities ----------

export function computeRiskLevel(detection: DetectionResult): RiskLevel {
  if (detection.fireDetected) return 'emergency';
  if (detection.maskDetected && detection.runningDetected) return 'high-suspicious';
  if (detection.maskDetected || detection.runningDetected) return 'suspicious';
  return 'safe';
}

export function getRiskColor(level: RiskLevel): string {
  switch (level) {
    case 'safe': return 'var(--emerald)';
    case 'suspicious': return 'var(--amber)';
    case 'high-suspicious': return 'var(--red)';
    case 'emergency': return '#ff1744';
  }
}

export function getRiskLabel(level: RiskLevel): string {
  switch (level) {
    case 'safe': return 'SAFE';
    case 'suspicious': return 'SUSPICIOUS';
    case 'high-suspicious': return 'HIGH ALERT';
    case 'emergency': return 'EMERGENCY';
  }
}

export function getRiskEmoji(level: RiskLevel): string {
  switch (level) {
    case 'safe': return '✅';
    case 'suspicious': return '⚠️';
    case 'high-suspicious': return '🚨';
    case 'emergency': return '🔴';
  }
}

export function getAlertMessage(detection: DetectionResult): string {
  if (detection.fireDetected) return 'Fire/smoke detected in monitoring area';
  if (detection.maskDetected && detection.runningDetected) return 'Running person wearing mask detected';
  if (detection.maskDetected) return 'Person wearing mask detected';
  if (detection.runningDetected) return 'Running person detected';
  return 'No threats detected';
}
