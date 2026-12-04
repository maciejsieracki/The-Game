const fs = require('fs');
const [ctrlF, saveF] = process.argv.slice(2);
const C = JSON.parse(fs.readFileSync(ctrlF, 'utf8'));
const S = JSON.parse(fs.readFileSync(saveF, 'utf8'));
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
function agg(ca, sa, label) {
  const keyCount = {};
  const samples = {};
  const n = Math.max(ca.length, sa.length);
  for (let i = 0; i < n; i++) {
    const a = ca[i] || {}; const b = sa[i] || {};
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      if (!eq(a[k], b[k])) {
        keyCount[k] = (keyCount[k] || 0) + 1;
        if (!samples[k]) samples[k] = String(JSON.stringify(a[k])).slice(0, 90) + ' | ' + String(JSON.stringify(b[k])).slice(0, 90) + ' [city ' + (a.id || b.id) + ']';
      }
    }
  }
  console.log('== ' + label + ' cities ctrl=' + ca.length + ' save=' + sa.length);
  for (const k of Object.keys(keyCount)) console.log('  ' + k + ' x' + keyCount[k] + ': ' + samples[k]);
}
for (const t of ['25', '26', '27']) {
  agg(C.perTurn[t].aidiag.cities, S.perTurn[t].aidiag.cities, 'turn ' + t + ' CONTROL vs SAVE');
}
agg(S.pre.aidiag.cities, S.post.aidiag.cities, 'SAVE run PRE vs POST');
