'use strict';
// Konczy przebiegi, w ktorych bunt (transfer miasta gracza na -99) zdarzyl sie >= 3 tury temu (dane zapisane, dalsze tury bez sensu).
const fs = require('fs');
const OUT = '/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/lc3q/out';
function pids() {
  const res = [];
  for (const p of fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x))) {
    try {
      const cmd = fs.readFileSync(`/proc/${p}/cmdline`, 'utf8').split('\0');
      if (!cmd.some((c) => c.endsWith('runner.cjs'))) continue;
      const env = fs.readFileSync(`/proc/${p}/environ`, 'utf8').split('\0');
      const L = (env.find((e) => e.startsWith('LABEL=')) || '').slice(6);
      const seed = cmd[cmd.indexOf('--seed') + 1], diff = cmd[cmd.indexOf('--diff') + 1];
      res.push({ pid: +p, L, seed, diff });
    } catch (e) { /* ignore */ }
  }
  return res;
}
setInterval(() => {
  for (const x of pids()) {
    const f = `${OUT}/run-${x.L}-egipt-${x.seed}-${x.diff}.json`;
    try {
      const r = JSON.parse(fs.readFileSync(f, 'utf8'));
      let rt = null;
      for (const p of r.perTurn) if (p.owner) for (const o of p.owner) if (o.newOwner === -99 && o.oldOwner === 0 && rt === null) rt = o.turn;
      const last = r.perTurn[r.perTurn.length - 1].turn;
      if (rt !== null && last >= rt + 3) { process.kill(x.pid, 'SIGTERM'); require('child_process').exec("for p in $(pgrep -f 'chrome.*--headless'); do pp=$(ps -o ppid= -p $p | tr -d ' '); [ \"$pp\" = 1 ] && kill $p; done"); fs.appendFileSync(`${OUT}/killed.txt`, `${x.L} ${x.seed} ${x.diff} killed after revolt T${rt} at T${last}\n`); }
    } catch (e) { /* plik w trakcie zapisu */ }
  }
}, 15000);
