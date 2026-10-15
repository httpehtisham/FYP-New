"""
AutoGuard AI - Pydantic Telemetry & Diagnostic Schemas
Strict typing, validation boundaries, and unambiguous diagnostic separation.
"""

from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field


class TelemetryInput(BaseModel):
    """
    Simulated 8-channel vehicle telemetry payload.
    Field constraints enforce realistic automotive sensor domains.
    """
    coolant_temp: float = Field(
        ...,
        ge=-40.0,
        le=160.0,
        description="Engine coolant temperature in Celsius (-40 to 160°C)"
    )
    oil_pressure: float = Field(
        ...,
        ge=0.0,
        le=150.0,
        description="Engine oil pressure in PSI (0 to 150 PSI)"
    )
    rpm: float = Field(
        ...,
        ge=0.0,
        le=9000.0,
        description="Engine rotational speed in RPM (0 to 9000 RPM)"
    )
    speed: float = Field(
        ...,
        ge=0.0,
        le=300.0,
        description="Vehicle road speed in km/h (0 to 300 km/h)"
    )
    engine_load: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        description="Calculated engine load in percent (0 to 100%)"
    )
    intake_air_temp: float = Field(
        ...,
        ge=-40.0,
        le=120.0,
        description="Intake air temperature in Celsius (-40 to 120°C)"
    )
    maf_rate: float = Field(
        ...,
        ge=0.0,
        le=120.0,
        description="Mass air flow rate in grams/sec (0 to 120 g/s)"
    )
    battery_voltage: float = Field(
        ...,
        ge=0.0,
        le=24.0,
        description="Electrical battery/alternator potential in Volts (0 to 24 V)"
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "coolant_temp": 92.4,
                "oil_pressure": 42.1,
                "rpm": 2150.0,
                "speed": 72.0,
                "engine_load": 48.5,
                "intake_air_temp": 34.2,
                "maf_rate": 14.8,
                "battery_voltage": 14.1
            }
        }
    }


class TelemetryBatchInput(BaseModel):
    """Batch of telemetry data points."""
    samples: List[TelemetryInput] = Field(..., min_length=1, max_length=100)


class FeatureContribution(BaseModel):
    """Diagnostic detail on how a sensor reading compares to normal baselines."""
    value: float
    unit: str
    baseline_normal: str
    deviation_state: Literal["NORMAL", "SUSPICIOUS_HIGH", "SUSPICIOUS_LOW"]


class AnomalyPredictionResponse(BaseModel):
    """
    Outcome of Isolation Forest unsupervised anomaly evaluation.
    Clearly states that statistical anomalies are NOT proven mechanical faults.
    """
    is_anomaly: bool
    raw_anomaly_score: float = Field(
        ...,
        description="Raw Isolation Forest decision_function value. Negative values indicate statistical outliers."
    )
    calibrated_threshold: float
    anomaly_severity: Literal["NORMAL", "WARNING", "CRITICAL"]
    anomaly_confidence_pct: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        description="Confidence estimate of multi-variate statistical anomaly certainty (0-100%)."
    )
    model_version: str
    feature_contributions: Dict[str, FeatureContribution]
    timestamp: str
    disclaimer: str = (
        "Educational AI model output. A statistical anomaly indicates an unusual "
        "multivariate pattern, NOT a certified mechanical failure."
    )


class ModelStatusResponse(BaseModel):
    """Detailed metadata and readiness status of the machine learning pipeline."""
    status: Literal["LOADED", "UNAVAILABLE", "DEGRADED"]
    model_version: str
    algorithm: str
    features: List[str]
    n_estimators: int
    contamination: float
    calibrated_decision_threshold: float
    validation_f1_score: Optional[float]
    training_date: Optional[str]
    data_provenance: str
    disclaimer: str


class ActiveRuleAlert(BaseModel):
    sensor_id: str
    status: Literal["WARNING", "CRITICAL"]
    message: str
    suggested_action: Optional[str] = None


class RuleDiagnosticsInput(BaseModel):
    overall_status: Literal["NORMAL", "WARNING", "CRITICAL"]
    active_alerts: List[ActiveRuleAlert] = []


class CombinedDiagnosticRequest(BaseModel):
    telemetry: TelemetryInput
    rule_diagnostics: Optional[RuleDiagnosticsInput] = None


class CombinedDiagnosticResponse(BaseModel):
    """
    Synthesizes deterministic engineering rules with probabilistic ML detection.
    Maintains clean boundaries between rule violations and ML outlier signals.
    """
    rule_verdict: Dict[str, Any]
    ml_verdict: AnomalyPredictionResponse
    synthesis: Dict[str, Any]
    timestamp: str
