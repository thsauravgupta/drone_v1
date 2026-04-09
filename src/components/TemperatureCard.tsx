import { useMemo } from 'react';
import { Thermometer } from 'lucide-react';
import { getTemperatureColor } from '../types';

interface Props { temperature: number }

const ARC_RADIUS = 74;
const ARC_LENGTH = Math.PI * ARC_RADIUS; // ≈ 232.48
const CX = 100;
const CY = 100;

// SVG arc from 180° to 0° (left to right, going upward)
const arcPath = `M ${CX - ARC_RADIUS} ${CY} A ${ARC_RADIUS} ${ARC_RADIUS} 0 0 1 ${CX + ARC_RADIUS} ${CY}`;

export default function TemperatureCard({ temperature }: Props) {
  const color = getTemperatureColor(temperature);
  const pct = useMemo(() => Math.min(Math.max(temperature / 50, 0), 1), [temperature]);
  const dashOffset = ARC_LENGTH * (1 - pct);

  const label = temperature < 15 ? 'COLD' : temperature < 25 ? 'NORMAL' : temperature < 35 ? 'WARM' : 'HOT';

  return (
    <div className="card temperature-card" id="temperature-card" style={{ '--accent': color } as React.CSSProperties}>
      <div className="card-header">
        <div className="card-icon-wrapper" style={{ background: `${color}18` }}>
          <Thermometer size={18} color={color} />
        </div>
        <span className="card-label">TEMPERATURE</span>
      </div>

      <div className="gauge-wrapper">
        <svg viewBox="0 0 200 115" className="gauge-svg">
          <defs>
            <linearGradient id="tempGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--blue)" />
              <stop offset="40%" stopColor="var(--cyan)" />
              <stop offset="70%" stopColor="var(--amber)" />
              <stop offset="100%" stopColor="var(--red)" />
            </linearGradient>
          </defs>
          {/* Background arc */}
          <path
            d={arcPath}
            fill="none"
            stroke="var(--bg-tertiary)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Foreground arc */}
          <path
            d={arcPath}
            fill="none"
            stroke="url(#tempGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={ARC_LENGTH}
            strokeDashoffset={dashOffset}
            className="gauge-fill"
          />
          {/* Tick marks */}
          {[0, 10, 20, 30, 40, 50].map((v) => {
            const angle = Math.PI - (v / 50) * Math.PI;
            const innerR = ARC_RADIUS - 16;
            const x = CX + innerR * Math.cos(angle);
            const y = CY - innerR * Math.sin(angle);
            return (
              <text
                key={v}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="gauge-tick-label"
              >
                {v}
              </text>
            );
          })}
        </svg>

        {/* Center reading */}
        <div className="gauge-reading">
          <span className="gauge-value" style={{ color }}>{temperature.toFixed(1)}</span>
          <span className="gauge-unit">°C</span>
        </div>
      </div>

      <div className="card-badge" style={{ background: `${color}18`, color }}>
        {label}
      </div>
    </div>
  );
}
