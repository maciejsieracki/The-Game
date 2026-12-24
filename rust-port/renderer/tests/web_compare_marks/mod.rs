//! Scenes `siege` and `build_highlight` of `gpu_web_compare`
//! (R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224): the marks of a siege and of the
//! build mode. The Rust side goes through the functions of the native window
//! (`siege_inputs` → `SiegeMarkerRenderer::sync` → `SiegeBatchCache::batches`;
//! `unit_highlight` / `mine_eligible_group` of the DTO); the build-mode ghosts
//! and the mine layer have no window call yet.

use civ_renderer::core::bronze::BronzeCiv;
use civ_renderer::gpu::{ghost_batches, SiegeBatchCache};
use civ_renderer::improvements::ghost::{city_ghost, improvement_ghost};
use civ_renderer::improvements::sync::{ExternalInputs, MapObjectsInput};
use civ_renderer::models::misc::siege::SiegeMarkerRenderer;
use civ_renderer::view::{mine_eligible_group, siege_inputs, UnitOverlayInputs};

use super::*;

pub const SIEGE_SCENE: &str = "siege";
pub const BUILD_SCENE: &str = "build_highlight";

type Hex = (i32, i32);

fn negative(name: &str) -> bool {
    let on = std::env::var_os(name).is_some();
    if on {
        report(&format!("WEB COMPARE: negative test {name}"));
    }
    on
}

/// `WEB_COMPARE_DROP_LABEL=<kind>`: the kind of mark left out of the Rust
/// frame.
fn dropped(kinds: &[&str]) -> Option<String> {
    let kind = std::env::var("WEB_COMPARE_DROP_LABEL").ok()?;
    assert!(
        kinds.contains(&kind.as_str()),
        "WEB_COMPARE_DROP_LABEL={kind}: one of {kinds:?} here"
    );
    report(&format!("WEB COMPARE: negative test, no {kind}"));
    Some(kind)
}

fn terrain_at(full: &fixture::FullMap, (q, r): Hex) -> vm::Terrain {
    let w = i32::try_from(full.view.width).unwrap();
    full.terrain[usize::try_from(r * w + q).unwrap()]
}

fn is_flat(t: vm::Terrain) -> bool {
    matches!(t, vm::Terrain::Laka | vm::Terrain::Rownina)
}

fn player(id: u64) -> vm::OwnerRef {
    vm::OwnerRef::Player(vm::PlayerId::try_new(id).unwrap())
}

/// One box around `batches`.
fn batches_union(batches: &[MeshBatch], cam: &WebInitialCamera) -> [f64; 4] {
    let bb = batches_box(batches, cam).expect("mark drawn");
    assert!(
        bb[0] >= 0.0 && bb[1] >= 0.0 && bb[2] <= f64::from(FRAME_W) && bb[3] <= f64::from(FRAME_H),
        "mark inside the frame: {bb:?}"
    );
    bb
}

// ------------------------------------------------------------------- siege

