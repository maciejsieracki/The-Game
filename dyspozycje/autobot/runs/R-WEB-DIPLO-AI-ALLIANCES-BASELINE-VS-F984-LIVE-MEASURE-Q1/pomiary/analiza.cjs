'use strict';
/* ALLIANCEMEAS: analiza przebiegu (tylko odczyt z seed<S>.jsonl / summary). Uzycie:
 *   node analiza.cjs <katalog-wyjsciowy-przebiegu>   -> JSON na stdout
 * Dane: rec.dipl z runnera (diploInPage: __diploHarderMeasure.metrics() + __eraWarMeasure.state().wojneEpoki).
 * Ograniczenia (zapisane w raporcie): probkowanie co 1 ture; pokoj='sojusz' widoczny tylko poza wojna
 * (resolvePokojTrustTier zwraca undefined przy wojnie) -> sojusz w trakcie wojny pary NIE jest widoczny;
 * wejscia sojusznikow do wojny sa WYWNIOSKOWANE z probek (nie z logu zdarzen gry). */
const fs = require('fs');
const path = require('path');

const dir = process.argv[2];
const seedFile = fs.readdirSync(dir).find(f => /^seed\d+\.jsonl$/.test(f));
const rows = fs.readFileSync(path.join(dir, seedFile), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const sumFile = path.join(dir, seedFile.replace('.jsonl', '.summary.json'));
const summary = fs.existsSync(sumFile) ? JSON.parse(fs.readFileSync(sumFile, 'utf8')) : null;

const key = (a, b) => (a < b ? a + '-' + b : b + '-' + a);
const turns = [];
const state = new Map(); // tura -> Map(klucz pary -> {a,b,status,pokoj,typ,aiAi})
const wojneEpokiByTurn = new Map();
let owners = null;
let player = 0;
for (const r of rows) {
  const d = r.dipl;
  if (!d || !d.ok) continue;
  owners = d.owners;
  player = d.gracz;
  const pm = new Map();
  for (const [a, b, status, pokoj, typ, aiAi] of d.pairs) pm.set(key(a, b), { a, b, status, pokoj, typ, aiAi: !!aiAi });
  state.set(r.turn, pm);
  turns.push(r.turn);
  if (Array.isArray(d.wojneEpoki)) wojneEpokiByTurn.set(r.turn, d.wojneEpoki);
}
const aiOwners = owners.filter(o => o !== player);
const allCivs = owners.length;
const lastT = turns[turns.length - 1];

const sojusz = (pm, a, b) => { const p = pm.get(key(a, b)); return !!p && p.pokoj === 'sojusz'; };
const wojna = (pm, a, b) => { const p = pm.get(key(a, b)); return !!p && p.status === 'wojna'; };

const allianceForm = [];
const allianceEnd = [];
const aiWarStart = [];
const playerWarStart = [];
const joins = [];
const sojuszSpans = [];
const aiWarSpans = [];
const playerWarSpans = [];
const openS = new Map();
const openW = new Map();
const openP = new Map();

let prev = null;
for (const t of turns) {
  const cur = state.get(t);
  if (prev) {
    for (const [k, p] of cur) {
      const q = prev.get(k);
      if (!q) continue;
      const isA = p.pokoj === 'sojusz';
      const wasA = q.pokoj === 'sojusz';
      const isW = p.status === 'wojna';
      const wasW = q.status === 'wojna';
      if (p.aiAi) {
        if (isA && !wasA) { allianceForm.push({ para: k, tura: t }); openS.set(k, t); }
        if (!isA && wasA) { allianceEnd.push({ para: k, tura: t }); sojuszSpans.push({ para: k, od: openS.get(k), do: t, trwa: t - openS.get(k) }); openS.delete(k); }
        if (isW && !wasW) { aiWarStart.push({ para: k, tura: t }); openW.set(k, t); }
        if (!isW && wasW) { aiWarSpans.push({ para: k, od: openW.get(k), do: t, trwa: t - openW.get(k) }); openW.delete(k); }
      } else {
        if (isW && !wasW) { playerWarStart.push({ para: k, tura: t }); openP.set(k, t); }
        if (!isW && wasW) { playerWarSpans.push({ para: k, od: openP.get(k), do: t, trwa: t - openP.get(k) }); openP.delete(k); }
      }
    }
    // wejscie sojusznika do wojny (wywnioskowane): nowa wojna AI-AI (Z,E) w turze t, E byl w wojnie z F w t-1,
    // a Z mial sojusz z F w t-1 -> Z przystepuje do wojny po stronie F przeciw E.
    for (const [k, p] of cur) {
      if (!p.aiAi || p.status !== 'wojna') continue;
      const q = prev.get(k);
      if (!q || q.status === 'wojna') continue;
      for (const [Z, E] of [[p.a, p.b], [p.b, p.a]]) {
        for (const w of prev.values()) {
          if (!w.aiAi || w.status !== 'wojna') continue;
          let F = null;
          if (w.a === E) F = w.b; else if (w.b === E) F = w.a;
          if (F == null || F === Z) continue;
          if (sojusz(prev, Z, F)) joins.push({ tura: t, wchodzi: Z, przeciw: E, sojusznikF: F, para: k });
        }
      }
    }
  }
  prev = cur;
}
for (const [k, t0] of openS) sojuszSpans.push({ para: k, od: t0, do: null, trwa: lastT - t0 + 1, otwarty: true });
for (const [k, t0] of openW) aiWarSpans.push({ para: k, od: t0, do: null, trwa: lastT - t0 + 1, otwarty: true });
for (const [k, t0] of openP) playerWarSpans.push({ para: k, od: t0, do: null, trwa: lastT - t0 + 1, otwarty: true });

const snap = T => {
  let t = null;
  for (const x of turns) if (x <= T) t = x;
  if (t == null) return null;
  const pm = state.get(t);
  const alli = [...pm.values()].filter(p => p.aiAi && p.pokoj === 'sojusz').map(p => p.a + '-' + p.b);
  const wars = [...pm.values()].filter(p => p.aiAi && p.status === 'wojna').map(p => p.a + '-' + p.b);
  const pw = [...pm.values()].filter(p => (p.a === player || p.b === player) && p.status === 'wojna').map(p => (p.a === player ? p.b : p.a));
  const parent = new Map(aiOwners.map(o => [o, o]));
  const find = x => { while (parent.get(x) !== x) x = parent.get(x); return x; };
  for (const p of pm.values()) if (p.aiAi && p.pokoj === 'sojusz') { const ra = find(p.a); const rb = find(p.b); if (ra !== rb) parent.set(ra, rb); }
  const comp = new Map();
  for (const o of aiOwners) { const r0 = find(o); comp.set(r0, (comp.get(r0) || 0) + 1); }
  const sizes = [...comp.values()].filter(n => n >= 2).sort((a, b) => b - a);
  const blok = sizes[0] || 1;
  return {
    tura: t, sojuszeAIAI: alli.length, sojuszeAIAIPary: alli, wojnyAIAI: wars.length, wojnyAIAIPary: wars,
    wojnyZGraczem: pw.length, wojnyZGraczemKto: pw, blokiRozmiary: sizes, najwiekszyBlok: blok,
    najwiekszyBlokProcentWszystkich: Math.round(100 * blok / allCivs), najwiekszyBlokProcentAI: Math.round(100 * blok / aiOwners.length),
    wojneEpoki: wojneEpokiByTurn.get(t) ?? null,
  };
};
const samples = turns.map(T => snap(T));
const maxBlok = Math.max(...samples.map(s => s.najwiekszyBlok));
const maxPW = Math.max(...samples.map(s => s.wojnyZGraczem));
const maxAIWar = Math.max(...samples.map(s => s.wojnyAIAI));
const maxAlli = Math.max(...samples.map(s => s.sojuszeAIAI));
const out = {
  katalog: path.basename(dir),
  ziarno: summary ? summary.seed : null,
  tury: { pierwsza: turns[0], ostatnia: lastT, probki: turns.length, stop: summary ? summary.stop : null },
  civ: { wszystkie: allCivs, AI: aiOwners.length, gracz: player },
  ustawienia: summary ? { mapa: summary.mapSizeArg, civTypes: summary.civTypesArg, trudnosc: summary.difficultyArg, tempoKosztowJednostek: summary.unitCostPace, readback: summary.readback } : null,
  stanT20: snap(20), stanT40: snap(40), stanT60: snap(60),
  sojusze: { zawarte: allianceForm.length, zerwane: allianceEnd.length, maxJednoczesnie: maxAlli, zawarteLista: allianceForm, odcinki: sojuszSpans },
  wojnyAIAI: { starty: aiWarStart.length, maxJednoczesnie: maxAIWar, startyLista: aiWarStart, odcinki: aiWarSpans },
  wojnyZGraczem: { starty: playerWarStart.length, maxJednoczesnie: maxPW, startyLista: playerWarStart, odcinki: playerWarSpans },
  wejsciaSojusznikowDoWojny: { liczba: joins.length, lista: joins },
  blokiSojuszy: { maxRozmiar: maxBlok, maxProcentWszystkich: Math.round(100 * maxBlok / allCivs), probkiPowyzej50ProcAll: samples.filter(s => s.najwiekszyBlok * 2 > allCivs).length },
  wojneEpokiMaxJednoczesnie: Math.max(0, ...[...wojneEpokiByTurn.values()].map(v => v.length)),
  probkiSurowe: samples,
};
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
