# AutoGuard AI — System Architecture & Technical Design Document

> **Final Year Project (2026) — Department of Software Engineering**  
> **Student:** Ehtisham  
> **Supervisor:** Dr. Zohaib  
> **Document Version:** 1.0 (Production Release)

---

## 1. Executive Summary & Design Principles

AutoGuard AI is designed as a **local-first, driver-centric vehicle health monitoring system**. Rather than relying on cloud microservices, external proprietary APIs, or physical OBD-II dongles for initial demonstration, AutoGuard AI runs entirely locally on standard personal computers using modern web technologies and lightweight Python microservices.

### Core Architectural Principles
1. **Separation of Concerns:** Pure TypeScript business logic (simulation engine, rule evaluation, mathematical radius calculation) is completely decoupled from React view components.
2. **Dual Diagnostic Architecture (Hybrid Approach):** Deterministic safety rules and probabilistic machine learning models operate in parallel, each addressing distinct diagnostic failure modes without confusing their meanings.
3. **Driver Transparency:** Complex telemetry is translated into plain-English severity alerts, actionable guidance, and repair estimates in local currency (Pakistani Rupees — PKR).
4. **Academic Transparency:** Every sensor excursion, trouble code, and map coordinate is explicitly identified as an educational simulation.

---

## 2. High-Level System Topology

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            CLIENT BROWSER LAYER                             │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                    React 19 Application (Port 5173)                   │  │
│  │                                                                       │  │
│  │  [Tab 1: Live Dashboard]  [Tab 2: Safe Radius Map]                    │  │
│  │  [Tab 3: DTC Explainer]   [Tab 4: Anomaly History] [Tab 5: Reports]   │  │
│  │                                                                       │  │
│  │  ┌──────────────────────────────┐    ┌─────────────────────────────┐  │  │
│  │  │   Pure TS Simulator Engine   │    │ Pure TS Rule Engine         │  │  │
│  │  │   • 8 sensor channels        │───>│ • Threshold evaluation      │  │  │
│  │  │   • 5 failure scenarios      │    │ • Rate-of-change (delta/sec)│  │  │
│  │  │   • Micro-noise & trends     │    │ • State deduplication       │  │  │
│  │  └──────────────┬───────────────┘    └──────────────┬──────────────┘  │  │
│  └─────────────────┼───────────────────────────────────┼─────────────────┘  │
└────────────────────┼───────────────────────────────────┼────────────────────┘
                     │ HTTP POST (Every 2.0s)            │ Active Rule Verdict
                     ▼                                   ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                       LOCAL FASTAPI BACKEND (Port 8000)                     │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ FastAPI HTTP Service                                                  │  │
│  │ • Pydantic Schema Validation (TelemetryInput, CombinedRequest)        │  │
│  │ • Narrow CORS Middleware (localhost:5173, 127.0.0.1:5173)             │  │
│  │ • Health & Model Status Endpoints (/api/v1/health, /model/status)     │  │
│  │ • Anomaly Predictor Service (/api/v1/predict/anomaly)                 │  │
│  │ • Combined Diagnostic Synthesis (/api/v1/diagnostics/combined)        │  │
│  └───────────────────────────────────┬───────────────────────────────────┘  │
│                                      │ Feature Vector (1x8 float)           │
│                                      ▼                                      │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ Machine Learning Pipeline                                             │  │
│  │ • StandardScaler Preprocessing                                       │  │
│  │ • Scikit-learn Isolation Forest (n_estimators=150, contamination=0.08)│  │
│  │ • Calibrated Decision Threshold (-0.0050)                             │  │
│  │ • Feature Contribution Decomposition (Z-score vs Normal Range)        │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Frontend Architecture

