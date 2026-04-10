import { Eye, Shield, Users, Activity } from 'lucide-react';
import type { SuspiciousDetectionState } from '../hooks/useSuspiciousDetection';
import { getRiskColor, getRiskLabel } from '../types';

interface Props {
  state: SuspiciousDetectionState;
}

export default function SuspiciousDetectionCamera({ state }: Props) {
  const {
    detection, riskLevel, cameraActive,
  } = state;

  const riskColor = getRiskColor(riskLevel);
  const riskLabel = getRiskLabel(riskLevel);

  // Object count summary
  const objectEntries = Object.entries(detection.objectCounts);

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
        <span className="card-label">PYTHON BACKEND SURVEILLANCE</span>

        <div className={`ai-cam-risk-badge risk-${riskLevel}`}
          style={{ background: `${riskColor}18`, color: riskColor }}>
          <Shield size={12} />
          {riskLabel}
        </div>

        <div className={`camera-live-badge ${riskLevel !== 'safe' ? 'alert-active' : ''}`}>
          <span className="live-dot" />
          {cameraActive ? 'LIVE (PYTHON)' : 'OFFLINE'}
        </div>
      </div>

      <div className={`camera-frame ai-camera-frame risk-frame-${riskLevel}`}>
        {/* Python Base64 Render */}
        {cameraActive && detection.frameData && (
          <img
            src={`data:image/jpeg;base64,${detection.frameData}`}
            className="camera-stream"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            alt="AI Surveillance Feed"
          />
        )}

        {/* Offline / loading */}
        {(!cameraActive || !detection.frameData) && (
          <div className="camera-offline">
            <Eye size={48} strokeWidth={1} />
            <p>Initializing Python Backend...</p>
            <span>Run 'python app.py' in the backend directory</span>
          </div>
        )}

        {/* Scanline for live mode */}
        {cameraActive && <div className="camera-scanline" />}

        {/* Corner brackets — color changes with risk */}
        <div className="camera-corner camera-corner-tl" style={{ borderColor: riskColor }} />
        <div className="camera-corner camera-corner-tr" style={{ borderColor: riskColor }} />
        <div className="camera-corner camera-corner-bl" style={{ borderColor: riskColor }} />
        <div className="camera-corner camera-corner-br" style={{ borderColor: riskColor }} />
      </div>

      {/* Bottom: controls + object summary */}
      <div className="camera-controls ai-camera-controls">
        <div className="ai-camera-status">
          <div className={`ai-status-indicator ${cameraActive ? 'active' : ''}`}>
            <span className="ai-status-dot" />
            <span>{cameraActive ? 'YOLOv8 Active' : 'Connecting...'}</span>
          </div>

          {detection.personCount > 0 && (
            <div className="ai-person-count">
              <Users size={13} />
              <span>{detection.personCount}</span>
            </div>
          )}

          {detection.motionLevel > 0 && (
            <div className="ai-motion-badge" style={{
              color: detection.motionLevel > 60 ? 'var(--amber)' : 'var(--text-muted)',
            }}>
              <Activity size={13} />
              <span>{detection.motionLevel}%</span>
            </div>
          )}
        </div>

        <div className="ai-camera-right-controls">
          {/* Object count tags */}
          {objectEntries.length > 0 && (
            <div className="ai-object-tags">
              {objectEntries.slice(0, 5).map(([label, count]) => (
                <span key={label} className="ai-obj-tag">
                  {label}{count > 1 ? ` ×${count}` : ''}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
