import { useState } from 'react';
import {
  Bell, BellRing, Send as SendIcon, ToggleLeft, ToggleRight,
  CheckCircle, AlertCircle, ExternalLink, Info, Bot, Hash,
} from 'lucide-react';
import type { TelegramConfig } from '../types';

interface Props {
  config: TelegramConfig;
  onUpdate: (update: Partial<TelegramConfig>) => void;
  onSendTest: () => void;
  sending: boolean;
  lastSent: Date | null;
  lastError: string | null;
  browserNotifEnabled: boolean;
  onEnableBrowserNotifs: () => void;
}

export default function NotificationSettings({
  config, onUpdate, onSendTest, sending, lastSent, lastError,
  browserNotifEnabled, onEnableBrowserNotifs,
}: Props) {
  const [showSetup, setShowSetup] = useState(false);

  return (
    <div className="card whatsapp-card notification-card" id="notification-settings">
      <div className="card-header">
        <div className="card-icon-wrapper" style={{ background: 'rgba(59, 130, 246, 0.12)' }}>
          <Bell size={18} color="var(--blue)" />
        </div>
        <span className="card-label">ALERT NOTIFICATIONS</span>
      </div>

      {/* Browser Notifications */}
      <div className="notif-section">
        <div className="notif-section-header">
          <BellRing size={15} />
          <span>Browser Notifications</span>
          {browserNotifEnabled ? (
            <span className="notif-enabled-badge">✓ Enabled</span>
          ) : (
            <button className="btn btn-sm btn-primary" onClick={onEnableBrowserNotifs}>
              Enable
            </button>
          )}
        </div>
        <p className="notif-section-desc">
          Get instant desktop notifications when suspicious activity is detected. No setup required.
        </p>
      </div>

      <div className="notif-divider" />

      {/* Telegram Section */}
      <div className="notif-section">
        <div className="notif-section-header">
          <SendIcon size={15} />
          <span>Telegram Alerts</span>
          <button
            className={`btn btn-sm ${config.enabled ? 'telegram-enabled-btn' : 'btn-ghost'}`}
            onClick={() => onUpdate({ enabled: !config.enabled })}
          >
            {config.enabled ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
            {config.enabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <button className="whatsapp-setup-toggle" onClick={() => setShowSetup(!showSetup)}>
          <Info size={14} />
          <span>{showSetup ? 'Hide' : 'Show'} Setup Instructions</span>
        </button>

        {showSetup && (
          <div className="whatsapp-setup-guide">
            <h4>🤖 How to Set Up Telegram Bot</h4>
            <ol>
              <li>
                Open Telegram and search for <strong>@BotFather</strong>
              </li>
              <li>
                Send <code>/newbot</code> and follow the prompts to create your bot
              </li>
              <li>
                BotFather will give you a <strong>Bot Token</strong> — copy it
              </li>
              <li>
                Search for <strong>@userinfobot</strong> on Telegram and send any message — it will reply with your <strong>Chat ID</strong>
              </li>
              <li>
                Send a message to your new bot first (open the bot and press Start)
              </li>
              <li>
                Enter the Bot Token and Chat ID below
              </li>
            </ol>
            <a
              className="whatsapp-setup-link"
              href="https://core.telegram.org/bots#how-do-i-create-a-bot"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={12} />
              Official Telegram Bot docs
            </a>
          </div>
        )}

        <div className="whatsapp-config-form">
          <div className="whatsapp-input-group">
            <Bot size={14} className="whatsapp-input-icon" />
            <input
              type="text"
              className="whatsapp-input"
              placeholder="Bot Token (from @BotFather)"
              value={config.botToken}
              onChange={(e) => onUpdate({ botToken: e.target.value })}
              id="telegram-token"
            />
          </div>

          <div className="whatsapp-input-group">
            <Hash size={14} className="whatsapp-input-icon" />
            <input
              type="text"
              className="whatsapp-input"
              placeholder="Chat ID (from @userinfobot)"
              value={config.chatId}
              onChange={(e) => onUpdate({ chatId: e.target.value })}
              id="telegram-chatid"
            />
          </div>

          <button
            className="btn btn-sm whatsapp-test-btn telegram-test-btn"
            onClick={onSendTest}
            disabled={sending || !config.botToken || !config.chatId}
            id="telegram-test"
          >
            <SendIcon size={14} />
            {sending ? 'Sending...' : 'Send Test'}
          </button>
        </div>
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