### 3.1 Technology Stack
- **Framework:** React 19 (`react`, `react-dom`)
- **Language:** TypeScript 5.8+ (Strict mode, `verbatimModuleSyntax`)
- **Build Tool:** Vite 8.3
- **Styling:** Tailwind CSS v4 (Custom dark automotive theme: slate-950, electric cyan `#00E5FF`, warning amber `#F59E0B`, critical red `#F43F5E`)
- **Icons:** `lucide-react`

### 3.2 Key Modules & Components
1. **Simulation Engine (`src/engine/simulator.ts`, `src/engine/useSimulator.ts`):**
   - Implements 5 scenarios: Normal Operation, Coolant Overheat, Low Oil Pressure, Battery Drain, High Engine Load.
   - Updates every 2 seconds with realistic Brownian micro-noise.
   - Provides gradual reset functionality returning abnormal sensors back to baseline smoothly over ~30 seconds.
2. **Rule Diagnostic Engine (`src/engine/rules.ts`):**
   - Evaluates all 8 sensor channels against centralized threshold configurations in `src/config/sensors.ts`.
   - Computes direction-aware rate-of-change (`units/second`) across a sliding time window.
   - Implements state transition deduplication (alerts fire only when a sensor transitions between NORMAL, WARNING, CRITICAL, or RECOVERED).
3. **Safe Drive Radius Model (`src/engine/safeRadius.ts`):**
   - Mathematical formula projecting travel radius (in km) before developing sensor excursions reach critical limits:
     $$\text{Seconds to Critical} = \frac{\text{Critical Threshold} - \text{Current Value}}{\text{Rate of Change}} \times \text{Safety Margin}$$
     $$\text{Safe Radius (km)} = \left(\frac{\text{Speed (km/h)}}{3600}\right) \times \text{Seconds to Critical}$$
   - Overrides to 0.0 km immediately upon any active CRITICAL safety fault.
4. **Safe Drive Radius Map (`src/components/SafeDriveMap.tsx`):**
   - Interactive SVG radar cockpit displaying safe radius circle, crosshairs, vehicle position, and 5 verified simulated workshops in the Islamabad/Rawalpindi corridor.
5. **Fault Explainer & DTC Database (`src/components/FaultExplainer.tsx`, `src/data/dtcData.ts`):**
   - Searchable directory of 55+ standard OBD-II trouble codes with plain-language summaries, common causes, inspection procedures, and Pakistani Rupee (PKR) repair estimates.
   - Highlights trouble codes matching active telemetry excursions.
6. **Session Anomaly History (`src/components/AnomalyHistory.tsx`):**
   - In-memory bounded table (100 snapshots) capturing every tick, rule status, ML outlier score, and sensor readings.
   - Single-click CSV export utility with proper string escaping and timestamp formatting.
7. **Pre-Diagnostic Reports (`src/components/Reports.tsx`):**
   - Printable mechanic summary report with vehicle VIN, dual-verdict breakdown, 8-channel telemetry table, technician recommendations, and `@media print` CSS for instant PDF export.

---

## 4. Backend Architecture

### 4.1 Technology Stack
- **Runtime:** Python 3.12
- **Framework:** FastAPI 0.143
- **ASGI Server:** Uvicorn
- **Validation:** Pydantic v2 (Strict range boundaries, type validation)
- **ML Engine:** Scikit-learn 1.9, NumPy, Joblib

### 4.2 Endpoint Specifications

| Endpoint | Method | Input Schema | Output Schema | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `/health` | GET | None | `{"status": "ok"}` | Service liveness probe |
| `/api/v1/health` | GET | None | `{"status", "model_loaded"}` | Readiness & ML model state |
| `/api/v1/model/status` | GET | None | `ModelStatusResponse` | Model hyperparameters & threshold |
| `/api/v1/predict/anomaly` | POST | `TelemetryInput` (8 floats) | `AnomalyPredictionResponse` | Single-frame Isolation Forest inference |
| `/api/v1/predict/batch` | POST | `TelemetryBatchInput` | `List[AnomalyPredictionResponse]` | Batch trend inference |
| `/api/v1/diagnostics/combined` | POST | `CombinedDiagnosticRequest` | `CombinedDiagnosticResponse` | Synthesis of Rule alerts + ML score |

