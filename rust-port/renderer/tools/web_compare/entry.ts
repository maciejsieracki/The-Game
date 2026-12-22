import { buildScene } from './render/scene';
(async () => {
  const w = (window as any);
  const map = w.__MAP;
  const canvas = document.getElementById('c') as HTMLCanvasElement;
  const res = await buildScene(map, canvas, w.__OPTS);
  res.renderer.render(res.scene, res.camera);
  w.__PNG = canvas.toDataURL('image/png');
  w.__CAM = { pos: res.camera.position.toArray(), fov: res.camera.fov, near: res.camera.near, far: res.camera.far, bg: (res.scene.background as any)?.getHexString?.() };
  w.__DONE = true;
})().catch(e => { (window as any).__ERR = String(e && e.stack || e); });
