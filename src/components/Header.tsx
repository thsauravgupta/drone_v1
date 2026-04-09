import { Wifi, WifiOff, Radio } from 'lucide-react';
import type { ConnectionStatus } from '../types';

interface HeaderProps {
  status: ConnectionStatus;
  lastUpdated: Date | null;
  error: string | null;
}

export default function Header({ status, lastUpdated, error }: HeaderProps) {
  const statusLabel =
    status === 'connected' ? 'ONLINE' : status === 'connecting' ? 'CONNECTING' : 'SIMULATED';
  const statusClass =
    status === 'connected' ? 'status-online' : status === 'connecting' ? 'status-connecting' : 'status-offline';

  return (
    <header className="header" id="header">
      <div className="header-inner">
        {/* Left: Logo & Title */}
        <div className="header-brand">
          <div className="header-icon-wrapper">
            <Radio size={22} className="header-icon" />
          </div>
          <div>
            <h1 className="header-title">BIO-DRONE</h1>
            <p className="header-tagline">Environmental Monitoring Dashboard</p>
          </div>
        </div>

        {/* Right: Status & Time */}
        <div className="header-meta">
          {error && (
            <div className="header-warning" id="connection-warning">
              <WifiOff size={14} />
              <span>{error}</span>
            </div>
          )}
          <div className={`header-status ${statusClass}`} id="drone-status">
            <span className="status-dot" />
            {status === 'connected' ? <Wifi size={14} /> : <WifiOff size={14} />}
            <span className="status-label">{statusLabel}</span>
          </div>
          {lastUpdated && (
            <span className="header-timestamp" id="last-updated">
              {lastUpdated.toLocaleTimeString('en-US', { hour12: false })}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
