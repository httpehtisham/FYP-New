import { describe, it, expect, beforeEach } from 'vitest';
import { VehicleSimulator } from '../simulator';
import { SENSOR_CONFIGS } from '../../config/sensors';

describe('VehicleSimulator Engine Tests', () => {
  let sim: VehicleSimulator;

  beforeEach(() => {
    sim = new VehicleSimulator('NORMAL');
  });

  it('initializes in NORMAL mode with all 8 sensors inside safe baseline ranges', () => {
    expect(sim.getScenario()).toBe('NORMAL');
    expect(sim.getIsResetting()).toBe(false);

    const snapshot = sim.step();
    expect(snapshot.tick).toBe(1);
    expect(snapshot.scenario).toBe('NORMAL');

    // Verify all 8 sensor channels are present and within normal range
    for (const config of SENSOR_CONFIGS) {
      const val = snapshot.readings[config.id];
      expect(val).toBeDefined();
      expect(val).toBeGreaterThanOrEqual(config.normalMin);
      expect(val).toBeLessThanOrEqual(config.normalMax);
    }
  });

  it('keeps all sensors stable during prolonged NORMAL driving', () => {
    // Step 20 times (equivalent to 40 seconds of normal driving)
    for (let i = 0; i < 20; i++) {
      const snap = sim.step();
      expect(snap.readings.coolant_temp).toBeGreaterThanOrEqual(85);
      expect(snap.readings.coolant_temp).toBeLessThanOrEqual(95);
      expect(snap.readings.oil_pressure).toBeGreaterThanOrEqual(38);
      expect(snap.readings.oil_pressure).toBeLessThanOrEqual(46);
      expect(snap.readings.battery_voltage).toBeGreaterThanOrEqual(13.8);
      expect(snap.readings.battery_voltage).toBeLessThanOrEqual(14.4);
    }
  });

  it('progressively escalates Coolant Overheat past warning and critical thresholds', () => {
    sim.setScenario('COOLANT_OVERHEAT');
    expect(sim.getScenario()).toBe('COOLANT_OVERHEAT');

    let initialTemp = sim.getReadings().coolant_temp;

    // Advance 85 ticks (~170 seconds)
    for (let i = 0; i < 85; i++) {
      sim.step();
    }

    const readings = sim.getReadings();
    // Coolant should rise from ~90°C and exceed 110°C (critical threshold)
    expect(readings.coolant_temp).toBeGreaterThan(initialTemp);
    expect(readings.coolant_temp).toBeGreaterThanOrEqual(110);
  });

  it('progressively reduces Oil Pressure toward and below critical threshold', () => {
    sim.setScenario('LOW_OIL_PRESSURE');
    expect(sim.getScenario()).toBe('LOW_OIL_PRESSURE');

    let initialPressure = sim.getReadings().oil_pressure;

    // Advance 65 ticks (~130 seconds)
    for (let i = 0; i < 65; i++) {
      sim.step();
    }

    const readings = sim.getReadings();
    // Oil pressure drops from ~42 PSI below 20 PSI (critical threshold)
    expect(readings.oil_pressure).toBeLessThan(initialPressure);
    expect(readings.oil_pressure).toBeLessThanOrEqual(20);
  });

  it('simulates Battery Drain over time', () => {
    sim.setScenario('BATTERY_DRAIN');

    // Advance 100 ticks (~200 seconds)
    for (let i = 0; i < 100; i++) {
      sim.step();
    }

    const readings = sim.getReadings();
    // Voltage sags below 12.0V
    expect(readings.battery_voltage).toBeLessThan(12.0);
  });

  it('simulates High Engine Load surge past 90%', () => {
    sim.setScenario('HIGH_ENGINE_LOAD');

    // Advance 45 ticks (~90 seconds)
    for (let i = 0; i < 45; i++) {
      sim.step();
    }

    const readings = sim.getReadings();
    // Load should climb past 90%
    expect(readings.engine_load).toBeGreaterThanOrEqual(90);
    // Associated RPM and intake temp increase
    expect(readings.rpm).toBeGreaterThan(3000);
  });

  it('enforces physical hard bounds so readings never produce impossible numbers', () => {
    // Advance 200 ticks in severe conditions
    sim.setScenario('LOW_OIL_PRESSURE');
    for (let i = 0; i < 200; i++) {
      sim.step();
    }
    const readings = sim.getReadings();
    // Oil pressure cannot be negative
    expect(readings.oil_pressure).toBeGreaterThanOrEqual(0);

    sim.setScenario('HIGH_ENGINE_LOAD');
    for (let i = 0; i < 200; i++) {
      sim.step();
    }
    const readings2 = sim.getReadings();
    // Load cannot exceed 100%
    expect(readings2.engine_load).toBeLessThanOrEqual(100);
  });

  it('gradually restores normal telemetry on resetToNormal() over ~15-20 ticks', () => {
    // Overheat the engine first
    sim.setScenario('COOLANT_OVERHEAT');
    for (let i = 0; i < 80; i++) {
      sim.step();
    }
    expect(sim.getReadings().coolant_temp).toBeGreaterThanOrEqual(108);

    // Trigger gradual reset
    sim.resetToNormal();
    expect(sim.getScenario()).toBe('NORMAL');
    expect(sim.getIsResetting()).toBe(true);

    // Step 20 times (~40 seconds of recovery)
    for (let i = 0; i < 20; i++) {
      sim.step();
    }

    const recovered = sim.getReadings();
    // Should be recovered back inside normal range (80-105°C)
    expect(recovered.coolant_temp).toBeGreaterThanOrEqual(85);
    expect(recovered.coolant_temp).toBeLessThanOrEqual(95);
    expect(sim.getIsResetting()).toBe(false);
  });

  it('switches between scenarios cleanly without crashing', () => {
    sim.setScenario('COOLANT_OVERHEAT');
    sim.step();
    expect(sim.getScenario()).toBe('COOLANT_OVERHEAT');

    sim.setScenario('LOW_OIL_PRESSURE');
    sim.step();
    expect(sim.getScenario()).toBe('LOW_OIL_PRESSURE');

    sim.setScenario('BATTERY_DRAIN');
    sim.step();
    expect(sim.getScenario()).toBe('BATTERY_DRAIN');

    sim.setScenario('HIGH_ENGINE_LOAD');
    sim.step();
    expect(sim.getScenario()).toBe('HIGH_ENGINE_LOAD');

    sim.setScenario('NORMAL');
    sim.step();
    expect(sim.getScenario()).toBe('NORMAL');
  });
});
