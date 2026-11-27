import { useState, useMemo } from 'react';

const toFiniteNumber = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const getEquivalentStripLength = (diameterMm) => {
  const diameter = toFiniteNumber(diameterMm);
  return diameter !== null && diameter > 0 ? diameter * Math.PI : '';
};

export const getEquivalentMeanDiameter = (stripLengthMm) => {
  const length = toFiniteNumber(stripLengthMm);
  return length !== null && length > 0 ? length / Math.PI : '';
};

export const getEquivalentSensitivity = (voltageMv, currentA) => {
  const voltage = toFiniteNumber(voltageMv);
  const current = toFiniteNumber(currentA);
  return voltage !== null && voltage >= 0 && current !== null && current > 0
    ? voltage / current
    : '';
};

export const getEquivalentVoltage = (sensitivityMvA, currentA) => {
  const sensitivity = toFiniteNumber(sensitivityMvA);
  const current = toFiniteNumber(currentA);
  return sensitivity !== null && sensitivity >= 0 && current !== null && current > 0
    ? sensitivity * current
    : '';
};

export const updateRogowskiInputs = (previous, field, value, sensitivityMode) => {
  const numericValue = value === '' ? '' : Number(value);
  const safeValue = numericValue === '' || Number.isFinite(numericValue) ? numericValue : '';
  const next = { ...previous, [field]: safeValue };

  if (field === 'd_bobina_mm') {
    next.longitud_tira_mm = getEquivalentStripLength(safeValue);
  } else if (field === 'longitud_tira_mm') {
    next.d_bobina_mm = getEquivalentMeanDiameter(safeValue);
  } else if (field === 'v_out_target_mv' || field === 'i_rated') {
    if (field === 'i_rated' && sensitivityMode === 'sensitivity') {
      next.v_out_target_mv = getEquivalentVoltage(next.sensitivity_mv_a, safeValue);
    } else {
      next.sensitivity_mv_a = getEquivalentSensitivity(next.v_out_target_mv, next.i_rated);
    }
  } else if (field === 'sensitivity_mv_a') {
    next.v_out_target_mv = getEquivalentVoltage(safeValue, next.i_rated);
  }

  return next;
};

/**
 * useRogowskiLogic
 * @description Hook que replica la lógica de BobinaRogowski (Python)
 * Gestiona inputs de geometría, parámetros eléctricos y cálculos físicos.
 */
