import re,json,subprocess,os
S='/tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run'
web=open(S+'/web/gra/src/map/gen-helpers.ts').read()
R=S+'/port/engine/src/domain/mapgen/'; O=S+'/port-instr/engine/src/domain/mapgen/'
pairs='''topUpRiverGridCoverage enforceMaxDryLowlandPatches fillDryLowlandPatches=fill_inner tryDrainDryPatchFromRelief
tryForceCellRiverConnection tryForceRiverThroughDryPatch trySubdivideDryPatch tryPlaceGridSource buildGridRouteCandidates
traceRiverForGridFill traceRiver traceRiverFromCoast aStarRiverToSea aStarRiverToTarget greedyRiverDrainToSea
growRiverInlandBeforeDrainage growRiverFromCoastInland collectInlandDrainGrowCandidates collectCoastInlandGrowCandidates=collect_candidates
traceMediumRiver traceTributary buildOceanReachableRiverHexKeys collectRiverPathHexKeys oceanConnectedWaterKeys collectRiverHexKeys
estimateLandCentroidFromSeed=centroid_bfs ensureRiverGridAndProximity generateMediumTributariesFromMainRivers
finalizeMediumPath buildOpenOceanDistanceField rankNetworkJunctionCandidates computeRiverProximityStats
isPathTooCloseToRiverHexes sanitizeRiverTurnWindow repairRiverPathAdjacency generateRivers groupLandMassKeys
finalizeCoastAndInlandWater'''.split()
patches=[]; files={}
def rf(p):
    if p not in files: files[p]=open(p).read()
    return files[p]
allrs=[os.path.join(d,f) for d,_,fs in os.walk(R) for f in fs if f.endswith('.rs')]
for pr in pairs:
    w,_,r=pr.partition('='); r=r or re.sub(r'([A-Z])',lambda m:'_'+m[1].lower(),w).replace('a_star','a_star')
    m=re.findall(r'^(?:export )?function '+w+r'[(<]',web,re.M)
    if len(m)!=1: print('web?',w,len(m)); continue
    i=web.index(m[0]); j=re.compile(r'^(?:\}?\):? ?.*|.*\).*) \{$',re.M).search(web,i)
    sig=web[i:j.end()]
    patches.append([sig,sig+f' __c("{w}");'])
    hit=[(p,mm) for p in allrs for mm in re.finditer(r'^(?:pub(?:\(crate\))? )?fn '+r+r'[(<]',open(p).read(),re.M)]
    if len(hit)!=1: print('rust?',r,len(hit)); continue
    p=hit[0][0]; t=rf(p); i=re.search(r'^(?:pub(?:\(crate\))? )?fn '+r+r'[(<]',t,re.M).start(); j=t.index(' {\n',i)+3
    files[p]=t[:j]+f'    crate::wprof::c("{w}");\n'+t[j:]
def rs(f,a,b,n=1):
    p=R+f; t=rf(p); assert t.count(a)==n,(f,a,t.count(a)); files[p]=t.replace(a,b)
def ws(a,b):
    assert web.count(a)==1,(a,web.count(a)); patches.append([a,b])
