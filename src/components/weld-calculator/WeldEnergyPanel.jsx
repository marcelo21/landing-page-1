import React, { useEffect, useState } from 'react';
import { buildActiveTimeChoices, calculateWeldEnergy } from './weldEnergy.js';

const numberText = (value, digits = 2) => Number(value).toFixed(digits).replace(/0+$/, '').replace(/\.$/, '');
const cycleDurationMs = (cycles, frequencyHz) => (cycles / frequencyHz) * 1000;

const optionLabel = (option, index) => {
  const regime = option.regime ? `, régimen ${option.regime}` : '';
  const provenance = option.rule
    ? (option.status === 'interpolated' ? 'derivada e interpolada' : 'derivada de fila publicada')
    : (option.status === 'interpolated' ? 'interpolada' : 'publicada');
  return `Opción ${index + 1}${regime}: ${numberText(option.currentKa)} kA, ${numberText(option.forceKn)} kN (${provenance})`;
};

const WeldEnergyPanel = ({ options, configKey }) => {
  const [optionSelection, setOptionSelection] = useState({ configKey: '', optionId: '' });
  const [cycleSelection, setCycleSelection] = useState({ configKey: '', optionId: '', choiceId: '' });
  const [resistanceDraft, setResistanceDraft] = useState({ configKey: '', value: '' });
  const [frequencyHz, setFrequencyHz] = useState(50);

  useEffect(() => {
    setOptionSelection({ configKey, optionId: '' });
    setCycleSelection({ configKey, optionId: '', choiceId: '' });
    setResistanceDraft({ configKey, value: '' });
  }, [configKey]);

  const entries = options.map((option, index) => ({
    option,
    id: `${option.seriesId ?? 'series'}:${option.regime ?? 'default'}:${option.thicknessMm ?? ''}:${index}`,
    index,
  }));
  const selectedOptionId = optionSelection.configKey === configKey ? optionSelection.optionId : '';
  const selectedEntry = entries.find(({ id }) => id === selectedOptionId);
  const selectedOption = selectedEntry?.option;
  const timeOptions = selectedOption ? buildActiveTimeChoices(selectedOption.time) : { choices: [], reason: null };
  const cycleChoiceId = cycleSelection.configKey === configKey && cycleSelection.optionId === selectedOptionId
    ? cycleSelection.choiceId
    : '';
  const selectedCycleChoice = timeOptions.choices.length === 1
    ? timeOptions.choices[0]
    : timeOptions.choices.find(({ id }) => id === cycleChoiceId);
  const resistanceValue = resistanceDraft.configKey === configKey ? resistanceDraft.value : '';
  const resistanceMicroOhm = resistanceValue.trim() === '' ? null : Number(resistanceValue);
  const energy = selectedOption && selectedCycleChoice && resistanceMicroOhm !== null
    ? calculateWeldEnergy({
      currentKa: selectedOption.currentKa,
      resistanceMicroOhm,
      frequencyHz,
      activeCycles: selectedCycleChoice.activeCycles,
    })
    : { result: null, reason: null };

  const onOptionChange = (optionId) => {
    setOptionSelection({ configKey, optionId });
    setCycleSelection({ configKey, optionId, choiceId: '' });
  };

  const onResistanceChange = (value) => setResistanceDraft({ configKey, value });

  return (
    <section className="weld-energy-panel" aria-labelledby="energy-panel-title">
      <div className="energy-panel-heading">
        <h3 id="energy-panel-title">Simulación opcional de energía</h3>
        <span>Modelo explícito</span>
      </div>
      <p className="energy-panel-note">Usa E = I<sub>RMS</sub><sup>2</sup> × R × t activo. No representa una medición de la máquina ni cambia los parámetros de soldadura.</p>

      <div className="energy-control">
        <label htmlFor="energy-option">Opción de referencia</label>
        <select id="energy-option" value={selectedOptionId} onChange={(event) => onOptionChange(event.target.value)}>
          <option value="">Seleccione una opción</option>
          {entries.map(({ id, option, index }) => <option key={id} value={id}>{optionLabel(option, index)}</option>)}
        </select>
      </div>

      <div className="energy-input-grid">
        <div className="energy-control">
          <label htmlFor="energy-resistance">Resistencia del trayecto (μΩ)</label>
          <input
            id="energy-resistance"
            type="number"
            inputMode="decimal"
            min="0.001"
            step="0.1"
            value={resistanceValue}
            onChange={(event) => onResistanceChange(event.target.value)}
            placeholder="Ingresar valor"
          />
        </div>
        <div className="energy-control">
          <label htmlFor="energy-frequency">Frecuencia asumida</label>
          <select id="energy-frequency" value={frequencyHz} onChange={(event) => setFrequencyHz(Number(event.target.value))}>
            <option value={50}>50 Hz</option>
            <option value={60}>60 Hz</option>
          </select>
        </div>
      </div>
      <p className="energy-panel-note">El valor de corriente de referencia se trata como I<sub>RMS</sub>. La resistencia no tiene un valor predeterminado: ingrese una medición o hipótesis propia.</p>

      {selectedOption && (
        <div className="energy-timing">
          {timeOptions.reason ? <p role="status">{timeOptions.reason}</p> : (
            <>
              {timeOptions.choices.length > 1 ? (
                <div className="energy-control">
                  <label htmlFor="energy-cycle-choice">Duración activa elegida</label>
                  <select
                    id="energy-cycle-choice"
                    value={cycleChoiceId}
                    onChange={(event) => setCycleSelection({ configKey, optionId: selectedOptionId, choiceId: event.target.value })}
                  >
                    <option value="">Seleccione los ciclos activos</option>
                    {timeOptions.choices.map((choice) => (
                      <option key={choice.id} value={choice.id}>
                        {choice.pulses ? `${choice.pulses} pulsos, ${choice.activeCycles} ciclos activos` : `${choice.cycles} ciclos`}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              {selectedCycleChoice && (
                <div className="energy-timing-summary">
                  <p>Tiempo activo: <strong>{numberText(cycleDurationMs(selectedCycleChoice.activeCycles, frequencyHz))} ms</strong> ({selectedCycleChoice.activeCycles} ciclos a {frequencyHz} Hz).</p>
                  {selectedCycleChoice.pulses && selectedCycleChoice.pauseCycles === null && (
                    <p>Pausa entre impulsos: no publicada; se excluye del tiempo activo y de la energía.</p>
                  )}
                  {selectedCycleChoice.pulses && Number.isFinite(selectedCycleChoice.pauseCycles) && selectedCycleChoice.pauseCycles > 0 && (
                    <p>Pausa publicada entre impulsos: {numberText(selectedCycleChoice.pauseCycles)} ciclos ({numberText(cycleDurationMs(selectedCycleChoice.pauseCycles, frequencyHz))} ms); excluida de la energía.</p>
                  )}
                  {selectedCycleChoice.holdMultiplier && <p>El factor de mantenimiento/forja se excluye del tiempo activo.</p>}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {selectedOption && !selectedCycleChoice && timeOptions.choices.length > 1 && (
        <p className="energy-panel-prompt" role="status">Seleccione una duración activa antes de calcular.</p>
      )}
      {energy.result && (
        <div className="energy-estimate" role="status" aria-live="polite">
          <div><span>Potencia durante el paso de corriente</span><strong>{numberText(energy.result.powerKw)} kW</strong></div>
          <div><span>Energía activa estimada</span><strong>{numberText(energy.result.energyKj)} kJ</strong></div>
        </div>
      )}
      {selectedOption && selectedCycleChoice && resistanceValue.trim() !== '' && energy.reason && (
        <p className="energy-panel-error" role="alert">{energy.reason}</p>
      )}
      {selectedOption && selectedCycleChoice && resistanceValue.trim() === '' && (
        <p className="energy-panel-prompt" role="status">Ingrese resistencia positiva para mostrar potencia y energía.</p>
      )}
    </section>
  );
};

export default WeldEnergyPanel;
