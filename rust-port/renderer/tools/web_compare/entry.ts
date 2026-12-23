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
import { HEX_R, axialToWorld } from './render/hexutil';
import { isWaterTerrain } from './units/setup';
import { preservesHillRelief } from './game/relief-preserving-improvements';
import { Nakladka, TerenBazowy } from './types/hex';
import { CityRenderer } from './render/cities';
import { WonderRenderer } from './render/wonderRenderer';
import { UnitRenderer } from './render/units';
import {
  buildTerritoryBorderGroup,
  TERRITORY_BORDER_BAND_WIDTH,
  TERRITORY_BORDER_OPACITY,
} from './render/rangeOverlay';
// R-CLAUDE-R3D-D1-SCENY-4: fog dim of map objects (main.ts:161), territory
// owners and civ / relation colours (main.ts:4049-4068, :5667-5678), march
// (main.ts:31110-31544, :44060-44194).
import { applyFogDimToObject3D, fogBrightnessForHex } from './render/fogDim';
import { collectTerritoryHexKeysByOwner } from './map/range-hexes';
import type { TerritoryNode } from './map/territory';
import { civColorForOwner, relationBorderColor } from './game/civ-visual';
import civsJson from '../data/civs.json';
import { applyFogToPathPlan, executeMarchStep, planPathTurns } from './game/planned-march';
import {
  activeUnitStack, deductStackRuchLeft, planningStackRuchLeft, unitWithPlanningStackRuch,
} from './game/armyMerge';
import { canUnitOccupyCityHex } from './game/city-hex-movement';
import { buildMoveOccupancy, computeReachable, configureTerrainMovement, type RuntimeUnit } from './units/setup';
import terrainMovementJson from '../data/terrain-movement.json';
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
// Returns the added groups with their hex keys (`resourceOverlays`,
// `improvementMeshes`, `villageMeshes`), the input of the fog sync below.
type HexGroup = { group: THREE.Object3D; hexKey: string };
function addMapObjects(scene: THREE.Scene, map: any, units: UnitRenderer, depositEra: number = 1): HexGroup[] {
  const added: HexGroup[] = [];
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
    added.push({ group: ov, hexKey });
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
    added.push({ group: g, hexKey });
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
    added.push({ group: g, hexKey: keyOf(q, r) });
  }
  return added;
}
// syncResourceOverlayFog / syncImprovementMeshFog / syncSettlementMeshFog
// (main.ts:3284-3292, :3314-3329, :3430-3443): one body over their groups, in
// the refreshFog order (deposits, improvements, villages, camps).
function syncObjectFog(groups: HexGroup[], vis: Set<string>, exploredKeys: Set<string>): void {
  for (const { group, hexKey } of groups) {
    const hidden = !vis.has(hexKey) && !exploredKeys.has(hexKey);
    group.visible = !hidden;
    if (hidden) continue;
    applyFogDimToObject3D(group, fogBrightnessForHex(hexKey, vis, exploredKeys, true));
  }
}
// The march order of the selected unit and the frame after its glide
// (`scene.json` `march`: units, unitId, dest). main.ts bodies reduced to what
// the map shows: no cities, no fog, no embarking, no merge panel, one-unit
// stacks, `moveCostFnForUnit` = undefined (no seafaring, no civ bonus).
function runMarch(units: UnitRenderer, map: any, m: any): unknown {
  // main.ts:1959-1963: the terrain costs of the data file (desert 2), not the
  // code defaults of units/setup.ts (desert 1).
  configureTerrainMovement(terrainMovementJson.costs, terrainMovementJson.forestExtra);
  const list = (m.units as RuntimeUnit[]).map((u) => ({ ...u }));
  const u = list.find((x) => x.id === m.unitId)!;
  const plannedMarches = new Map<string, { destQ: number; destR: number }>();
  const stackOf = () => activeUnitStack(list, u);
  const occ = () => buildMoveOccupancy(list, u.ownerId, stackOf().map((s) => s.id));
  const perTurn = Math.max(1, u.ruch);
  // main.ts:31110-31122 marchPathPlan + :31145-31179 refreshPlannedMarchPreview
  const refreshPlannedMarchPreview = () => {
    const dest = plannedMarches.get(u.id);
    if (!dest) { units.clearPathRoute(); return; }
    const mover = unitWithPlanningStackRuch(u, stackOf());
    const plan = applyFogToPathPlan(
      planPathTurns(mover, dest.destQ, dest.destR, map, occ(), perTurn, undefined, undefined),
      map, perTurn, undefined, undefined,
    );
    if (plan.fullPath.length === 0) { units.clearPathRoute(); return; }
    units.setPathRoute([{ q: u.q, r: u.r }, ...plan.fullPath], { turnStops: plan.turnStops });
  };
  // Selected unit before the order: ring + reach (main.ts:7115-7137).
  const syncSelection = () => {
    units.setSelectionHex(u.q, u.r, u.ownerId);
    if (planningStackRuchLeft(stackOf()) > 0) {
      units.setHighlight(computeReachable(unitWithPlanningStackRuch(u, stackOf()), map, occ()));
    } else units.clearHighlight();
  };
  units.sync(list);
  syncSelection();
  // planMarchTo (main.ts:31284-31296)
  plannedMarches.set(u.id, { destQ: m.dest.q, destR: m.dest.r });
  refreshPlannedMarchPreview();
  // executeMarchSegmentForUnit (main.ts:31477-31544)
  const stack = stackOf();
  const result = executeMarchStep(
    unitWithPlanningStackRuch(u, stack), plannedMarches.get(u.id)!, map, occ(),
    planningStackRuchLeft(stack), (q, r) => canUnitOccupyCityHex(u.ownerId, q, r, []), perTurn,
    undefined, undefined,
  );
  if (!result.ok || result.movePath.length === 0) throw new Error(`web_compare march: ${result.stopDetail}`);
  const start = { q: u.q, r: u.r };
  const last = result.movePath[result.movePath.length - 1]!;
  // startAnimatedMove (main.ts:31387-31419)
  const anim = {
    points: [start, ...result.movePath].map((h) => units.getTokenPlacement(h.q, h.r)),
    seg: 0,
    t: 0,
  };
  units.setSelectionHex(last.q, last.r, u.ownerId);
  units.sync(list);
  units.clearPathRoute();
  units.clearHighlight();
  // renderLoop (main.ts:44060-44224), 60 frames per second.
  const ANIM_SEG_DUR = 0.14;
  let frames = 0;
  for (;;) {
    frames++;
    anim.t += Math.min(1 / 60, 0.1) / ANIM_SEG_DUR;
    while (anim.t >= 1 && anim.seg < anim.points.length - 2) { anim.t -= 1; anim.seg++; }
    if (anim.seg >= anim.points.length - 2 && anim.t >= 1) break;
    const tc = Math.min(Math.max(anim.t, 0), 1);
    const p0 = anim.points[anim.seg]!, p1 = anim.points[anim.seg + 1]!;
    units.setTokenWorldPosition(
      u.id, p0.x + (p1.x - p0.x) * tc, p0.y + (p1.y - p0.y) * tc, p0.z + (p1.z - p0.z) * tc,
    );
  }
  // Animation complete (main.ts:44084-44194)
  for (const su of stack) { su.q = last.q; su.r = last.r; }
  deductStackRuchLeft(stack, result.cost);
  units.sync(list); // refreshFog → syncUnitsRender
  syncSelection();
  if (result.arrived) plannedMarches.delete(u.id); // finishMarchSegmentHints
  else if (!result.stopReason) refreshPlannedMarchPreview();
  return { movePath: result.movePath, cost: result.cost, arrived: result.arrived, stopReason: result.stopReason, ruchLeft: u.ruchLeft, frames };
}
setCityMapBadgeCivSigil((id) => civIconSvg(id, 40));
setCityMapBadgeLeaderPortrait((civId, era) => leaderPortraitUrl(civId, era));
// Extra scene input (`scene.json` of tests/gpu_web_compare.rs,
// R-CLAUDE-R3D-WEB-COMPARE-SCENY): fog sets for `setFog`, cities for
// `CityRenderer.sync` (models, stat badges, hex outlines), units for
// `UnitRenderer.sync` (tokens, stat plates), `mapObjects` (improvements,
// deposits, villages from map.json), `selection` (ring, highlight discs,
// route), `march` (a unit order, the frame after the glide), `states`
// (territory borders of several states). `{}` = map only.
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
  const fogged: HexGroup[] = [];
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
  if (sc.march) {
    // R-CLAUDE-R3D-D1-SCENY-4: a unit after a move made by the pin rules.
    const units = new UnitRenderer(res.scene, map);
    units.setCityHexKeys(new Set<string>());
    w.__INFO = runMarch(units, map, sc.march);
  }
  if (sc.states) {
    // R-CLAUDE-R3D-D1-SCENY-4: refreshTerritoryBorderOverlay (main.ts:15582-
    // 15616, fog off) over buildAllTerritoryNodes (:5667-5678), civColorFn
    // (:4049-4051) and relationColorFn (:4065-4068); territory and colours
    // are computed here from cities, civs and relations.
    const st = sc.states;
    const nodes: TerritoryNode[] = st.cities.map((c: any) => ({
      q: c.q, r: c.r, pop: c.population, level: 1, ownerId: c.ownerId,
    }));
    const ownerOf = (o: number) => st.owners.find((x: any) => x.ownerId === o);
    const civColorFn = (o: number) => civColorForOwner(civsJson as any, o, (id) => ownerOf(id).civ);
    const relationColorFn = (o: number) => (o === st.me
      ? civColorFn(st.me) : relationBorderColor(ownerOf(o).relation));
    const byOwner = collectTerritoryHexKeysByOwner(map, nodes, () => true);
    res.scene.add(buildTerritoryBorderGroup(
      map, byOwner, civColorFn, TERRITORY_BORDER_BAND_WIDTH, TERRITORY_BORDER_OPACITY, relationColorFn,
    ));
    w.__INFO = [...byOwner].map(([o, set]) => ({
      owner: o, hexes: set.size, civ: civColorFn(o).toString(16), relation: relationColorFn(o).toString(16),
    }));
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
  if (sc.mapObjects) {
    // Improvements, deposits, villages (R-CLAUDE-R3D-WEB-COMPARE-SCENY-2).
    // `depositEra` = overlayDepositEra (R-CLAUDE-R3D-SCENY-3, `metals`).
    const units = new UnitRenderer(res.scene, map);
    fogged.push(...addMapObjects(res.scene, map, units, sc.depositEra ?? 1));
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
      fogged.push({ group: g, hexKey: `${camp.q},${camp.r}` });
    }
  }
  if (sc.fog && fogged.length > 0) {
    // refreshFog (main.ts:13475-13513): the object groups after setFog.
    syncObjectFog(fogged, new Set<string>(sc.fog.visible), new Set<string>(sc.fog.explored));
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
  res.renderer.render(res.scene, res.camera);
  w.__PNG = canvas.toDataURL('image/png');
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
  };
  w.__CAM = { pos: res.camera.position.toArray(), fov: res.camera.fov, near: res.camera.near, far: res.camera.far, bg: (res.scene.background as any)?.getHexString?.() };
  w.__DONE = true;
})().catch(e => { (window as any).__ERR = String(e && e.stack || e); });