# A* expansions
ws("    if (curG >= maxLen) continue;\n\n    const prev = cameFrom.get(current);","    __c('x.aStarSea_expanded');\n    if (curG >= maxLen) continue;\n\n    const prev = cameFrom.get(current);")
rs('rivers_b/astar.rs','        open.remove(&current);\n','        open.remove(&current);\n        crate::wprof::c("x.aStarSea_expanded");\n')
ws("    if (curG >= maxLen) continue;\n\n    const { q, r } = parseHexKey(current);\n    for (const [dq, dr] of HEX_DIRECTIONS) {\n      const nk = hexKey(q + dq, r + dr);\n      // blockExisting: nie przecinaj","    __c('x.aStarTarget_expanded');\n    if (curG >= maxLen) continue;\n\n    const { q, r } = parseHexKey(current);\n    for (const [dq, dr] of HEX_DIRECTIONS) {\n      const nk = hexKey(q + dq, r + dr);\n      // blockExisting: nie przecinaj")
rs('rivers_c/trib_trace.rs','        open.remove(current_idx);\n','        open.remove(current_idx);\n        crate::wprof::c("x.aStarTarget_expanded");\n')
# reach BFS
ws("    const h = hexes[k];\n    if (!h?.rzeka?.krawedzie?.length) continue;\n    for (const edgeIdx of h.rzeka.krawedzie) {\n      const dir = HEX_DIRECTIONS[edgeIdx];\n      if (!dir) continue;\n      const nk = hexKey(q + dir[0], r + dir[1]);\n      if (riverHexes.has(nk) && !reached.has(nk)) {\n        reached.add(nk);\n        queue.push(nk);\n      }\n    }\n  }\n  return reached;","__c('x.reachBfs_hexes');\n    const h = hexes[k];\n    if (!h?.rzeka?.krawedzie?.length) continue;\n    for (const edgeIdx of h.rzeka.krawedzie) {\n      const dir = HEX_DIRECTIONS[edgeIdx];\n      if (!dir) continue;\n      const nk = hexKey(q + dir[0], r + dir[1]);\n      if (riverHexes.has(nk) && !reached.has(nk)) {\n        reached.add(nk);\n        queue.push(nk);\n      }\n    }\n  }\n  return reached;") if False else None
# centroid visits
ws("    const h = hexes[k];\n    if (h && isRiverLandTerrain(h.terenBazowy)) {\n      sumQ += q;","    __c('x.centroid_hexes');\n    const h = hexes[k];\n    if (h && isRiverLandTerrain(h.terenBazowy)) {\n      sumQ += q;")
rs('rivers_a/walk.rs','        write_hex_key(&mut key_buf, q, r);\n        if let Some(h)','        crate::wprof::c("x.centroid_hexes");\n        write_hex_key(&mut key_buf, q, r);\n        if let Some(h)')
# fill passes / patches / force candidates
ws("  for (let pass = 0; pass < maxPasses; pass++) {\n    let passPlaced = 0;\n    const patches","  for (let pass = 0; pass < maxPasses; pass++) { __c('d.fill_passes');\n    let passPlaced = 0;\n    const patches")
rs('rivers_e2.rs','        let mut pass_placed = 0usize;\n        let mut patches','        crate::wprof::c("d.fill_passes");\n        let mut pass_placed = 0usize;\n        let mut patches')
ws("      if (cellHasRiverHex(land, gridCtx.hexes)) continue;\n      const forceCtx","      if (cellHasRiverHex(land, gridCtx.hexes)) continue;\n      __c('d.fill_patches'); __n('d.fill_patch_hexes', size); if (size > MAX_DRY_LOWLAND_PATCH_HEXES) __c('d.fill_patches_oversized');\n      const forceCtx")
rs('rivers_e2.rs','            let saved = apply_overrides(ctx, Some(true), true);\n            let ok = try_drain','            crate::wprof::c("d.fill_patches"); crate::wprof::add("d.fill_patch_hexes", size as u64); if size > MAX_DRY_LOWLAND_PATCH_HEXES { crate::wprof::c("d.fill_patches_oversized"); }\n            let saved = apply_overrides(ctx, Some(true), true);\n            let ok = try_drain')
ws("    if (tryPlaceGridSource(forceCtx, c.q, c.r, massSet)) return true;\n    const startSeaDist = ctx.seaDist.get(hexKey(c.q, c.r)) ?? 0;\n    const traceMax = riverTraceBudgetForSeaDist(\n","    __c('d.force_candidates');\n    if (tryPlaceGridSource(forceCtx, c.q, c.r, massSet)) return true;\n    const startSeaDist = ctx.seaDist.get(hexKey(c.q, c.r)) ?? 0;\n    const traceMax = riverTraceBudgetForSeaDist(\n")
rs('rivers_e2.rs','        if try_place_grid_source(ctx, pushers, c.q, c.r, Some(mass_set)) {\n            return true;\n        }\n        let sea_path = trace_relaxed','        crate::wprof::c("d.force_candidates");\n        if try_place_grid_source(ctx, pushers, c.q, c.r, Some(mass_set)) {\n            return true;\n        }\n        let sea_path = trace_relaxed')
ws("  for (let round = 0; round < maxRounds; round++) {\n    if (maxDryLowlandPatchSize","  for (let round = 0; round < maxRounds; round++) { __c('d.enforce_rounds');\n    if (maxDryLowlandPatchSize")
rs('rivers_e2.rs','    for _round in 0..max_rounds {\n        if max_dry','    for _round in 0..max_rounds {\n        crate::wprof::c("d.enforce_rounds");\n        if max_dry')
a=re.search(r"seaPath\.length >= 3 && ctx\.pushTributary\(seaPath, c\.q, c\.r\)\) return true;\n  \}\n  return false;",web)[0]
ws(a,a.replace('  return false;',"  __c('d.force_failed');\n  return false;"))
rs('rivers_e2.rs','        if sea_path.len() >= 3 && (pushers.tributary)(ctx, &sea_path, c.q, c.r) {\n            return true;\n        }\n    }\n    false','        if sea_path.len() >= 3 && (pushers.tributary)(ctx, &sea_path, c.q, c.r) {\n            return true;\n        }\n    }\n    crate::wprof::c("d.force_failed");\n    false')
for p,t in files.items(): open(p.replace(R,O),'w').write(t)
json.dump(patches,open(S+'/patches.json','w'),indent=1)
for a,b in patches[:40]: print(repr(a[-60:]))
patches=json.load(open(S+'/patches.json'))
a="  if (!mediumPathStartsOnMain(out, mainKeys)) return null;\n  if (mediumTributaryNet"
assert web.count(a)==1; patches.append([a,a.replace("return null;","{ __c('d.medium_reject_start_not_on_main'); return null; }",1)])
b="    if (current === targetK) return reconstructRiverPath(cameFrom, current);"
assert web.count(b)==1; patches.append([b,b.replace('return',"{ __c('x.aStarTarget_found'); return")+' }'])
json.dump(patches,open(S+'/patches.json','w'),indent=1)
p=O+'rivers_c/medium.rs'; t=open(p).read()
a="    if !medium_path_starts_on_main(&out, &main_keys) {\n        return None;"
assert t.count(a)==1; open(p,'w').write(t.replace(a,a.replace('        return','        crate::wprof::c("d.medium_reject_start_not_on_main");\n        return')))
p=O+'rivers_c/trib_trace.rs'; t=open(p).read()
a="        if current == target_k {\n"
assert t.count(a)==1; t=t.replace(a,a+'            crate::wprof::c("x.aStarTarget_found");\n')
a='    crate::wprof::c("aStarRiverToTarget");\n'; assert a in t
t=t.replace(a,a+'''    let _t = crate::wprof::time("a_star_river_to_target");
    if crate::wprof::proto() {
        return a_star_target_proto(hexes, sq, sr, tq, tr, max_len, allow_relief_traversal);
    }
''')
t+='''
/// Prototype: tuple keys, reused key buffer, heap keyed by (f, open insertion number) = same pick as the
/// JS `Set` scan (first minimal f in insertion order; an f update of an open cell keeps its place).
fn a_star_target_proto(hexes: &HexRecord, sq: i64, sr: i64, tq: i64, tr: i64, max_len: usize, relief: bool) -> Vec<RiverCoord> {
    use std::cmp::Reverse;
    use std::fmt::Write as _;
    if (sq, sr) == (tq, tr) { return vec![RiverCoord::new(sq, sr)]; }
    let max_len = max_len as i64;
    // cell -> (g, parent, open insertion number or u64::MAX when closed)
    let mut st: HashMap<(i64, i64), (i64, (i64, i64), u64)> = HashMap::new();
    let mut heap = std::collections::BinaryHeap::new();
    let mut seq = 0u64;
    let mut buf = String::with_capacity(16);
    st.insert((sq, sr), (0, (i64::MIN, 0), 0));
    heap.push(Reverse((hex_axial_distance(sq, sr, tq, tr), 0u64, sq, sr)));
    while let Some(Reverse((f, s, q, r))) = heap.pop() {
        let e = st.get_mut(&(q, r)).unwrap();
        let g = e.0;
        if e.2 != s || g + hex_axial_distance(q, r, tq, tr) != f { continue; }
        if (q, r) == (tq, tr) {
            let mut path = Vec::new();
            let mut c = (q, r);
            while c.0 != i64::MIN { path.push(RiverCoord::new(c.0, c.1)); c = st[&c].1; }
            path.reverse();
            return path;
        }
        e.2 = u64::MAX;
        if g >= max_len { continue; }
        for (dq, dr) in HEX_DIRECTIONS {
            let n = (q + i64::from(dq), r + i64::from(dr));
            let tg = g + 1;
            let old = st.get(&n).copied();
            if old.is_some_and(|o| tg >= o.0) { continue; }
            buf.clear();
            let _ = write!(buf, "{},{}", n.0, n.1);
            let Some(h) = hexes.get(&buf) else { continue };
            use crate::domain::map_generator::Terrain;
            if h.terrain == Terrain::Sea { continue; }
            if matches!(h.terrain, Terrain::Mountains | Terrain::Hills) && !relief {
                if n != (sq, sr) { continue; }
            } else if h.river_present && n != (tq, tr) { continue; }
            let sn = match old { Some(o) if o.2 != u64::MAX => o.2, _ => { seq += 1; seq } };
            st.insert(n, (tg, (q, r), sn));
            heap.push(Reverse((tg + hex_axial_distance(n.0, n.1, tq, tr), sn, n.0, n.1)));
        }
    }
    Vec::new()
}
'''
open(p,'w').write(t)
import glob
for w,f in [('aStarRiverToSea','rivers_b/astar.rs'),('traceRiver','rivers_b/trace.rs'),('buildOceanReachableRiverHexKeys','rivers_d.rs'),('rankNetworkJunctionCandidates','rivers_d/grid.rs'),('repairRiverPathAdjacency','rivers_a.rs'),('growRiverInlandBeforeDrainage','rivers_a/grow.rs'),('tryPlaceGridSource','rivers_e1/place.rs'),('fillDryLowlandPatches','rivers_e2.rs'),('tryForceRiverThroughDryPatch','rivers_e2.rs'),('tryDrainDryPatchFromRelief','rivers_e2.rs'),('tryForceCellRiverConnection','rivers_e2.rs'),('finalizeMediumPath','rivers_c/medium.rs'),('growRiverFromCoastInland','rivers_b/coast_grow.rs'),('traceMediumRiver','rivers_c/medium.rs'),('ensureRiverGridAndProximity','rivers_e2/generate.rs'),('enforceMaxDryLowlandPatches','rivers_e2.rs'),('sanitizeRiverTurnWindow','rivers_b/window.rs'),('greedyRiverDrainToSea','rivers_b/trace_coast.rs')]:
    p=O+f; t=open(p).read(); a=f'    crate::wprof::c("{w}");\n'; assert t.count(a)==1,(w,f); open(p,'w').write(t.replace(a,a+f'    let _t = crate::wprof::time("{w}");\n'))
