import { buildScene } from './render/scene';
import * as THREE from 'three';
// Map objects of main.ts (R-CLAUDE-R3D-WEB-COMPARE-SCENY-2): the same pin
// modules main.ts imports (main.ts:718-722, :729-731, :857-858, :885-902,
// :1420, :1470); main.ts itself is not bundled (DOM / game state), its
// functions are re-implemented 1:1 below.
import { buildStyledResourceOverlay } from './render/styleResources';
import { collapseToMergedMesh, countMeshesInGroup } from './render/mergeDecor';
import { visibleZloze } from './map/deposit-era';
import { computeRoadMask } from './map/road-network';
import { hexHasRoad } from './map/road-movement';
import { buildWioska, buildObozBarbarzyncow, WIOSKA_OBOZ_LAYOUT } from './render/wioska-oboz';
import { buildImprovementSectored, SECTOR_R_ELEVATED, type SectorReliefOpts } from './render/improvements';
import { foodLayerFromAnimalDeposit, hexSuppressesDepositOverlay, improvementKeysForHex } from './game/terrain-improvements';
import { GAME_MAP_RENDER_STYLE, reliefSurfaceSampler } from './render/mapRenderStyle';
import { HEX_R, axialToWorld, worldToAxial } from './render/hexutil';
import { isWaterTerrain } from './units/setup';
import { preservesHillRelief } from './game/relief-preserving-improvements';
import { Nakladka, TerenBazowy } from './types/hex';
import { CameraController } from './render/camera';
import { CityRenderer } from './render/cities';
import { WonderRenderer } from './render/wonderRenderer';
import { UnitRenderer } from './render/units';
import { syncWorkerFieldOverlay } from './render/workerFieldOverlay';
import { buildCityOkolicaOverlayGroup } from './render/cityOkolicaOverlay';
import {
  buildRangeOverlayGroup,
  buildTerritoryBorderGroup,
  CULTURE_RANGE_STYLE,
  RELIGION_RANGE_STYLE,
  TERRITORY_BORDER_BAND_WIDTH,
  TERRITORY_BORDER_OPACITY,
} from './render/rangeOverlay';
import { buildCityOkolicaOverlayGroup } from './render/cityOkolicaOverlay';
import { buildWorkerFieldOverlayGroup } from './render/workerFieldOverlay';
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

