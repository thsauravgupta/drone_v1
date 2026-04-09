import { useState, useEffect, useRef, useCallback } from 'react';
import type { SensorData, HistoricalDataPoint, ConnectionStatus } from '../types';

const POLL_INTERVAL = 2000;
const MAX_HISTORY = 30;

/* ---------- simulated data for demo / when ESP32 is offline ---------- */
let simTemp = 25;
let simHumidity = 55;
let simAQ = 250;

function simulateSensorData(): SensorData {
  // gentle random walk for realism
  simTemp += (Math.random() - 0.48) * 1.2;
  simTemp = Math.max(10, Math.min(45, simTemp));

  simHumidity += (Math.random() - 0.5) * 2;
  simHumidity = Math.max(20, Math.min(95, simHumidity));

  simAQ += (Math.random() - 0.5) * 30;
  simAQ = Math.max(50, Math.min(500, simAQ));

  return {
    temperature: +simTemp.toFixed(1),
    humidity: +simHumidity.toFixed(1),
    airQuality: Math.round(simAQ),
    cameraURL: '',
  };
}

/* ---------- hook ---------- */
export function useSensorData(apiUrl: string) {
  const [data, setData] = useState<SensorData | null>(null);
  const [history, setHistory] = useState<HistoricalDataPoint[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const failCount = useRef(0);

  const pushHistory = useCallback((d: SensorData) => {
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour12: false });
    setHistory(prev => [
      ...prev.slice(-(MAX_HISTORY - 1)),
      { time, temperature: d.temperature, humidity: d.humidity, airQuality: d.airQuality },
    ]);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${apiUrl}/sensor-data`, {
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: SensorData = await res.json();
      failCount.current = 0;
      setData(json);
      setStatus('connected');
      setError(null);
      setLastUpdated(new Date());
      pushHistory(json);
    } catch {
      failCount.current++;
      setStatus('disconnected');
      if (failCount.current === 1) {
        setError('ESP32 device not reachable — showing simulated data.');
      }
      const sim = simulateSensorData();
      setData(sim);
      setLastUpdated(new Date());
      pushHistory(sim);
    }
  }, [apiUrl, pushHistory]);

  useEffect(() => {
    fetchData();
    const id = setInterval(fetchData, POLL_INTERVAL);
    return () => clearInterval(id);
  }, [fetchData]);

  return { data, history, status, lastUpdated, error };
}
