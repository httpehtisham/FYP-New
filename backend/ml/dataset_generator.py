"""
AutoGuard AI - Synthetic Telemetry Dataset Generator

Generates realistic multivariate automotive sensor datasets for training and 
evaluating an unsupervised Isolation Forest anomaly detection model.

Features strictly match the centralized frontend schema:
1. coolant_temp (°C)
2. oil_pressure (PSI)
3. rpm (RPM)
4. speed (km/h)
5. engine_load (%)
6. intake_air_temp (°C)
7. maf_rate (g/s)
8. battery_voltage (V)

Academic Transparency Note:
This synthetic data simulates physics-informed normal and abnormal driving dynamics 
to validate the machine learning pipeline and scoring algorithm. It does not 
claim to replace real-world automotive test-track empirical data.
"""

import numpy as np
from typing import Tuple, Dict, Any

FEATURE_NAMES = [
    "coolant_temp",     # °C
    "oil_pressure",     # PSI
    "rpm",              # RPM
    "speed",            # km/h
    "engine_load",      # %
    "intake_air_temp",  # °C
    "maf_rate",         # g/s
    "battery_voltage",  # V
]

FEATURE_UNITS = {
    "coolant_temp": "°C",
    "oil_pressure": "PSI",
    "rpm": "RPM",
    "speed": "km/h",
    "engine_load": "%",
    "intake_air_temp": "°C",
    "maf_rate": "g/s",
    "battery_voltage": "V",
}

def generate_normal_driving_data(n_samples: int = 3000, seed: int = 42) -> np.ndarray:
    """
    Generates synthetic normal driving data with realistic feature covariance:
    - City cruising, stop-and-go, highway speed.
    - RPM and Speed correlate with Engine Load and MAF.
    - Oil pressure correlates with RPM (oil pump pressure increases with speed).
    - Battery voltage exhibits typical alternator regulator ripple (13.8V - 14.5V).
    - Coolant temp sits in normal operating thermostat range (86°C - 98°C).
    """
    rng = np.random.default_rng(seed)
    
    # 1. Base driving state: Speed (0 to 120 km/h)
    speed = rng.beta(2, 2, size=n_samples) * 115.0  # Mean ~57 km/h, range 0-115
    
    # 2. RPM coupled with speed + idle floor at 750 RPM
    gear_ratio_factor = rng.uniform(28.0, 36.0, size=n_samples)
    rpm = np.maximum(750.0 + rng.normal(0, 30, n_samples), speed * gear_ratio_factor + rng.normal(0, 100, n_samples))
    rpm = np.clip(rpm, 700.0, 4800.0)
    
    # 3. Engine load (%) correlated with speed acceleration and RPM
    engine_load = np.clip(18.0 + (speed / 120.0) * 40.0 + (rpm / 5000.0) * 15.0 + rng.normal(0, 5, n_samples), 10.0, 75.0)
    
    # 4. MAF rate (g/s) strongly correlated with RPM and Load
    maf_rate = np.clip(2.5 + (rpm / 1000.0) * 2.8 * (engine_load / 45.0) + rng.normal(0, 0.6, n_samples), 2.2, 22.0)
    
    # 5. Oil pressure (PSI) driven by engine oil pump RPM
    oil_pressure = np.clip(26.0 + (rpm / 5000.0) * 28.0 + rng.normal(0, 1.5, n_samples), 26.0, 58.0)
    
    # 6. Coolant temperature (°C) regulated by thermostat (86 - 98 °C)
    coolant_temp = np.clip(89.0 + (engine_load / 100.0) * 6.0 + rng.normal(0, 1.5, n_samples), 84.0, 101.0)
    
    # 7. Intake air temperature (°C) influenced by ambient (20 - 40 °C)
    intake_air_temp = np.clip(28.0 + (speed / 120.0) * 8.0 + rng.normal(0, 2.5, n_samples), 20.0, 44.0)
    
    # 8. Battery voltage (V) healthy alternator output (13.7 - 14.5 V)
    battery_voltage = np.clip(14.1 + rng.normal(0, 0.15, n_samples), 13.6, 14.6)
    
    data = np.column_stack([
        coolant_temp,
        oil_pressure,
        rpm,
        speed,
        engine_load,
        intake_air_temp,
        maf_rate,
        battery_voltage,
    ])
    return data

