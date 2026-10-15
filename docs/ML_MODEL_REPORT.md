# AutoGuard AI — Machine Learning Model Technical Report

> **Project:** AutoGuard AI — Intelligent Vehicle Health Monitoring System  
> **Model Pipeline:** Isolation Forest Unsupervised Anomaly Detection  
> **Artifacts:** `backend/models/anomaly_model.pkl`, `backend/models/model_metadata.json`  
> **Evaluation Report:** `backend/models/evaluation_report.json`

---

## 1. Problem Formulation & Justification

### 1.1 The Vehicular Diagnostic Anomaly Problem
In modern vehicle health monitoring, obtaining thousands of labeled real-world catastrophic failure logs (e.g. blown cylinder head gaskets, complete oil starvation, snapped timing chains) is virtually impossible:
- Automotive manufacturers closely guard proprietary warranty and dynamometer crash logs.
- Ethically and economically, researchers cannot intentionally destroy physical automotive engines on public roads to collect negative training labels.
- Normal driving telemetry, however, is abundant.

Consequently, vehicle health monitoring is formulated as an **unsupervised anomaly detection** problem: the system models the multivariate probability distribution of nominal driving and flags data points that deviate significantly from that distribution.

### 1.2 Algorithm Selection: Why Isolation Forest?

| Algorithm | Computational Complexity | Memory Footprint | Interpretability | Suitability for Embedded/Local Vehicle Monitoring |
| :--- | :--- | :--- | :--- | :--- |
| **Isolation Forest (Selected)** | $\mathcal{O}(n \cdot t \cdot \log \psi)$ — Linear & fast | Very small (~350 KB) | Tree-depth paths & calibrated scores | **Optimal:** Instant inference on standard CPU |
| **One-Class SVM** | $\mathcal{O}(n^2)$ to $\mathcal{O}(n^3)$ | Moderate | Hard decision boundary | Poor scaling on large streaming streams |
| **Local Outlier Factor (LOF)** | $\mathcal{O}(n^2)$ | High ($k$-NN graph) | Density ratio | Cannot easily score new unseen points without storing training data |
| **Deep Autoencoders** | Very high (GPU/Backpropagation) | Large (> 50 MB) | Reconstruction error | Overkill for 8-channel scalar telemetry; prone to overfitting |

**Isolation Forest** isolates anomalies rather than profiling normal data points. Because anomalies have distinct attribute values, they are isolated closer to the root of the random binary decision trees (shorter average path lengths).

---

## 2. Feature Schema & Dimensionality

The pipeline monitors **8 distinct sensor features** matching the standardized OBD-II parameters:

| Index | Feature Key | Sensor Name | Standard Unit | Nominal Safe Range | Critical Threshold |
| :---: | :--- | :--- | :---: | :---: | :---: |
| 0 | `coolant_temp` | Engine Coolant Temperature | °C | 80.0 – 105.0 | > 110.0 |
| 1 | `oil_pressure` | Engine Oil Pressure | PSI | 25.0 – 65.0 | < 20.0 |
| 2 | `rpm` | Engine Rotational Speed | RPM | 600 – 6,000 | > 6,500 |
| 3 | `speed` | Vehicle Road Speed | km/h | 0.0 – 180.0 | > 200.0 |
| 4 | `engine_load` | Calculated Engine Load | % | 0.0 – 85.0 | > 95.0 |
| 5 | `intake_air_temp` | Intake Air Temperature | °C | 15.0 – 50.0 | > 60.0 |
| 6 | `maf_rate` | Mass Air Flow Rate | g/s | 2.0 – 25.0 | > 30.0 |
| 7 | `battery_voltage` | Battery & Alternator Potential | V | 12.5 – 14.8 | < 11.8 |

---

## 3. Physics-Informed Synthetic Dataset Generation

To avoid trivial, non-covariant random noise, the synthetic generator (`backend/ml/dataset_generator.py`) incorporates real-world internal combustion engine physics:

1. **Gearbox Ratio Coupling:**
   $$\text{RPM} = \max\left(750, \text{Speed} \times \text{GearRatioFactor} + \mathcal{N}(0, 100)\right)$$
2. **Coupled Air Flow (MAF):** Mass air flow depends directly on cylinder displacement demand:
   $$\text{MAF} = 2.5 + \left(\frac{\text{RPM}}{1000}\right) \times 2.8 \times \left(\frac{\text{EngineLoad}}{45}\right) + \mathcal{N}(0, 0.6)$$
3. **Oil Pump Pressure:** Driven mechanically by the crankshaft:
   $$\text{OilPressure} = 26.0 + \left(\frac{\text{RPM}}{5000}\right) \times 28.0 + \mathcal{N}(0, 1.5)$$
4. **Thermostat Regulation:** Coolant temperature stays regulated around $89^\circ\text{C}$ with minor load variations:
   $$\text{CoolantTemp} = 89.0 + \left(\frac{\text{EngineLoad}}{100}\right) \times 6.0 + \mathcal{N}(0, 1.5)$$

