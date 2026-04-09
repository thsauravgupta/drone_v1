import { useMemo } from 'react';
import { Wind, ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react';
import { getAirQualityLevel, getAirQualityColor } from '../types';

interface Props { airQuality: number }

export default function AirQualityCard({ airQuality }: Props) {
  const level = useMemo(() => getAirQualityLevel(airQuality), [airQuality]);
  const color = getAirQualityColor(level);
  const pct = useMemo(() => Math.min(airQuality / 500, 1), [airQuality]);

  const Icon = level === 'Good' ? ShieldCheck : level === 'Moderate' ? ShieldAlert : ShieldX;

  return (
    <div className="card air-quality-card" id="air-quality-card" style={{ '--accent': color } as React.CSSProperties}>
      <div className="card-header">
        <div className="card-icon-wrapper" style={{ background: `${color}18` }}>
          <Wind size={18} color={color} />
        </div>
        <span className="card-label">AIR QUALITY</span>
      </div>

      <div className="aq-display">
        <div className="aq-value-row">
          <span className="aq-value" style={{ color }}>{airQuality}</span>
          <span className="aq-unit">PPM</span>
        </div>

        {/* Bar indicator */}
        <div className="aq-bar-track">
          <div className="aq-bar-fill" style={{ width: `${pct * 100}%`, background: color }} />
          {/* Threshold markers */}
          <div className="aq-marker" style={{ left: '40%' }} title="200 PPM">
            <span className="aq-marker-label">200</span>
          </div>
          <div className="aq-marker" style={{ left: '70%' }} title="350 PPM">
            <span className="aq-marker-label">350</span>
          </div>
        </div>

        <div className="aq-scale">
          <span>0</span>
          <span>250</span>
          <span>500</span>
        </div>
      </div>

      <div className="aq-status-row">
        <div className="aq-status-badge" style={{ background: `${color}18`, color }}>
          <Icon size={14} />
          <span>{level}</span>
        </div>
        <span className="aq-status-desc" style={{ color: 'var(--text-secondary)' }}>
          {level === 'Good'
            ? 'Air is clean & safe'
            : level === 'Moderate'
              ? 'Acceptable conditions'
              : 'Unhealthy — ventilate area'}
        </span>
      </div>
    </div>
  );
}
