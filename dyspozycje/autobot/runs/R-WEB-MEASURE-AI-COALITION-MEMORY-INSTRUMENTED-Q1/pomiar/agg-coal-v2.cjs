'use strict';
// Agregacja [COALDBG] v2 (wiersz na KAZDA ture, wszystkie warunki naraz). Uzycie: node agg-coal-v2.cjs <coaldbg.jsonl> [coalstate.jsonl] [dziennik-koalicji.jsonl]
const fs = require('fs');
const rd = f => (f && fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim().startsWith('{')).map(l => JSON.parse(l)) : []);
const rows = rd(process.argv[2]).filter(r => r.warunki);
const st = rd(process.argv[3]);
const dz = rd(process.argv[4]);
const hist = {};
const first = {};
const cnt = { lider: 0, poziomOk: 0, kand2: 0, zero2: 0, sumaOk: 0, tura40: 0 };
let maxRatio = 0, maxRatioT = null, maxZero = 0, maxZeroT = null, maxSuma = 0, maxSumaT = null;
const events = [];
for (const r of rows) {
  hist[r.powod] = (hist[r.powod] || 0) + 1;
  (first[r.powod] = first[r.powod] === undefined ? r.t : first[r.powod]);
  const w = r.warunki;
  if (w.lider) cnt.lider++;
  if (w.poziomOk) cnt.poziomOk++;
  if (w.nKandydatowB >= 2) cnt.kand2++;
  if (w.nZeroZaufanieBezUmow >= 2) cnt.zero2++;
  if (w.sumaDoGracza !== null && w.sumaDoGracza > 0.8) cnt.sumaOk++;
  if (w.turaPowyzej40) cnt.tura40++;
  if ((r.stosunekGraczaDoMaxAi || 0) > maxRatio) { maxRatio = r.stosunekGraczaDoMaxAi; maxRatioT = r.t; }
  if (w.nZeroZaufanie > maxZero) { maxZero = w.nZeroZaufanie; maxZeroT = r.t; }
  if ((w.sumaDoGracza || 0) > maxSuma) { maxSuma = w.sumaDoGracza; maxSumaT = r.t; }
  if (r.zdarzenie !== 'brak' || r.ostrz || (r.wypowiedz && r.wypowiedz.length) || (r.nowy && !r.prev) || (r.prev && !r.nowy)) {
    events.push({ t: r.t, zdarzenie: r.zdarzenie, ostrz: r.ostrz, wypowiedz: r.wypowiedz, prev: r.prev && r.prev.uczestnicy, nowy: r.nowy && { uczestnicy: r.nowy.uczestnicy, turaOstrzezenia: r.nowy.turaOstrzezenia, turaWojny: r.nowy.turaWojny, wypowiedzieli: r.nowy.wypowiedzieli } });
  }
}
const out = {
  wiersze: rows.length,
  zakresTur: rows.length ? [rows[0].t, rows[rows.length - 1].t] : null,
  trudnosc: rows.length ? rows[0].warunki.difficulty : null,
  histogramPowodow: hist,
  pierwszaTuraPowodu: first,
  turyZWarunkiem: cnt,
  maksStosunekGraczaDoNajsilniejszejAi: { wartosc: maxRatio, tura: maxRatioT, progLidera: 1.2 },
  maksLiczbaAiZZerowymZaufaniem: { liczba: maxZero, tura: maxZeroT },
  maksSumaTopKandydatowDoGracza: { wartosc: maxSuma, tura: maxSumaT, prog: 0.8 },
  zdarzeniaKoalicji: events,
  dziennikGracza: dz,
  maxLiczbaWpisowPamieciWspolnejWojny: Math.max(0, ...rows.map(r => Object.keys(r.memoria || {}).length)),
  stanKoalicjiPoTurze: st.filter((s, i) => i === 0 || JSON.stringify(s.coal) !== JSON.stringify(st[i - 1].coal)).map(s => ({ turn: s.turn, coal: s.coal })),
};
console.log(JSON.stringify(out, null, 2));