/// `(city id, owner, hex, ready machines)`. City 1 (flat, with its model and
/// badge) and city 2 on a hill, marks only: the city model on a hill is not
/// the subject here. Unit 50 of owner 0 stands next to both cities and makes a
/// camp at the enemy one only.
///
/// The camps in the open are on 16,10 and 18,9 because of the shadow map: its
/// texel (0.137) is larger than most parts of a camp (a tower is 0.038 wide),
/// so a camp darkens at least 20 px (drop over 48 of 255) in 268 of 1260 placements
/// tried (70 flat hexes x 6 directions x 3 machine sets), depending on where
/// the parts fall between the texel centres. These two are among the 268.
const SIEGE_CITIES: [(u64, u64, Hex, &[vm::SiegeMachineKind]); 2] = [
    (
        1,
        1,
        (15, 10),
        &[
            vm::SiegeMachineKind::Taran,
            vm::SiegeMachineKind::Wieza,
            vm::SiegeMachineKind::Taran,
            vm::SiegeMachineKind::Wieza,
        ],
    ),
    (2, 0, (17, 9), &[]),
];
/// Besieging units `(id, owner, hex)`; each makes a camp on its hex. The unit
/// tokens themselves are drawn for [`SIEGE_TOKEN`] only: a token stands on the
/// camp and hides it.
const SIEGE_UNITS: [(u64, u64, Hex); 4] = [
    (50, 0, (16, 10)),
    (51, 0, (15, 9)),
    (52, 2, (14, 11)),
    (53, 2, (18, 9)),
];
const SIEGE_TOKEN: u64 = 52;
/// Camps with nothing on them, on flat land: they have a shadow ROI in high.
const OPEN_CAMPS: [Hex; 2] = [(16, 10), (18, 9)];
/// `civColorFn` of the besiegers.
const SIEGE_COLORS: [(u64, u32); 3] = [(0, 0x2f_6fd0), (1, 0x8a_2be2), (2, 0xc8_8a2a)];
/// `pulse(now)` of the frame: ring scale 0.566, sprite opacity 0.781, far from
/// the values without a pulse (1 and 1).
const SIEGE_PULSE: f64 = 1.4;
const SIEGE_DIST: f64 = 6.4;

/// The game camera (`CameraController`) over `target`, wheeled to a limit when
/// `out` is given, else at `dist`.
fn game_camera(
    full: &fixture::FullMap,
    target: (f64, f64),
    dist: f64,
    out: Option<bool>,
) -> WebInitialCamera {
    let (w, h) = (full.view.width, full.view.height);
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(FRAME_W),
        height: f64::from(FRAME_H),
    };
    let mut ctl = CameraController::for_world_map(w, h, rect);
    match out {
        Some(out) => {
            for _ in 0..200 {
                let delta = if out { 100.0 } else { -100.0 };
                ctl.wheel(rect.width / 2.0, rect.height / 2.0, delta, &NoGate);
            }
            ctl.focus_at(target.0, target.1, None);
        }
        None => ctl.focus_at(target.0, target.1, Some(dist)),
    }
    WebInitialCamera {
        pick: ctl.pick_camera(far_clip_roblox(w, h)),
        cam_dist: ctl.focus_state().dist,
        target,
        game: true,
    }
}

/// Camera of the `siege` scene.
pub fn siege_camera(full: &fixture::FullMap) -> WebInitialCamera {
    let hexes = (SIEGE_CITIES.iter().map(|c| c.2)).chain(SIEGE_UNITS.iter().map(|u| u.2));
    let (mut lo, mut hi) = ((f64::MAX, f64::MAX), (f64::MIN, f64::MIN));
    for (q, r) in hexes {
        let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
        lo = (lo.0.min(x), lo.1.min(z));
        hi = (hi.0.max(x), hi.1.max(z));
    }
    // The sprites stand 1.35 over the hexes: aim a little behind them.
    let target = (f64::midpoint(lo.0, hi.0), f64::midpoint(lo.1, hi.1) - 0.8);
    game_camera(full, target, SIEGE_DIST, None)
}

/// The camps of a city: enemy units next to it (`main.ts:17501-17508`).
fn besiegers(city: u64) -> impl Iterator<Item = &'static (u64, u64, Hex)> {
    let (_, owner, (q, r), _) = SIEGE_CITIES.iter().find(|c| c.0 == city).unwrap();
    SIEGE_UNITS
        .iter()
        .filter(move |u| u.1 != *owner && NEIGHBOURS.iter().any(|d| (q + d.0, r + d.1) == u.2))
}

