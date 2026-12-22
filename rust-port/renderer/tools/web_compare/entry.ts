import { buildScene } from './render/scene';
import { CityRenderer } from './render/cities';
import { UnitRenderer } from './render/units';
// Extra scene input (`scene.json` of tests/gpu_web_compare.rs,
// R-CLAUDE-R3D-WEB-COMPARE-SCENY): fog sets for `setFog`, cities for
// `CityRenderer.sync` (models, stat badges, hex outlines), units for
// `UnitRenderer.sync` (tokens, stat plates). `{}` = map only.
(async () => {
  const w = (window as any);
  const map = w.__MAP;
  const sc = w.__SCENE ?? {};
  const canvas = document.getElementById('c') as HTMLCanvasElement;
  const res = await buildScene(map, canvas, w.__OPTS);
  if (sc.camera) {
    // Close-up of the cities / units scenes (R-CLAUDE-R3D-TABLICZKI-JEDNOSTEK
    // r2): the initial buildScene pose (scene.ts:3088-3090) with camDist
    // and target from the Rust test, set before the objects are synced.
    const [tx, tz] = sc.camera.target;
    const d = sc.camera.dist;
    res.camera.position.set(tx, d * 0.9, tz + d * 0.7);
    res.camera.lookAt(tx, 0, tz);
    res.camera.updateMatrixWorld();
  }
  if (sc.fog) {
    // main.ts: addExplored(explored, vis) before setFog → explored ⊇ visible.
    res.setFog(new Set<string>(sc.fog.visible), new Set<string>(sc.fog.explored));
  }
  if (sc.cities) {
    const cities = new CityRenderer(res.scene, map);
    cities.sync(sc.cities, {
      playerOwnerId: 0,
      getMapOutlineKind: (o: number) => (o === 0 ? 'player' : o === 1 ? 'war' : null),
    } as any);
  }
  if (sc.units) {
    const units = new UnitRenderer(res.scene, map);
    units.setCityHexKeys(new Set<string>());
    units.sync(sc.units);
  }
  res.renderer.render(res.scene, res.camera);
  w.__PNG = canvas.toDataURL('image/png');
  w.__CAM = { pos: res.camera.position.toArray(), fov: res.camera.fov, near: res.camera.near, far: res.camera.far, bg: (res.scene.background as any)?.getHexString?.() };
  w.__DONE = true;
})().catch(e => { (window as any).__ERR = String(e && e.stack || e); });
