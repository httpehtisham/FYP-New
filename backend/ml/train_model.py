"""
AutoGuard AI - Isolation Forest Model Training Pipeline

Trains an unsupervised Isolation Forest model with StandardScaler preprocessing
on normal vehicle telemetry to establish a high-dimensional baseline profile.

Outputs:
- backend/models/anomaly_model.pkl (Trained scikit-learn pipeline)
- backend/models/model_metadata.json (Schema, threshold, parameters, provenance)
"""

import os
import json
import joblib
from datetime import datetime, timezone
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import f1_score, precision_score, recall_score

# Support relative and direct script execution
try:
    from .dataset_generator import get_train_val_test_datasets, FEATURE_NAMES, FEATURE_UNITS
except ImportError:
    from dataset_generator import get_train_val_test_datasets, FEATURE_NAMES, FEATURE_UNITS

def train_isolation_forest():
    print("=" * 65)
    print("AutoGuard AI — Machine Learning Model Training (Isolation Forest)")
    print("=" * 65)

    # 1. Generate partitioned datasets
    print(">> Generating partitioned datasets (zero sample leakage)...")
    data = get_train_val_test_datasets(
        n_train_normal=4000,
        n_val_normal=500,
        n_val_anom=100,
        n_test_normal=800,
        n_test_anom=200,
        seed=42
    )
    X_train = data["X_train"]
    X_val = data["X_val"]
    y_val = data["y_val"]

    print(f">> Training samples (Normal driving): {X_train.shape[0]} across {X_train.shape[1]} features.")
    print(f">> Validation samples for calibration: {X_val.shape[0]} (Normal: {np.sum(y_val==0)}, Anomalous: {np.sum(y_val==1)})")

    # 2. Build Pipeline
    # Using StandardScaler ensures scale invariance across RPM (600-6000) and Battery Voltage (11-15V)
    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("model", IsolationForest(
            n_estimators=150,
            contamination=0.08,
            max_samples="auto",
            random_state=42,
            n_jobs=-1
        ))
    ])

    print(">> Fitting Isolation Forest pipeline on baseline normal telemetry...")
    pipeline.fit(X_train)

    # 3. Calibrate decision score threshold on validation set
    # isolation_forest.decision_function: lower values = more abnormal. Default boundary is 0.0.
    raw_scores = pipeline.decision_function(X_val)
    
    # Grid search for optimal threshold offset that balances Precision and Recall
    best_thresh = 0.0
    best_f1 = 0.0
    candidate_thresholds = np.linspace(-0.25, 0.25, 101)

    for thresh in candidate_thresholds:
        # If score < thresh -> predicted anomaly (1)
        preds = (raw_scores < thresh).astype(int)
        score = f1_score(y_val, preds, zero_division=0)
        if score > best_f1:
            best_f1 = score
            best_thresh = float(thresh)

    print(f">> Calibrated decision threshold: {best_thresh:.4f} (Validation F1-score: {best_f1:.4f})")

    # 4. Save trained artifact and metadata
    models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models"))
    os.makedirs(models_dir, exist_ok=True)

    model_path = os.path.join(models_dir, "anomaly_model.pkl")
    metadata_path = os.path.join(models_dir, "model_metadata.json")

    joblib.dump(pipeline, model_path)
    print(f">> Model pipeline successfully saved to: {model_path}")

    metadata = {
        "model_version": "1.0.0",
        "algorithm": "IsolationForest",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "features": FEATURE_NAMES,
        "feature_units": FEATURE_UNITS,
        "n_estimators": 150,
        "contamination": 0.08,
        "calibrated_decision_threshold": best_thresh,
        "validation_f1_score": round(best_f1, 4),
        "n_train_samples": int(X_train.shape[0]),
        "preprocessing": "StandardScaler",
        "data_provenance": "Synthetic physics-informed multivariate driving telemetry",
        "disclaimer": "Academic model for educational demonstration. Does not claim certified real-world vehicle diagnosis."
    }

    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f">> Model metadata successfully saved to: {metadata_path}")
    print("=" * 65)
    return pipeline, metadata

if __name__ == "__main__":
    train_isolation_forest()
