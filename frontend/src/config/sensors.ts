/**
 * AutoGuard AI - Centralized Sensor Definitions & Telemetry Schema
 * 
 * Defines standard parameters for the 8 simulated sensor channels.
 * Note: These values are illustrative demonstration baselines for our academic prototype.
 */

export type SeverityStatus = 'NORMAL' | 'WARNING' | 'CRITICAL';
export type RiskDirection = 'UP' | 'DOWN' | 'BOTH';

export interface SensorConfig {
  id: string;
  name: string;
  shortName: string;
  unit: string;
  normalMin: number;
  normalMax: number;
  criticalThreshold: number;
  criticalComparison: '>' | '<';
  riskDirection: RiskDirection;
  iconName: string;
  driverDescription: string;
  normalTip: string;
  warningTip: string;
  placeholderValue: number;
}

export const SENSOR_CONFIGS: SensorConfig[] = [
  {
    id: 'coolant_temp',
    name: 'Engine Coolant Temperature',
    shortName: 'Coolant Temp',
    unit: '°C',
    normalMin: 80,
    normalMax: 105,
    criticalThreshold: 110,
    criticalComparison: '>',
    riskDirection: 'UP',
    iconName: 'Thermometer',
    driverDescription: 'Measures how hot the engine liquid is. If this gets too high, the engine can overheat and warp metal parts.',
    normalTip: 'Engine is at healthy operating temperature.',
    warningTip: 'Temperature rising. Keep an eye on heater and coolant levels.',
    placeholderValue: 92.4,
  },
  {
    id: 'oil_pressure',
    name: 'Engine Oil Pressure',
    shortName: 'Oil Pressure',
    unit: 'PSI',
    normalMin: 25,
    normalMax: 65,
    criticalThreshold: 20,
    criticalComparison: '<',
    riskDirection: 'DOWN',
    iconName: 'Droplet',
    driverDescription: 'Ensures engine oil reaches every moving part. Low pressure means parts grind against each other without lubrication.',
    normalTip: 'Engine parts are safely lubricated.',
    warningTip: 'Oil pressure dropping. Check oil level when safely parked.',
    placeholderValue: 42.1,
  },
  {
    id: 'rpm',
    name: 'Engine Rotation Speed',
    shortName: 'Engine RPM',
    unit: 'RPM',
    normalMin: 600,
    normalMax: 6000,
    criticalThreshold: 6500,
    criticalComparison: '>',
    riskDirection: 'UP',
    iconName: 'Gauge',
    driverDescription: 'How fast the engine spins per minute. High RPM for prolonged periods causes extreme friction and fuel waste.',
    normalTip: 'Engine rotation is smooth and stable.',
    warningTip: 'High engine revolutions. Shift up or ease throttle.',
    placeholderValue: 2150,
  },
  {
    id: 'speed',
    name: 'Vehicle Speed',
    shortName: 'Road Speed',
    unit: 'km/h',
    normalMin: 0,
    normalMax: 180,
    criticalThreshold: 200,
    criticalComparison: '>',
    riskDirection: 'UP',
    iconName: 'Activity',
    driverDescription: 'Your simulated vehicle road speed. Crucial for calculating how many kilometers you can travel to a repair workshop.',
    normalTip: 'Vehicle cruising at normal highway speed.',
    warningTip: 'High cruising speed.',
    placeholderValue: 72.0,
  },
  {
    id: 'engine_load',
    name: 'Calculated Engine Load',
    shortName: 'Engine Load',
    unit: '%',
    normalMin: 0,
    normalMax: 85,
    criticalThreshold: 95,
    criticalComparison: '>',
    riskDirection: 'UP',
    iconName: 'Cpu',
    driverDescription: 'Percentage of maximum engine power currently being demanded by acceleration, hill climbing, or heavy cargo.',
    normalTip: 'Engine has ample power reserve.',
    warningTip: 'Heavy engine strain detected.',
    placeholderValue: 48.5,
  },
  {
    id: 'intake_air_temp',
    name: 'Intake Air Temperature',
    shortName: 'Intake Air Temp',
    unit: '°C',
    normalMin: 15,
    normalMax: 50,
    criticalThreshold: 60,
    criticalComparison: '>',
    riskDirection: 'UP',
    iconName: 'Wind',
    driverDescription: 'Temperature of fresh air entering the engine. Hot air holds less oxygen, slightly reducing engine efficiency.',
    normalTip: 'Air entering the engine is cool and dense.',
    warningTip: 'Intake air warm, often due to high ambient or slow traffic.',
    placeholderValue: 34.2,
  },
  {
    id: 'maf_rate',
    name: 'Mass Air Flow Rate',
    shortName: 'MAF Air Flow',
    unit: 'g/s',
    normalMin: 2,
    normalMax: 25,
    criticalThreshold: 30,
    criticalComparison: '>',
    riskDirection: 'BOTH',
    iconName: 'Compass',
    driverDescription: 'Weighs the volume of air entering cylinders so fuel injectors spray the exact right amount of petrol.',
    normalTip: 'Air-fuel mixture balance is optimal.',
    warningTip: 'Air flow outside expected baseline ratio.',
    placeholderValue: 14.8,
  },
  {
    id: 'battery_voltage',
    name: 'Battery & Alternator Voltage',
    shortName: 'Battery Voltage',
    unit: 'V',
    normalMin: 12.5,
    normalMax: 14.8,
    criticalThreshold: 11.8,
    criticalComparison: '<',
    riskDirection: 'BOTH',
    iconName: 'Zap',
    driverDescription: 'Electrical system health. Above 13.5V means alternator charges battery; below 12V risks vehicle stalling.',
    normalTip: 'Alternator charging battery smoothly.',
    warningTip: 'Voltage sagging. Electrical accessories draining battery.',
    placeholderValue: 14.1,
  },
];
