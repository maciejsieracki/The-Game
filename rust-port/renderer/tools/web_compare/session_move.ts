// The `sessionMove` scenes (R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225): a march
// order of a whole stack with cities, wonders, embarking and the fog of war, as
// main.ts runs it at pin 07d2fbd72. main.ts itself is not bundled (DOM / game
// state): its bodies are repeated 1:1 below over the pin modules it imports,
// reduced to one turn without deals, forts, sieges, villages and camps.
// Everything drawn is computed here from the state before the order; `expect`
// (the results of the Rust rules) is only compared.
import { CityRenderer } from './render/cities';
import { WonderRenderer } from './render/wonderRenderer';
import { UnitRenderer } from './render/units';
import { ikonaIdToBronzeCiv } from './render/bronzeCity';
import { civColorForOwner } from './game/civ-visual';
import { computeStackDisplay, activeUnitStack, deductStackRuchLeft, planningStackRuchLeft, unitWithPlanningStackRuch } from './game/armyMerge';
import { applyEmbarkStateAfterMove, moveCostFnFor } from './game/embarkation';
import { canUnitOccupyCityHex, foreignCityHexKeys } from './game/city-hex-movement';
import { addExplored, allHexKeys, buildUnitSightResolver, computePlayerVisibility, computeVisibleAlongPath, unitsVisibleOnMap } from './game/visibility';
import { executeMarchStep } from './game/planned-march';
import { buildMoveOccupancy, computeReachable, configureTerrainMovement, type RuntimeUnit } from './units/setup';
import terrainMovementJson from '../data/terrain-movement.json';
import civsJson from '../data/civs.json';
import unitsJson from '../data/units.json';

const keyOf = (q: number, r: number) => `${q},${r}`;
const defs = unitsJson as any[];
// main.ts:33003-33005
const lookupUnitDef = (typeId: string) => defs.find((d) => d['Jednostka'] === typeId);

// Both sides of `expect` in one form: sorted, ids as strings.
function norm(units: any[], stacks: any, visible: Iterable<string>, explored: Iterable<string>): object {
  const byId = (a: any[], b: any[]) => (String(a[0]) < String(b[0]) ? -1 : 1);
  const vital = (v: any) => Object.fromEntries(Object.entries(v).sort(byId));
  return {
    units: units.map((u) => [String(u.id), u.ownerId, u.typeId, u.q ?? u.hex.q, u.r ?? u.hex.r, u.ruchLeft, u.embarked === true]).sort(byId),
    visibleIds: [...stacks.visibleIds].map(String).sort(),
    badges: [...stacks.badgeByRepId].map(([id, n]: any) => [String(id), n]).sort(byId),
    vitals: [...stacks.vitalsByRepId].map(([id, v]: any) => [String(id), vital(v)]).sort(byId),
    visible: [...visible].sort(),
    explored: [...explored].sort(),
  };
}

