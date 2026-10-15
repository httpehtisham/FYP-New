"""
AutoGuard AI - FastAPI Diagnostic Service Tests
Validates all API endpoints, Pydantic bounds checking, ML inference, and combined diagnostic outputs.
"""

import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def test_root_health():
    """Verify /health endpoint returns 200 and expected payload."""
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert "version" in data


def test_api_v1_health():
    """Verify /api/v1/health confirms model loading status."""
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["model_loaded"] is True
    assert data["mode"] == "hybrid_rule_and_ml"


def test_model_status_endpoint():
    """Verify /api/v1/model/status returns full metadata and 8 features."""
    res = client.get("/api/v1/model/status")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "LOADED"
    assert data["algorithm"] == "IsolationForest"
    assert len(data["features"]) == 8
    assert "coolant_temp" in data["features"]
    assert "calibrated_decision_threshold" in data


def test_predict_normal_telemetry():
    """Verify normal telemetry produces nominal classification."""
    normal_payload = {
        "coolant_temp": 92.5,
        "oil_pressure": 36.0,
        "rpm": 1800.0,
        "speed": 55.0,
        "engine_load": 35.0,
        "intake_air_temp": 32.0,
        "maf_rate": 7.5,
        "battery_voltage": 14.1
    }
    res = client.post("/api/v1/predict/anomaly", json=normal_payload)
    assert res.status_code == 200
    data = res.json()
    assert "is_anomaly" in data
    assert "raw_anomaly_score" in data
    assert "anomaly_severity" in data
    assert data["anomaly_severity"] == "NORMAL"
    assert data["anomaly_confidence_pct"] < 50.0


def test_predict_anomalous_telemetry():
    """Verify anomalous telemetry produces positive anomaly flag."""
    severe_anomaly = {
        "coolant_temp": 125.0,
        "oil_pressure": 12.0,
        "rpm": 5800.0,
        "speed": 140.0,
        "engine_load": 98.0,
        "intake_air_temp": 70.0,
        "maf_rate": 45.0,
        "battery_voltage": 10.5
    }
    res = client.post("/api/v1/predict/anomaly", json=severe_anomaly)
    assert res.status_code == 200
    data = res.json()
    assert data["is_anomaly"] is True
    assert data["anomaly_severity"] in ["WARNING", "CRITICAL"]
    assert data["anomaly_confidence_pct"] >= 50.0
    assert "feature_contributions" in data
    assert data["feature_contributions"]["coolant_temp"]["deviation_state"] == "SUSPICIOUS_HIGH"


def test_predict_validation_error():
    """Verify out-of-range sensor value triggers Pydantic 422 error."""
    invalid_payload = {
        "coolant_temp": 999.0,  # Invalid: max allowed is 160
        "oil_pressure": 45.0,
        "rpm": 2200.0,
        "speed": 75.0,
        "engine_load": 40.0,
        "intake_air_temp": 30.0,
        "maf_rate": 15.0,
        "battery_voltage": 14.0
    }
    res = client.post("/api/v1/predict/anomaly", json=invalid_payload)
    assert res.status_code == 422


def test_predict_missing_field_error():
    """Verify omitted sensor field triggers 422 validation failure."""
    incomplete_payload = {
        "coolant_temp": 90.0,
        "oil_pressure": 45.0,
        # rpm omitted
        "speed": 75.0,
        "engine_load": 40.0,
        "intake_air_temp": 30.0,
        "maf_rate": 15.0,
        "battery_voltage": 14.0
    }
    res = client.post("/api/v1/predict/anomaly", json=incomplete_payload)
    assert res.status_code == 422


def test_combined_diagnostics_endpoint():
    """Verify /api/v1/diagnostics/combined synthesizes rule and ML outputs."""
    payload = {
        "telemetry": {
            "coolant_temp": 118.0,
            "oil_pressure": 40.0,
            "rpm": 2500.0,
            "speed": 80.0,
            "engine_load": 55.0,
            "intake_air_temp": 35.0,
            "maf_rate": 18.0,
            "battery_voltage": 13.8
        },
        "rule_diagnostics": {
            "overall_status": "CRITICAL",
            "active_alerts": [
                {
                    "sensor_id": "coolant_temp",
                    "status": "CRITICAL",
                    "message": "Coolant temperature exceeding 110°C critical threshold",
                    "suggested_action": "Stop vehicle immediately."
                }
            ]
        }
    }
    res = client.post("/api/v1/diagnostics/combined", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "rule_verdict" in data
    assert "ml_verdict" in data
    assert "synthesis" in data
    assert data["synthesis"]["overall_urgency"] == "CRITICAL_ACTION_REQUIRED"
    assert "separation_explanation" in data["synthesis"]
