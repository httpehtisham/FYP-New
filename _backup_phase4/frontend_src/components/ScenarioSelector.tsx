import React from 'react';
import { 
  CheckCircle2, 
  Flame, 
  Droplet, 
  BatteryLow, 
  Gauge, 
  RotateCcw, 
  Play, 
  Pause,
  SlidersHorizontal,
  Info
} from 'lucide-react';
import { SCENARIO_DEFINITIONS } from '../engine/simulator';
import type { ScenarioType } from '../engine/simulator';

interface ScenarioSelectorProps {
  currentScenario: ScenarioType;
  isResetting: boolean;
  isPaused: boolean;
  tickCount: number;
  onSelectScenario: (scenario: ScenarioType) => void;
  onResetToNormal: () => void;
  onTogglePause: () => void;
}

export const ScenarioSelector: React.FC<ScenarioSelectorProps> = ({
  currentScenario,
  isResetting,
  isPaused,
  tickCount,
  onSelectScenario,
  onResetToNormal,
  onTogglePause,
}) => {
  const currentDef = SCENARIO_DEFINITIONS[currentScenario];

  const scenariosList = [
    { id: 'NORMAL' as ScenarioType, icon: CheckCircle2, color: 'text-emerald-400' },
    { id: 'COOLANT_OVERHEAT' as ScenarioType, icon: Flame, color: 'text-rose-400' },
    { id: 'LOW_OIL_PRESSURE' as ScenarioType, icon: Droplet, color: 'text-amber-400' },
    { id: 'BATTERY_DRAIN' as ScenarioType, icon: BatteryLow, color: 'text-yellow-400' },
    { id: 'HIGH_ENGINE_LOAD' as ScenarioType, icon: Gauge, color: 'text-orange-400' },
  ];

  return (
    <div className="bg-[#0C1424] border border-cyan-500/30 rounded-2xl p-4 sm:p-5 shadow-[0_4px_25px_rgba(0,0,0,0.5)]">
      {/* Top Header of Scenario Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <span>Simulation Scenario Controls</span>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/80">
                FYP Demo Mode
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a fault pattern to observe direction-aware telemetry progression.
            </p>
          </div>
        </div>

        {/* Play / Pause and Reset Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onTogglePause}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              isPaused 
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30' 
                : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700/80'
            }`}
            title={isPaused ? 'Resume live simulation' : 'Pause simulation to inspect numbers'}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'Resume' : 'Freeze'}</span>
          </button>

          <button
            onClick={onResetToNormal}
            disabled={currentScenario === 'NORMAL' && !isResetting}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              currentScenario !== 'NORMAL' || isResetting
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                : 'bg-slate-900/50 text-slate-600 border-slate-800 cursor-not-allowed'
            }`}
            title="Gradually restore all sensors to safe normal baseline"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
            <span>{isResetting ? 'Restoring...' : 'Reset Normal'}</span>
          </button>

          <span className="text-[11px] font-mono text-slate-500 ml-1">
            Tick: #{tickCount}
          </span>
        </div>
      </div>

      {/* 5 Selectable Scenario Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {scenariosList.map((item) => {
          const def = SCENARIO_DEFINITIONS[item.id];
          const isSelected = currentScenario === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => onSelectScenario(item.id)}
              className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all cursor-pointer relative ${
                isSelected
                  ? 'bg-gradient-to-b from-slate-800/90 to-slate-900/95 border-cyan-400 shadow-[0_0_15px_rgba(0,229,255,0.2)]'
                  : 'bg-slate-900/50 hover:bg-slate-800/60 border-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1.5">
                <Icon className={`w-4 h-4 ${item.color}`} />
                {isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                )}
              </div>
              <span className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                {def.shortLabel}
              </span>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 truncate max-w-full">
                {def.expectedDuration}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dynamic Scenario Feedback Bar */}
      <div className="mt-3.5 pt-3 border-t border-slate-800/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <p className="text-slate-300">
            <strong className="text-white">{currentDef.name}:</strong>{' '}
            {isResetting 
              ? 'Gradually returning all 8 sensor channels to baseline safe operating thresholds over ~30 seconds...' 
              : currentDef.description}
          </p>
        </div>

        <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-semibold shrink-0 border ${currentDef.badgeClass}`}>
          {isResetting ? 'Gradual Resetting' : currentDef.expectedDuration}
        </span>
      </div>
    </div>
  );
};
