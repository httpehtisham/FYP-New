# AutoGuard AI — Intelligent Vehicle Health Monitoring System

> **Final Year Project (2026) — BS Software Engineering**  
> **Student:** Ehtisham  
> **Supervised by:** Dr. Zohaib (Department of Software Engineering)  
> **Workspace:** `C:\Users\Ehtisham\Desktop\FYP New`

---

## ⚠️ Important Academic Simulation Disclaimer
**SIMULATION ONLY — NOT CONNECTED TO A PHYSICAL VEHICLE**  
AutoGuard AI is an academic educational prototype developed to research and demonstrate the synthesis of **deterministic rule-based safety monitoring** and **unsupervised multivariate machine learning (Isolation Forest)** for vehicle diagnostics. All displayed sensor telemetry, Diagnostic Trouble Codes (DTCs), and Safe Drive Radius projections are generated programmatically for demonstration and evaluation purposes. This system does not replace certified automotive physical inspection by a qualified mechanic.

---

## 1. Project Overview & Problem Statement
Modern passenger vehicles generate immense streams of telemetry across onboard electronic control units (ECUs). Traditional dashboard indicators rely almost exclusively on binary malfunction indicator lamps (MIL / "Check Engine Light"), which illuminate only after a severe threshold has been breached.

**AutoGuard AI** bridges the gap between driver awareness and mechanical health by providing:
1. **Real-time 8-Channel Telemetry Simulation:** Smooth, physics-informed simulation across standard OBD-II channels (Coolant Temp, Oil Pressure, Engine RPM, Vehicle Speed, Engine Load, Intake Air Temp, Mass Air Flow, Battery Voltage).
2. **Transparent Rule-Based Diagnostic Engine:** Direction-aware evaluation with rate-of-change calculation, state-transition alert deduplication, and recovery detection.
3. **Real Machine Learning Pipeline:** Calibrated scikit-learn `IsolationForest` pipeline detecting subtle multivariate anomalies before single-sensor thresholds are breached.
4. **Searchable DTC Database:** Catalogue of 55+ standard OBD-II trouble codes with plain-language explanations and estimated repair cost ranges in Pakistani Rupees (PKR).
5. **Safe Drive Radius & Workshop Locator:** Mathematical radius projection estimating safe travel distance and pinpointing reachable repair workshops in the Islamabad/Rawalpindi corridor.
6. **Pre-Diagnostic Mechanic Snapshot:** Printable summary report for workshop handover with native PDF generation and CSV session export.

---

## 2. System Architecture

AutoGuard AI implements a modular, local-first hybrid architecture:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   AUTOGUARD AI COCKPIT (FRONTEND)                      │
│                  React 19 + TypeScript + Vite + Tailwind CSS           │
│                                                                        │
│  [ Real-Time Dashboard ]  [ Safe Radius Map ]  [ DTC Explainer ]       │
│  [ Anomaly History CSV ]  [ Pre-Diagnostic Mechanic Reports ]          │
│                                                                        │
│  ┌─────────────────────────────┐    ┌────────────────────────────────┐ │
│  │ Pure TS Simulation Engine   │    │ Pure TS Rule Diagnostic Engine │ │
│  │ (8 channels, 5 scenarios)   │───>│ (Thresholds, Rate-of-Change)   │ │
│  └──────────────┬──────────────┘    └────────────────┬───────────────┘ │
└─────────────────┼────────────────────────────────────┼─────────────────┘
                  │ 8-Channel Telemetry (2.0s)         │ Rule Alerts
                  ▼                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                AUTOGUARD AI DIAGNOSTIC API (BACKEND)                   │
│                     Python 3.12 + FastAPI + Uvicorn                    │
│                                                                        │
│  • GET  /health & /api/v1/health                                       │
│  • GET  /api/v1/model/status                                           │
│  • POST /api/v1/predict/anomaly (Isolation Forest inference)           │
│  • POST /api/v1/diagnostics/combined (Rule + ML synthesis)             │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Trained Isolation Forest Model (n_estimators=150, contam=0.08)   │  │
│  │ StandardScaler + Calibrated Threshold: -0.0050                   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Directory Structure

