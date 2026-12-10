const fs=require('fs');
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const target=process.argv[3];
const byId=new Map();p.nodes.forEach(n=>byId.set(n.id,n));
const parent=new Map();p.nodes.forEach(n=>(n.children||[]).forEach(c=>parent.set(c,n.id)));
const self=new Map();for(let i=0;i<p.samples.length;i++)self.set(p.samples[i],(self.get(p.samples[i])||0)+(p.timeDeltas[i]||0));
const agg={};
for(const [id,t] of self){const n=byId.get(id);if(n.callFrame.functionName!==target)continue;
  let cur=parent.get(id);const chain=[];let depth=0;while(cur&&depth<4){const c=byId.get(cur).callFrame;chain.push(c.functionName+':'+c.lineNumber);cur=parent.get(cur);depth++;}
  const k=chain.join(' < ');agg[k]=(agg[k]||0)+t;}
for(const [k,t] of Object.entries(agg).sort((a,b)=>b[1]-a[1]).slice(0,8))console.log((t/1000).toFixed(0).padStart(7),'ms',k);
