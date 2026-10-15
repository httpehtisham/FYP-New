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
import { SENSOR_CONFIGS } from './config/sensors';
import type { SeverityStatus } from './config/sensors';
import { useSimulator } from './engine/useSimulator';
import { 
  evaluateAllSensors, 
  processAlertTransitions 
} from './engine/rules';
import type { 
  AlertEvent, 
  HistoryPoint 
} from './engine/rules';
import { 
  Sliders, 
  MapPin, 
  Search, 
  History, 
  FileText, 
  Sparkles,
  ShieldCheck,
  Cpu,
  Radio
} from 'lucide-react';

const MAX_ALERT_HISTORY = 20;

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [alerts, setAlerts] = useState<AlertEvent[]>([]);

  // Track previous severity per sensor to enable clean alert deduplication
  const activeSeveritiesRef = useRef<Record<string, SeverityStatus>>({});

  // Core Simulation Engine Hook (2-second snapshot interval)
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

  // Execute Pure Rule-Based Diagnostic Engine on current snapshot
  const ruleResult = useMemo(() => {
    return evaluateAllSensors(snapshot.readings, sensorHistories);
  }, [snapshot.readings, sensorHistories]);

  // Alert generation & deduplication effect: triggers only on state transitions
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

  const handleClearAlerts = () => {
    setAlerts([]);
  };

  const handleFullReset = () => {
    resetToNormal();
    activeSeveritiesRef.current = {};
  };

  return (
    <div className="min-h-screen bg-[#070B12] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* 1. Mandatory Persistent Simulation Notice */}
      <SimulationBanner />

      {/* 2. Cockpit Header with Reset Control */}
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

            {/* Overall Condition Indicator (Evaluated via Pure Rule Engine) */}
            <GlobalStatusCard 
              status={ruleResult.overallStatus} 
              scenario={scenario}
              isResetting={isResetting}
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
                    Evaluated by rule engine. Direction-aware safety thresholds and rate-of-change applied.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/80 text-slate-300 border border-slate-700/80 font-mono">
                    <Radio className={`w-3 h-3 ${isPaused ? 'text-amber-400' : 'text-cyan-400 animate-pulse'}`} />
                    <span>{isPaused ? 'Telemetry Paused' : 'Stream Active · 2.0s'}</span>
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

        {/* Phase 9 Preview: Safe Drive Radius Map Placeholder */}
        {activeTab === 'map' && (
          <div className="telemetry-card p-8 sm:p-12 text-center space-y-4">
            <div className="inline-flex p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <MapPin className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-white">Safe Drive Radius & Interactive Workshop Map</h2>
            <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
              This module will be connected in <strong>Phase 9</strong>. It calculates how many kilometers your vehicle can safely travel based on sensor rate-of-change, overlays a dynamic radius circle on OpenStreetMap, and queries nearby mechanics via Overpass API.
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-950 text-cyan-400 border border-cyan-800">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Scheduled for Phase 9 Implementation</span>
            </div>
          </div>
        )}

        {/* Phase 8 Preview: Fault Explainer Placeholder */}
        {activeTab === 'faults' && (
          <div className="telemetry-card p-8 sm:p-12 text-center space-y-4">
            <div className="inline-flex p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Search className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-white">Plain Language Fault Explainer & DTC Database</h2>
            <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
              Scheduled for <strong>Phase 8</strong>. Includes 55+ common OBD-II trouble codes, plain English symptoms, up to 3 common causes, recommended driver actions, and approximate repair cost ranges in Pakistani Rupees (PKR).
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-950 text-cyan-400 border border-cyan-800">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Scheduled for Phase 8 Implementation</span>
            </div>
          </div>
        )}

        {/* Phase 10 Preview: Anomaly History Placeholder */}
        {activeTab === 'history' && (
          <div className="telemetry-card p-8 sm:p-12 text-center space-y-4">
            <div className="inline-flex p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <History className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-white">Session Anomaly History & Telemetry Log</h2>
            <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
              Scheduled for <strong>Phase 10</strong>. Automatically records all detected threshold warnings and ML anomalies during your driving session, offering search, sensor filters, and CSV export.
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-950 text-cyan-400 border border-cyan-800">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Scheduled for Phase 10 Implementation</span>
            </div>
          </div>
        )}

        {/* Phase 10 Preview: Reports & PDF Snapshot Placeholder */}
        {activeTab === 'reports' && (
          <div className="telemetry-card p-8 sm:p-12 text-center space-y-4">
            <div className="inline-flex p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <FileText className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-white">Diagnostic Reports & Mechanic PDF Snapshot</h2>
            <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
              Scheduled for <strong>Phase 10</strong>. Generates a one-page, printable Pre-Diagnostic Snapshot PDF formatted for mechanics, complete with active DTC codes, 8 sensor readings, and estimated repair cost guidelines.
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-950 text-cyan-400 border border-cyan-800">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Scheduled for Phase 10 Implementation</span>
            </div>
          </div>
        )}
      </main>

      {/* 4. Cockpit Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070B12] px-4 lg:px-8 py-5 text-slate-500 text-xs">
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
              <span>Single-User Architecture</span>
            </span>
            <span>·</span>
            <span className="flex items-center gap-1 text-slate-400">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>Rule Engine Active</span>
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
