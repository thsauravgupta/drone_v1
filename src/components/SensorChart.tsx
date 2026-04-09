import { useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { Thermometer, Droplets, Wind } from 'lucide-react';
import type { HistoricalDataPoint } from '../types';

interface Props {
  history: HistoricalDataPoint[];
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-time">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} style={{ color: entry.color }} className="chart-tooltip-row">
          <span className="chart-tooltip-dot" style={{ background: entry.color }} />
          {entry.name}: <strong>{entry.value}</strong>
        </p>
      ))}
    </div>
  );
}

const chartConfigs = [
  {
    key: 'temperature',
    title: 'Temperature',
    unit: '°C',
    color: '#00d4ff',
    gradientId: 'tempChartGrad',
    icon: Thermometer,
  },
  {
    key: 'humidity',
    title: 'Humidity',
    unit: '%',
    color: '#8b5cf6',
    gradientId: 'humChartGrad',
    icon: Droplets,
  },
  {
    key: 'airQuality',
    title: 'Air Quality',
    unit: 'PPM',
    color: '#10b981',
    gradientId: 'aqChartGrad',
    icon: Wind,
  },
] as const;

export default function SensorCharts({ history }: Props) {
  const data = useMemo(() => history, [history]);

  if (data.length < 2) {
    return (
      <div className="charts-placeholder" id="charts-section">
        <p>Collecting data for charts...</p>
      </div>
    );
  }

  return (
    <div className="charts-grid" id="charts-section">
      {chartConfigs.map((cfg) => {
        const Icon = cfg.icon;
        return (
          <div className="card chart-card" key={cfg.key}>
            <div className="card-header">
              <div className="card-icon-wrapper" style={{ background: `${cfg.color}18` }}>
                <Icon size={16} color={cfg.color} />
              </div>
              <span className="card-label">{cfg.title.toUpperCase()} HISTORY</span>
              <span className="chart-unit-badge">{cfg.unit}</span>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id={cfg.gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={cfg.color} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={cfg.color} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: '#475569', fontSize: 10 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: '#475569', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey={cfg.key}
                    name={cfg.title}
                    stroke={cfg.color}
                    strokeWidth={2}
                    fill={`url(#${cfg.gradientId})`}
                    dot={false}
                    animationDuration={500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })}
    </div>
  );
}
