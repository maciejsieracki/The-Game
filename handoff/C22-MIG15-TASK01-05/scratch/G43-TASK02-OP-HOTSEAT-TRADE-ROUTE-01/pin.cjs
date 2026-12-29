'use strict';
const fs=require('node:fs'); const crypto=require('node:crypto'); const path=require('node:path');
const dir=__dirname; const names=['RESULT.md','frozen-main.ts','frozen-interHumanDiplomacyHud.ts','frozen-diplomacyAudience.ts','frozen-diplomacyTradeBasket.ts'];
const pins=names.map(name=>{const b=fs.readFileSync(path.join(dir,name));return {path:name,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}});
fs.writeFileSync(path.join(dir,'artifact-pins.json'),JSON.stringify({key:'C22/MIG15/TASK02/G43/OP/HOTSEAT-TRADE-ROUTE/01',pins},null,2)+'\n');
console.log(JSON.stringify(pins,null,2));
