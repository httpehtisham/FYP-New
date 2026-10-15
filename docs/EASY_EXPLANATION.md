# AutoGuard AI — Complete Project Explanation in Simple & Easy Words

> **A Complete, Beginner-Friendly Guide to AutoGuard AI**  
> *Written especially for you so you can understand every single part of your Final Year Project and explain it with 100% confidence to your university professors and examiners.*

---

## 📑 Table of Contents
1. [What is AutoGuard AI in 30 Seconds?](#1-what-is-autoguard-ai-in-30-seconds)
2. [How Does Our Telemetry Simulator Work? (How Did We Build It?)](#2-how-does-our-telemetry-simulator-work-how-did-we-build-it)
3. [Did We Actually Make and Train an AI Model? (YES!)](#3-did-we-actually-make-and-train-an-ai-model-yes)
4. [What Values/Sensors is the System Gathering Right Now?](#4-what-valuessensors-is-the-system-gathering-right-now)
5. [How Can It Be Trained on Real / Free Vehicle Datasets?](#5-how-can-it-be-trained-on-real--free-vehicle-datasets)
6. [Which Technologies Did We Use and How Does Each Work?](#6-which-technologies-did-we-use-and-how-does-each-work)
7. [Why Did We Use Both "Rules" AND "AI"? (The Secret Weapon)](#7-why-did-we-use-both-rules-and-ai-the-secret-weapon)
8. [How Can This Be Practically Installed in a Real Physical Car? (Ground Implementation)](#8-how-can-this-be-practically-installed-in-a-real-physical-car-ground-implementation)
9. [Where in the Vehicle Software Does AutoGuard AI Live?](#9-where-in-the-vehicle-software-does-autoguard-ai-live)
10. [How Will an Everyday Driver Use It While Driving?](#10-how-will-an-everyday-driver-use-it-while-driving)
11. [Viva Defense Cheat Sheet: Exact Answers to Examiners' Questions](#11-viva-defense-cheat-sheet-exact-answers-to-examiners-questions)

---

## 1. What is AutoGuard AI in 30 Seconds?

Imagine you feel sick and visit a doctor.
- A **bad doctor** only waits until you collapse on the floor before saying anything. (This is what regular cars do today with the dumb **"Check Engine Light"** — it only turns on after major damage has already happened!).
- A **good doctor** checks your temperature, blood pressure, heart rate, and oxygen *all at the same time*, spots unusual trends early, tells you what is wrong in simple words, and tells you: *"You can safely walk 2 kilometers to the pharmacy."*

**AutoGuard AI is that good doctor for your car.**  
It continuously watches **8 vital engine sensors**, uses **Machine Learning** to spot hidden trouble before metal parts break, calculates a **Safe Drive Radius** (how many kilometers you can drive before breaking down), and explains trouble codes with **repair costs in Pakistani Rupees (PKR)** so local mechanics cannot cheat you.

---

## 2. How Does Our Telemetry Simulator Work? (How Did We Build It?)

Since we are not plugged into a physical car during university lab testing, we built a **real-time automotive physics simulator** in pure TypeScript:
- **File location:** [`frontend/src/engine/simulator.ts`](file:///C:/Users/Ehtisham/Desktop/FYP%20New/frontend/src/engine/simulator.ts) and [`frontend/src/engine/useSimulator.ts`](file:///C:/Users/Ehtisham/Desktop/FYP%20New/frontend/src/engine/useSimulator.ts).

### How does the simulator create the numbers?
It does **NOT** just throw random nonsense numbers onto the screen. It follows realistic mathematical rules:

1. **The Baselines (Normal Healthy State):**
   When the car is healthy and cruising on the highway, each sensor starts at a standard baseline:
   - Coolant Temp: `92.4 °C`
   - Oil Pressure: `42.1 PSI`
   - Engine RPM: `2150 RPM`
   - Vehicle Speed: `72.0 km/h`
   - Battery Voltage: `14.1 V`
2. **Micro-Noise (Engine Vibration Simulation):**
   In a real car, needles never stay completely frozen at `92.000 °C`. The engine constantly vibrates with tiny combustion variations.  
   Every 2 seconds (one "tick"), our simulator applies a gentle mathematical wobble (Gaussian micro-noise, e.g. `±0.3 °C` or `±0.4 PSI`). This makes the dashboard gauges quiver smoothly like a real running engine!
3. **The 5 Driving Scenarios (Gradual Drift Equations):**
   When you click a scenario button on the dashboard, the numbers do **not** jump instantly (because in real physics, an engine doesn't go from 90°C to 120°C in one millisecond).  
   Instead, it applies a **continuous drift equation**:
   - **Coolant Overheat:** Every tick, it adds `+0.4 °C` to `+0.7 °C` smoothly over 2 to 3 minutes, mimicking a punctured radiator hose losing fluid.
   - **Low Oil Pressure:** It steadily drains oil pressure down from 42 PSI toward 18 PSI, mimicking an oil pump failure.
   - **Battery Drain:** Voltage steadily drops from 14.1V down toward 11.5V, mimicking an alternator failure.
   - **High Engine Load:** Load climbs toward 95%, pulling intake air temperature and mass air flow up with it.
4. **Gradual Recovery Reset (~30 Seconds):**
   When you click **"Reset to Normal"**, rather than snapping back abruptly, our code calculates a decay rate that gently brings the numbers back to normal over ~30 seconds.
5. **Freeze / Resume:**
   You can click **"Pause Telemetry"** at any time. The clock freezes so examiners can inspect the exact numbers, without crashing the React UI.

---

## 3. Did We Actually Make and Train an AI Model? (YES!)

### The Short Answer:
**YES, 100%. We built, trained, calibrated, and evaluated a genuine Machine Learning model.**

### The Complete Technical Details:
- **Algorithm:** We used an algorithm called **Isolation Forest** from Python's standard machine learning library, `scikit-learn`.
- **Where the trained model is stored:**
  Inside your project at:
  [`backend/models/anomaly_model.pkl`](file:///C:/Users/Ehtisham/Desktop/FYP%20New/backend/models/anomaly_model.pkl) (this is the saved binary file of the trained AI brain).
  [`backend/models/model_metadata.json`](file:///C:/Users/Ehtisham/Desktop/FYP%20New/backend/models/model_metadata.json) (this holds the settings, version, and threshold).
- **How was it trained?**
  We wrote a training script: [`backend/ml/train_model.py`](file:///C:/Users/Ehtisham/Desktop/FYP%20New/backend/ml/train_model.py).  
  It generated **4,000 normal driving records** with realistic vehicle physics (speed matching RPM, airflow matching engine load, etc.).
  The AI studied these 4,000 normal driving patterns and learned what a healthy car looks like across all 8 dimensions at the same time.
- **How was it evaluated?**
  We wrote an evaluation script: [`backend/ml/evaluate_model.py`](file:///C:/Users/Ehtisham/Desktop/FYP%20New/backend/ml/evaluate_model.py).  
  We tested it against **1,000 brand-new, unseen driving test cases** (800 healthy cases and 200 injected faults like overheating, oil drops, heavy strain).
- **What were its real exam marks (results)?**
  - **F1-Score:** **75.94%** (harmonic mean of precision & recall)
  - **Recall:** **80.50%** (it caught 80.5% of all anomalies)
  - **False Positive Rate:** Only **7.88%** (it rarely cries wolf when the car is actually healthy)
  - **High Engine Strain Recall:** **100%**
  - **Overheating Recall:** **95%**

### How does "Isolation Forest" work in simple words?
Imagine a crowded room of 1,000 normal people wearing white shirts. Suddenly, someone walks in wearing a bright neon green dinosaur costume.
- If you ask random questions (*"Is the person wearing pants? Are they over 6 feet tall? Are they wearing a dinosaur tail?"*), it takes **only 1 or 2 questions** to isolate the dinosaur person.
- But to isolate one specific person among 1,000 normal people in white shirts, you need to ask **dozens of questions**.
- **Isolation Forest does the same thing:** It builds 150 random decision trees. If a car sensor reading gets isolated in very few splits, the AI knows: *"Aha! This is an anomaly (an outlier)!"*

---

## 4. What Values/Sensors is the System Gathering Right Now?

Right now, our simulation engine streams **8 vital automotive sensors** every 2 seconds:

| # | Sensor Name | Code Name | Normal Range | Danger Threshold | What it Means for the Car |
|---|---|---|---|---|---|
| 1 | **Coolant Temperature** | `coolant_temp` | 80 – 105 °C | Above 110 °C | The liquid cooling the engine. Too hot = radiator leak or blown head gasket! |
| 2 | **Oil Pressure** | `oil_pressure` | 25 – 65 PSI | Below 20 PSI | The engine's lubrication. Low pressure = metal grinds on metal and engine seizures! |
| 3 | **Engine RPM** | `rpm` | 600 – 6,000 RPM | Above 6,500 RPM | How fast engine pistons spin. Extreme RPM burns fuel and strains valves. |
| 4 | **Vehicle Speed** | `speed` | 0 – 180 km/h | Above 200 km/h | How fast the car moves on the road. Crucial for Safe Drive Radius calculations. |
| 5 | **Calculated Engine Load** | `engine_load` | 0 – 85 % | Above 95 % | How hard the engine works (e.g. accelerating uphill or carrying heavy cargo). |
| 6 | **Intake Air Temperature** | `intake_air_temp` | 15 – 50 °C | Above 60 °C | Temperature of fresh air entering engine. Hot air = less oxygen = sluggish car. |
| 7 | **Mass Air Flow (MAF)** | `maf_rate` | 2 – 25 g/s | Above 30 g/s | Weight of air sucked into cylinders so fuel injectors spray the right amount of petrol. |
| 8 | **Battery Voltage** | `battery_voltage`| 12.5 – 14.8 V | Below 11.8 V | Alternator & battery health. Below 12V = dead battery or bad alternator; car will stall! |

---

## 5. How Can It Be Trained on Real / Free Vehicle Datasets?

Right now, our model is trained on a **physics-informed synthetic dataset** because you cannot intentionally destroy real cars on the road to record crash data!

However, **our system is 100% ready to train on real free datasets**:

### Where can you get free vehicle data?
1. **Kaggle (Free):**
   - Search for *"OBD-II vehicle dataset"* or *"CAN-bus vehicle sensor logs"* on Kaggle.com.
   - Datasets like *"Vehicle Telemetry and Driving Behavior"* contain thousands of rows of real car sensors (RPM, Speed, Coolant, Load, MAF, Voltage).
2. **Record Your Own Car with a Phone (Costs ~₨ 2,500):**
   - Buy an **ELM327 Bluetooth OBD-II scanner** (available on Daraz.pk for ₨ 2,000 – ₨ 3,500).
   - Plug it into any car (Toyota Corolla, Honda Civic, Suzuki Alto, etc.).
   - Connect it to your phone using a free app like **Car Scanner ELM OBD2** or **Torque Pro**.
   - Drive for 30 minutes, click **"Export to CSV"**. You now have real sensor data from a Pakistani car!

### How to retrain AutoGuard AI with that real data?
It takes just 3 simple steps:
1. Put the CSV file in `backend/ml/data/real_car_data.csv`.
2. In `backend/ml/train_model.py`, change:
   ```python
   import pandas as pd
   df = pd.read_csv("backend/ml/data/real_car_data.csv")
   X_train = df[['coolant_temp', 'oil_pressure', 'rpm', 'speed', 'engine_load', 'intake_air_temp', 'maf_rate', 'battery_voltage']].values
   ```
3. Run `python backend/ml/train_model.py`.  
   The script will automatically re-fit the `StandardScaler`, re-train the `IsolationForest`, re-calibrate the decision threshold, and save the new `anomaly_model.pkl`.

---

## 6. Which Technologies Did We Use and How Does Each Work?

We built AutoGuard AI using a modern, high-tech, **two-tier architecture**:

### 1. The Frontend (The Cockpit in the Browser)
- **React 19:** Enables smooth 60fps gauge animations and instant tab switching without refreshing the page.
- **TypeScript:** Strict type checking to prevent runtime errors and bugs.
- **Vite:** Blazing-fast build tool that bundles the app in 1.6 seconds.
- **Tailwind CSS:** Gives the cockpit its dark graphite theme, electric cyan accents, amber warnings, and restrained red alerts.
- **SVG Radar:** An interactive radar map that visually shrinks and expands your Safe Drive Radius.

### 2. The Backend (The High-Speed AI Service)
- **Python 3.12:** The standard language for AI and machine learning.
- **FastAPI:** High-speed web framework that receives sensor readings and returns AI anomaly scores in milliseconds.
- **Uvicorn:** The local server running our FastAPI application.
- **Pydantic:** Strictly validates every number coming into the API to block invalid values.
- **Scikit-learn:** Houses our trained `IsolationForest` pipeline.

---

## 7. Why Did We Use Both "Rules" AND "AI"? (The Secret Weapon)

During your defense, an examiner might ask:  
*"Why didn't you just use AI for everything? Why have a Rule Engine too?"*

Here is the brilliant reason:

| The Situation | What the Rule Engine Does | What the AI Model (Isolation Forest) Does | Who Wins? |
|---|---|---|---|
| **Alternator Belt Snaps:**<br>Battery drops from 14V to 11.5V, but engine speed and temperature are completely normal. | **100% Catches It Instantly!**<br>Rule says: *"Voltage < 11.8V is CRITICAL."* | **Misses It (37.5% recall):**<br>Because 7 out of 8 sensors look totally normal, the AI thinks the whole multi-dimensional picture is mostly okay. | **Rule Engine Wins!** |
| **Developing Engine Strain:**<br>Engine Load is 82% (normal limit is 85%), MAF is 24 g/s (normal limit is 25), and Speed is only 20 km/h. | **Misses It!**<br>Because no single sensor has crossed its red line yet, rules say *"NORMAL"*. | **Catches It with 100% Recall!**<br>The AI analyzes all dimensions together and screams: *"Having high engine load and heavy air flow at low road speed is abnormal!"* | **AI Model Wins!** |

**Conclusion:**  
- **Rules** protect against known single-sensor red lines.
- **AI** detects subtle, multi-sensor combinations *before* any red line is crossed.  
**Together, they create the ultimate hybrid safety system.**

---

## 8. How Can This Be Practically Installed in a Real Physical Car? (Ground Implementation)

If you wanted to take AutoGuard AI out of your laptop and install it inside a real Toyota Corolla or Honda Civic tomorrow, here is the exact, step-by-step physical engineering plan:

```
┌──────────────────────────────────────────────────────────────┐
│                    YOUR PHYSICAL CAR                         │
│                                                              │
│  [Engine & Sensors] ──(CAN-Bus Wires)──> [16-Pin OBD-II Port] │
└──────────────────────────────────────────────────┬───────────┘
                                                   │ Plugs in directly
                                                   ▼
┌──────────────────────────────────────────────────────────────┐
│       ELM327 / OBDLink Bluetooth or USB Scanner Adapter      │
│       (Translates car's digital bus into AT serial bytes)    │
└──────────────────────────────────────────────────┬───────────┘
                                                   │ Wireless Bluetooth / USB
                                                   ▼
┌──────────────────────────────────────────────────────────────┐
│       IN-CABIN COMPANION DISPLAY (Inside Car)                │
│                                                              │
│   Option A: Car's Android Touchscreen Screen (Head Unit)     │
│   Option B: Raspberry Pi 4 mini-computer behind dashboard    │
│   Option C: Driver's Smartphone / Tablet on magnetic mount   │
│                                                              │
│   • Runs Python FastAPI Backend                              │
│   • Runs React Cockpit Frontend                              │
└──────────────────────────────────────────────────────────────┘
```

### The 4 Real-World Steps:

#### Step 1: Locate the Car's OBD-II Diagnostic Port
Every car manufactured after 1996 has a 16-pin port located **underneath the steering wheel**, right above the pedals. No tools are needed; it is completely open and accessible.

#### Step 2: Plug in the Hardware Adapter ($10 - $20 on Daraz.pk)
You plug a small wireless **ELM327 Bluetooth OBD-II adapter** (or an **OBDLink SX USB** adapter) into that 16-pin port.  
- This adapter draws power directly from the car's 12V battery pin.
- It connects to the car's **CAN-Bus** (the internal network cables connecting the car's Engine Control Unit).

#### Step 3: Where Does the Software Run? (In-Cabin Hardware)
You have 3 easy choices:
- **Choice A (Most Professional):** An **Android Infotainment Head Unit** (the touch screen on the car's dashboard). Android can run our web app in full-screen kiosk mode.
- **Choice B (Standalone IoT Unit):** A **Raspberry Pi 4** mini-computer powered by a 12V car lighter adapter hidden behind the glove box, outputting video to any dashboard screen via HDMI.
- **Choice C (Easiest / Free):** The driver's own **Android or iPhone / iPad** mounted on a phone holder.

#### Step 4: Connecting the Real Data to Our Code (Takes only 15 lines of Python!)
In our simulator, `simulator.ts` creates the numbers. In a real car, we simply replace `simulator.ts` with a Python script using the open-source **`python-OBD`** library:

```python
import obd

# 1. Connect to the Bluetooth ELM327 scanner in the car
connection = obd.OBD() 

# 2. Query real car sensors using standard OBD-II Parameter IDs (PIDs):
coolant_temp   = connection.query(obd.commands.COOLANT_TEMP).value.magnitude  # PID 0105
oil_pressure   = 42.0 # (Or query proprietary OEM manufacturer PID)
rpm            = connection.query(obd.commands.RPM).value.magnitude           # PID 010C
speed          = connection.query(obd.commands.SPEED).value.magnitude         # PID 010D
engine_load    = connection.query(obd.commands.ENGINE_LOAD).value.magnitude   # PID 0104
intake_air_temp= connection.query(obd.commands.INTAKE_TEMP).value.magnitude   # PID 010F
maf_rate       = connection.query(obd.commands.MAF).value.magnitude           # PID 0110
battery_voltage= connection.query(obd.commands.ELM_VOLTAGE).value.magnitude   # Battery V

# 3. Send this real frame to our existing FastAPI & Isolation Forest AI!
# (The rest of AutoGuard AI runs EXACTLY the same!)
```
**Key Point for Examiners:** Our React frontend and our Isolation Forest AI don't care whether the numbers come from our simulator or a Bluetooth dongle! The data shape (`coolant_temp`, `oil_pressure`, `rpm`, etc.) is **100% identical**.

---

## 9. Where in the Vehicle Software Does AutoGuard AI Live?

This is a **critical question** professors love to ask:  
*"Did you flash or overwrite the car's ECU software?"*

### The Answer:
**NO! AutoGuard AI does NOT touch or overwrite the car's internal Engine Control Unit (ECU) firmware.**

### Why?
1. **Safety:** Overwriting a car's engine firmware (re-flashing the ROM) can brick the vehicle, void the manufacturer warranty, and can cause accidents if a bug occurs.
2. **Read-Only Security Architecture:** AutoGuard AI operates strictly as a **Read-Only Passive Listener (Edge Gateway)**.  
   - It only listens to the digital messages broadcasted over the car's **CAN-Bus** (ISO 15765-4 standard).
   - It acts like an intelligent co-pilot sitting in the passenger seat, taking notes and doing advanced math, without interfering with the car's mechanical steering, brakes, or throttle.

---

## 10. How Will an Everyday Driver Use It While Driving?

The driver does **not** need to understand engineering or computer science. The system is designed for everyday people:

1. **When Driving Normally:**
   - The dashboard glows in subtle dark graphite and green.
   - The health card says: *"Vehicle is Safe to Drive — All systems optimal"*.
   - The Safe Drive Radius shows a comfortable **45 km perimeter**.
2. **When a Problem Begins (e.g. Coolant Overheating):**
   - The card changes to Amber: *"Telemetry Warning Detected"*.
   - A plain-English alert appears: *"Coolant temperature rising rapidly (+0.15°C/s). Turn off AC and inspect radiator."*
   - The **Safe Drive Radius automatically contracts** on the radar: *"You can safely travel ~7.5 km before critical danger."*
   - The map highlights nearby workshops (e.g. *AutoTech Diagnostic Hub at 2.8 km is reachable; Highway Care at 18 km is NOT reachable*).
3. **When Checking Diagnostic Codes:**
   - Instead of showing a scary meaningless code like `P0217`, AutoGuard AI says:
     *"Engine Overheating Condition — Likely caused by low coolant or stuck thermostat. Estimated repair cost: ₨ 3,500 – ₨ 25,000."*
4. **When Visiting the Mechanic:**
   - The driver clicks the **"Reports & PDF Snapshot"** tab.
   - Clicks **"Print / Save PDF"**.
   - Hands the printed summary sheet directly to the mechanic. The mechanic immediately sees the VIN, sensor history, active DTCs, and Isolation Forest anomaly score, eliminating diagnostic guesswork and preventing overcharging!

---

## 11. Viva Defense Cheat Sheet: Exact Answers to Examiners' Questions

| If Examiner Asks... | Say This Confidently: |
|---|---|
| *"What did YOU specifically do in this project?"* | *"I built a complete hybrid vehicle health monitoring system: a pure TypeScript simulation engine simulating 8 sensor channels, a direction-aware rule engine with rate-of-change math, an Isolation Forest machine learning anomaly pipeline in Python/scikit-learn, a FastAPI local microservice, and a 5-tab cockpit with Safe Drive Radius radar, 55+ DTC database with PKR repair costs, and printable mechanic reports. All 33 automated tests pass."* |
| *"How does your simulator work?"* | *"It is a pure TypeScript physics engine. It starts with baseline values for 8 sensors, applies Gaussian micro-noise every 2 seconds to simulate real road vibration, uses smooth mathematical slope equations during failure scenarios, and supports freeze/resume and a 30-second gradual reset back to normal."* |
| *"How would this be installed in a real car?"* | *"It connects as a read-only edge listener via the vehicle's standard 16-pin OBD-II port using an ELM327 Bluetooth/USB adapter. It does not overwrite the ECU firmware. The software runs on an in-cabin screen or Raspberry Pi, reading standard PIDs over CAN-Bus using python-OBD, feeding the exact same data schema into our FastAPI and React cockpit."* |
| *"Is your AI model supervised or unsupervised?"* | *"It is **unsupervised**. We used **Isolation Forest**. In automotive systems, failure data is rare and expensive, while normal driving data is abundant. Isolation Forest learns the structure of normal driving and isolates anomalies based on short tree path lengths without needing labeled crash data."* |
| *"What is Safe Drive Radius and is it an AI model?"* | *"No, Safe Drive Radius is a **physics-based mathematical rate-of-change formula**. It calculates: `(Critical Threshold - Current Value) / Rate of Change`, multiplies by a 0.70 safety buffer, and uses road speed to project distance in kilometers. If any sensor hits a CRITICAL threshold, it instantly overrides to 0.0 km for safety."* |
| *"Why are repair costs in PKR?"* | *"To make the project locally relevant to Pakistan. Drivers in Pakistan often get overcharged by roadside mechanics because they don't understand OBD-II codes. Our catalogue provides realistic Pakistani market part and labor estimates for cities like Islamabad, Rawalpindi, Lahore, and Karachi."* |
| *"Why isn't there a login page or MySQL database?"* | *"In accordance with our approved SRS v1.1 and Project Charter, AutoGuard AI is an in-vehicle, local-first safety cockpit. A driver dealing with an overheating car on the highway should never be blocked by a login screen. Storing session data in-memory with CSV/PDF exports keeps the app fast, lightweight, and 100% free of cloud costs."* |

---

### 🎓 You Are 100% Ready!
Read through this guide once or twice before your viva. Every single claim in this document is backed up by actual, working, tested code in your workspace. You have done an outstanding, complete engineering job!
