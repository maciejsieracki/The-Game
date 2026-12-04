const fs = require('fs');
const [ctrlF, saveF] = process.argv.slice(2);
const C = JSON.parse(fs.readFileSync(ctrlF, 'utf8'));
const S = JSON.parse(fs.readFileSync(saveF, 'utf8'));
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
function diffKeys(a, b) {
  const out = [];
  if (!a || !b) return ['NO-DATA'];
  for (const k of Object.keys(a)) if (!eq(a[k], b[k])) out.push(k);
  return out;
}
console.log('save has aidiag pre:', !!(S.pre && S.pre.aidiag), 'post:', !!(S.post && S.post.aidiag), 'saveInfo', JSON.stringify(S.saveInfo));
// 1) persistence check: pre (before save) vs post (after load), same run
console.log('PRE vs POST (save run) keys differing:', JSON.stringify(diffKeys(S.pre && S.pre.aidiag, S.post && S.post.aidiag)));
// 2) control vs save per turn
for (const t of Object.keys(C.perTurn).filter((k) => /^\d+$/.test(k))) {
  const c = C.perTurn[t] && C.perTurn[t].aidiag;
  const s = S.perTurn[t] && S.perTurn[t].aidiag;
  console.log('t' + t, 'keys differing control vs save:', JSON.stringify(diffKeys(c, s)));
}
