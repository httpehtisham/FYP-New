/**
 * AutoGuard AI - Safe Drive Radius Map Component
 * 
 * Interactive automotive radar & geographic projection displaying the calculated
 * safe travel perimeter, nearby simulated repair workshops, and reachability status.
 */

import React, { useState } from 'react';
import { 
  MapPin, 
  Navigation, 
  Compass, 
  AlertTriangle, 
  AlertOctagon, 
  ShieldCheck, 
  Info,
  Phone,
  ChevronRight
} from 'lucide-react';
import type { SafeDriveRadiusEstimate } from '../engine/safeRadius';

interface SafeDriveMapProps {
  radiusEstimate: SafeDriveRadiusEstimate;
  vehicleSpeed: number;
}

interface Workshop {
  id: string;
  name: string;
  type: string;
  distanceKm: number;
  bearingDeg: number; // 0=North, 90=East, 180=South, 270=West
  address: string;
  phone: string;
  services: string[];
}

// Simulated real-world automotive workshops in Islamabad / Rawalpindi corridor
const NEARBY_WORKSHOPS: Workshop[] = [
  {
    id: 'w1',
    name: 'AutoTech Diagnostic Hub',
    type: 'Specialized Diagnostics & Engine',
    distanceKm: 2.8,
    bearingDeg: 35,
    address: 'Sector I-9/3 Industrial Area, Islamabad',
    phone: '+92 51 4432100',
    services: ['OBD-II Scanning', 'Cooling System Repair', 'Oil Service']
  },
  {
    id: 'w2',
    name: 'Faizabad Express Car Clinic',
    type: 'Quick Service & Electrical',
    distanceKm: 4.5,
    bearingDeg: 120,
    address: 'Murree Road near Faizabad Interchange, Rawalpindi',
    phone: '+92 51 4845200',
    services: ['Battery & Alternator', 'Emergency Radiator', 'Computer Tuning']
  },
  {
    id: 'w3',
    name: 'Capital Motors Authorized',
    type: 'Full Dealership Workshop',
    distanceKm: 7.2,
    bearingDeg: 285,
    address: 'Sector G-9/1 Auto Market, Islamabad',
    phone: '+92 51 2284900',
    services: ['Engine Overhaul', 'Transmission', 'OEM Parts Replacement']
  },
  {
    id: 'w4',
    name: 'Rawal Precision Workshop',
    type: 'Mechanical & Fluid Systems',
    distanceKm: 11.5,
    bearingDeg: 190,
    address: 'Peshawar Road near Saddar, Rawalpindi',
    phone: '+92 51 5567800',
    services: ['Oil Starvation Recovery', 'Head Gasket Test', 'Brake Systems']
  },
  {
    id: 'w5',
    name: 'National Highway Auto Care',
    type: 'Highway Emergency Assistance',
    distanceKm: 18.0,
    bearingDeg: 75,
    address: 'Kashmir Highway Toll Plaza, Islamabad',
    phone: '+92 51 4900100',
    services: ['Towing Assistance', 'Coolant Top-up', 'Battery Jumpstart']
  }
];