/// The markers of the window: `siege_inputs` of the DTO, `sync`, `pulse`.
fn siege_markers(
    units: &civ_renderer::map_units::MapUnitRenderer,
    colors: &[(u64, u32)],
    pulse: Option<f64>,
) -> SiegeMarkerRenderer {
    let coord = |(q, r): Hex| vm::HexCoord::new(q, r);
    let sieges: Vec<vm::SiegeViewDto> = SIEGE_CITIES
        .iter()
        .map(|(id, _, hex, ready)| vm::SiegeViewDto {
            city_id: vm::CityId::try_new(*id).unwrap(),
            city_hex: coord(*hex),
            camp_hexes: besiegers(*id)
                .map(|u| vm::overlays::SiegeCampDto {
                    hex: coord(u.2),
                    owner_id: player(u.1),
                })
                .collect(),
            ready_machines: ready.to_vec(),
        })
        .collect();
    let owners: Vec<vm::OwnerViewDto> = colors
        .iter()
        .map(|&(id, color)| vm::OwnerViewDto {
            owner_id: player(id),
            color,
            civ_icon_id: "grecy".to_owned(),
            bronze_civ: "grecja".to_owned(),
            era: 1.0,
            is_city_state: false,
            is_barbarian: false,
            ring_hex: None,
            display_name: None,
            map_outline_kind: None,
            capital_city_id: None,
            relation_to_viewer: vm::RelationToViewer::Wojna,
        })
        .collect();
    let s = siege_inputs(&sieges, &owners).expect("siege inputs");
    let mut markers = SiegeMarkerRenderer::new();
    #[allow(clippy::cast_possible_truncation)]
    let top_y = |q: f64, r: f64| units.top_y_at(HexCoord::new(q as i32, r as i32));
    markers.sync(&s.ids, &s.positions, &top_y, &s.options);
    if let Some(t) = pulse {
        markers.pulse(t);
    }
    markers
}

/// The batches of the window for `markers`, split into named marks:
/// `disc:<city>`, `ring:<city>`, `sprite:<city>`, `camp:<q>,<r>`.
fn siege_marks(
    markers: &SiegeMarkerRenderer,
    cam: &WebInitialCamera,
) -> Vec<(String, Vec<MeshBatch>)> {
    let batches = SiegeBatchCache::new()
        .batches(markers, &cam.pick, FRAME_W, FRAME_H)
        .expect("siege batches");
    let total = batches.len();
    let mut out: Vec<(String, Vec<MeshBatch>)> = Vec::new();
    for (id, m) in &markers.markers {
        let camps: Vec<Hex> = besiegers(id.parse().unwrap()).map(|u| u.2).collect();
        assert_eq!(camps.len(), m.camp_groups.len());
        for b in batches
            .iter()
            .filter(|b| b.label.starts_with(&format!("siege:{id}")))
        {
            let node = b.label.rsplit('#').next().unwrap();
            let node: usize = node.split('~').next().unwrap().parse().expect("node");
            let name = if node == m.disc {
                format!("disc:{id}")
            } else if node == m.ring {
                format!("ring:{id}")
            } else if node == m.sprite {
                format!("sprite:{id}")
            } else {
                let k = m
                    .camp_groups
                    .iter()
                    .rposition(|&g| g <= node)
                    .expect("camp");
                format!("camp:{},{}", camps[k].0, camps[k].1)
            };
            match out.last_mut() {
                Some((n, v)) if *n == name => v.push(b.clone()),
                _ => out.push((name, vec![b.clone()])),
            }
        }
    }
    assert_eq!(out.iter().map(|m| m.1.len()).sum::<usize>(), total);
    out
}

