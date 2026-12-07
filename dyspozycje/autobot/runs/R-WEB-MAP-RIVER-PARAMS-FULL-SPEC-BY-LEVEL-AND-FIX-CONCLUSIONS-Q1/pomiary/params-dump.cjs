'use strict';
// R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1: wartosci efektywne parametrow rzek
// (wywolania REALNYCH funkcji gra/src przez bundle esbuild).
// Uzycie: node params-dump.cjs <katalog-gra-w-worktree> <katalog-wyjscia>
const path = require('path');
const fs = require('fs');
const esbuild = require(process.env.ESBUILD_PATH);
const here = __dirname;
const gra = process.argv[2];
const outDir = process.argv[3];
const bundle = path.join(outDir, 'params-bundle.cjs');
esbuild.buildSync({
  entryPoints: [path.join(here, 'params-entry.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent',
});
const M = require(bundle);
const LEVELS = ['low', 'medium', 'high'];
const LABEL = { low: 'Mało', medium: 'Normalnie', high: 'Dużo' };
const lines = [];
const row = (...c) => lines.push('| ' + c.join(' | ') + ' |');
lines.push('# Wartości efektywne parametrów rzek (params-dump.cjs, realne funkcje gra/src)', '');
lines.push('## A. Rozmiary map (ROZMIAR_DIMS), etykieta wielkości, areaScale', '');
row('rozmiar', 'w×h', 'etykieta wielkości', 'areaScale');
lines.push('|---|---|---|---|');
for (const k of Object.keys(M.ROZMIAR_DIMS)) {
  const [w, h] = M.ROZMIAR_DIMS[k];
  row(k, `${w}×${h}`, M.mapSizeLabelFromDims(w, h), M.riverMapAreaScale(w, h).toFixed(3));
}
lines.push('', '## B. Parametry rzek per poziom i rozmiar (resolveRiverMapParams)', '');
row('rozmiar', 'Poziom', 'minLen', 'maxLen', 'mainCell', 'tributaryCell', 'gridTraceMinLen', 'feederMinLen', 'hardMeanderLen', 'mouthTailLen', 'minInlandFromSea');
lines.push('|---|---|---|---|---|---|---|---|---|---|---|');
for (const k of Object.keys(M.ROZMIAR_DIMS)) {
  const [w, h] = M.ROZMIAR_DIMS[k];
  for (const t of LEVELS) {
    const p = M.resolveRiverMapParams(t, w, h);
    row(k, LABEL[t], p.minLen, p.maxLen, p.mainCell, p.tributaryCell, p.gridTraceMinLen, p.feederMinLen, p.hardMeanderLen, p.mouthTailLen, p.minInlandFromSea);
  }
}
lines.push('', '## C. Stałe drzewa rzek i progi wielkości lądu', '');
lines.push(`- riverTreeMinMass() = ${M.riverTreeMinMass()}`);
lines.push(`- RIVER_TREE_LAND_PER_MAIN = ${M.RIVER_TREE_LAND_PER_MAIN}; MEDIUMS_PER_MAIN = ${M.RIVER_TREE_MEDIUMS_PER_MAIN}; SMALLS_PER_MEDIUM = ${M.RIVER_TREE_SMALLS_PER_MEDIUM}`);
lines.push(`- RIVER_TREE_SHORT_STREAM_MAX_MASS = ${M.RIVER_TREE_SHORT_STREAM_MAX_MASS}; SHORT_STREAM_MAX_LEN = ${M.RIVER_TREE_SHORT_STREAM_MAX_LEN}; MOUTH_GAP_REF_LAND_SIZE = ${M.MOUTH_GAP_REF_LAND_SIZE}; MAIN_RIVER_COAST_MOUTH_MAX_GAP = ${M.MAIN_RIVER_COAST_MOUTH_MAX_GAP}`);
lines.push(`- MAIN_RIVER_MIN_PATH_SEP = ${M.MAIN_RIVER_MIN_PATH_SEP}; RIVER_PROXIMITY_MAX_DIST = ${M.RIVER_PROXIMITY_MAX_DIST}; SHORT_RIVER_MAX_DIST_FROM_MEDIUM = ${M.SHORT_RIVER_MAX_DIST_FROM_MEDIUM}`, '');
lines.push('### C1. Limit odstępu ujść wzdłuż wybrzeża (maxMouthGapForLandSize) i budżet głównych (want) per masa', '');
lines.push('want = max(1, round(masa / 140 × treeTierFactor)); treeTierFactor (odczyt z generateRiverTree): Mało 0,6 / Normalnie 1 / Dużo 3. Limit odstępu nie zależy od poziomu.', '');
row('masa (hexy)', 'maxMouthGap Standardowy', 'maxMouthGap Mały', 'want Mało', 'want Normalnie', 'want Dużo', 'minLen Mało / Normalnie / Dużo (Standardowy)');
lines.push('|---|---|---|---|---|---|---|');
const TF = { low: 0.6, medium: 1, high: 3 };
const std = M.ROZMIAR_DIMS.standardowy;
const small = M.ROZMIAR_DIMS.maly;
for (const m of [5, 8, 20, 56, 57, 100, 400, 2000]) {
  const wants = LEVELS.map((t) => Math.max(1, Math.round((m / M.RIVER_TREE_LAND_PER_MAIN) * TF[t])));
  const minL = LEVELS.map((t) => M.resolveRiverMapParams(t, std[0], std[1]).minLen);
  row(m, M.maxMouthGapForLandSize(m, std[0], std[1]), M.maxMouthGapForLandSize(m, small[0], small[1]), wants[0], wants[1], wants[2], minL.join(' / '));
}
fs.writeFileSync(path.join(outDir, 'params-effective.md'), lines.join('\n') + '\n', 'utf8');
console.log(lines.join('\n'));