export async function runSessionMove(res: any, map: any, m: any, wireOwners: (units: UnitRenderer, u: any) => void): Promise<object> {
  configureTerrainMovement(terrainMovementJson.costs, terrainMovementJson.forestExtra);
  const ME = m.me as number, fogOn = m.fog as boolean;
  const units = (m.units as RuntimeUnit[]).map((u) => ({ ...u })), cities = m.cities as any[];
  const civTypeForOwner = (o: number): string => m.owners.find((x: any) => x.ownerId === o).civ;
  const civColorFn = (o: number) => civColorForOwner(civsJson as any, o, civTypeForOwner);
  const unitRenderer = new UnitRenderer(res.scene, map);
  const cityRenderer = new CityRenderer(res.scene, map);
  const wonderRenderer = new WonderRenderer(res.scene, map);
  wireOwners(unitRenderer, { me: ME, owners: m.owners });

  const unitSight = buildUnitSightResolver(defs as any);
  const explored = new Set<string>();
  const ALL_KEYS = new Set<string>(allHexKeys(map));
  const currentVisible = () => computePlayerVisibility({
    map, playerUnits: units.filter((u) => u.ownerId === ME), playerCities: cities.filter((c) => c.ownerId === ME), unitSight,
  });
  // _cityRenderOpts (main.ts:2939-3005): no buildings, no production.
  const cityOpts = (vis: Set<string>) => ({
    getEra: () => 1,
    getCiv: (o: number) => ikonaIdToBronzeCiv(civTypeForOwner(o)),
    getLevel: (id: string) => Math.max(1, Math.min(10, cities.find((c) => c.id === id)?.population ?? 1)),
    getWallKind: () => 'none',
    getMapOutlineKind: (o: number) => (o === ME ? 'player' : 'war'),
    // cityFogVisible (main.ts:13082-13086)
    isVisible: (c: any) => !fogOn || c.ownerId === ME || vis.has(keyOf(c.q, c.r)),
    ownerColorFn: civColorFn,
    getCivIconId: civTypeForOwner,
    playerOwnerId: ME,
  } as any);
  let anim: { movingStackIds: string[] } | null = null;
  let forceVisibleUnitId: string | null = null;
  let last: any = null;
  // main.ts:14441-14564
  function syncUnitsRender(src: RuntimeUnit[], vis: Set<string>): void {
    const display = computeStackDisplay(src, (u) => lookupUnitDef(u.typeId)['meleeAttack'], {
      maxHpOf: (u) => lookupUnitDef(u.typeId)['Health'],
      defOf: (u) => lookupUnitDef(u.typeId),
    });
    last = { src: src.map((u) => ({ ...u })), display: { ...display, visibleIds: new Set(display.visibleIds) } };
    if (anim) for (const sid of anim.movingStackIds) display.visibleIds.add(sid);
    unitRenderer.setForceVisibleUnitId(forceVisibleUnitId);
    unitRenderer.setCityHexKeys(new Set(cities.map((c) => keyOf(c.q, c.r))));
    unitRenderer.sync(src, display);
    const forest = new Set<string>();
    for (const u of src) if (display.visibleIds.has(u.id)) forest.add(keyOf(u.q, u.r));
    if (forceVisibleUnitId) {
      const fu = units.find((u) => u.id === forceVisibleUnitId);
      if (fu) forest.add(keyOf(fu.q, fu.r));
    }
    res.syncForestForUnits(forest);
    cityRenderer.syncStatChips(cities, cityOpts(vis));
  }
  // main.ts:13475-13513
  function refreshFog(): object {
    const vis = currentVisible();
    addExplored(explored, vis);
    if (fogOn) {
      res.setFog(vis, new Set(explored), { landReveal: false });
      syncUnitsRender(unitsVisibleOnMap(units, vis, ME), vis);
      cityRenderer.applyFogVisibility(vis, true, ME);
      wonderRenderer.applyFogVisibility(vis, true);
    } else {
      res.setFog(ALL_KEYS, ALL_KEYS);
      syncUnitsRender(unitsVisibleOnMap(units, ALL_KEYS, ME), vis);
      cityRenderer.applyFogVisibility(ALL_KEYS, false, ME);
      wonderRenderer.applyFogVisibility(ALL_KEYS, false);
    }
    return norm(last.src, last.display, vis, explored);
  }
  // Start of the game (main.ts:46138-46152).
  wonderRenderer.sync(m.wonders, { ownerColorFn: civColorFn });
  cityRenderer.sync(cities, cityOpts(currentVisible()));
  for (const h of [...cities, ...m.wonders]) res.hideDecorAtHex(keyOf(h.q, h.r));
  const got: any = { before: refreshFog() };

  // The order: executeMarchSegmentForUnit (main.ts:31477-31544).
  const u = units.find((x) => x.id === m.unitId)!;
  const playerStackAt = () => activeUnitStack(units, u);
  const occupiedForMove = () => {
    const occ = buildMoveOccupancy(units, u.ownerId, playerStackAt().map((s) => s.id));
    for (const k of foreignCityHexKeys(u.ownerId, cities)) { occ.add(k); occ.passThrough.delete(k); }
    return occ;
  };
  const costFn = () => moveCostFnFor(u, m.seafaring.includes(u.ownerId), []);
  const stack = playerStackAt();
  const result = executeMarchStep(
    unitWithPlanningStackRuch(u, stack), { destQ: m.dest.q, destR: m.dest.r }, map, occupiedForMove(),
    planningStackRuchLeft(stack), (q, r) => canUnitOccupyCityHex(u.ownerId, q, r, cities), Math.max(1, u.ruch),
    undefined, costFn(),
  );
  if (!result.ok || !result.arrived) throw new Error(`web_compare move: ${result.stopDetail}`);
  // startAnimatedMove (main.ts:31387-31422)
  const end = result.movePath[result.movePath.length - 1]!;
  unitRenderer.setSelectionHex(u.q, u.r, u.ownerId);
  const points = [{ q: u.q, r: u.r }, ...result.movePath].map((h) => unitRenderer.getTokenPlacement(h.q, h.r));
  anim = { movingStackIds: stack.map((s) => s.id) };
  forceVisibleUnitId = u.id;
  unitRenderer.setSelectionHex(end.q, end.r, u.ownerId);
  syncUnitsRender(fogOn ? unitsVisibleOnMap(units, currentVisible(), ME) : units, currentVisible());
  unitRenderer.clearPathRoute();
  unitRenderer.clearHighlight();
  // renderLoop (main.ts:44073-44224), 60 frames per second.
  let seg = 0, t = 0;
  for (;;) {
    t += Math.min(1 / 60, 0.1) / 0.14;
    while (t >= 1 && seg < points.length - 2) { t -= 1; seg++; }
    if (seg >= points.length - 2 && t >= 1) break;
    const tc = Math.min(Math.max(t, 0), 1);
    const p0 = points[seg]!, p1 = points[seg + 1]!;
    for (const sid of anim.movingStackIds) {
      unitRenderer.setTokenWorldPosition(sid, p0.x + (p1.x - p0.x) * tc, p0.y + (p1.y - p0.y) * tc, p0.z + (p1.z - p0.z) * tc);
    }
  }
  // Animation complete (main.ts:44084-44170).
  for (const su of stack) { su.q = end.q; su.r = end.r; }
  deductStackRuchLeft(stack, result.cost);
  const shownNow = () => (fogOn ? unitsVisibleOnMap(units, currentVisible(), ME) : units);
  if (applyEmbarkStateAfterMove(stack, map)) syncUnitsRender(shownNow(), currentVisible());
  anim = null;
  forceVisibleUnitId = null;
  for (const su of stack) addExplored(explored, computeVisibleAlongPath(result.movePath, map, unitSight(su)));
  got.after = refreshFog();
  unitRenderer.setSelectionHex(u.q, u.r, u.ownerId);
  let reachable = new Set<string>();
  if (planningStackRuchLeft(playerStackAt()) > 0) {
    reachable = computeReachable(unitWithPlanningStackRuch(u, playerStackAt()), map, occupiedForMove(), costFn());
    unitRenderer.setHighlight(reachable);
  } else unitRenderer.clearHighlight();

  const e = m.expect;
  const hexes = (v: any[]) => v.map((h) => keyOf(h.q, h.r));
  got.path = hexes(result.movePath);
  got.reachable = [...reachable].sort();
  got.colors = m.owners.map((o: any) => civColorFn(o.ownerId));
  const want: any = {
    before: norm(e.before.units, e.before.stacks, e.before.visible, e.before.explored),
    after: norm(e.after.units, e.after.stacks, e.after.visible, e.after.explored),
    path: hexes(e.movePath), reachable: hexes(e.reachable).sort(), colors: e.colors,
  };
  const bad: string[] = [];
  const diff = (at: string, a: any, b: any) => {
    if (JSON.stringify(a) === JSON.stringify(b)) return;
    if (a && b && !Array.isArray(a) && typeof a === 'object') for (const k of Object.keys(a)) diff(`${at}.${k}`, a[k], b[k]);
    else bad.push(`${at}: web ${JSON.stringify(a)} rust ${JSON.stringify(b)}`);
  };
  diff('move', got, want);
  if (bad.length) throw new Error(`web_compare move: ${bad.join('; ').slice(0, 2000)}`);
  // Portraits, sigils and badges repaint their canvases on `Image.onload`.
  await new Promise((r) => setTimeout(r, 1500));
  return { path: got.path, units: got.after.units, badges: got.after.badges, vitals: got.after.vitals };
}
