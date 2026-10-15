/**
 * AutoGuard AI - Core Telemetry Simulation Engine
 * 
 * Provides deterministic, smooth, and direction-aware simulation of 8 OBD-II sensor channels.
 * Designed as a pure TypeScript module, fully decoupled from the React view layer.
 * 
 * Scenarios:
 * 1. Normal Operation (all 8 sensors stable with realistic baseline micro-variance)
 * 2. Coolant Overheat (coolant temperature rises from ~90°C toward/above 110°C over ~3 minutes)
 * 3. Low Oil Pressure (oil pressure drops from ~40 PSI toward/below 20 PSI over ~2 minutes)
 * 4. Battery Drain (voltage drops from ~14.1V toward/below 11.8V over ~4 minutes)
 * 5. High Engine Load (engine load climbs toward/above 95% over ~1.5 minutes with coupled intake temp & MAF)
 */


export type ScenarioType = 
  | 'NORMAL' 
  | 'COOLANT_OVERHEAT' 
  | 'LOW_OIL_PRESSURE' 
  | 'BATTERY_DRAIN' 
  | 'HIGH_ENGINE_LOAD';

export interface ScenarioDefinition {
  id: ScenarioType;
  name: string;
  shortLabel: string;
  description: string;
  driverAdvice: string;
  primarySensorId: string;
  expectedDuration: string;
  badgeClass: string;
}

