/**
 * AutoGuard AI - Safe Drive Radius Mathematical Model
 * 
 * Computes an experimental, direction-aware travel distance estimate (in kilometers)
 * before developing telemetry deviations reach critical vehicle operating thresholds.
 * 
 * CRITICAL TRANSPARENCY DISCLAIMER:
 * Safe Drive Radius is a simulated mathematical estimation based on real-time rate of change.
 * It is NOT a certified guarantee of vehicle mechanical survival.
 */

import type { RuleEngineResult } from './rules';
import type { AnomalyPredictionResponse } from '../services/api';

export interface ContributingFactor {
  sensorId: string;
  name: string;
  currentValue: string;
  rateOfChange: string;
  impactOnRadius: 'HIGH_RESTRICTION' | 'MODERATE_RESTRICTION' | 'NOMINAL';
}

export interface SafeDriveRadiusEstimate {
  radiusKm: number;
  timeRemainingMinutes: number;
  riskLevel: 'NORMAL' | 'ELEVATED' | 'CRITICAL';
  statusLabel: string;
  primaryLimiter: string;
  driverAdvice: string;
  confidence: 'HIGH' | 'MODERATE' | 'LOW';
  contributingFactors: ContributingFactor[];
  isStationary: boolean;
  disclaimer: string;
}

const NOMINAL_CRUISING_RADIUS_KM = 45.0; // Baseline advisory radius for normal health

