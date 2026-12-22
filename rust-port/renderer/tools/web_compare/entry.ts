import { buildScene } from './render/scene';
import { CityRenderer } from './render/cities';
import { UnitRenderer } from './render/units';
import {
  buildTerritoryBorderGroup,
  TERRITORY_BORDER_BAND_WIDTH,
  TERRITORY_BORDER_OPACITY,
} from './render/rangeOverlay';
// Badge medallion images (R-CLAUDE-R3D-MEDALION-OBRAZY-20261222): the web
// injects them in main.ts:10361-10362 (civIconSvg(id, 40),
// leaderPortraitUrl(civId, era)). brandAssets.ts / leaderPortraits.ts load
// their files with `import.meta.glob`, which esbuild does not bundle, so the
// same pin files (the ones the Rust side bundles in assets/badge/) are
// imported directly and the two functions re-implemented 1:1 below.
import { setCityMapBadgeCivSigil, setCityMapBadgeLeaderPortrait } from './render/cityMapStatChip';
import civMapJson from './ui/icons/brand/civ-icon-map.json';
import civGrecySvg from './ui/icons/brand/civilizations/civ-grecy.svg';
import civDefaultSvg from './ui/icons/brand/civilizations/civ-default.svg';
import portraitGrecyKamien from './assets/portrety/portrait-grecy-kamien.jpg';
import portraitGrecyBraz from './assets/portrety/portrait-grecy-braz.jpg';
import portraitGrecyZelazo from './assets/portrety/portrait-grecy-zelazo.jpg';

// civIconSvg subset of the scene: the civs of `scene.json` (all 'grecy')
// and the civ-default fallback.
const CIV_SVG_BY_REL: Record<string, string> = {
  'civilizations/civ-grecy.svg': civGrecySvg,
  'civilizations/civ-default.svg': civDefaultSvg,
};
const PORTRAITS: Record<string, Partial<Record<string, string>>> = {
  grecy: { kamien: portraitGrecyKamien, braz: portraitGrecyBraz, zelazo: portraitGrecyZelazo },
};
const EPOCH_BY_ERA = ['kamien', 'braz', 'zelazo', 'antyk'];

// brandAssets.ts:50-60
function normalizeSvg(raw: string, size?: number): string {
  if (!raw) return '';
  let out = raw
    .replace(/stroke="#e8d88a"/gi, 'stroke="currentColor"')
    .replace(/stroke-width="1\.5"/g, 'stroke-width="1.5"');
  if (size != null) {
    out = out.replace(/\swidth="[^"]*"/, ` width="${size}"`);
    out = out.replace(/\sheight="[^"]*"/, ` height="${size}"`);
  }
  return out;
}
// brandAssets.ts:189-204 (findSvgRaw over CIV_SVG_BY_REL)
function civIconSvg(ikonaId: string, size: number): string {
  const map = (civMapJson as { map: Record<string, string> }).map;
  const raw = map[ikonaId] ?? map._default ?? '';
  const rel = raw.replace(/^eksport\/icons\//, '').replace(/^icons\//, '');
  const def = normalizeSvg(CIV_SVG_BY_REL['civilizations/civ-default.svg'] ?? '', size);
  if (!rel) return def;
  return normalizeSvg(CIV_SVG_BY_REL[rel] ?? '', size) || def;
}
// leaderPortraits.ts:195-207
function leaderPortraitUrl(civId: string | null | undefined, era: number): string | null {
  const key = String(civId ?? '').trim().toLowerCase();
  if (!key) return null;
  const byEpoch = PORTRAITS[key];
  if (!byEpoch) return null;
  const startIdx = Math.max(0, Math.min(EPOCH_BY_ERA.length - 1, Math.round(era) - 1));
  for (let i = startIdx; i >= 0; i--) {
    const url = byEpoch[EPOCH_BY_ERA[i]!];
    if (url) return url;
  }
  return null;
}
setCityMapBadgeCivSigil((id) => civIconSvg(id, 40));
setCityMapBadgeLeaderPortrait((civId, era) => leaderPortraitUrl(civId, era));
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
    // The badge images load asynchronously (Image.onload → repaint,
    // cityMapStatChip.ts makeCityMapBadgeSprite); the compared frame is the
    // one after every repaint, as the Rust side paints with all images.
    await new Promise((r) => setTimeout(r, 1500));
  }
  if (sc.units) {
    const units = new UnitRenderer(res.scene, map);
    units.setCityHexKeys(new Set<string>());
    units.sync(sc.units);
  }
  if (sc.territory) {
    // refreshTerritoryBorderOverlay (main.ts:15582-15616) with the scene's
    // hexKeysByOwner and colour tables (R-CLAUDE-R3D-GRANICE-STREF-20261222).
    const t = sc.territory;
    const byOwner = new Map<number, Set<string>>();
    for (const o of t.byOwner) byOwner.set(o.ownerId, new Set<string>(o.hexes));
    res.scene.add(buildTerritoryBorderGroup(
      map,
      byOwner,
      (o: number) => t.civColor[o],
      TERRITORY_BORDER_BAND_WIDTH,
      TERRITORY_BORDER_OPACITY,
      (o: number) => t.relationColor[o],
    ));
  }
  res.renderer.render(res.scene, res.camera);
  w.__PNG = canvas.toDataURL('image/png');
  w.__CAM = { pos: res.camera.position.toArray(), fov: res.camera.fov, near: res.camera.near, far: res.camera.far, bg: (res.scene.background as any)?.getHexString?.() };
  w.__DONE = true;
})().catch(e => { (window as any).__ERR = String(e && e.stack || e); });