### 4.3 Resilience & Fallback Design
- If the backend is offline, the frontend's `useBackendDiagnostics` hook gracefully flags `backendOnline = false` without throwing unhandled exceptions.
- The dashboard automatically shows an **"AI API Offline — Local Rule Engine Active"** badge and continues operating with 100% functionality on the pure TypeScript rule engine.

---

## 5. Machine Learning Pipeline Architecture

### 5.1 Model Selection Rationale: Why Isolation Forest?
In vehicle health monitoring:
1. Normal driving data is abundant; labeled catastrophic failure data is extremely rare and ethically dangerous to record on real vehicles.
2. Supervised classification requires large labeled datasets of every possible failure mode.
3. **Isolation Forest** is an unsupervised anomaly detection algorithm based on decision trees. Anomalous data points (outliers) differ significantly from normal driving distributions and require substantially fewer random splits to isolate in feature space.

### 5.2 Training Dataset & Covariance Modelling
Synthetic training telemetry is generated in `backend/ml/dataset_generator.py` incorporating realistic physics correlations:
- Vehicle Speed drives Engine RPM based on realistic transmission gear ratios ($28\times$ to $36\times$).
- Engine Load correlates with throttle acceleration and road gradient.
- Mass Air Flow (MAF) couples tightly with Engine Load and RPM ($2.5 + \text{RPM}/1000 \times 2.8 \times \text{Load}/45$).
- Engine Oil Pressure increases proportionally with oil pump rotational speed.
- Battery Voltage reflects healthy alternator regulation ($13.8\text{V}$ to $14.5\text{V}$).

### 5.3 Model Specifications & Calibration
- **Model Type:** `sklearn.ensemble.IsolationForest`
- **Trees (`n_estimators`):** 150
- **Contamination:** 0.08 (8% expected anomaly baseline)
- **Preprocessing:** `StandardScaler` (centers features to zero mean and unit variance)
- **Calibrated Decision Threshold:** `-0.0050` (Tuned against validation set to maximize F1-score and suppress false positives).
- **Hold-out Evaluation Results (1,000 samples):**
  - Precision: `71.88%`
  - Recall: `80.50%`
  - F1-Score: `75.94%`
  - False Positive Rate: `7.88%`

---

## 6. Hybrid Diagnostic Synthesis: Rules vs. Machine Learning

A common confusion in automotive AI is treating machine learning as a total replacement for engineering rules. AutoGuard AI explicitly separates them:

| Diagnostic Feature | Deterministic Rule Engine | Isolation Forest Machine Learning |
| :--- | :--- | :--- |
| **Detection Basis** | Single-sensor physical bounds (e.g. $T > 110^\circ\text{C}$) | Multivariate correlation across all 8 dimensions |
| **Strengths** | Immediate, 100% deterministic, zero false positives on known thresholds | Detects subtle pre-failure anomalies before thresholds are breached |
| **Failure Modes** | Cannot detect abnormal combinations of "normal-looking" values | May flag unusual driving styles as statistical outliers |
| **Driver Meaning** | Confirmed physical threshold breach or mechanical warning | Statistical anomaly flag; advisory to inspect telemetry |
| **Example** | Battery voltage drops to $11.5\text{V}$ $\rightarrow$ Rule CRITICAL | High engine load ($90\%$) with low road speed ($20\text{km/h}$) and high MAF $\rightarrow$ ML OUTLIER |

In the synthesized endpoint (`/api/v1/diagnostics/combined`):
- If Rule is **CRITICAL** or ML is **CRITICAL**, overall urgency is **`CRITICAL_ACTION_REQUIRED`**.
- If Rule is **WARNING** or ML is **WARNING**, overall urgency is **`ELEVATED_RISK`**.
- Otherwise, overall urgency is **`NORMAL`**.
