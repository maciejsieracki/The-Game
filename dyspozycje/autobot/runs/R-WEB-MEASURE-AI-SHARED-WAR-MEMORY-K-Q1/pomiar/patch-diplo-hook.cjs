// Pomiarowa poprawka KOPII bundla (poza repo): haczyk startGame przekazuje diplomacyWarLevel do advanced.
// Ta sama poprawka w base i cand; logika gry nietknięta.
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
const sig = "kosztJednostekPace?: 'niski' | 'normalny' | 'wysoki'; difficulty?: 'latwy' | 'normalny' | 'trudny' }): void";
const sigNew = "kosztJednostekPace?: 'niski' | 'normalny' | 'wysoki'; difficulty?: 'latwy' | 'normalny' | 'trudny'; diplomacyWarLevel?: 'latwa' | 'normalna' | 'trudna' }): void";
const anc = "kulturaReligiaLevelAI: o.kulturaReligiaLevelAI,\n          };";
const ancNew = "kulturaReligiaLevelAI: o.kulturaReligiaLevelAI,\n            diplomacyWarLevel: o.diplomacyWarLevel ?? 'latwa',\n          };";
if (s.split(sig).length !== 2 || s.split(anc).length !== 2) throw new Error('anchor not unique');
s = s.replace(sig, sigNew).replace(anc, ancNew);
fs.writeFileSync(f, s);
console.log('patched', f);