// ---------------------------------------------------------------------------
// main.ts map objects (pin 07d2fbd72), for `scene.json` `mapObjects: true`.
// Snapshot of one frame: `placedImprovements` = `hex.ulepszenia` (as the
// Rust DTO), `showResourceDepositOverlay = true`, `overlayDepositEra = 1`,
// `isLamaDepositVisibleForCiv` = true (Rust `ExternalInputs` of the test),
// no fog. Hills with terraces are not used by the scenes; `hills`
// (R-CLAUDE-R3D-SCENY-3) uses hills without terraces, `depositEra` from scene.json.
// ---------------------------------------------------------------------------
function addMapObjects(scene: THREE.Scene, map: any, units: UnitRenderer, depositEra: number = 1): void {
  const keyOf = (q: number, r: number) => `${q},${r}`;
  const placed = (k: string): string[] | undefined => map.hexes[k]?.ulepszenia ?? undefined;
  // main.ts:3051-3094 compactDepositAtEdge
  const DEPOSIT_EDGE_R = 0.62, DEPOSIT_TARGET_SPAN = 0.55;
  const DEPOSIT_EDGE_R_ELEVATED = 0.80, DEPOSIT_TARGET_SPAN_ELEVATED = 0.34;
  function compactDepositAtEdge(ov: THREE.Group, x: number, z: number, baseY: number, rotY: number,
    surfaceY: ((x: number, z: number) => number) | null = null): void {
    const edgeR = (surfaceY ? DEPOSIT_EDGE_R_ELEVATED : DEPOSIT_EDGE_R) * HEX_R;
    const targetSpan = surfaceY ? DEPOSIT_TARGET_SPAN_ELEVATED : DEPOSIT_TARGET_SPAN;
    let half = 0;
    const bb = new THREE.Box3().setFromObject(ov);
    if (!bb.isEmpty()) {
      const cx = (bb.min.x + bb.max.x) / 2;
      const cz = (bb.min.z + bb.max.z) / 2;
      const maxSpan = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) || 1;
      for (const ch of ov.children) {
        const geo = (ch as THREE.Mesh).geometry;
        if (geo) geo.translate(-cx, 0, -cz);
      }
      const depositDisplayScale = (ov.userData.depositDisplayScale as number) || 1;
      const scale = Math.min(0.6, (targetSpan * HEX_R) / maxSpan) * depositDisplayScale;
      ov.scale.setScalar(scale);
      half = (maxSpan * scale) / 2;
    }
    let relief = 0;
    if (surfaceY) {
      relief = Infinity;
      for (const dx of [-half, 0, half]) {
        for (const dz of [-half, 0, half]) relief = Math.min(relief, surfaceY(dx, -edgeR + dz));
      }
      relief = Number.isFinite(relief) ? Math.max(0, relief) : 0;
    }
    ov.position.set(x, baseY + relief + 0.01, z - edgeR);
    ov.rotation.y = rotY;
  }
  // main.ts:3100-3110 (lama visible, see above)
  function isDepositOverlaySuppressed(n: Nakladka | undefined): boolean {
    if (!n) return false;
    return n === Nakladka.ZlozeBydla || n === Nakladka.ZlozeOwiec;
  }
  // main.ts:3126-3137
  function mergedImprovementLayers(hexKey: string): string[] {
    const hex = map.hexes[hexKey];
    if (!hex) return [];
    const keys = new Set<string>(improvementKeysForHex(hex));
    const depositLayer = foodLayerFromAnimalDeposit(hex.nakladka);
    if (depositLayer) keys.add(depositLayer);
    for (const k of placed(hexKey) ?? []) keys.add(k);
    return [...keys];
  }
  const OVERLAY_COLLAPSE_MIN_MESHES = 7;
  // main.ts:3233-3264 rebuildResourceOverlays
  for (const hex of Object.values(map.hexes) as any[]) {
    if (isWaterTerrain(hex.terenBazowy)) continue;
    const hasNakladka = hex.nakladka && hex.nakladka !== Nakladka.Brak && hex.nakladka !== Nakladka.Las;
    const zlozeShown = visibleZloze(hex, depositEra);
    if (!hasNakladka && !zlozeShown) continue;
    const hexKey = keyOf(hex.coords.q, hex.coords.r);
    if (isDepositOverlaySuppressed(hex.nakladka)) continue;
    if (hexSuppressesDepositOverlay(hex, placed(hexKey))) continue;
    const ov = buildStyledResourceOverlay(hex.nakladka, GAME_MAP_RENDER_STYLE, zlozeShown);
    if (!ov) continue;
    if (countMeshesInGroup(ov) >= OVERLAY_COLLAPSE_MIN_MESHES) collapseToMergedMesh(ov);
    const { x, z } = axialToWorld(hex.coords.q, hex.coords.r, HEX_R);
    const topY = units.topYAt(hex.coords.q, hex.coords.r);
    const relief = reliefSurfaceSampler(hex.terenBazowy, hex.coords.q, hex.coords.r, map.seed, HEX_R);
    compactDepositAtEdge(ov, x, z, topY, hex.coords.q * 1.3 + hex.coords.r * 0.7, relief);
    ov.matrixAutoUpdate = false; ov.updateMatrix();
    scene.add(ov);
  }
  // main.ts:16838-16875 keepsReliefUnderImprovement / improvementReliefOpts / improvementMeshPlacement
  function keepsReliefUnderImprovement(hexKey: string, layers: readonly string[]): boolean {
    const hex = map.hexes[hexKey];
    if (!hex || layers.length === 0) return false;
    const teren = hex.terenBazowy;
    if (teren !== TerenBazowy.Wzgorza && teren !== TerenBazowy.Gory) return false;
    if (layers.includes('tarasy')) return false;
    const foodOnForest = hex.nakladka === Nakladka.Las && layers.some(k => k === 'farma' || k === 'bydlo');
    if (foodOnForest) return false;
    return preservesHillRelief(layers);
  }
  function improvementReliefOpts(q: number, r: number, layers: readonly string[]): SectorReliefOpts {
    const hexKey = keyOf(q, r);
    if (!keepsReliefUnderImprovement(hexKey, layers)) return {};
    const hex = map.hexes[hexKey]!;
    const surfaceY = reliefSurfaceSampler(hex.terenBazowy, q, r, map.seed, HEX_R);
    if (!surfaceY) return {};
    return { sectorR: SECTOR_R_ELEVATED, surfaceY };
  }
  function improvementMeshPlacement(q: number, r: number, layers: readonly string[]): number {
    const hex = map.hexes[keyOf(q, r)];
    const topY = units.topYAt(q, r);
    if (!hex) return topY + 0.01;
    if (layers.includes('tarasy') && hex.terenBazowy === TerenBazowy.Wzgorza) return topY;
    return topY + 0.01;
  }
  const hexHasRoadAt = (q: number, r: number) => {
    const hex = map.hexes[keyOf(q, r)];
    return !!hex && hexHasRoad(hex);
  };
  // main.ts:16234-16251 syncLivestockAndPlacedMeshes → spawnImprovementMesh (:17043-17102)
  for (const hex of Object.values(map.hexes) as any[]) {
    const { q, r } = hex.coords;
    const hexKey = keyOf(q, r);
    const layers = mergedImprovementLayers(hexKey);
    if (layers.length === 0) continue;
    if (layers.includes('tarasy')) throw new Error('web_compare: tarasy layers are not part of the scenes');
    const g = layers.length === 0 ? new THREE.Group()
      : buildImprovementSectored(layers as any, 0xffd54a, undefined, HEX_R, improvementReliefOpts(q, r, layers), computeRoadMask(q, r, hexHasRoadAt));
    collapseToMergedMesh(g);
    const wp = axialToWorld(q, r, HEX_R);
    g.position.set(wp.x, improvementMeshPlacement(q, r, layers), wp.z);
    g.matrixAutoUpdate = false; g.updateMatrix();
    scene.add(g);
  }
  // main.ts:3360-3399 syncVillageMeshes (no cities in these scenes)
  for (const hex of Object.values(map.hexes) as any[]) {
    if (!hex?.wioska?.istnieje) continue;
    const { q, r } = hex.coords;
    const g = buildWioska();
    collapseToMergedMesh(g);
    const wp = axialToWorld(q, r, HEX_R);
    g.position.set(wp.x, units.topYAt(q, r), wp.z);
    g.rotation.y = WIOSKA_OBOZ_LAYOUT.wioska.budynek.rotY;
    g.matrixAutoUpdate = false; g.updateMatrix();
    scene.add(g);
  }
}
setCityMapBadgeCivSigil((id) => civIconSvg(id, 40));
setCityMapBadgeLeaderPortrait((civId, era) => leaderPortraitUrl(civId, era));
// ---------------------------------------------------------------------------
// Zoom limit scenes `labels_*` (R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM): the pin
// `CameraController` with the options of `cameraControllerOpts`
// (main.ts:2193-2199, no UI callbacks) is wheeled until it clamps, panned with
// `focusAt`, then `setZoomLod` runs as in the frame loop (main.ts:44286-44289).
// The distance, both LOD levels and the screen box of every label must equal
// the ones the Rust test wrote; a mismatch fails the scene.
// ---------------------------------------------------------------------------
type Zoomed = { dist: number; minDist: number; maxDist: number; zoomLod: number; badgeLod?: number };
function zoomToLimit(res: any, map: any, canvas: HTMLCanvasElement, z: any): Zoomed {
  const mapSpan = Math.max(map.szerokoscQ, map.wysokoscR) * HEX_R * 1.85;
  const ctl = new CameraController(res.camera, canvas, res.center, {
    minDist: 8 / 3,
    maxDist: Math.max(320, mapSpan * 1.2),
    keyPanSpeed: 0.3,
  });
  for (let i = 0; i < 200; i++) {
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: z.out ? 100 : -100, cancelable: true }));
  }
  ctl.focusAt(z.target[0], z.target[1]);
  ctl.dispose();
  res.camera.updateMatrixWorld();
  const { dist } = ctl.getFocusState();
  const { minDist, maxDist } = ctl.getDistLimits();
  res.setZoomLod(dist, minDist, maxDist);
  return { dist, minDist, maxDist, zoomLod: res.getZoomLodLevel() };
}
// `SmallPartLod.hiddenPartCount` of a renderer at every distance of
// `scene.json` `hiddenParts` must equal the Rust `gpu::part_lod` count.
function checkHiddenParts(renderer: any, kind: 'units' | 'cities', res: any, sc: any, canvas: HTMLCanvasElement): void {
  for (const want of sc.hiddenParts) {
    renderer.applySmallPartLod(want.dist, res.camera.fov, canvas.clientHeight);
    const got = renderer.smallPartLod.hiddenPartCount;
    if (got !== want[kind]) throw new Error(`web_compare labels: hidden ${kind} parts at dist ${want.dist}: web ${got} rust ${want[kind]}`);
  }
}
// Names of the other label sprites (`userData.webCompareLabel`, the labels of
// Rust `gpu::label_sprites`): stack badges and suffering icons from the maps
// of `UnitRenderer` (units.ts:5838 ff.).
function tagUnitSprites(units: any): void {
  for (const [kind, sprites] of [['stack', units.stackBadgeSprites], ['starving', units.stackStarvingSprites],
    ['gold', units.stackGoldDeficitSprites]] as [string, Map<string, THREE.Sprite>][]) {
    for (const [id, sprite] of sprites) sprite.userData.webCompareLabel = `${kind}:${id}`;
  }
}
// Worker icons (main.ts refreshWorkerFieldOverlay, player 0) and the yield
// labels of an open city panel (syncOkolicaOverlay) of `scene.json` `fields`;
// the range tints of the latter are meshes, not labels, and are left out.
function addFieldLabels(scene: THREE.Scene, map: any, f: any): void {
  const workers = syncWorkerFieldOverlay(scene, null, map, new Map<string, number>(f.workers), 0);
  for (const s of workers?.children ?? []) s.userData.webCompareLabel = `worker:${s.userData.hexKey}`;
  if (!f.okolica) return;
  const o = f.okolica;
  const yields = new Map<string, any>(o.yields);
  const group = buildCityOkolicaOverlayGroup(map, {
    cityQ: o.cityQ, cityR: o.cityR, range: o.range, workedKeys: new Set<string>(o.workedKeys),
    yieldOf: (q: number, r: number) => yields.get(`${q},${r}`) ?? {}, showYields: true, ownerId: 0,
  });
  const labels = group.children.find((c) => c.name === 'okolica-yields')!;
  for (const s of labels.children) {
    const { q, r } = worldToAxial(s.position.x, s.position.z, HEX_R);
    s.userData.webCompareLabel = `yield:${q},${r}`;
  }
  scene.add(labels);
}
// Screen boxes [x0, y0, x1, y1] (drawing buffer px) of the visible city badges
// (sprites under the city groups, renderOrder 12), the sprites named by
// `webCompareLabel` and the unit stat plates.
function labelBoxes(res: any, sc: any, canvas: HTMLCanvasElement): [string, number[]][] {
  const cam = res.camera as THREE.PerspectiveCamera;
  res.scene.updateMatrixWorld();
  const out: [string, number[]][] = [];
  const box = (pts: THREE.Vector3[]) => {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of pts) {
      const x = (p.x * 0.5 + 0.5) * canvas.width, y = (0.5 - p.y * 0.5) * canvas.height;
      b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y);
      b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
    }
    return b;
  };
  const plates: THREE.Object3D[] = [];
  res.scene.traverseVisible((o: THREE.Object3D) => {
    const s = o as THREE.Sprite;
    const label = s.userData.cityId !== undefined ? `badge:${s.userData.cityId}` : s.userData.webCompareLabel;
    if (s.isSprite && label !== undefined) {
      // three sprite shader, sizeAttenuation: true, centre (0.5, 0.5).
      const mv = new THREE.Vector3().setFromMatrixPosition(s.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      const e = s.matrixWorld.elements;
      const sx = Math.hypot(e[0], e[1], e[2]) / 2, sy = Math.hypot(e[4], e[5], e[6]) / 2;
      out.push([label, box([-1, 1].flatMap((i) => [-1, 1].map((j) =>
        new THREE.Vector3(mv.x + i * sx, mv.y + j * sy, mv.z).applyMatrix4(cam.projectionMatrix))))]);
    } else if (o.name === 'unitStatPlate') plates.push(o);
  });
  plates.forEach((g, i) => {
    const pts: THREE.Vector3[] = [];
    g.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const pos = m.geometry.getAttribute('position');
      for (let k = 0; k < pos.count; k++) {
        pts.push(new THREE.Vector3().fromBufferAttribute(pos, k).applyMatrix4(m.matrixWorld).project(cam));
      }
    });
    out.push([`plate:${sc.units[i].id}`, box(pts)]);
  });
  return out;
}
// Largest accepted difference of a label box (px): the Rust vertices are f32.
const LABEL_BOX_TOL = 0.02;
function checkLabels(res: any, z: Zoomed, sc: any, canvas: HTMLCanvasElement): object {
  const want = sc.zoomLimit;
  const bad: string[] = [];
  if (z.dist !== want.dist) bad.push(`dist web ${z.dist} rust ${want.dist}`);
  if (z.zoomLod !== want.zoomLod) bad.push(`zoomLod web ${z.zoomLod} rust ${want.zoomLod}`);
  if (z.badgeLod !== undefined && z.badgeLod !== want.badgeLod) bad.push(`badgeLod web ${z.badgeLod} rust ${want.badgeLod}`);
  const boxes = labelBoxes(res, sc, canvas);
  const names = boxes.map(([l]) => l).sort().join(), wantNames = Object.keys(sc.labelBoxes).sort().join();
  if (names !== wantNames) bad.push(`labels web ${names} rust ${wantNames}`);
  let maxDelta = 0;
  for (const [l, b] of boxes) {
    const r = sc.labelBoxes[l];
    if (!r) continue;
    const d = Math.max(...b.map((v, k) => Math.abs(v - r[k])));
    maxDelta = Math.max(maxDelta, d);
    if (!(d <= LABEL_BOX_TOL)) bad.push(`${l} box web ${b} rust ${r}`);
  }
  if (bad.length) throw new Error(`web_compare labels: ${bad.join('; ')}`);
  return { zoom: z, buffer: [canvas.width, canvas.height], labelBoxMaxDelta: maxDelta, labelBoxes: Object.fromEntries(boxes) };
}
// Draw order (R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223): the order in which
// three.js really drew the frame, read from its sorted render lists
// (`renderer.renderLists`), against `drawOrder` of scene.json (the order of the
// Rust renderer): river meshes (opaque list) and all transparent objects. An
// object is identified by renderOrder + world sort point. The order is compared
// for every pair whose screen boxes overlap; a wrong pair is an error.
// A web object without a Rust counterpart (`webOnly`) is an error too: its pairs
// cannot be compared, and the ROIs do not see it when the object is drawn but its
// sort point or renderOrder is wrong. Only the negative tests that change the
// Rust objects on purpose are exempt (`webOnlyAllowed` of scene.json, the name of
// the variable), so that they fail by their ROIs. `rustOnly` is only counted: the
// web list is frustum culled.
const SORT_POINT_TOL = 1e-3;
function checkDrawOrder(res: any, want: [number, number, number, number, string][], webOnlyAllowed?: string): object {
  const cam = res.camera as THREE.PerspectiveCamera;
  const list = res.renderer.renderLists.get(res.scene, 0);
  const webRiver = (o: any) => o.isMesh && [50, 55, 58].includes(o.renderOrder) && o.material.fog === false;
  const items: { ro: number; z: number; at: THREE.Vector3; box: number[]; river: boolean }[] = [];
  for (const [entries, transparent] of [[list.opaque, false], [list.transparent, true]] as [any[], boolean][]) {
    for (const { object: o, z } of entries) {
      if (!transparent && !webRiver(o)) continue;
      const g = o.geometry as THREE.BufferGeometry;
      if (!g.boundingBox) g.computeBoundingBox();
      if (!g.boundingSphere) g.computeBoundingSphere();
      const n = o.isInstancedMesh ? o.count : 1;
      for (let k = 0; k < n; k++) {
        const m = new THREE.Matrix4();
        if (o.isInstancedMesh) o.getMatrixAt(k, m);
        m.premultiply(o.matrixWorld);
        const at = o.isSprite ? new THREE.Vector3().setFromMatrixPosition(m) : g.boundingSphere!.center.clone().applyMatrix4(m);
        const pts: THREE.Vector3[] = [];
        if (o.isSprite) {
          const mv = at.clone().applyMatrix4(cam.matrixWorldInverse);
          const e = m.elements;
          const sx = Math.hypot(e[0], e[1], e[2]) / 2, sy = Math.hypot(e[4], e[5], e[6]) / 2;
          for (const i of [-1, 1]) for (const j of [-1, 1]) {
            pts.push(new THREE.Vector3(mv.x + i * sx, mv.y + j * sy, mv.z).applyMatrix4(cam.projectionMatrix));
          }
        } else {
          const { min, max } = g.boundingBox!;
          for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
            pts.push(new THREE.Vector3(x, y, z).applyMatrix4(m).project(cam));
          }
        }
        const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
        items.push({ ro: o.renderOrder, z, at, river: !transparent,
          box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
      }
    }
  }
  const used = new Set<number>();
  let ambiguous = 0;
  const pos = items.map((it) => {
    const hits = want.map((_, k) => k).filter((k) => !used.has(k) && want[k][0] === it.ro &&
      Math.hypot(want[k][1] - it.at.x, want[k][2] - it.at.y, want[k][3] - it.at.z) <= SORT_POINT_TOL);
    if (hits.length === 0) return -1;
    if (hits.length > 1) ambiguous++;
    used.add(hits[0]);
    return hits[0];
  });
  const bad: string[] = [];
  let overlaps = 0, riverOverlaps = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i].box, b = items[j].box;
      if (pos[i] < 0 || pos[j] < 0 || a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]) continue;
      overlaps++;
      if (items[i].river !== items[j].river) riverOverlaps++;
      if (pos[i] > pos[j]) bad.push(`${want[pos[i]][4]} (z ${items[i].z}) before ${want[pos[j]][4]} (z ${items[j].z})`);
    }
  }
  const missing = items.filter((_, i) => pos[i] < 0)
    .map((it) => `${it.river ? 'river' : 'transparent'} renderOrder ${it.ro} at ${it.at.toArray().map((v) => v.toFixed(4))}`);
  const info = { web: items.length, rust: want.length, webOnly: missing.length, webOnlyAllowed,
    rustOnly: want.length - used.size, ambiguous, overlaps, riverOverlaps, wrong: bad.length };
  const errors: string[] = [];
  if (bad.length) errors.push(`web draws ${bad.slice(0, 5).join('; ')}`);
  if (missing.length && !webOnlyAllowed) errors.push(`no Rust object for ${missing.slice(0, 5).join('; ')}`);
  if (errors.length) throw new Error(`web_compare draw order ${JSON.stringify(info)}: ${errors.join(' | ')}`);
  return info;
}
// Extra scene input (`scene.json` of tests/gpu_web_compare.rs,
// R-CLAUDE-R3D-WEB-COMPARE-SCENY): fog sets for `setFog`, cities for
// `CityRenderer.sync` (models, stat badges, hex outlines), units for
// `UnitRenderer.sync` (tokens, stat plates), `mapObjects` (improvements,
// deposits, villages from map.json), `selection` (ring, highlight discs,
// route). `{}` = map only.
(async () => {
  const w = (window as any);
  const map = w.__MAP;
  const sc = w.__SCENE ?? {};
  const canvas = document.getElementById('c') as HTMLCanvasElement;
  // `opts` of the cloud scenes per preset (R-CLAUDE-R3D-CHMURY-PRESET):
  // renderQuality + mapDetailQuality (robloxLite → 14 / 36 clouds).
  const opts = sc.opts ? { ...(w.__OPTS ?? {}), ...sc.opts } : w.__OPTS;
  const res = await buildScene(map, canvas, opts);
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
  // Camera at a zoom limit (R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM), see below.
  const zoomed = sc.zoomLimit ? zoomToLimit(res, map, canvas, sc.zoomLimit) : null;
  if (sc.cities) {
    const cities = new CityRenderer(res.scene, map);
    const cityOpts = {
      playerOwnerId: 0,
      // `cities-size` (R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223): era per owner,
      // as `_cityRenderOpts.getEra` (main.ts:2949); absent = default 1.
      ...(sc.cityEra ? { getEra: (o: number) => sc.cityEra[String(o)] ?? 1 } : {}),
      getMapOutlineKind: (o: number) => (o === 0 ? 'player' : o === 1 ? 'war' : null),
    } as any;
    cities.sync(sc.cities, cityOpts);
    if (zoomed) {
      // main.ts:44294, :44302-44303 (frame loop).
      checkHiddenParts(cities, 'cities', res, sc, canvas);
      cities.applySmallPartLod(zoomed.dist, res.camera.fov, canvas.clientHeight);
      if (cities.setBadgeZoomLod(zoomed.dist)) cities.syncStatChips(sc.cities, cityOpts);
      zoomed.badgeLod = cities.getBadgeZoomLod();
    }
    // The badge images load asynchronously (Image.onload → repaint,
    // cityMapStatChip.ts makeCityMapBadgeSprite); the compared frame is the
    // one after every repaint, as the Rust side paints with all images.
    await new Promise((r) => setTimeout(r, 1500));
  }
  if (sc.units) {
    const units = new UnitRenderer(res.scene, map);
    units.setCityHexKeys(new Set<string>());
    const st = sc.stack;
    units.sync(sc.units, st && {
      visibleIds: new Set<string>(st.visibleIds),
      badgeByRepId: new Map<string, number>(st.badgeByRepId),
      starvingRepIds: new Set<string>(st.starvingRepIds),
      goldDeficitRepIds: new Set<string>(st.goldDeficitRepIds),
    } as any);
    if (st) tagUnitSprites(units);
    if (zoomed) {
      // main.ts:44291-44293 (frame loop).
      checkHiddenParts(units, 'units', res, sc, canvas);
      units.applySmallPartLod(zoomed.dist, res.camera.fov, canvas.clientHeight);
      units.applyGeneralRingLod(zoomed.dist, res.camera.fov, canvas.clientHeight);
      // `labels_max_icons`: only the icon sprites of the tokens are drawn; their
      // 1-2 px mesh parts and plates are measured by `labels_max` (Rust leaves
      // them out too).
      if (sc.hideTokens) {
        for (const token of (units as any).tokens.values()) {
          for (const c of token.children) if (!(c as THREE.Sprite).isSprite) c.visible = false;
        }
      }
    }
  }
  if (sc.fields) addFieldLabels(res.scene, map, sc.fields);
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
  if (sc.mapObjects) {
    // Improvements, deposits, villages (R-CLAUDE-R3D-WEB-COMPARE-SCENY-2).
    // `depositEra` = overlayDepositEra (R-CLAUDE-R3D-SCENY-3, `metals`).
    const units = new UnitRenderer(res.scene, map);
    addMapObjects(res.scene, map, units, sc.depositEra ?? 1);
  }
  if (sc.camps) {
    // syncCampMeshes (main.ts:3401-3427) over `barbCamps` = sc.camps
    // (R-CLAUDE-R3D-SCENY-3).
    const units = new UnitRenderer(res.scene, map);
    for (const camp of sc.camps as { q: number; r: number }[]) {
      const g = buildObozBarbarzyncow();
      collapseToMergedMesh(g);
      const wp = axialToWorld(camp.q, camp.r, HEX_R);
      g.position.set(wp.x, units.topYAt(camp.q, camp.r), wp.z);
      g.rotation.y = WIOSKA_OBOZ_LAYOUT.obozBarbarzyncow.budynek.rotY;
      g.matrixAutoUpdate = false; g.updateMatrix();
      res.scene.add(g);
    }
  }
  if (sc.wonders) {
    // syncWonderRender (main.ts:4315-4318) over placedWonderSnapshot() =
    // sc.wonders (R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223); default
    // ownerColorFn (OWNER_COLORS), as the Rust scene.
    new WonderRenderer(res.scene, map).sync(sc.wonders);
  }
  if (sc.selection) {
    // syncPlayerUnitSelectionOnMap order (main.ts:7119-7132): ring,
    // highlight, route (units.ts:6524-6684), no turn labels.
    const units = new UnitRenderer(res.scene, map);
    const s = sc.selection;
    units.setSelectionHex(s.hex[0], s.hex[1], s.owner);
    units.setHighlight(new Set<string>(s.highlight));
    units.setPathRoute(s.route);
  }
  if (sc.ranges) {
    // refreshRangeOverlays (main.ts:15625-15647): culture, then religion
    // (R-CLAUDE-R3D-SCENA-STREFY-20261223).
    res.scene.add(buildRangeOverlayGroup(map, new Set<string>(sc.ranges.culture), CULTURE_RANGE_STYLE));
    res.scene.add(buildRangeOverlayGroup(map, new Set<string>(sc.ranges.religion), RELIGION_RANGE_STYLE));
  }
  if (sc.okolica) {
    // syncOkolicaOverlay (cityOkolicaOverlay.ts:252-307) with the scene's
    // yields (R-CLAUDE-R3D-SCENA-STREFY-20261223).
    const o = sc.okolica;
    res.scene.add(buildCityOkolicaOverlayGroup(map, {
      cityQ: o.city[0],
      cityR: o.city[1],
      range: o.range,
      workedKeys: new Set<string>(o.worked),
      yieldOf: (q: number, r: number) => {
        const y = o.yields[`${q},${r}`] ?? [0, 0, 0];
        return { zywnosc: y[0], praca: y[1], handel: y[2] } as any;
      },
      ownerId: o.ownerId,
    }));
  }
  if (sc.workers) {
    // syncWorkerFieldOverlay (workerFieldOverlay.ts:130-173), playerOwnerId 0
    // (R-CLAUDE-R3D-SCENA-STREFY-20261223).
    const worked = new Map<string, number>();
    for (const w of sc.workers) worked.set(w.hex, w.ownerId);
    res.scene.add(buildWorkerFieldOverlayGroup(map, worked, 0));
  }
  res.renderer.render(res.scene, res.camera);
  w.__PNG = canvas.toDataURL('image/png');
  const zoomInfo = zoomed ? checkLabels(res, zoomed, sc, canvas) : {};
  const drawOrder = sc.drawOrder ? checkDrawOrder(res, sc.drawOrder, sc.webOnlyAllowed) : undefined;
  // What really drew the frame: the WebGL renderer and the sample count of
  // the canvas framebuffer of this very context (reference.mjs checks them).
  const gl = res.renderer.getContext() as WebGL2RenderingContext;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  w.__GL = {
    renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null,
    version: gl.getParameter(gl.VERSION),
    samples: gl.getParameter(gl.SAMPLES),
    antialias: gl.getContextAttributes()?.antialias ?? null,
    // The option `buildScene` got (absent = its default, medium).
    renderQuality: opts?.renderQuality ?? 'medium',
  };
  if (sc.roi?.some((r: any) => r.layer)) {
    // Ends of the shadow layer of compare.mjs (R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI):
    // the same frame fully lit (no shadows) and fully shadowed (sun light 0).
    const suns: THREE.DirectionalLight[] = [];
    res.scene.traverse((o: any) => { if (o.isDirectionalLight && o.castShadow) suns.push(o); });
    if (suns.length !== 1) throw new Error(`web_compare: ${suns.length} shadow casting lights, expected the sun`);
    res.renderer.shadowMap.enabled = false;
    suns[0]!.castShadow = false;
    res.renderer.render(res.scene, res.camera);
    w.__PNG_LIT = canvas.toDataURL('image/png');
    suns[0]!.intensity = 0;
    res.renderer.render(res.scene, res.camera);
    w.__PNG_DARK = canvas.toDataURL('image/png');
  }
  w.__CAM = { ...zoomInfo, drawOrder, pos: res.camera.position.toArray(), fov: res.camera.fov, near: res.camera.near, far: res.camera.far, bg: (res.scene.background as any)?.getHexString?.() };
  w.__DONE = true;
})().catch(e => { (window as any).__ERR = String(e && e.stack || e); });
