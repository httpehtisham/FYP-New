import React from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  AlertOctagon, 
  ShieldCheck, 
  Cpu, 
  MapPin, 
  Zap,
  RotateCcw,
  Sparkles,
  WifiOff
} from 'lucide-react';
import { SCENARIO_DEFINITIONS } from '../engine/simulator';
import type { ScenarioType } from '../engine/simulator';
import type { AnomalyPredictionResponse } from '../services/api';
import type { SafeDriveRadiusEstimate } from '../engine/safeRadius';

interface GlobalStatusCardProps {
  status: 'NORMAL' | 'WARNING' | 'CRITICAL';
  scenario: ScenarioType;
  isResetting: boolean;
  backendOnline?: boolean;
  mlPrediction?: AnomalyPredictionResponse | null;
  radiusEstimate?: SafeDriveRadiusEstimate | null;
}

export const GlobalStatusCard: React.FC<GlobalStatusCardProps> = ({ 
  status,
  scenario,
  isResetting,
  backendOnline = false,
  mlPrediction = null,
  radiusEstimate = null,
}) => {
  const scenarioDef = SCENARIO_DEFINITIONS[scenario];

  const statusConfig = {
    NORMAL: {
      title: 'Vehicle is Safe to Drive',
      badgeText: 'NORMAL — ALL SYSTEMS OPTIMAL',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      iconBoxClass: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]',
      glowClass: 'bg-emerald-500/10',
      icon: CheckCircle2,
      description: 'All 8 monitored engine sensor channels are running within safe baseline limits. No active mechanical faults or diagnostic trouble codes (DTCs) detected.',
      actionAdvice: 'Continue driving normally. Background health scanner is active.',
    },
    WARNING: {
      title: 'Telemetry Warning Detected',
      badgeText: 'WARNING — SENSOR EXCURSION',
      badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      iconBoxClass: 'bg-amber-500/15 border-amber-500/30 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.2)]',
      glowClass: 'bg-amber-500/10',
      icon: AlertTriangle,
      description: `A simulated telemetry channel is exceeding standard operating tolerance (${scenarioDef.name}). Mechanical strain or developing fault detected.`,
      actionAdvice: scenarioDef.driverAdvice,
    },
    CRITICAL: {
      title: 'Critical Mechanical Fault',
      badgeText: 'CRITICAL — DANGER LIMIT EXCEEDED',
      badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse',
      iconBoxClass: 'bg-rose-500/15 border-rose-500/30 text-rose-400 shadow-[0_0_25px_rgba(244,63,94,0.3)]',
      glowClass: 'bg-rose-500/15',
      icon: AlertOctagon,
      description: `Immediate mechanical safety threshold violated (${scenarioDef.name}). Continued driving risks severe engine damage or breakdown.`,
      actionAdvice: 'Simulated Emergency: Pull over in a safe location, turn off engine, and consult mechanic assistance.',
    },
  }[status];

  const IconComponent = statusConfig.icon;

  return (
    <div className="bg-gradient-to-r from-slate-900/90 via-[#0E1628]/95 to-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden transition-all duration-300">
      {/* Background ambient glow */}
      <div className={`absolute -right-16 -top-16 w-56 h-56 rounded-full blur-3xl pointer-events-none transition-colors duration-500 ${statusConfig.glowClass}`} />

      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
        {/* Left: Overall condition & driver advice */}
        <div className="flex items-start gap-4">
          <div className={`flex items-center justify-center w-14 h-14 rounded-2xl border shrink-0 transition-all duration-300 ${statusConfig.iconBoxClass}`}>
            <IconComponent className="w-8 h-8" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Overall Vehicle Health
              </span>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all ${statusConfig.badgeText}`}>
                <span className="w-2 h-2 rounded-full bg-current animate-pulse"></span>
                {statusConfig.badgeText}
              </span>
              {isResetting && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800 animate-pulse">
                  <RotateCcw className="w-3 h-3 animate-spin" />
                  <span>Gradually Restoring Normal Telemetry (~30s)</span>
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
              {statusConfig.title}
            </h2>

            <p className="text-sm text-slate-300 max-w-2xl mt-1 leading-relaxed">
              {statusConfig.description}
            </p>

            <div className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-200">
              <ShieldCheck className={`w-4 h-4 shrink-0 ${status === 'CRITICAL' ? 'text-rose-400' : status === 'WARNING' ? 'text-amber-400' : 'text-emerald-400'}`} />
              <span>
                <strong>Driver Action:</strong> {statusConfig.actionAdvice}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Subsystem verification status badges */}
        <div className="flex flex-wrap lg:flex-col gap-2.5 w-full lg:w-auto shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 pt-4 lg:pt-0 lg:pl-6">
          {/* Rule Engine */}
          <div className="flex items-center justify-between gap-4 bg-slate-950/70 border border-slate-800/80 rounded-xl px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span>Rule Engine:</span>
            </div>
            <span className={`font-semibold px-2 py-0.5 rounded border ${
              status === 'CRITICAL' 
                ? 'text-rose-400 bg-rose-950/50 border-rose-800/50' 
                : status === 'WARNING' 
                  ? 'text-amber-300 bg-amber-950/50 border-amber-800/50' 
                  : 'text-emerald-400 bg-emerald-950/50 border-emerald-800/50'
            }`}>
              {status}
            </span>
          </div>

          {/* AI Machine Learning */}
          <div className="flex items-center justify-between gap-4 bg-slate-950/70 border border-slate-800/80 rounded-xl px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>Isolation Forest ML:</span>
            </div>
            {backendOnline ? (
              mlPrediction?.is_anomaly ? (
                <span className="font-semibold px-2 py-0.5 rounded border text-purple-300 bg-purple-950/50 border-purple-800/50 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-purple-400 animate-pulse" />
                  <span>Outlier ({mlPrediction.anomaly_confidence_pct}%)</span>
                </span>
              ) : (
                <span className="font-semibold text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800/50">
                  Nominal (v{mlPrediction?.model_version || '1.0'})
                </span>
              )
            ) : (
              <span className="font-semibold text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/40 flex items-center gap-1 text-[11px]" title="FastAPI service offline. Operating on pure TypeScript rule engine.">
                <WifiOff className="w-3 h-3 text-amber-400" />
                <span>Local Rules Only</span>
              </span>
            )}
          </div>

          {/* Safe Drive Radius */}
          <div className="flex items-center justify-between gap-4 bg-slate-950/70 border border-slate-800/80 rounded-xl px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span>Safe Drive Radius:</span>
            </div>
            <span className={`font-semibold px-2 py-0.5 rounded border font-mono ${
              radiusEstimate?.riskLevel === 'CRITICAL' || status === 'CRITICAL'
                ? 'text-rose-400 bg-rose-950/50 border-rose-800/50' 
                : radiusEstimate?.riskLevel === 'ELEVATED' || status === 'WARNING'
                  ? 'text-amber-300 bg-amber-950/50 border-amber-800/50' 
                  : 'text-emerald-400 bg-emerald-950/50 border-emerald-800/50'
            }`}>
              {radiusEstimate ? `${radiusEstimate.radiusKm} km` : '45.0 km'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
