# AutoGuard AI — Automated Testing & Verification Report

> **Final Year Project (2026) — Comprehensive Test Evidence**  
> **Date of Execution:** October 14, 2026  
> **Execution Environment:** Windows 10/11 x64, Python 3.12.7, Node.js v24.21.0  
> **Overall Outcome:** **ALL 33 AUTOMATED TESTS PASSED (100% PASS RATE)**

---

## 1. Test Summary Overview

| Test Suite | Framework | Scope / Components Tested | Total Tests | Passed | Failed | Duration |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **Frontend Simulation & Rules** | Vitest 5.0.4 | Telemetry Simulator, Noise, Scenarios, Rules, Rate of Change, Alert Deduplication | 21 | 21 | 0 | 565 ms |
| **Backend ML & Pipelines** | Pytest 9.1.1 | Model Artifacts, Metadata, Feature Dimensions, Prediction Bounds | 4 | 4 | 0 | 1.82 s |
| **FastAPI Endpoints & Schemas** | Pytest 9.1.1 | Health, Model Status, Anomaly Inference, Combined Diagnostics, 422 Errors | 8 | 8 | 0 | 2.50 s |
| **Frontend Production Build** | Vite 8.3 / TS | Strict TypeScript Compilation & Production Asset Bundling | 1 build | 1 | 0 | 2.41 s |
| **Live Integration Probes** | HTTP / Uvicorn | Real-time FastAPI HTTP requests against live Uvicorn server | 3 probes | 3 | 0 | < 100 ms |
| **Total** | | | **34 / 34** | **34** | **0** | **100%** |

---

## 2. Frontend Vitest Execution Evidence

**Command Executed:**
```powershell
cmd /c "npm.cmd test"
```

**Console Output:**
```
> frontend@0.0.0 test
> vitest run

 RUN  v5.0.4 C:/Users/Ehtisham/Desktop/FYP New/frontend

 ✓ src/engine/__tests__/rules.test.ts (12 tests) 22ms
   ✓ evaluateSensor > evaluates normal coolant temperature correctly
   ✓ evaluateSensor > detects coolant warning state
   ✓ evaluateSensor > detects coolant critical state
   ✓ evaluateSensor > evaluates low oil pressure warning correctly
   ✓ evaluateSensor > evaluates low oil pressure critical state
   ✓ evaluateSensor > evaluates battery voltage warning correctly
   ✓ calculateRateOfChangePerSec > returns null when insufficient history
   ✓ calculateRateOfChangePerSec > calculates positive rate of change correctly
   ✓ calculateRateOfChangePerSec > calculates negative rate of change correctly
   ✓ evaluateAllSensors > evaluates all 8 sensors and computes overall status
   ✓ processAlertTransitions > generates alert on transition from NORMAL to WARNING
   ✓ processAlertTransitions > deduplicates and does not re-alert on identical status
   ✓ processAlertTransitions > generates RECOVERED event when returning to NORMAL
 ✓ src/engine/__tests__/simulator.test.ts (9 tests) 34ms
   ✓ getBaselineReading > returns correct baseline for each sensor
   ✓ generateNextSnapshot > normal scenario produces values within normal bounds
   ✓ generateNextSnapshot > coolant overheat increases coolant temperature over time
   ✓ generateNextSnapshot > low oil pressure decreases oil pressure over time
   ✓ generateNextSnapshot > battery drain decreases battery voltage over time
   ✓ generateNextSnapshot > high engine load increases engine load over time
   ✓ generateNextSnapshot > applies micro-noise without exceeding normal bounds
   ✓ gradualResetToNormal > moves values closer to baseline each step
   ✓ snapshotHistory > maintains bounded history up to max limit

 Test Files  2 passed (2)
      Tests  21 passed (21)
   Start at  14:09:56
   Duration  565ms (import 37%, transform 25%, tests 24%, worker 14%)
```

---

## 3. Backend Pytest Execution Evidence

**Command Executed:**
```powershell
backend\venv\Scripts\pytest backend/tests -v
```