p=O+'rivers_d.rs'; t=open(p).read()
i=t.index('pub fn build_ocean_reachable_river_hex_keys('); j=t.index(' {\n',i)+3
body='''    if crate::wprof::proto() {
        // Prototype: reuse the last result while river marks, paths and kinds are unchanged.
        use std::hash::{Hash as _, Hasher as _};
        thread_local!(static LAST: std::cell::RefCell<Option<(u64, HashSet<String>)>> = const { std::cell::RefCell::new(None) });
        let mut s = std::collections::hash_map::DefaultHasher::new();
        for (i, (_, h)) in hexes.iter().enumerate() {
            if h.river_present { (i, &h.river_edges).hash(&mut s); }
        }
        for p in paths { p.len().hash(&mut s); for c in p { (c.q, c.r).hash(&mut s); } }
        for k in kinds { (*k as u8).hash(&mut s); }
        ocean_connected.map(|o| o.len()).hash(&mut s);
        let key = s.finish();
        if let Some(hit) = LAST.with(|l| l.borrow().as_ref().filter(|x| x.0 == key).map(|x| x.1.clone())) { return hit; }
        let r = build_reach_real(hexes, paths, kinds, width, height, ocean_connected);
        LAST.with(|l| *l.borrow_mut() = Some((key, r.clone())));
        return r;
    }
    build_reach_real(hexes, paths, kinds, width, height, ocean_connected)
}

fn build_reach_real(
    hexes: &HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
    ocean_connected: Option<&HashSet<String>>,
) -> HashSet<String> {
'''
k=t.index('    let owned;\n',j)
open(p,'w').write(t[:k]+body+t[k:])
