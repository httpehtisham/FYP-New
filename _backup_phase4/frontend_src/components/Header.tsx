import React from 'react';
import { Shield, Radio, Activity, RefreshCw } from 'lucide-react';

interface HeaderProps {
  onResetPlaceholder?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onResetPlaceholder }) => {
  return (
    <header className="border-b border-slate-800 bg-[#0B111E]/80 backdrop-blur-md px-4 lg:px-8 py-3.5">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand identity */}
        <div className="flex items-center gap-3.5">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border border-cyan-500/40 text-cyan-400 shadow-[0_0_15px_rgba(0,229,255,0.25)]">
            <Shield className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white m-0">
                AutoGuard <span className="text-cyan-400">AI</span>
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
                FYP 2026
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Intelligent Vehicle Health Monitoring System · BS Software Engineering
            </p>
          </div>
        </div>

        {/* Operational Indicators */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {/* Telemetry Stream Badge */}
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300">
            <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span>Telemetry: <strong className="text-white">8 Channels</strong></span>
          </div>

          {/* Engine State Indicator */}
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>State: <strong className="text-emerald-400">Normal Cruising</strong></span>
          </div>

          {/* Reset Placeholder Button */}
          <button
            onClick={onResetPlaceholder}
            className="flex items-center gap-1.5 bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            title="Reset telemetry placeholder values"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset Demo</span>
          </button>
        </div>
      </div>
    </header>
  );
};
