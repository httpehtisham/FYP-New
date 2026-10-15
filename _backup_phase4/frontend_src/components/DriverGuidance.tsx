import React from 'react';
import { HelpCircle, ShieldAlert } from 'lucide-react';

export const DriverGuidance: React.FC = () => {
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 text-slate-300">
      <div className="flex items-center gap-2 mb-3">
        <HelpCircle className="w-4 h-4 text-cyan-400" />
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">
          Driver Quick Guide · What to do if a warning appears
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Step 1 */}
        <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
          <div className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0">
            1
          </div>
          <div>
            <h4 className="font-semibold text-white mb-0.5">Observe the Warning</h4>
            <p className="text-slate-400 leading-relaxed">
              If an engine card turns yellow (Warning) or red (Critical), tap "What does this mean?" on that card to read the plain English summary.
            </p>
          </div>
        </div>

        {/* Step 2 */}
        <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
          <div className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0">
            2
          </div>
          <div>
            <h4 className="font-semibold text-white mb-0.5">Check Safe Drive Radius</h4>
            <p className="text-slate-400 leading-relaxed">
              AutoGuard calculates your remaining safe distance. If critical, stop safely at the nearest safe spot instead of forcing the car to a far garage.
            </p>
          </div>
        </div>

        {/* Step 3 */}
        <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
          <div className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0">
            3
          </div>
          <div>
            <h4 className="font-semibold text-white mb-0.5">Show Mechanic Summary</h4>
            <p className="text-slate-400 leading-relaxed">
              Use the Fault Explainer to see typical repair causes and estimated PKR costs before letting a workshop charge excessive fees.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5 text-amber-400">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>Real Road Safety Note: In a real driving emergency, never look at a screen while in motion. Pull over safely.</span>
        </span>
        <span className="text-slate-500 font-mono">Academic FYP Prototype · Non-Certified Device</span>
      </div>
    </div>
  );
};
