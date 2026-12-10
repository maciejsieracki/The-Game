'use strict';
// Generuje zapytania sondy ambush-measure: scenariusze zasadzki (amb=def: obronca zaskoczony, atakujacy zastawia w C) i kontrola bez zasadzki (amb=none); ziarna 1-8; teren Rownina; maksimum.
const fs = require('fs');
const SCEN = {
  A_piechota_vs_piechota: 'atk=Wojownik tyrreński:14&def=Wojownik tyrreński:14',
  B_konnica_luk_vs_piechota: 'atk=Konnica:7,Łucznik:7&def=Wojownik tyrreński:14',
};
const out = [];
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  for (const [name, q] of Object.entries(SCEN)) {
    for (const amb of ['def', 'none']) out.push(`seed=${seed}&${q}&teren=Rownina&amb=${amb}&max=300000#${name}#amb=${amb}`);
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 0));
console.log('queries', out.length);