/// The `siege` scene: `refreshSiegeMarkers` (`main.ts:17492-17530`) and
/// `pulse(now)` of the frame loop (`:44270-44271`) for two besieged cities, on
/// flat land and on a hill, with camps on flat land, on a hill and under a
/// unit. One ROI per disc, ring, sprite and camp; at quality high one per
/// ground shadow of an open camp. `siege.zoom` = the exact screen boxes of the
/// marks of city 1 at both limits of the game camera, compared by `entry.ts`.
///
/// Negative tests (Rust frame only): `WEB_COMPARE_DROP_LABEL=disc|ring|sprite|camp`,
/// `WEB_COMPARE_WRONG_COLOR=1` (disc and ring colours swapped, camps in the
/// colour of the other owner), `WEB_COMPARE_NO_PULSE=1`,
/// `WEB_COMPARE_SHADOW=off` (high).
pub fn siege_scene(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    cam: &WebInitialCamera,
    high: bool,
    effects: &mut FrameEffects,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let hill = |h: Hex| terrain_at(full, h) == vm::Terrain::Wzgorza;
    assert!(is_flat(terrain_at(full, SIEGE_CITIES[0].2)) && hill(SIEGE_CITIES[1].2));
    assert!(hill(SIEGE_UNITS[1].2) && OPEN_CAMPS.iter().all(|&h| is_flat(terrain_at(full, h))));

    let (id, owner, (q, r), _) = SIEGE_CITIES[0];
    let token = SIEGE_UNITS.iter().find(|u| u.0 == SIEGE_TOKEN).unwrap();
    let spec: UnitSpec = (token.0, token.1, 2.0, 2.0, "Wojownik", "maczuga");
    let mut objects = SessionObjects::new(compact).expect("objects");
    let frame = SessionObjectsFrame {
        hex_state: full.hex_state.clone(),
        units: vec![unit_dto(&spec, token.2 .0, token.2 .1)],
        cities: vec![City {
            id: id.to_string(),
            owner_id: i32::try_from(owner).unwrap(),
            q,
            r,
            population: 4.0,
        }],
        wonders: Vec::new(),
        me: 0,
        outline_kinds: outline_kinds(),
    };
    let fog = session_fog_sets(compact, false).expect("fog off");
    objects
        .sync(&frame, &external_inputs(&[]), &fog)
        .expect("sync");
    let mut rest = city_batches(&objects.cities);
    rest.extend(city_outline_batches(&objects.cities));
    rest.extend(unit_batches(&objects.units));
    rest.extend(unit_plate_batches(&objects.units));
    let mut chips = CityStatChips::new(Some(1.0));
    let dto = city_dto(id, owner, "Ateny", 4.0, q, r);
    chips
        .sync_after_city_models(&[dto], &objects.cities, &MapUiState::WEB_INITIAL)
        .expect("badge");
    let badge = city_badge_sprites(
        &chips,
        &objects.cities,
        Some(&BundledBadgeAssets),
        Some(1.0),
        &mut std::collections::HashMap::new(),
    )
    .expect("badge paint");
    rest.extend(badge.iter().map(|s| s.batch(&cam.pick, FRAME_W, FRAME_H)));

    let right = siege_markers(&objects.units, &SIEGE_COLORS, Some(SIEGE_PULSE));
    let mut marks = siege_marks(&right, cam);
    let mut rois: Vec<serde_json::Value> = marks
        .iter()
        .map(|(name, own)| roi_json(name, batches_union(own, cam)))
        .collect();
    if high {
        // `shadow_rois` finds a model by its label prefix: one per camp.
        let mut objs = rest.clone();
        for (name, own) in &marks {
            objs.extend(own.iter().map(|b| {
                let mut b = b.clone();
                if name.starts_with("camp:") {
                    let node = b.label.rsplit('#').next().unwrap().to_owned();
                    b.label = format!("{name}#{node}");
                }
                b
            }));
        }
        let ids: Vec<String> = OPEN_CAMPS.iter().map(|(q, r)| format!("{q},{r}")).collect();
        // The flags of `siege:` are per node, `camp:` has no row.
        let mut shadows = shadow_rois(full, &objs, &ids, &OPEN_CAMPS, cam, "camp");
        for s in &mut shadows {
            s["casts"] = true.into();
        }
        rois.extend(shadows);
    }

    // `minDist` / `maxDist`: the marks have no zoom rule in the web (no call
    // of the frame loop changes them, `main.ts:44283-44304`), so they shrink
    // with the perspective alone.
    let (tx, tz) = axial_to_world(HexCoord::new(q, r), HEX_R);
    let zoom: Vec<serde_json::Value> = [false, true]
        .iter()
        .map(|&out| {
            let c = game_camera(full, (tx, tz), 0.0, Some(out));
            let boxes: serde_json::Map<String, serde_json::Value> = siege_marks(&right, &c)
                .iter()
                .filter(|(n, _)| {
                    n.ends_with(&format!(":{id}")) || *n == format!("camp:{},{}", 16, 10)
                })
                .map(|(n, own)| {
                    let b = label_px_box(own, &c, (FRAME_W, FRAME_H));
                    report(&format!(
                        "WEB COMPARE siege {n}: dist {} box {:.2} x {:.2} px",
                        c.cam_dist,
                        b[2] - b[0],
                        b[3] - b[1]
                    ));
                    (n.clone(), serde_json::json!(b))
                })
                .collect();
            assert_eq!(boxes.len(), 4, "disc, ring, sprite, camp");
            serde_json::json!({
                "out": out, "target": [tx, tz], "dist": c.cam_dist, "boxes": boxes
            })
        })
        .collect();

    let json = serde_json::json!({
        "cities": [{
            "id": id.to_string(), "ownerId": owner, "q": q, "r": r,
            "name": "Ateny", "population": 4.0
        }],
        "units": [{
            "id": token.0.to_string(), "ownerId": token.1, "typeId": "Wojownik",
            "category": "maczuga", "q": token.2 .0, "r": token.2 .1, "ruch": 2,
            "ruchLeft": 2, "hp": 10
        }],
        "siege": {
            "cities": SIEGE_CITIES.iter().map(|(id, owner, (q, r), ready)| serde_json::json!({
                "id": id.to_string(), "ownerId": owner, "q": q, "r": r, "oblegane": true,
                "siegeMachines": { "ready": ready },
            })).collect::<Vec<_>>(),
            "units": SIEGE_UNITS.iter().map(|(id, owner, (q, r))| serde_json::json!({
                "id": id.to_string(), "ownerId": owner, "q": q, "r": r
            })).collect::<Vec<_>>(),
            "colors": SIEGE_COLORS.iter().map(|(o, c)| (o.to_string(), c)).collect::<std::collections::HashMap<_, _>>(),
            "pulse": SIEGE_PULSE,
            "zoom": zoom,
        },
        "gameCamera": { "target": [cam.target.0, cam.target.1], "dist": cam.cam_dist },
        "roi": rois,
    });

    let wrong_color = negative("WEB_COMPARE_WRONG_COLOR");
    let no_pulse = negative("WEB_COMPARE_NO_PULSE");
    if wrong_color || no_pulse {
        let mut colors = SIEGE_COLORS;
        if wrong_color {
            (colors[0].1, colors[2].1) = (colors[2].1, colors[0].1);
        }
        let pulse = (!no_pulse).then_some(SIEGE_PULSE);
        marks = siege_marks(&siege_markers(&objects.units, &colors, pulse), cam);
        if wrong_color {
            let color = |k: &str| {
                marks.iter().find(|m| m.0.starts_with(k)).unwrap().1[0]
                    .colors
                    .clone()
            };
            let (disc, ring) = (color("disc:"), color("ring:"));
            for (name, own) in &mut marks {
                for b in own {
                    if name.starts_with("disc:") {
                        b.colors.clone_from(&ring);
                    } else if name.starts_with("ring:") {
                        b.colors.clone_from(&disc);
                    }
                }
            }
        }
    }
    if let Some(kind) = dropped(&["disc", "ring", "sprite", "camp"]) {
        marks.retain(|(name, _)| !name.starts_with(&format!("{kind}:")));
    }
    if let (true, Ok(mode)) = (high, std::env::var("WEB_COMPARE_SHADOW")) {
        assert_eq!(mode, "off", "siege: WEB_COMPARE_SHADOW=off");
        shadow_negative(&mode, &mut rest, effects);
    }
    rest.extend(marks.into_iter().flat_map(|(_, own)| own));
    (rest, json)
}