export const useRogowskiLogic = () => {
  // Modo de entrada: 'diametro' (D) o 'longitud' (L_tira)
  const [inputMode, setInputMode] = useState('diametro');
  // Tipo de sección transversal: 'rectangular' o 'circular'
  const [sectionType, setSectionType] = useState('rectangular');
  // Modo de sensibilidad: 'voltage_current' o 'sensitivity'
  const [sensitivityMode, setSensitivityMode] = useState('voltage_current');

  const [inputs, setInputs] = useState({
    v_out_target_mv: 142.0,
    i_rated: 1000,
    sensitivity_mv_a: 0.142,
    freq: 60,
    // Geometría del Transformador
    d_bobina_mm: 181.43,    // Diametro toroide
    longitud_tira_mm: 181.43 * Math.PI,  // Longitud equivalente a D_bobina_mm
    // Geometría del Núcleo (Rectangular)
    altura_nucleo_mm: 20.0,
    espesor_nucleo_mm: 6.0,
    // Geometría del Núcleo (Circular)
    radio_seccion_mm: 5.0,   // Radio de la sección transversal circular
    diametro_hilo_mm: 0.203 // AWG 32
  });

  const results = useMemo(() => {
    // Constantes Físicas
    const MU_0 = 4 * Math.PI * 1e-7;
    const RHO_CU = 1.72e-8;

    // Conversión de unidades a SI (metros, voltios, amperios)
    // Nos aseguramos de tratar inputs vacios como 0 para el cálculo
    const v_out_val = Number(inputs.v_out_target_mv) || 0;
    const h_nucleo_val = Number(inputs.altura_nucleo_mm) || 0;
    const w_nucleo_val = Number(inputs.espesor_nucleo_mm) || 0;
    const diametro_hilo_val = Number(inputs.diametro_hilo_mm) || 0;
    const i_rated_val = Number(inputs.i_rated) || 0;
    const freq_val = Number(inputs.freq) || 0;
    const d_bobina_input = Number(inputs.d_bobina_mm) || 0;
    const longitud_tira_input = Number(inputs.longitud_tira_mm) || 0;

    const v_out = v_out_val / 1000.0;
    const h_nucleo = h_nucleo_val / 1000.0;
    const w_nucleo = w_nucleo_val / 1000.0;
    const diametro_hilo = diametro_hilo_val / 1000.0;
    const OMEGA = 2 * Math.PI * freq_val;

    // Determinar Diametro de Bobina (D_bobina)
    let d_bobina = 0;
    if (inputMode === 'diametro') {
      d_bobina = d_bobina_input / 1000.0;
    } else {
      d_bobina = (longitud_tira_input / Math.PI) / 1000.0;
    }

    // Validaciones basicas
    const voltageInput = toFiniteNumber(inputs.v_out_target_mv);
    const sensitivityInput = toFiniteNumber(inputs.sensitivity_mv_a);
    const electricalInputIsValid = sensitivityMode === 'voltage_current'
      ? voltageInput !== null && voltageInput > 0 && i_rated_val > 0
      : sensitivityInput !== null && sensitivityInput > 0;

    if (d_bobina <= 0 || h_nucleo <= 0 || w_nucleo <= 0 || !electricalInputIsValid || freq_val <= 0) {
      return {
        vueltas: 0,
        inductancia_mutua_nH: 0,
        factor_llenado: 0,
        resistencia_ohm: 0,
        longitud_hilo_m: 0,
        es_viable: false,
        paso_mm: 0,
        gap_mm: 0,
        d_int_mm: 0,
        d_ext_mm: 0,
        error: "Parámetros inválidos"
      };
    }

    // 1. Geometría — depende de la sección transversal
    const r_medio = d_bobina / 2;
    const a_seccion = (Number(inputs.radio_seccion_mm) || 0) / 1000.0; // radio sección circular

    let r_int, r_ext;
    if (sectionType === 'rectangular') {
      r_int = r_medio - (w_nucleo / 2);
      r_ext = r_medio + (w_nucleo / 2);
      if (w_nucleo >= d_bobina) {
        return { error: "El espesor del núcleo es demasiado grande para el diámetro.", es_viable: false, sectionType };
      }
    } else {
      // Circular: el diámetro de la sección reemplaza al espesor
      r_int = r_medio - a_seccion;
      r_ext = r_medio + a_seccion;
      if (a_seccion >= r_medio || a_seccion <= 0) {
        return { error: "El radio de sección es inválido para el toroide.", es_viable: false, sectionType };
      }
    }

    // 2. Inductancia Mutua necesaria
    let m_necesaria = 0;
    if (sensitivityMode === 'voltage_current') {
      m_necesaria = v_out / (OMEGA * i_rated_val);
    } else {
      const sensitivity_val = Number(inputs.sensitivity_mv_a);
      m_necesaria = (sensitivity_val / 1000.0) / OMEGA;
    }

    // 3. Vueltas (N) — fórmula distinta según sección
    let n_vueltas;
    if (sectionType === 'rectangular') {
      const term_ln = Math.log(r_ext / r_int);
      // N = (2π · M) / (μ₀ · h · ln(r_ext/r_int))
      n_vueltas = (2 * Math.PI * m_necesaria) / (MU_0 * h_nucleo * term_ln);
    } else {
      // Circular: M = N · μ₀ · (R - √(R² - a²))
      // N = M / (μ₀ · (R - √(R² - a²)))
      const R = r_medio;
      const termCircular = R - Math.sqrt(R * R - a_seccion * a_seccion);
      n_vueltas = m_necesaria / (MU_0 * termCircular);
    }
    n_vueltas = Math.round(n_vueltas);

    // 4. Viabilidad (factor de llenado)
    const perimetro_interno_toroide = 2 * Math.PI * r_int;
    const longitud_ocupada_cobre = n_vueltas * diametro_hilo;

    let factor_llenado = 0;
    if (perimetro_interno_toroide > 0) {
      factor_llenado = (longitud_ocupada_cobre / perimetro_interno_toroide) * 100;
    }

    const es_viable = longitud_ocupada_cobre <= perimetro_interno_toroide;

    // --- CÁLCULOS MECÁNICOS ---
    const longitud_tira_nucleo = Math.PI * d_bobina;
    const FACTOR_DOBLADO_MANUAL = 1.05;

    // Perímetro de la sección del núcleo según tipo
    const perimetro_seccion_nucleo = sectionType === 'rectangular'
      ? 2 * (h_nucleo + w_nucleo)
      : 2 * Math.PI * a_seccion;

    const longitud_bobinado = n_vueltas * perimetro_seccion_nucleo * FACTOR_DOBLADO_MANUAL;
    const longitud_retorno = longitud_tira_nucleo;

    const longitud_total_hilo = longitud_bobinado + longitud_retorno;

    // Resistencia
    const area_seccion_hilo = Math.PI * Math.pow((diametro_hilo / 2), 2);
    let resistencia = 0;
    if (area_seccion_hilo > 0) {
      resistencia = (RHO_CU * longitud_total_hilo) / area_seccion_hilo;
    }

    // 5. Paso y Gap
    const perimetro_interno_real = 2 * Math.PI * r_int;
    let paso_mm = 0;
    let gap_mm = 0;

    if (n_vueltas > 0) {
      paso_mm = (perimetro_interno_real * 1000) / n_vueltas;
      gap_mm = paso_mm - (diametro_hilo * 1000);
    }

    return {
      sectionType,
      vueltas: n_vueltas,
      inductancia_mutua_nH: m_necesaria * 1e9,
      d_int_mm: r_int * 2 * 1000,
      d_ext_mm: r_ext * 2 * 1000,
      factor_llenado: factor_llenado,
      es_viable: es_viable,
      longitud_hilo_m: longitud_total_hilo,
      resistencia_ohm: resistencia,
      longitud_circunferencia_mm: longitud_tira_nucleo * 1000,
      paso_sugerido_mm: paso_mm,
      gap_sugerido_mm: gap_mm,
      error: null
    };
  }, [inputs, inputMode, sectionType, sensitivityMode]);

  return {
    inputMode,
    setInputMode,
    sectionType,
    setSectionType,
    sensitivityMode,
    setSensitivityMode,
    inputs,
    setInputs,
    results
  };
};