export function calculateSafeDriveRadius(
  readings: Record<string, number>,
  ruleResult: RuleEngineResult | null,
  mlPrediction: AnomalyPredictionResponse | null
): SafeDriveRadiusEstimate {
  const speed = Math.max(0, readings.speed ?? 60);
  const isStationary = speed < 3;

  const disclaimer = (
    "EXPERIMENTAL ESTIMATE — NOT A GUARANTEE. Safe Drive Radius is a mathematical projection " +
    "based on simulated sensor rates of change. It does not replace certified mechanical inspection."
  );

  // Default nominal state
  if (!ruleResult || ruleResult.overallStatus === 'NORMAL') {
    // If ML detects a statistical outlier while deterministic rules are still NORMAL
    const mlAnomaly = mlPrediction?.is_anomaly ?? false;
    const baseRadius = mlAnomaly ? 32.0 : NOMINAL_CRUISING_RADIUS_KM;
    const minutes = isStationary ? 60 : Math.round((baseRadius / (speed || 60)) * 60);

    return {
      radiusKm: baseRadius,
      timeRemainingMinutes: minutes,
      riskLevel: mlAnomaly ? 'ELEVATED' : 'NORMAL',
      statusLabel: mlAnomaly ? 'Advisory: Multivariate Anomaly' : 'Nominal Cruising Perimeter',
      primaryLimiter: mlAnomaly ? 'Isolation Forest Multivariate Deviation' : 'None (System Optimal)',
      driverAdvice: mlAnomaly
        ? 'Unusual sensor pattern detected by AI model. Drive moderately and monitor telemetry.'
        : 'All sensor channels operating within standard parameters. Safe to travel to destination.',
      confidence: 'HIGH',
      contributingFactors: [],
      isStationary,
      disclaimer
    };
  }

  // 1. Critical safety override
  if (ruleResult.overallStatus === 'CRITICAL') {
    return {
      radiusKm: 0.0,
      timeRemainingMinutes: 0,
      riskLevel: 'CRITICAL',
      statusLabel: 'IMMEDIATE STOP REQUIRED (0 km)',
      primaryLimiter: 'Critical Safety Threshold Violated',
      driverAdvice: 'Critical fault active. Continued driving risks engine seizure or catastrophic failure. Pull over safely now.',
      confidence: 'HIGH',
      contributingFactors: Object.values(ruleResult.evaluations)
        .filter(e => e.severity === 'CRITICAL')
        .map(e => ({
          sensorId: e.sensorId,
          name: e.sensorName,
          currentValue: `${e.value} ${e.unit}`,
          rateOfChange: e.rateOfChangePerSec !== null ? `${e.rateOfChangePerSec > 0 ? '+' : ''}${e.rateOfChangePerSec.toFixed(2)}/s` : 'Stable',
          impactOnRadius: 'HIGH_RESTRICTION' as const
        })),
      isStationary,
      disclaimer
    };
  }

  // 2. Warning state: calculate rate-of-change physics projection
  let minEstimatedKm = NOMINAL_CRUISING_RADIUS_KM;
  let minMinutes = 60;
  let primaryLimiter = 'Telemetry Excursion';
  const factors: ContributingFactor[] = [];

  const effectiveSpeed = speed > 5 ? speed : 45.0; // Use fallback speed for distance calculation if idling

  // Evaluate Coolant Overheat trajectory
  const coolant = ruleResult.evaluations['coolant_temp'];
  if (coolant && coolant.severity === 'WARNING') {
    const temp = readings.coolant_temp ?? 95;
    const rate = coolant.rateOfChangePerSec ?? 0.08;
    // Critical threshold is 110°C
    const deltaToCrit = Math.max(0, 110 - temp);
    const effectiveRate = rate > 0.01 ? rate : 0.08;
    const secToCrit = (deltaToCrit / effectiveRate) * 0.7; // 0.7 safety margin
    const minutes = Math.max(1, Math.round(secToCrit / 60));
    const distKm = Math.max(1.5, Math.min(18.0, Number(((effectiveSpeed / 60) * minutes).toFixed(1))));

    if (distKm < minEstimatedKm) {
      minEstimatedKm = distKm;
      minMinutes = minutes;
      primaryLimiter = 'Engine Coolant Temperature Escalation';
    }

    factors.push({
      sensorId: 'coolant_temp',
      name: 'Coolant Temp',
      currentValue: `${temp.toFixed(1)} °C`,
      rateOfChange: `+${effectiveRate.toFixed(2)} °C/s`,
      impactOnRadius: 'HIGH_RESTRICTION'
    });
  }

  // Evaluate Low Oil Pressure trajectory
  const oil = ruleResult.evaluations['oil_pressure'];
  if (oil && oil.severity === 'WARNING') {
    const press = readings.oil_pressure ?? 24;
    const rate = Math.abs(oil.rateOfChangePerSec ?? 0.05);
    // Critical threshold is 20 PSI
    const deltaToCrit = Math.max(0, press - 20);
    const effectiveRate = rate > 0.01 ? rate : 0.05;
    const secToCrit = (deltaToCrit / effectiveRate) * 0.6; // Stricter 0.6 margin
    const minutes = Math.max(1, Math.round(secToCrit / 60));
    const distKm = Math.max(1.0, Math.min(12.0, Number(((effectiveSpeed / 60) * minutes).toFixed(1))));

    if (distKm < minEstimatedKm) {
      minEstimatedKm = distKm;
      minMinutes = minutes;
      primaryLimiter = 'Engine Oil Pressure Depletion';
    }

    factors.push({
      sensorId: 'oil_pressure',
      name: 'Oil Pressure',
      currentValue: `${press.toFixed(1)} PSI`,
      rateOfChange: `-${effectiveRate.toFixed(2)} PSI/s`,
      impactOnRadius: 'HIGH_RESTRICTION'
    });
  }

  // Evaluate Battery Drain trajectory
  const battery = ruleResult.evaluations['battery_voltage'];
  if (battery && battery.severity === 'WARNING') {
    const volt = readings.battery_voltage ?? 12.2;
    const rate = Math.abs(battery.rateOfChangePerSec ?? 0.015);
    const deltaToCrit = Math.max(0, volt - 11.8);
    const effectiveRate = rate > 0.005 ? rate : 0.015;
    const secToCrit = (deltaToCrit / effectiveRate) * 0.75;
    const minutes = Math.max(2, Math.round(secToCrit / 60));
    const distKm = Math.max(3.0, Math.min(22.0, Number(((effectiveSpeed / 60) * minutes).toFixed(1))));

    if (distKm < minEstimatedKm) {
      minEstimatedKm = distKm;
      minMinutes = minutes;
      primaryLimiter = 'Alternator / Battery Potential Drop';
    }

    factors.push({
      sensorId: 'battery_voltage',
      name: 'Battery Potential',
      currentValue: `${volt.toFixed(2)} V`,
      rateOfChange: `-${effectiveRate.toFixed(2)} V/s`,
      impactOnRadius: 'MODERATE_RESTRICTION'
    });
  }

  // Fallback if another warning triggered
  if (minEstimatedKm === NOMINAL_CRUISING_RADIUS_KM) {
    minEstimatedKm = 15.0;
    minMinutes = 15;
    primaryLimiter = 'General Sensor Excursion';
  }

  return {
    radiusKm: Number(minEstimatedKm.toFixed(1)),
    timeRemainingMinutes: minMinutes,
    riskLevel: 'ELEVATED',
    statusLabel: `Restricted Radius (~${minEstimatedKm} km)`,
    primaryLimiter,
    driverAdvice: `A developing sensor excursion limits safe travel. Plan to reach an automotive workshop within ~${minEstimatedKm} km.`,
    confidence: 'MODERATE',
    contributingFactors: factors,
    isStationary,
    disclaimer
  };
}
