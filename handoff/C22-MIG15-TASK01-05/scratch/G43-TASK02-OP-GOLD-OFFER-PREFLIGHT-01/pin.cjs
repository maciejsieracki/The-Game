'use strict';
const fs=require('node:fs'); const crypto=require('node:crypto'); const path=require('node:path');
const dir=__dirname; const names=['preflight.cjs','test.cjs','README.md','frozen-diplomacyTradeBasket.ts','input-9726-result.json'];
const pins=names.map(name=>{const b=fs.readFileSync(path.join(dir,name));return {path:name,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}});
fs.writeFileSync(path.join(dir,'artifact-pins.json'),JSON.stringify({key:'C22/MIG15/TASK02/G43/OP/GOLD-OFFER-PREFLIGHT/01',pins},null,2)+'\n');
console.log(JSON.stringify(pins,null,2));
