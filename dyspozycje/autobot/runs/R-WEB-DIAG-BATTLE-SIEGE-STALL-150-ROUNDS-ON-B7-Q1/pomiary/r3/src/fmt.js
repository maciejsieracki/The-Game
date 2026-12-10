let s = ''; process.stdin.on('data', d => s += d).on('end', () => {
  for (const l of s.split('\n')) {
    try {
      const j = JSON.parse(l); const r = j.r;
      console.log(j.label, 'seed', j.seed, 't/o', j.timedOut, 'err', j.errors.length, 'winner', r && r.winner, 'rounds', r && r.rounds, 'atk', r && r.atkOnMap, 'def', r && r.defOnMap, 'sec', j.sec);
    } catch (e) { if (l.trim()) console.log(l.slice(0, 300)); }
  }
});
