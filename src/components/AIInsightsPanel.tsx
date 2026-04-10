import {
  PersonStanding, ShieldCheck, ShieldAlert, ShieldX,
  Clock, Trash2, AlertTriangle, Flame, Activity, Users, Scan,
} from 'lucide-react';
import type { SuspiciousAlert, RiskLevel } from '../types';
import { getRiskColor, getRiskLabel, getLabelColor } from '../types';

interface Props {
  riskLevel: RiskLevel;
  runningDetected: boolean;
  confidence: number;
  totalDetections: number;
  runningCount: number;
  personCount: number;
  motionLevel: number;
  objectCounts: Record<string, number>;
  alerts: SuspiciousAlert[];
  onAcknowledge: (id: string) => void;
  onClearAlerts: () => void;
}

export default function AIInsightsPanel({
  riskLevel, runningDetected, confidence,
  totalDetections, runningCount, personCount, motionLevel, objectCounts,
  alerts, onAcknowledge, onClearAlerts,
}: Props) {
  const riskColor = getRiskColor(riskLevel);
  const riskLabel = getRiskLabel(riskLevel);
  const ShieldIcon = riskLevel === 'safe' ? ShieldCheck : riskLevel === 'suspicious' ? ShieldAlert : ShieldX;
  const objectEntries = Object.entries(objectCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="ai-insights-grid" id="ai-insights">
      {/* Detection Status Card */}
      <div className="card ai-status-card" style={{ '--accent': riskColor } as React.CSSProperties}>
        <div className="card-header">
          <div className="card-icon-wrapper" style={{ background: `${riskColor}18` }}>
            <ShieldIcon size={18} color={riskColor} />
          </div>
          <span className="card-label">THREAT ANALYSIS</span>
          <div className={`ai-risk-badge risk-badge-${riskLevel}`}
            style={{ background: `${riskColor}18`, color: riskColor }}>
            {riskLabel}
          </div>
        </div>

        {/* Risk gauge */}
        <div className="ai-risk-display">
          <div className="ai-risk-gauge">
            <svg viewBox="0 0 120 70" className="ai-risk-svg">
              <defs>
                <linearGradient id="riskGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="var(--emerald)" />
                  <stop offset="33%" stopColor="var(--amber)" />
                  <stop offset="66%" stopColor="var(--red)" />
                  <stop offset="100%" stopColor="#ff1744" />
                </linearGradient>
              </defs>
              <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="var(--bg-tertiary)" strokeWidth="8" strokeLinecap="round" />
              <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="url(#riskGradient)" strokeWidth="8" strokeLinecap="round"
                strokeDasharray="157"
                strokeDashoffset={157 * (1 - (
                  riskLevel === 'safe' ? 0.1
                  : riskLevel === 'suspicious' ? 0.4
                  : riskLevel === 'high-suspicious' ? 0.75
                  : 1.0
                ))}
                style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </svg>
            <div className="ai-risk-center">
              <span className="ai-risk-value" style={{ color: riskColor }}>{riskLabel}</span>
            </div>
          </div>
        </div>

        {/* Detection indicators */}
        <div className="ai-detections-list">

          <div className={`ai-detect-row ${runningDetected ? 'active' : ''}`}>
            <div className={`ai-detect-indicator ${runningDetected ? 'detected' : ''}`} />
            <PersonStanding size={16} />
            <span className="ai-detect-label">Running Detection</span>
            <span className={`ai-detect-status ${runningDetected ? 'detected' : 'clear'}`}>
              {runningDetected ? 'DETECTED' : 'CLEAR'}
            </span>
          </div>
          <div className={`ai-detect-row ${personCount >= 5 ? 'active' : ''}`}>
            <div className={`ai-detect-indicator ${personCount >= 5 ? 'detected' : ''}`} />
            <Users size={16} />
            <span className="ai-detect-label">Crowd Detection ({personCount} persons)</span>
            <span className={`ai-detect-status ${personCount >= 5 ? 'detected' : 'clear'}`}>
              {personCount >= 5 ? 'CROWD' : personCount > 0 ? `${personCount}` : 'NONE'}
            </span>
          </div>
          <div className={`ai-detect-row ${motionLevel > 60 ? 'active' : ''}`}>
            <div className={`ai-detect-indicator ${motionLevel > 60 ? 'detected' : ''}`} />
            <Activity size={16} />
            <span className="ai-detect-label">Motion Level</span>
            <span className={`ai-detect-status ${motionLevel > 60 ? 'detected' : 'clear'}`}>
              {motionLevel}%
            </span>
          </div>

          {/* Confidence bar */}
          {confidence > 0 && (
            <div className="ai-confidence-bar-wrapper">
              <span className="ai-confidence-label">Confidence</span>
              <div className="ai-confidence-track">
                <div className="ai-confidence-fill" style={{ width: `${confidence * 100}%`, background: riskColor }} />
              </div>
              <span className="ai-confidence-value" style={{ color: riskColor }}>
                {(confidence * 100).toFixed(0)}%
              </span>
            </div>
          )}
        </div>

        {/* Object detection summary */}
        {objectEntries.length > 0 && (
          <div className="ai-objects-summary">
            <div className="ai-objects-header">
              <Scan size={13} />
              <span>Detected Objects</span>
              <span className="ai-objects-total">{objectEntries.reduce((s, [, c]) => s + c, 0)}</span>
            </div>
            <div className="ai-objects-tags">
              {objectEntries.map(([label, count]) => (
                <span key={label} className="ai-object-tag" style={{
                  borderColor: getLabelColor(label),
                  color: getLabelColor(label),
                }}>
                  <span className="ai-object-dot" style={{ background: getLabelColor(label) }} />
                  {label}{count > 1 ? ` ×${count}` : ''}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="ai-stats-row">
          <div className="ai-stat">
            <span className="ai-stat-value">{totalDetections}</span>
            <span className="ai-stat-label">Total Scans</span>
          </div>

          <div className="ai-stat">
            <span className="ai-stat-value" style={{ color: runningCount > 0 ? 'var(--amber)' : undefined }}>{runningCount}</span>
            <span className="ai-stat-label">Running Events</span>
          </div>
        </div>
      </div>

      {/* Alert History Card */}
      <div className="card ai-history-card">
        <div className="card-header">
          <div className="card-icon-wrapper" style={{ background: 'var(--red-dim)' }}>
            <AlertTriangle size={18} color="var(--red)" />
          </div>
          <span className="card-label">ALERT HISTORY</span>
          {alerts.length > 0 && (
            <button className="btn btn-sm btn-ghost ai-clear-btn" onClick={onClearAlerts}>
              <Trash2 size={12} /> Clear
            </button>
          )}
        </div>
        <div className="ai-alert-list">
          {alerts.length === 0 ? (
            <div className="ai-alert-empty">
              <ShieldCheck size={32} strokeWidth={1} />
              <p>No alerts recorded</p>
              <span>Alerts appear here when suspicious activity is detected</span>
            </div>
          ) : (
            alerts.map(alert => (
              <div key={alert.id}
                className={`ai-alert-item ${alert.acknowledged ? 'acknowledged' : ''} risk-${alert.riskLevel}`}
                onClick={() => !alert.acknowledged && onAcknowledge(alert.id)}>
                <div className="ai-alert-item-icon">
                  {alert.type === 'fire' ? <Flame size={14} />
                    : alert.type === 'crowd' ? <Users size={14} />
                    : <AlertTriangle size={14} />}
                </div>
                <div className="ai-alert-item-content">
                  <span className="ai-alert-item-msg">{alert.message}</span>
                  <div className="ai-alert-item-meta">
                    <Clock size={10} />
                    <span>{alert.timestamp.toLocaleTimeString()}</span>
                    <span className={`ai-alert-item-risk risk-text-${alert.riskLevel}`}>
                      {alert.riskLevel.toUpperCase().replace('-', ' ')}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
