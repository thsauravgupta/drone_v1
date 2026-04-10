/* ============================================================
   Types — Bio-Drone Telemetry + AI Surveillance + Sensor AI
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
  label: string;
  confidence: number;
  color: string;
}

export interface DetectionResult {
  personDetected: boolean;
  personCount: number;
  runningDetected: boolean;
  fireDetected: boolean;
  confidence: number;
  boundingBoxes: BoundingBox[];
  objectCounts: Record<string, number>;
  motionLevel: number; // 0-100
  timestamp: number;
  frameData?: string;
}

export interface SuspiciousAlert {
  id: string;
  type: 'running' | 'fire' | 'crowd' | 'motion';
  message: string;
  riskLevel: RiskLevel;
  timestamp: Date;
  acknowledged: boolean;
}

export interface TelegramConfig {
  botToken: string;
  chatId: string;
  enabled: boolean;
}

// ---------- Risk Level Utilities ----------

export function computeRiskLevel(detection: DetectionResult): RiskLevel {
  if (detection.fireDetected) return 'emergency';
  if (detection.personCount >= 5) return 'high-suspicious';
  if (detection.runningDetected) return 'suspicious';
  if (detection.motionLevel > 80) return 'suspicious';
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
  if (detection.runningDetected) return 'Running person detected';
  if (detection.personCount >= 5) return `Crowd detected: ${detection.personCount} persons`;
  if (detection.motionLevel > 80) return 'High motion activity detected';
  return 'No threats detected';
}

// ---------- Sensor AI Types (Backend ML) ----------

export type ComfortLevel = 'Comfortable' | 'Uncomfortable' | 'Dangerous';
export type FireRisk = 'Safe' | 'Moderate' | 'High' | 'Critical';

export interface SensorAIResult {
  comfortLevel: ComfortLevel;
  comfortScore: number;       // 0-100
  fireRisk: FireRisk;
  fireRiskScore: number;      // 0-100
  environmentRisk: number;    // 0-100 overall
  recommendations: string[];
}

export function getComfortColor(level: ComfortLevel): string {
  switch (level) {
    case 'Comfortable': return 'var(--emerald)';
    case 'Uncomfortable': return 'var(--amber)';
    case 'Dangerous': return '#ff1744';
    default: return 'var(--blue)';
  }
}


// Detection label colors for COCO-SSD objects
const LABEL_COLORS: Record<string, string> = {
  person: '#00d4ff',
  car: '#f59e0b',
  truck: '#f59e0b',
  bicycle: '#8b5cf6',
  motorcycle: '#8b5cf6',
  dog: '#10b981',
  cat: '#10b981',
  bird: '#10b981',
  horse: '#10b981',
  bottle: '#3b82f6',
  cup: '#3b82f6',
  chair: '#64748b',
  couch: '#64748b',
  'cell phone': '#ec4899',
  laptop: '#ec4899',
  tv: '#ec4899',
  book: '#06b6d4',
  backpack: '#f97316',
  handbag: '#f97316',
  knife: '#ef4444',
  scissors: '#ef4444',
};

export function getLabelColor(label: string): string {
  return LABEL_COLORS[label] || '#94a3b8';
}