```
C:\Users\Ehtisham\Desktop\FYP New
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py               # FastAPI entrypoint, routes, CORS
│   │   ├── predictor.py          # Model loader & inference wrapper
│   │   └── schemas.py            # Pydantic telemetry & diagnostic schemas
│   ├── ml/
│   │   ├── dataset_generator.py  # Physics-informed synthetic driving data
│   │   ├── train_model.py        # Model training pipeline
│   │   └── evaluate_model.py     # Independent hold-out evaluation
│   ├── models/
│   │   ├── anomaly_model.pkl     # Serialized scikit-learn pipeline
│   │   ├── model_metadata.json   # Model hyper-parameters & metadata
│   │   └── evaluation_report.json# Detailed validation metrics
│   ├── tests/
│   │   ├── test_ml.py            # ML pipeline & dimension tests
│   │   └── test_api.py           # FastAPI endpoint & validation tests
│   ├── requirements.txt          # Python dependencies
│   ├── .env.example              # Backend environment template
│   └── venv/                     # Isolated virtual environment
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AlertFeed.tsx         # Deduplicated diagnostic alerts
│   │   │   ├── AnomalyHistory.tsx    # Session log with CSV export
│   │   │   ├── DriverGuidance.tsx    # Non-technical driver advice
│   │   │   ├── FaultExplainer.tsx    # 55+ OBD-II DTC directory (PKR)
│   │   │   ├── GlobalStatusCard.tsx  # Dual Rule/ML health card
│   │   │   ├── Header.tsx            # Navigation header & AI status
│   │   │   ├── ModuleTabs.tsx        # 5 module navigation tabs
│   │   │   ├── Reports.tsx           # Printable mechanic snapshot
│   │   │   ├── SafeDriveMap.tsx      # SVG radar & workshop locator
│   │   │   ├── ScenarioSelector.tsx  # 5 simulation scenario triggers
│   │   │   ├── SensorCard.tsx        # 8 KPI gauge cards
│   │   │   └── SimulationBanner.tsx  # Safety disclaimer banner
│   │   ├── config/
│   │   │   └── sensors.ts            # Centralized sensor specifications
│   │   ├── data/
│   │   │   ├── dtcData.ts            # Typed DTC access & search service
│   │   │   └── dtc_database.json     # 55+ OBD-II diagnostic trouble codes
│   │   ├── engine/
│   │   │   ├── rules.ts              # Pure rule diagnostic engine
│   │   │   ├── safeRadius.ts         # Safe Drive Radius mathematical model
│   │   │   ├── simulator.ts          # Core physics simulation engine
│   │   │   ├── useBackendDiagnostics.ts # Hook for FastAPI synchronization
│   │   │   └── useSimulator.ts       # React simulation state hook
│   │   ├── services/
│   │   │   └── api.ts                # Typed HTTP client with timeout
│   │   ├── App.tsx                   # Main cockpit assembly
│   │   └── main.tsx                  # React DOM entrypoint
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
├── docs/                             # Academic & technical documentation
│   ├── ARCHITECTURE.md
│   ├── DEMO_SCRIPT.md
│   ├── FYP_DEFENSE_GUIDE.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── ML_MODEL_REPORT.md
│   ├── REQUIREMENTS_TRACEABILITY.md
│   ├── TESTING_REPORT.md
│   └── USER_GUIDE.md
├── pytest.ini
├── .gitignore
└── README.md
```

---

## 4. Prerequisites
- **Operating System:** Windows 10 or Windows 11
- **Node.js:** v20.x or v22.x+ (v24.21.0 verified)
- **Python:** Python 3.12.x (3.12.7 verified)
- **Web Browser:** Google Chrome, Microsoft Edge, or Firefox

---

## 5. Startup Instructions (Windows)

To run AutoGuard AI locally on your computer, open **two terminal windows**:

### Terminal 1: Start FastAPI Backend Service
```powershell
cd "C:\Users\Ehtisham\Desktop\FYP New"
.\backend\venv\Scripts\Activate.ps1
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
*Expected Output:*
```
INFO:     Started server process
2026-10-14 [INFO] autoguard.predictor: Successfully loaded AutoGuard AI Isolation Forest model v1.0.0
2026-10-14 [INFO] autoguard.api: AutoGuard AI Isolation Forest ready for telemetry evaluation.
INFO:     Uvicorn running on http://127.0.0.1:8000
```

### Terminal 2: Start Vite Frontend Cockpit
```powershell
cd "C:\Users\Ehtisham\Desktop\FYP New\frontend"
npm run dev
```
*Expected Output:*
```
  VITE v8.3.0  ready in 250 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://127.0.0.1:5173/
```
Open **`http://localhost:5173`** in your browser. You will see the cyan **"AI API Connected"** badge in the header.

---

## 6. Machine Learning Pipeline Commands

