import React, { useState, useMemo, useEffect, useRef } from 'react';
import { SimulationBanner } from './components/SimulationBanner';
import { Header } from './components/Header';
import { GlobalStatusCard } from './components/GlobalStatusCard';
import { ModuleTabs } from './components/ModuleTabs';
import type { ActiveTab } from './components/ModuleTabs';
import { SensorCard } from './components/SensorCard';
import { DriverGuidance } from './components/DriverGuidance';
import { ScenarioSelector } from './components/ScenarioSelector';
import { AlertFeed } from './components/AlertFeed';
import { SafeDriveMap } from './components/SafeDriveMap';
import { FaultExplainer } from './components/FaultExplainer';
import { AnomalyHistory } from './components/AnomalyHistory';
import type { HistoryRecord } from './components/AnomalyHistory';
import { Reports } from './components/Reports';
import { SENSOR_CONFIGS } from './config/sensors';
import type { SeverityStatus } from './config/sensors';
import { SCENARIO_DEFINITIONS } from './engine/simulator';
import type { ScenarioType } from './engine/simulator';
import { useSimulator } from './engine/useSimulator';
import { 
  evaluateAllSensors, 
  processAlertTransitions 
} from './engine/rules';
import type { 
  AlertEvent, 
  HistoryPoint 
} from './engine/rules';
import { useBackendDiagnostics } from './engine/useBackendDiagnostics';
import { calculateSafeDriveRadius } from './engine/safeRadius';
import { 
  Sliders, 
  ShieldCheck,
  Cpu,
  Radio,
  Wifi,
  WifiOff
} from 'lucide-react';

