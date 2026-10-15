# AutoGuard AI — Requirements Traceability Matrix (RTM)

> **Document Reference:** Approved SRS v1.1 & Project Charter  
> **Project:** AutoGuard AI — Intelligent Vehicle Health Monitoring System  
> **Status:** All In-Scope Requirements Fully Implemented & Verified

---

## 1. Traceability Matrix

| Req ID | Requirement Description | SRS Section | Implementation File(s) | Verification Test / Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Real-time simulation of 8 standard automotive OBD-II sensor channels | SRS §3.1.1 | `src/engine/simulator.ts`, `src/config/sensors.ts` | 9 Vitest tests in `simulator.test.ts` passing | ✅ **Complete** |
| **FR-02** | 5 distinct simulation scenarios (Normal, Coolant Overheat, Low Oil Pressure, Battery Drain, High Engine Load) | SRS §3.1.2 | `src/engine/simulator.ts`, `src/components/ScenarioSelector.tsx` | Vitest scenario transition tests passing | ✅ **Complete** |
| **FR-03** | Smooth gradual reset mechanism restoring abnormal telemetry back to baseline (~30s) | SRS §3.1.3 | `src/engine/simulator.ts`, `src/engine/useSimulator.ts` | Tested in `simulator.test.ts` (gradual delta decay) | ✅ **Complete** |
| **FR-04** | Simulation freeze/resume control to inspect instantaneous sensor state | SRS §3.1.4 | `src/engine/simulator.ts`, `src/components/ScenarioSelector.tsx` | Verified via togglePause and tick freeze tests | ✅ **Complete** |
| **FR-05** | Rule-based diagnostic engine evaluating direction-aware thresholds (Normal, Warning, Critical) | SRS §3.2.1 | `src/engine/rules.ts`, `src/config/sensors.ts` | 12 Vitest tests in `rules.test.ts` passing | ✅ **Complete** |
| **FR-06** | Mathematical rate-of-change ($\Delta / \text{sec}$) calculation across sensor sliding history window | SRS §3.2.2 | `src/engine/rules.ts` (`calculateRateOfChangePerSec`) | Tested in `rules.test.ts` (positive/negative slope checks) | ✅ **Complete** |
| **FR-07** | State transition deduplication and recovery alert generation | SRS §3.2.3 | `src/engine/rules.ts` (`processAlertTransitions`), `AlertFeed.tsx` | Tested in `rules.test.ts` (firing on transition only) | ✅ **Complete** |
| **FR-08** | Synthetic training dataset generation with realistic driving covariance | SRS §3.3.1 | `backend/ml/dataset_generator.py` | 4,000 train + 1,000 test generated with physics coupling | ✅ **Complete** |
| **FR-09** | Machine learning pipeline using scikit-learn Isolation Forest | SRS §3.3.2 | `backend/ml/train_model.py`, `backend/models/anomaly_model.pkl` | Artifact verified; 4 tests in `test_ml.py` passing | ✅ **Complete** |
| **FR-10** | Independent model evaluation reporting Precision, Recall, F1, Confusion Matrix, and FPR | SRS §3.3.3 | `backend/ml/evaluate_model.py`, `backend/models/evaluation_report.json` | F1=75.94%, Recall=80.50%, FPR=7.88% verified | ✅ **Complete** |
| **FR-11** | Local FastAPI microservice providing health and model status endpoints | SRS §3.4.1 | `backend/app/main.py` (`/health`, `/api/v1/model/status`) | 8 tests in `test_api.py` passing; live Uvicorn verified | ✅ **Complete** |
| **FR-12** | Telemetry prediction endpoint evaluating single and batch sensor frames | SRS §3.4.2 | `backend/app/main.py` (`/api/v1/predict/anomaly`), `predictor.py` | Validated in `test_api.py`; live HTTP request verified | ✅ **Complete** |
| **FR-13** | Combined diagnostic endpoint synthesizing deterministic rules with ML anomaly scoring | SRS §3.4.3 | `backend/app/main.py` (`/api/v1/diagnostics/combined`) | Validated in `test_api.py`; clean synthesis output | ✅ **Complete** |
| **FR-14** | Resilient frontend/backend integration with graceful offline fallback | SRS §3.4.4 | `frontend/src/services/api.ts`, `src/engine/useBackendDiagnostics.ts` | Verified: continues on pure rules if API is offline | ✅ **Complete** |
| **FR-15** | Searchable OBD-II Diagnostic Trouble Code (DTC) catalogue (55+ codes) | SRS §3.5.1 | `src/components/FaultExplainer.tsx`, `src/data/dtcData.ts` | 55 codes verified with category filters & search | ✅ **Complete** |
| **FR-16** | Plain-language fault explanations, causes, and estimated repair costs in Pakistani Rupees (PKR) | SRS §3.5.2 | `src/components/FaultExplainer.tsx`, `src/data/dtc_database.json` | Tested in browser; inspect modal renders PKR costs | ✅ **Complete** |
| **FR-17** | Active telemetry correlation highlighting DTCs matching currently deviating sensors | SRS §3.5.3 | `src/components/FaultExplainer.tsx` (`correlatedCodes`) | Overheat scenario triggers P0217 & P0117 correlation | ✅ **Complete** |
| **FR-18** | Mathematical Safe Drive Radius model based on sensor rate-of-change and road speed | SRS §3.6.1 | `src/engine/safeRadius.ts` | Tested: contracts from 45km down to 0km in critical | ✅ **Complete** |
| **FR-19** | Interactive radar map displaying safe perimeter and reachable repair workshops | SRS §3.6.2 | `src/components/SafeDriveMap.tsx` | SVG radar with 5 Islamabad/Rawalpindi workshops | ✅ **Complete** |
| **FR-20** | Chronological anomaly & telemetry session history with filterable table | SRS §3.7.1 | `src/components/AnomalyHistory.tsx` | Bounded 100-snapshot table with filter tabs | ✅ **Complete** |
| **FR-21** | Client-side CSV export of recorded session telemetry and anomaly scores | SRS §3.7.2 | `src/components/AnomalyHistory.tsx` (`handleExportCSV`) | Valid CSV generated and downloaded in browser | ✅ **Complete** |
| **FR-22** | Printable Pre-Diagnostic Mechanic Summary report with PDF export capability | SRS §3.8.1 | `src/components/Reports.tsx` | Formatted print document with `@media print` CSS | ✅ **Complete** |
| **FR-23** | Permanent simulation safety banner prominently visible across all views | SRS §3.9.1 | `src/components/SimulationBanner.tsx`, `src/App.tsx` | "SIMULATION ONLY" amber top banner permanently visible | ✅ **Complete** |

---

## 2. Explicit Scope Exclusions & Justifications

In strict accordance with the approved Project Charter and approved SRS v1.1:
1. **Zero SQL Database / Cloud Databases:** The project is local-first. Telemetry accumulates in-memory per session with CSV/JSON exports. Introducing a heavy relational database or cloud Supabase instance was rejected to maintain simplicity, privacy, and zero operational costs.
2. **Zero User Registration / Login System:** AutoGuard AI operates as an in-cockpit, real-time vehicular dashboard. Requiring user authentication would introduce unnecessary login friction during an emergency vehicle inspection.
3. **Zero Physical OBD-II Hardware:** The project focuses on intelligent diagnostic processing, sensor rate-of-change algorithms, and machine learning anomaly detection. Real hardware connectivity is documented as future production work requiring certified CAN-bus transceiver dongles.
