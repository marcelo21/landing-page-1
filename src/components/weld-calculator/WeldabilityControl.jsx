import React from 'react';
import { getCurrentBand, GRAPH_BUFFER_KA } from './weldability.js';

const number = (value) => value.toLocaleString('es-AR', { maximumFractionDigits: 1 });

export default function WeldabilityControl({ window, onSelect, selection }) {
  const first = window.anchors[0][0];
  const last = window.anchors.at(-1)[0];
  const { cycles, current } = selection;
  const band = getCurrentBand(window, cycles);

  const changeCycles = (event) => {
    const next = Number(event.target.value);
    onSelect({ cycles: next, current: getCurrentBand(window, next).initial });
  };

  return (
    <section className="result-card weldability-card" aria-labelledby="weldability-title">
      <h4 id="weldability-title">Margen orientativo de soldabilidad</h4>
      <p>Fuerza fija de {number(window.forceKn)} kN · caras CuCrZr de {number(window.tipMm)} mm.</p>
      <label htmlFor="weldability-cycles">Tiempo de soldadura</label>
      <select id="weldability-cycles" className="weld-select" value={cycles} onChange={changeCycles}>
        {Array.from({ length: last - first + 1 }, (_, step) => first + step).map((value) => (
          <option key={value} value={value}>{value} ciclos</option>
        ))}
      </select>
      <label htmlFor="weldability-current">Corriente seleccionada <strong>{number(current / 10)} kA</strong></label>
      <input
        id="weldability-current"
        type="range"
        min={band.min}
        max={band.max}
        value={current}
        aria-valuetext={`${number(current / 10)} kA`}
        onChange={(event) => onSelect({ cycles, current: Number(event.target.value) })}
      />
      <div className="weldability-ticks">
        <span>{number(band.min / 10)} kA</span><span>{number(band.max / 10)} kA</span>
      </div>
      <p>El inicio favorece una corriente interior baja para reducir la tendencia a la expulsión de metal.</p>
      <p className="option-warning">Estimación gráfica. No se garantiza una soldadura óptima ni resultados idénticos al mover la barra.</p>
      <details className="option-conditions">
        <summary>Cómo se obtuvo el margen</summary>
        <p>Lectura visual de dos límites e interpolación en ciclos dentro del gráfico. La barra se separa de ambos límites leídos al menos {number(GRAPH_BUFFER_KA)} kA como criterio de diseño. Aplica a dos chapas iguales con galvanizado por inmersión de aproximadamente 240 µm.</p>
      </details>
    </section>
  );
}
