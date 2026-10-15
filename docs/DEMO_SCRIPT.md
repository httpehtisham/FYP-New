# AutoGuard AI — University Demonstration Script (Viva Walkthrough)

> **AutoGuard AI — Intelligent Vehicle Health Monitoring System**  
> *Follow this exact sequence during your FYP examination demo.*  
> *Total Demo Duration: ~5 to 7 minutes*

---

## 1. Pre-Demo Setup (Before Examiners Arrive)

1. Open **Terminal 1** and start the backend:
   ```powershell
   cd "C:\Users\Ehtisham\Desktop\FYP New"
   .\backend\venv\Scripts\Activate.ps1
   uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
   ```
2. Open **Terminal 2** and start the frontend:
   ```powershell
   cd "C:\Users\Ehtisham\Desktop\FYP New\frontend"
   npm run dev
   ```
3. Open your browser to **`http://localhost:5173`** and maximize the window.
4. Verify the top header shows **"AI API Connected"** in cyan.

---

## 2. Step-by-Step Viva Demonstration

### Step 1: Normal Driving Baseline (Duration: 1 minute)
- **What to do:**
  1. Show the main dashboard tab.
  2. Point to the top safety banner: *"SIMULATION ONLY — NOT CONNECTED TO A REAL VEHICLE"*.
  3. Point to the Global Health Status Card: Green badge showing **"NORMAL — ALL SYSTEMS OPTIMAL"**.
  4. Point to the 8 Sensor Cards: Show that Coolant is ~92°C, Oil Pressure is ~42 PSI, Battery is ~14.1V, and speed is cruising at ~72 km/h.
- **What to say:**
  > *"Respected Examiners, here is the AutoGuard AI cockpit. We are currently simulating normal highway cruising across 8 OBD-II sensor channels. Notice that both our Rule Engine and our Isolation Forest AI model report 'Nominal'. Every 2 seconds, our pure TypeScript simulator applies realistic micro-noise to mimic real road vibrations."*

---

### Step 2: Triggering Coolant Overheat & Anomaly Detection (Duration: 1.5 minutes)
- **What to do:**
  1. In the **Simulation Scenario** selector, click the button **"Coolant Overheat"**.
  2. Observe the Coolant Temp card: The needle starts rising from 92°C towards 105°C and 110°C.
  3. Point out that the Alert Feed immediately logs a new warning: *"Engine Coolant Temperature rising above 105°C"*.
  4. Point out the Global Status Card:
     - Changes from Green to Amber **"WARNING — SENSOR EXCURSION"**.
     - Isolation Forest ML status changes to Purple: **"Outlier (92%)"**.
     - Safe Drive Radius dynamically contracts from 45.0 km down to ~7.5 km!
- **What to say:**
  > *"Now I trigger a radiator failure scenario. Watch how the temperature gradually rises rather than jumping unrealistically. As it crosses 105°C, our rule engine calculates a positive rate of change (+0.15°C/second) and fires an alert. Notice that our Isolation Forest simultaneously detects the multivariate anomaly and flags it with 92% confidence."*

---

### Step 3: Safe Drive Radius Map (Duration: 1.5 minutes)
- **What to do:**
  1. Click on the navigation tab **"Safe Drive Radius Map"**.
  2. Show the interactive SVG radar: The safe perimeter circle has shrunk in real time to match the calculated distance.
  3. Click on the workshop **"AutoTech Diagnostic Hub (2.8 km)"**: It displays green as *"Within Safe Radius"*.
  4. Click on **"National Highway Auto Care (18.0 km)"**: It displays red as *"Outside Safe Radius"*.
- **What to say:**
  > *"Here is our Safe Drive Radius model. Instead of just alarming the driver, AutoGuard AI answers the driver's real question: 'Can I make it to a mechanic?' Based on our rate-of-change formula, the vehicle has approximately 7.5 kilometers of safe driving remaining. The radar shows that AutoTech Hub at 2.8 km is reachable, but National Highway Auto Care at 18 km is outside our safe zone."*

---

### Step 4: Fault Explainer & DTC Database (Duration: 1 minute)
- **What to do:**
  1. Click on the tab **"Fault Explainer & DTC"**.
  2. Point out the red top banner: *"Active Telemetry Correlation Detected — P0217 (Engine Overheating Condition)"*.
  3. Click on the **P0217** card to open the modal.
  4. Show the plain-English meaning, causes (stuck thermostat, low coolant), and the estimated repair cost in Pakistani Rupees (`₨ 3,500 – ₨ 25,000`).
  5. Close the modal. Type `"battery"` in the search bar to demonstrate instant filtering.
- **What to say:**
  > *"Traditional OBD scanners only give cryptic codes like P0217. Our Fault Explainer translates that code into plain language, explains the mechanical causes, and provides estimated local repair costs in Pakistani Rupees so drivers are not overcharged by mechanics."*

---

### Step 5: Anomaly History & CSV Export (Duration: 45 seconds)
- **What to do:**
  1. Click on the tab **"Anomaly History"**.
  2. Show the accumulated session log table.
  3. Click the filter button **"Alerts & ML Outliers"** to filter the rows.
  4. Click **"Export CSV"**: Your browser will immediately download `AutoGuard_AI_Telemetry_Session.csv`.
- **What to say:**
  > *"AutoGuard AI maintains a bounded chronological history of all telemetry ticks, rule transitions, and ML scores. With one click, the driver or researcher can export the entire session to a standard CSV file for further analysis in Excel."*

---

### Step 6: Pre-Diagnostic Printable Report (Duration: 45 seconds)
- **What to do:**
  1. Click on the tab **"Reports & PDF Snapshot"**.
  2. Show the formatted inspection document: Vehicle VIN (`SIM-AGAI-2026-PAK`), Dual Verdict, 8-channel telemetry table, and Technician Next Steps.
  3. Click **"Print / Save PDF"**: Show the browser print preview with `@media print` clean formatting. Cancel print dialog.
- **What to say:**
  > *"Finally, here is the Pre-Diagnostic Mechanic Summary. When arriving at a service station, the driver can print or email this one-page snapshot, saving inspection time and diagnostic labor fees."*

---

### Step 7: Gradual Reset Demonstration (Duration: 30 seconds)
- **What to do:**
  1. Switch back to the **Real-Time Dashboard** tab.
  2. Click **"Reset to Normal"** in the scenario selector.
  3. Show the pulsating indicator: *"Gradually Restoring Normal Telemetry (~30s)"*.
  4. Show the Alert Feed logging a green **"RECOVERED: Engine Coolant Temperature returned to normal"** event!
- **What to say:**
  > *"When the driver repairs the fault, our simulator gradually restores normal telemetry rather than snapping instantly. The rule engine detects the transition and logs an official RECOVERY event. Thank you, examiners. I am now open to your questions."*
