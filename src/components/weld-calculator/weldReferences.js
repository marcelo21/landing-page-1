const spotRows = (thicknessMm, pdfPage, values, geometry) => values.map(([currentKa, forceKn, cycles, regime]) => ({
  thicknessMm, currentKa, forceKn, time: { cycles }, regime, pdfPage,
  electrodeTipMm: geometry.tipMm, nugget: { ...geometry.nuggetMm, classification: 'published typical diameter' },
}));
const projectionRows = (thread, values) => values.map(([thicknessMm, currentKa, forceKn, min, max]) => ({
  thread, thicknessMm, currentKa, forceKn,
  time: { cycles: max === undefined ? min : { min, max } },
}));
const thickRows = (thicknessMm, values, electrodeTipMm, nuggetMm, spacingMm, pointStrengthDaN) => values.map(([regime, currentKa, forceKn, cycles, tipOverride]) => ({
  thicknessMm, currentKa, forceKn, regime, pdfPage: 516,
  electrodeTipMm: tipOverride ?? electrodeTipMm,
  time: Array.isArray(cycles) ? { pulses: cycles[0], hotCycles: cycles[1], coldCycles: cycles[2] } : { cycles },
  nugget: { meanMm: nuggetMm, classification: 'published lens diameter' },
  spacingMm, pointStrengthDaN,
}));
const geometryPointRows = (values, holdMultiplier) => values.flatMap(([thicknessMm, pdfPage, electrodeTipMm, nuggetMm, programs]) => programs.map(([regime, forceKn, currentKa, time]) => ({
  thicknessMm, pdfPage, electrodeTipMm, nugget: { meanMm: nuggetMm, classification: 'published typical diameter' },
  regime, forceKn, currentKa,
  time: { ...time, ...(holdMultiplier === undefined ? {} : { holdMultiplier }) },
})));

