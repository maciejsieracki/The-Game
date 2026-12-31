import { buildScene } from './render/scene';
import * as THREE from 'three';
// Shared with the battle scenes (battle_entry.ts).
import { checkDrawOrder } from './__web_compare_draw_order';
import { runSessionMove } from './__web_compare_session_move';
// Map objects of main.ts (R-CLAUDE-R3D-WEB-COMPARE-SCENY-2): the same pin
// modules main.ts imports (main.ts:718-722, :729-731, :857-858, :885-902,
// :1420, :1470); main.ts itself is not bundled (DOM / game state), its
// functions are re-implemented 1:1 below.
import { buildStyledResourceOverlay } from './render/styleResources';
import { collapseToMergedMesh, countMeshesInGroup } from './render/mergeDecor';
import { visibleZloze } from './map/deposit-era';
import { computeRoadMask } from './map/road-network';
import { hexHasRoad } from './map/road-movement';
import { buildWzgorze, rotacjaDlaHeksa } from './render/teren-gory-wzgorza';
import { buildTarasy, tarasyWariantDlaHeksa } from './render/tarasy-model';
import { buildWioska, buildObozBarbarzyncow, WIOSKA_OBOZ_LAYOUT } from './render/wioska-oboz';
import { buildImprovementSectored, SECTOR_R_ELEVATED, type SectorReliefOpts } from './render/improvements';
import { foodLayerFromAnimalDeposit, hexSuppressesDepositOverlay, improvementKeysForHex } from './game/terrain-improvements';
import {
  GAME_MAP_RENDER_STYLE, getCoastSharedGeometries, normalizeMapRenderOptions, reliefSurfaceSampler,
  resolveRenderPreset,
} from './render/mapRenderStyle';
import { effectivePixelRatio, zoomLodFlags } from './render/zoomLod';
import { HEX_R, axialToWorld, worldToAxial } from './render/hexutil';
import { isWaterTerrain } from './units/setup';
import { preservesHillRelief } from './game/relief-preserving-improvements';
import { ULEPSZENIA_ZYWNOSCIOWE } from './game/auto-improvements';
import { isImprovementBlockedOnForest } from './map/improvement-build';
import { Nakladka, TerenBazowy } from './types/hex';
import { CameraController } from './render/camera';
import { CityRenderer } from './render/cities';
import { WonderRenderer } from './render/wonderRenderer';
import { getWonderAbsolutEpoka, getWonderById } from './game/wonders-data';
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
// R-CLAUDE-R3D-D1-SCENY-4: fog dim of map objects (main.ts:161), territory
// owners and civ / relation colours (main.ts:4049-4068, :5667-5678), march
// (main.ts:31110-31544, :44060-44194).
import { applyFogDimToObject3D, fogBrightnessForHex } from './render/fogDim';
import { collectTerritoryHexKeysByOwner } from './map/range-hexes';
import type { TerritoryNode } from './map/territory';
import { civColorForOwner, relationBorderColor } from './game/civ-visual';
import { isBarbarian } from './game/barbarians';
import civsJson from '../data/civs.json';
import { applyFogToPathPlan, executeMarchStep, planPathTurns } from './game/planned-march';
import {
  activeUnitStack, deductStackRuchLeft, planningStackRuchLeft, unitWithPlanningStackRuch,
} from './game/armyMerge';
import { canUnitOccupyCityHex } from './game/city-hex-movement';
import { buildMoveOccupancy, computeReachable, configureTerrainMovement, type RuntimeUnit } from './units/setup';
import terrainMovementJson from '../data/terrain-movement.json';
import { buildCityOkolicaOverlayGroup } from './render/cityOkolicaOverlay';
import { buildWorkerFieldOverlayGroup } from './render/workerFieldOverlay';
// R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224: marks of a siege (main.ts:485,
// :521 ff.) and of the build mode (main.ts:837-840, :907).
import { SiegeMarkerRenderer } from './render/siegeMarker';
import { campOwnerByHex, machinesByCampHex, readyMachinesForCity } from './render/siegeCampSync';
import { siegeAllowedBetween } from './game/diplomacy-siege-war-gate';
import { hexDistance } from './units/setup';
import { IMPROVEMENT_BUILD_HIGHLIGHT_OPACITY, MINE_BUILD_HIGHLIGHT_OPACITY } from './render/buildHighlight';
import { MINE_ELIGIBLE_STYLE } from './render/rangeOverlay';
import { buildSettlementModel } from './render/settlementModel';
import { cloneObject3DMaterialsForTransient } from './render/transientObjectResources';
import { buildTradeRoutesOverlayGroup } from './render/tradeRoutesOverlay';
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
// Civs of `owner_colors` (R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR), all of era 1; the
// city-state shows its sigil.
import portraitRzymianieKamien from './assets/portrety/portrait-rzymianie-kamien.jpg';
import portraitEgiptKamien from './assets/portrety/portrait-egipt-kamien.jpg';
import portraitSumerKamien from './assets/portrety/portrait-sumer-kamien.jpg';
import portraitZulusiKamien from './assets/portrety/portrait-zulusi-kamien.jpg';
import civCeltowieSvg from './ui/icons/brand/civilizations/civ-celtowie.svg';