### Dataset Partitioning
- **Training Set:** 4,000 samples of pure nominal driving telemetry.
- **Evaluation Hold-out Set:** 1,000 independently generated samples with ground truth labels:
  - 800 Nominal driving samples (Label: `0`)
  - 200 Injected anomalous samples (Label: `1`) spanning:
    - Coolant Overheat ($T > 108^\circ\text{C}$)
    - Low Oil Pressure ($P < 22\text{ PSI}$)
    - Battery Drain ($V < 11.9\text{ V}$)
    - Severe Engine Load ($L > 92\%$)
    - Multi-fault Cascading Excursions

---

## 4. Hyperparameter Tuning & Threshold Calibration

### 4.1 Model Hyperparameters
- `n_estimators`: `150` (150 random isolation trees)
- `max_samples`: `'auto'` ($\min(256, n)$)
- `contamination`: `0.08` (prior belief that ~8% of driving sessions exhibit anomalous anomalies)
- `bootstrap`: `False`
- `random_state`: `42` (ensuring 100% deterministic reproducibility)

### 4.2 Calibrated Threshold Optimization
The raw `decision_function(X)` in scikit-learn assigns negative values to anomalies and positive values to nominal points around `0.0`.
Using an independent validation set, we evaluated F1-scores across threshold sweeps from $-0.05$ to $+0.05$:
- **Default zero threshold ($0.000$):** High recall (88%), but elevated false positives (14%).
- **Calibrated threshold ($-0.0050$):** Optimal tradeoff:
  $$\text{F1-Score} = 0.7594 \quad | \quad \text{Precision} = 71.88\% \quad | \quad \text{Recall} = 80.50\% \quad | \quad \text{FPR} = 7.88\%$$

---

## 5. Quantitative Evaluation Results (1,000 Hold-out Test Samples)

### 5.1 Confusion Matrix

```
                        Actual Normal (800)     Actual Anomaly (200)
Predicted Normal (776)       737 (TN)                 39 (FN)
Predicted Anomaly (224)       63 (FP)                161 (TP)
```

- **True Negatives (TN):** 737 / 800 normal cases correctly classified.
- **False Positives (FP):** 63 / 800 normal cases flagged as outliers ($\text{FPR} = 7.88\%$).
- **False Negatives (FN):** 39 / 200 anomalies missed by Isolation Forest.
- **True Positives (TP):** 161 / 200 anomalies successfully identified ($\text{Recall} = 80.50\%$).

### 5.2 Per-Category Failure Analysis

| Fault Category | Anomaly Samples | Detected (TP) | Category Recall | Technical Explanation |
| :--- | :---: | :---: | :---: | :--- |
| **High Engine Load** | 40 | 40 | **100.0%** | Distorts multiple dimensions simultaneously (Load + MAF + Temp). Trees isolate immediately. |
| **Multi-Fault Cascading** | 40 | 40 | **100.0%** | Extreme multi-dimensional drift. Distance from nominal manifold is very large. |
| **Coolant Overheat** | 40 | 38 | **95.0%** | Strong thermal deviation isolated in early splits. |
| **Low Oil Pressure** | 40 | 28 | **70.0%** | Oil pump pressure is coupled to RPM. When engine is idling at 800 RPM, low oil pressure looks closer to nominal idle pressure. |
| **Battery Drain** | 40 | 15 | **37.5%** | **Key Viva Finding:** Voltage drop is often an isolated 1-dimensional sag while mechanical engine variables (RPM, Temp, Speed) remain completely normal. Multidimensional trees isolate 1-D changes less aggressively. |

> **Crucial Viva Defense Takeaway:**  
> The 37.5% recall on isolated battery drain demonstrates **why machine learning alone is insufficient for automotive safety**. While the Isolation Forest detected 37.5% of voltage sags, our **deterministic Rule Engine detects 100% of voltage drops** below 11.8V instantly. The two systems complement each other perfectly.

---

## 6. Real-Time Normalized Anomaly Confidence Formula

To present an intuitive percentage (0% to 100%) to non-technical drivers rather than an abstract negative float:
- Let $s$ be the raw `decision_function(X)` score.
- Let $\theta = -0.0050$ be the calibrated decision threshold.

**If $s < \theta$ (Anomaly Detected):**
$$\text{Distance} = \theta - s$$
$$\text{Confidence (\%)} = \min\left(98.5\%, 52.0\% + \frac{\text{Distance}}{0.15} \times 44.0\%\right)$$

**If $s \ge \theta$ (Nominal State):**
$$\text{Distance} = s - \theta$$
$$\text{Confidence (\%)} = \max\left(2.5\%, \min\left(48.0\%, 48.0\% - \frac{\text{Distance}}{0.15} \times 35.0\%\right)\right)$$

This maps anomaly certainty smoothly between 0% (high certainty nominal) and 98.5% (extreme multivariate outlier).
