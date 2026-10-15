import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';

export const SimulationBanner: React.FC = () => {
  return (
    <aside 
      aria-label="Simulation Notice"
      className="bg-amber-500/15 border-b border-amber-500/30 text-amber-200 px-4 py-2.5 text-xs sm:text-sm font-medium sticky top-0 z-50 backdrop-blur-md"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <p className="font-semibold tracking-wide uppercase text-amber-300">
            SIMULATION ONLY — NOT CONNECTED TO A REAL VEHICLE
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-amber-200/80 text-xs">
          <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            Academic prototype for educational demonstration. Never use simulated readings to diagnose a real car.
          </span>
        </div>
      </div>
    </aside>
  );
};