const MAX_ALERT_HISTORY = 20;
const MAX_SNAPSHOT_HISTORY = 100;

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [alerts, setAlerts] = useState<AlertEvent[]>([]);
  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);

  // Track previous severity per sensor to enable clean alert deduplication
  const activeSeveritiesRef = useRef<Record<string, SeverityStatus>>({});

  // 1. Core Simulation Engine Hook (2-second snapshot interval)
  const {
    snapshot,
    scenario,
    isResetting,
    isPaused,
    tickCount,
    setScenario,
    resetToNormal,
    togglePause,
    history,
  } = useSimulator(2000);

  // Derive previous snapshot for delta trend calculation
  const previousSnapshot = history.length >= 2 ? history[history.length - 2] : snapshot;

  // Build per-sensor time-series histories from bounded snapshot history
  const sensorHistories = useMemo(() => {
    const map: Record<string, HistoryPoint[]> = {};
    for (const config of SENSOR_CONFIGS) {
      map[config.id] = [];
    }

    for (const snap of history) {
      for (const config of SENSOR_CONFIGS) {
        if (snap.readings[config.id] !== undefined) {
          map[config.id].push({
            timestamp: snap.timestamp,
            value: snap.readings[config.id],
          });
        }
      }
    }
    return map;
  }, [history]);

  // 2. Execute Pure Rule-Based Diagnostic Engine on current snapshot
  const ruleResult = useMemo(() => {
    return evaluateAllSensors(snapshot.readings, sensorHistories);
  }, [snapshot.readings, sensorHistories]);

  // 3. Connect to Python FastAPI Backend for Isolation Forest ML Inference
  const {
    backendOnline,
    mlPrediction,
    combinedSynthesis,
  } = useBackendDiagnostics(snapshot.readings, ruleResult, isPaused);

  // 4. Calculate Mathematical Safe Drive Radius
  const radiusEstimate = useMemo(() => {
    return calculateSafeDriveRadius(snapshot.readings, ruleResult, mlPrediction);
  }, [snapshot.readings, ruleResult, mlPrediction]);

  // 5. Alert generation & deduplication effect: triggers only on state transitions
  useEffect(() => {
    const { newAlerts, updatedSeverities } = processAlertTransitions(
      activeSeveritiesRef.current,
      ruleResult.evaluations,
      snapshot.timestamp
    );

    activeSeveritiesRef.current = updatedSeverities;

    if (newAlerts.length > 0) {
      setAlerts((prev) => [...newAlerts, ...prev].slice(0, MAX_ALERT_HISTORY));
    }
  }, [ruleResult.evaluations, snapshot.timestamp]);

  // 6. Accumulate bounded session history records for CSV and History View
  useEffect(() => {
    if (!snapshot || !snapshot.timestamp) return;

    const timeFormatted = new Date(snapshot.timestamp).toLocaleTimeString();
    const scenarioDef = SCENARIO_DEFINITIONS[scenario as ScenarioType];
    
    // Summary of active fault channels
    const activeFaults = Object.values(ruleResult.evaluations)
      .filter(e => e.severity !== 'NORMAL')
      .map(e => `${e.shortName}: ${e.severity}`);
    
    const summary = activeFaults.length > 0 ? activeFaults.join(', ') : 'All channels nominal';

    const newRecord: HistoryRecord = {
      id: `${snapshot.timestamp}-${tickCount}`,
      timestamp: snapshot.timestamp,
      timeFormatted,
      scenarioName: scenarioDef.name,
      ruleStatus: ruleResult.overallStatus,
      mlAnomaly: mlPrediction?.is_anomaly ?? false,
      mlScore: mlPrediction?.raw_anomaly_score ?? null,
      mlConfidencePct: mlPrediction?.anomaly_confidence_pct ?? null,
      coolantTemp: snapshot.readings.coolant_temp ?? 90,
      oilPressure: snapshot.readings.oil_pressure ?? 40,
      rpm: snapshot.readings.rpm ?? 2000,
      speed: snapshot.readings.speed ?? 60,
      batteryVoltage: snapshot.readings.battery_voltage ?? 14.0,
      alertSummary: summary
    };

    setHistoryRecords(prev => [newRecord, ...prev].slice(0, MAX_SNAPSHOT_HISTORY));
  }, [snapshot.timestamp]);

  const handleClearAlerts = () => {
    setAlerts([]);
  };

  const handleClearHistory = () => {
    setHistoryRecords([]);
  };

  const handleFullReset = () => {
    resetToNormal();
    setAlerts([]);
    activeSeveritiesRef.current = {};
  };

  // Extract currently deviating sensor IDs for DTC correlation
  const activeFaultSensorIds = useMemo(() => {
    return Object.values(ruleResult.evaluations)
      .filter(e => e.severity !== 'NORMAL')
      .map(e => e.sensorId);
  }, [ruleResult.evaluations]);

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* 1. Permanent Safety Banner */}
      <SimulationBanner />

      {/* 2. Cockpit Header with Real-time Backend Health */}
      <Header onResetPlaceholder={handleFullReset} />

      {/* 3. Main Dashboard Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 space-y-6">
        {/* Module Navigation Tabs */}
        <ModuleTabs activeTab={activeTab} onSelectTab={setActiveTab} />

        {/* Dynamic Module Rendering */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Simulation Scenario Control Panel */}
            <ScenarioSelector
              currentScenario={scenario}
              isResetting={isResetting}
              isPaused={isPaused}
              tickCount={tickCount}
              onSelectScenario={setScenario}
              onResetToNormal={handleFullReset}
              onTogglePause={togglePause}
            />

            {/* Overall Condition Indicator with Live ML Status & Safe Radius */}
            <GlobalStatusCard 
              status={ruleResult.overallStatus} 
              scenario={scenario}
              isResetting={isResetting}
              backendOnline={backendOnline}
              mlPrediction={mlPrediction}
              radiusEstimate={radiusEstimate}
            />

            {/* Live Deduplicated Alert Feed */}
            <AlertFeed 
              alerts={alerts} 
              onClearAlerts={handleClearAlerts} 
            />

            {/* 8 Sensor Cards Section */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-cyan-400" />
                    <span>Real-Time Sensor Telemetry (8 Monitored Channels)</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Evaluated by rule engine and synced with Isolation Forest ML pipeline.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  {/* Backend connection pill */}
                  <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    backendOnline 
                      ? 'bg-cyan-950/70 text-cyan-300 border-cyan-800' 
                      : 'bg-amber-950/70 text-amber-300 border-amber-800'
                  }`}>
                    {backendOnline ? (
                      <>
                        <Wifi className="w-3 h-3 text-cyan-400 animate-pulse" />
                        <span>AI API Connected</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3 h-3 text-amber-400" />
                        <span>AI API Offline</span>
                      </>
                    )}
                  </span>

                  <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/80 text-slate-300 border border-slate-700/80 font-mono">
                    <Radio className={`w-3 h-3 ${isPaused ? 'text-amber-400' : 'text-cyan-400 animate-pulse'}`} />
                    <span>{isPaused ? 'Paused' : 'Stream Active · 2.0s'}</span>
                  </span>

                  <span className="px-2.5 py-1 rounded-full bg-cyan-950/60 text-cyan-400 border border-cyan-800/60 font-mono">
                    Tick #{tickCount}
                  </span>
                </div>
              </div>

              {/* 8 KPI Sensor Cards in a 4-column responsive grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {SENSOR_CONFIGS.map((config) => (
                  <SensorCard 
                    key={config.id} 
                    config={config} 
                    currentValue={snapshot.readings[config.id]}
                    previousValue={previousSnapshot.readings[config.id]}
                    evaluation={ruleResult.evaluations[config.id]}
                  />
                ))}
              </div>
            </div>

            {/* Driver Usability & Action Guidance */}
            <DriverGuidance />
          </div>
        )}

        {/* Phase 9: Safe Drive Radius Map */}
        {activeTab === 'map' && (
          <SafeDriveMap 
            radiusEstimate={radiusEstimate} 
            vehicleSpeed={snapshot.readings.speed ?? 60} 
          />
        )}

        {/* Phase 8: Fault Explainer & DTC Database */}
        {activeTab === 'faults' && (
          <FaultExplainer 
            activeFaultSensorIds={activeFaultSensorIds} 
          />
        )}

        {/* Phase 10: Anomaly & Telemetry Session History */}
        {activeTab === 'history' && (
          <AnomalyHistory 
            historyRecords={historyRecords} 
            onClearHistory={handleClearHistory} 
          />
        )}

        {/* Phase 11: Reports & PDF Snapshot */}
        {activeTab === 'reports' && (
          <Reports 
            readings={snapshot.readings}
            ruleResult={ruleResult}
            mlPrediction={mlPrediction}
            combinedSynthesis={combinedSynthesis}
            radiusEstimate={radiusEstimate}
            scenarioName={SCENARIO_DEFINITIONS[scenario as ScenarioType].name}
          />
        )}
      </main>

      {/* 4. Cockpit Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070B12] px-4 lg:px-8 py-5 text-slate-500 text-xs print:hidden">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-center md:text-left">
          <div>
            <p className="text-slate-400 font-medium">
              AutoGuard AI · BS Software Engineering Final Year Project (2026)
            </p>
            <p className="text-slate-500 text-[11px] mt-0.5">
              Supervised by: <strong>Dr. Zohaib</strong> · Department of Software Engineering
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <span className="flex items-center gap-1 text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>Hybrid Diagnostics (Rules + Isolation Forest)</span>
            </span>
            <span>·</span>
            <span className="flex items-center gap-1 text-slate-400">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>{backendOnline ? 'FastAPI Connected' : 'Local Rule Engine'}</span>
            </span>
            <span>·</span>
            <span className="text-slate-500">
              Alerts: {alerts.length} logged
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