// civIconSvg subset of the scenes: the civs of `scene.json` ('grecy', and the
// city-state 'celtowie' of `owner_colors`)
// and the civ-default fallback.
const CIV_SVG_BY_REL: Record<string, string> = {
  'civilizations/civ-grecy.svg': civGrecySvg,
  'civilizations/civ-default.svg': civDefaultSvg,
  'civilizations/civ-celtowie.svg': civCeltowieSvg,
};
const PORTRAITS: Record<string, Partial<Record<string, string>>> = {
  grecy: { kamien: portraitGrecyKamien, braz: portraitGrecyBraz, zelazo: portraitGrecyZelazo },
  rzymianie: { kamien: portraitRzymianieKamien },
  egipt: { kamien: portraitEgiptKamien },
  sumer: { kamien: portraitSumerKamien },
  zulusi: { kamien: portraitZulusiKamien },
};
// Token signs (R-CLAUDE-R3D-D1-ZETON-ZNACZKI): main.ts:10356-10372. The files
// `brandIconSvg(id, 40)` resolves to (brandAssets.ts:73-84).
import { setUnitOwnerEmblemAssets } from './render/unitOwnerEmblem';
import { setUnitUpgradeBadgeAssets } from './render/unitUpgradeBadges';
import chipDeathSvg from './ui/icons/brand/tier4/chip-death-40.svg';
import bldKoszarySvg from './ui/icons/brand/buildings/bld-koszary.svg';
import bldKuzniaSvg from './ui/icons/brand/buildings/bld-kuznia.svg';
// Materials of the meshes the zoom levels switch (`zoom_*` scenes).
import { TEREN_MATERIAL } from './render/teren-gory-wzgorza';
import { LAS_MATERIAL } from './render/lasy-modele';
import { DJUNGLA_MATERIAL } from './render/djungla-modele';
import { coastSandMaterial, coastWaterMaterial } from './render/mapRenderStyle';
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
// no fog. `depositEra` from scene.json (R-CLAUDE-R3D-SCENY-3). `hideDecorAtHex` =
// the one of `buildScene`, called by syncImprovementDecorForHex.
// ---------------------------------------------------------------------------
// Returns the added groups with their hex keys (`resourceOverlays`,
// `improvementMeshes`, `villageMeshes`), the input of the fog sync below.
type HexGroup = { group: THREE.Object3D; hexKey: string };
function addMapObjects(scene: THREE.Scene, map: any, units: UnitRenderer, depositEra: number,
  hideDecorAtHex: (hexKey: string) => void): HexGroup[] {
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
  // main.ts:16877-16946
  function syncImprovementDecorForHex(hexKey: string, layers: readonly string[]): void {
    if (layers.length === 0) return;
    const hex = map.hexes[hexKey];
    if (!hex) return;
    const elevated = hex.terenBazowy === TerenBazowy.Wzgorza || hex.terenBazowy === TerenBazowy.Gory;
    const forest = hex.nakladka === Nakladka.Las;
    if (layers.includes('tarasy') || (forest && layers.some(k => k === 'farma' || k === 'bydlo'))) {
      hideDecorAtHex(hexKey);
      return;
    }
    if (elevated && keepsReliefUnderImprovement(hexKey, layers)) return;
    const forestKept = forest && layers.every(k => ULEPSZENIA_ZYWNOSCIOWE.has(k as any)
      && !isImprovementBlockedOnForest(k, hex.nakladka));
    if (elevated && !forestKept) hideDecorAtHex(hexKey);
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
    const hasTarasy = layers.includes('tarasy');
    syncImprovementDecorForHex(hexKey, layers);
    const sectoredLayers = hasTarasy ? layers.filter(l => l !== 'tarasy') : layers;
    const g = sectoredLayers.length === 0 ? new THREE.Group()
      : buildImprovementSectored(sectoredLayers as any, 0xffd54a, undefined, HEX_R, improvementReliefOpts(q, r, layers), computeRoadMask(q, r, hexHasRoadAt));
    if (hasTarasy && hex.terenBazowy === TerenBazowy.Wzgorza) {
      const tv = tarasyWariantDlaHeksa(q, r, map.seed);
      const rotY = rotacjaDlaHeksa(q, r, map.seed);
      const hill = buildWzgorze(tv); hill.rotation.y = rotY; g.add(hill);
      const ter = buildTarasy(tv); ter.rotation.y = rotY; g.add(ter);
    }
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
  // `free` (`hidpi_*`): the distance of `scene.json` instead of a zoom limit.
  if (!z.free) {
    for (let i = 0; i < 200; i++) {
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: z.out ? 100 : -100, cancelable: true }));
    }
  }
  ctl.focusAt(z.target[0], z.target[1], z.free ? z.dist : undefined);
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
// `scene.json` `gameCamera`: the pin `CameraController` over `target` at `dist`.
function gameCamera(res: any, map: any, canvas: HTMLCanvasElement, g: any): void {
  const mapSpan = Math.max(map.szerokoscQ, map.wysokoscR) * HEX_R * 1.85;
  const ctl = new CameraController(res.camera, canvas, res.center, {
    minDist: 8 / 3, maxDist: Math.max(320, mapSpan * 1.2), keyPanSpeed: 0.3,
  });
  ctl.focusAt(g.target[0], g.target[1], g.dist);
  ctl.dispose();
  res.camera.updateMatrixWorld();
}
// refreshSiegeMarkers (main.ts:17492-17527) over `scene.json` `siege`: every
// owner is at war with every other one; then pulse(now) of the frame loop
// (main.ts:44270-44271).
function addSieges(res: any, map: any, s: any): SiegeMarkerRenderer {
  const unitRenderer = new UnitRenderer(res.scene, map);
  const siegeMarkerRenderer = new SiegeMarkerRenderer(res.scene, map);
  const { cities, units } = s;
  const keyOf = (q: number, r: number) => `${q},${r}`;
  const civColorFn = (o: number): number => s.colors[String(o)];
  const areEnemyOwners = (a: number, b: number) => a !== b;
  const oblegane = new Set<string>(cities.filter((c: any) => c.oblegane).map((c: any) => c.id));
  const positions = new Map<string, any>(cities.map((c: any) => [c.id, { q: c.q, r: c.r }]));
  const campHexesByCity = new Map<string, string[]>();
  const allMachinesByCamp = new Map<string, any[]>();
  const allCampOwners = new Map<string, number>();
  const ownerColorById = new Map<number, number>([[0, civColorFn(0)]]);
  for (const c of cities) {
    if (!c.oblegane) continue;
    const camps: string[] = [];
    for (const u of units) {
      if (!siegeAllowedBetween(u.ownerId, c.ownerId, areEnemyOwners)) continue;
      if (hexDistance(u.q, u.r, c.q, c.r) === 1) {
        camps.push(keyOf(u.q, u.r));
        ownerColorById.set(u.ownerId, civColorFn(u.ownerId));
      }
    }
    campHexesByCity.set(c.id, camps);
    for (const [hk, kinds] of machinesByCampHex(camps, readyMachinesForCity(c))) {
      const prev = allMachinesByCamp.get(hk) ?? [];
      allMachinesByCamp.set(hk, [...prev, ...kinds]);
    }
    for (const [hk, oid] of campOwnerByHex(camps, units, keyOf, c.ownerId)) {
      allCampOwners.set(hk, oid);
      ownerColorById.set(oid, civColorFn(oid));
    }
  }
  siegeMarkerRenderer.sync(oblegane, positions, {
    getTopY: (q, r) => unitRenderer.topYAt(q, r),
    campHexesByCity, machinesByCampHex: allMachinesByCamp, campOwnerByHex: allCampOwners, ownerColorById,
  });
  siegeMarkerRenderer.pulse(s.pulse);
  return siegeMarkerRenderer;
}
// Screen boxes of the marks of the first besieged city at both limits of the
// game camera (`siege.zoom`) against the Rust ones. Runs after the frame, it
// moves the camera.
function checkSiegeZoom(res: any, map: any, canvas: HTMLCanvasElement, markers: any, s: any): object {
  const bad: string[] = [];
  const info: any[] = [];
  const entry = markers.markers.get(s.cities[0].id);
  for (const z of s.zoom) {
    const zoomed = zoomToLimit(res, map, canvas, z);
    if (zoomed.dist !== z.dist) bad.push(`dist web ${zoomed.dist} rust ${z.dist}`);
    res.scene.updateMatrixWorld();
    const cam = res.camera as THREE.PerspectiveCamera;
    const id = s.cities[0].id;
    const objects = new Map<string, THREE.Object3D>([[`disc:${id}`, entry.disc], [`ring:${id}`, entry.ring],
      [`sprite:${id}`, entry.sprite], [`camp:${s.units[0].q},${s.units[0].r}`, entry.campGroups[0]]]);
    if ([...objects.keys()].sort().join() !== Object.keys(z.boxes).sort().join()) bad.push(`marks ${Object.keys(z.boxes)}`);
    let maxDelta = 0;
    const boxes: any = {};
    for (const [name, root] of objects) {
      const pts: THREE.Vector3[] = [];
      root.traverse((o: any) => {
        if (o.isSprite) {
          const mv = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
          const e = o.matrixWorld.elements;
          const sx = Math.hypot(e[0], e[1], e[2]) / 2, sy = Math.hypot(e[4], e[5], e[6]) / 2;
          for (const i of [-1, 1]) for (const j of [-1, 1]) {
            pts.push(new THREE.Vector3(mv.x + i * sx, mv.y + j * sy, mv.z).applyMatrix4(cam.projectionMatrix));
          }
        } else if (o.isMesh) {
          const pos = o.geometry.getAttribute('position');
          for (let k = 0; k < pos.count; k++) pts.push(new THREE.Vector3().fromBufferAttribute(pos, k).applyMatrix4(o.matrixWorld).project(cam));
        }
      });
      // CSS pixels: `setZoomLod` lowers the pixel ratio of the canvas far out.
      const xs = pts.map((p) => (p.x * 0.5 + 0.5) * canvas.clientWidth), ys = pts.map((p) => (0.5 - p.y * 0.5) * canvas.clientHeight);
      const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      boxes[name] = b;
      const d = Math.max(...b.map((v, k) => Math.abs(v - (z.boxes[name]?.[k] ?? NaN))));
      maxDelta = Math.max(maxDelta, d);
      if (!(d <= LABEL_BOX_TOL)) bad.push(`${name} box web ${b} rust ${z.boxes[name]}`);
    }
    info.push({ dist: zoomed.dist, zoomLod: zoomed.zoomLod, maxDelta, boxes });
  }
  if (bad.length) throw new Error(`web_compare siege zoom: ${bad.join('; ')}`);
  return { siegeZoom: info };
}
// `scene.json` `build`: the three branches of refreshBuildHighlight
// (main.ts:16351-16396; refreshMineEligibleOverlay :15555-15564) and the ghosts
// of showGhostImprovement / showGhostCity / applyGhostMaterial (:15712-15725,
// :15816-15863), each with its own renderer.
function addBuildMarks(scene: THREE.Scene, map: any, b: any): void {
  const keyOf = (q: number, r: number) => `${q},${r}`;
  const unitRenderer = new UnitRenderer(scene, map);
  unitRenderer.setHighlight(new Set<string>(b.improvement), IMPROVEMENT_BUILD_HIGHLIGHT_OPACITY);
  new UnitRenderer(scene, map).setHighlight(new Set<string>(b.found));
  scene.add(buildRangeOverlayGroup(map, new Set<string>(b.mine), {
    ...MINE_ELIGIBLE_STYLE, tintOpacity: MINE_BUILD_HIGHLIGHT_OPACITY,
  }));
  function applyGhostMaterial(g: THREE.Group, valid: boolean): void {
    cloneObject3DMaterialsForTransient(g, (c) => {
      c.transparent = true;
      c.opacity = valid ? 0.52 : 0.32;
      c.depthWrite = false;
      if ('emissive' in c) (c as THREE.MeshLambertMaterial).emissive.set(valid ? 0x224422 : 0x552222);
    });
    g.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) (obj as THREE.Mesh).castShadow = false;
    });
  }
  for (const { q, r, key } of b.ghostImprovements) {
    // The hexes of the scene carry no layer yet, so `preview` = the chosen key.
    const hex = map.hexes[keyOf(q, r)];
    const hill = (hex.terenBazowy === TerenBazowy.Wzgorza || hex.terenBazowy === TerenBazowy.Gory) && preservesHillRelief([key]);
    const surfaceY = hill ? reliefSurfaceSampler(hex.terenBazowy, q, r, map.seed, HEX_R) : null;
    const g = buildImprovementSectored([key] as any, 0xffd54a, undefined, HEX_R,
      surfaceY ? { sectorR: SECTOR_R_ELEVATED, surfaceY } : {},
      computeRoadMask(q, r, (hq, hr) => !!map.hexes[keyOf(hq, hr)] && hexHasRoad(map.hexes[keyOf(hq, hr)])));
    const wp = axialToWorld(q, r, HEX_R);
    g.position.set(wp.x, unitRenderer.topYAt(q, r) + 0.01, wp.z);
    applyGhostMaterial(g, true);
    scene.add(g);
  }
  for (const { q, r, valid } of b.ghostCities) {
    const g = buildSettlementModel(b.era, b.civ, 1, 0xffd54a, false);
    const wp = axialToWorld(q, r, HEX_R);
    g.position.set(wp.x, unitRenderer.topYAt(q, r) + 0.01, wp.z);
    applyGhostMaterial(g, valid);
    scene.add(g);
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
// ---------------------------------------------------------------------------
// Sign scenes `token_signs`, `general_ring*` (R-CLAUDE-R3D-D1-ZETON-ZNACZKI):
// the levels, stars and bands come from `UnitRenderer.sync` itself (raw unit
// fields and `vitalsByRepId`); the assets and the owner resolver are wired as
// main.ts does. `scene.json` `signs`: the names and exact screen boxes of the
// signs drawn by Rust and the parts hidden by `SmallPartLod`; any difference
// fails the scene.
// ---------------------------------------------------------------------------
function wireTokenAssets(): void {
  setUnitOwnerEmblemAssets({
    leaderPortraitUrl: (civId, era) => leaderPortraitUrl(civId, era),
    civSigilSvg: (civId) => civIconSvg(civId, 40),
    barbarianSigilSvg: () => normalizeSvg(chipDeathSvg, 40),
  });
  setUnitUpgradeBadgeAssets({
    barracksSvg: () => normalizeSvg(bldKoszarySvg, 40),
    forgeSvg: () => normalizeSvg(bldKuzniaSvg, 40),
  });
}
function wireSigns(units: UnitRenderer, signs: any): void {
  wireTokenAssets();
  units.setOwnerEmblemResolver((o: number) => signs.emblems[String(o)]);
}
// `owner_colors` (R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR): wireUnitRendererRingStance
// (main.ts:10336-10386) over the owners of `scene.json` `unitOwners` (civ,
// relation, city-state flag); era 1, `isMe` = `me`, barbarians = owner -1 with
// the 'grecy' fallback of `civTypeForOwner` and the forced 'wojna' of
// `getDiploRelation`.
function wireOwners(units: UnitRenderer, u: any): void {
  wireTokenAssets();
  const ownerOf = (o: number) => u.owners.find((x: any) => x.ownerId === o);
  const isMe = (o: number) => o === u.me;
  const civTypeForOwner = (o: number): string => ownerOf(o).civ;
  const civColorFn = (o: number) => civColorForOwner(civsJson as any, o, civTypeForOwner);
  units.setRingStanceResolver((o: number) => {
    if (isMe(o)) return 'own';
    if (isBarbarian(o)) return 'hostile';
    if (ownerOf(o).relation === 'wojna') return 'hostile';
    return 'neutral';
  });
  units.setOwnerColorFn(civColorFn);
  units.setOwnerEmblemResolver((o: number) => ({
    civId: isBarbarian(o) ? null : civTypeForOwner(o),
    era: 1,
    isCityState: ownerOf(o).cityState,
    isBarbarian: isBarbarian(o),
    ringHex: isBarbarian(o) || ownerOf(o).cityState
      ? null
      : '#' + civColorFn(o).toString(16).padStart(6, '0'),
  }));
}
function checkSigns(units: any, res: any, signs: any, canvas: HTMLCanvasElement): object {
  // main.ts:44291-44293 (frame loop).
  units.applySmallPartLod(signs.dist, res.camera.fov, canvas.clientHeight);
  units.applyGeneralRingLod(signs.dist, res.camera.fov, canvas.clientHeight);
  res.scene.updateMatrixWorld();
  const found = new Map<string, THREE.Object3D[]>();
  const add = (label: string, o: THREE.Object3D) => found.set(label, [...(found.get(label) ?? []), o]);
  for (const [id, token] of units.tokens as Map<string, THREE.Object3D>) {
    if (!token.visible) continue;
    for (const g of token.children) {
      for (const o of g.children) {
        if (!o.visible) continue;
        if (g.name === 'veteranBadge') add(`stars:${id}`, o);
        else if (g.name === 'commanderStarBadge') add(`commander:${id}`, o);
        else if (g.name === 'upgradeBadgeRow') add(`${o.position.x < 0 ? 'barracks' : 'forge'}:${id}`, o);
        // PLATE_OWNER_ICON_SIZE = 0.80 (unitStatPlate.ts:164), the only such quad.
        else if (g.name === 'unitStatPlate' && o.renderOrder === 14 && o.scale.x === 0.8) add(`owner:${id}`, o);
      }
    }
  }
  for (const [id, e] of units.generalRings) if (e.ring.mesh.visible) add(`general:${id}`, e.ring.mesh);
  const bad: string[] = [];
  const names = [...found.keys()].sort().join(), want = Object.keys(signs.boxes).sort().join();
  if (names !== want) bad.push(`signs web ${names} rust ${want}`);
  const hidden = units.smallPartLod.hiddenPartCount;
  if (hidden !== signs.hiddenParts) bad.push(`hidden parts web ${hidden} rust ${signs.hiddenParts}`);
  let maxDelta = 0;
  for (const [label, meshes] of found) {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const m of meshes as THREE.Mesh[]) {
      const pos = m.geometry.getAttribute('position');
      for (let k = 0; k < pos.count; k++) {
        const p = new THREE.Vector3().fromBufferAttribute(pos as any, k).applyMatrix4(m.matrixWorld).project(res.camera);
        const x = (p.x * 0.5 + 0.5) * canvas.width, y = (0.5 - p.y * 0.5) * canvas.height;
        b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y);
        b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
      }
    }
    const r = signs.boxes[label];
    if (!r) continue;
    const d = Math.max(...b.map((v, k) => Math.abs(v - r[k])));
    maxDelta = Math.max(maxDelta, d);
    if (!(d <= LABEL_BOX_TOL)) bad.push(`${label} box web ${b} rust ${r}`);
  }
  if (bad.length) throw new Error(`web_compare signs: ${bad.join('; ')}`);
  return { signs: found.size, signBoxMaxDelta: maxDelta, hiddenParts: hidden };
}
// `hidpi_*` (R-CLAUDE-R3D-D1-EKRAN-DPR-20261231): the page has the
// `deviceScaleFactor` of `scene.json` `hidpi.scale`. Its drawing buffer and
// badge canvases must have the sizes the port computed, and so must the web
// code for every device scale, quality and zoom level of the two tables
// (`devicePixelRatio` overridden while they run).
function checkHidpi(res: any, map: any, canvas: HTMLCanvasElement, sc: any, cityOpts: any): void {
  const h = sc.hidpi;
  const bad: string[] = [];
  const same = (what: string, web: number[], rust: number[]) => {
    if (web.join('x') !== rust.join('x')) bad.push(`${what} web ${web.join('x')} rust ${rust.join('x')}`);
  };
  const badgeSizes = (root: THREE.Object3D) => {
    const out: Record<string, number[]> = {};
    root.traverse((o: any) => {
      if (o.isSprite && o.userData.cityId !== undefined) {
        const img = o.material.map.image as HTMLCanvasElement;
        out[String(o.userData.cityId)] = [img.width, img.height];
      }
    });
    return out;
  };
  const sameBadges = (what: string, web: Record<string, number[]>, rust: Record<string, number[]>) => {
    same(`${what} ids`, Object.keys(web).sort() as any, Object.keys(rust).sort() as any);
    for (const id of Object.keys(rust)) same(`${what} badge ${id}`, web[id] ?? [], rust[id]!);
  };
  const real = window.devicePixelRatio;
  if (real !== h.scale) bad.push(`devicePixelRatio ${real}, scene ${h.scale}`);
  same('drawing buffer', [canvas.width, canvas.height], h.buffer);
  sameBadges('frame', badgeSizes(res.scene), h.badgeCanvas);
  console.log(`hidpi web: devicePixelRatio ${real} buffer ${canvas.width}x${canvas.height} badge canvases ${JSON.stringify(badgeSizes(res.scene))}`);
  const setDpr = (d: number) => Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => d });
  const startRatio = res.renderer.getPixelRatio();
  const cssW = canvas.clientWidth, cssH = canvas.clientHeight;
  const hexCount = Object.keys(map.hexes).length;
  for (const row of h.bufferTable) {
    setDpr(row.dpr);
    const preset = resolveRenderPreset(normalizeMapRenderOptions({ renderQuality: row.quality }), hexCount);
    // scene.ts:1630 at start, :3243 after a zoom level change.
    const ratio = row.level === 0 ? Math.min(window.devicePixelRatio, preset.pixelRatioMax)
      : effectivePixelRatio(preset.pixelRatioMax, zoomLodFlags(row.level, preset.shadowsEnabled).pixelRatioMul);
    res.renderer.setPixelRatio(ratio);
    res.renderer.setSize(cssW, cssH, false);
    same(`buffer dpr ${row.dpr} ${row.quality} level ${row.level}`, [canvas.width, canvas.height], row.size);
  }
  for (const row of h.badgeTable) {
    setDpr(row.dpr);
    const scratch = new THREE.Scene();
    const cities = new CityRenderer(scratch, map);
    cities.sync(sc.cities, cityOpts);
    if (cities.setBadgeZoomLod(row.dist)) cities.syncStatChips(sc.cities, cityOpts);
    sameBadges(`dpr ${row.dpr} dist ${row.dist}`, badgeSizes(scratch), row.sizes);
    cities.dispose();
  }
  setDpr(real);
  res.renderer.setPixelRatio(startRatio);
  res.renderer.setSize(cssW, cssH, false);
  if (bad.length) throw new Error(`web_compare hidpi: ${bad.join('; ')}`);
  console.log(`hidpi web: ${h.bufferTable.length} buffer sizes and ${h.badgeTable.length} badge tables equal`);
}
// three.js asks `gl.lineWidth(linewidth * pixelRatio)` for every line. The
// range of D3D11 (ANGLE, WebView2 and Chrome on Windows, the only bundle target
// of the game) and of SwiftShader is 1..1, so such lines stay 1 buffer pixel
// wide; Mesa llvmpipe (the high reference) honours the width and would draw
// them `devicePixelRatio` wide. Held at 1 in the `hidpi_*` scenes only: at
// pixel ratio 1 three.js asks for 1 itself, the `zoom_*` scenes (`dpr` 2) draw
// no lines and `labels_max` (pixel ratio 0.75) passes its 0.75 through.
// Returns the largest width asked for.
function holdLineWidth(): () => number {
  let asked = 1;
  WebGL2RenderingContext.prototype.lineWidth = function (width: number): void {
    asked = Math.max(asked, width);
  };
  return () => asked;
}
// The triangles of the scene graph `buildScene` returns against those of the Rust
// terrain, sky, rivers, desert and forests (`terrainTriangles` of scene.json,
// R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224): a hill, coast piece or cloud that one
// side alone builds fails every scene, in the frame or not.
function checkTerrain(scene: THREE.Scene, want: number): void {
  let got = 0;
  scene.traverse((o: any) => {
    if (!o.isMesh) return;
    const g = o.geometry as THREE.BufferGeometry;
    got += (g.index ? g.index.count : g.getAttribute('position').count) / 3 * (o.isInstancedMesh ? o.count : 1);
  });
  (window as any).__TERRAIN = { web: got, rust: want };
  if (got !== want) throw new Error(`web_compare terrain: ${got} triangles in the web scene, ${want} in Rust`);
}
// Terrain scenes (R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231, `scene.json`
// `terrainKinds` / `terrainHexes` / `terrainPrisms` / `terrainSolids` of
// tests/gpu_web_compare/terrain_kinds.rs): the kinds with a colour and a height
// ROI are every `TerenBazowy` of the web, the test hexes carry the kinds they
// claim, and the prism the web drew on each of them has the surface top and the
// colour (`material.color` x instance colour, linear) of the Rust one. A hex
// with a web hill or mountain solid needs a `solid@` ROI too, and its instance
// matrix, triangle corners and corner colours (`material.color` x instance
// colour x vertex colour) are those of the Rust one. The exact comparison also
// catches what the ROI thresholds let pass.
const TERRAIN_TOL = 1e-5;
function checkTerrainKinds(res: any, map: any, sc: any): void {
  const bad: string[] = [];
  const web = Object.values(TerenBazowy).map(String).sort();
  const got = [...sc.terrainKinds].sort();
  if (web.join() !== got.join()) {
    bad.push(`kinds without a colour and a height ROI: web ${web}, ROIs ${got}`);
  }
  const labels = new Set<string>((sc.roi ?? []).map((r: any) => r.label));
  for (const h of sc.terrainHexes) {
    const teren = map.hexes[`${h.q},${h.r}`]?.terenBazowy;
    if (teren !== h.kind) bad.push(`hex ${h.q},${h.r}: web terrain ${teren}, ROI ${h.kind}`);
    for (const part of ['color', 'height']) {
      if (got.includes(h.kind) && !labels.has(`${part}@${h.kind}`)) bad.push(`no ROI ${part}@${h.kind}`);
    }
  }
  const prisms = new Map<string, { top: number; color: number[] }>();
  const solids = new Map<string, { matrix: number[]; positions: number[]; colors: number[] }>();
  for (const mesh of res.terrainPickMeshes as THREE.InstancedMesh[]) {
    // The prisms are cylinders, the hill and mountain solids merged buffers.
    const cylinder = mesh.geometry.type === 'CylinderGeometry';
    mesh.geometry.computeBoundingBox();
    const top = mesh.geometry.boundingBox!.max.y;
    const material = (mesh.material as THREE.MeshLambertMaterial).color;
    for (let k = 0; k < mesh.count; k++) {
      const hex = res.resolveTerrainPick(mesh, k);
      if (!hex) continue;
      const m = new THREE.Matrix4();
      mesh.getMatrixAt(k, m);
      const c = new THREE.Color(1, 1, 1);
      if (mesh.instanceColor) mesh.getColorAt(k, c);
      const color = [material.r * c.r, material.g * c.g, material.b * c.b];
      if (cylinder) {
        prisms.set(`${hex.q},${hex.r}`, { top: m.elements[13] + top, color });
        continue;
      }
      const position = mesh.geometry.getAttribute('position');
      const vertex = mesh.geometry.getAttribute('color');
      const index = mesh.geometry.index;
      const corners = Array.from({ length: index?.count ?? position.count }, (_, i) => index?.getX(i) ?? i);
      solids.set(`${hex.q},${hex.r}`, {
        matrix: m.elements.slice(),
        positions: corners.flatMap(i => [position.getX(i), position.getY(i), position.getZ(i)]),
        colors: corners.flatMap(i => [vertex.getX(i), vertex.getY(i), vertex.getZ(i)].map((v, n) => v * color[n])),
      });
    }
  }
  for (const h of sc.terrainHexes) {
    if (solids.has(`${h.q},${h.r}`) && !labels.has(`solid@${h.kind}`) && got.includes(h.kind)) {
      bad.push(`no ROI solid@${h.kind}`);
    }
  }
  if (sc.terrainSolids) {
    const rust = new Set<string>(sc.terrainSolids.map((p: any) => `${p.q},${p.r}`));
    for (const h of sc.terrainHexes) {
      const key = `${h.q},${h.r}`;
      if (solids.has(key) !== rust.has(key)) bad.push(`${key} solid: web ${solids.has(key)}, Rust ${rust.has(key)}`);
    }
  }
  const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= TERRAIN_TOL);
  for (const p of sc.terrainSolids ?? []) {
    const w = solids.get(`${p.q},${p.r}`);
    if (!w) continue;
    for (const part of ['matrix', 'positions', 'colors'] as const) {
      if (!same(w[part], p[part])) {
        const at = w[part].findIndex((v, i) => Math.abs(v - p[part][i]) > TERRAIN_TOL);
        bad.push(`${p.q},${p.r} solid ${part}: web ${w[part].length} values, Rust ${p[part].length}, first difference at ${at}: ${w[part][at]} / ${p[part][at]}`);
      }
    }
  }
  for (const p of sc.terrainPrisms ?? []) {
    const w = prisms.get(`${p.q},${p.r}`);
    if (!w) {
      bad.push(`no web prism on ${p.q},${p.r}`);
      continue;
    }
    if (Math.abs(w.top - p.top) > TERRAIN_TOL) bad.push(`${p.q},${p.r} top: web ${w.top}, Rust ${p.top}`);
    if (w.color.some((v, i) => Math.abs(v - p.color[i]) > TERRAIN_TOL)) {
      bad.push(`${p.q},${p.r} colour: web ${w.color}, Rust ${p.color}`);
    }
  }
  if (bad.length) throw new Error(`web_compare terrain kinds: ${bad.join('; ')}`);
  (window as any).__KINDS = {
    kinds: got.length,
    prisms: (sc.terrainPrisms ?? []).length,
    solids: (sc.terrainSolids ?? []).length,
  };
}
// Quality low (R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230, `scene.json`
// `lowQuality` of tests/gpu_web_compare.rs): both sides must really be low.
// Checked on the web: the preset `buildScene` resolves for these options
// (`resolveRenderPreset`, mapRenderStyle.ts:114-160) against the preset of the
// port, then the scene graph it built (shadows, antialiasing, clouds of
// `addRobloxSkyDecor`, lite coast geometries of `getCoastSharedGeometries`)
// against what the Rust frame drew. A frame drawn at low without this data
// fails, so a medium frame can not pass as low.
function checkLowQuality(res: any, map: any, opts: any, want: any): void {
  if (!want) throw new Error('web_compare low quality: no `lowQuality` in scene.json for a low frame');
  const bad: string[] = [];
  const differs = (name: string, web: unknown, rust: unknown) => {
    if (web !== rust) bad.push(`${name}: web ${web}, Rust ${rust}`);
  };
  differs('mapDetailQuality', opts.mapDetailQuality, 'low');
  const preset: any = resolveRenderPreset(normalizeMapRenderOptions(opts), Object.keys(map.hexes).length);
  for (const key of Object.keys(want.preset)) differs(`preset.${key}`, preset[key], want.preset[key]);
  let shadowLights = 0;
  let puffs = 0;
  let coastLite = 0;
  let coastFull = 0;
  const lite = new Set<unknown>(Object.values(getCoastSharedGeometries(true)));
  const full = new Set<unknown>(Object.values(getCoastSharedGeometries(false)));
  res.scene.traverse((o: any) => {
    if (o.isDirectionalLight && o.castShadow) shadowLights++;
    if (!o.isMesh) return;
    if (o.geometry.type === 'IcosahedronGeometry' && o.material.transparent && o.material.opacity === 0.9) puffs++;
    if (lite.has(o.geometry)) coastLite += o.count;
    if (full.has(o.geometry)) coastFull += o.count;
  });
  differs('shadows', res.renderer.shadowMap.enabled || shadowLights > 0, want.drawn.shadows);
  differs('antialias', res.renderer.getContext().getContextAttributes().antialias, want.drawn.antialias);
  differs('clouds', puffs / 5, want.drawn.clouds);
  differs('lite coast instances', coastLite, want.drawn.coastLite);
  differs('full coast instances', coastFull, want.drawn.coastFull);
  (window as any).__LOW = { preset, shadowLights, clouds: puffs / 5, coastLite, coastFull };
  if (bad.length) throw new Error(`web_compare low quality: ${bad.join('; ')}`);
}
// The objects switched by the hex-count thresholds (R-CLAUDE-R3D-D1-MAPA-DUZA-
// UPROSZCZENIA): coast layers (instances, strip height), cloud puffs, river
// meshes and triangles of the `buildScene` graph against `scene.json`
// `simplify` of the large-map scenes (tests/gpu_web_compare/large_maps.rs).
// A strip height or a river batching that no pixel shows still fails.
function checkSimplify(scene: THREE.Scene, want: any): unknown {
  const coast = new Map<string, { instances: number; height: number }>();
  let clouds = 0, riverMeshes = 0, riverTriangles = 0;
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-4;
  scene.traverse((o: any) => {
    if (!o.isMesh) return;
    const g = o.geometry as THREE.BufferGeometry & { parameters?: any };
    const p = g.parameters ?? {};
    if (o.isInstancedMesh) {
      // getCoastSharedGeometries (mapRenderStyle.ts:1490-1517), R = HEX_R.
      const layer = g.type === 'CylinderGeometry' && near(p.radiusTop, HEX_R * 0.91) ? 'waterPool'
        : g.type === 'CylinderGeometry' && near(p.radiusTop, HEX_R * 0.86) ? 'waterLagoon'
          : g.type === 'BoxGeometry' && near(p.width, HEX_R * 1.04) ? 'waterEdge'
            : g.type === 'BoxGeometry' && near(p.width, HEX_R * 0.78) ? 'waterTongue'
              : g.type === 'BoxGeometry' && near(p.width, HEX_R * 1.02) ? 'landSand' : null;
      if (!layer) return;
      if (coast.has(layer)) throw new Error(`web_compare simplify: two ${layer} meshes`);
      g.computeBoundingBox();
      coast.set(layer, { instances: o.count, height: g.boundingBox!.max.y - g.boundingBox!.min.y });
    } else if (g.type === 'IcosahedronGeometry' && (o.material as any).opacity === 0.9) {
      clouds++; // addRobloxSkyDecor (robloxCity.ts:270-293)
    } else if ([50, 55, 58].includes(o.renderOrder)) {
      // River ribbons and mouths (scene.ts:2895-2992).
      riverMeshes++;
      riverTriangles += g.index!.count / 3;
    }
  });
  const got = { coast: [...coast].map(([name, v]) => ({ coast: name, ...v })), clouds, riverMeshes, riverTriangles };
  const bad: string[] = [];
  const layers = new Set<string>([...coast.keys(), ...want.coast.map((c: any) => c.coast)]);
  for (const name of layers) {
    const w = coast.get(name);
    const r = want.coast.find((c: any) => c.coast === name);
    if (!w || !r || w.instances !== r.instances || !near(w.height, r.height)) {
      bad.push(`${name} web ${JSON.stringify(w ?? null)} rust ${JSON.stringify(r ?? null)}`);
    }
  }
  for (const k of ['clouds', 'riverMeshes', 'riverTriangles'] as const) {
    if (got[k] !== want[k]) bad.push(`${k} web ${got[k]} rust ${want[k]}`);
  }
  if (bad.length) throw new Error(`web_compare simplify: ${bad.join('; ')}`);
  return got;
}
// ---------------------------------------------------------------------------
// `zoom_*` scenes (R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-20261230, Rust
// `gpu_web_compare/zoom.rs`): the zoom-out ladder of the web scene itself.
// `zoomProbe` reads what is switched at a distance (level, shadows, pixel
// ratio, drawing buffer, drawn instances per family, shadow casters) from the
// objects of `buildScene` after `setZoomLod`; the four thresholds are bisected
// with `getZoomLodLevel`. `scene.json` `zoomStep.switches` must have the same
// distances (bit for bit) and the same probes on both sides of each one. Then
// the game camera moves from `from` to `dist` (one frame drawn in between, so
// three.js has compiled the state it leaves) and the frame is the one after
// the switch, as in the frame loop (main.ts:44286-44289).
// ---------------------------------------------------------------------------
// scene.ts:1677-1678.
const SUN_POSITION = new THREE.Vector3(60, 100, 40);
function runZoomStep(res: any, map: any, canvas: HTMLCanvasElement, z: any): object {
  const mapSpan = Math.max(map.szerokoscQ, map.wysokoscR) * HEX_R * 1.85;
  const ctl = new CameraController(res.camera, canvas, res.center, {
    minDist: 8 / 3, maxDist: Math.max(320, mapSpan * 1.2), keyPanSpeed: 0.3,
  });
  const { minDist, maxDist } = ctl.getDistLimits();
  const zoomTo = (d: number): number => {
    res.setZoomLod(d, minDist, maxDist);
    return res.getZoomLodLevel();
  };
  // The sun, not the fill light of the roblox style.
  const suns: THREE.DirectionalLight[] = [];
  res.scene.traverse((o: any) => {
    if (o.isDirectionalLight && o.position.equals(SUN_POSITION)) suns.push(o);
  });
  if (suns.length !== 1) throw new Error(`web_compare zoom: ${suns.length} suns`);
  // The styled overlays (dunes, oases): the meshes beside the instanced ones
  // that the web itself hides at `styledDecor` off (t = 0.5).
  zoomTo(minDist + 0.5 * (maxDist - minDist));
  const overlays = (res.scene.children as any[]).filter((o) => !o.visible && !o.isInstancedMesh);
  const picks = new Set<any>(res.terrainPickMeshes);
  const coastMats = [coastWaterMaterial(), coastSandMaterial()];
  const drawn = (m: THREE.InstancedMesh): number => {
    const at = new THREE.Matrix4();
    let n = 0;
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, at);
      if (at.determinant() !== 0) n++;
    }
    return n;
  };
  const zoomProbe = (d: number): any => {
    const level = zoomTo(d);
    const shadows: boolean = res.renderer.shadowMap.enabled && suns[0]!.castShadow;
    const got = { prisms: 0, solids: 0, coast: 0, forest: 0 };
    let casters = 0, rivers = 0;
    res.scene.traverseVisible((o: any) => {
      if (o.isInstancedMesh) {
        const kind = o.material === TEREN_MATERIAL ? 'solids'
          : o.material === LAS_MATERIAL || o.material === DJUNGLA_MATERIAL ? 'forest'
            : coastMats.includes(o.material) ? 'coast'
              : picks.has(o) ? 'prisms' : null;
        if (kind === null) return;
        const n = drawn(o);
        got[kind] += n;
        if (shadows && o.castShadow) casters += n;
      } else if (o.isMesh && [50, 55, 58].includes(o.renderOrder) && o.material.fog === false) {
        rivers++;
      }
    });
    return {
      level, shadows, pixelRatio: res.renderer.getPixelRatio(), buffer: [canvas.width, canvas.height],
      ...got, desert: overlays.filter((o) => o.visible).length, rivers, casters,
    };
  };
  const bad: string[] = [];
  const same = (what: string, web: any, rust: any) => {
    for (const k of new Set([...Object.keys(web), ...Object.keys(rust)])) {
      if (JSON.stringify(web[k]) !== JSON.stringify(rust[k])) {
        bad.push(`${what} ${k}: web ${JSON.stringify(web[k])} rust ${JSON.stringify(rust[k])}`);
      }
    }
  };
  if (minDist !== z.limits[0] || maxDist !== z.limits[1]) bad.push(`limits web ${minDist},${maxDist} rust ${z.limits}`);
  const switches: any[] = [];
  for (let k = 1; k <= 4; k++) {
    let near = minDist, far = maxDist;
    for (;;) {
      const mid = near + (far - near) / 2;
      if (mid <= near || mid >= far) break;
      if (zoomTo(mid) >= k) far = mid;
      else near = mid;
    }
    const web = { level: k, near, far, before: zoomProbe(near), after: zoomProbe(far) };
    switches.push(web);
    const rust = z.switches[k - 1];
    if (web.near !== rust.near || web.far !== rust.far) {
      bad.push(`threshold ${k}: web ${web.near} -> ${web.far} rust ${rust.near} -> ${rust.far}`);
    }
    same(`threshold ${k} before`, web.before, rust.before);
    same(`threshold ${k} after`, web.after, rust.after);
  }
  zoomTo(z.from);
  ctl.focusAt(z.target[0], z.target[1], z.from);
  res.camera.updateMatrixWorld();
  res.renderer.render(res.scene, res.camera);
  ctl.focusAt(z.target[0], z.target[1], z.dist);
  res.camera.updateMatrixWorld();
  const { dist } = ctl.getFocusState();
  ctl.dispose();
  const frame = zoomProbe(dist);
  same('frame', frame, z.expect);
  if (z.check && bad.length) throw new Error(`web_compare zoom: ${bad.slice(0, 8).join('; ')}`);
  return { zoomFrame: { dist, ...frame }, zoomSwitches: switches, zoomDiffs: bad.length };
}
// `revealData` of the scenes reveal_land / reveal_rivers: the terrain instances
// with a non-zero matrix by hex (terrainPickMeshes), the ocean plane and frame
// bars, the background, the scene fog and the drawn index array of every river
// ribbon (element by element), read from the web scene after setFog. Any
// difference is an error.
function checkRevealData(res: any, want: any): object {
  const drawn: string[] = [];
  const m = new THREE.Matrix4();
  for (const mesh of res.terrainPickMeshes as THREE.InstancedMesh[]) {
    if (!mesh.visible) continue;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      if (m.elements.slice(0, 11).every((v) => v === 0)) continue;
      const h = res.resolveTerrainPick(mesh, i);
      if (h) drawn.push(`${h.q},${h.r}`);
    }
  }
  drawn.sort();
  const meshes = res.scene.children.filter((o: any) => o.isMesh);
  const ocean = meshes.find((o: any) => o.renderOrder === -10);
  if (!ocean) throw new Error('web_compare reveal: no ocean plane in the web scene');
  const rivers = meshes.filter((o: any) => [50, 55, 58].includes(o.renderOrder) && o.material.fog === false);
  const used = new Set<number>();
  const wrong: string[] = [];
  let indices = 0;
  for (const [x, y, z, rust] of want.rivers as [number, number, number, number[]][]) {
    const k = rivers.findIndex((o: any, i: number) => {
      if (used.has(i)) return false;
      o.geometry.computeBoundingSphere();
      const c = o.geometry.boundingSphere.center;
      return Math.hypot(c.x - x, c.y - y, c.z - z) <= 1e-3;
    });
    if (k < 0) {
      wrong.push(`no web ribbon at ${x},${y},${z}`);
      continue;
    }
    used.add(k);
    const o = rivers[k] as any;
    const g = o.geometry as THREE.BufferGeometry;
    // A hidden mesh draws nothing; a non-indexed one draws 0..n-1.
    const got: number[] = !o.visible ? [] : g.index ? Array.from(g.index.array)
      : Array.from({ length: g.getAttribute('position').count }, (_, i) => i);
    indices += got.length;
    const at = got.findIndex((v, i) => v !== rust[i]);
    if (got.length !== rust.length) wrong.push(`ribbon at ${x},${z}: web ${got.length} indices, Rust ${rust.length}`);
    else if (at >= 0) wrong.push(`ribbon at ${x},${z}: index ${at} is web ${got[at]}, Rust ${rust[at]}`);
  }
  if (used.size !== rivers.length) wrong.push(`${rivers.length} web ribbons, ${used.size} matched`);
  const same = (name: string, web: unknown, rust: unknown) => {
    if (web !== rust) wrong.push(`${name}: web ${web}, Rust ${rust}`);
  };
  // Ocean plane + four frame bars share one visibility (scene.ts:3644-3648).
  same('backdrop meshes', ocean.visible ? 5 : 0, want.backdrop);
  same('background', res.scene.background.getHex(), want.background);
  same('scene fog', res.scene.fog !== null, want.sceneFog);
  const count = (a: string[]) => a.reduce((o, k) => o.set(k, (o.get(k) ?? 0) + 1), new Map<string, number>());
  const w = count(drawn), r = count(want.terrain);
  for (const k of new Set([...w.keys(), ...r.keys()])) {
    if (w.get(k) !== r.get(k)) wrong.push(`terrain ${k}: web ${w.get(k) ?? 0}, Rust ${r.get(k) ?? 0}`);
  }
  const info = { terrain: drawn.length, rivers: rivers.length, indices, wrong: wrong.length };
  if (wrong.length) throw new Error(`web_compare reveal data ${JSON.stringify(info)}: ${wrong.slice(0, 6).join('; ')}`);
  return info;
}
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
  const askedLineWidth = sc.hidpi ? holdLineWidth() : null;
  const res = await buildScene(map, canvas, opts);
  if (opts?.renderQuality === 'low') checkLowQuality(res, map, opts, sc.lowQuality);
  if (sc.terrainTriangles !== undefined) checkTerrain(res.scene, sc.terrainTriangles);
  const simplify = sc.simplify ? checkSimplify(res.scene, sc.simplify) : undefined;
  if (sc.terrainKinds !== undefined) checkTerrainKinds(res, map, sc);
  // `terraces`: terraces built after the scene (syncHexUlepszenieFields).
  for (const hexKey of sc.terracesBuilt ?? []) map.hexes[hexKey].ulepszenia = ['tarasy'];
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
  if (sc.gameCamera) gameCamera(res, map, canvas, sc.gameCamera);
  const zoomStepInfo = sc.zoomStep ? runZoomStep(res, map, canvas, sc.zoomStep) : {};
  if (sc.fog) {
    // main.ts: addExplored(explored, vis) before setFog → explored ⊇ visible.
    // `reveal`: the options of refreshFog (main.ts:13489-13494, scenes
    // reveal_land / reveal_rivers).
    res.setFog(new Set<string>(sc.fog.visible), new Set<string>(sc.fog.explored), sc.reveal && {
      landReveal: sc.reveal.landReveal,
      riverRevealKeys: new Set<string>(sc.reveal.riverKeys),
    });
  }
  const fogged: HexGroup[] = [];
  // Camera at a zoom limit (R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM), see below.
  let signInfo = {};
  const zoomed = sc.zoomLimit ? zoomToLimit(res, map, canvas, sc.zoomLimit) : null;
  if (sc.cities) {
    const cities = new CityRenderer(res.scene, map);
    const cityOpts = {
      playerOwnerId: 0,
      // `cities-size` (R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223): era per owner,
      // as `_cityRenderOpts.getEra` (main.ts:2949); absent = default 1.
      ...(sc.cityEra ? { getEra: (o: number) => sc.cityEra[String(o)] ?? 1 } : {}),
      // `walls_*` (R-CLAUDE-R3D-D1-SCENA-MIASTA-MURY-20261230): civ, colour
      // and wall of `_cityRenderOpts` (main.ts:2955-2978).
      ...(sc.cityCiv ? { getCiv: (o: number) => sc.cityCiv[String(o)] } : {}),
      ...(sc.cityColors ? { ownerColorFn: (o: number) => sc.cityColors[String(o)] } : {}),
      ...(sc.cityWalls ? { getWallKind: (id: string) => sc.cityWalls[id] ?? 'none' } : {}),
      ...(sc.hideStatChips ? { hideStatChips: true } : {}),
      getMapOutlineKind: (o: number) => (o === 0 ? 'player' : o === 1 ? 'war' : null),
      // `revolt` / `revolt_far` (R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230): civ per
      // owner and `getRevolt` (main.ts:2967-2970) with the ids the engine judged.
      ...(sc.cityCiv ? { getCiv: (o: number) => sc.cityCiv[String(o)] } : {}),
      ...(sc.revolt ? { getRevolt: (id: string) => sc.revolt.includes(id) } : {}),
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
    if (sc.hidpi) checkHidpi(res, map, canvas, sc, cityOpts);
  }
  if (sc.units) {
    const units = new UnitRenderer(res.scene, map);
    units.setCityHexKeys(new Set<string>());
    const st = sc.stack;
    if (sc.signs) wireSigns(units, sc.signs);
    if (sc.unitOwners) wireOwners(units, sc.unitOwners);
    units.sync(sc.units, st && {
      visibleIds: new Set<string>(st.visibleIds),
      badgeByRepId: new Map<string, number>(st.badgeByRepId),
      starvingRepIds: new Set<string>(st.starvingRepIds),
      goldDeficitRepIds: new Set<string>(st.goldDeficitRepIds),
      ...(st.vitalsByRepId ? { vitalsByRepId: new Map(st.vitalsByRepId) } : {}),
    } as any,
    // `deferred_token`: `dimmedUnitIds` of the deferred reveal (main.ts:14553).
    sc.dimmed ? new Set<string>(sc.dimmed) : undefined);
    if (st) tagUnitSprites(units);
    if (sc.signs || sc.unitOwners) {
      if (sc.signs) signInfo = checkSigns(units, res, sc.signs, canvas);
      // Portraits and SVG icons repaint the canvases on `Image.onload`.
      await new Promise((r) => setTimeout(r, 1500));
    }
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
    fogged.push(...addMapObjects(res.scene, map, units, sc.depositEra ?? 1, res.hideDecorAtHex));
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
  if (sc.ruins) {
    // `wonder_ruins*` (R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230):
    // syncWonderRender (main.ts:4315-4318) once per era table of sc.ruins, so
    // the standing wonders turn into ruins on the same renderer, as in the
    // game. `ruin` = wonderIsRuin (main.ts:4199-4203), colours = civColorFn.
    const s = sc.ruins;
    const civColorFn = (o: number) => civColorForOwner(
      civsJson as any, o, (id) => s.owners.find((x: any) => x.ownerId === id).civ,
    );
    const isRuin = (wonderId: string, era: number) => {
      const wonder = getWonderById(wonderId);
      return !!wonder && era > getWonderAbsolutEpoka(wonder);
    };
    const wonders = new WonderRenderer(res.scene, map);
    for (const eras of s.eras) {
      wonders.sync(
        s.placed.map((p: any) => ({ ...p, ruin: isRuin(p.wonderId, eras[p.ownerId]) })),
        { ownerColorFn: civColorFn },
      );
    }
  }
  // reapplyCityHexDecorHides / reapplyWonderHexDecorHides (main.ts:16209-16212,
  // :4311-4313): `hideDecorAtHex` of the pin scene on every city and wonder hex
  // (R-CLAUDE-R3D-D1-SCENY-MODELE-20261224).
  for (const hexKey of sc.decorHides ?? []) res.hideDecorAtHex(hexKey);
  if (sc.selection) {
    // syncPlayerUnitSelectionOnMap order (main.ts:7119-7132): ring,
    // highlight, route (units.ts:6524-6684), no turn labels.
    const units = new UnitRenderer(res.scene, map);
    const s = sc.selection;
    units.setSelectionHex(s.hex[0], s.hex[1], s.owner);
    units.setHighlight(new Set<string>(s.highlight));
    units.setPathRoute(s.route);
  }
  if (sc.moveRange) {
    // syncPlayerUnitSelectionOnMap (main.ts:7119-7132) with the route of an
    // attack order (setPathRoute, main.ts:31175); the second route needs a
    // second renderer (R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224).
    const s = sc.moveRange;
    s.routes.forEach((route: any, k: number) => {
      const units = new UnitRenderer(res.scene, map);
      if (k === 0) {
        units.setSelectionHex(s.hex[0], s.hex[1], s.owner);
        units.setHighlight(new Set<string>(s.highlight));
      }
      units.setPathRoute(route);
    });
  }
  if (sc.sessionMove) w.__INFO = await runSessionMove(res, map, sc.sessionMove, wireOwners);
  const sieges = sc.siege ? addSieges(res, map, sc.siege) : null;
  if (sc.build) addBuildMarks(res.scene, map, sc.build);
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
  if (sc.tradeRoutes) {
    // refreshTradeRoutesOverlay (main.ts:15395-15396,
    // R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224).
    res.scene.add(buildTradeRoutesOverlayGroup(map, sc.tradeRoutes));
  }
  res.renderer.render(res.scene, res.camera);
  w.__PNG = canvas.toDataURL('image/png');
  if (askedLineWidth) {
    console.log(`hidpi web: three.js asked for line width ${askedLineWidth()}, held at 1 (range 1..1 of D3D11)`);
  }
  const zoomInfo = zoomed ? checkLabels(res, zoomed, sc, canvas) : {};
  const drawOrder = sc.drawOrder ? checkDrawOrder(res, sc.drawOrder, sc.webOnlyAllowed) : undefined;
  // What setFog left to draw, against `revealData` of the Rust scene. A
  // negative test changes the Rust frame on purpose and leaves it to the ROIs.
  const revealInfo = sc.revealData && (!sc.webOnlyAllowed || sc.revealDataAlways)
    ? checkRevealData(res, sc.revealData) : undefined;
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
    // `zoom_*`: from level 1 the sun casts nothing (scene.ts:3246).
    res.scene.traverse((o: any) => {
      if (o.isDirectionalLight && (o.castShadow || (sc.zoomStep && o.position.equals(SUN_POSITION)))) suns.push(o);
    });
    if (suns.length !== 1) throw new Error(`web_compare: ${suns.length} shadow casting lights, expected the sun`);
    res.renderer.shadowMap.enabled = false;
    suns[0]!.castShadow = false;
    res.renderer.render(res.scene, res.camera);
    w.__PNG_LIT = canvas.toDataURL('image/png');
    suns[0]!.intensity = 0;
    res.renderer.render(res.scene, res.camera);
    w.__PNG_DARK = canvas.toDataURL('image/png');
  }
  const camInfo = { pos: res.camera.position.toArray() };
  const siegeInfo = sieges ? checkSiegeZoom(res, map, canvas, sieges, sc.siege) : {};
  w.__CAM = { terrainTriangles: w.__TERRAIN, lowQuality: w.__LOW, terrainKinds: w.__KINDS, simplify, ...zoomStepInfo, ...zoomInfo, ...signInfo, ...siegeInfo, drawOrder, revealInfo, ...camInfo, fov: res.camera.fov, near: res.camera.near, far: res.camera.far, bg: (res.scene.background as any)?.getHexString?.() };
  w.__DONE = true;
})().catch(e => { (window as any).__ERR = String(e && e.stack || e); });
