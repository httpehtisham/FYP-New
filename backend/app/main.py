"""
AutoGuard AI - FastAPI Diagnostic Service
High-performance, local-first API serving real-time Isolation Forest anomaly detection
and synthesized rule/ML vehicle diagnostics.
"""

import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .schemas import (
    TelemetryInput,
    TelemetryBatchInput,
    AnomalyPredictionResponse,
    ModelStatusResponse,
    CombinedDiagnosticRequest,
    CombinedDiagnosticResponse,
)
from .predictor import AnomalyPredictor

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("autoguard.api")

# Global model instance
_predictor: Optional[AnomalyPredictor] = None


def get_predictor() -> AnomalyPredictor:
    """Returns singleton AnomalyPredictor instance, initializing on first access if needed."""
    global _predictor
    if _predictor is None:
        _predictor = AnomalyPredictor()
    return _predictor


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initializes and loads ML model pipeline on server startup."""
    p = get_predictor()
    if p.is_loaded:
        logger.info("AutoGuard AI Isolation Forest ready for telemetry evaluation.")
    else:
        logger.warning("AutoGuard AI running with model offline: %s", p.load_error)
    yield
    logger.info("Shutting down AutoGuard AI Backend service.")


app = FastAPI(
    title="AutoGuard AI - Vehicle Health Diagnostic API",
    description=(
        "Local-first automotive diagnostic engine combining pure-logic rules "
        "with scikit-learn Isolation Forest unsupervised anomaly detection."
    ),
    version="1.0.0",
    lifespan=lifespan
)

# Narrow CORS policy for local development cockpit
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/health", tags=["System"])
async def root_health():
    """Basic service liveness check."""
    return {
        "status": "ok",
        "service": "AutoGuard AI Diagnostic Engine",
        "version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@app.get("/api/v1/health", tags=["System"])
async def api_v1_health():
    """API v1 health with model operational readiness."""
    p = get_predictor()
    model_loaded = p.is_loaded
    return {
        "status": "ok",
        "api_version": "v1",
        "model_loaded": model_loaded,
        "mode": "hybrid_rule_and_ml",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@app.get("/api/v1/model/status", response_model=ModelStatusResponse, tags=["Machine Learning"])
async def get_model_status():
    """Returns metadata, hyper-parameters, and calibrated threshold of loaded model."""
    p = get_predictor()
    if not p.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Diagnostic predictor not loaded: {p.load_error or 'Unknown error'}"
        )
    return p.get_status()


@app.post(
    "/api/v1/predict/anomaly",
    response_model=AnomalyPredictionResponse,
    tags=["Machine Learning"]
)
async def predict_single_anomaly(telemetry: TelemetryInput):
    """
    Evaluates a single 8-channel telemetry frame using Isolation Forest.
    Returns anomaly decision, calibrated score, severity, and sensor deviations.
    """
    p = get_predictor()
    if not p.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Model pipeline not available: {p.load_error or 'Uninitialized'}"
        )

    try:
        return p.predict(telemetry)
    except Exception as exc:
        logger.error("Inference failure on telemetry: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal inference failure: {str(exc)}"
        )


@app.post(
    "/api/v1/predict/batch",
    response_model=List[AnomalyPredictionResponse],
    tags=["Machine Learning"]
)
async def predict_batch_anomaly(batch: TelemetryBatchInput):
    """Evaluates a batch of telemetry frames."""
    p = get_predictor()
    if not p.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Model pipeline offline: {p.load_error or 'Uninitialized'}"
        )

    return p.predict_batch(batch.samples)


@app.post(
    "/api/v1/diagnostics/combined",
    response_model=CombinedDiagnosticResponse,
    tags=["Diagnostics"]
)
async def evaluate_combined_diagnostics(request: CombinedDiagnosticRequest):
    """
    Synthesizes deterministic engineering rules with probabilistic ML detection.
    Maintains clean boundaries between rule violations and ML outlier signals.
    """
    p = get_predictor()
    if not p.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Predictor offline: {p.load_error or 'Uninitialized'}"
        )

    ml_result = p.predict(request.telemetry)

    # Determine rule state
    rule_status = "NORMAL"
    rule_alerts = []
    if request.rule_diagnostics:
        rule_status = request.rule_diagnostics.overall_status
        rule_alerts = [a.model_dump() for a in request.rule_diagnostics.active_alerts]

    # Overall urgency synthesis logic
    if rule_status == "CRITICAL" or ml_result.anomaly_severity == "CRITICAL":
        urgency = "CRITICAL_ACTION_REQUIRED"
        summary = "Immediate mechanical hazard or severe multivariate anomaly detected."
        driver_action = "Pull over safely to the shoulder when clear and turn off the engine."
    elif rule_status == "WARNING" or ml_result.anomaly_severity == "WARNING":
        urgency = "ELEVATED_RISK"
        summary = "Sensor metrics or multivariate relationships deviate from normal baseline."
        driver_action = "Drive moderately and proceed to nearest service center or inspect vehicle."
    else:
        urgency = "NORMAL"
        summary = "All monitored sensor channels and multivariate distributions are nominal."
        driver_action = "Normal driving conditions. System monitoring actively in background."

    separation_explanation = (
        "Deterministic rules detect single-sensor threshold breaches (e.g. Coolant > 110°C). "
        "The Isolation Forest ML model detects anomalous combinations across all 8 dimensions "
        "simultaneously, even before any individual threshold has been crossed."
    )

    synthesis = {
        "overall_urgency": urgency,
        "summary": summary,
        "driver_action": driver_action,
        "rule_severity": rule_status,
        "ml_severity": ml_result.anomaly_severity,
        "separation_explanation": separation_explanation
    }

    rule_verdict = {
        "status": rule_status,
        "active_alerts_count": len(rule_alerts),
        "alerts": rule_alerts
    }

    now_str = datetime.now(timezone.utc).isoformat()

    return CombinedDiagnosticResponse(
        rule_verdict=rule_verdict,
        ml_verdict=ml_result,
        synthesis=synthesis,
        timestamp=now_str
    )
