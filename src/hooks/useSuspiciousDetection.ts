import { useState, useEffect, useRef, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import type {
  DetectionResult,
  SuspiciousAlert,
  RiskLevel,
  BoundingBox,
} from '../types';
import { computeRiskLevel, getAlertMessage } from '../types';

const DETECTION_INTERVAL = 800; // ms between detections
const MAX_ALERTS = 50;
const VELOCITY_THRESHOLD = 40; // px/frame to count as "running"
const MASK_FACE_RATIO_THRESHOLD = 0.35; // face region coverage heuristic

interface TrackedPerson {
  bbox: BoundingBox;
  timestamp: number;
  centerX: number;
  centerY: number;
}

let modelPromise: Promise<cocoSsd.ObjectDetection> | null = null;

function getModel(): Promise<cocoSsd.ObjectDetection> {
  if (!modelPromise) {
    modelPromise = tf.ready().then(() => cocoSsd.load({ base: 'lite_mobilenet_v2' }));
  }
  return modelPromise;
}

function generateId(): string {
  return `alert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/* ---------------------------------------------------------- */
/* Heuristic: mask detection via face-region color analysis    */
/* ---------------------------------------------------------- */
function analyzeMaskRegion(
  ctx: CanvasRenderingContext2D,
  bbox: BoundingBox,
  canvasWidth: number,
  canvasHeight: number
): { detected: boolean; confidence: number } {
  // Extract the upper portion of person bbox (face region)
  const faceX = Math.max(0, Math.round(bbox.x + bbox.width * 0.2));
  const faceY = Math.max(0, Math.round(bbox.y));
  const faceW = Math.min(Math.round(bbox.width * 0.6), canvasWidth - faceX);
  const faceH = Math.min(Math.round(bbox.height * 0.2), canvasHeight - faceY);

  if (faceW < 10 || faceH < 10) return { detected: false, confidence: 0 };

  try {
    const imageData = ctx.getImageData(faceX, faceY, faceW, faceH);
    const data = imageData.data;

    // Analyze color variance — masks tend to have uniform, non-skin colors
    let rSum = 0, gSum = 0, bSum = 0;
    let uniformPixels = 0;
    const totalPixels = data.length / 4;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      rSum += r; gSum += g; bSum += b;

      // Check for non-skin tone, uniform color regions (common in masks)
      const isSkinTone = r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15;
      const isUniform = Math.abs(r - g) < 30 && Math.abs(g - b) < 30;

      if (!isSkinTone && isUniform) uniformPixels++;
    }

    const uniformRatio = uniformPixels / totalPixels;
    const avgR = rSum / totalPixels;
    const avgG = gSum / totalPixels;
    const avgB = bSum / totalPixels;

    // Lower face region analysis (mouth/nose area — where mask would be)
    const lowerFaceY = Math.round(bbox.y + bbox.height * 0.1);
    const lowerFaceH = Math.min(Math.round(bbox.height * 0.12), canvasHeight - lowerFaceY);

    if (lowerFaceH > 5) {
      const lowerData = ctx.getImageData(faceX, lowerFaceY, faceW, lowerFaceH);
      const ld = lowerData.data;
      let lowerUniform = 0;
      const lowerTotal = ld.length / 4;

      for (let i = 0; i < ld.length; i += 4) {
        const r = ld[i], g = ld[i + 1], b = ld[i + 2];
        const isSkinTone = r > 95 && g > 40 && b > 20 && r > g && r > b;
        if (!isSkinTone) lowerUniform++;
      }

      const lowerRatio = lowerUniform / lowerTotal;

      // If lower face has significant non-skin and uniform upper → mask likely
      if (lowerRatio > MASK_FACE_RATIO_THRESHOLD && uniformRatio > 0.25) {
        const conf = Math.min(0.95, 0.5 + lowerRatio * 0.3 + uniformRatio * 0.2);
        return { detected: true, confidence: conf };
      }
    }

    // Check if there's a distinct color block (mask-like) in face region
    const hasDistinctBlock = (avgR < 180 && avgG < 180 && avgB < 180) && uniformRatio > 0.4;
    if (hasDistinctBlock) {
      return { detected: true, confidence: 0.5 + uniformRatio * 0.3 };
    }

    return { detected: false, confidence: uniformRatio * 0.3 };
  } catch {
    return { detected: false, confidence: 0 };
  }
}

/* ---------------------------------------------------------- */
/* Heuristic: running detection via bbox velocity tracking     */
/* ---------------------------------------------------------- */
function analyzeRunning(
  current: BoundingBox,
  previous: TrackedPerson | null,
  elapsed: number
): { detected: boolean; confidence: number; velocity: number } {
  if (!previous || elapsed === 0) return { detected: false, confidence: 0, velocity: 0 };

  const cx = current.x + current.width / 2;
  const cy = current.y + current.height / 2;
  const dx = cx - previous.centerX;
  const dy = cy - previous.centerY;
  const distance = Math.sqrt(dx * dx + dy * dy);

  // Normalize to per-second velocity
  const velocity = (distance / elapsed) * 1000;

  // Also check aspect ratio change (running posture)
  const aspectRatio = current.width / current.height;
  const isRunningPosture = aspectRatio > 0.45; // wider stance

  if (velocity > VELOCITY_THRESHOLD) {
    const conf = Math.min(0.95, 0.5 + (velocity - VELOCITY_THRESHOLD) / 100);
    return { detected: true, confidence: isRunningPosture ? Math.min(0.95, conf + 0.1) : conf, velocity };
  }

  return { detected: false, confidence: 0, velocity };
}

/* ---------------------------------------------------------- */
/* Simulated detection for demo mode                          */
/* ---------------------------------------------------------- */
function simulateDetection(): DetectionResult {
  const rand = Math.random();
  const now = Date.now();

  // 15% chance mask, 10% running, 5% both, 2% fire, 68% safe
  if (rand < 0.05) {
    return {
      personDetected: true,
      maskDetected: true,
      runningDetected: true,
      fireDetected: false,
      confidence: 0.75 + Math.random() * 0.2,
      boundingBoxes: [{ x: 120, y: 80, width: 180, height: 300 }],
      timestamp: now,
    };
  }
  if (rand < 0.15) {
    return {
      personDetected: true,
      maskDetected: true,
      runningDetected: false,
      fireDetected: false,
      confidence: 0.6 + Math.random() * 0.3,
      boundingBoxes: [{ x: 200, y: 100, width: 160, height: 280 }],
      timestamp: now,
    };
  }
  if (rand < 0.25) {
    return {
      personDetected: true,
      maskDetected: false,
      runningDetected: true,
      fireDetected: false,
      confidence: 0.55 + Math.random() * 0.35,
      boundingBoxes: [{ x: 100, y: 60, width: 200, height: 320 }],
      timestamp: now,
    };
  }
  if (rand < 0.27) {
    return {
      personDetected: true,
      maskDetected: false,
      runningDetected: false,
      fireDetected: true,
      confidence: 0.85 + Math.random() * 0.1,
      boundingBoxes: [{ x: 50, y: 50, width: 250, height: 350 }],
      timestamp: now,
    };
  }
  return {
    personDetected: rand < 0.6,
    maskDetected: false,
    runningDetected: false,
    fireDetected: false,
    confidence: rand < 0.6 ? 0.7 + Math.random() * 0.25 : 0,
    boundingBoxes: rand < 0.6 ? [{ x: 150, y: 90, width: 170, height: 290 }] : [],
    timestamp: now,
  };
}

/* ============================================================ */
/* Hook                                                         */
/* ============================================================ */

export interface SuspiciousDetectionState {
  detection: DetectionResult;
  riskLevel: RiskLevel;
  alerts: SuspiciousAlert[];
  modelLoaded: boolean;
  modelLoading: boolean;
  cameraActive: boolean;
  demoMode: boolean;
  totalDetections: number;
  maskCount: number;
  runningCount: number;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  toggleDemoMode: () => void;
  acknowledgeAlert: (id: string) => void;
  clearAlerts: () => void;
}

export function useSuspiciousDetection(): SuspiciousDetectionState {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modelRef = useRef<cocoSsd.ObjectDetection | null>(null);
  const prevPersonRef = useRef<TrackedPerson | null>(null);
  const detectionLoopRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);

  const [detection, setDetection] = useState<DetectionResult>({
    personDetected: false,
    maskDetected: false,
    runningDetected: false,
    fireDetected: false,
    confidence: 0,
    boundingBoxes: [],
    timestamp: Date.now(),
  });
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('safe');
  const [alerts, setAlerts] = useState<SuspiciousAlert[]>([]);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [modelLoading, setModelLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [totalDetections, setTotalDetections] = useState(0);
  const [maskCount, setMaskCount] = useState(0);
  const [runningCount, setRunningCount] = useState(0);

  // Add alert
  const pushAlert = useCallback((det: DetectionResult) => {
    const risk = computeRiskLevel(det);
    if (risk === 'safe') return;

    let type: SuspiciousAlert['type'] = 'mask';
    if (det.fireDetected) type = 'fire';
    else if (det.maskDetected && det.runningDetected) type = 'mask+running';
    else if (det.runningDetected) type = 'running';

    const alert: SuspiciousAlert = {
      id: generateId(),
      type,
      message: getAlertMessage(det),
      riskLevel: risk,
      timestamp: new Date(),
      acknowledged: false,
    };

    setAlerts(prev => [alert, ...prev].slice(0, MAX_ALERTS));
  }, []);

  const acknowledgeAlert = useCallback((id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  }, []);

  const clearAlerts = useCallback(() => setAlerts([]), []);

  const toggleDemoMode = useCallback(() => {
    setDemoMode(prev => !prev);
  }, []);

  // ---- Camera initialization ----
  useEffect(() => {
    if (demoMode) return;

    let cancelled = false;

    async function initCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraActive(true);
        }
      } catch (err) {
        console.warn('Camera not available, switching to demo mode:', err);
        setDemoMode(true);
      }
    }

    initCamera();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      setCameraActive(false);
    };
  }, [demoMode]);

  // ---- Model loading ----
  useEffect(() => {
    if (demoMode) return;

    let cancelled = false;
    setModelLoading(true);

    getModel().then(model => {
      if (cancelled) return;
      modelRef.current = model;
      setModelLoaded(true);
      setModelLoading(false);
    }).catch(err => {
      console.error('Failed to load COCO-SSD model:', err);
      setModelLoading(false);
      setDemoMode(true);
    });

    return () => { cancelled = true; };
  }, [demoMode]);

  // ---- Detection loop ----
  useEffect(() => {
    if (demoMode) {
      // Demo mode: simulate detections
      const interval = setInterval(() => {
        const simDet = simulateDetection();
        const risk = computeRiskLevel(simDet);

        setDetection(simDet);
        setRiskLevel(risk);

        if (simDet.personDetected) setTotalDetections(p => p + 1);
        if (simDet.maskDetected) setMaskCount(p => p + 1);
        if (simDet.runningDetected) setRunningCount(p => p + 1);

        if (risk !== 'safe') pushAlert(simDet);
      }, 2500);

      return () => clearInterval(interval);
    }

    if (!modelLoaded || !cameraActive) return;

    let running = true;

    async function detectFrame() {
      if (!running) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const model = modelRef.current;

      if (!video || !canvas || !model || video.readyState < 2) {
        detectionLoopRef.current = window.setTimeout(detectFrame, DETECTION_INTERVAL);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0);

      try {
        const predictions = await model.detect(canvas);
        const persons = predictions.filter(p => p.class === 'person' && p.score > 0.5);
        const now = Date.now();

        if (persons.length === 0) {
          prevPersonRef.current = null;
          const det: DetectionResult = {
            personDetected: false,
            maskDetected: false,
            runningDetected: false,
            fireDetected: false,
            confidence: 0,
            boundingBoxes: [],
            timestamp: now,
          };
          setDetection(det);
          setRiskLevel('safe');
        } else {
          const bboxes: BoundingBox[] = [];
          let anyMask = false;
          let anyRunning = false;
          let maxConf = 0;

          for (const person of persons) {
            const [x, y, w, h] = person.bbox;
            const bb: BoundingBox = { x, y, width: w, height: h };
            bboxes.push(bb);

            // Mask analysis
            const maskResult = analyzeMaskRegion(ctx, bb, canvas.width, canvas.height);
            if (maskResult.detected) anyMask = true;

            // Running analysis
            const elapsed = prevPersonRef.current
              ? now - prevPersonRef.current.timestamp : 0;
            const runResult = analyzeRunning(bb, prevPersonRef.current, elapsed);
            if (runResult.detected) anyRunning = true;

            maxConf = Math.max(maxConf, person.score, maskResult.confidence, runResult.confidence);

            // Track first person for velocity
            if (person === persons[0]) {
              prevPersonRef.current = {
                bbox: bb,
                timestamp: now,
                centerX: x + w / 2,
                centerY: y + h / 2,
              };
            }
          }

          // Check air quality for fire heuristic (high PPM > 400)
          const det: DetectionResult = {
            personDetected: true,
            maskDetected: anyMask,
            runningDetected: anyRunning,
            fireDetected: false,
            confidence: maxConf,
            boundingBoxes: bboxes,
            timestamp: now,
          };

          const risk = computeRiskLevel(det);
          setDetection(det);
          setRiskLevel(risk);

          setTotalDetections(p => p + 1);
          if (anyMask) setMaskCount(p => p + 1);
          if (anyRunning) setRunningCount(p => p + 1);

          if (risk !== 'safe') pushAlert(det);
        }
      } catch (err) {
        console.error('Detection error:', err);
      }

      if (running) {
        detectionLoopRef.current = window.setTimeout(detectFrame, DETECTION_INTERVAL);
      }
    }

    detectFrame();

    return () => {
      running = false;
      clearTimeout(detectionLoopRef.current);
    };
  }, [modelLoaded, cameraActive, demoMode, pushAlert]);

  return {
    detection,
    riskLevel,
    alerts,
    modelLoaded,
    modelLoading,
    cameraActive,
    demoMode,
    totalDetections,
    maskCount,
    runningCount,
    videoRef,
    canvasRef,
    toggleDemoMode,
    acknowledgeAlert,
    clearAlerts,
  };
}
