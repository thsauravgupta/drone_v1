import { useMemo } from 'react';
import { Droplets } from 'lucide-react';

interface Props { humidity: number }

const RADIUS = 58;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CX = 70;
const CY = 70;

export default function HumidityCard({ humidity }: Props) {
  const pct = useMemo(() => Math.min(Math.max(humidity / 100, 0), 1), [humidity]);
  const dashOffset = CIRCUMFERENCE * (1 - pct);

  const color = humidity < 30 ? 'var(--amber)' : humidity < 70 ? 'var(--cyan)' : 'var(--blue)';
  const label = humidity < 30 ? 'DRY' : humidity < 60 ? 'COMFORTABLE' : humidity < 80 ? 'HUMID' : 'VERY HUMID';

  return (
    <div className="card humidity-card" id="humidity-card" style={{ '--accent': color } as React.CSSProperties}>
      <div className="card-header">
        <div className="card-icon-wrapper" style={{ background: 'var(--cyan-dim)' }}>
          <Droplets size={18} color="var(--cyan)" />
        </div>
        <span className="card-label">HUMIDITY</span>
      </div>

      <div className="circle-gauge-wrapper">
        <svg viewBox="0 0 140 140" className="circle-gauge-svg">
          <defs>
            <linearGradient id="humGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--cyan)" />
              <stop offset="100%" stopColor="var(--blue)" />
            </linearGradient>
          </defs>
          {/* Background circle */}
          <circle
            cx={CX} cy={CY} r={RADIUS}
            fill="none"
            stroke="var(--bg-tertiary)"
            strokeWidth="8"
          />
          {/* Foreground circle */}
          <circle
            cx={CX} cy={CY} r={RADIUS}
            fill="none"
            stroke="url(#humGrad)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="circle-gauge-fill"
            transform={`rotate(-90 ${CX} ${CY})`}
          />
          {/* Glow effect */}
          <circle
            cx={CX} cy={CY} r={RADIUS}
            fill="none"
            stroke="var(--cyan)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            opacity="0.15"
            filter="blur(6px)"
            transform={`rotate(-90 ${CX} ${CY})`}
          />
        </svg>
        <div className="circle-gauge-center">
          <span className="circle-gauge-value">{humidity.toFixed(1)}</span>
          <span className="circle-gauge-unit">%</span>
        </div>
      </div>

      <div className="card-footer-label">
        <span>RELATIVE HUMIDITY</span>
      </div>
      <div className="card-badge" style={{ background: `${color}18`, color }}>
        {label}
      </div>
    </div>
  );
}
