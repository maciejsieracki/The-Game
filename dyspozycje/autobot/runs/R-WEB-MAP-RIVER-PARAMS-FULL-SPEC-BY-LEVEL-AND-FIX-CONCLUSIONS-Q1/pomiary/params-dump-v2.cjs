'use strict';
// R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1 (obrona r2): wartosci efektywne parametrow rzek.
// Wywolania REALNYCH funkcji gra/src przez bundle esbuild (wersja v2: + Malenki, + cel pokrycia wnetrza Q56).
// Uzycie: ESBUILD_PATH=<.../esbuild/lib/main.js> node params-dump-v2.cjs <katalog-gra> <katalog-wyjscia-poza-repo>
const path = require('path');
const fs = require('fs');
const esbuild = require(process.env.ESBUILD_PATH);
const here = __dirname;
const gra = process.argv[2];
const outDir = process.argv[3];
const bundle = path.join(outDir, 'params-bundle.cjs');
esbuild.buildSync({
  entryPoints: [path.join(here, 'params-entry-v2.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent',
});
const M = require(bundle);
const LEVELS = ['low', 'medium', 'high'];
const LABEL = { low: 'Mało', medium: 'Normalnie', high: 'Dużo' };
const lines = [];
const row = (...c) => lines.push('| ' + c.join(' | ') + ' |');
lines.push('# Wartości efektywne parametrów rzek (params-dump-v2.cjs, realne funkcje gra/src, baza dbf0f9f8e)', '');
lines.push('## A. Rozmiary map (ROZMIAR_DIMS), etykieta wielkości, areaScale', '');
row('rozmiar', 'w×h', 'etykieta wielkości', 'areaScale');
lines.push('|---|---|---|---|');
for (const k of Object.keys(M.ROZMIAR_DIMS)) {
  const [w, h] = M.ROZMIAR_DIMS[k];
  row(k, `${w}×${h}`, M.mapSizeLabelFromDims(w, h), M.riverMapAreaScale(w, h).toFixed(3));
}
lines.push('', '## B. Parametry rzek per poziom i rozmiar (resolveRiverMapParams)', '');
row('rozmiar', 'Poziom', 'minLen', 'maxLen', 'mainCell', 'tributaryCell', 'gridTraceMinLen', 'feederMinLen', 'hardMeanderLen', 'mouthTailLen', 'minInlandFromSea', 'reliefSearchMax', 'expandSourceRadius', 'feederSourceSepMult');
lines.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const k of Object.keys(M.ROZMIAR_DIMS)) {
  const [w, h] = M.ROZMIAR_DIMS[k];
  for (const t of LEVELS) {
    const p = M.resolveRiverMapParams(t, w, h);
    row(k, LABEL[t], p.minLen, p.maxLen, p.mainCell, p.tributaryCell, p.gridTraceMinLen, p.feederMinLen, p.hardMeanderLen, p.mouthTailLen, p.minInlandFromSea, p.reliefSearchMax, p.expandSourceRadius, p.feederSourceSepMult);
  }
}
lines.push('', '## C. Stałe drzewa rzek i progi wielkości lądu', '');
lines.push(`- riverTreeMinMass() = ${M.riverTreeMinMass()}`);
lines.push(`- RIVER_TREE_LAND_PER_MAIN = ${M.RIVER_TREE_LAND_PER_MAIN}; MEDIUMS_PER_MAIN = ${M.RIVER_TREE_MEDIUMS_PER_MAIN}; SMALLS_PER_MEDIUM = ${M.RIVER_TREE_SMALLS_PER_MEDIUM}`);
lines.push(`- RIVER_TREE_SHORT_STREAM_MAX_MASS = ${M.RIVER_TREE_SHORT_STREAM_MAX_MASS}; SHORT_STREAM_MAX_LEN = ${M.RIVER_TREE_SHORT_STREAM_MAX_LEN}; MOUTH_GAP_REF_LAND_SIZE = ${M.MOUTH_GAP_REF_LAND_SIZE}; MAIN_RIVER_COAST_MOUTH_MAX_GAP = ${M.MAIN_RIVER_COAST_MOUTH_MAX_GAP}`);
lines.push(`- MAIN_RIVER_MIN_PATH_SEP = ${M.MAIN_RIVER_MIN_PATH_SEP}; RIVER_PROXIMITY_MAX_DIST = ${M.RIVER_PROXIMITY_MAX_DIST}; SHORT_RIVER_MAX_DIST_FROM_MEDIUM = ${M.SHORT_RIVER_MAX_DIST_FROM_MEDIUM}`);
lines.push(`- RIVER_INTERIOR_COVER_MIN_MASS (Q56: pokrycie wnętrza tylko dla mas od tej wielkości) = ${M.RIVER_INTERIOR_COVER_MIN_MASS}`, '');
lines.push('### C1. Limit odstępu ujść wzdłuż wybrzeża (maxMouthGapForLandSize) per masa i rozmiar mapy', '');
row('masa (pola)', 'maxMouthGap Malenki', 'maxMouthGap Mały', 'maxMouthGap Standardowy', 'maxMouthGap Duży');
lines.push('|---|---|---|---|---|');
const dimsOf = (k) => M.ROZMIAR_DIMS[k];
for (const m of [5, 8, 20, 56, 57, 100, 400, 2000]) {
  row(m, ...['malenki', 'maly', 'standardowy', 'duzy'].map((k) => M.maxMouthGapForLandSize(m, dimsOf(k)[0], dimsOf(k)[1])));
}
lines.push('', 'Limit odstępu nie zależy od poziomu „Rzeki” (brak argumentu poziomu w maxMouthGapForLandSize).', '');
lines.push('### C2. Budżet głównych want = max(1, round(masa / 140 × treeTierFactor)) — WZÓR Z KODU, nie wartość z uruchomienia', '');
lines.push('treeTierFactor jest zmienną lokalną generateRiverTree (gen-helpers.ts:13013: Mało 0,6 / Normalnie 1 / Dużo 3); tu wartości liczone tym samym wzorem.', '');
row('masa (pola)', 'want Mało', 'want Normalnie', 'want Dużo', 'minLen Standardowy Mało / Normalnie / Dużo');
lines.push('|---|---|---|---|---|');
const TF = { low: 0.6, medium: 1, high: 3 };
const std = dimsOf('standardowy');
for (const m of [5, 8, 20, 56, 57, 100, 400, 2000]) {
  const wants = LEVELS.map((t) => Math.max(1, Math.round((m / M.RIVER_TREE_LAND_PER_MAIN) * TF[t])));
  const minL = LEVELS.map((t) => M.resolveRiverMapParams(t, std[0], std[1]).minLen);
  row(m, wants[0], wants[1], wants[2], minL.join(' / '));
}
lines.push('', '## D. Cel pokrycia wnętrza masy lądu (Q56) — riverInteriorCoverGoal (realna funkcja)', '');
lines.push('avg = średnia odległość pola lądu od rzeki (w polach) do osiągnięcia; over5 = odsetek pól > 5 od rzeki dopuszczony; e = luz (0 mały ląd … 1 duży). Mapa: powierzchnia w×h.', '');
for (const k of ['malenki', 'maly', 'standardowy', 'duzy']) {
  const [w, h] = dimsOf(k);
  lines.push(`### D-${k} (${w}×${h}, powierzchnia ${w * h})`, '');
  row('masa (pola)', 'avg Mało', 'avg Normalnie', 'avg Dużo', 'over5 (wszystkie poziomy)', 'maxDist');
  lines.push('|---|---|---|---|---|---|');
  for (const m of [57, 100, 400, 930, 1100, 2000]) {
    const g = LEVELS.map((t) => M.riverInteriorCoverGoal(m, w * h, t));
    row(m, g[0].avg.toFixed(2), g[1].avg.toFixed(2), g[2].avg.toFixed(2), (g[2].over5Share * 100).toFixed(2) + '%', g[2].maxDist);
  }
  lines.push('');
}
fs.writeFileSync(path.join(outDir, 'params-effective-v2.md'), lines.join('\n') + '\n', 'utf8');
console.log(lines.join('\n'));
