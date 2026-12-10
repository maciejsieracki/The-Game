const fs=require('fs');
const f=process.argv[2];
const p=JSON.parse(fs.readFileSync(f,'utf8'));
const byId=new Map();p.nodes.forEach(n=>byId.set(n.id,n));
const self=new Map();
const dt=p.timeDeltas;const samples=p.samples;
for(let i=0;i<samples.length;i++){self.set(samples[i],(self.get(samples[i])||0)+(dt[i]||0));}
const agg={};
for(const [id,t] of self){const n=byId.get(id);const k=n.callFrame.functionName+':'+n.callFrame.lineNumber;agg[k]=(agg[k]||0)+t;}
const tot=Object.values(agg).reduce((a,b)=>a+b,0);
const top=Object.entries(agg).sort((a,b)=>b[1]-a[1]).slice(0,22);
console.log('total ms',(tot/1000).toFixed(0));
for(const [k,t] of top)console.log((t/1000).toFixed(0).padStart(8),'ms',(100*t/tot).toFixed(1).padStart(5)+'%',k);