export const WELD_REFERENCES = [
  {
    id: 'bare-steel-points-light', mode: 'spot',
    source: { title: 'Manual de la soldadura por resistencia', authors: 'J. M. Bisbe y F. Abad', section: '10.1.2', pdfPage: 491 },
    conditions: { material: 'Acero desnudo de baja aleación', electrode: 'CuCrZr', note: 'Áreas de soldabilidad además de estos valores iniciales. La figura distingue riesgo de expulsión, zona posible y riesgo de pegado. El encabezado inferior de p. 492 aparece como «1 mm»; se interpreta como 1,6 mm por continuidad de la serie y los parámetros asociados.' },
    rows: [
      ...spotRows(0.8,491,[[8,1.8,6,'A'],[6.3,1.2,12,'B'],[4.7,.6,24,'C']],{tipMm:[4.8,5],nuggetMm: {min: null, max: null}}),
      ...spotRows(1,491,[[9.5,2.4,8,'A'],[7,1.6,16,'B'],[5.5,.8,32,'C']],{tipMm:[5,5.2],nuggetMm:{min:5,max:5.8}}),
      ...spotRows(1.25,492,[[10.5,2.8,10,'A'],[8,1.9,20,'B'],[6,.9,36,'C']],{tipMm:[5.5,6],nuggetMm:{min:5.5,max:6}}),
      ...spotRows(1.6,492,[[11.2,3.6,12,'A'],[9,2.4,24,'B'],[6.9,1.2,40,'C']],{tipMm:[6.4,6.6],nuggetMm:{min:6.3,max:6.3}}),
      ...spotRows(2,493,[[13.5,4.8,18,'A'],[10.2,2.8,30,'B'],[8,1.6,48,'C']],{tipMm:[7,7.3],nuggetMm:{min:7,max:7.5}}),
      ...spotRows(2.5,493,[[14.8,5.8,20,'A'],[11.5,3.6,36,'B'],[9,1.8,54,'C']],{tipMm:[8,8.2],nuggetMm:{min:8,max:8.6}}),
    ],
  },
  {
    id: 'bare-steel-points-thick', mode: 'spot',
    source: { title: 'Manual de la soldadura por resistencia', authors: 'J. M. Bisbe y F. Abad', section: '10.8.2', pdfPage: 516 },
    conditions: { material: 'Acero desnudo, chapa gruesa', electrode: 'Clase 2, CuCrZr', note: 'Valores orientativos. Forja +30% de fuerza cuando la máquina lo permite; segundo acercamiento con presión similar.' },
    rows: [
      ...thickRows(2.5,[['A',15.5,5.9,22],['B',13.5,5,[5,5,1]],['C',11.5,3.7,37]],8,8,40,2000),
      ...thickRows(3.2,[['A',19,8.2,25],['B',13.5,5.5,50],['C',11.4,4.8,[5,12,2]]],9,9,46,2600),
      ...thickRows(4,[['A',19.5,11,40],['B',12.5,7,[4,20,2]],['C',14.5,6.4,75]],11,12,60,4000),
      ...thickRows(5,[['A',19.5,9,[5,20,2]],['B',29.4,28,50,18]],13,15,75,5600),
      ...thickRows(6.3,[['A',22,15,[7,20,5]],['B',20.5,10,[7,20,5]]],15,19,100,7000),
      ...thickRows(8,[['A',25,20,[9,30,6],18],['B',22,11,[8,30,5],16]],16,22,120,10000),
    ],
  },
  {
    id: 'galvanized-points', mode: 'spot',
    source: { title: 'Manual de la soldadura por resistencia', authors: 'J. M. Bisbe y F. Abad', section: '10.2.2', pdfPage: 496 },
    conditions: { material: 'Galvanizado por inmersión, recubrimiento regular de aproximadamente 240 μm', electrode: 'CuCrZr', thicknessRangeMm: [0.8, 2.5], note: 'Áreas y condiciones de §10.2. En las filas pulsadas de 2 y 2,5 mm, la pausa entre impulsos no está publicada y se deja sin especificar.' },
    rows: geometryPointRows([
      [0.8,495,5.5,4.5,[['A',2.4,12,{cycles:6}],['B',2,11,{cycles:10}]]],
      [1,496,6,5,[['A',3,12,{cycles:10}],['B',2.4,11,{cycles:12}]]],
      [1.25,496,6,5.5,[['A',3.5,12.8,{cycles:12}],['B',2.8,11,{cycles:15}]]],
      [1.6,497,7,6,[['A',4.5,14.5,{cycles:14}],['B',3.8,12.5,{cycles:16}]]],
      [2,497,8,7,[['A',4.8,12.8,{pulses:3,hotCycles:10}],['B',5.5,16.5,{cycles:20}],['C',4.5,15,{cycles:26}]]],
      [2.5,498,9,8,[['A',7.5,18,{cycles:32}],['B',5,13.5,{pulses:5,hotCycles:5}],['C',5.6,13,{pulses:5,hotCycles:8}]]],
    ]),
  },
  {
    id: 'stainless-300-points', mode: 'spot',
    source: { title: 'Manual de la soldadura por resistencia', authors: 'J. M. Bisbe y F. Abad', section: '10.3.2', pdfPage: 501 },
    conditions: { material: 'Acero inoxidable austenítico serie 300', electrode: 'Clase 3, CuCoBe', note: 'Mantenimiento/forja = 2.2 × tiempo de soldadura. Aleaciones ≥100 daN/mm² pueden reducir intensidad hasta 20%. Los regímenes single y pulse-n distinguen soldadura simple de los programas de n impulsos.' },
    rows: geometryPointRows([
      [0.8,501,5,3.3,[['single',3,6,{cycles:{min:4,max:5}}]]],
      [1,501,5,4,[['single',4,8,{cycles:{min:5,max:6}}]]],
      [1.25,501,6,4.8,[['single',5.5,9.5,{cycles:{min:7,max:8}}]]],
      [1.6,501,6,5.6,[['single',7,11,{cycles:{min:9,max:10}}]]],
      [2,501,7,7,[['single',9,14,{cycles:{min:12,max:13}}]]],
      [2.5,501,8,7.2,[['single',11.5,16,{cycles:{min:13,max:14}}]]],
      [2.5,501,8,8,[['pulse-2',11.5,16,{pulses:2,hotCycles:7,coldCycles:1}]]],
      [3.2,501,10,10,[['single',15,18,{cycles:{min:16,max:17}}],['pulse-3',15,18,{pulses:3,hotCycles:6,coldCycles:1}]]],
      [4,501,12,12,[['pulse-4',17.5,19,{pulses:4,hotCycles:10,coldCycles:2}]]],
      [5,501,13,13,[['pulse-5',22,21.5,{pulses:5,hotCycles:14,coldCycles:3}]]],
      [6.3,501,15,15,[['pulse-7',28,24,{pulses:7,hotCycles:16,coldCycles:4}]]],
      [8,501,16,16,[['pulse-8',32,26,{pulses:8,hotCycles:18,coldCycles:4}]]],
    ],2.2),
  },
  {
    id: 'annular-bolt-projection', mode: 'projection',
    source: { title: 'Manual de la soldadura por resistencia', authors: 'J. M. Bisbe y F. Abad', section: '10.9.3', pdfPage: 519 },
    conditions: { workpiece: 'Tornillo con protuberancia anular', note: 'Tabla orientativa independiente de la tabla de tuercas. Las celdas sin fila no contienen dato bibliográfico.' },
    rows: [
      ...projectionRows(['M4', 'M5'], [[0.7,8.5,2.6,4],[0.8,9,2.8,4],[1,12,3.5,6]]),
      ...projectionRows(['M6', 'M7'], [[0.8,14,3.5,6],[1,16,4.5,7],[1.25,22,5,7]]),
      ...projectionRows(['M8'], [[1,16,6,8],[1.25,17,6.5,8],[1.6,18,7,8],[2,20,8,8],[2.4,24,9.5,8]]),
      ...projectionRows(['M10'], [[1.6,21,8.5,8],[2,24,9,8],[2.4,26,9.5,9],[3.2,29.2,12.5,10]]),
    ],
  },
  {
    id: 'nut-projections', mode: 'projection',
    source: { title: 'Manual de la soldadura por resistencia', authors: 'J. M. Bisbe y F. Abad', section: '10.9.4', pdfPage: 520 },
    conditions: { workpiece: 'Tuerca con tres protuberancias discretas', machine: 'CA monofásica estándar', maxSheetThicknessByThreadMm: { M4: 0.8, M5: 1, M6: 1.25, M8: 1.6, M10: 2, M12: 3.2, M14: 3.2 }, fourProjectionsRule: 'multiplicar corriente y esfuerzo por 4/3', inverter: 'el manual indica que los tiempos pueden reducirse', galvanized: 'no reducir esfuerzo durante las pruebas, actuar sobre corriente o tiempo', stainless: 'esfuerzo ×1.6 e intensidad ×0.75' },
    rows: [
      ...projectionRows(['M4','M5'], [[0.7,13,3,1,2],[0.8,14.7,3.5,1,2],[1,15.5,4,1,2]]),
      ...projectionRows(['M6','M7'], [[0.7,12,3.5,2,3],[0.8,12.7,4.6,2,3],[1,13.4,5.7,2,3],[1.25,14.2,7,2,3]]),
      ...projectionRows(['M8','M9'], [[0.8,13.1,5.7,2,5],[1,14.4,6.3,2,5],[1.25,15.8,7,2,5],[1.6,17,7.5,2,5],[2,17.3,8.5,2,5],[2.4,18.3,10,2,5]]),
      ...projectionRows(['M10'], [[1,15,7,3,6],[1.25,16.3,7.5,3,6],[1.6,17,8,3,6],[2,17.5,9.2,3,6],[2.4,19,10,3,6],[3.2,20.5,11,3,6],[4,22.5,11.5,3,6]]),
      ...projectionRows(['M12','M14'], [[1.6,19,8.8,3,6],[2,19.3,9.2,3,6],[2.4,20,10,3,6],[3.2,22.8,12.5,3,6],[4,26.7,16,3,6]]),
      ...projectionRows(['M16'], [[2,19.6,9.8,4,8],[2.4,20.5,10,4,8],[3.2,23,12.5,4,8],[4,27,16,4,8],[5,31,17.2,4,8]]),
    ],
  },
];

