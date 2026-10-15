import React from 'react';
import { 
  Gauge, 
  MapPin, 
  Search, 
  History, 
  FileText 
} from 'lucide-react';

export type ActiveTab = 'dashboard' | 'map' | 'faults' | 'history' | 'reports';

interface ModuleTabsProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const ModuleTabs: React.FC<ModuleTabsProps> = ({ activeTab, onSelectTab }) => {
  const tabs = [
    {
      id: 'dashboard' as ActiveTab,
      label: 'Real-Time Dashboard',
      icon: Gauge,
      badge: 'Live',
      badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
      description: '8-channel telemetry & live gauges',
    },
    {
      id: 'map' as ActiveTab,
      label: 'Safe Drive Radius Map',
      icon: MapPin,
      badge: 'Interactive',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      description: 'Dynamic distance circle & nearby garages',
    },
    {
      id: 'faults' as ActiveTab,
      label: 'Fault Explainer & DTC',
      icon: Search,
      badge: '55+ Codes',
      badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      description: 'OBD-II codes & PKR repair estimates',
    },
    {
      id: 'history' as ActiveTab,
      label: 'Anomaly History',
      icon: History,
      badge: 'CSV Export',
      badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
      description: 'Filterable session log & CSV export',
    },
    {
      id: 'reports' as ActiveTab,
      label: 'Reports & PDF Snapshot',
      icon: FileText,
      badge: 'Print Ready',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      description: 'Pre-diagnostic mechanic summary PDF',
    },
  ];

  return (
    <nav 
      aria-label="System Modules"
      className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin border-b border-slate-800"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 cursor-pointer ${
              isActive
                ? 'bg-gradient-to-r from-cyan-500/15 to-blue-600/15 border border-cyan-500/40 text-cyan-300 shadow-[0_0_15px_rgba(0,229,255,0.15)]'
                : 'bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
            <span>{tab.label}</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded border font-mono ${tab.badgeColor}`}>
              {tab.badge}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
