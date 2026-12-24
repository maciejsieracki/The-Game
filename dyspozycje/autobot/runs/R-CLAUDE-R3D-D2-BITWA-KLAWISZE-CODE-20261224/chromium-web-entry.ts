import * as THREE from 'three';
import { BattleScene } from './src/battle/battleScene';
import { CameraController } from './src/render/camera';
const u = (id: string) => ({ id, nazwa: 'Wojownik', kategoria: 'melee', ownerColor: 0xff0000, stats: {}, hp: 10, maxHp: 10 });
(window as any).T = {
  start() {
    const c = document.createElement('canvas'); document.body.appendChild(c);
    const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 20, 20);
    const map: any = new CameraController(cam, c, { x: 0, z: 0 });
    const s: any = new BattleScene({ attacker: [u('a')], defender: [u('d')], teren: 'laka' } as any);
    const g = Math.sign;
    (window as any).M = { s, map, look() {
      s.camTarget.set(33, 0, 77); const t = s.camTarget.clone(); s._tickCameraPanKeys();
      const battle = [g(s.camTarget.x - t.x), g(s.camTarget.z - t.z)]; s.camTarget.copy(t); s._applyCamera();
      const m = map.target.clone(); map.update();
      const mv = [g(map.target.x - m.x), g(map.target.z - m.z)]; map.target.copy(m);
      const zoom = Math.round(Math.log(s.camDistTarget / s.camDist) / -Math.log(0.88)); s.camDistTarget = s.camDist;
      return { battle, map: mv, zoom, speed: s.speedIdx, bars: s.barsVisible, paused: s.paused };
    } };
  },
};
