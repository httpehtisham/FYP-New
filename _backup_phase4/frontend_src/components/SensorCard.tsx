import React, { useState } from 'react';
import { 
  Thermometer, 
  Droplet, 
  Gauge, 
  Activity, 
  Cpu, 
  Wind, 
  Compass, 
  Zap, 
  ChevronDown, 
  ChevronUp, 
  Info,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  AlertTriangle,
  ShieldCheck
} from 'lucide-react';
import type { SensorConfig } from '../config/sensors';
import type { SensorEvaluation } from '../engine/rules';

interface SensorCardProps {
  config: SensorConfig;
  currentValue?: number;
  previousValue?: number;
  evaluation?: SensorEvaluation;
}

const ICONS: Record<string, React.ElementType> = {
  Thermometer,
  Droplet,
  Gauge,
  Activity,
  Cpu,
  Wind,
  Compass,
  Zap,
};

export const SensorCard: React.FC<SensorCardProps> = ({ 
  config, 
  currentValue,
  previousValue,
  evaluation 
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const val = currentValue ?? config.placeholderValue;
  const prevVal = previousValue ?? val;
  const IconComponent = ICONS[config.iconName] || Activity;

  // Use pure rule engine evaluation if available, otherwise fallback
  const severity = evaluation?.severity ?? 'NORMAL';
  const isWorsening = evaluation?.isWorsening ?? false;
  const rateOfChange = evaluation?.rateOfChangePerSec ?? null;
  const trendDir = evaluation?.trendDirection ?? 'STABLE';

  // Fallback simple direction trend if evaluation not ready
  const delta = val - prevVal;
  const epsilon = config.id === 'rpm' ? 10 : 0.05;
  let simpleTrend: 'RISING' | 'FALLING' | 'STABLE' = 'STABLE';
  if (delta > epsilon) simpleTrend = 'RISING';
  else if (delta < -epsilon) simpleTrend = 'FALLING';

  // Calculate percentage within scale for progress bar
  let minScale = config.normalMin * 0.7;
  let maxScale = config.normalMax * 1.3;
  if (config.id === 'speed') {
    minScale = 0;
    maxScale = 220;
  } else if (config.id === 'engine_load') {
    minScale = 0;
    maxScale = 100;
  } else if (config.id === 'battery_voltage') {
    minScale = 10.0;
    maxScale = 16.0;
  }

  const rangeSpan = maxScale - minScale;
  const clampedVal = Math.max(minScale, Math.min(maxScale, val));
  const progressPercent = Math.round(((clampedVal - minScale) / (rangeSpan || 1)) * 100);

  // Card border styling based on live severity
  const cardBorderClass = 
    severity === 'CRITICAL' 
      ? 'border-rose-500/80 shadow-[0_0_20px_rgba(244,63,94,0.35)] card-critical' 
      : severity === 'WARNING' 
        ? 'border-amber-500/70 shadow-[0_0_15px_rgba(245,158,11,0.25)] card-warning' 
        : 'border-slate-800 hover:border-slate-700 card-normal';

  const badgeClass = 
    severity === 'CRITICAL'
      ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse'
      : severity === 'WARNING'
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
        : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';

  const progressColor = 
    severity === 'CRITICAL'
      ? 'bg-rose-500'
      : severity === 'WARNING'
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  return (
    <div className={`telemetry-card p-4 sm:p-5 flex flex-col justify-between transition-all duration-300 ${cardBorderClass}`}>
      {/* Top row: Sensor identity & status pill */}
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 border ${
              severity === 'CRITICAL' 
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-400' 
                : severity === 'WARNING' 
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-400' 
                  : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
            }`}>
              <IconComponent className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight leading-tight">
                {config.shortName}
              </h3>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                {config.name}
              </p>
            </div>
          </div>

          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${badgeClass}`}>
            {severity}
          </span>
        </div>

        {/* Middle row: Live telemetry value & Trend Indicator */}
        <div className="mt-4 flex items-baseline justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className={`text-3xl font-extrabold tracking-tight font-mono transition-colors duration-200 ${
              severity === 'CRITICAL' ? 'text-rose-400' : severity === 'WARNING' ? 'text-amber-300' : 'text-white'
            }`}>
              {val.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </span>
            <span className="text-xs font-semibold text-cyan-400 font-mono">
              {config.unit}
            </span>
          </div>

          {/* Direction-aware trend feedback */}
          <div className="flex flex-col items-end gap-0.5">
            <div className="flex items-center gap-1 text-[11px] font-medium">
              {simpleTrend === 'RISING' && (
                <span className={`flex items-center gap-0.5 ${config.riskDirection === 'UP' ? 'text-rose-400' : 'text-emerald-400'}`} title="Reading is rising">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span className="text-[10px]">Rising</span>
                </span>
              )}
              {simpleTrend === 'FALLING' && (
                <span className={`flex items-center gap-0.5 ${config.riskDirection === 'DOWN' ? 'text-rose-400' : 'text-cyan-400'}`} title="Reading is falling">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  <span className="text-[10px]">Falling</span>
                </span>
              )}
              {simpleTrend === 'STABLE' && (
                <span className="flex items-center gap-0.5 text-slate-400" title="Reading is stable">
                  <Minus className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-[10px]">Stable</span>
                </span>
              )}
            </div>

            {/* Rate of Change per second if available */}
            {rateOfChange !== null && Math.abs(rateOfChange) > 0.005 && (
              <span className={`text-[10px] font-mono ${isWorsening ? 'text-rose-400/90' : 'text-slate-400'}`}>
                {rateOfChange > 0 ? `+${rateOfChange}` : rateOfChange} {config.unit}/s
              </span>
            )}
          </div>
        </div>

        {/* Visual Progress / Safe Range Gauge */}
        <div className="mt-3.5">
          <div className="flex justify-between text-[10px] text-slate-400 font-mono mb-1">
            <span>Safe: {config.normalMin}–{config.normalMax} {config.unit}</span>
            <span className="text-slate-500">Crit: {config.criticalComparison}{config.criticalThreshold}</span>
          </div>

          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden relative">
            <div
              className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bottom section: Driver explanation drawer */}
      <div className="mt-4 pt-3 border-t border-slate-800/80">
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="w-full flex items-center justify-between text-[11px] font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer py-0.5"
          aria-expanded={showDetails}
        >
          <span className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5" />
            <span>What does this mean?</span>
          </span>
          {showDetails ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {showDetails && (
          <div className="mt-2.5 p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 leading-relaxed space-y-2">
            <p>{config.driverDescription}</p>

            {evaluation ? (
              <div className="space-y-1.5 border-t border-slate-800/80 pt-2">
                <div className="flex items-start gap-1.5 text-slate-200">
                  {severity === 'NORMAL' ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <span><strong>Assessment:</strong> {evaluation.explanation}</span>
                </div>
                <div className="text-slate-400">
                  <strong className="text-slate-300">Action:</strong> {evaluation.recommendedAction}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                <span className="text-slate-400">Driver Tip:</span>
                <span className={severity === 'CRITICAL' ? 'text-rose-400' : severity === 'WARNING' ? 'text-amber-300' : 'text-emerald-400'}>
                  {severity === 'NORMAL' ? config.normalTip : config.warningTip}
                </span>
              </div>
            )}

            <div className="text-[10px] text-slate-400 border-t border-slate-800/80 pt-1.5 flex justify-between">
              <span><strong>Trend:</strong> {trendDir} {isWorsening ? '(Worsening)' : ''}</span>
              <span><strong>Direction:</strong> {config.riskDirection === 'UP' ? 'Worsens ↑' : config.riskDirection === 'DOWN' ? 'Worsens ↓' : 'Worsens ↕'}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
