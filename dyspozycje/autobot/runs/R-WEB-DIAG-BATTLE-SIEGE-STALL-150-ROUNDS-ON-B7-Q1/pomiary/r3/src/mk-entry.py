import os
os.chdir('/home/user/vb-siege-r3/gra/tools')
s = open('battle-defeat-survivor-retreat-browser-entry.ts').read()
inst = '''
// R3 TRACER (kopia poza repo): log galezi aktywacji dla wybranych jednostek w rundach TR_FROM..TR_TO.
const TR_FROM = Number(q.get('trfrom') ?? '28'), TR_TO = Number(q.get('trto') ?? '50');
const WATCH = new Set((q.get('watch') ?? 'atk10,atk11,atk12').split(','));
const trace: any[] = [];
(window as any).__trace = trace;
const idOf = (u: any) => String(u?.bu?.id);
const watching = (u: any) => WATCH.has(idOf(u)) && scene.roundNo >= TR_FROM && scene.roundNo <= TR_TO;
const pos = (u: any) => u.q + ',' + u.r;
function wrap(name: string, fmtArgs?: (a: any[]) => any, fmtRet?: (r: any) => any) {
  const orig = scene[name];
  if (typeof orig !== 'function') { trace.push({ missing: name }); return; }
  scene[name] = function (this: any, ...args: any[]) {
    const ru = args[0];
    const w = ru && ru.bu && watching(ru);
    if (w) trace.push({ rn: scene.roundNo, u: idOf(ru), fn: name, at: pos(ru), ml: ru.moveLeft, ...(fmtArgs ? { a: fmtArgs(args) } : {}) });
    const r = orig.apply(this, args);
    if (w && fmtRet) trace.push({ rn: scene.roundNo, u: idOf(ru), fn: name + ':ret', r: fmtRet(r) });
    return r;
  };
}
wrap('_activateUnit');
wrap('_engagedLockStep', undefined, r => r);
wrap('_executeGroupDoctrineStep', undefined, r => r);
wrap('_trySiegeTowerClimb', undefined, r => r);
wrap('_siegeInfantryToTowerStep', undefined, r => r);
wrap('_rangedAction');
wrap('_rangedForwardStep');
wrap('_bestForwardStep', a => ({ nearest: idOf(a[1]) + '@' + pos(a[1]) }), r => r);
wrap('_rangedFiringStepStaysBehindMelee', a => ({ col: a[1] }), r => r);
wrap('_compactAttackAllowsStep', a => ({ col: a[1] }), r => r);
wrap('_firstStepAlongPathToAttack', undefined, r => r);
wrap('_doMove', a => ({ to: a[1] + ',' + a[2] }));
wrap('_doAttack', a => ({ tgt: idOf(a[1]) + '@' + pos(a[1]) }));
wrap('_nearestEnemy', undefined, r => r ? idOf(r) + '@' + pos(r) : null);
wrap('_fullMoveRuleActive', undefined, r => r);
wrap('_siegeMoveRefused', a => ({ c: a[1], r: a[2] }), r => r);
'''
s = s.replace("const api: any = { ready: true", inst + "\nconst api: any = { ready: true")
s = s.replace("api.done = true;", "api.trace = trace; api.done = true;", 1)
open('r3-siege-entry.ts', 'w').write(s)
h = open('/home/user/vb-siege-r2/gra/tools/r2-siege-entry.html').read().replace('r2-siege', 'r3-siege')
open('r3-siege-entry.html', 'w').write(h)
print('ok')
