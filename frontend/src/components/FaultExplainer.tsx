/**
 * AutoGuard AI - Fault Explainer & DTC Database
 * 
 * Provides an interactive, searchable catalogue of 55+ OBD-II Diagnostic Trouble Codes,
 * plain-language driver summaries, PKR repair cost estimates, and live telemetry correlation.
 */

import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  AlertTriangle, 
  Wrench, 
  ChevronRight, 
  Info,
  CheckCircle2,
  X,
  Layers
} from 'lucide-react';
import { DTC_LIST, DTC_CATEGORIES, searchDtc } from '../data/dtcData';
import type { DtcRecord } from '../data/dtcData';

interface FaultExplainerProps {
  activeFaultSensorIds?: string[];
  onSelectSensorDtc?: (code: string) => void;
}

export const FaultExplainer: React.FC<FaultExplainerProps> = ({ 
  activeFaultSensorIds = [] 
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCode, setSelectedCode] = useState<DtcRecord | null>(null);

  // Filtered trouble code list
  const filteredCodes = useMemo(() => {
    return searchDtc(searchQuery, selectedCategory);
  }, [searchQuery, selectedCategory]);

  // Identify any DTCs directly tied to current active sensor alerts
  const correlatedCodes = useMemo(() => {
    if (activeFaultSensorIds.length === 0) return [];
    return DTC_LIST.filter(c => c.relatedSensorId && activeFaultSensorIds.includes(c.relatedSensorId));
  }, [activeFaultSensorIds]);

  return (
    <div className="space-y-6">
      {/* Header & Academic Disclaimer Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-[#0D1527] to-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <Search className="w-5 h-5" />
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white m-0">
                Diagnostic Trouble Code (DTC) Explainer
              </h2>
            </div>
            <p className="text-sm text-slate-400 mt-1 max-w-3xl">
              Plain-English automotive diagnostic directory. Translates technical OBD-II codes (P0xxx) into 
              understandable driver summaries, possible mechanical causes, and estimated workshop repair costs in Pakistan.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/60 rounded-xl px-3.5 py-2 text-xs text-slate-300 shrink-0">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>Catalogue: <strong className="text-white">{DTC_LIST.length} Codes</strong></span>
          </div>
        </div>

        {/* Real-world disclaimer note */}
        <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300/90 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Academic Reference Note:</strong> Standard OBD-II Diagnostic Trouble Codes are officially retrieved 
            via a physical diagnostic scanner plugged into a vehicle's 16-pin OBD-II port. Simulated telemetry excursions in this demo 
            indicate potential symptom correlations, but do not imply that a real physical vehicle has stored these codes.
          </span>
        </div>
      </div>

      {/* Live Telemetry Correlation Alert (if any sensors are currently abnormal) */}
      {correlatedCodes.length > 0 && (
        <div className="bg-gradient-to-r from-rose-950/40 via-slate-900 to-amber-950/40 border border-rose-500/30 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center gap-2.5 text-rose-300 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 text-rose-400 animate-pulse" />
            <span>Active Telemetry Correlation Detected</span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Your simulated telemetry currently exhibits excursions matching the following standard diagnostic codes:
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {correlatedCodes.map(code => (
              <button
                key={code.code}
                onClick={() => setSelectedCode(code)}
                className="flex items-center gap-2 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-200 transition-colors cursor-pointer"
              >
                <strong className="text-white font-mono">{code.code}</strong>
                <span>— {code.title}</span>
                <ChevronRight className="w-3.5 h-3.5 text-rose-400" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search Bar & Category Filters */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by code (e.g. P0217, P0522) or symptom (e.g. overheat, pressure, sensor)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="text-xs text-slate-400 shrink-0">
            Showing <strong className="text-cyan-400">{filteredCodes.length}</strong> matching codes
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-2 shrink-0">
            <Filter className="w-3 h-3 text-cyan-400" /> System:
          </span>
          {DTC_CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(0,229,255,0.4)]'
                  : 'bg-slate-800/70 hover:bg-slate-800 text-slate-300 border border-slate-700/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* DTC Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCodes.map(item => {
          const isCorrelated = activeFaultSensorIds.includes(item.relatedSensorId || '');
          const isDanger = item.safety === 'DANGER' || item.safety === 'CRITICAL';

          return (
            <div
              key={item.code}
              onClick={() => setSelectedCode(item)}
              className={`bg-slate-900/80 hover:bg-slate-850 border rounded-xl p-4 sm:p-5 transition-all duration-200 cursor-pointer flex flex-col justify-between group shadow-md hover:shadow-cyan-500/5 ${
                isCorrelated
                  ? 'border-rose-500/50 bg-rose-950/10'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                {/* Top: Code & System Badge */}
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="font-mono text-base font-bold text-cyan-400 tracking-wider bg-cyan-950/60 border border-cyan-800/60 px-2.5 py-0.5 rounded-lg">
                    {item.code}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {isCorrelated && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
                        Active Symptom
                      </span>
                    )}
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      isDanger
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}>
                      {item.safety}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                      {item.system}
                    </span>
                  </div>
                </div>

                {/* Title */}
                <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-1">
                  {item.title}
                </h3>

                {/* Plain-Language summary */}
                <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                  {item.plain}
                </p>
              </div>

              {/* Bottom: Cost & Safety Urgency */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1 text-slate-300 font-medium">
                  <span className="text-slate-500">Est. PKR:</span>
                  <span className="text-emerald-400 font-semibold">
                    ₨ {item.cost[0].toLocaleString()} - {item.cost[1].toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-1 text-cyan-400 group-hover:translate-x-0.5 transition-transform">
                  <span className="text-[11px] font-semibold">Inspect</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCodes.length === 0 && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center">
          <Search className="w-8 h-8 text-slate-600 mx-auto mb-3" />
          <h4 className="text-base font-bold text-slate-300">No trouble codes match your search</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try searching for terms like "coolant", "misfire", "sensor", "voltage", or reset your category filter.
          </p>
          <button
            onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
            className="mt-4 px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Code Detail Inspection Modal */}
      {selectedCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0D1526] border border-cyan-500/30 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 relative space-y-5">
            {/* Modal Close Button */}
            <button
              onClick={() => setSelectedCode(null)}
              className="absolute top-5 right-5 p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="font-mono text-lg font-bold text-cyan-400 tracking-wider bg-cyan-950/80 border border-cyan-700/60 px-3 py-1 rounded-xl">
                  {selectedCode.code}
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                  {selectedCode.system} System
                </span>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  selectedCode.safety === 'DANGER' || selectedCode.safety === 'CRITICAL'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}>
                  Urgency: {selectedCode.urgency}
                </span>
              </div>

              <h3 className="text-xl font-bold text-white">
                {selectedCode.title}
              </h3>
            </div>

            {/* Plain-Language Explanation */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
              <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" /> Plain-Language Meaning for Drivers
              </h4>
              <p className="text-sm text-slate-200 leading-relaxed">
                {selectedCode.plain}
              </p>
            </div>

            {/* Potential Causes */}
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-cyan-400" /> Common Mechanical Causes
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                {selectedCode.causes.map((cause, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-slate-900/60 border border-slate-800/70 p-2.5 rounded-lg">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                    <span>{cause}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommended Driver Action */}
            <div className="bg-gradient-to-r from-cyan-950/30 to-blue-950/30 border border-cyan-800/40 rounded-xl p-4">
              <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" /> Recommended Driver Action
              </h4>
              <p className="text-xs text-slate-200 leading-relaxed">
                {selectedCode.action}
              </p>
            </div>

            {/* Repair Cost Range in PKR */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 p-4 rounded-xl">
              <div>
                <span className="text-xs text-slate-400">Estimated Repair Cost (Pakistan Market):</span>
                <div className="text-lg font-bold text-emerald-400 mt-0.5">
                  ₨ {selectedCode.cost[0].toLocaleString()} — ₨ {selectedCode.cost[1].toLocaleString()}
                </div>
              </div>
              <span className="text-[11px] text-slate-500 max-w-xs">
                *Approximate OEM/aftermarket parts and labour estimates for local Pakistani workshops (e.g. Lahore, Karachi, Islamabad).
              </span>
            </div>

            {/* Close Button Footer */}
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedCode(null)}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors shadow-[0_0_15px_rgba(0,229,255,0.3)] cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
