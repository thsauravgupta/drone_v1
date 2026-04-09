import { useState, useRef, useCallback } from 'react';
import { Camera, Maximize, Minimize, RefreshCw, Link } from 'lucide-react';

interface Props {
  defaultUrl: string;
}

export default function CameraSection({ defaultUrl }: Props) {
  const [url, setUrl] = useState(defaultUrl);
  const [inputUrl, setInputUrl] = useState(defaultUrl);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [streamError, setStreamError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const applyUrl = useCallback(() => {
    setStreamError(false);
    setUrl(inputUrl.trim());
  }, [inputUrl]);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  const streamSrc = url ? `${url}:81/stream` : '';

  return (
    <div className="card camera-card" id="camera-section" ref={containerRef}>
      <div className="card-header">
        <div className="card-icon-wrapper" style={{ background: 'var(--purple-dim)' }}>
          <Camera size={18} color="var(--purple)" />
        </div>
        <span className="card-label">LIVE CAMERA FEED</span>
        <div className="camera-live-badge">
          <span className="live-dot" />
          LIVE
        </div>
      </div>

      {/* Video Frame */}
      <div className="camera-frame">
        {streamSrc && !streamError ? (
          <>
            <img
              src={streamSrc}
              alt="ESP32-CAM live stream"
              className="camera-stream"
              onError={() => setStreamError(true)}
            />
            <div className="camera-scanline" />
            <div className="camera-corner camera-corner-tl" />
            <div className="camera-corner camera-corner-tr" />
            <div className="camera-corner camera-corner-bl" />
            <div className="camera-corner camera-corner-br" />
          </>
        ) : (
          <div className="camera-offline">
            <Camera size={48} strokeWidth={1} />
            <p>{streamError ? 'Stream unavailable' : 'No camera URL configured'}</p>
            <span>Enter the ESP32-CAM IP below</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="camera-controls">
        <div className="camera-url-input-group">
          <Link size={14} className="camera-input-icon" />
          <input
            id="camera-url-input"
            type="text"
            className="camera-url-input"
            placeholder="http://192.168.1.45"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyUrl()}
          />
          <button className="btn btn-sm btn-primary" onClick={applyUrl} id="apply-camera-url">
            <RefreshCw size={14} />
            Connect
          </button>
        </div>
        <button
          className="btn btn-sm btn-ghost"
          onClick={toggleFullscreen}
          id="fullscreen-toggle"
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        >
          {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
        </button>
      </div>
    </div>
  );
}
