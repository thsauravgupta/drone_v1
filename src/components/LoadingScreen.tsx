import { useEffect, useState } from 'react';

export default function LoadingScreen({ onFinish }: { onFinish: () => void }) {
  const [progress, setProgress] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const start = Date.now();
    const duration = 2400;
    const tick = () => {
      const elapsed = Date.now() - start;
      const p = Math.min(elapsed / duration, 1);
      setProgress(p);
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        setFadeOut(true);
        setTimeout(onFinish, 600);
      }
    };
    requestAnimationFrame(tick);
  }, [onFinish]);

  return (
    <div className={`loading-screen ${fadeOut ? 'fade-out' : ''}`} id="loading-screen">
      {/* Background grid */}
      <div className="loading-grid" />

      {/* Pulsing rings */}
      <div className="loading-rings">
        <div className="ring ring-1" />
        <div className="ring ring-2" />
        <div className="ring ring-3" />
      </div>

      {/* Drone SVG */}
      <svg className="loading-drone" viewBox="0 0 120 80" fill="none">
        {/* Body */}
        <ellipse cx="60" cy="44" rx="14" ry="7" stroke="var(--cyan)" strokeWidth="1.5" />
        {/* Camera lens */}
        <circle cx="60" cy="48" r="3" stroke="var(--cyan)" strokeWidth="1" />
        <circle cx="60" cy="48" r="1" fill="var(--cyan)" />
        {/* Arms */}
        <line x1="46" y1="40" x2="24" y2="28" stroke="var(--cyan)" strokeWidth="1.5" />
        <line x1="74" y1="40" x2="96" y2="28" stroke="var(--cyan)" strokeWidth="1.5" />
        <line x1="46" y1="48" x2="24" y2="60" stroke="var(--cyan)" strokeWidth="1.5" />
        <line x1="74" y1="48" x2="96" y2="60" stroke="var(--cyan)" strokeWidth="1.5" />
        {/* Motor mounts */}
        <circle cx="24" cy="28" r="3" fill="var(--bg-secondary)" stroke="var(--cyan)" strokeWidth="1" />
        <circle cx="96" cy="28" r="3" fill="var(--bg-secondary)" stroke="var(--cyan)" strokeWidth="1" />
        <circle cx="24" cy="60" r="3" fill="var(--bg-secondary)" stroke="var(--cyan)" strokeWidth="1" />
        <circle cx="96" cy="60" r="3" fill="var(--bg-secondary)" stroke="var(--cyan)" strokeWidth="1" />
        {/* Propellers (dashed circles that spin via CSS) */}
        <circle className="propeller" cx="24" cy="28" r="12" stroke="var(--cyan)" strokeWidth="0.8" strokeDasharray="6 4" opacity="0.6" />
        <circle className="propeller propeller-reverse" cx="96" cy="28" r="12" stroke="var(--cyan)" strokeWidth="0.8" strokeDasharray="6 4" opacity="0.6" />
        <circle className="propeller propeller-reverse" cx="24" cy="60" r="12" stroke="var(--cyan)" strokeWidth="0.8" strokeDasharray="6 4" opacity="0.6" />
        <circle className="propeller" cx="96" cy="60" r="12" stroke="var(--cyan)" strokeWidth="0.8" strokeDasharray="6 4" opacity="0.6" />
      </svg>

      {/* Title */}
      <h1 className="loading-title">BIO-DRONE</h1>
      <p className="loading-subtitle">Environmental Monitoring System</p>

      {/* Progress */}
      <div className="loading-progress-track">
        <div className="loading-progress-fill" style={{ width: `${progress * 100}%` }} />
      </div>
      <p className="loading-status">
        {progress < 0.3
          ? 'INITIALIZING TELEMETRY...'
          : progress < 0.6
            ? 'CONNECTING TO SENSORS...'
            : progress < 0.9
              ? 'LOADING DASHBOARD...'
              : 'SYSTEMS READY'}
      </p>
    </div>
  );
}
