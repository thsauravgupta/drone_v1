import cv2
import time
import threading
import base64
import numpy as np
from flask import Flask, jsonify, request
from flask_cors import CORS
from ultralytics import YOLO
from sensor_ml import sensor_ai

app = Flask(__name__)
CORS(app)

# ── Load YOLOv8 ──────────────────────────────────────────────
print("[INFO] Loading YOLOv8 nano model...")
model = YOLO("yolov8n.pt")
print("[INFO] YOLOv8 loaded.")

# ── Shared state ──────────────────────────────────────────────
lock = threading.Lock()
latest_frame_b64 = None
detection_state = {
    "personDetected": False,
    "personCount": 0,
    "runningDetected": False,
    "fireDetected": False,
    "smokeDetected": False,
    "confidence": 0,
    "objectCounts": {},
    "motionLevel": 0,
    "timestamp": 0,
}
prev_gray = None


# ── Fire detection (strict) ──────────────────────────────────
def detect_fire(frame):
    """Detect fire using HSV range + contour area check."""
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    # Range 1: orange-yellow flame
    mask1 = cv2.inRange(hsv, np.array([5, 120, 180]), np.array([35, 255, 255]))
    # Range 2: reddish flame tip
    mask2 = cv2.inRange(hsv, np.array([0, 120, 200]), np.array([8, 255, 255]))
    mask = cv2.bitwise_or(mask1, mask2)
    # Light cleanup — keep small flames visible
    mask = cv2.erode(mask, None, iterations=1)
    mask = cv2.dilate(mask, None, iterations=2)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in contours:
        if cv2.contourArea(c) > 500:   # matchstick-sized flame is ~500-1000px
            return True
    return False


# ── Smoke detection (strict) ─────────────────────────────────
def detect_smoke(frame):
    """Detect smoke — large grey-white moving clouds."""
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    # Smoke: very low saturation, medium brightness (avoid white walls by requiring V < 220)
    mask = cv2.inRange(hsv, np.array([0, 0, 100]), np.array([180, 40, 220]))
    mask = cv2.erode(mask, None, iterations=2)
    mask = cv2.dilate(mask, None, iterations=3)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    total_area = sum(cv2.contourArea(c) for c in contours)
    frame_area = frame.shape[0] * frame.shape[1]
    # Need >40% of frame to be smoke-like AND at least one big contour
    big = any(cv2.contourArea(c) > 8000 for c in contours)
    return big and (total_area / frame_area) > 0.40


# ── Camera thread ─────────────────────────────────────────────
def camera_thread():
    global latest_frame_b64, detection_state, prev_gray

    cap = None
    for backend in [cv2.CAP_DSHOW, cv2.CAP_MSMF, cv2.CAP_ANY]:
        cap = cv2.VideoCapture(0, backend)
        if cap.isOpened():
            print(f"[CAM] Opened with backend {backend}")
            break
        cap.release()

    if cap is None or not cap.isOpened():
        print("[CAM] ERROR: No camera found!")
        err = np.zeros((480, 640, 3), dtype=np.uint8)
        cv2.putText(err, "NO CAMERA FOUND", (120, 240),
                    cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 0, 255), 3)
        _, buf = cv2.imencode(".jpg", err)
        with lock:
            latest_frame_b64 = base64.b64encode(buf).decode("ascii")
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

    # Warm up — discard first frames (often black on Windows)
    for _ in range(15):
        cap.read()
        time.sleep(0.03)
    print("[CAM] Camera ready.")

    frame_count = 0
    # Cache YOLO results so we don't run inference every frame
    cached_boxes = []
    cached_counts = {}
    cached_person = 0
    cached_conf = 0.0

    while True:
        ret, frame = cap.read()
        if not ret or frame is None:
            time.sleep(0.05)
            continue

        frame = cv2.resize(frame, (640, 480))
        frame_count += 1

        # ── Motion ────────────────────────────────────────────
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        gray = cv2.GaussianBlur(gray, (21, 21), 0)
        motion_level = 0
        if prev_gray is not None:
            delta = cv2.absdiff(prev_gray, gray)
            thresh = cv2.threshold(delta, 25, 255, cv2.THRESH_BINARY)[1]
            motion_level = min(100, int(cv2.countNonZero(thresh) / (640 * 480) * 1000))
        prev_gray = gray.copy()

        # ── Fire / smoke (every frame, it's cheap) ────────────
        is_fire = detect_fire(frame)
        is_smoke = detect_smoke(frame)

        if is_fire:
            cv2.rectangle(frame, (0, 0), (639, 479), (0, 0, 255), 8)
            cv2.putText(frame, "!! FIRE DETECTED !!", (140, 50),
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 0, 255), 3)
        if is_smoke:
            cv2.putText(frame, "SMOKE DETECTED", (200, 90),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (180, 180, 255), 2)

        # ── YOLO (every 3rd frame for speed) ──────────────────
        if frame_count % 3 == 0:
            results = model(frame, verbose=False, imgsz=320)  # smaller input = faster
            cached_boxes = []
            cached_counts = {}
            cached_person = 0
            cached_conf = 0.0

            for r in results:
                for box in r.boxes:
                    cls_id = int(box.cls[0])
                    conf = float(box.conf[0])
                    name = model.names[cls_id]
                    if conf < 0.40:
                        continue
                    cached_counts[name] = cached_counts.get(name, 0) + 1
                    if conf > cached_conf:
                        cached_conf = conf
                    if name == "person":
                        cached_person += 1
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    if name == "person":
                        color = (0, 255, 0)
                    elif name in ("car", "truck", "bus", "motorcycle"):
                        color = (255, 165, 0)
                    else:
                        color = (200, 200, 200)
                    cached_boxes.append((x1, y1, x2, y2, name, conf, color))

        # Draw cached boxes on every frame (smooth visuals)
        for (x1, y1, x2, y2, name, conf, color) in cached_boxes:
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
            cv2.putText(frame, f"{name} {conf:.0%}", (x1, y1 - 8),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

        # ── Encode + publish ──────────────────────────────────
        ok, buf = cv2.imencode(".jpg", frame,
                               [int(cv2.IMWRITE_JPEG_QUALITY), 65])
        b64 = base64.b64encode(buf).decode("ascii") if ok else None

        with lock:
            latest_frame_b64 = b64
            detection_state = {
                "personDetected": cached_person > 0,
                "personCount": cached_person,
                "runningDetected": motion_level > 30 and cached_person > 0,
                "fireDetected": is_fire,
                "smokeDetected": is_smoke,
                "confidence": round(cached_conf, 3),
                "objectCounts": cached_counts,
                "motionLevel": motion_level,
                "timestamp": int(time.time() * 1000),
            }

        time.sleep(0.03)


# ── Routes ────────────────────────────────────────────────────
@app.route("/ai_status")
def ai_status():
    with lock:
        resp = detection_state.copy()
        if latest_frame_b64:
            resp["frameData"] = latest_frame_b64
    return jsonify(resp)


@app.route("/analyze_sensor", methods=["POST"])
def analyze_sensor():
    data = request.json
    try:
        result = sensor_ai.analyze(
            float(data.get("temperature", 25)),
            float(data.get("humidity", 50)),
            float(data.get("airQuality", 100)),
        )
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 400


if __name__ == "__main__":
    t = threading.Thread(target=camera_thread, daemon=True)
    t.start()
    print("[INFO] Flask running on http://localhost:5000")
    app.run(host="0.0.0.0", port=5000, debug=False, threaded=True)
