import { useState } from 'react';
import {
  MessageCircle, Phone, Key, Send, ToggleLeft, ToggleRight,
  CheckCircle, AlertCircle, ExternalLink, Info,
} from 'lucide-react';
import type { WhatsAppConfig } from '../types';

interface Props {
  config: WhatsAppConfig;
  onUpdate: (update: Partial<WhatsAppConfig>) => void;
  onSendTest: () => void;
  sending: boolean;
  lastSent: Date | null;
  lastError: string | null;
}

export default function WhatsAppSettings({
  config, onUpdate, onSendTest, sending, lastSent, lastError,
}: Props) {
  const [showSetup, setShowSetup] = useState(false);

  return (
    <div className="card whatsapp-card" id="whatsapp-settings">
      <div className="card-header">
        <div className="card-icon-wrapper" style={{ background: 'rgba(37, 211, 102, 0.12)' }}>
          <MessageCircle size={18} color="#25d366" />
        </div>
        <span className="card-label">WHATSAPP ALERTS</span>
        <button
          className={`btn btn-sm ${config.enabled ? 'whatsapp-enabled-btn' : 'btn-ghost'}`}
          onClick={() => onUpdate({ enabled: !config.enabled })}
        >
          {config.enabled ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
          {config.enabled ? 'Enabled' : 'Disabled'}
        </button>
      </div>

      {/* Setup Instructions Toggle */}
      <button
        className="whatsapp-setup-toggle"
        onClick={() => setShowSetup(!showSetup)}
      >
        <Info size={14} />
        <span>{showSetup ? 'Hide' : 'Show'} Setup Instructions</span>
      </button>

      {showSetup && (
        <div className="whatsapp-setup-guide">
          <h4>📱 How to Get Your API Key</h4>
          <ol>
            <li>
              Save the number <strong>+34 644 71 81 97</strong> in your phone contacts as
              &quot;CallMeBot&quot;
            </li>
            <li>
              Send <code>I allow callmebot to send me messages</code> to CallMeBot via WhatsApp
            </li>
            <li>
              Wait for a reply with your <strong>API Key</strong> (it looks like a number, e.g. <code>123456</code>)
            </li>
            <li>
              Enter your phone number (with country code, e.g. <code>9779812345678</code>) and API key below
            </li>
          </ol>
          <a
            className="whatsapp-setup-link"
            href="https://www.callmebot.com/blog/free-api-whatsapp-messages/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={12} />
            Full instructions on callmebot.com
          </a>
        </div>
      )}

      {/* Configuration Inputs */}
      <div className="whatsapp-config-form">
        <div className="whatsapp-input-group">
          <Phone size={14} className="whatsapp-input-icon" />
          <input
            type="text"
            className="whatsapp-input"
            placeholder="Phone (e.g., 9779812345678)"
            value={config.phoneNumber}
            onChange={(e) => onUpdate({ phoneNumber: e.target.value })}
            id="whatsapp-phone"
          />
        </div>

        <div className="whatsapp-input-group">
          <Key size={14} className="whatsapp-input-icon" />
          <input
            type="text"
            className="whatsapp-input"
            placeholder="CallMeBot API Key"
            value={config.apiKey}
            onChange={(e) => onUpdate({ apiKey: e.target.value })}
            id="whatsapp-apikey"
          />
        </div>

        <button
          className="btn btn-sm whatsapp-test-btn"
          onClick={onSendTest}
          disabled={sending || !config.phoneNumber || !config.apiKey}
          id="whatsapp-test"
        >
          <Send size={14} />
          {sending ? 'Sending...' : 'Send Test'}
        </button>
      </div>

      {/* Status */}
      {lastSent && (
        <div className="whatsapp-status success">
          <CheckCircle size={14} />
          <span>Last sent: {lastSent.toLocaleTimeString()}</span>
        </div>
      )}
      {lastError && (
        <div className="whatsapp-status error">
          <AlertCircle size={14} />
          <span>{lastError}</span>
        </div>
      )}
    </div>
  );
}
