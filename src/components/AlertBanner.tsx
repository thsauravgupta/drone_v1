import { useState, useEffect } from 'react';
import { AlertTriangle, X, ShieldAlert, Flame } from 'lucide-react';
import type { RiskLevel } from '../types';
import { getRiskLabel, getAlertMessage } from '../types';
import type { DetectionResult } from '../types';

interface Props {
  riskLevel: RiskLevel;
  detection: DetectionResult;
  onDismiss: () => void;
}

export default function AlertBanner({ riskLevel, detection, onDismiss }: Props) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [lastRisk, setLastRisk] = useState<RiskLevel>('safe');

  useEffect(() => {
    if (riskLevel !== 'safe' && riskLevel !== lastRisk) {
      setVisible(true);
      setDismissed(false);
      setLastRisk(riskLevel);
    } else if (riskLevel === 'safe') {
      setLastRisk('safe');
    }
  }, [riskLevel, lastRisk]);

  // Auto-dismiss for 'suspicious' level
  useEffect(() => {
    if (visible && riskLevel === 'suspicious') {
      const timer = setTimeout(() => {
        setVisible(false);
        setDismissed(true);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [visible, riskLevel]);

  const handleDismiss = () => {
    setVisible(false);
    setDismissed(true);
    onDismiss();
  };

  if (!visible || dismissed || riskLevel === 'safe') return null;

  const label = getRiskLabel(riskLevel);
  const message = getAlertMessage(detection);

  const Icon = riskLevel === 'emergency' ? Flame
    : riskLevel === 'high-suspicious' ? ShieldAlert
    : AlertTriangle;

  return (
    <div
      className={`alert-banner alert-banner-${riskLevel}`}
      id="alert-banner"
      role="alert"
    >
      <div className="alert-banner-inner">
        <div className="alert-banner-icon-wrapper">
          <Icon size={22} />
        </div>
        <div className="alert-banner-content">
          <div className="alert-banner-title">
            {riskLevel === 'emergency' ? '🔴' : riskLevel === 'high-suspicious' ? '🚨' : '⚠️'}
            {' '}{label} — Suspicious Activity Detected
          </div>
          <div className="alert-banner-message">{message}</div>
          {detection.confidence > 0 && (
            <div className="alert-banner-confidence">
              Confidence: {(detection.confidence * 100).toFixed(0)}%
            </div>
          )}
        </div>
        <button
          className="alert-banner-dismiss"
          onClick={handleDismiss}
          aria-label="Dismiss alert"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
