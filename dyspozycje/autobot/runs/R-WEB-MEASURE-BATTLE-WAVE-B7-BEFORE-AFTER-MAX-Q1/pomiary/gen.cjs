'use strict';
// Generuje liste zapytan probe (mode=battle) dla scenariuszy S1-S4 i ziaren 1-8.
const fs = require('fs');
const SCEN = {
  S1_lustro_piechoty: 'atk=Wojownik tyrreński:14&def=Wojownik tyrreński:14',
  S2_hybrydy_vs_piechota: 'atk=Hastati:7,Wojownik germański:7&def=Wojownik tyrreński:14',
  S3_lucznicy_vs_piechota: 'atk=Łucznik:14&def=Wojownik tyrreński:14',
  S4a_konnica_zwarciowa_vs_piechota: 'atk=Konnica:7&def=Wojownik tyrreński:14',
  S4b_rydwany_vs_piechota: 'atk=Rydwan egipski:4&def=Wojownik tyrreński:14',
};
const out = [];
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  for (const [name, q] of Object.entries(SCEN)) {
    out.push(`mode=battle&seed=${seed}&${q}&teren=Rownina&max=300000#${name}`);
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 0));
console.log('queries', out.length);