The trained model artifact is stored at `backend/models/anomaly_model.pkl`. To retrain or re-evaluate the model from scratch:

```powershell
# Activate Python environment
cd "C:\Users\Ehtisham\Desktop\FYP New"
.\backend\venv\Scripts\Activate.ps1

# 1. Train Isolation Forest model (generates anomaly_model.pkl & metadata)
python backend/ml/train_model.py

# 2. Evaluate on 1,000 independent hold-out test samples
python backend/ml/evaluate_model.py
```

### Model Performance Metrics (Hold-out Test Set)
- **Algorithm:** Scikit-learn `IsolationForest` (`n_estimators=150`, `contamination=0.08`)
- **Preprocessing:** `StandardScaler` (zero mean, unit variance)
- **Calibrated Decision Threshold:** `-0.0050`
- **Precision:** `71.88%`
- **Recall:** `80.50%`
- **F1-Score:** `75.94%`
- **False Positive Rate:** `7.88%`
- **Per-Class Recall:**
  - High Engine Load Anomaly: `100.0%`
  - Multi-fault Cascading Anomaly: `100.0%`
  - Coolant Overheat Anomaly: `95.0%`
  - Low Oil Pressure Anomaly: `70.0%`
  - Battery Drain Anomaly: `37.5%` *(Single-variable voltage drop; handled directly by deterministic Rule Engine)*

---

## 7. Automated Test Suites

### Frontend Vitest Tests
```powershell
cd "C:\Users\Ehtisham\Desktop\FYP New\frontend"
npm test
```
*Result:* **21 passing tests** (rules, rate-of-change, alert transitions, simulator).

### Frontend Production Build
```powershell
cd "C:\Users\Ehtisham\Desktop\FYP New\frontend"
npm run build
```
*Result:* Clean build in **~2.4 seconds** with zero TypeScript errors.

### Backend Pytest Tests
```powershell
cd "C:\Users\Ehtisham\Desktop\FYP New"
.\backend\venv\Scripts\pytest backend/tests -v
```
*Result:* **12 passing tests** (model artifacts, metadata schema, prediction bounds, API endpoints, Pydantic validation, combined synthesis).

---

## 8. Summary of Completed FYP Features

| Feature Module | Technology | Status | Verification Evidence |
| :--- | :--- | :--- | :--- |
| **8-Channel Telemetry Simulator** | TypeScript | ✅ Complete | 9 Vitest tests passing |
| **Rule-Based Diagnostic Engine** | TypeScript | ✅ Complete | 12 Vitest tests passing |
| **Isolation Forest ML Pipeline** | Python / Scikit-learn | ✅ Complete | F1=75.94%, 4 ML tests passing |
| **FastAPI Diagnostic Microservice** | Python / FastAPI / Pydantic | ✅ Complete | 8 API tests passing, live Uvicorn |
| **Full Frontend Cockpit** | React 19 / Tailwind CSS | ✅ Complete | Vite production build passing |
| **Safe Drive Radius & Radar** | TypeScript / SVG Radar | ✅ Complete | Dynamic radius scaling verified |
| **DTC Explainer & PKR Repair Costs** | TypeScript / JSON (55+ codes)| ✅ Complete | Interactive search & modal verified |
| **Telemetry History & CSV Export** | TypeScript / Web API | ✅ Complete | Bounded 100-snapshot table verified |
| **Pre-Diagnostic Printable Reports** | TypeScript / CSS Print | ✅ Complete | Formatted mechanic handover verified |
| **Technical & Viva Documentation** | Markdown | ✅ Complete | 8 comprehensive guides in `/docs` |

---

## 9. Academic Defense Reference Material
Please refer to the detailed documents inside the [`docs/`](./docs) folder:
- **[`docs/EASY_EXPLANATION.md`](./docs/EASY_EXPLANATION.md):** 🌟 Complete, simple-words guide explaining the entire project, AI training, real-car hardware installation, and viva answers.
- **[`docs/FYP_DEFENSE_GUIDE.md`](./docs/FYP_DEFENSE_GUIDE.md):** Complete viva preparation guide with examiner questions and model answers.
- **[`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md):** Step-by-step viva presentation script with talking points.
- **[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md):** Comprehensive technical breakdown of the dual diagnostic architecture.
- **[`docs/ML_MODEL_REPORT.md`](./docs/ML_MODEL_REPORT.md):** Full machine learning evaluation and feature contribution report.
- **[`docs/USER_GUIDE.md`](./docs/USER_GUIDE.md):** Plain-language driver manual.
