"""
AutoGuard AI - Model Evaluation & Performance Reporting

Evaluates the trained Isolation Forest pipeline against an independent, hold-out 
test dataset containing both normal driving patterns and diverse simulated vehicle faults.

Computes:
- Precision, Recall, F1-Score
- Confusion Matrix (TN, FP, FN, TP)
- False Positive Rate (FPR)
- Per-Fault Category Detection Rates
"""

import os
import json
import joblib
import numpy as np
from sklearn.metrics import (
    precision_score, 
    recall_score, 
    f1_score, 
    confusion_matrix,
    classification_report
)

try:
    from .dataset_generator import get_train_val_test_datasets, FEATURE_NAMES
except ImportError:
    from dataset_generator import get_train_val_test_datasets, FEATURE_NAMES

def evaluate_model():
    models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models"))
    model_path = os.path.join(models_dir, "anomaly_model.pkl")
    metadata_path = os.path.join(models_dir, "model_metadata.json")

    if not os.path.exists(model_path) or not os.path.exists(metadata_path):
        raise FileNotFoundError(f"Model or metadata not found at {models_dir}. Please run train_model.py first.")

    pipeline = joblib.load(model_path)
    with open(metadata_path, "r", encoding="utf-8") as f:
        metadata = json.load(f)

    calibrated_threshold = metadata.get("calibrated_decision_threshold", 0.0)

    print("=" * 65)
    print("AutoGuard AI — Model Evaluation on Hold-Out Test Data")
    print("=" * 65)
    print(f">> Loaded Model Version: {metadata.get('model_version')} ({metadata.get('algorithm')})")
    print(f">> Calibrated Decision Threshold: {calibrated_threshold}")

    # Generate independent test data
    data = get_train_val_test_datasets(
        n_train_normal=4000,
        n_val_normal=500,
        n_val_anom=100,
        n_test_normal=800,
        n_test_anom=200,
        seed=42
    )

    X_test = data["X_test"]
    y_test = data["y_test"]
    y_test_types = data["y_test_types"]

    print(f">> Total Test Samples: {len(y_test)} (Normal: {np.sum(y_test==0)}, Anomalies: {np.sum(y_test==1)})")

    # Run predictions using calibrated threshold
    raw_scores = pipeline.decision_function(X_test)
    y_pred = (raw_scores < calibrated_threshold).astype(int)

    # Compute metrics
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec = recall_score(y_test, y_pred, zero_division=0)
    f1 = f1_score(y_test, y_pred, zero_division=0)
    tn, fp, fn, tp = confusion_matrix(y_test, y_pred).ravel()
    fpr = fp / (fp + tn) if (fp + tn) > 0 else 0.0

    # Per-category recall analysis on the 200 anomalies
    anom_indices = np.where(y_test == 1)[0]
    category_results = {}
    unique_categories = np.unique(y_test_types)

    for cat in unique_categories:
        cat_mask = (y_test_types == cat)
        cat_preds = y_pred[anom_indices][cat_mask]
        cat_recall = np.mean(cat_preds == 1) if len(cat_preds) > 0 else 0.0
        category_results[cat] = {
            "total_samples": int(np.sum(cat_mask)),
            "detected": int(np.sum(cat_preds == 1)),
            "recall": round(float(cat_recall), 4)
        }

    report = {
        "model_version": metadata.get("model_version"),
        "algorithm": metadata.get("algorithm"),
        "features": FEATURE_NAMES,
        "calibrated_decision_threshold": calibrated_threshold,
        "test_dataset": {
            "total_samples": int(len(y_test)),
            "normal_samples": int(np.sum(y_test == 0)),
            "anomaly_samples": int(np.sum(y_test == 1))
        },
        "overall_metrics": {
            "precision": round(float(prec), 4),
            "recall": round(float(rec), 4),
            "f1_score": round(float(f1), 4),
            "false_positive_rate": round(float(fpr), 4),
            "accuracy": round(float((tp + tn) / len(y_test)), 4)
        },
        "confusion_matrix": {
            "true_negatives": int(tn),
            "false_positives": int(fp),
            "false_negatives": int(fn),
            "true_positives": int(tp)
        },
        "category_detection_rates": category_results,
        "academic_disclaimer": "Metrics represent model performance against synthetic physics-informed driving sequences. Real-world vehicle accuracy will vary depending on vehicle model and sensor noise."
    }

    # Save to backend/models/evaluation_report.json and docs/
    report_path = os.path.join(models_dir, "evaluation_report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    docs_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "docs"))
    if os.path.exists(docs_dir):
        with open(os.path.join(docs_dir, "ML_EVALUATION_REPORT.json"), "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2)

    print("\n--- Model Evaluation Results ---")
    print(f"Precision:             {prec:.4f}")
    print(f"Recall:                {rec:.4f}")
    print(f"F1-Score:              {f1:.4f}")
    print(f"False Positive Rate:   {fpr:.4f}")
    print(f"Confusion Matrix:      TN={tn}, FP={fp}, FN={fn}, TP={tp}")
    print("\nPer-Category Fault Recall:")
    for cat, stats in category_results.items():
        print(f" - {cat:22s}: {stats['detected']}/{stats['total_samples']} detected ({stats['recall']*100:.1f}%)")
    print(f"\n>> Evaluation report saved to: {report_path}")
    print("=" * 65)

    return report

if __name__ == "__main__":
    evaluate_model()