export const REFERENCE_COVERAGE = {
  pointStacking: '§3.2.2 p.126: unequal two-sheet stack uses parameters for thinner sheet; electrode face diameter corresponds to each contacting sheet. §3.2.3 p.128: three-sheet settings depend on thickness and relative order; no universal table rule.',
  thickBare: '§10.1.2 p.493 provides rows at 2 and 2.5 mm. Do not interpolate across regime or unlisted thicknesses.',
  galvanized: '§10.2.2 pp.495–498: table/areas target immersion galvanized coating around 240 μm. For thinnest sheet >2.5 mm, §10.2 says values are similar to bare steel but retain galvanized-specific cautions and higher force. This is conditional guidance, not table equivalence.',
  stainless: '§10.3 applies to austenitic series 300. Source rows and hold-time notes are distinct from low-alloy steel.',
  materialSelections: 'UI spot material selections: Acero Negro maps to the low-alloy bare-steel tables; Galvanizado maps only to the approximately 240 μm immersion-galvanized series; Inoxidable maps only to austenitic series 300. Aluminizado and HSLA/DP have no matching reference series in this catalog. Projection mode has separate bolt and three-projection nut tables and is not selected by these spot-material labels.',
  projectionLimits: '§10.9.1 p.517 gives general maximum sheet thickness by nut thread and warns of projection collapse above it. §10.9.3 p.519 covers annular-projection bolts; §10.9.4 pp.519–520 covers nuts with three discrete projections. A missing row is uncovered, not an invitation to extrapolate.',
  notCovered: ['Aluminized steel and HSLA/DP material factors in the existing UI have no matching reference series in these cited tables.', 'TWI square BS 7670 weld-nut guidance is not applied: the generic projection UI identifies thread and projection count, but not that square nut geometry or its matching joint conditions.', 'Nut with annular ring is not the same reference geometry as the manual nut table or bolt table.', 'No validated dynamic resistance or energy reference is supplied by these parameter tables.'],
};
