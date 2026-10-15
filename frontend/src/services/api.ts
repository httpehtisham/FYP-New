/**
 * AutoGuard AI - Backend API Integration Service
 * 
 * Communicates with the FastAPI local service for Isolation Forest
 * anomaly evaluation, model telemetry inspection, and combined diagnostics.
 */

export const API_BASE_URL = 
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export interface TelemetryPayload {
  coolant_temp: number;
  oil_pressure: number;
  rpm: number;
  speed: number;
  engine_load: number;
  intake_air_temp: number;
  maf_rate: number;
  battery_voltage: number;
}

export interface FeatureContribution {
  value: number;
  unit: string;
  baseline_normal: string;
  deviation_state: 'NORMAL' | 'SUSPICIOUS_HIGH' | 'SUSPICIOUS_LOW';
}

export interface AnomalyPredictionResponse {
  is_anomaly: boolean;
  raw_anomaly_score: number;
  calibrated_threshold: number;
  anomaly_severity: 'NORMAL' | 'WARNING' | 'CRITICAL';
  anomaly_confidence_pct: number;
  model_version: string;
  feature_contributions: Record<string, FeatureContribution>;
  timestamp: string;
  disclaimer: string;
}

export interface ModelStatusResponse {
  status: 'LOADED' | 'UNAVAILABLE' | 'DEGRADED';
  model_version: string;
  algorithm: string;
  features: string[];
  n_estimators: number;
  contamination: number;
  calibrated_decision_threshold: number;
  validation_f1_score: number | null;
  training_date: string | null;
  data_provenance: string;
  disclaimer: string;
}

export interface CombinedDiagnosticResponse {
  rule_verdict: {
    status: 'NORMAL' | 'WARNING' | 'CRITICAL';
    active_alerts_count: number;
    alerts: Array<{
      sensor_id: string;
      status: 'WARNING' | 'CRITICAL';
      message: string;
      suggested_action?: string;
    }>;
  };
  ml_verdict: AnomalyPredictionResponse;
  synthesis: {
    overall_urgency: 'NORMAL' | 'ADVISORY' | 'ELEVATED_RISK' | 'CRITICAL_ACTION_REQUIRED';
    summary: string;
    driver_action: string;
    rule_severity: string;
    ml_severity: string;
    separation_explanation: string;
  };
  timestamp: string;
}

/**
 * Executes fetch with timeout protection to prevent dashboard freezing.
 */
async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 2500): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    return response;
  } finally {
    clearTimeout(id);
  }
}

/**
 * Checks backend connectivity and model operational readiness.
 */
export async function checkBackendHealth(): Promise<{ ok: boolean; modelLoaded: boolean; version?: string }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/api/v1/health`, { method: 'GET' }, 2000);
    if (!res.ok) return { ok: false, modelLoaded: false };
    const data = await res.json();
    return {
      ok: data.status === 'ok',
      modelLoaded: Boolean(data.model_loaded),
      version: data.api_version
    };
  } catch {
    return { ok: false, modelLoaded: false };
  }
}

/**
 * Retrieves loaded Isolation Forest model metadata and threshold metrics.
 */
export async function fetchModelStatus(): Promise<ModelStatusResponse | null> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/api/v1/model/status`, { method: 'GET' }, 2000);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Sends current 8-sensor frame to backend for Isolation Forest anomaly scoring.
 */
export async function evaluateTelemetry(telemetry: Record<string, number>): Promise<AnomalyPredictionResponse | null> {
  try {
    const payload: TelemetryPayload = {
      coolant_temp: telemetry.coolant_temp ?? 90,
      oil_pressure: telemetry.oil_pressure ?? 40,
      rpm: telemetry.rpm ?? 2000,
      speed: telemetry.speed ?? 60,
      engine_load: telemetry.engine_load ?? 40,
      intake_air_temp: telemetry.intake_air_temp ?? 30,
      maf_rate: telemetry.maf_rate ?? 12,
      battery_voltage: telemetry.battery_voltage ?? 14.0
    };

    const res = await fetchWithTimeout(`${API_BASE_URL}/api/v1/predict/anomaly`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }, 2500);

    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Sends telemetry alongside frontend rule alerts to retrieve unified diagnostic synthesis.
 */
export async function evaluateCombinedDiagnostics(
  telemetry: Record<string, number>,
  ruleStatus: 'NORMAL' | 'WARNING' | 'CRITICAL',
  ruleAlerts: Array<{ sensorId: string; severity: string; explanation: string; recommendedAction: string }>
): Promise<CombinedDiagnosticResponse | null> {
  try {
    const payload = {
      telemetry: {
        coolant_temp: telemetry.coolant_temp ?? 90,
        oil_pressure: telemetry.oil_pressure ?? 40,
        rpm: telemetry.rpm ?? 2000,
        speed: telemetry.speed ?? 60,
        engine_load: telemetry.engine_load ?? 40,
        intake_air_temp: telemetry.intake_air_temp ?? 30,
        maf_rate: telemetry.maf_rate ?? 12,
        battery_voltage: telemetry.battery_voltage ?? 14.0
      },
      rule_diagnostics: {
        overall_status: ruleStatus,
        active_alerts: ruleAlerts.map(a => ({
          sensor_id: a.sensorId,
          status: a.severity,
          message: a.explanation,
          suggested_action: a.recommendedAction
        }))
      }
    };

    const res = await fetchWithTimeout(`${API_BASE_URL}/api/v1/diagnostics/combined`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }, 2500);

    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
