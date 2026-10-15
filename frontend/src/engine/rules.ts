/**
 * AutoGuard AI - Pure Rule-Based Diagnostic Engine
 * 
 * Provides deterministic, direction-aware diagnostic evaluation for the 8 vehicle sensor channels.
 * Evaluates thresholds, calculates actual physical rate-of-change, and handles alert deduplication.
 * 
 * Note: Thresholds are illustrative demonstration baselines for this academic prototype,
 * not certified manufacturer specifications.
 */

import { SENSOR_CONFIGS } from '../config/sensors';
import type { SensorConfig, SeverityStatus } from '../config/sensors';

export type TrendDirection = 'WORSENING' | 'IMPROVING' | 'STABLE' | 'UNKNOWN';

export interface HistoryPoint {
  timestamp: number;
  value: number;
}

export interface SensorEvaluation {
  sensorId: string;
  sensorName: string;
  shortName: string;
  value: number;
  unit: string;
  severity: SeverityStatus;
  expectedRange: string;
  explanation: string;
  recommendedAction: string;
  rateOfChangePerSec: number | null;
  trendDirection: TrendDirection;
  isWorsening: boolean;
}

export interface RuleEngineResult {
  overallStatus: SeverityStatus;
  evaluations: Record<string, SensorEvaluation>;
  activeFaultsCount: number;
  criticalCount: number;
  warningCount: number;
  timestamp: number;
}

export interface AlertEvent {
  id: string;
  sensorId: string;
  sensorName: string;
  value: number;
  unit: string;
  expectedRange: string;
  severity: 'WARNING' | 'CRITICAL' | 'RECOVERED';
  timestamp: number;
  source: 'RULE';
  explanation: string;
  recommendedAction: string;
}

/**
 * Evaluates a single sensor value against its centralized threshold configuration.
 * Safely handles invalid, NaN, infinite, or missing inputs.
 */
export function evaluateSensorReading(
  config: SensorConfig,
  rawValue: unknown,
  historyPoints?: HistoryPoint[]
): SensorEvaluation {
  // 1. Validate numerical integrity
  const value = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : NaN;

  if (Number.isNaN(value)) {
    return {
      sensorId: config.id,
      sensorName: config.name,
      shortName: config.shortName,
      value: 0,
      unit: config.unit,
      severity: 'WARNING',
      expectedRange: `${config.normalMin}–${config.normalMax} ${config.unit}`,
      explanation: 'Invalid or missing sensor telemetry signal received.',
      recommendedAction: 'Check vehicle sensor wire harness and connection integrity.',
      rateOfChangePerSec: null,
      trendDirection: 'UNKNOWN',
      isWorsening: false,
    };
  }

  // 2. Evaluate Severity
  let severity: SeverityStatus = 'NORMAL';

  if (config.criticalComparison === '>') {
    if (value >= config.criticalThreshold) {
      severity = 'CRITICAL';
    } else if (value > config.normalMax) {
      severity = 'WARNING';
    }
  } else {
    // criticalComparison === '<'
    if (value <= config.criticalThreshold) {
      severity = 'CRITICAL';
    } else if (value < config.normalMin) {
      severity = 'WARNING';
    }
  }

  // Specific dual-direction limits (Battery Voltage & Mass Air Flow)
  if (config.riskDirection === 'BOTH') {
    if (config.id === 'battery_voltage') {
      if (value <= 11.8 || value >= 15.5) {
        severity = 'CRITICAL';
      } else if (value < 12.5 || value > 14.8) {
        severity = 'WARNING';
      }
    } else if (config.id === 'maf_rate') {
      if (value <= 1.5 || value >= 30.0) {
        severity = 'CRITICAL';
      } else if (value < 2.0 || value > 25.0) {
        severity = 'WARNING';
      }
    }
  }

  // 3. Direction-aware Rate-of-Change & Trend Calculation
  const { rateOfChangePerSec, trendDirection, isWorsening } = calculateTrend(
    config,
    value,
    historyPoints
  );

  // 4. Formulate plain-English driver explanation and action
  let explanation = config.normalTip;
  let recommendedAction = 'Continue normal driving. Background scanner is monitoring system.';

  if (severity === 'CRITICAL') {
    explanation = `CRITICAL ALERT: ${config.name} reached ${value.toFixed(1)} ${config.unit}, exceeding immediate danger limit (${config.criticalComparison}${config.criticalThreshold} ${config.unit}).`;
    recommendedAction = 'Stop vehicle safely as soon as possible. Turn off engine and consult roadside technical assistance.';
  } else if (severity === 'WARNING') {
    explanation = `WARNING: ${config.name} is at ${value.toFixed(1)} ${config.unit}, outside normal safe range (${config.normalMin}–${config.normalMax} ${config.unit}). ${config.warningTip}`;
    recommendedAction = 'Monitor gauge closely, avoid aggressive driving, and plan a workshop check.';
  }

  return {
    sensorId: config.id,
    sensorName: config.name,
    shortName: config.shortName,
    value,
    unit: config.unit,
    severity,
    expectedRange: `${config.normalMin}–${config.normalMax} ${config.unit}`,
    explanation,
    recommendedAction,
    rateOfChangePerSec,
    trendDirection,
    isWorsening,
  };
}