// --------------------------------------------------------- build highlight

/// `setHighlight(hexes, IMPROVEMENT_BUILD_HIGHLIGHT_OPACITY)`: an improvement
/// other than a deposit mine is chosen; flat land, then a hill.
const BUILD_HEXES: [Hex; 3] = [(14, 10), (15, 10), (15, 8)];
/// `setHighlight(hexes)` (0.35): founding a city or placing a wonder.
const FOUND_HEXES: [Hex; 3] = [(16, 10), (15, 11), (16, 8)];
/// `refreshMineEligibleOverlay`: two hills and a mountain.
const MINE_HEXES: [Hex; 3] = [(13, 12), (14, 12), (15, 12)];
/// A hex none of the three layers contains (flat land), next to marked ones.
const FORBIDDEN_HEX: Hex = (13, 11);
/// `showGhostImprovement`: on a highlighted flat hex and on a hill
/// (`improvementReliefOpts`).
const GHOST_IMPROVEMENTS: [(Hex, &str); 2] = [((15, 10), "farma"), ((14, 12), "kopalnia_miedzi")];
/// `showGhostCity`: a hex where the city may be founded, one where it may not.
const GHOST_CITIES: [(Hex, bool); 2] = [((15, 11), true), ((14, 11), false)];
/// `(player.era, playerBronzeCiv())`.
const GHOST_CIV: (f64, BronzeCiv, &str) = (1.0, BronzeCiv::Grecja, "grecja");
/// Camera distance relative to [`object_camera`].
pub const BUILD_ZOOM: f64 = 0.55;

