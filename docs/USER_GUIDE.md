# AutoGuard AI — User Guide & Driver Manual

> **AutoGuard AI — Intelligent Vehicle Health Monitoring System**  
> *A Beginner-Friendly Driver Manual for Real-Time Diagnostics & Safety*

---

## 1. Introduction: What is AutoGuard AI?
Most drivers only learn something is wrong with their car when a scary orange **"Check Engine Light"** turns on, or worse, when steam pours out of the hood on the highway.

**AutoGuard AI** acts as your digital co-pilot. It continuously monitors 8 vital engine sensor channels, predicts how far your car can safely drive before breaking down, explains trouble codes in plain English, and even gives you estimated repair costs in Pakistani Rupees (PKR).

---

## 2. Getting Started in 2 Easy Steps

To open AutoGuard AI on your computer:
1. **Start the AI Brain (Backend):**
   Open a terminal and run:
   ```powershell
   cd "C:\Users\Ehtisham\Desktop\FYP New"
   .\backend\venv\Scripts\Activate.ps1
   uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
   ```
2. **Start the Cockpit (Frontend):**
   Open a second terminal and run:
   ```powershell
   cd "C:\Users\Ehtisham\Desktop\FYP New\frontend"
   npm run dev
   ```
3. Open **`http://localhost:5173`** in your web browser.
   - You should see the top header with a cyan **"AI API Connected"** badge.

---

## 3. Understanding the 5 Modules

### 3.1 Real-Time Dashboard (Tab 1)
- **Top Safety Banner:** Reminds you that this is an educational simulation.
- **Scenario Selector:** Choose between 5 driving modes:
  - *Normal Operation:* Everything is healthy.
  - *Coolant Overheat:* Simulates radiator failure or coolant leak.
  - *Low Oil Pressure:* Simulates engine oil pump failure or oil leak.
  - *Battery Drain:* Simulates alternator charging failure.
  - *High Engine Load:* Simulates steep hill climbing or heavy towing.
- **Overall Vehicle Health Card:**
  - **Green (Normal):** Safe to drive. All systems nominal.
  - **Amber (Warning):** A sensor is climbing or dropping outside standard limits. Drive with caution.
  - **Red (Critical):** Immediate danger of catastrophic engine damage! Pull over safely.
- **8 Sensor KPI Cards:**
  - *Coolant Temp:* Normal is 80–105 °C. Over 110 °C risks blown head gasket.
  - *Oil Pressure:* Normal is 25–65 PSI. Below 20 PSI grinds metal parts together without lubrication.
  - *Engine RPM:* How fast the engine spins (600–6000 RPM).
  - *Vehicle Speed:* Road speed in km/h.
  - *Engine Load:* Percentage of engine power being demanded (0–85%).
  - *Intake Air Temp:* Temperature of fresh air entering the intake (15–50 °C).
  - *Mass Air Flow (MAF):* Weight of air entering cylinders (2–25 g/s).
  - *Battery Voltage:* Normal is 12.5–14.8V. Below 11.8V risks car stalling.
- **Alert Feed:** Shows deduplicated warnings with plain-language explanations and suggested driver actions.

### 3.2 Safe Drive Radius Map (Tab 2)
- **The Radar Display:** Shows your simulated vehicle at the center of Islamabad/Rawalpindi.
- **Dynamic Perimeter Circle:**
  - In normal driving, your radius is **~45 km**.
  - If a sensor begins overheating or losing oil, the radius **shrinks in real time** based on how fast the temperature is climbing.
  - If a critical limit is hit, the radius contracts to **0.0 km ("Immediate Stop")**.
- **Workshop Locator:** Pinpoints 5 nearby real-world automotive repair workshops (such as AutoTech Hub, Faizabad Car Clinic, Capital Motors) and tells you if they are within your safe driving radius.

### 3.3 Fault Explainer & DTC Database (Tab 3)
- **Search Bar:** Type any trouble code (e.g. `P0217`, `P0522`, `P0101`) or symptom word (e.g. `overheat`, `oil`, `battery`, `misfire`).
- **Category Filters:** Filter by Engine, Cooling, Fuel, Electrical, or Air Intake.
- **Click Any Code to Inspect:**
  - Plain-English meaning (no confusing mechanic jargon).
  - Top 3 common causes.
  - Recommended next steps.
  - **Estimated Repair Cost:** Local Pakistani market estimates (e.g., `₨ 4,000 – ₨ 60,000`).
- **Telemetry Correlation:** If any sensor is currently abnormal on the dashboard, matching codes are automatically highlighted in red at the top!

### 3.4 Anomaly History (Tab 4)
- **Session Log:** Automatically records telemetry snapshots every 2 seconds.
- **Filter Tabs:** View all snapshots, only warnings & ML anomalies, or critical alerts.
- **Export CSV Button:** Download the entire session into a Microsoft Excel-compatible `.csv` spreadsheet with one click.

### 3.5 Reports & Pre-Diagnostic Snapshot (Tab 5)
- **Mechanic Handover Sheet:** A formatted diagnostic report ready to hand to your technician.
- **Print / Save PDF:** Click the button to open your browser's print dialog and save as a clean PDF.
- **Dual Verdict:** Shows both Rule-Based status and Machine Learning anomaly scores.
- **JSON Data:** Download the raw machine-readable data snapshot.

---

## 4. Frequently Asked Questions for Drivers

**Q: If the AI detects an anomaly, does it mean my car is broken?**  
**A:** Not necessarily. An Isolation Forest machine learning anomaly means the combination of your sensors is unusual compared to normal driving (for example, high engine load while vehicle speed is very low). It is an advisory warning to pay attention. Only a confirmed "Rule CRITICAL" indicates an immediate safety violation.

**Q: Can I use this with my physical car?**  
**A:** This version is an academic prototype using simulated telemetry. Connecting to a real vehicle requires a certified Bluetooth or USB ELM327 OBD-II hardware scanner.
