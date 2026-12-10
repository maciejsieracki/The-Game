const fs=require('fs');
for(const f of process.argv.slice(2)){
  const recs=fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(JSON.parse);
  for (const lv of [...new Set(recs.map(r=>r.level))]) {
    const g=recs.filter(r=>r.level===lv);
    const rm={main:0,medium:0,tributary:0,short:0},cl={t:0,d:0};let mx=[0,0];
    for(const r of g){if(r.removed)for(const k in rm)rm[k]+=r.removed[k];if(r.clearance){cl.t+=r.clearance.trimmedCells;cl.d+=r.clearance.droppedBranches;}if(r.attempts){mx[0]=Math.max(mx[0],r.attempts.mainTraceMax);mx[1]=Math.max(mx[1],r.attempts.treeBuildMax);}}
    const ms=g.map(r=>r.ms);
    console.log(f,lv,'n',g.length,'removed',JSON.stringify(rm),'R3e trimmed/dropped',cl.t,cl.d,'max attempts main/tree',mx.join('/'),'ms avg',(ms.reduce((a,b)=>a+b,0)/ms.length).toFixed(0),'min',Math.min(...ms),'max',Math.max(...ms));
  }
}
