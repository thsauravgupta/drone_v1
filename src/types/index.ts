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
