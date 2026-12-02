'use strict';
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const repo=process.argv[2], web='07d2fbd72f758705f8e1d59cc4968027ffbafe75', rust='dc287e5411a1547a474e63bb9e00416fd304275d';
const show=(rev,path)=>execFileSync('git',['-C',repo,'show',`${rev}:${path}`],{encoding:'buffer',maxBuffer:1<<26});
const files=['units.json','buildings.json','econ-params.json','civ-matrix.json','wonders.json','society-params.json'];
for(const f of files){const a=show(web,`gra/data/${f}`),b=show(rust,`rust-port/engine/data/${f}`);console.log(JSON.stringify({file:f,webSha256:createHash('sha256').update(a).digest('hex'),rustSha256:createHash('sha256').update(b).digest('hex'),byteIdentical:a.equals(b),webBytes:a.length,rustBytes:b.length}));}
