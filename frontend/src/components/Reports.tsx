/**
 * AutoGuard AI - Reports & Pre-Diagnostic Mechanic Snapshot
 * 
 * Generates an official, printable pre-diagnostic summary report designed for 
 * automotive mechanics, university evaluators, and driver handover.
 * Includes native print/PDF styling and JSON snapshot download.
 */

import React from 'react';
import { 
  FileText, 
  Printer, 
  Download, 
  AlertTriangle, 
  AlertOctagon, 
  CheckCircle2, 
  Cpu, 
  Wrench
} from 'lucide-react';
import { SENSOR_CONFIGS } from '../config/sensors';
import type { RuleEngineResult } from '../engine/rules';
import type { AnomalyPredictionResponse, CombinedDiagnosticResponse } from '../services/api';
import type { SafeDriveRadiusEstimate } from '../engine/safeRadius';

interface ReportsProps {
  readings: Record<string, number>;
  ruleResult: RuleEngineResult | null;
  mlPrediction: AnomalyPredictionResponse | null;
  combinedSynthesis: CombinedDiagnosticResponse | null;
  radiusEstimate: SafeDriveRadiusEstimate | null;
  scenarioName: string;
}

export const Reports: React.FC<ReportsProps> = ({
  readings,
  ruleResult,
  mlPrediction,
  combinedSynthesis,
  radiusEstimate,
  scenarioName
}) => {
  const reportDate = new Date();
  const reportId = `AGAI-RPT-${reportDate.getFullYear()}${(reportDate.getMonth() + 1).toString().padStart(2, '0')}${reportDate.getDate().toString().padStart(2, '0')}-${reportDate.getHours()}${reportDate.getMinutes()}`;

  const overallSeverity = ruleResult?.overallStatus || 'NORMAL';
  const mlAnomaly = mlPrediction?.is_anomaly ?? false;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJSON = () => {
    const reportPayload = {
      report_id: reportId,
      timestamp: reportDate.toISOString(),
      vehicle_profile: {
        vin: 'SIM-AGAI-2026-PAK',
        make: 'AutoGuard Academic Prototype',
        model_year: 2026,
        engine_type: 'Simulated 1.8L DOHC 4-Cylinder Petrol'
      },
      telemetry_snapshot: readings,
      rule_diagnostics: {
        status: overallSeverity,
        active_faults_count: ruleResult?.activeFaultsCount ?? 0,
        evaluations: ruleResult?.evaluations ?? {}
      },
      machine_learning_inference: mlPrediction,
      combined_synthesis: combinedSynthesis?.synthesis ?? null,
      safe_drive_radius: radiusEstimate,
      disclaimer: 'Educational demonstration only. Not connected to a real vehicle.'
    };

    const blob = new Blob([JSON.stringify(reportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${reportId}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar (hidden when printing) */}
      <div className="print:hidden bg-gradient-to-r from-slate-900 via-[#0D1527] to-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <FileText className="w-5 h-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white m-0">
              Pre-Diagnostic Mechanic Summary
            </h2>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Structured automotive inspection snapshot ready for printing or handoff to a mechanic.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs transition-all shadow-[0_0_15px_rgba(0,229,255,0.25)] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>

          <button
            onClick={handleDownloadJSON}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>JSON Data</span>
          </button>
        </div>
      </div>

      {/* Printable Report Document Container */}
      <div className="bg-[#0B111E] print:bg-white print:text-black border border-slate-800 print:border-black rounded-2xl p-6 sm:p-10 shadow-2xl space-y-6 text-slate-200 print:shadow-none">
        
        {/* Document Header */}
        <div className="border-b border-slate-800 print:border-black pb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xl font-bold text-white print:text-black tracking-tight">
                AutoGuard <span className="text-cyan-400 print:text-black">AI</span>
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 text-cyan-300 border border-cyan-800 print:border-black print:text-black print:bg-transparent">
                PRE-DIAGNOSTIC SNAPSHOT
              </span>
            </div>
            <p className="text-xs text-slate-400 print:text-gray-600 mt-1">
              Final Year Project 2026 · BS Software Engineering Vehicle Diagnostics Engine
            </p>
          </div>

          <div className="text-right text-xs space-y-0.5">
            <div className="font-mono text-slate-300 print:text-black font-bold">
              Report ID: {reportId}
            </div>
            <div className="text-slate-400 print:text-gray-600">
              Generated: {reportDate.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Vehicle & Scenario Profile */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-900/80 print:bg-gray-100 p-4 rounded-xl border border-slate-800 print:border-gray-300">
          <div>
            <span className="text-slate-500 print:text-gray-500 block text-[10px] uppercase">Simulated VIN</span>
            <strong className="text-white print:text-black font-mono">SIM-AGAI-2026-PAK</strong>
          </div>
          <div>
            <span className="text-slate-500 print:text-gray-500 block text-[10px] uppercase">Active Scenario</span>
            <strong className="text-cyan-400 print:text-black">{scenarioName}</strong>
          </div>
          <div>
            <span className="text-slate-500 print:text-gray-500 block text-[10px] uppercase">Engine Platform</span>
            <strong className="text-white print:text-black">1.8L DOHC EFI</strong>
          </div>
          <div>
            <span className="text-slate-500 print:text-gray-500 block text-[10px] uppercase">Telemetry Protocol</span>
            <strong className="text-white print:text-black font-mono">OBD-II / CAN-Bus</strong>
          </div>
        </div>

        {/* Executive Diagnostic Summary Banner */}
        <div className={`p-5 rounded-xl border ${
          overallSeverity === 'CRITICAL'
            ? 'bg-rose-950/20 border-rose-500/40 text-rose-200 print:bg-red-50 print:border-red-400 print:text-red-900'
            : overallSeverity === 'WARNING'
            ? 'bg-amber-950/20 border-amber-500/40 text-amber-200 print:bg-yellow-50 print:border-yellow-400 print:text-yellow-900'
            : 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200 print:bg-green-50 print:border-green-400 print:text-green-900'
        }`}>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              {overallSeverity === 'CRITICAL' ? (
                <AlertOctagon className="w-6 h-6 text-rose-400 print:text-red-700" />
              ) : overallSeverity === 'WARNING' ? (
                <AlertTriangle className="w-6 h-6 text-amber-400 print:text-yellow-700" />
              ) : (
                <CheckCircle2 className="w-6 h-6 text-emerald-400 print:text-green-700" />
              )}
              <div>
                <h3 className="text-base font-bold text-white print:text-black">
                  {overallSeverity === 'CRITICAL'
                    ? 'CRITICAL FAULT DETECTED — WORKSHOP ATTENTION IMMEDIATE'
                    : overallSeverity === 'WARNING'
                    ? 'TELEMETRY WARNING — INSPECTION RECOMMENDED'
                    : 'ALL MONITORED SYSTEMS NOMINAL'}
                </h3>
                <p className="text-xs mt-0.5 opacity-90">
                  {combinedSynthesis?.synthesis.driver_action || 'System running in standard operating bounds.'}
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase block opacity-75">Safe Travel Radius</span>
              <strong className="text-base font-bold font-mono">
                {radiusEstimate ? `${radiusEstimate.radiusKm} km` : 'Advisory: 45 km'}
              </strong>
            </div>
          </div>
        </div>

        {/* Dual Diagnostic Architecture Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Rule Engine Box */}
          <div className="bg-slate-900/60 print:bg-gray-50 border border-slate-800 print:border-gray-300 p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white print:text-black uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" /> Rule Diagnostic Engine
              </span>
              <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                overallSeverity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-300' :
                overallSeverity === 'WARNING' ? 'bg-amber-500/20 text-amber-300' :
                'bg-emerald-500/20 text-emerald-300'
              }`}>
                {overallSeverity}
              </span>
            </div>
            <p className="text-slate-400 print:text-gray-600 leading-relaxed">
              Deterministic threshold checks. Evaluates physical sensor constraints and direction-aware rate-of-change.
            </p>
            <div className="text-slate-300 print:text-black font-medium">
              Active Warning Channels: <strong>{ruleResult?.activeFaultsCount ?? 0} / 8</strong>
            </div>
          </div>

          {/* Machine Learning Box */}
          <div className="bg-slate-900/60 print:bg-gray-50 border border-slate-800 print:border-gray-300 p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white print:text-black uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-purple-400" /> Isolation Forest AI Pipeline
              </span>
              <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                mlAnomaly ? 'bg-purple-500/20 text-purple-300' : 'bg-emerald-500/20 text-emerald-300'
              }`}>
                {mlAnomaly ? 'OUTLIER DETECTED' : 'NORMAL DISTRIBUTION'}
              </span>
            </div>
            <p className="text-slate-400 print:text-gray-600 leading-relaxed">
              Unsupervised multi-variate anomaly detection across 8 sensor dimensions simultaneously.
            </p>
            <div className="text-slate-300 print:text-black font-medium flex items-center justify-between">
              <span>Decision Score: <strong>{mlPrediction ? mlPrediction.raw_anomaly_score.toFixed(4) : 'N/A'}</strong></span>
              <span>Confidence: <strong>{mlPrediction ? `${mlPrediction.anomaly_confidence_pct}%` : 'N/A'}</strong></span>
            </div>
          </div>
        </div>

        {/* 8-Channel Sensor Telemetry Table */}
        <div>
          <h4 className="text-xs font-bold text-white print:text-black uppercase tracking-wider mb-2.5">
            Real-Time 8-Channel Telemetry Snapshot
          </h4>
          <div className="border border-slate-800 print:border-gray-300 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 print:bg-gray-200 text-slate-400 print:text-black uppercase text-[10px] border-b border-slate-800 print:border-gray-300">
                <tr>
                  <th className="py-2.5 px-3">Sensor Channel</th>
                  <th className="py-2.5 px-3">Observed Value</th>
                  <th className="py-2.5 px-3">Manufacturer Baseline</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Technician Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 print:divide-gray-200 font-mono">
                {SENSOR_CONFIGS.map(cfg => {
                  const val = readings[cfg.id] ?? cfg.placeholderValue;
                  const evalItem = ruleResult?.evaluations[cfg.id];
                  const sev = evalItem?.severity || 'NORMAL';

                  return (
                    <tr key={cfg.id} className="hover:bg-slate-850/40 print:hover:bg-transparent">
                      <td className="py-2.5 px-3 font-sans text-white print:text-black font-medium">
                        {cfg.name}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-cyan-400 print:text-black">
                        {val.toFixed(1)} {cfg.unit}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 print:text-gray-600">
                        {cfg.normalMin} - {cfg.normalMax} {cfg.unit}
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          sev === 'CRITICAL' ? 'bg-rose-500/20 text-rose-300 print:text-red-700' :
                          sev === 'WARNING' ? 'bg-amber-500/20 text-amber-300 print:text-yellow-700' :
                          'bg-emerald-500/20 text-emerald-300 print:text-green-700'
                        }`}>
                          {sev}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-400 print:text-gray-600 text-[11px]">
                        {evalItem?.explanation || cfg.normalTip}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Suggested Mechanic Action & Disclaimer */}
        <div className="bg-slate-900/60 print:bg-gray-100 p-4 rounded-xl border border-slate-800 print:border-gray-300 text-xs space-y-2">
          <h4 className="font-bold text-white print:text-black uppercase text-[11px] flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-cyan-400" /> Technician Next Steps
          </h4>
          <p className="text-slate-300 print:text-gray-700 leading-relaxed">
            1. Connect professional OBD-II scan tool to physical vehicle DLC port to read active and pending DTC freeze-frames.<br />
            2. Visually verify fluid levels (coolant reservoir, oil dipstick) before performing road tests.<br />
            3. Conduct multimeter voltage drop test on alternator B+ terminal and battery ground strap.
          </p>
        </div>

        {/* University Academic Footer & Disclaimer */}
        <div className="border-t border-slate-800 print:border-gray-400 pt-4 text-[11px] text-slate-500 print:text-gray-600 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <strong>AutoGuard AI Academic Prototype:</strong> Telemetry generated for university demonstration. 
            Does not replace certified vehicle inspection.
          </div>
          <div className="shrink-0 font-mono">
            Page 1 of 1 · AutoGuard FYP 2026
          </div>
        </div>
      </div>
    </div>
  );
};
