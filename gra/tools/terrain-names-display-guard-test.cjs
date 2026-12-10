'use strict';
/**
 * node gra/tools/terrain-names-display-guard-test.cjs
 * R-WEB-UI-TERRAIN-NAMES-AUDIT-AND-LIVE-RENDER-Q1 (K2): strażnik spójności nazw terenów w UI.
 * Panel podziału heksów (src/main.ts, lista celów ruchu) miał własną kopię mapy etykiet z
 * innym zapisem tego samego terenu ('Śnieg' zamiast 'Polarny'). Test wymusza jedno źródło
 * (src/map/terrain-names.ts -> TEREN_LABEL_PL) i brak kolejnych lokalnych kopii w main.ts.
 * Test statyczny (bez buildu, bez przeglądarki).
 */
const path = require('path');
const fs = require('fs');

const GRA = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(GRA, 'src/main.ts'), 'utf8');
const tn = fs.readFileSync(path.join(GRA, 'src/map/terrain-names.ts'), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.error('FAIL:', m); } };

ok(!/'Śnieg'/.test(main), 'main.ts nadal zawiera etykietę Śnieg (rozjazd z Polarny)');
ok(!/const terrainNames: Record<string, string>/.test(main), 'main.ts ma lokalną kopię mapy nazw terenów');
ok(/TEREN_LABEL_PL\[hex\.terenBazowy\]/.test(main), 'panel podziału heksów nie używa TEREN_LABEL_PL');
ok(/import \{ TEREN_LABEL_PL \} from '\.\/map\/terrain-names';/.test(main), 'main.ts nie importuje TEREN_LABEL_PL');
ok(/labelPl: 'Polarny'/.test(tn), 'źródło nazw: Polarny nie ma etykiety Polarny');

// Skan wszystkich plików src/**/*.ts: każda lokalna mapa etykiet z kluczem polarny musi
// mieć etykietę 'Polarny' (ta sama wartość co TEREN_LABEL_PL), a 'Śnieg' nie może wystąpić jako etykieta.
const walk = (d, ext = '.ts') => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(d, e.name), ext) : (e.name.endsWith(ext) ? [path.join(d, e.name)] : []));
const rozjazdy = [];
for (const f of walk(path.join(GRA, 'src'))) {
  const txt = fs.readFileSync(f, 'utf8');
  txt.split('\n').forEach((line, i) => {
    const m = line.match(/\bpolarny:\s*'([^']*)'/);
    if (m && m[1] !== 'Polarny') rozjazdy.push(`${path.relative(GRA, f)}:${i + 1} polarny -> '${m[1]}'`);
    if (/'Śnieg'/.test(line) && !/^\s*(\/\/|\*|\/\*\*)/.test(line)) rozjazdy.push(`${path.relative(GRA, f)}:${i + 1} etykieta 'Śnieg'`);
  });
}
ok(rozjazdy.length === 0, 'lokalne mapy nazw terenów rozjeżdżają się z Polarny: ' + rozjazdy.join('; '));

// SEANAME (Q123=A): teren przy wybrzeżu nazywa się WSZĘDZIE „Płytkie morze”.
// Etykieta „Wybrzeże” jako NAZWA TERENU nie może wystąpić w tekście dla gracza
// (literał '…' w UI/main.ts poza komentarzem). Klucz danych 'Wybrzeże' (terrain-yields.json,
// dataLabel w terrain-names.ts) jest kluczem wewnętrznym i tu nie podlega kontroli.
const textNames = fs.readFileSync(path.join(GRA, 'src/game/text-names.ts'), 'utf8');
ok(/^\s*wybrzeze: 'Płytkie morze',$/m.test(textNames), 'text-names.ts: wybrzeze nie ma etykiety „Płytkie morze”');
ok(/labelPl: 'Płytkie morze'/.test(tn), 'terrain-names.ts: PlytkieMorze nie ma etykiety „Płytkie morze”');
const wybrzezeLiteraly = [];
const uiFiles = walk(path.join(GRA, 'src/ui')).concat([path.join(GRA, 'src/main.ts')]);
for (const f of uiFiles) {
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*\*)/.test(line)) return;
    if (/'Wybrzeże'/.test(line)) wybrzezeLiteraly.push(`${path.relative(GRA, f)}:${i + 1}`);
  });
}
ok(wybrzezeLiteraly.length === 0, "etykieta 'Wybrzeże' jako nazwa terenu w UI/main.ts: " + wybrzezeLiteraly.join('; '));

// Q123 (obrona r1): literały w cudzysłowie podwójnym i backtickach też są etykietami.
const wybrzezeLiteraly2 = [];
for (const f of uiFiles) {
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*\*)/.test(line)) return;
    if (/["`]Wybrzeże["`]/.test(line)) wybrzezeLiteraly2.push(`${path.relative(GRA, f)}:${i + 1}`);
  });
}
ok(wybrzezeLiteraly2.length === 0, 'etykieta „Wybrzeże” w cudzysłowie/backtickach w UI/main.ts: ' + wybrzezeLiteraly2.join('; '));

// Dane pokazywane graczowi: pole „teren” ulepszeń (renderowane przez improvementAdapter) nie może zawierać „Wybrzeże”.
const impr = fs.readFileSync(path.join(GRA, 'data/terrain-improvements.json'), 'utf8');
const imprTeren = [...impr.matchAll(/"teren":\s*"([^"]*)"/g)].map(m => m[1]);
ok(imprTeren.length > 0 && imprTeren.every(t => !/Wybrzeże/.test(t)),
  'terrain-improvements.json: pole „teren” z „Wybrzeże”: ' + imprTeren.filter(t => /Wybrzeże/.test(t)).join('; '));

// Źródła tekstu bitwy i podsumowania przechodzą przez etykietę (surowy klucz 'plytkie_morze' nie może trafić do gracza).
const battleSrc = fs.readFileSync(path.join(GRA, 'src/battle/battleScene.ts'), 'utf8');
const summarySrc = fs.readFileSync(path.join(GRA, 'src/ui/postBattleSummary.ts'), 'utf8');
ok(/terenLabelDoWyswietlenia\(opts\.teren\)/.test(battleSrc), 'tytuł bitwy (battleScene) pokazuje surowy klucz terenu zamiast etykiety');
ok(/terenLabelDoWyswietlenia\(data\.teren\)/.test(summarySrc), 'podsumowanie bitwy pokazuje surowy klucz terenu zamiast etykiety');

// Poradnik i encyklopedia gracza: nazwa terenu „Wybrzeże” (z wielkiej litery) nie może wystąpić.
const docFiles = walk(path.join(GRA, '..', 'docs', 'PORADNIK-GRACZA'), '.md').concat(
  walk(path.join(GRA, '..', 'docs', 'encyklopedia'), '.md'),
  [path.join(GRA, '..', 'docs', 'PORADNIK-GRACZA-SPIS-TRESCI.md')]);
const docWybrzeze = [];
for (const f of docFiles.filter(x => x.endsWith('.md'))) {
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (/Wybrzeże/.test(line)) docWybrzeze.push(`${path.relative(GRA, f)}:${i + 1}`);
  });
}
ok(docWybrzeze.length === 0, 'poradnik/encyklopedia: nazwa „Wybrzeże” jako terenu: ' + docWybrzeze.join('; '));

console.log(`terrain-names-display-guard: PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
