import { Shield } from 'lucide-react';
import type { RiskLevel } from '../types';
import { getRiskColor, getRiskLabel } from '../types';

interface Props {
  riskLevel: RiskLevel;
}

export default function RiskBadge({ riskLevel }: Props) {
  const color = getRiskColor(riskLevel);
  const label = getRiskLabel(riskLevel);

  return (
    <div
      className={`risk-badge-header risk-badge-${riskLevel}`}
      id="risk-badge"
      style={{
        background: `${color}18`,
        color,
        borderColor: `${color}33`,
      }}
    >
      <Shield size={13} />
      <span className={`risk-badge-dot ${riskLevel !== 'safe' ? 'pulsing' : ''}`}
        style={{ background: color }}
      />
      <span className="risk-badge-label">{label}</span>
    </div>
  );
}
