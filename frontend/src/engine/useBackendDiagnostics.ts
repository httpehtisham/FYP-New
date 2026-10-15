/**
 * AutoGuard AI - React Hook for Backend AI Diagnostic Integration
 * 
 * Periodically sends simulated sensor telemetry to the FastAPI backend,
 * tracks ML anomaly predictions, and manages offline fallback states.
 */

import { useState, useEffect, useRef } from 'react';
import {
  checkBackendHealth,
  evaluateCombinedDiagnostics,
  type AnomalyPredictionResponse,
  type CombinedDiagnosticResponse
} from '../services/api';
import type { RuleEngineResult } from './rules';

export interface BackendDiagnosticsState {
  backendOnline: boolean;
  modelLoaded: boolean;
  isEvaluating: boolean;
  mlPrediction: AnomalyPredictionResponse | null;
  combinedSynthesis: CombinedDiagnosticResponse | null;
  lastEvaluatedAt: Date | null;
  backendError: string | null;
}

export function useBackendDiagnostics(
  readings: Record<string, number>,
  ruleResult: RuleEngineResult | null,
  isFrozen: boolean
): BackendDiagnosticsState {
  const [backendOnline, setBackendOnline] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [mlPrediction, setMlPrediction] = useState<AnomalyPredictionResponse | null>(null);
  const [combinedSynthesis, setCombinedSynthesis] = useState<CombinedDiagnosticResponse | null>(null);
  const [lastEvaluatedAt, setLastEvaluatedAt] = useState<Date | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);

  const evaluatingRef = useRef(false);

  // 1. Initial and recurring health heartbeat
  useEffect(() => {
    let mounted = true;

    async function verifyHealth() {
      const health = await checkBackendHealth();
      if (mounted) {
        setBackendOnline(health.ok);
        setModelLoaded(health.modelLoaded);
        if (!health.ok) {
          setBackendError('Backend offline. Diagnostic fallback: local rule engine only.');
        } else {
          setBackendError(null);
        }
      }
    }

    verifyHealth();
    const interval = setInterval(verifyHealth, 8000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // 2. Telemetry evaluation trigger (throttled to simulation updates)
  useEffect(() => {
    if (isFrozen || !backendOnline || evaluatingRef.current) return;
    if (!readings || Object.keys(readings).length === 0) return;

    let isSubscribed = true;

    async function runDiagnostics() {
      evaluatingRef.current = true;
      setIsEvaluating(true);

      const ruleStatus = ruleResult?.overallStatus || 'NORMAL';
      const activeAlerts = ruleResult
        ? Object.values(ruleResult.evaluations)
            .filter(e => e.severity !== 'NORMAL')
            .map(e => ({
              sensorId: e.sensorId,
              severity: e.severity,
              explanation: e.explanation,
              recommendedAction: e.recommendedAction
            }))
        : [];

      try {
        const result = await evaluateCombinedDiagnostics(readings, ruleStatus, activeAlerts);
        if (isSubscribed) {
          if (result) {
            setMlPrediction(result.ml_verdict);
            setCombinedSynthesis(result);
            setLastEvaluatedAt(new Date());
            setBackendError(null);
          }
        }
      } catch (err) {
        if (isSubscribed) {
          setBackendError(err instanceof Error ? err.message : 'Evaluation network timeout');
        }
      } finally {
        if (isSubscribed) {
          setIsEvaluating(false);
          evaluatingRef.current = false;
        }
      }
    }

    // Small delay to allow state settling and avoid render churn
    const timer = setTimeout(runDiagnostics, 350);
    return () => {
      isSubscribed = false;
      clearTimeout(timer);
    };
  }, [readings, ruleResult, isFrozen, backendOnline]);

  return {
    backendOnline,
    modelLoaded,
    isEvaluating,
    mlPrediction,
    combinedSynthesis,
    lastEvaluatedAt,
    backendError
  };
}
