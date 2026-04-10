import { useEffect, useRef, useCallback } from 'react';
import {
  Eye, Zap, ToggleLeft, ToggleRight, Shield,
} from 'lucide-react';
import type { SuspiciousDetectionState } from '../hooks/useSuspiciousDetection';
import { getRiskColor, getRiskLabel } from '../types';

interface Props {
  state: SuspiciousDetectionState;
}

export default function SuspiciousDetectionCamera({ state }: Props) {
  const {
    detection, riskLevel, modelLoaded, modelLoading,
    cameraActive, demoMode, videoRef, canvasRef, toggleDemoMode,
  } = state;

  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);

  const riskColor = getRiskColor(riskLevel);
  const riskLabel = getRiskLabel(riskLevel);

  // Draw bounding boxes and overlays on the overlay canvas
  const drawOverlays = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Match canvas to video dimensions
    const rect = canvas.parentElement?.getBoundingClientRect();
    if (rect) {
      canvas.width = rect.width;
      canvas.height = rect.height;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (detection.boundingBoxes.length === 0 || demoMode) return;

    // Scale factors
    const scaleX = canvas.width / (video.videoWidth || 640);
    const scaleY = canvas.height / (video.videoHeight || 480);

    for (const bbox of detection.boundingBoxes) {
      const x = bbox.x * scaleX;
      const y = bbox.y * scaleY;
      const w = bbox.width * scaleX;
      const h = bbox.height * scaleY;

      // Box color based on risk
      const color = riskLevel === 'safe' ? '#10b981'
        : riskLevel === 'suspicious' ? '#f59e0b'
        : '#ef4444';

      // Draw bounding box
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.strokeRect(x, y, w, h);

      // Corner brackets
      const cornerLen = 15;
      ctx.lineWidth = 3;

      // Top-left
      ctx.beginPath();
      ctx.moveTo(x, y + cornerLen);
      ctx.lineTo(x, y);
      ctx.lineTo(x + cornerLen, y);
      ctx.stroke();

      // Top-right
      ctx.beginPath();
      ctx.moveTo(x + w - cornerLen, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + cornerLen);
      ctx.stroke();

      // Bottom-left
      ctx.beginPath();
      ctx.moveTo(x, y + h - cornerLen);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + cornerLen, y + h);
      ctx.stroke();

      // Bottom-right
      ctx.beginPath();
      ctx.moveTo(x + w - cornerLen, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w, y + h - cornerLen);
      ctx.stroke();

      // Label
      const label = riskLevel === 'safe' ? 'PERSON'
        : detection.maskDetected && detection.runningDetected ? 'MASK + RUNNING'
        : detection.maskDetected ? 'MASK DETECTED'
        : detection.runningDetected ? 'RUNNING'
        : 'SUSPICIOUS';

      ctx.font = '600 11px "Inter", sans-serif';
      const textWidth = ctx.measureText(label).width;
      ctx.fillStyle = color;
      ctx.fillRect(x, y - 20, textWidth + 16, 20);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, x + 8, y - 6);

      // Confidence
      if (detection.confidence > 0) {
        const confText = `${(detection.confidence * 100).toFixed(0)}%`;
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillStyle = `${color}cc`;
        ctx.fillText(confText, x + w - 35, y + h - 8);
      }
    }

    animationRef.current = requestAnimationFrame(drawOverlays);
  }, [detection, riskLevel, demoMode, videoRef]);

  useEffect(() => {
    if (cameraActive && !demoMode) {
      animationRef.current = requestAnimationFrame(drawOverlays);
      return () => cancelAnimationFrame(animationRef.current);
    }
  }, [cameraActive, demoMode, drawOverlays]);

  return (
    <div
      className={`card camera-card ai-camera-card ${riskLevel !== 'safe' ? 'ai-camera-alert' : ''}`}
      id="ai-camera-section"
      style={{ '--accent': riskColor } as React.CSSProperties}
    >
      <div className="card-header">
        <div className="card-icon-wrapper" style={{ background: 'var(--purple-dim)' }}>
          <Eye size={18} color="var(--purple)" />
        </div>
        <span className="card-label">AI SURVEILLANCE CAMERA</span>

        {/* Risk badge */}
        <div
          className={`ai-cam-risk-badge risk-${riskLevel}`}
          style={{ background: `${riskColor}18`, color: riskColor }}
        >
          <Shield size={12} />
          {riskLabel}
        </div>

        {/* Live badge */}
        <div className={`camera-live-badge ${riskLevel !== 'safe' ? 'alert-active' : ''}`}>
          <span className="live-dot" />
          {cameraActive ? 'LIVE' : demoMode ? 'DEMO' : 'OFFLINE'}
        </div>
      </div>

      {/* Camera frame */}
      <div className={`camera-frame ai-camera-frame risk-frame-${riskLevel}`}>
        {cameraActive && !demoMode ? (
          <>
            <video
              ref={videoRef}
              className="camera-stream"
              autoPlay
              playsInline
              muted
            />
            <canvas
              ref={canvasRef}
              style={{ display: 'none' }}
            />
            <canvas
              ref={overlayCanvasRef}
              className="ai-overlay-canvas"
            />
          </>
        ) : demoMode ? (
          <div className="camera-demo-mode">
            <div className="demo-grid-bg" />
            <div className="demo-content">
              <Zap size={40} className="demo-icon" />
              <p className="demo-title">AI DEMO MODE</p>
              <p className="demo-subtitle">Simulating detections</p>

              {/* Simulated detection visualization */}
              {detection.personDetected && (
                <div className={`demo-detection-box risk-${riskLevel}`}>
                  <div className="demo-bbox" style={{ borderColor: riskColor }}>
                    <div className="demo-bbox-label" style={{ background: riskColor }}>
                      {detection.maskDetected && detection.runningDetected
                        ? '🚨 MASK + RUNNING'
                        : detection.maskDetected
                          ? '⚠️ MASK DETECTED'
                          : detection.runningDetected
                            ? '⚠️ RUNNING'
                            : '👤 PERSON'}
                    </div>
                    <div className="demo-person-silhouette">
                      <svg viewBox="0 0 60 100" fill="currentColor" opacity="0.3">
                        <circle cx="30" cy="15" r="12" />
                        <path d="M15 30 h30 v35 h-10 v30 h-10 v-30 h-10 z" />
                      </svg>
                    </div>
                    <span className="demo-conf" style={{ color: riskColor }}>
                      {(detection.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Scanline overlay */}
            <div className="camera-scanline" />
          </div>
        ) : (
          <div className="camera-offline">
            <Eye size={48} strokeWidth={1} />
            <p>{modelLoading ? 'Loading AI model...' : 'Camera initializing...'}</p>
            <span>
              {modelLoading
                ? 'Downloading COCO-SSD model (~5MB)'
                : 'Grant camera permission when prompted'}
            </span>
          </div>
        )}

        {/* Corner brackets — color changes with risk */}
        <div className="camera-corner camera-corner-tl" style={{ borderColor: riskColor }} />
        <div className="camera-corner camera-corner-tr" style={{ borderColor: riskColor }} />
        <div className="camera-corner camera-corner-bl" style={{ borderColor: riskColor }} />
        <div className="camera-corner camera-corner-br" style={{ borderColor: riskColor }} />
      </div>

      {/* Controls */}
      <div className="camera-controls ai-camera-controls">
        <div className="ai-camera-status">
          <div className={`ai-status-indicator ${modelLoaded || demoMode ? 'active' : ''}`}>
            <span className="ai-status-dot" />
            <span>{modelLoaded ? 'AI Model Ready' : modelLoading ? 'Loading Model...' : demoMode ? 'Demo Mode' : 'Initializing'}</span>
          </div>
        </div>

        <button
          className={`btn btn-sm ${demoMode ? 'btn-primary' : 'btn-ghost'}`}
          onClick={toggleDemoMode}
          id="toggle-demo-mode"
          title={demoMode ? 'Switch to Live Camera' : 'Switch to Demo Mode'}
        >
          {demoMode ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
          {demoMode ? 'Demo ON' : 'Demo OFF'}
        </button>
      </div>
    </div>
  );
}
