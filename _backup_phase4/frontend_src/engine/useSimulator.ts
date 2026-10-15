import { useState, useEffect, useRef, useCallback } from 'react';
import { VehicleSimulator } from './simulator';
import type { ScenarioType, SensorSnapshot } from './simulator';

const MAX_HISTORY_SNAPSHOTS = 100; // ~3.3 minutes of history at 2s interval

export interface UseSimulatorReturn {
  snapshot: SensorSnapshot;
  scenario: ScenarioType;
  isResetting: boolean;
  isPaused: boolean;
  tickCount: number;
  setScenario: (scenario: ScenarioType) => void;
  resetToNormal: () => void;
  togglePause: () => void;
  history: SensorSnapshot[];
}

export function useSimulator(intervalMs: number = 2000): UseSimulatorReturn {
  // Use a stable ref for the simulator instance so React re-renders don't re-create it
  const simulatorRef = useRef<VehicleSimulator | null>(null);
  if (!simulatorRef.current) {
    simulatorRef.current = new VehicleSimulator('NORMAL');
  }

  const [snapshot, setSnapshot] = useState<SensorSnapshot>(() => simulatorRef.current!.step());
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [history, setHistory] = useState<SensorSnapshot[]>([snapshot]);

  // Handler to switch scenarios
  const setScenario = useCallback((scenario: ScenarioType) => {
    simulatorRef.current?.setScenario(scenario);
    // Take immediate step so UI changes instantly without waiting 2 seconds
    const newSnapshot = simulatorRef.current!.step();
    setSnapshot(newSnapshot);
    setHistory((prev) => [...prev.slice(-(MAX_HISTORY_SNAPSHOTS - 1)), newSnapshot]);
  }, []);

  // Handler to reset gradually to normal
  const resetToNormal = useCallback(() => {
    simulatorRef.current?.resetToNormal();
    const newSnapshot = simulatorRef.current!.step();
    setSnapshot(newSnapshot);
    setHistory((prev) => [...prev.slice(-(MAX_HISTORY_SNAPSHOTS - 1)), newSnapshot]);
  }, []);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  // Timer lifecycle: Strict cleanup on unmount or pause
  useEffect(() => {
    if (isPaused) return;

    const intervalId = window.setInterval(() => {
      if (simulatorRef.current) {
        const nextSnapshot = simulatorRef.current.step();
        setSnapshot(nextSnapshot);
        setHistory((prev) => [...prev.slice(-(MAX_HISTORY_SNAPSHOTS - 1)), nextSnapshot]);
      }
    }, intervalMs);

    // Guaranteed cleanup on unmount or pause change
    return () => {
      window.clearInterval(intervalId);
    };
  }, [intervalMs, isPaused]);

  return {
    snapshot,
    scenario: snapshot.scenario,
    isResetting: snapshot.isResetting,
    isPaused,
    tickCount: snapshot.tick,
    setScenario,
    resetToNormal,
    togglePause,
    history,
  };
}
