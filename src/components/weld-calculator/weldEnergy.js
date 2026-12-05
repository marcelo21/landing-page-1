const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const cycleChoice = (cycles, holdMultiplier) => ({
  id: `cycles-${cycles}`,
  cycles,
  activeCycles: cycles,
  pauseCycles: 0,
  ...(holdMultiplier === undefined ? {} : { holdMultiplier }),
});

/** Turn published or interpolated reference time into explicit active-time choices. */
export function buildActiveTimeChoices(time) {
  if (!isRecord(time)) return { choices: [], reason: 'El tiempo de soldadura no está publicado.' };

  if ('pulses' in time) {
    const { pulses, hotCycles, coldCycles, holdMultiplier } = time;
    if (!Number.isInteger(pulses) || pulses < 1 || !Number.isFinite(hotCycles) || hotCycles <= 0
      || (coldCycles !== undefined && (!Number.isFinite(coldCycles) || coldCycles < 0))) {
      return { choices: [], reason: 'El programa de impulsos no contiene tiempos activos válidos.' };
    }
    return {
      choices: [{
        id: `pulses-${pulses}-${hotCycles}`,
        pulses,
        hotCycles,
        activeCycles: pulses * hotCycles,
        pauseCycles: coldCycles === undefined ? (pulses > 1 ? null : 0) : coldCycles * Math.max(0, pulses - 1),
        ...(holdMultiplier === undefined ? {} : { holdMultiplier }),
      }],
      reason: null,
    };
  }

  const { cycles, holdMultiplier } = time;
  if (Number.isFinite(cycles) && cycles > 0) {
    const candidates = Number.isInteger(cycles)
      ? [cycles]
      : [...new Set([Math.floor(cycles), Math.ceil(cycles)].filter((value) => value > 0))];
    return { choices: candidates.map((value) => cycleChoice(value, holdMultiplier)), reason: null };
  }

  if (isRecord(cycles) && Number.isFinite(cycles.min) && Number.isFinite(cycles.max)
    && cycles.min > 0 && cycles.max >= cycles.min) {
    const first = Math.ceil(cycles.min);
    const last = Math.floor(cycles.max);
    if (last < first) {
      return { choices: [], reason: 'El intervalo publicado no contiene un número entero de ciclos seleccionable.' };
    }
    if (last - first > 100) {
      return { choices: [], reason: 'El intervalo de ciclos es demasiado amplio para ofrecer opciones explícitas.' };
    }
    const choices = Array.from({ length: last - first + 1 }, (_, index) => cycleChoice(first + index, holdMultiplier));
    return { choices, reason: null };
  }

  return { choices: [], reason: 'El tiempo de soldadura no contiene ciclos activos válidos.' };
}

/** Calculate an optional RMS Joule estimate from explicit resistance and frequency inputs. */
export function calculateWeldEnergy({ currentKa, resistanceMicroOhm, frequencyHz, activeCycles } = {}) {
  if (![currentKa, resistanceMicroOhm, frequencyHz, activeCycles].every(Number.isFinite)
    || currentKa <= 0 || resistanceMicroOhm <= 0 || frequencyHz <= 0 || activeCycles <= 0) {
    return { result: null, reason: 'Ingrese corriente, resistencia, frecuencia y ciclos activos positivos para calcular energía.' };
  }

  const powerW = (currentKa ** 2) * resistanceMicroOhm;
  const activeTimeMs = (activeCycles / frequencyHz) * 1000;
  const energyKj = (powerW * (activeTimeMs / 1000)) / 1000;
  return {
    result: {
      powerKw: powerW / 1000,
      energyKj,
      activeCycles,
      activeTimeMs,
      currentKa,
      resistanceMicroOhm,
      frequencyHz,
    },
    reason: null,
  };
}