export const SafeDriveMap: React.FC<SafeDriveMapProps> = ({ 
  radiusEstimate,
  vehicleSpeed 
}) => {
  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(NEARBY_WORKSHOPS[0]);
  const [radarZoom, setRadarZoom] = useState<'AUTO' | '5KM' | '15KM' | '50KM'>('AUTO');

  const { radiusKm, riskLevel, primaryLimiter, driverAdvice, timeRemainingMinutes, isStationary } = radiusEstimate;

  // Maximum scale for the SVG radar viewport (e.g. 25km radius)
  const maxViewKm = radarZoom === '5KM' ? 6 : radarZoom === '15KM' ? 18 : 26;

  // Color theme according to severity
  const theme = {
    NORMAL: {
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      stroke: '#10B981',
      fill: 'rgba(16, 185, 129, 0.08)',
      glow: 'shadow-[0_0_30px_rgba(16,185,129,0.25)]',
      text: 'text-emerald-400'
    },
    ELEVATED: {
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      stroke: '#F59E0B',
      fill: 'rgba(245, 158, 11, 0.12)',
      glow: 'shadow-[0_0_30px_rgba(245,158,11,0.25)]',
      text: 'text-amber-400'
    },
    CRITICAL: {
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse',
      stroke: '#F43F5E',
      fill: 'rgba(244, 63, 94, 0.20)',
      glow: 'shadow-[0_0_30px_rgba(244,63,94,0.35)]',
      text: 'text-rose-400'
    }
  }[riskLevel];

  // SVG Radar coordinate helpers (center is (200, 200), radius is 180px)
  const center = 200;
  const radarPixelRadius = 160;

  const getCoordinates = (distKm: number, bearingDeg: number) => {
    const angleRad = ((bearingDeg - 90) * Math.PI) / 180;
    const clampedDist = Math.min(distKm, maxViewKm);
    const pxDist = (clampedDist / maxViewKm) * radarPixelRadius;
    const x = center + pxDist * Math.cos(angleRad);
    const y = center + pxDist * Math.sin(angleRad);
    return { x, y };
  };

  const safeCircleRadiusPx = Math.min(radarPixelRadius, (radiusKm / maxViewKm) * radarPixelRadius);

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-gradient-to-r from-slate-900 via-[#0D1527] to-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <Navigation className="w-5 h-5" />
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white m-0">
                Safe Drive Radius & Workshop Locator
              </h2>
            </div>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Real-time travel perimeter projection. Dynamically contracts when telemetry drifts toward critical failure,
              pinpointing automotive repair workshops reachable within safe driving limits.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-2 ${theme.badge}`}>
              <span className="w-2 h-2 rounded-full bg-current animate-ping" />
              <span>{radiusEstimate.statusLabel}</span>
            </span>
          </div>
        </div>

        {/* Academic transparency note */}
        <div className="mt-4 p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/40 text-xs text-cyan-200/90 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <span>
            <strong>Mathematical Simulation Model:</strong> Radius is calculated as a function of current vehicle speed 
            ({vehicleSpeed.toFixed(0)} km/h) and rate-of-change delta ({primaryLimiter}). Simulated GPS origin: 
            Islamabad-Rawalpindi Federal Corridor (33.6844° N, 73.0479° E).
          </span>
        </div>
      </div>

      {/* Main Grid: Radar View & Reachable Workshops */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Radar Canvas (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between relative overflow-hidden">
          {/* Controls Header */}
          <div className="flex items-center justify-between mb-2 z-10">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Compass className="w-4 h-4 text-cyan-400 animate-spin-slow" />
              <span>Telemetry Perimeter Radar (Scale: 0–{maxViewKm} km)</span>
            </div>

            <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-1 rounded-lg text-[11px]">
              {(['AUTO', '5KM', '15KM', '50KM'] as const).map(zoom => (
                <button
                  key={zoom}
                  onClick={() => setRadarZoom(zoom)}
                  className={`px-2 py-0.5 rounded font-medium transition-colors ${
                    radarZoom === zoom ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {zoom}
                </button>
              ))}
            </div>
          </div>

          {/* SVG Radar Display */}
          <div className="relative flex items-center justify-center py-4">
            <svg
              viewBox="0 0 400 400"
              className="w-full max-w-[380px] h-auto select-none overflow-visible"
            >
              <defs>
                {/* Radial gradient for safe zone */}
                <radialGradient id="safeZoneGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={theme.stroke} stopOpacity="0.25" />
                  <stop offset="85%" stopColor={theme.stroke} stopOpacity="0.08" />
                  <stop offset="100%" stopColor={theme.stroke} stopOpacity="0.0" />
                </radialGradient>
              </defs>

              {/* Background Radar Rings */}
              <circle cx="200" cy="200" r="160" fill="none" stroke="#1E293B" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx="200" cy="200" r="120" fill="none" stroke="#1E293B" strokeWidth="1" />
              <circle cx="200" cy="200" r="80" fill="none" stroke="#1E293B" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx="200" cy="200" r="40" fill="none" stroke="#1E293B" strokeWidth="1" />

              {/* Crosshairs */}
              <line x1="200" y1="20" x2="200" y2="380" stroke="#1E293B" strokeWidth="1" strokeDasharray="2 2" />
              <line x1="20" y1="200" x2="380" y2="200" stroke="#1E293B" strokeWidth="1" strokeDasharray="2 2" />

              {/* Cardinal Labels */}
              <text x="200" y="15" fill="#64748B" fontSize="10" textAnchor="middle" fontWeight="bold">N</text>
              <text x="390" y="204" fill="#64748B" fontSize="10" textAnchor="middle" fontWeight="bold">E</text>
              <text x="200" y="395" fill="#64748B" fontSize="10" textAnchor="middle" fontWeight="bold">S</text>
              <text x="10" y="204" fill="#64748B" fontSize="10" textAnchor="middle" fontWeight="bold">W</text>

              {/* Safe Drive Radius Perimeter Circle */}
              {safeCircleRadiusPx > 0 ? (
                <>
                  <circle
                    cx="200"
                    cy="200"
                    r={safeCircleRadiusPx}
                    fill="url(#safeZoneGrad)"
                    stroke={theme.stroke}
                    strokeWidth="2"
                    strokeDasharray={riskLevel === 'CRITICAL' ? '4 2' : 'none'}
                    className={riskLevel === 'ELEVATED' ? 'animate-pulse' : ''}
                  />
                  <text
                    x="200"
                    y={200 - safeCircleRadiusPx - 6}
                    fill={theme.stroke}
                    fontSize="11"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    Safe Radius: {radiusKm} km
                  </text>
                </>
              ) : (
                /* Critical Stop collapsed marker */
                <circle
                  cx="200"
                  cy="200"
                  r="12"
                  fill="rgba(244, 63, 94, 0.4)"
                  stroke="#F43F5E"
                  strokeWidth="2"
                  className="animate-ping"
                />
              )}

              {/* Workshop Markers */}
              {NEARBY_WORKSHOPS.map(w => {
                const { x, y } = getCoordinates(w.distanceKm, w.bearingDeg);
                const isReachable = w.distanceKm <= radiusKm;
                const isSelected = selectedWorkshop?.id === w.id;

                return (
                  <g
                    key={w.id}
                    onClick={() => setSelectedWorkshop(w)}
                    className="cursor-pointer transition-transform hover:scale-110"
                  >
                    {/* Ring highlight if selected */}
                    {isSelected && (
                      <circle cx={x} cy={y} r="14" fill="none" stroke="#00E5FF" strokeWidth="2" strokeDasharray="2 2" />
                    )}

                    {/* Workshop Dot */}
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? "7" : "5"}
                      fill={isReachable ? "#10B981" : "#64748B"}
                      stroke="#0F172A"
                      strokeWidth="2"
                    />

                    {/* Label */}
                    <text
                      x={x}
                      y={y + 16}
                      fill={isReachable ? "#E2E8F0" : "#94A3B8"}
                      fontSize="9"
                      fontWeight={isSelected ? "bold" : "normal"}
                      textAnchor="middle"
                    >
                      {w.name.split(' ')[0]} ({w.distanceKm}k)
                    </text>
                  </g>
                );
              })}

              {/* Center: Simulated Vehicle Origin */}
              <circle cx="200" cy="200" r="7" fill="#00E5FF" stroke="#0F172A" strokeWidth="2" />
              <circle cx="200" cy="200" r="14" fill="none" stroke="#00E5FF" strokeWidth="1" className="animate-ping" opacity="0.6" />
            </svg>
          </div>

          {/* Radar Legend / Metrics */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800 text-xs">
            <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Radius Limit</span>
              <strong className={`text-base font-mono ${theme.text}`}>{radiusKm} km</strong>
            </div>
            <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Drive Time Reserve</span>
              <strong className="text-base font-mono text-white">~{timeRemainingMinutes} min</strong>
            </div>
            <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Current Road Speed</span>
              <strong className="text-base font-mono text-cyan-400">
                {isStationary ? 'Stationary (0 km/h)' : `${vehicleSpeed.toFixed(0)} km/h`}
              </strong>
            </div>
          </div>
        </div>

        {/* Right Column: Workshop Detail & Recommendation (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Driver Action Card */}
          <div className={`p-4 rounded-2xl border ${
            riskLevel === 'CRITICAL'
              ? 'bg-rose-950/30 border-rose-500/40'
              : riskLevel === 'ELEVATED'
              ? 'bg-amber-950/30 border-amber-500/40'
              : 'bg-slate-900/90 border-slate-800'
          }`}>
            <div className="flex items-center gap-2">
              {riskLevel === 'CRITICAL' ? (
                <AlertOctagon className="w-5 h-5 text-rose-400" />
              ) : riskLevel === 'ELEVATED' ? (
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              )}
              <h3 className="text-sm font-bold text-white">
                {riskLevel === 'CRITICAL' ? 'Immediate Stop Advisory' : 'Travel Perimeter Guidance'}
              </h3>
            </div>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              {driverAdvice}
            </p>
            <div className="mt-3 text-[11px] text-slate-400 flex items-center gap-1.5">
              <span>Primary Telemetry Limiter:</span>
              <strong className="text-cyan-300 font-semibold">{primaryLimiter}</strong>
            </div>
          </div>

          {/* Selected Workshop Detail Card */}
          {selectedWorkshop && (
            <div className="bg-gradient-to-br from-slate-900 to-[#0F172A] border border-cyan-500/30 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                    Selected Automotive Center
                  </span>
                  <h4 className="text-base font-bold text-white mt-0.5">
                    {selectedWorkshop.name}
                  </h4>
                  <p className="text-xs text-slate-400">{selectedWorkshop.type}</p>
                </div>

                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border shrink-0 ${
                  selectedWorkshop.distanceKm <= radiusKm
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}>
                  {selectedWorkshop.distanceKm <= radiusKm ? 'Within Safe Radius' : 'Outside Safe Radius'}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300 pt-1">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{selectedWorkshop.address}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Navigation className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Distance: <strong className="text-white">{selectedWorkshop.distanceKm} km</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="text-slate-200">{selectedWorkshop.phone}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">
                  Available Diagnostic Services:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedWorkshop.services.map((svc, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-800 text-slate-300 border border-slate-700"
                    >
                      {svc}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Nearby Workshops List */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-2">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Nearby Workshops ({NEARBY_WORKSHOPS.length})</span>
              <span className="text-[10px] text-slate-500 font-normal">Click to focus on radar</span>
            </h4>

            <div className="space-y-2 max-h-56 overflow-y-auto scrollbar-thin pr-1">
              {NEARBY_WORKSHOPS.map(w => {
                const reachable = w.distanceKm <= radiusKm;
                const isSelected = selectedWorkshop?.id === w.id;

                return (
                  <div
                    key={w.id}
                    onClick={() => setSelectedWorkshop(w)}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                      isSelected
                        ? 'bg-cyan-950/40 border-cyan-500/50 text-white'
                        : 'bg-slate-950/60 hover:bg-slate-800/60 border-slate-800/80 text-slate-300'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-white">{w.name}</div>
                      <div className="text-[11px] text-slate-400">{w.distanceKm} km away</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${reachable ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
