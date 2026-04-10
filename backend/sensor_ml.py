import numpy as np
from sklearn.ensemble import RandomForestClassifier

class SensorAIModel:
    def __init__(self):
        self.comfort_model = RandomForestClassifier(n_estimators=10, random_state=42)
        self.fire_model = RandomForestClassifier(n_estimators=10, random_state=42)
        self._train_mock_models()

    def _train_mock_models(self):
        # Generate synthetic data for Comfort Level
        # Features: [Temp, Humidity]
        X_comfort = []
        y_comfort = []
        for temp in range(0, 50, 2):
            for hum in range(10, 100, 5):
                X_comfort.append([temp, hum])
                if 18 <= temp <= 26 and 30 <= hum <= 60:
                    y_comfort.append("Comfortable")
                elif temp > 35 or temp < 5:
                    y_comfort.append("Dangerous")
                else:
                    y_comfort.append("Uncomfortable")
        
        self.comfort_model.fit(X_comfort, y_comfort)

        # Generate synthetic data for Fire Risk
        # Features: [Temp, AirQuality]
        X_fire = []
        y_fire = []
        for temp in range(10, 80, 2):
            for aq in range(50, 500, 10):
                X_fire.append([temp, aq])
                if temp > 45 and aq > 250:
                    y_fire.append("Critical")
                elif temp > 35 and aq > 150:
                    y_fire.append("High")
                elif temp > 30 or aq > 120:
                    y_fire.append("Moderate")
                else:
                    y_fire.append("Safe")
        
        self.fire_model.fit(X_fire, y_fire)

    def analyze(self, temp, humidity, aq):
        # Predict using the trained Random Forest models
        comfort_pred = self.comfort_model.predict([[temp, humidity]])[0]
        fire_pred = self.fire_model.predict([[temp, aq]])[0]

        # Convert to probability-like scores based on distance from centroids
        comfort_score = 100 if comfort_pred == "Comfortable" else (20 if comfort_pred == "Dangerous" else 60)
        fire_score = 100 if fire_pred == "Critical" else (70 if fire_pred == "High" else (40 if fire_pred == "Moderate" else 10))

        env_risk = int((fire_score * 0.7) + ((100 - comfort_score) * 0.3))

        return {
            "comfortLevel": comfort_pred,
            "comfortScore": comfort_score,
            "fireRisk": fire_pred,
            "fireRiskScore": fire_score,
            "environmentRisk": env_risk,
            "recommendations": self._generate_recommendations(comfort_pred, fire_pred)
        }

    def _generate_recommendations(self, comfort, fire):
        recs = []
        if comfort == "Dangerous":
            recs.append("⚠️ Extreme conditions detected. Evacuate or seek shelter.")
        elif comfort == "Uncomfortable":
            recs.append("Adjust HVAC or ventilation.")
        
        if fire == "Critical":
            recs.append("🚨 FIRE/SMOKE SIGNATURE DETECTED. IMMEDIATE ACTION REQUIRED.")
        elif fire == "High":
            recs.append("⚠️ Elevated fire risk. Inspect monitoring area.")
        
        if not recs:
            recs.append("✅ Environment is stable and safe.")
            
        return recs

# Singleton instance
sensor_ai = SensorAIModel()