def generate_anomalous_driving_data(n_samples: int = 600, seed: int = 101) -> Tuple[np.ndarray, np.ndarray]:
    """
    Generates realistic vehicle failure patterns:
    1. Coolant Overheat (stuck thermostat / fan failure)
    2. Low Oil Pressure (pump failure / severe leak)
    3. Alternator / Battery Drain
    4. Severe Engine Overload / Knock
    5. Sensor disconnect / out-of-range sensor drift
    
    Returns:
        X: feature matrix of anomalies
        fault_types: string array describing each fault pattern
    """
    rng = np.random.default_rng(seed)
    n_per_pattern = n_samples // 5
    
    anomalies = []
    fault_labels = []
    
    # Pattern 1: Coolant Overheat
    base1 = generate_normal_driving_data(n_per_pattern, seed=seed + 1)
    # Exceed 110 °C up to 128 °C
    base1[:, 0] = rng.uniform(111.0, 126.0, size=n_per_pattern)
    base1[:, 5] += rng.uniform(8.0, 18.0, size=n_per_pattern) # Coupled intake warming
    anomalies.append(base1)
    fault_labels.extend(["COOLANT_OVERHEAT"] * n_per_pattern)
    
    # Pattern 2: Low Oil Pressure (metal friction risk)
    base2 = generate_normal_driving_data(n_per_pattern, seed=seed + 2)
    # Drop below 20 PSI down to 6 PSI while engine is turning
    base2[:, 1] = rng.uniform(6.0, 18.5, size=n_per_pattern)
    base2[:, 0] += rng.uniform(2.0, 6.0, size=n_per_pattern) # Friction heat
    anomalies.append(base2)
    fault_labels.extend(["LOW_OIL_PRESSURE"] * n_per_pattern)
    
    # Pattern 3: Battery / Alternator Electrical Failure
    base3 = generate_normal_driving_data(n_per_pattern, seed=seed + 3)
    # Voltage falls to 10.2 - 11.7 V
    base3[:, 7] = rng.uniform(10.2, 11.6, size=n_per_pattern)
    anomalies.append(base3)
    fault_labels.extend(["BATTERY_DRAIN"] * n_per_pattern)
    
    # Pattern 4: Severe Engine Overload / Transmission Stall
    base4 = generate_normal_driving_data(n_per_pattern, seed=seed + 4)
    base4[:, 4] = rng.uniform(96.0, 100.0, size=n_per_pattern) # Load > 95%
    base4[:, 2] = np.clip(base4[:, 2] * 1.5, 4500, 6200)       # RPM spike
    base4[:, 6] = rng.uniform(28.0, 38.0, size=n_per_pattern)   # MAF surge
    base4[:, 5] = rng.uniform(52.0, 68.0, size=n_per_pattern)   # Intake air overheated
    anomalies.append(base4)
    fault_labels.extend(["HIGH_ENGINE_LOAD"] * n_per_pattern)
    
    # Pattern 5: Multi-sensor sensor failure / severe drift
    remaining = n_samples - len(fault_labels)
    base5 = generate_normal_driving_data(remaining, seed=seed + 5)
    # Dual failure: Coolant hot + MAF erratic low
    base5[:, 0] = rng.uniform(112.0, 122.0, size=remaining)
    base5[:, 6] = rng.uniform(0.5, 1.4, size=remaining) # MAF vacuum leak / failure
    anomalies.append(base5)
    fault_labels.extend(["MULTI_FAULT_ANOMALY"] * remaining)
    
    X_anom = np.vstack(anomalies)
    return X_anom, np.array(fault_labels)

def get_train_val_test_datasets(
    n_train_normal: int = 4000,
    n_val_normal: int = 500,
    n_val_anom: int = 100,
    n_test_normal: int = 800,
    n_test_anom: int = 200,
    seed: int = 42
) -> Dict[str, Any]:
    """
    Creates cleanly partitioned datasets with strictly NO sample leakage across splits.
    Train: Unsupervised normal background driving data.
    Val: Labeled set for threshold calibration.
    Test: Independent hold-out set for final evaluation.
    """
    # 1. Training data (Normal background telemetry)
    X_train = generate_normal_driving_data(n_train_normal, seed=seed)
    
    # 2. Validation data (Tuning contamination / decision boundary)
    X_val_norm = generate_normal_driving_data(n_val_normal, seed=seed + 1000)
    X_val_anom, y_val_types = generate_anomalous_driving_data(n_val_anom, seed=seed + 2000)
    X_val = np.vstack([X_val_norm, X_val_anom])
    y_val = np.array([0] * n_val_normal + [1] * n_val_anom)
    
    # 3. Independent Test data (Final hold-out evaluation)
    X_test_norm = generate_normal_driving_data(n_test_normal, seed=seed + 3000)
    X_test_anom, y_test_types = generate_anomalous_driving_data(n_test_anom, seed=seed + 4000)
    X_test = np.vstack([X_test_norm, X_test_anom])
    y_test = np.array([0] * n_test_normal + [1] * n_test_anom)
    
    return {
        "X_train": X_train,
        "X_val": X_val,
        "y_val": y_val,
        "X_test": X_test,
        "y_test": y_test,
        "y_test_types": y_test_types,
        "feature_names": FEATURE_NAMES,
    }
