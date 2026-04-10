import { useState, useCallback, useRef } from 'react';
import type { WhatsAppConfig, RiskLevel } from '../types';
import { getRiskLabel, getRiskEmoji } from '../types';

const STORAGE_KEY = 'bio-drone-whatsapp-config';
const COOLDOWN_MS = 60_000; // 1 minute between messages

function loadConfig(): WhatsAppConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { phoneNumber: '', apiKey: '', enabled: false };
}

function saveConfig(cfg: WhatsAppConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

export function useWhatsAppAlert() {
  const [config, setConfigState] = useState<WhatsAppConfig>(loadConfig);
  const [lastSent, setLastSent] = useState<Date | null>(null);
  const [sending, setSending] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const cooldownRef = useRef(0);

  const updateConfig = useCallback((update: Partial<WhatsAppConfig>) => {
    setConfigState(prev => {
      const next = { ...prev, ...update };
      saveConfig(next);
      return next;
    });
  }, []);

  const sendAlert = useCallback(async (
    riskLevel: RiskLevel,
    detectionMessage: string,
    location: string = 'Monitoring Area'
  ) => {
    if (!config.enabled || !config.phoneNumber || !config.apiKey) return;

    // Cooldown check
    const now = Date.now();
    if (now - cooldownRef.current < COOLDOWN_MS) return;

    const emoji = getRiskEmoji(riskLevel);
    const label = getRiskLabel(riskLevel);
    const text = [
      `${emoji} *${label} Activity Detected*`,
      '',
      detectionMessage,
      `📍 Location: ${location}`,
      `⚡ Risk Level: ${label}`,
      '',
      `🕐 Time: ${new Date().toLocaleTimeString()}`,
      '',
      '— Bio-Drone Monitoring System'
    ].join('\n');

    const encodedText = encodeURIComponent(text);
    const url = `https://api.callmebot.com/whatsapp.php?phone=${config.phoneNumber}&text=${encodedText}&apikey=${config.apiKey}`;

    setSending(true);
    setLastError(null);
    cooldownRef.current = now;

    try {
      await fetch(url, { mode: 'no-cors' });
      setLastSent(new Date());
    } catch (err) {
      setLastError(err instanceof Error ? err.message : 'Failed to send');
    } finally {
      setSending(false);
    }
  }, [config]);

  const sendTestMessage = useCallback(async () => {
    if (!config.phoneNumber || !config.apiKey) {
      setLastError('Phone number and API key are required');
      return;
    }

    const text = encodeURIComponent(
      '✅ *Bio-Drone Test Alert*\n\nWhatsApp integration is working!\nYou will receive alerts when suspicious activity is detected.\n\n— Bio-Drone Monitoring System'
    );
    const url = `https://api.callmebot.com/whatsapp.php?phone=${config.phoneNumber}&text=${text}&apikey=${config.apiKey}`;

    setSending(true);
    setLastError(null);

    try {
      await fetch(url, { mode: 'no-cors' });
      setLastSent(new Date());
    } catch (err) {
      setLastError(err instanceof Error ? err.message : 'Failed to send');
    } finally {
      setSending(false);
    }
  }, [config]);

  return {
    config,
    updateConfig,
    sendAlert,
    sendTestMessage,
    sending,
    lastSent,
    lastError,
  };
}