/**
 * Calculates direction-aware rate of change per second and determines if condition is worsening.
 */
export function calculateTrend(
  config: SensorConfig,
  currentValue: number,
  historyPoints?: HistoryPoint[]
): {
  rateOfChangePerSec: number | null;
  trendDirection: TrendDirection;
  isWorsening: boolean;
} {
  if (!historyPoints || historyPoints.length < 2) {
    return {
      rateOfChangePerSec: null,
      trendDirection: 'UNKNOWN',
      isWorsening: false,
    };
  }

  // Find a suitable comparison point ~20 to 60 seconds in the past, or the oldest valid entry
  const now = historyPoints[historyPoints.length - 1].timestamp;
  let referencePoint = historyPoints[0];

  // Try to find point around 30-60s ago if available
  for (let i = historyPoints.length - 2; i >= 0; i--) {
    const elapsed = (now - historyPoints[i].timestamp) / 1000;
    if (elapsed >= 10) {
      referencePoint = historyPoints[i];
      break;
    }
  }

  const dtSeconds = (now - referencePoint.timestamp) / 1000;

  // Protect against duplicate or non-monotonic timestamps (avoid division by zero)
  if (dtSeconds <= 0.5) {
    return {
      rateOfChangePerSec: null,
      trendDirection: 'UNKNOWN',
      isWorsening: false,
    };
  }

  const dVal = currentValue - referencePoint.value;
  const rate = dVal / dtSeconds;

  // Epsilon threshold to distinguish real drift from sensor jitter
  const epsilon = config.id === 'rpm' ? 5.0 : 0.02;

  let trendDirection: TrendDirection = 'STABLE';
  let isWorsening = false;

  if (Math.abs(rate) <= epsilon) {
    trendDirection = 'STABLE';
    isWorsening = false;
  } else if (config.riskDirection === 'UP') {
    // Worsens when rising
    if (rate > epsilon) {
      trendDirection = 'WORSENING';
      isWorsening = true;
    } else {
      trendDirection = 'IMPROVING';
      isWorsening = false;
    }
  } else if (config.riskDirection === 'DOWN') {
    // Worsens when falling
    if (rate < -epsilon) {
      trendDirection = 'WORSENING';
      isWorsening = true;
    } else {
      trendDirection = 'IMPROVING';
      isWorsening = false;
    }
  } else {
    // Both directions (e.g. Battery Voltage or MAF)
    const midPoint = (config.normalMin + config.normalMax) / 2;
    const currentDist = Math.abs(currentValue - midPoint);
    const pastDist = Math.abs(referencePoint.value - midPoint);

    if (currentDist > pastDist + epsilon) {
      trendDirection = 'WORSENING';
      isWorsening = true;
    } else if (currentDist < pastDist - epsilon) {
      trendDirection = 'IMPROVING';
      isWorsening = false;
    } else {
      trendDirection = 'STABLE';
      isWorsening = false;
    }
  }

  return {
    rateOfChangePerSec: Number(rate.toFixed(3)),
    trendDirection,
    isWorsening,
  };
}

