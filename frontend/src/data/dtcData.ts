/**
 * AutoGuard AI - Diagnostic Trouble Code (DTC) Data Service
 * 
 * Provides typed access to the standardized OBD-II trouble code catalogue,
 * search filtering, category aggregations, and sensor-to-DTC correlation.
 */

import rawDtcData from './dtc_database.json';

export interface DtcRecord {
  code: string;
  title: string;
  system: string;
  safety: 'NORMAL' | 'CAUTION' | 'DANGER' | 'CRITICAL';
  urgency: string;
  causes: string[];
  action: string;
  cost: [number, number]; // [min_pkr, max_pkr]
  plain: string;
  relatedSensorId?: string;
}

// Mapping simulated sensor IDs to primary diagnostic trouble codes
export const SENSOR_DTC_MAPPING: Record<string, string[]> = {
  coolant_temp: ['P0217', 'P0117', 'P0118', 'P0128'],
  oil_pressure: ['P0520', 'P0521', 'P0522', 'P0524'],
  battery_voltage: ['P0562', 'P0563', 'P2503', 'P2504'],
  rpm: ['P0300', 'P0301', 'P0335', 'P0340'],
  engine_load: ['P0011', 'P0016', 'P0299'],
  maf_rate: ['P0101', 'P0102', 'P0103', 'P0171'],
  intake_air_temp: ['P0111', 'P0112', 'P0113'],
  speed: ['P0500', 'P0501']
};

export const DTC_LIST: DtcRecord[] = Object.entries(rawDtcData as Record<string, any>).map(([code, item]) => {
  // Infer related sensor if applicable
  let relatedSensorId: string | undefined;
  for (const [sensorId, codes] of Object.entries(SENSOR_DTC_MAPPING)) {
    if (codes.includes(code)) {
      relatedSensorId = sensorId;
      break;
    }
  }

  return {
    code,
    title: item.title,
    system: item.system || 'General',
    safety: (item.safety || 'CAUTION').toUpperCase() as DtcRecord['safety'],
    urgency: item.urgency || 'Inspection Recommended',
    causes: Array.isArray(item.causes) ? item.causes : [],
    action: item.action || 'Scan with diagnostic tool',
    cost: Array.isArray(item.cost) && item.cost.length === 2 ? [item.cost[0], item.cost[1]] : [2000, 20000],
    plain: item.plain || item.title,
    relatedSensorId
  };
});

export const DTC_CATEGORIES = [
  'All',
  ...Array.from(new Set(DTC_LIST.map(d => d.system))).sort()
];

export function searchDtc(query: string, systemFilter: string = 'All'): DtcRecord[] {
  const cleanQ = query.trim().toLowerCase();
  return DTC_LIST.filter(item => {
    const matchesCategory = systemFilter === 'All' || item.system.toLowerCase() === systemFilter.toLowerCase();
    if (!matchesCategory) return false;
    if (!cleanQ) return true;

    return (
      item.code.toLowerCase().includes(cleanQ) ||
      item.title.toLowerCase().includes(cleanQ) ||
      item.plain.toLowerCase().includes(cleanQ) ||
      item.system.toLowerCase().includes(cleanQ) ||
      item.causes.some(c => c.toLowerCase().includes(cleanQ))
    );
  });
}
