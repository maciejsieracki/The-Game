'use strict';
// Tabela K4 r2: agregacja z JSON bm-measure (wersja, tryb). Liczby z surowych rekordow.
const fs = require('node:fs');
const recs = [];
for (const f of process.argv.slice(2)) for (const r of JSON.parse(fs.readFileSync(f, 'utf8'))) recs.push(r);
const mean = xs => xs.reduce((s, x) => s + x, 0) / xs.length;
const g = new Map();
for (const r of recs) { const k = `${r.tag} shim=${r.shim} | ${r.mode}`; if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
const f1 = v => v.toFixed(1);
console.log('| wersja | tryb | n | wygrana atak/obr/limit | tury sr. | ciosy gracza (sr.) | trafienia gracza | obrazenia gracza | zabici przez gracza | ciosy komputera | trafienia komputera | obrazenia komputera | zabici przez komputer | HP obroncy koniec (sr.) | zywi atak/obr koniec (sr.) |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [k, rs] of g) {
  const [ver, mode] = k.split(' | ');
  const w = { a: 0, d: 0, c: 0 };
  for (const r of rs) { if (r.result?.capped) w.c++; else if (r.result?.winner === 'obronca') w.d++; else w.a++; }
  const defHp = rs.map(r => (r.endHp || []).filter(u => u.side === 'def').reduce((s, u) => s + u.hp, 0));
  const alive = s => rs.map(r => (r.endHp || []).filter(u => u.side === s && u.alive).length);
  console.log(`| ${ver} | ${mode} | ${rs.length} | ${w.a}/${w.d}/${w.c} | ${f1(mean(rs.map(r => r.roundsLast ?? 0)))} | ${f1(mean(rs.map(r => r.blowsAtk)))} | ${f1(mean(rs.map(r => r.hitsAtk)))} | ${f1(mean(rs.map(r => r.dmgAtk)))} | ${f1(mean(rs.map(r => r.killsAtk)))} | ${f1(mean(rs.map(r => r.blowsDef)))} | ${f1(mean(rs.map(r => r.hitsDef)))} | ${f1(mean(rs.map(r => r.dmgDef)))} | ${f1(mean(rs.map(r => r.killsDef)))} | ${f1(mean(defHp))} | ${f1(mean(alive('atk')))} / ${f1(mean(alive('def')))} |`);
}
console.log('\nKoniec per ziarno (ciosy gracza/obr, trafienia, obrazenia, zabici gracza/komputer, HP obroncy koniec, zywi atak/obr, wynik):');
for (const r of recs) {
  const hp = (r.endHp || []).filter(u => u.side === 'def');
  console.log(`${r.tag} ${r.mode} s${r.seed}: ${r.blowsAtk}/${r.blowsDef} | ${r.hitsAtk}/${r.hitsDef} | ${r.dmgAtk}/${r.dmgDef} | ${r.killsAtk}/${r.killsDef} | defHP=${hp.reduce((s, u) => s + u.hp, 0)}/${hp.reduce((s, u) => s + u.maxHp, 0)} | ${((r.endHp||[]).filter(u=>u.side==='atk'&&u.alive).length)}/${((r.endHp||[]).filter(u=>u.side==='def'&&u.alive).length)} | ${r.result?.winner ?? (r.result?.capped ? 'limit' : '?')} rund=${r.roundsLast}`);
}