pub fn build_hexes() -> Vec<Hex> {
    let mut v: Vec<Hex> = (BUILD_HEXES.iter().chain(&FOUND_HEXES))
        .chain(&MINE_HEXES)
        .copied()
        .collect();
    v.extend([FORBIDDEN_HEX, GHOST_CITIES[1].0]);
    v
}

fn external_inputs(preserves: &[Hex]) -> ExternalInputs {
    ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: std::collections::HashSet::new(),
        deposit_overlay_suppressed: std::collections::HashSet::new(),
        preserves_hill_relief: preserves.iter().copied().collect(),
    }
}

fn highlight_dto(kind: vm::BuildHighlightKind, hexes: &[Hex]) -> vm::BuildHighlightDto {
    vm::BuildHighlightDto {
        kind,
        hexes: hexes
            .iter()
            .map(|&(q, r)| vm::HexCoord::new(q, r))
            .collect(),
    }
}

/// The discs of `overlays.buildHighlight` as the window draws them.
fn highlight_discs(
    compact: &civ_renderer::session_map::CompactSessionMap,
    kind: vm::BuildHighlightKind,
    hexes: &[Hex],
) -> Vec<MeshBatch> {
    let overlays = vm::OverlaysViewDto {
        culture_range: None,
        religion_range: None,
        trade_routes: Vec::new(),
        okolica: None,
        worker_fields: Vec::new(),
        reachable: Vec::new(),
        build_highlight: highlight_dto(kind, hexes),
        selection: None,
        path_route: None,
    };
    let mut objects = SessionObjects::new(compact).expect("objects");
    UnitOverlayInputs::from_overlays(&overlays).apply(&mut objects.units);
    let discs = unit_overlay_batches(&objects.units);
    assert_eq!(discs.len(), hexes.len(), "one disc per hex, in order");
    discs
}

fn mine_batches(map: &OverlayMap, hexes: &[Hex]) -> Vec<MeshBatch> {
    let dto = highlight_dto(vm::BuildHighlightKind::Mine, hexes);
    let g = mine_eligible_group(map, &dto).expect("mine layer");
    overlay_group_batches(&g, "mine")
}