export const SCENARIO_DEFINITIONS: Record<ScenarioType, ScenarioDefinition> = {
  NORMAL: {
    id: 'NORMAL',
    name: 'Normal Operation',
    shortLabel: 'Normal',
    description: 'All 8 engine telemetry channels operate steadily within standard manufacturer safe bounds.',
    driverAdvice: 'Engine running smoothly. No corrective action required.',
    primarySensorId: 'coolant_temp',
    expectedDuration: 'Continuous',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  COOLANT_OVERHEAT: {
    id: 'COOLANT_OVERHEAT',
    name: 'Coolant Overheat',
    shortLabel: 'Overheating',
    description: 'Simulates a stuck thermostat or cooling radiator fan failure. Coolant rises steadily past 110°C over ~3 minutes.',
    driverAdvice: 'Danger of engine cylinder head warping. Prepare to stop and seek roadside assistance.',
    primarySensorId: 'coolant_temp',
    expectedDuration: '~3 mins to critical',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
  LOW_OIL_PRESSURE: {
    id: 'LOW_OIL_PRESSURE',
    name: 'Low Oil Pressure',
    shortLabel: 'Low Oil PSI',
    description: 'Simulates a leaking oil line or failing oil pump. Pressure drops from 40 PSI down toward 16 PSI over ~2 minutes.',
    driverAdvice: 'Severe risk of catastrophic metal-on-metal engine seizure. Stop vehicle immediately when critical.',
    primarySensorId: 'oil_pressure',
    expectedDuration: '~2 mins to critical',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  BATTERY_DRAIN: {
    id: 'BATTERY_DRAIN',
    name: 'Battery / Alternator Drain',
    shortLabel: 'Battery Drain',
    description: 'Simulates alternator charging diode failure. Voltage sags from 14.1V below 11.8V over ~4 minutes.',
    driverAdvice: 'Vehicle electrical system draining. Non-essential electronics may shut down; vehicle may stall if turned off.',
    primarySensorId: 'battery_voltage',
    expectedDuration: '~4 mins to critical',
    badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
  },
  HIGH_ENGINE_LOAD: {
    id: 'HIGH_ENGINE_LOAD',
    name: 'High Engine Load',
    shortLabel: 'High Load',
    description: 'Simulates uphill steep climb or towing overload. Engine load surges past 95% with rising intake air temperatures.',
    driverAdvice: 'Extreme engine stress. Downshift, reduce speed, and avoid rapid throttle acceleration.',
    primarySensorId: 'engine_load',
    expectedDuration: '~1.5 mins to critical',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  },
};

export interface SensorSnapshot {
  timestamp: number;
  tick: number;
  scenario: ScenarioType;
  isResetting: boolean;
  readings: Record<string, number>;
}

// Baseline nominal operating points (mid-range safe values)
const BASELINE_VALUES: Record<string, number> = {
  coolant_temp: 90.0,
  oil_pressure: 42.0,
  rpm: 2150.0,
  speed: 72.0,
  engine_load: 45.0,
  intake_air_temp: 32.0,
  maf_rate: 14.5,
  battery_voltage: 14.1,
};

// Maximum allowed physical clamp bounds to avoid non-physical nonsensical numbers
const HARD_BOUNDS: Record<string, { min: number; max: number }> = {
  coolant_temp: { min: 40, max: 140 },
  oil_pressure: { min: 0, max: 100 },
  rpm: { min: 0, max: 8000 },
  speed: { min: 0, max: 240 },
  engine_load: { min: 0, max: 100 },
  intake_air_temp: { min: -10, max: 90 },
  maf_rate: { min: 0, max: 60 },
  battery_voltage: { min: 8.0, max: 17.0 },
};

/**
 * VehicleSimulator
 * Encapsulates the simulated state and updates readings tick-by-tick.
 */
export class VehicleSimulator {
  private currentScenario: ScenarioType = 'NORMAL';
  private tickCount: number = 0;
  private scenarioTicks: number = 0;
  private isResetting: boolean = false;
  private readings: Record<string, number> = { ...BASELINE_VALUES };

  constructor(initialScenario: ScenarioType = 'NORMAL') {
    this.currentScenario = initialScenario;
    this.readings = { ...BASELINE_VALUES };
  }

  /**
   * Reset all sensors to normal baseline gradually over ~15 ticks (~30 seconds)
   */
  public resetToNormal(): void {
    this.currentScenario = 'NORMAL';
    this.scenarioTicks = 0;
    this.isResetting = true;
  }

  /**
   * Immediately switch scenario
   */
  public setScenario(newScenario: ScenarioType): void {
    if (this.currentScenario === newScenario && !this.isResetting) return;
    this.currentScenario = newScenario;
    this.scenarioTicks = 0;
    this.isResetting = false;
  }

  public getScenario(): ScenarioType {
    return this.currentScenario;
  }

  public getIsResetting(): boolean {
    return this.isResetting;
  }

  public getReadings(): Record<string, number> {
    return { ...this.readings };
  }

  /**
   * Advance simulation by one snapshot (standard interval = 2 seconds)
   */
  public step(): SensorSnapshot {
    this.tickCount++;
    this.scenarioTicks++;

    if (this.isResetting) {
      this.applyGradualReset();
    } else {
      this.applyScenarioProgression();
      // Apply subtle micro-noise during active operation
      this.applyMicroNoise();
    }

    // Ensure all values remain physically bounded
    this.enforcePhysicalBounds();

    return {
      timestamp: Date.now(),
      tick: this.tickCount,
      scenario: this.currentScenario,
      isResetting: this.isResetting,
      readings: { ...this.readings },
    };
  }

  /**
   * Smoothly converge current values back to normal baseline over ~15 ticks (~30s)
   */
  private applyGradualReset(): void {
    let allConverged = true;
    const convergenceFactor = 0.25; // 25% closer per tick

    const tolerances: Record<string, number> = {
      coolant_temp: 0.5,
      oil_pressure: 0.5,
      rpm: 25.0,
      speed: 1.0,
      engine_load: 0.8,
      intake_air_temp: 0.4,
      maf_rate: 0.3,
      battery_voltage: 0.05,
    };

    for (const sensorId of Object.keys(BASELINE_VALUES)) {
      const current = this.readings[sensorId];
      const target = BASELINE_VALUES[sensorId];
      const diff = target - current;
      const tol = tolerances[sensorId] ?? 0.5;

      if (Math.abs(diff) > tol) {
        this.readings[sensorId] = current + diff * convergenceFactor;
        allConverged = false;
      } else {
        this.readings[sensorId] = target;
      }
    }

    if (allConverged) {
      this.isResetting = false;
    }
  }

  /**
   * Apply scenario progression formulas
   */
  private applyScenarioProgression(): void {
    switch (this.currentScenario) {
      case 'NORMAL': {
        // Naturally stay closely anchored to baseline values
        for (const sensorId of Object.keys(BASELINE_VALUES)) {
          const target = BASELINE_VALUES[sensorId];
          const diff = target - this.readings[sensorId];
          this.readings[sensorId] += diff * 0.1; // Gentle pull towards base
        }
        break;
      }

      case 'COOLANT_OVERHEAT': {
        // Coolant rises from 90°C toward 115°C over ~90 ticks (3 minutes)
        // Rate: ~ +0.26°C per tick
        if (this.readings.coolant_temp < 118) {
          this.readings.coolant_temp += 0.26;
        }
        // Coupled secondary effects
        if (this.readings.intake_air_temp < 54) {
          this.readings.intake_air_temp += 0.08;
        }
        if (this.readings.engine_load < 62) {
          this.readings.engine_load += 0.12;
        }
        break;
      }

      case 'LOW_OIL_PRESSURE': {
        // Oil pressure falls from 42 PSI toward 16 PSI over ~60 ticks (2 minutes)
        // Rate: ~ -0.42 PSI per tick
        if (this.readings.oil_pressure > 14) {
          this.readings.oil_pressure -= 0.42;
        }
        // Friction causes mild coolant temperature rise
        if (this.readings.coolant_temp < 104) {
          this.readings.coolant_temp += 0.09;
        }
        break;
      }

      case 'BATTERY_DRAIN': {
        // Voltage falls from 14.1V toward 11.2V over ~120 ticks (4 minutes)
        // Rate: ~ -0.024 V per tick
        if (this.readings.battery_voltage > 11.0) {
          this.readings.battery_voltage -= 0.024;
        }
        break;
      }

      case 'HIGH_ENGINE_LOAD': {
        // Load surges toward 98% over ~45 ticks (1.5 minutes)
        // Rate: ~ +1.15% per tick
        if (this.readings.engine_load < 98) {
          this.readings.engine_load += 1.15;
        }
        // High load pushes RPM higher and warms intake air
        if (this.readings.rpm < 4100) {
          this.readings.rpm += 35;
        }
        if (this.readings.intake_air_temp < 58) {
          this.readings.intake_air_temp += 0.28;
        }
        if (this.readings.coolant_temp < 106) {
          this.readings.coolant_temp += 0.15;
        }
        // MAF initially increases with air demand, then fluctuates
        if (this.readings.maf_rate < 28) {
          this.readings.maf_rate += 0.25;
        }
        break;
      }
    }
  }

  /**
   * Subtle realistic micro-noise (random jitter)
   */
  private applyMicroNoise(): void {
    const randomFactor = () => (Math.random() - 0.5) * 2; // -1.0 to +1.0

    this.readings.coolant_temp += randomFactor() * 0.10;
    this.readings.oil_pressure += randomFactor() * 0.15;
    this.readings.rpm += randomFactor() * 12;
    this.readings.speed += randomFactor() * 0.4;
    this.readings.engine_load += randomFactor() * 0.25;
    this.readings.intake_air_temp += randomFactor() * 0.08;
    this.readings.maf_rate += randomFactor() * 0.12;
    this.readings.battery_voltage += randomFactor() * 0.015;
  }

  /**
   * Safety clamps to maintain physically realistic bounds
   */
  private enforcePhysicalBounds(): void {
    for (const [sensorId, bounds] of Object.entries(HARD_BOUNDS)) {
      if (this.readings[sensorId] !== undefined) {
        this.readings[sensorId] = Math.max(
          bounds.min,
          Math.min(bounds.max, this.readings[sensorId])
        );
      }
    }
  }
}
