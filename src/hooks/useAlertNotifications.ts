import { useState, useCallback, useRef } from 'react';
import type { TelegramConfig, RiskLevel } from '../types';
import { getRiskLabel, getRiskEmoji } from '../types';

const STORAGE_KEY = 'bio-drone-notification-config';
const COOLDOWN_MS = 45_000;

function loadConfig(): TelegramConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { botToken: '', chatId: '', enabled: false };
}

function saveConfig(cfg: TelegramConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

async function ensureNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

function sendBrowserNotification(title: string, body: string) {
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, tag: 'bio-drone-alert', requireInteraction: true });
  } catch { /* ignore */ }
}

/** Helper: send a plain-text Telegram message (no formatting = no parse errors) */
async function telegramSend(token: string, chatId: string, text: string): Promise<void> {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),   // NO parse_mode → plain text
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { description?: string }).description || `HTTP ${res.status}`);
  }
}

export function useAlertNotifications() {
  const [config, setConfigState] = useState<TelegramConfig>(loadConfig);
  const [lastSent, setLastSent] = useState<Date | null>(null);
  const [sending, setSending] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [browserNotifEnabled, setBrowserNotifEnabled] = useState(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );
  const cooldownRef = useRef(0);

  const updateConfig = useCallback((update: Partial<TelegramConfig>) => {
    setConfigState(prev => {
      const next = { ...prev, ...update };
      saveConfig(next);
      return next;
    });
  }, []);

  const enableBrowserNotifications = useCallback(async () => {
    const granted = await ensureNotificationPermission();
    setBrowserNotifEnabled(granted);
    if (granted) {
      sendBrowserNotification('Bio-Drone Notifications Enabled', 'You will receive alerts when suspicious activity is detected.');
    }
    return granted;
  }, []);

  const sendAlert = useCallback(async (
    riskLevel: RiskLevel,
    detectionMessage: string,
    location: string = 'Monitoring Area',
  ) => {
    const now = Date.now();
    if (now - cooldownRef.current < COOLDOWN_MS) return;
    cooldownRef.current = now;

    const emoji = getRiskEmoji(riskLevel);
    const label = getRiskLabel(riskLevel);

    if (browserNotifEnabled) {
      sendBrowserNotification(`${emoji} ${label} - Suspicious Activity`, `${detectionMessage}\n${location}`);
    }

    if (config.enabled && config.botToken && config.chatId) {
      const text = [
        `${emoji} ${label} Activity Detected`,
        '',
        detectionMessage,
        `Location: ${location}`,
        `Risk Level: ${label}`,
        `Time: ${new Date().toLocaleTimeString()}`,
        '',
        '-- Bio-Drone Monitoring System',
      ].join('\n');

      setSending(true);
      setLastError(null);
      try {
        await telegramSend(config.botToken, config.chatId, text);
        setLastSent(new Date());
      } catch (err) {
        setLastError(err instanceof Error ? err.message : 'Send failed');
      } finally {
        setSending(false);
      }
    }
  }, [config, browserNotifEnabled]);

  const sendTestMessage = useCallback(async () => {
    if (!config.botToken || !config.chatId) {
      setLastError('Bot token and chat ID are required');
      return;
    }

    setSending(true);
    setLastError(null);

    try {
      await telegramSend(
        config.botToken,
        config.chatId,
        'Bio-Drone Test Alert\n\nTelegram integration is working!\nYou will receive alerts when suspicious activity is detected.\n\n-- Bio-Drone Monitoring System',
      );
      setLastSent(new Date());
    } catch (err) {
      setLastError(err instanceof Error ? err.message : 'Send failed');
    } finally {
      setSending(false);
    }
  }, [config]);

  return {
    config, updateConfig,
    sendAlert, sendTestMessage,
    sending, lastSent, lastError,
    browserNotifEnabled, enableBrowserNotifications,
  };
}
