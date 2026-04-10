import { useState, useEffect } from 'react';
import { BrainCircuit, Flame, ThermometerSun, ShieldCheck, ShieldAlert, Activity } from 'lucide-react';
import type { SensorAIResult } from '../types';
import { getComfortColor } from '../types';

interface Props {
  temperature: number;
  humidity: number;
  airQuality: number;
}

const BACKEND_URL = 'http://localhost:5000';

export default function SensorAIPanel({ temperature, humidity, airQuality }: Props) {
  const [result, setResult] = useState<SensorAIResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function analyze() {
      try {
        const res = await fetch(`${BACKEND_URL}/analyze_sensor`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ temperature, humidity, airQuality }),
        });
        if (!res.ok) throw new Error('API Error');
        const data = await res.json();
        if (active) { setResult(data); setLoading(false); }
      } catch { /* backend offline */ }
    }
    const id = setTimeout(analyze, 800);
    return () => { active = false; clearTimeout(id); };
  }, [temperature, humidity, airQuality]);

  if (loading || !result) {
    return (
      <div className="card sensor-ai-card sensor-ai-loading">
        <BrainCircuit className="pulse-icon" size={28} />
        <p>Connecting to ML Engine...</p>
      </div>
    );
  }

  const { comfortLevel, comfortScore, fireRisk, fireRiskScore, environmentRisk, recommendations } = result;
  const comfortColor = getComfortColor(comfortLevel);
  const fireColor = fireRiskScore > 50 ? '#ff1744' : fireRiskScore > 20 ? '#ffab00' : '#00e676';
  const envColor = environmentRisk > 60 ? '#ff1744' : environmentRisk > 30 ? '#ffab00' : '#00e676';
  const isAlert = comfortLevel === 'Dangerous' || fireRisk === 'Critical' || fireRisk === 'High';

  return (
    <div className={`card sensor-ai-card ${isAlert ? 'sensor-ai-alert' : ''}`}>
      {/* Header */}
      <div className="card-header">
        <div className="card-icon-wrapper" style={{ background: 'rgba(168, 85, 247, 0.12)' }}>
          <BrainCircuit size={18} color="#a855f7" />
        </div>
        <span className="card-label">RANDOM FOREST ML ENGINE</span>
        <div className="sensor-ai-badge" style={{ color: envColor, background: `${envColor}15` }}>
          {environmentRisk > 60 ? <ShieldAlert size={12} /> : <ShieldCheck size={12} />}
          Risk {environmentRisk}%
        </div>
      </div>

      {/* Main Grid */}
      <div className="sensor-ai-grid">

        {/* ── Big Gauges Row ───────────────────── */}
        <div className="sensor-ai-gauges">
          {/* Comfort Gauge */}
          <div className="sensor-ai-gauge">
            <div className="gauge-ring" style={{ '--gauge-color': comfortColor, '--gauge-pct': `${comfortScore}%` } as React.CSSProperties}>
              <ThermometerSun size={20} style={{ color: comfortColor }} />
            </div>
            <div className="gauge-info">
              <span className="gauge-value" style={{ color: comfortColor }}>{comfortLevel}</span>
              <span className="gauge-label">Comfort Model</span>
              <span className="gauge-score">{comfortScore}% confidence</span>
            </div>
          </div>

          {/* Fire Risk Gauge */}
          <div className="sensor-ai-gauge">
            <div className="gauge-ring" style={{ '--gauge-color': fireColor, '--gauge-pct': `${fireRiskScore}%` } as React.CSSProperties}>
              <Flame size={20} style={{ color: fireColor }} />
            </div>
            <div className="gauge-info">
              <span className="gauge-value" style={{ color: fireColor }}>{fireRisk}</span>
              <span className="gauge-label">Fire Risk Model</span>
              <span className="gauge-score">{fireRiskScore}% likelihood</span>
            </div>
          </div>

          {/* Environment Risk Gauge */}
          <div className="sensor-ai-gauge">
            <div className="gauge-ring" style={{ '--gauge-color': envColor, '--gauge-pct': `${environmentRisk}%` } as React.CSSProperties}>
              <Activity size={20} style={{ color: envColor }} />
            </div>
            <div className="gauge-info">
              <span className="gauge-value" style={{ color: envColor }}>{environmentRisk}%</span>
              <span className="gauge-label">Overall Risk</span>
              <span className="gauge-score">Composite score</span>
            </div>
          </div>
        </div>

        {/* ── Progress Bars ────────────────────── */}
        <div className="sensor-ai-bars">
          <div className="sai-bar-item">
            <div className="sai-bar-head">
              <span>Environment Risk</span>
              <span style={{ color: envColor }}>{environmentRisk}%</span>
            </div>
            <div className="sai-bar-track"><div className="sai-bar-fill" style={{ width: `${environmentRisk}%`, background: `linear-gradient(90deg, ${envColor}88, ${envColor})` }} /></div>
          </div>
          <div className="sai-bar-item">
            <div className="sai-bar-head">
              <span>Comfort Confidence</span>
              <span style={{ color: comfortColor }}>{comfortScore}%</span>
            </div>
            <div className="sai-bar-track"><div className="sai-bar-fill" style={{ width: `${comfortScore}%`, background: `linear-gradient(90deg, ${comfortColor}88, ${comfortColor})` }} /></div>
          </div>
          <div className="sai-bar-item">
            <div className="sai-bar-head">
              <span>Fire Likelihood</span>
              <span style={{ color: fireColor }}>{fireRiskScore}%</span>
            </div>
            <div className="sai-bar-track"><div className="sai-bar-fill" style={{ width: `${fireRiskScore}%`, background: `linear-gradient(90deg, ${fireColor}88, ${fireColor})` }} /></div>
          </div>
        </div>

        {/* ── Recommendations ──────────────────── */}
        <div className="sensor-ai-recs">
          {recommendations.map((rec, i) => (
            <div key={i} className={`sai-rec ${rec.includes('⚠️') || rec.includes('🚨') ? 'sai-rec-warn' : 'sai-rec-ok'}`}>
              {rec}
            </div>
          ))}
        </div>

        {/* ── Input summary ────────────────────── */}
        <div className="sensor-ai-inputs">
          <span className="sai-input-chip">🌡 {temperature.toFixed(1)}°C</span>
          <span className="sai-input-chip">💧 {humidity.toFixed(1)}%</span>
          <span className="sai-input-chip">🌫 AQ {airQuality}</span>
          <span className="sai-input-chip sai-model-chip">sklearn RandomForest</span>
        </div>
      </div>
    </div>
  );
}
