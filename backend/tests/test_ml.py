"""
Unit tests for AutoGuard AI Machine Learning Pipeline
"""

import os
import json
import joblib
import pytest
import numpy as np

MODELS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models"))
MODEL_PATH = os.path.join(MODELS_DIR, "anomaly_model.pkl")
METADATA_PATH = os.path.join(MODELS_DIR, "model_metadata.json")

def test_model_artifact_exists():
    assert os.path.exists(MODEL_PATH), "Model artifact anomaly_model.pkl is missing"
    assert os.path.exists(METADATA_PATH), "Model metadata.json is missing"

def test_metadata_structure():
    with open(METADATA_PATH, "r", encoding="utf-8") as f:
        metadata = json.load(f)
    assert metadata["model_version"] == "1.0.0"
    assert metadata["algorithm"] == "IsolationForest"
    assert len(metadata["features"]) == 8
    assert "calibrated_decision_threshold" in metadata

def test_model_pipeline_prediction():
    pipeline = joblib.load(MODEL_PATH)
    with open(METADATA_PATH, "r", encoding="utf-8") as f:
        metadata = json.load(f)
    thresh = metadata["calibrated_decision_threshold"]

    # Test normal vehicle sample
    normal_sample = np.array([[90.0, 42.0, 2150.0, 72.0, 45.0, 32.0, 14.5, 14.1]])
    score_normal = pipeline.decision_function(normal_sample)[0]
    is_normal_anomaly = bool(score_normal < thresh)
    assert not is_normal_anomaly, f"Normal sample falsely flagged as anomaly (score: {score_normal})"

    # Test severe overheat & overload sample
    critical_sample = np.array([[122.0, 15.0, 4800.0, 120.0, 98.0, 65.0, 32.0, 11.2]])
    score_critical = pipeline.decision_function(critical_sample)[0]
    is_crit_anomaly = bool(score_critical < thresh)
    assert is_crit_anomaly, f"Severe fault was not flagged as anomaly (score: {score_critical})"

def test_input_dimension_validation():
    pipeline = joblib.load(MODEL_PATH)
    # Incorrect feature count (7 features instead of 8) should fail
    bad_sample = np.array([[90.0, 42.0, 2150.0, 72.0, 45.0, 32.0, 14.5]])
    with pytest.raises(ValueError):
        pipeline.decision_function(bad_sample)
