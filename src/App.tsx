import { useState, useCallback, useEffect } from 'react';
import './App.css';
import { useSensorData } from './hooks/useSensorData';
import { useSuspiciousDetection } from './hooks/useSuspiciousDetection';
import { useWhatsAppAlert } from './hooks/useWhatsAppAlert';
import LoadingScreen from './components/LoadingScreen';
import Header from './components/Header';
import AlertBanner from './components/AlertBanner';
import TemperatureCard from './components/TemperatureCard';
import HumidityCard from './components/HumidityCard';
import AirQualityCard from './components/AirQualityCard';
import SuspiciousDetectionCamera from './components/SuspiciousDetectionCamera';
import AIInsightsPanel from './components/AIInsightsPanel';
import WhatsAppSettings from './components/WhatsAppSettings';
import SensorCharts from './components/SensorChart';
import { getAlertMessage } from './types';

const DEFAULT_API = 'http://192.168.1.45';

function App() {
  const [loading, setLoading] = useState(true);
  const { data, history, status, lastUpdated, error } = useSensorData(DEFAULT_API);

  // AI Detection
  const detectionState = useSuspiciousDetection();
  const { detection, riskLevel, alerts } = detectionState;

  // WhatsApp Alerts
  const whatsApp = useWhatsAppAlert();

  // Send WhatsApp alert on risk level change
  useEffect(() => {
    if (riskLevel === 'suspicious' || riskLevel === 'high-suspicious' || riskLevel === 'emergency') {
      const message = getAlertMessage(detection);
      whatsApp.sendAlert(riskLevel, message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [riskLevel]);

  const handleLoadingFinish = useCallback(() => setLoading(false), []);
  const handleAlertDismiss = useCallback(() => {}, []);

  return (
    <div className="app" id="app">
      {loading && <LoadingScreen onFinish={handleLoadingFinish} />}

      {!loading && (
        <div className="app-content">
          <Header
            status={status}
            lastUpdated={lastUpdated}
            error={error}
            riskLevel={riskLevel}
          />

          {/* Alert Banner */}
          <AlertBanner
            riskLevel={riskLevel}
            detection={detection}
            onDismiss={handleAlertDismiss}
          />

          <main className="dashboard" id="dashboard">
            {/* Section: Telemetry */}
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

            {/* Section: AI Surveillance Camera */}
            <div className="section-title">AI SURVEILLANCE CAMERA</div>
            <div className="camera-section-wrapper">
              <SuspiciousDetectionCamera state={detectionState} />
            </div>

            {/* Section: AI Detection Insights */}
            <div className="section-title">AI DETECTION INSIGHTS</div>
            <div className="ai-insights-wrapper">
              <AIInsightsPanel
                riskLevel={riskLevel}
                maskDetected={detection.maskDetected}
                runningDetected={detection.runningDetected}
                confidence={detection.confidence}
                totalDetections={detectionState.totalDetections}
                maskCount={detectionState.maskCount}
                runningCount={detectionState.runningCount}
                alerts={alerts}
                onAcknowledge={detectionState.acknowledgeAlert}
                onClearAlerts={detectionState.clearAlerts}
              />
            </div>

            {/* Section: WhatsApp Configuration */}
            <div className="section-title">WHATSAPP ALERTS</div>
            <div className="whatsapp-section-wrapper">
              <WhatsAppSettings
                config={whatsApp.config}
                onUpdate={whatsApp.updateConfig}
                onSendTest={whatsApp.sendTestMessage}
                sending={whatsApp.sending}
                lastSent={whatsApp.lastSent}
                lastError={whatsApp.lastError}
              />
            </div>

            {/* Section: Historical Charts */}
            <div className="section-title">HISTORICAL DATA</div>
            <div className="charts-section-wrapper">
              <SensorCharts history={history} />
            </div>
          </main>

          <footer className="footer">
            <p className="footer-text">
              Bio-Inspired Environmental Monitoring Drone &mdash; AI Surveillance System
            </p>
            <p className="footer-brand">BIO-DRONE TELEMETRY v2.0 — SUSPICIOUS BEHAVIOR DETECTION</p>
          </footer>
        </div>
      )}
    </div>
  );
}

export default App;
