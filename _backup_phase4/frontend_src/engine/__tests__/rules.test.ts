import { describe, it, expect } from 'vitest';
import { 
  evaluateSensorReading, 
  calculateTrend, 
  evaluateAllSensors, 
  processAlertTransitions 
} from '../rules';
import { SENSOR_CONFIGS } from '../../config/sensors';

describe('AutoGuard AI Rule-Based Diagnostic Engine Tests', () => {
  const coolantConfig = SENSOR_CONFIGS.find(c => c.id === 'coolant_temp')!;
  const oilConfig = SENSOR_CONFIGS.find(c => c.id === 'oil_pressure')!;
  const batteryConfig = SENSOR_CONFIGS.find(c => c.id === 'battery_voltage')!;

  describe('1. Threshold Boundary Evaluations', () => {
    it('evaluates upward-worsening Coolant Temperature thresholds accurately', () => {
      // Normal: 80-105 °C, Critical: > 110 °C
      expect(evaluateSensorReading(coolantConfig, 90).severity).toBe('NORMAL');
      expect(evaluateSensorReading(coolantConfig, 105.0).severity).toBe('NORMAL');
      expect(evaluateSensorReading(coolantConfig, 105.1).severity).toBe('WARNING');
      expect(evaluateSensorReading(coolantConfig, 109.9).severity).toBe('WARNING');
      expect(evaluateSensorReading(coolantConfig, 110.0).severity).toBe('CRITICAL');
      expect(evaluateSensorReading(coolantConfig, 118.5).severity).toBe('CRITICAL');
    });

    it('evaluates downward-worsening Oil Pressure thresholds accurately', () => {
      // Normal: 25-65 PSI, Critical: < 20 PSI
      expect(evaluateSensorReading(oilConfig, 42).severity).toBe('NORMAL');
      expect(evaluateSensorReading(oilConfig, 25.0).severity).toBe('NORMAL');
      expect(evaluateSensorReading(oilConfig, 24.9).severity).toBe('WARNING');
      expect(evaluateSensorReading(oilConfig, 20.1).severity).toBe('WARNING');
      expect(evaluateSensorReading(oilConfig, 20.0).severity).toBe('CRITICAL');
      expect(evaluateSensorReading(oilConfig, 14.2).severity).toBe('CRITICAL');
    });

    it('evaluates dual-direction Battery Voltage boundaries accurately', () => {
      // Normal: 12.5-14.8 V, Under-voltage: < 11.8 V, Over-voltage: > 15.5 V
      expect(evaluateSensorReading(batteryConfig, 14.1).severity).toBe('NORMAL');
      expect(evaluateSensorReading(batteryConfig, 12.2).severity).toBe('WARNING');
      expect(evaluateSensorReading(batteryConfig, 11.4).severity).toBe('CRITICAL');
      expect(evaluateSensorReading(batteryConfig, 15.0).severity).toBe('WARNING');
      expect(evaluateSensorReading(batteryConfig, 16.2).severity).toBe('CRITICAL');
    });

    it('safely handles non-finite, NaN, and invalid inputs without throwing', () => {
      const nanResult = evaluateSensorReading(coolantConfig, NaN);
      expect(nanResult.severity).toBe('WARNING');
      expect(nanResult.explanation).toContain('Invalid');

      const nullResult = evaluateSensorReading(coolantConfig, null as unknown as number);
      expect(nullResult.severity).toBe('WARNING');

      const stringResult = evaluateSensorReading(coolantConfig, 'corrupted' as unknown as number);
      expect(stringResult.severity).toBe('WARNING');
    });
  });

  describe('2. Direction-Aware Trend & Rate of Change', () => {
    it('detects rising coolant temperature as WORSENING', () => {
      const now = Date.now();
      const history = [
        { timestamp: now - 30000, value: 92.0 }, // 30s ago
        { timestamp: now, value: 99.5 },
      ];

      const trend = calculateTrend(coolantConfig, 99.5, history);
      expect(trend.rateOfChangePerSec).toBeGreaterThan(0);
      expect(trend.trendDirection).toBe('WORSENING');
      expect(trend.isWorsening).toBe(true);
    });

    it('detects falling coolant temperature as IMPROVING', () => {
      const now = Date.now();
      const history = [
        { timestamp: now - 30000, value: 104.0 },
        { timestamp: now, value: 96.0 },
      ];

      const trend = calculateTrend(coolantConfig, 96.0, history);
      expect(trend.rateOfChangePerSec).toBeLessThan(0);
      expect(trend.trendDirection).toBe('IMPROVING');
      expect(trend.isWorsening).toBe(false);
    });

    it('detects falling oil pressure as WORSENING and rising as IMPROVING', () => {
      const now = Date.now();
      // Falling oil pressure
      const fallingHistory = [
        { timestamp: now - 30000, value: 42.0 },
        { timestamp: now, value: 28.0 },
      ];
      const fallingTrend = calculateTrend(oilConfig, 28.0, fallingHistory);
      expect(fallingTrend.rateOfChangePerSec).toBeLessThan(0);
      expect(fallingTrend.trendDirection).toBe('WORSENING');
      expect(fallingTrend.isWorsening).toBe(true);

      // Rising oil pressure (recovering)
      const risingHistory = [
        { timestamp: now - 30000, value: 24.0 },
        { timestamp: now, value: 38.0 },
      ];
      const risingTrend = calculateTrend(oilConfig, 38.0, risingHistory);
      expect(risingTrend.rateOfChangePerSec).toBeGreaterThan(0);
      expect(risingTrend.trendDirection).toBe('IMPROVING');
      expect(risingTrend.isWorsening).toBe(false);
    });

    it('safely handles insufficient history or duplicate timestamps (no division by zero)', () => {
      const now = Date.now();
      // Insufficient points
      expect(calculateTrend(coolantConfig, 90, []).rateOfChangePerSec).toBeNull();
      expect(calculateTrend(coolantConfig, 90, [{ timestamp: now, value: 90 }]).rateOfChangePerSec).toBeNull();

      // Duplicate timestamp (dt = 0)
      const dupHistory = [
        { timestamp: now, value: 90 },
        { timestamp: now, value: 92 },
      ];
      const dupTrend = calculateTrend(coolantConfig, 92, dupHistory);
      expect(dupTrend.rateOfChangePerSec).toBeNull();
      expect(dupTrend.trendDirection).toBe('UNKNOWN');
    });
  });

  describe('3. Overall Status Aggregation', () => {
    it('returns NORMAL when all 8 sensors are safe', () => {
      const readings = {
        coolant_temp: 90,
        oil_pressure: 42,
        rpm: 2000,
        speed: 60,
        engine_load: 40,
        intake_air_temp: 30,
        maf_rate: 12,
        battery_voltage: 14.0,
      };

      const result = evaluateAllSensors(readings);
      expect(result.overallStatus).toBe('NORMAL');
      expect(result.activeFaultsCount).toBe(0);
    });

    it('returns WARNING when at least one sensor enters warning', () => {
      const readings = {
        coolant_temp: 106.5, // WARNING
        oil_pressure: 42,
        rpm: 2000,
        speed: 60,
        engine_load: 40,
        intake_air_temp: 30,
        maf_rate: 12,
        battery_voltage: 14.0,
      };

      const result = evaluateAllSensors(readings);
      expect(result.overallStatus).toBe('WARNING');
      expect(result.warningCount).toBe(1);
      expect(result.criticalCount).toBe(0);
    });

    it('returns CRITICAL when any sensor exceeds critical threshold', () => {
      const readings = {
        coolant_temp: 106.5, // WARNING
        oil_pressure: 18.0,  // CRITICAL (< 20 PSI)
        rpm: 2000,
        speed: 60,
        engine_load: 40,
        intake_air_temp: 30,
        maf_rate: 12,
        battery_voltage: 14.0,
      };

      const result = evaluateAllSensors(readings);
      expect(result.overallStatus).toBe('CRITICAL');
      expect(result.criticalCount).toBe(1);
      expect(result.warningCount).toBe(1);
    });
  });

  describe('4. Alert Generation & Deduplication Logic', () => {
    it('generates an alert on initial warning transition and suppresses duplicates on next tick', () => {
      const now = Date.now();
      let state: Record<string, 'NORMAL' | 'WARNING' | 'CRITICAL'> = {
        coolant_temp: 'NORMAL',
      };

      // Tick 1: Coolant rises to 106 °C (WARNING)
      const evalsTick1 = {
        coolant_temp: evaluateSensorReading(coolantConfig, 106.0),
      };

      const step1 = processAlertTransitions(state, evalsTick1, now);
      expect(step1.newAlerts.length).toBe(1);
      expect(step1.newAlerts[0].severity).toBe('WARNING');
      expect(step1.newAlerts[0].sensorId).toBe('coolant_temp');
      state = step1.updatedSeverities;

      // Tick 2: Coolant stays at 107 °C (still WARNING) -> MUST NOT DUPLICATE!
      const evalsTick2 = {
        coolant_temp: evaluateSensorReading(coolantConfig, 107.0),
      };

      const step2 = processAlertTransitions(state, evalsTick2, now + 2000);
      expect(step2.newAlerts.length).toBe(0); // Suppressed!
      state = step2.updatedSeverities;

      // Tick 3: Coolant rises to 112 °C (CRITICAL) -> ESCALATION ALERT!
      const evalsTick3 = {
        coolant_temp: evaluateSensorReading(coolantConfig, 112.0),
      };

      const step3 = processAlertTransitions(state, evalsTick3, now + 4000);
      expect(step3.newAlerts.length).toBe(1);
      expect(step3.newAlerts[0].severity).toBe('CRITICAL');
      state = step3.updatedSeverities;

      // Tick 4: Coolant stays at 113 °C (CRITICAL) -> MUST NOT DUPLICATE!
      const evalsTick4 = {
        coolant_temp: evaluateSensorReading(coolantConfig, 113.0),
      };

      const step4 = processAlertTransitions(state, evalsTick4, now + 6000);
      expect(step4.newAlerts.length).toBe(0); // Suppressed!
      state = step4.updatedSeverities;

      // Tick 5: Coolant cools back to 92 °C (NORMAL) -> RECOVERY ALERT!
      const evalsTick5 = {
        coolant_temp: evaluateSensorReading(coolantConfig, 92.0),
      };

      const step5 = processAlertTransitions(state, evalsTick5, now + 8000);
      expect(step5.newAlerts.length).toBe(1);
      expect(step5.newAlerts[0].severity).toBe('RECOVERED');
      expect(step5.newAlerts[0].explanation).toContain('recovered');
    });
  });
});
