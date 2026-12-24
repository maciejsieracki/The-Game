import { BattleScene } from './src/battle/battleScene';
const u = (id: string) => ({ id, nazwa: 'Wojownik', kategoria: 'melee', ownerColor: 0xff0000, stats: {}, hp: 10, maxHp: 10 });
(window as any).T = {
  // Klatki pętli tylko na żądanie: rAF strony trafia do kolejki, zegar bitwy stoi.
  start(deploy: boolean) {
    const q: any[] = [];
    window.requestAnimationFrame = ((f: any) => { q.push(f); return q.length; }) as any;
    const s: any = new BattleScene({ attacker: [u('a')], defender: [u('d')], teren: 'laka', manualControlAllowed: false, deploy, deployPlayerSide: 'atk' } as any);
    s.renderer.render = () => {}; // sam obraz nie zmienia kamery, a programowy WebGL jest wolny
    s.play(() => {});
    const seen: any[] = [];
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'wheel']) {
      window.addEventListener(t, (e: any) => seen.push([t, e.clientX, e.clientY, t === 'wheel' ? e.deltaY : e.button, e.isTrusted, e.target === s.canvas]), true);
    }
    (window as any).M = {
      s,
      frame(n: number) { for (let i = 0; i < n; i++) for (const f of q.splice(0)) f(1000); },
      finish() { s.finished = true; s._showEndScreen('remis'); },
      events: () => seen.splice(0),
      look: () => [s.camTarget.x, s.camTarget.z, s.camDist, s.camDistTarget],
      info: () => ({ h: s.canvas.clientHeight, manual: s._manualMode, started: s.started, deploy: s.deployPhase, end: s._endScreenShown }),
    };
    M.frame(1);
  },
};
declare const M: any;