/// The two ghosts of improvements and the two of cities: `(name, batches)`.
/// `swap` (negative test): the look of the allowed / forbidden ghost swapped.
fn ghosts(full: &fixture::FullMap, swap: bool) -> Vec<(String, Vec<MeshBatch>)> {
    let input = MapObjectsInput::from_dto(&full.view, &full.hex_state).expect("map objects");
    let mut out = Vec::new();
    for (at, key) in GHOST_IMPROVEMENTS {
        let ext = external_inputs(if preserves_hill_relief(&[key.to_owned()]) {
            std::slice::from_ref(&at)
        } else {
            &[]
        });
        let mut g = improvement_ghost(input.hex(at).expect("hex"), key, input.seed, &ext);
        if swap {
            civ_renderer::improvements::ghost::apply_ghost_material(&mut g, false);
        }
        let name = format!("{key}@{},{}", at.0, at.1);
        out.push((format!("ghost-{name}"), ghost_batches(&g, &name)));
    }
    for (at, valid) in GHOST_CITIES {
        let terrain = civ_renderer::view::convert::terrain(terrain_at(full, at));
        let hex = HexCoord::new(at.0, at.1);
        let g = city_ghost(GHOST_CIV.0, GHOST_CIV.1, hex, terrain, valid != swap);
        let name = format!("city-{}@{},{}", if valid { "ok" } else { "no" }, at.0, at.1);
        out.push((format!("ghost-{name}"), ghost_batches(&g, &name)));
    }
    out
}

