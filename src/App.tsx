import { useState, useCallback } from 'react';
import './App.css';
import { useSensorData } from './hooks/useSensorData';
import LoadingScreen from './components/LoadingScreen';
import Header from './components/Header';
import TemperatureCard from './components/TemperatureCard';
import HumidityCard from './components/HumidityCard';
import AirQualityCard from './components/AirQualityCard';
import CameraSection from './components/CameraSection';
import SensorCharts from './components/SensorChart';

const DEFAULT_API = 'http://192.168.1.45';

function App() {
  const [loading, setLoading] = useState(true);
  const { data, history, status, lastUpdated, error } = useSensorData(DEFAULT_API);

  const handleLoadingFinish = useCallback(() => setLoading(false), []);

  return (
    <div className="app" id="app">
      {loading && <LoadingScreen onFinish={handleLoadingFinish} />}

      {!loading && (
        <div className="app-content">
          <Header status={status} lastUpdated={lastUpdated} error={error} />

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

            {/* Section: Camera */}
            <div className="section-title">DRONE CAMERA</div>
            <div className="camera-section-wrapper">
              <CameraSection defaultUrl={data?.cameraURL || DEFAULT_API} />
            </div>

            {/* Section: Historical Charts */}
            <div className="section-title">HISTORICAL DATA</div>
            <div className="charts-section-wrapper">
              <SensorCharts history={history} />
            </div>
          </main>

          <footer className="footer">
            <p className="footer-text">
              Bio-Inspired Environmental Monitoring Drone &mdash; Final Year Engineering Project
            </p>
            <p className="footer-brand">BIO-DRONE TELEMETRY SYSTEM v1.0</p>
          </footer>
        </div>
      )}
    </div>
  );
}

export default App;
