import { useState, useEffect, useCallback } from 'react';
import type { DetectionResult, SuspiciousAlert, RiskLevel } from '../types';
import { computeRiskLevel, getAlertMessage } from '../types';

const MAX_ALERTS = 50;
const POLL_INTERVAL = 1000;
const BACKEND_URL = 'http://localhost:5000';

function generateId(): string {
  return `alert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface SuspiciousDetectionState {
  detection: DetectionResult;
  riskLevel: RiskLevel;
  alerts: SuspiciousAlert[];
  cameraActive: boolean;
  totalDetections: number;
  runningCount: number;
  acknowledgeAlert: (id: string) => void;
  clearAlerts: () => void;
}

const EMPTY_DETECTION: DetectionResult = {
  personDetected: false, personCount: 0,
  runningDetected: false, fireDetected: false,
  confidence: 0, boundingBoxes: [], objectCounts: {},
  motionLevel: 0, timestamp: Date.now(),
};

export function useSuspiciousDetection(): SuspiciousDetectionState {
  const [detection, setDetection] = useState<DetectionResult>(EMPTY_DETECTION);
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('safe');
  const [alerts, setAlerts] = useState<SuspiciousAlert[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [totalDetections, setTotalDetections] = useState(0);
  const [runningCount, setRunningCount] = useState(0);

  const pushAlert = useCallback((det: DetectionResult) => {
    const risk = computeRiskLevel(det);
    if (risk === 'safe') return;

    let type: SuspiciousAlert['type'] = 'running';
    if (det.fireDetected) type = 'fire';
    else if (det.runningDetected) type = 'running';
    else if (det.personCount >= 5) type = 'crowd';
    else if (det.motionLevel > 80) type = 'motion';

    const alert: SuspiciousAlert = {
      id: generateId(), 
      type,
      message: getAlertMessage(det),
      riskLevel: risk,
      timestamp: new Date(),
      acknowledged: false,
    };
    
    setAlerts(prev => {
      // Don't spam same alert over and over
      if (prev.length > 0 && prev[0].type === type && (new Date().getTime() - prev[0].timestamp.getTime()) < 5000) {
        return prev;
      }
      return [alert, ...prev].slice(0, MAX_ALERTS);
    });
  }, []);

  const acknowledgeAlert = useCallback((id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  }, []);

  const clearAlerts = useCallback(() => setAlerts([]), []);

  useEffect(() => {
    let active = true;

    async function pollPythonBackend() {
      try {
        const res = await fetch(`${BACKEND_URL}/ai_status`);
        
        if (!res.ok) throw new Error('Backend err');
        const data = await res.json();
        
        if (!active) return;
        
        const det: DetectionResult = {
          personDetected: data.personDetected,
          personCount: data.personCount,
          runningDetected: data.runningDetected,
          fireDetected: data.fireDetected,
          confidence: data.confidence,
          boundingBoxes: [], // Handled entirely by backend visualization now
          objectCounts: data.objectCounts || {},
          motionLevel: data.motionLevel || 0,
          timestamp: data.timestamp,
          frameData: data.frameData,
        };

        const risk = computeRiskLevel(det);
        setDetection(det);
        setRiskLevel(risk);
        setCameraActive(true);
        
        if (det.personDetected) setTotalDetections(p => p + 1);
        if (det.runningDetected) setRunningCount(p => p + 1);
        if (risk !== 'safe') pushAlert(det);
        
      } catch (err) {
        if (active) setCameraActive(false);
      }
    }

    pollPythonBackend();
    const id = setInterval(pollPythonBackend, POLL_INTERVAL);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [pushAlert]);

  return {
    detection, riskLevel, alerts,
    cameraActive,
    totalDetections, runningCount,
    acknowledgeAlert, clearAlerts,
  };
}