/// The `build_highlight` scene: the three layers of `refreshBuildHighlight`
/// (`main.ts:16351-16396`) and the ghosts of `handleBuildModeHover`
/// (`:15866-15915`). The game shows one layer and one ghost at a time; here
/// both sides draw every kind with its own renderer, in one frame. ROI: one
/// per disc, per mine hex, per outer edge of the mine layer, per ghost, and
/// one for a hex that no layer contains.
///
/// Negative tests (Rust frame only):
/// `WEB_COMPARE_DROP_LABEL=build|found|mine-tint|mine-border|ghost-improvement|ghost-city`,
/// `WEB_COMPARE_WRONG_COLOR=1` (every layer orange, the allowed / forbidden
/// ghosts swapped), `WEB_COMPARE_WRONG_OPACITY=1` (0.42 and 0.35 swapped, mine
/// 0.30), `WEB_COMPARE_EXTRA_HEX=1` (the forbidden hex highlighted).
pub fn build_scene(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    cam: &WebInitialCamera,
) -> (Vec<MeshBatch>, serde_json::Value) {
    use vm::BuildHighlightKind::{FoundCity, Improvement};
    let t = |h: Hex| terrain_at(full, h);
    for v in [&BUILD_HEXES, &FOUND_HEXES] {
        assert!(is_flat(t(v[0])) && is_flat(t(v[1])) && t(v[2]) == vm::Terrain::Wzgorza);
    }
    assert!(t(MINE_HEXES[1]) == vm::Terrain::Wzgorza && t(MINE_HEXES[2]) == vm::Terrain::Gory);
    assert!(is_flat(t(FORBIDDEN_HEX)));

    let map = scene_overlay_map(full);
    let extra = negative("WEB_COMPARE_EXTRA_HEX");
    let mut build = highlight_discs(compact, Improvement, &BUILD_HEXES);
    let mut found = highlight_discs(compact, FoundCity, &FOUND_HEXES);
    let mut mine = mine_batches(&map, &MINE_HEXES);
    let mut ghosts_drawn = ghosts(full, false);

    let mut rois = Vec::new();
    for (kind, hexes, discs) in [
        ("build", BUILD_HEXES, &build),
        ("found", FOUND_HEXES, &found),
    ] {
        for ((q, r), b) in hexes.iter().zip(discs) {
            let bb = batches_union(std::slice::from_ref(b), cam);
            rois.push(roi_json(&format!("{kind}@{q},{r}"), bb));
        }
    }
    let is_line = |b: &MeshBatch| b.topology == BatchTopology::Lines;
    for at in MINE_HEXES {
        let mut own = mine_batches(&map, &[at]);
        own.retain(|b| !is_line(b));
        assert_eq!(own.len(), 1, "one drape");
        rois.push(roi_json(
            &format!("mine-tint@{},{}", at.0, at.1),
            batches_union(&own, cam),
        ));
    }
    let border = mine
        .iter()
        .find(|b| is_line(b))
        .expect("mine border")
        .clone();
    for (i, edge) in border.indices.chunks_exact(2).enumerate() {
        let one = MeshBatch {
            positions: edge
                .iter()
                .flat_map(|&v| border.positions[3 * v as usize..][..3].to_vec())
                .collect(),
            indices: vec![0, 1],
            ..border.clone()
        };
        rois.push(roi_json(
            &format!("mine-border#{i}"),
            batches_union(&[one], cam),
        ));
    }
    for (name, own) in &ghosts_drawn {
        rois.push(roi_json(name, batches_union(own, cam)));
    }
    let (fq, fr) = FORBIDDEN_HEX;
    let none = highlight_discs(compact, Improvement, &[FORBIDDEN_HEX]);
    rois.push(roi_json(
        &format!("none@{fq},{fr}"),
        batches_union(&none, cam),
    ));

    let json = serde_json::json!({
        "build": {
            "improvement": hex_strings(&BUILD_HEXES),
            "found": hex_strings(&FOUND_HEXES),
            "mine": hex_strings(&MINE_HEXES),
            "ghostImprovements": GHOST_IMPROVEMENTS.map(|((q, r), key)| serde_json::json!({ "q": q, "r": r, "key": key })),
            "ghostCities": GHOST_CITIES.map(|((q, r), valid)| serde_json::json!({ "q": q, "r": r, "valid": valid })),
            "era": GHOST_CIV.0,
            "civ": GHOST_CIV.2,
        },
        "roi": rois,
    });

    if extra {
        build.extend(none);
    }
    if negative("WEB_COMPARE_WRONG_COLOR") {
        for b in build.iter_mut().chain(&mut found).chain(&mut mine) {
            for c in &mut b.colors {
                *c = ORANGE;
            }
        }
        ghosts_drawn = ghosts(full, true);
    }
    if negative("WEB_COMPARE_WRONG_OPACITY") {
        let (a, b) = (build[0].material.opacity, found[0].material.opacity);
        assert!(a > b);
        build.iter_mut().for_each(|d| d.material.opacity = b);
        found.iter_mut().for_each(|d| d.material.opacity = a);
        for d in mine.iter_mut().filter(|b| !is_line(b)) {
            d.material.opacity = 0.30;
        }
    }
    let kinds = [
        "build",
        "found",
        "mine-tint",
        "mine-border",
        "ghost-improvement",
        "ghost-city",
    ];
    match dropped(&kinds).as_deref() {
        Some("build") => build.clear(),
        Some("found") => found.clear(),
        Some("mine-tint") => mine.retain(is_line),
        Some("mine-border") => mine.retain(|b| !is_line(b)),
        Some("ghost-improvement") => ghosts_drawn.retain(|g| g.0.starts_with("ghost-city")),
        Some("ghost-city") => ghosts_drawn.retain(|g| !g.0.starts_with("ghost-city")),
        _ => {}
    }
    let mut out = build;
    out.extend(found);
    out.extend(mine);
    out.extend(ghosts_drawn.into_iter().flat_map(|(_, own)| own));
    (out, json)
}

/// Linear `0xff8c00` (`DEST_COLOR`), a colour no layer of the scene has.
const ORANGE: [f32; 3] = [1.0, 0.262_250_66, 0.0];