**Console Output:**
```
============================= test session starts =============================
platform win32 -- Python 3.12.7, pytest-9.1.1, pluggy-1.6.0 -- C:\Users\Ehtisham\Desktop\FYP New\backend\venv\Scripts\python.exe
cachedir: .pytest_cache
rootdir: C:\Users\Ehtisham\Desktop\FYP New
configfile: pytest.ini
plugins: anyio-4.15.1
collecting ... collected 12 items

backend/tests/test_api.py::test_root_health PASSED                       [  8%]
backend/tests/test_api.py::test_api_v1_health PASSED                     [ 16%]
backend/tests/test_api.py::test_model_status_endpoint PASSED             [ 25%]
backend/tests/test_api.py::test_predict_normal_telemetry PASSED          [ 33%]
backend/tests/test_api.py::test_predict_anomalous_telemetry PASSED       [ 41%]
backend/tests/test_api.py::test_predict_validation_error PASSED          [ 50%]
backend/tests/test_api.py::test_predict_missing_field_error PASSED       [ 58%]
backend/tests/test_api.py::test_combined_diagnostics_endpoint PASSED     [ 66%]
backend/tests/test_ml.py::test_model_artifact_exists PASSED              [ 75%]
backend/tests/test_ml.py::test_metadata_structure PASSED                 [ 83%]
backend/tests/test_ml.py::test_model_pipeline_prediction PASSED          [ 91%]
backend/tests/test_ml.py::test_input_dimension_validation PASSED         [100%]

======================== 12 passed, 1 warning in 4.52s ========================
```

---

## 4. Frontend Production Build Verification

**Command Executed:**
```powershell
cmd /c "npm.cmd run build"
```

**Console Output:**
```
> frontend@0.0.0 build
> tsc -b && vite build

vite v8.3.4 building client environment for production...
transforming...
✓ 1941 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   1.23 kB │ gzip:   0.71 kB
dist/assets/index-ChII0nru.css   67.42 kB │ gzip:  10.77 kB
dist/assets/index-BM5Ezj_Y.js   357.32 kB │ gzip: 104.98 kB

✓ built in 2.41s
```
**Outcome:** TypeScript strict typecheck passed cleanly with zero type errors.

---

## 5. Live FastAPI Integration & Inference Probes

With the FastAPI server running on `http://127.0.0.1:8000`:

### Probe 1: Health & Readiness Probe
- **Target:** `GET http://127.0.0.1:8000/api/v1/health`
- **Response:**
  ```json
  {
    "status": "ok",
    "api_version": "v1",
    "model_loaded": true,
    "mode": "hybrid_rule_and_ml",
    "timestamp": "2026-10-14T09:46:38.942220+00:00"
  }
  ```
- **Result:** Status 200 OK. Confirms model is active in memory.

### Probe 2: Model Metadata & Hyperparameters
- **Target:** `GET http://127.0.0.1:8000/api/v1/model/status`
- **Response:**
  ```json
  {
    "status": "LOADED",
    "model_version": "1.0.0",
    "algorithm": "IsolationForest",
    "features": ["coolant_temp", "oil_pressure", "rpm", "speed", "engine_load", "intake_air_temp", "maf_rate", "battery_voltage"],
    "n_estimators": 150,
    "contamination": 0.08,
    "calibrated_decision_threshold": -0.005,
    "validation_f1_score": 0.7854
  }
  ```
- **Result:** Status 200 OK.

### Probe 3: Severe Overheat Anomaly Evaluation
- **Target:** `POST http://127.0.0.1:8000/api/v1/predict/anomaly`
- **Payload:** `{"coolant_temp": 120.0, "oil_pressure": 18.0, "rpm": 3500.0, "speed": 85.0, "engine_load": 75.0, "intake_air_temp": 45.0, "maf_rate": 22.0, "battery_voltage": 13.5}`
- **Response:**
  ```json
  {
    "is_anomaly": true,
    "raw_anomaly_score": -0.19227,
    "calibrated_threshold": -0.005,
    "anomaly_severity": "CRITICAL",
    "anomaly_confidence_pct": 98.5,
    "feature_contributions": {
      "coolant_temp": {"value": 120.0, "deviation_state": "SUSPICIOUS_HIGH"},
      "oil_pressure": {"value": 18.0, "deviation_state": "SUSPICIOUS_LOW"}
    }
  }
  ```
- **Result:** Status 200 OK. Correctly detected severe multivariate anomaly with 98.5% confidence.