/**
 * Evaluates all 8 sensor channels and determines overall vehicle health status.
 */
export function evaluateAllSensors(
  readings: Record<string, number>,
  sensorHistories?: Record<string, HistoryPoint[]>
): RuleEngineResult {
  const evaluations: Record<string, SensorEvaluation> = {};
  let criticalCount = 0;
  let warningCount = 0;

  for (const config of SENSOR_CONFIGS) {
    const val = readings[config.id];
    const history = sensorHistories ? sensorHistories[config.id] : undefined;
    const evaluation = evaluateSensorReading(config, val, history);

    evaluations[config.id] = evaluation;

    if (evaluation.severity === 'CRITICAL') {
      criticalCount++;
    } else if (evaluation.severity === 'WARNING') {
      warningCount++;
    }
  }

  let overallStatus: SeverityStatus = 'NORMAL';
  if (criticalCount > 0) {
    overallStatus = 'CRITICAL';
  } else if (warningCount > 0) {
    overallStatus = 'WARNING';
  }

  return {
    overallStatus,
    evaluations,
    activeFaultsCount: criticalCount + warningCount,
    criticalCount,
    warningCount,
    timestamp: Date.now(),
  };
}

/**
 * Deduplicates and generates alert events based on state transitions.
 * 
 * Rules:
 * 1. Triggers an alert when a sensor transitions from NORMAL -> WARNING or NORMAL -> CRITICAL.
 * 2. Triggers an escalated alert when a sensor transitions from WARNING -> CRITICAL.
 * 3. Triggers a recovery alert when a sensor in WARNING or CRITICAL returns to NORMAL.
 * 4. Suppresses duplicate alerts if the sensor maintains the same severity on consecutive ticks.
 */
export function processAlertTransitions(
  previousSeverities: Record<string, SeverityStatus>,
  currentEvaluations: Record<string, SensorEvaluation>,
  timestamp: number = Date.now()
): {
  newAlerts: AlertEvent[];
  updatedSeverities: Record<string, SeverityStatus>;
} {
  const newAlerts: AlertEvent[] = [];
  const updatedSeverities: Record<string, SeverityStatus> = { ...previousSeverities };

  for (const [sensorId, evaluation] of Object.entries(currentEvaluations)) {
    const prevSeverity = previousSeverities[sensorId] || 'NORMAL';
    const currentSeverity = evaluation.severity;

    // Check for state changes
    if (prevSeverity !== currentSeverity) {
      if (currentSeverity === 'WARNING' || currentSeverity === 'CRITICAL') {
        // New or escalated fault event
        newAlerts.push({
          id: `alert-${timestamp}-${sensorId}-${currentSeverity}`,
          sensorId,
          sensorName: evaluation.sensorName,
          value: evaluation.value,
          unit: evaluation.unit,
          expectedRange: evaluation.expectedRange,
          severity: currentSeverity,
          timestamp,
          source: 'RULE',
          explanation: evaluation.explanation,
          recommendedAction: evaluation.recommendedAction,
        });
      } else if (currentSeverity === 'NORMAL' && prevSeverity !== 'NORMAL') {
        // Recovery event: sensor returned to safe bounds
        newAlerts.push({
          id: `recovery-${timestamp}-${sensorId}`,
          sensorId,
          sensorName: evaluation.sensorName,
          value: evaluation.value,
          unit: evaluation.unit,
          expectedRange: evaluation.expectedRange,
          severity: 'RECOVERED',
          timestamp,
          source: 'RULE',
          explanation: `${evaluation.sensorName} has recovered and is now within safe normal operating bounds (${evaluation.value.toFixed(1)} ${evaluation.unit}).`,
          recommendedAction: 'Fault condition resolved. Resume normal driving.',
        });
      }

      // Update tracked severity
      updatedSeverities[sensorId] = currentSeverity;
    }
  }

  return {
    newAlerts,
    updatedSeverities,
  };
}
