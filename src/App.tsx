import { useState, useCallback, useEffect } from 'react';
import './App.css';
import { useSensorData } from './hooks/useSensorData';
import { useSuspiciousDetection } from './hooks/useSuspiciousDetection';
import { useAlertNotifications } from './hooks/useAlertNotifications';
import LoadingScreen from './components/LoadingScreen';
import Header from './components/Header';
import AlertBanner from './components/AlertBanner';
import TemperatureCard from './components/TemperatureCard';
import HumidityCard from './components/HumidityCard';
import AirQualityCard from './components/AirQualityCard';
import SensorAIPanel from './components/SensorAIPanel';
import SuspiciousDetectionCamera from './components/SuspiciousDetectionCamera';
import AIInsightsPanel from './components/AIInsightsPanel';
import NotificationSettings from './components/NotificationSettings';
import SensorCharts from './components/SensorChart';
import { getAlertMessage } from './types';

const DEFAULT_API = 'http://192.168.1.45';

function App() {
  const [loading, setLoading] = useState(true);
  const { data, history, status, lastUpdated, error } = useSensorData(DEFAULT_API);

  // AI Detection
  const detectionState = useSuspiciousDetection();
  const { detection, riskLevel, alerts } = detectionState;

  // Notifications (Browser + Telegram)
  const notifs = useAlertNotifications();

  // Send notification on camera risk escalation
  useEffect(() => {
    if (riskLevel === 'suspicious' || riskLevel === 'high-suspicious' || riskLevel === 'emergency') {
      const message = getAlertMessage(detection);
      notifs.sendAlert(riskLevel, message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [riskLevel]);

  // Send notification on dangerous sensor readings
  useEffect(() => {
    if (!data) return;
    const warnings: string[] = [];
    if (data.temperature > 40) warnings.push(`Temperature critical: ${data.temperature.toFixed(1)} C`);
    if (data.temperature < 5) warnings.push(`Temperature too low: ${data.temperature.toFixed(1)} C`);
    if (data.humidity > 85) warnings.push(`Humidity extreme: ${data.humidity.toFixed(1)}%`);
    if (data.airQuality > 300) warnings.push(`Air quality hazardous: ${data.airQuality}`);

    if (warnings.length > 0) {
      notifs.sendAlert('emergency', `Sensor Alert!\n${warnings.join('\n')}`, 'ESP32 Sensor Node');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.temperature, data?.humidity, data?.airQuality]);

  const handleLoadingFinish = useCallback(() => setLoading(false), []);

  return (
    <div className="app" id="app">
      {loading && <LoadingScreen onFinish={handleLoadingFinish} />}

      {!loading && (
        <div className="app-content">
          <Header status={status} lastUpdated={lastUpdated} error={error} riskLevel={riskLevel} />
          <AlertBanner riskLevel={riskLevel} detection={detection} onDismiss={() => {}} />

          <main className="dashboard" id="dashboard">
            {/* Telemetry */}
            <div className="section-title">TELEMETRY DATA</div>
            {data ? (
              <div className="sensor-grid">
                <TemperatureCard temperature={data.temperature} />
                <HumidityCard humidity={data.humidity} />
                <AirQualityCard airQuality={data.airQuality} />
              </div>
            ) : (
              <div className="charts-placeholder">Waiting for sensor data...</div>
            )}

            {/* Sensor ML Analysis */}
            {data && (
              <>
                <div className="section-title">AI ENVIRONMENTAL ANALYSIS (PYTHON ML)</div>
                <div className="sensor-ai-wrapper">
                  <SensorAIPanel
                    temperature={data.temperature}
                    humidity={data.humidity}
                    airQuality={data.airQuality}
                  />
                </div>
              </>
            )}

            {/* AI Surveillance Camera */}
            <div className="section-title">AI SURVEILLANCE CAMERA</div>
            <div className="camera-section-wrapper">
              <SuspiciousDetectionCamera state={detectionState} />
            </div>

            {/* AI Detection Insights */}
            <div className="section-title">AI DETECTION INSIGHTS</div>
            <div className="ai-insights-wrapper">
              <AIInsightsPanel
                riskLevel={riskLevel}
                runningDetected={detection.runningDetected}
                confidence={detection.confidence}
                totalDetections={detectionState.totalDetections}
                runningCount={detectionState.runningCount}
                personCount={detection.personCount}
                motionLevel={detection.motionLevel}
                objectCounts={detection.objectCounts}
                alerts={alerts}
                onAcknowledge={detectionState.acknowledgeAlert}
                onClearAlerts={detectionState.clearAlerts}
              />
            </div>

            {/* Notifications */}
            <div className="section-title">ALERT NOTIFICATIONS</div>
            <div className="notification-section-wrapper">
              <NotificationSettings
                config={notifs.config}
                onUpdate={notifs.updateConfig}
                onSendTest={notifs.sendTestMessage}
                sending={notifs.sending}
                lastSent={notifs.lastSent}
                lastError={notifs.lastError}
                browserNotifEnabled={notifs.browserNotifEnabled}
                onEnableBrowserNotifs={notifs.enableBrowserNotifications}
              />
            </div>

            {/* Historical Charts */}
            <div className="section-title">HISTORICAL DATA</div>
            <div className="charts-section-wrapper">
              <SensorCharts history={history} />
            </div>
          </main>

          <footer className="footer">
            <p className="footer-text">
              Bio-Inspired Environmental Monitoring Drone &mdash; AI Surveillance System
            </p>
            <p className="footer-brand">BIO-DRONE TELEMETRY v2.0 — AI ENVIRONMENTAL &amp; BEHAVIORAL ANALYSIS</p>
          </footer>
        </div>
      )}
    </div>
  );
}

export default App;
