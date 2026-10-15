"""
AutoGuard AI - Isolation Forest Predictor Wrapper
Safe model loading, inference execution, calibrated threshold scoring,
and sensor-level contribution diagnostics.
"""

import json
import logging
import os
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import numpy as np
import joblib

from .schemas import (
    TelemetryInput,
    AnomalyPredictionResponse,
    FeatureContribution,
    ModelStatusResponse
)

logger = logging.getLogger("autoguard.predictor")

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_MODEL_PATH = os.path.join(BASE_DIR, "models", "anomaly_model.pkl")
DEFAULT_METADATA_PATH = os.path.join(BASE_DIR, "models", "model_metadata.json")

# Normal operational baselines for human-interpretable feature contribution
BASELINE_RANGES = {
    "coolant_temp": (80.0, 105.0, "°C", "80 - 105 °C"),
    "oil_pressure": (25.0, 65.0, "PSI", "25 - 65 PSI"),
    "rpm": (600.0, 6000.0, "RPM", "600 - 6,000 RPM"),
    "speed": (0.0, 180.0, "km/h", "0 - 180 km/h"),
    "engine_load": (0.0, 85.0, "%", "0 - 85 %"),
    "intake_air_temp": (15.0, 50.0, "°C", "15 - 50 °C"),
    "maf_rate": (2.0, 25.0, "g/s", "2.0 - 25.0 g/s"),
    "battery_voltage": (12.5, 14.8, "V", "12.5 - 14.8 V"),
}


class AnomalyPredictor:
    """Encapsulates scikit-learn Isolation Forest pipeline inference."""

    def __init__(self, model_path: str = DEFAULT_MODEL_PATH, metadata_path: str = DEFAULT_METADATA_PATH):
        self.model_path = model_path
        self.metadata_path = metadata_path
        self.pipeline = None
        self.metadata: Dict[str, Any] = {}
        self.is_loaded = False
        self.load_error: Optional[str] = None
        self.load_model()

    def load_model(self) -> bool:
        """Loads serialized model artifact and JSON metadata safely."""
        try:
            if not os.path.exists(self.model_path):
                self.load_error = f"Model artifact file not found: {self.model_path}"
                logger.warning(self.load_error)
                self.is_loaded = False
                return False

            if not os.path.exists(self.metadata_path):
                self.load_error = f"Metadata file not found: {self.metadata_path}"
                logger.warning(self.load_error)
                self.is_loaded = False
                return False

            with open(self.metadata_path, "r", encoding="utf-8") as f:
                self.metadata = json.load(f)

            self.pipeline = joblib.load(self.model_path)
            self.is_loaded = True
            self.load_error = None
            logger.info("Successfully loaded AutoGuard AI Isolation Forest model v%s", self.metadata.get("model_version", "1.0.0"))
            return True

        except Exception as exc:
            self.load_error = f"Failed to load model pipeline: {str(exc)}"
            logger.error(self.load_error, exc_info=True)
            self.is_loaded = False
            self.pipeline = None
            return False

    def get_status(self) -> ModelStatusResponse:
        """Returns structured metadata about model state."""
        if not self.is_loaded or not self.metadata:
            return ModelStatusResponse(
                status="UNAVAILABLE",
                model_version="None",
                algorithm="IsolationForest",
                features=list(BASELINE_RANGES.keys()),
                n_estimators=0,
                contamination=0.0,
                calibrated_decision_threshold=0.0,
                validation_f1_score=None,
                training_date=None,
                data_provenance="Unloaded",
                disclaimer="Model is offline or artifacts are missing."
            )

        return ModelStatusResponse(
            status="LOADED",
            model_version=self.metadata.get("model_version", "1.0.0"),
            algorithm=self.metadata.get("algorithm", "IsolationForest"),
            features=self.metadata.get("features", list(BASELINE_RANGES.keys())),
            n_estimators=self.metadata.get("n_estimators", 150),
            contamination=self.metadata.get("contamination", 0.08),
            calibrated_decision_threshold=self.metadata.get("calibrated_decision_threshold", -0.005),
            validation_f1_score=self.metadata.get("validation_f1_score", 0.78),
            training_date=self.metadata.get("created_at"),
            data_provenance=self.metadata.get("data_provenance", "Synthetic physics-informed"),
            disclaimer=self.metadata.get("disclaimer", "Educational model output.")
        )

    def _telemetry_to_feature_vector(self, telemetry: TelemetryInput) -> np.ndarray:
        """Extracts ordered feature array matching model training schema."""
        feature_order = self.metadata.get("features", [
            "coolant_temp", "oil_pressure", "rpm", "speed",
            "engine_load", "intake_air_temp", "maf_rate", "battery_voltage"
        ])
        values = [getattr(telemetry, feat) for feat in feature_order]
        return np.array([values], dtype=float)

    def predict(self, telemetry: TelemetryInput) -> AnomalyPredictionResponse:
        """Evaluates single telemetry point against calibrated Isolation Forest."""
        if not self.is_loaded or self.pipeline is None:
            raise RuntimeError(f"Model pipeline not available: {self.load_error or 'Not loaded'}")

        X = self._telemetry_to_feature_vector(telemetry)
        raw_score = float(self.pipeline.decision_function(X)[0])
        threshold = float(self.metadata.get("calibrated_decision_threshold", -0.005))

        is_anomaly = raw_score < threshold

        # Calibrated certainty / confidence computation (0 - 100%)
        if is_anomaly:
            distance = threshold - raw_score
            # Max scaling factor: at distance of 0.15, confidence approaches 98%
            confidence = min(98.5, 52.0 + (distance / 0.15) * 44.0)
            severity = "CRITICAL" if (raw_score < threshold - 0.04 or confidence > 80.0) else "WARNING"
        else:
            # Normal zone: higher score = lower probability of anomaly
            normal_distance = raw_score - threshold
            confidence = max(2.5, min(48.0, 48.0 - (normal_distance / 0.15) * 35.0))
            severity = "NORMAL"

        # Feature contribution analysis for driver transparency
        contributions: Dict[str, FeatureContribution] = {}
        for feat, (norm_min, norm_max, unit, baseline_str) in BASELINE_RANGES.items():
            val = getattr(telemetry, feat, 0.0)
            if val > norm_max:
                dev = "SUSPICIOUS_HIGH"
            elif val < norm_min:
                dev = "SUSPICIOUS_LOW"
            else:
                dev = "NORMAL"

            contributions[feat] = FeatureContribution(
                value=round(val, 2),
                unit=unit,
                baseline_normal=baseline_str,
                deviation_state=dev
            )

        now_str = datetime.now(timezone.utc).isoformat()

        return AnomalyPredictionResponse(
            is_anomaly=is_anomaly,
            raw_anomaly_score=round(raw_score, 5),
            calibrated_threshold=round(threshold, 5),
            anomaly_severity=severity,
            anomaly_confidence_pct=round(confidence, 1),
            model_version=self.metadata.get("model_version", "1.0.0"),
            feature_contributions=contributions,
            timestamp=now_str
        )

    def predict_batch(self, samples: List[TelemetryInput]) -> List[AnomalyPredictionResponse]:
        """Evaluates batch of telemetry inputs."""
        return [self.predict(sample) for sample in samples]
