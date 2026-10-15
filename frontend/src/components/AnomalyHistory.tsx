/**
 * AutoGuard AI - Anomaly & Telemetry History Component
 * 
 * Maintains a filterable, chronological record of telemetry events,
 * rule-engine transitions, and Isolation Forest ML anomaly classifications.
 * Includes complete CSV export functionality.
 */

import React, { useState, useMemo } from 'react';
import { 
  History, 
  Download, 
  Filter, 
  Sparkles, 
  Trash2,
  FileSpreadsheet
} from 'lucide-react';

export interface HistoryRecord {
  id: string;
  timestamp: number;
  timeFormatted: string;
  scenarioName: string;
  ruleStatus: 'NORMAL' | 'WARNING' | 'CRITICAL';
  mlAnomaly: boolean;
  mlScore: number | null;
  mlConfidencePct: number | null;
  coolantTemp: number;
  oilPressure: number;
  rpm: number;
  speed: number;
  batteryVoltage: number;
  alertSummary: string;
}

interface AnomalyHistoryProps {
  historyRecords: HistoryRecord[];
  onClearHistory: () => void;
}

export const AnomalyHistory: React.FC<AnomalyHistoryProps> = ({ 
  historyRecords,
  onClearHistory
}) => {
  const [filterMode, setFilterMode] = useState<'ALL' | 'ANOMALIES_ONLY' | 'CRITICAL_ONLY'>('ALL');

  const filteredRecords = useMemo(() => {
    return historyRecords.filter(r => {
      if (filterMode === 'ANOMALIES_ONLY') {
        return r.ruleStatus !== 'NORMAL' || r.mlAnomaly;
      }
      if (filterMode === 'CRITICAL_ONLY') {
        return r.ruleStatus === 'CRITICAL';
      }
      return true;
    });
  }, [historyRecords, filterMode]);

  // CSV Export utility
  const handleExportCSV = () => {
    if (historyRecords.length === 0) return;

    const headers = [
      'Timestamp_ISO',
      'Time',
      'Scenario',
      'Rule_Status',
      'ML_Anomaly_Detected',
      'ML_Raw_Score',
      'ML_Confidence_Pct',
      'Coolant_Temp_C',
      'Oil_Pressure_PSI',
      'Engine_RPM',
      'Vehicle_Speed_KMH',
      'Battery_Voltage_V',
      'Summary_Notes'
    ];

    const rows = historyRecords.map(r => [
      new Date(r.timestamp).toISOString(),
      `"${r.timeFormatted}"`,
      `"${r.scenarioName}"`,
      r.ruleStatus,
      r.mlAnomaly ? 'YES' : 'NO',
      r.mlScore !== null ? r.mlScore.toFixed(4) : 'N/A',
      r.mlConfidencePct !== null ? `${r.mlConfidencePct}%` : 'N/A',
      r.coolantTemp.toFixed(1),
      r.oilPressure.toFixed(1),
      r.rpm.toFixed(0),
      r.speed.toFixed(0),
      r.batteryVoltage.toFixed(2),
      `"${r.alertSummary.replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `AutoGuard_AI_Telemetry_Session_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-gradient-to-r from-slate-900 via-[#0D1527] to-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <History className="w-5 h-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white m-0">
              Diagnostic & Telemetry Session History
            </h2>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Bounded in-memory chronological stream of vehicle sensor frames, rule transitions, and AI model anomaly scores.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            disabled={historyRecords.length === 0}
            className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs transition-all shadow-[0_0_15px_rgba(0,229,255,0.25)] cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={onClearHistory}
            disabled={historyRecords.length === 0}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-rose-400 border border-slate-700 transition-colors disabled:opacity-30 cursor-pointer"
            title="Clear session history"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-cyan-400 ml-1 mr-2" />
          <button
            onClick={() => setFilterMode('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterMode === 'ALL'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white bg-slate-800/40'
            }`}
          >
            All Snapshots ({historyRecords.length})
          </button>
          <button
            onClick={() => setFilterMode('ANOMALIES_ONLY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterMode === 'ANOMALIES_ONLY'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white bg-slate-800/40'
            }`}
          >
            Alerts & ML Outliers
          </button>
          <button
            onClick={() => setFilterMode('CRITICAL_ONLY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterMode === 'CRITICAL_ONLY'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'text-slate-400 hover:text-white bg-slate-800/40'
            }`}
          >
            Critical Only
          </button>
        </div>

        <div className="text-xs text-slate-400 pr-2">
          Session Bounded to <strong className="text-cyan-400">100</strong> snapshots
        </div>
      </div>

      {/* History Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Scenario</th>
                <th className="py-3 px-4">Rule Engine</th>
                <th className="py-3 px-4">AI Model Status</th>
                <th className="py-3 px-4">Coolant</th>
                <th className="py-3 px-4">Oil PSI</th>
                <th className="py-3 px-4">RPM</th>
                <th className="py-3 px-4">Voltage</th>
                <th className="py-3 px-4">Diagnostic Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredRecords.map((r) => (
                <tr key={r.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                    {r.timeFormatted}
                  </td>
                  <td className="py-3 px-4 font-sans text-slate-200 whitespace-nowrap font-medium">
                    {r.scenarioName}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-sans">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                      r.ruleStatus === 'CRITICAL'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : r.ruleStatus === 'WARNING'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    }`}>
                      {r.ruleStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-sans">
                    {r.mlAnomaly ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
                        <Sparkles className="w-2.5 h-2.5" />
                        Outlier ({r.mlConfidencePct}%)
                      </span>
                    ) : (
                      <span className="text-slate-500 text-[11px]">Nominal</span>
                    )}
                  </td>
                  <td className={`py-3 px-4 ${r.coolantTemp > 105 ? 'text-rose-400 font-bold' : 'text-slate-300'}`}>
                    {r.coolantTemp.toFixed(1)}°C
                  </td>
                  <td className={`py-3 px-4 ${r.oilPressure < 25 ? 'text-rose-400 font-bold' : 'text-slate-300'}`}>
                    {r.oilPressure.toFixed(1)} PSI
                  </td>
                  <td className="py-3 px-4 text-slate-300">
                    {r.rpm.toFixed(0)}
                  </td>
                  <td className={`py-3 px-4 ${r.batteryVoltage < 12.0 ? 'text-amber-400 font-bold' : 'text-slate-300'}`}>
                    {r.batteryVoltage.toFixed(2)}V
                  </td>
                  <td className="py-3 px-4 font-sans text-slate-400 max-w-xs truncate">
                    {r.alertSummary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredRecords.length === 0 && (
            <div className="p-12 text-center text-slate-500 font-sans">
              <FileSpreadsheet className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium">No telemetry history records found</p>
              <p className="text-xs text-slate-600 mt-1">
                Telemetry snapshots accumulate automatically every 2 seconds while the simulator is running.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
