# AutoGuard AI — University FYP Defense & Viva Preparation Guide

> **Degree:** Bachelor of Science in Software Engineering (BS SE)  
> **Project Title:** AutoGuard AI — Intelligent Vehicle Health Monitoring System  
> **Student:** Ehtisham  
> **Supervisor:** Dr. Zohaib  
> **Defense Date:** 2026

---

## 1. The 60-Second Elevator Pitch

> *"Respected Examiners, modern cars produce continuous telemetry across internal computer networks, yet drivers only receive a binary 'Check Engine' light when catastrophic damage may have already occurred. AutoGuard AI solves this with a hybrid diagnostic architecture: a pure TypeScript rule engine for deterministic safety limits, coupled with an unsupervised Isolation Forest machine learning pipeline that detects subtle multivariate anomalies before any single threshold is breached. AutoGuard AI also introduces an experimental Safe Drive Radius model that projects how many kilometers a vehicle can safely travel to reach nearby repair workshops, along with plain-language explanations and Pakistani Rupee repair estimates. All 33 automated tests pass across frontend and backend, and the system runs local-first without requiring expensive cloud dependencies."*

---

## 2. Core Concepts You Must Know Confidently

### 2.1 Why a "Hybrid" Architecture? Why not just Machine Learning?
- **Examiner Question:** *"Why did you use both a Rule Engine and Machine Learning? Isn't AI supposed to replace hardcoded rules?"*
- **Your Model Answer:**  
  *"In mission-critical automotive safety, machine learning alone is dangerous. An unsupervised ML model looks for multidimensional outliers. If battery voltage drops from 14V to 11.5V while the car is idling, that is a single-variable drop. Our Isolation Forest only achieved a 37.5% recall on isolated battery drain because 7 of the 8 variables still looked nominal. However, our deterministic Rule Engine catches that drop with 100% certainty. Conversely, if engine load, intake air temperature, and MAF are all slightly elevated together, no single sensor has crossed a hard threshold. The rule engine says NORMAL, but the Isolation Forest immediately catches the multi-dimensional strain with 100% recall. Combining them gives us deterministic safety guarantees plus predictive anomaly detection."*

### 2.2 How Does Isolation Forest Work?
- **Examiner Question:** *"Explain how Isolation Forest works mathematically."*
- **Your Model Answer:**  
  *"Traditional anomaly detection methods try to profile normal points (like clustering or density estimation), which is computationally expensive. Isolation Forest does the opposite: it isolates anomalies. It builds an ensemble of completely random binary decision trees (we use 150 trees). At each node, it randomly selects a feature and randomly selects a split value between that feature's minimum and maximum. Because anomalies are few and have extreme or unusual attribute combinations, they require far fewer random splits to isolate and end up with shorter average path lengths $h(x)$ from the root. Normal points, being clustered together, require many splits and have long path lengths. The anomaly score is normalized between 0 and 1 using the average path length of unsuccessful searches in a Binary Search Tree $c(n)$."*

### 2.3 What is the Decision Threshold and How Was it Calibrated?
- **Examiner Question:** *"How did you decide whether a sample is an anomaly?"*
- **Your Model Answer:**  
  *"The scikit-learn `decision_function(X)` returns negative values for outliers and positive values for inliers around 0.0. In our testing, the default 0.0 threshold had an elevated false positive rate of 14%. We ran an independent validation sweep and calibrated our decision threshold to $-0.0050$. At this calibrated threshold on 1,000 hold-out test samples, we achieved an optimal F1-score of 75.94%, with 80.50% recall and a suppressed false positive rate of only 7.88%."*

### 2.4 How is Safe Drive Radius Calculated?
- **Examiner Question:** *"How does Safe Drive Radius work? Is it an AI model?"*
- **Your Model Answer:**  
  *"No, Safe Drive Radius is a physics-based rate-of-change projection, not a black-box model. We look at the sliding history window of the sensor that is currently worsening. For example, if coolant temperature is at 98°C and rising at 0.15°C per second toward the critical 110°C threshold:
  $$\text{Seconds to Critical} = \frac{110 - 98}{0.15} \times 0.70 \text{ (Safety Factor)} = 56 \text{ seconds}$$
  Then, using the vehicle's road speed (e.g. 60 km/h), we project the distance:
  $$\text{Distance} = \frac{60 \text{ km/h}}{3600 \text{ s}} \times 56 \text{ s} \approx 0.93 \text{ km}$$
  If any sensor enters a CRITICAL state, the radius is immediately overridden to 0.0 km with a prominent 'Immediate Stop Required' advisory. We explicitly label this as an experimental estimation to ensure driver transparency."*

---

## 3. Likely Tough Examiner Questions & Bulletproof Answers

### Q1: "Why did you use synthetic data instead of a real vehicle dataset?"
- **Answer:**  
  *"In automotive diagnostic research, recording real-world catastrophic failure data (like overheating an engine until the head gasket cracks or driving with zero oil pressure) destroys expensive physical engines and is dangerous on public roads. Therefore, we developed a physics-informed synthetic generator that models genuine engine dynamics—like RPM coupling with vehicle speed through gear ratios, and Mass Air Flow coupling with Engine Load. Furthermore, we explicitly document this limitation in our thesis and on the dashboard banner."*

### Q2: "Why is there no SQL database or user authentication?"
- **Answer:**  
  *"This architectural decision was explicitly approved in our SRS v1.1 and Project Charter. AutoGuard AI is designed as an in-cockpit, real-time vehicular telemetry monitor. Requiring a driver to enter a password and login while on the road creates dangerous friction. Furthermore, avoiding a heavy SQL database keeps the application lightweight, local-first, privacy-preserving, and free of cloud hosting costs. Session history is maintained in memory and can be exported as standard CSV or printed as PDF."*

### Q3: "What happens if the Python backend crashes?"
- **Answer:**  
  *"Our frontend incorporates defensive fault tolerance. The `useBackendDiagnostics` React hook monitors the `/api/v1/health` endpoint. If the backend goes offline, the dashboard automatically transitions to an 'AI Service Offline — Local Rule Engine Active' state. The UI does not freeze or crash; it continues evaluating all 8 sensor channels and triggering alerts using the client-side pure TypeScript rule engine."*

### Q4: "Why did you use React 19 and FastAPI instead of a monolithic framework like Django?"
- **Answer:**  
  *"FastAPI provides high-performance asynchronous HTTP handling, automated OpenAPI documentation, and native Pydantic schema validation, which is ideal for streaming numeric sensor frames. React 19 with Vite provides sub-second hot reloading, strict TypeScript type checking, and an ultra-responsive 60fps automotive dashboard UI. Decoupling them allows the frontend to run independently on embedded in-car head units while the Python ML service runs as a background daemon."*

---

## 4. Key Metrics Cheat Sheet

Memorize these numbers for your defense:

- **Sensors Monitored:** 8 channels
- **Simulation Scenarios:** 5 (Normal, Coolant Overheat, Low Oil Pressure, Battery Drain, High Engine Load)
- **ML Algorithm:** Isolation Forest (`n_estimators=150`, `contamination=0.08`, `random_state=42`)
- **ML Precision:** `71.88%`
- **ML Recall:** `80.50%`
- **ML F1-Score:** `75.94%`
- **False Positive Rate:** `7.88%`
- **DTC Catalogue:** 55+ standard OBD-II codes with PKR repair costs
- **Automated Tests:** 33 tests (21 Vitest frontend + 12 Pytest backend, 100% passing)
- **Vite Build Time:** ~2.4 seconds
