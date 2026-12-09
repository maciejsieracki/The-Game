const fs=require("fs");
const S=process.argv[2];
for (const sd of [123,42,7,4242]) { const r=JSON.parse(fs.readFileSync(`${S}/out/run-P5G1-egipt-${sd}-hard.json`,"utf8"));
 const t8=r.perTurn.find(p=>p.turn===8); const h=(t8.humanCities||[])[0];
 const w=r.perTurn.find(p=>(p.humanCities||[])[0]&&(p.humanCities||[])[0].revoltWarning);
 console.log("seed",sd,"T8 pop",h&&h.population,"por",h&&h.porPct,"prawLines",JSON.stringify(h&&h.prawLines.map(x=>x.label+"="+x.value)),"garr",t8.lc3&&t8.lc3.garr,"firstWarn",w?w.turn:"none");
}
