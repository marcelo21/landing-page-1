import React from 'react';
import { ANNULAR_GUIDE, estimateMachinedAnnularGuide } from './weldAnnular.js';

const format = (value) => value.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const formatRange = (values, unit) => `≈ ${values.map(format).join('–')} ${unit}`;

export default function WeldAnnularGuide({ materialKey, diameter, confirmedProfile }) {
  const result = estimateMachinedAnnularGuide({
    diameterMm: Number(diameter),
    confirmedProfile,
    materialKey,
  });

  return (
    <section className="result-card weldability-card" aria-labelledby="annular-guide-title">
      <h4 id="annular-guide-title">Estimación por circunferencia del anillo</h4>
      {result.reason ? <p role="status">{result.reason}</p> : (
        <dl className="option-metrics" aria-live="polite">
          <div><dt>Corriente orientativa</dt><dd>{formatRange(result.currentKa, 'kA')}</dd></div>
          <div><dt>Fuerza orientativa</dt><dd>{formatRange(result.forceKn, 'kN')}</dd></div>
          <div><dt>Tiempo típico</dt><dd>{result.cycles.join('–')} ciclos</dd></div>
        </dl>
      )}
      <p className="option-warning">Guía general sin verificación para esta pieza ni ajuste por espesor de chapa. Los intervalos no constituyen una ventana de soldabilidad. No se garantiza una soldadura óptima.</p>
      <details className="option-conditions">
        <summary>Base técnica</summary>
        <p>Se multiplica la circunferencia por 470–630 A/mm y 18–24 kgf/mm. La altura y el perfil delimitan el caso de uso de esta estimación. La guía no especifica una frecuencia para convertir los ciclos a milisegundos.</p>
        <a href={ANNULAR_GUIDE.url} target="_blank" rel="noreferrer">{ANNULAR_GUIDE.title}</a>
      </details>
    </section>
  );
}
