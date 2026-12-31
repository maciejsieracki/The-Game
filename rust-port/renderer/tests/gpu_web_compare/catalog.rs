//! Scenes of R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224: every deposit and
//! improvement model of the map that no other scene judges, on each kind of
//! ground it can stand on (the table is in `tools/web_compare/README.md`).
//!
//! - `map_flat`: flat land and forest;
//! - `map_flattened`: hills and mountains whose solid the improvement hides
//!   (`hideDecorAtHex`, `main.ts:16877-16946`), and water;
//! - `map_hills`, `map_mountains`: the relief kept under the improvement
//!   (`preservesHillRelief`) and behind the deposits; three hexes of
//!   `map_mountains` are desert;
//! - `map_forest`: deposits and improvements on a hex that keeps `Nakladka.Las`.
//!   The generator writes such a deposit to `hex.zloze`, clay and horses too
//!   (`applyDepositToHex`, `map/gen-helpers.ts:12329-12338`). Two hexes without
//!   a forest hold the `zloze` keys `owce` and `bydlo`.
//!
//! The objects stand on a patch of the fixture map whose terrain is set here,
//! with bare meadow around it, so nothing but the hex of an object hides it.
//! Mines, clay pits, salt works and studs stand on their deposit, as the game
//! requires (`map/improvement-build.ts:1144-1249`): its marker is gone under
//! them, except the tin one (`improvementHidesDepositOnHex` has no
//! `kopalnia_cyny`, `game/terrain-improvements.ts:405-436`).
//!
//! One ROI per layer, `<key>@q,r`, and one per lump of a deposit marker,
//! `<key>@q,r#<i>` (its name in the negative tests has no `#<i>`). Negative tests:
//! `WEB_COMPARE_DROP_LABEL=<label>` (or `WEB_COMPARE_DROP_OBJECT=1`, the first
//! one) leaves that layer or deposit out of the Rust frame,
//! `WEB_COMPARE_SWAP_LABEL=<label>=<key>` draws another key in its place.

use super::models::{at, batch_box, dropped, env_label, index, rois, Boxes, Hex};
use super::*;
use civ_renderer::models::improvements::droga::ROAD_DIRS;

const FLAT: &str = "map_flat";
const FLATTENED: &str = "map_flattened";
const HILLS: &str = "map_hills";
const MOUNTAINS: &str = "map_mountains";
const FOREST: &str = "map_forest";

/// `overlayDepositEra`: every metal is shown (iron from era 3).
pub const ERA: u32 = 3;

/// What stands on one hex.
struct Item {
    terrain: vm::Terrain,
    nakladka: vm::Nakladka,
    /// `HexExt.zloze` ("" = none).
    zloze: &'static str,
    /// `hex.ulepszenia`.
    layers: &'static [&'static str],
    /// The marker of the deposit is drawn and has a ROI.
    marker: bool,
}

const fn built(t: vm::Terrain, layers: &'static [&'static str]) -> Item {
    Item {
        terrain: t,
        nakladka: vm::Nakladka::Brak,
        zloze: "",
        layers,
        marker: false,
    }
}

const fn on_zloze(t: vm::Terrain, zloze: &'static str, layers: &'static [&'static str]) -> Item {
    Item {
        zloze,
        ..built(t, layers)
    }
}

const fn on_nakladka(t: vm::Terrain, n: vm::Nakladka, layers: &'static [&'static str]) -> Item {
    Item {
        nakladka: n,
        ..built(t, layers)
    }
}

const fn metal(t: vm::Terrain, zloze: &'static str) -> Item {
    Item {
        marker: true,
        ..on_zloze(t, zloze, &[])
    }
}

/// An improvement on a forest hex, on its deposit (`zloze`, "" = none).
const fn in_forest(t: vm::Terrain, zloze: &'static str, layers: &'static [&'static str]) -> Item {
    Item {
        nakladka: Las,
        ..on_zloze(t, zloze, layers)
    }
}

/// A deposit under a forest.
const fn under_forest(t: vm::Terrain, zloze: &'static str) -> Item {
    Item {
        nakladka: Las,
        ..metal(t, zloze)
    }
}

const fn deposit(t: vm::Terrain, n: vm::Nakladka) -> Item {
    Item {
        marker: true,
        ..on_nakladka(t, n, &[])
    }
}

use vm::Nakladka::{Las, ZlozeGliny, ZlozeKonia, ZlozeLamy, ZlozeRudy};
use vm::Terrain::{Gory, Laka, Morze, PlytkieMorze, Pustynia, Rownina, Wzgorza};

/// A mine on tin keeps the marker of its deposit.
const TIN_MINE_WZGORZA: Item = Item {
    marker: true,
    ..on_zloze(Wzgorza, "cyna", &["kopalnia_cyny"])
};
const TIN_MINE_GORY: Item = Item {
    marker: true,
    ..on_zloze(Gory, "cyna", &["kopalnia_cyny"])
};
const EMPTY: Item = built(Laka, &[]);

/// Rows of the patch from the back to the front, [`COLUMNS`] objects each.
const FLAT_ITEMS: [Item; 16] = [
    on_nakladka(Rownina, ZlozeKonia, &["stadnina"]),
    on_nakladka(Laka, ZlozeGliny, &["glinianka"]),
    on_zloze(Laka, "sol", &["warzelnia_soli"]),
    deposit(Laka, ZlozeGliny),
    deposit(Rownina, ZlozeRudy),
    built(Laka, &["irygacja"]),
    built(Rownina, &["farma", "irygacja"]),
    built(Rownina, &["pastwisko"]),
    built(Laka, &["fort"]),
    built(Rownina, &["posterunek"]),
    // Plain, not meadow: with the plain ground of the neighbours behind it no
    // meadow/plain prism overlap crosses a ROI of the salt lumps. Overlaps of
    // two plain shades remain and do not decide a verdict (README).
    metal(Rownina, "sol"),
    deposit(Rownina, ZlozeKonia),
    on_nakladka(Laka, Las, &["wyrab"]),
    under_forest(Rownina, "konie"),
    built(Laka, &["droga", "farma", "bydlo", "fort"]),
    on_nakladka(Laka, Las, &["tartak", "oboz_lowiecki"]),
];

const FLATTENED_ITEMS: [Item; 16] = [
    built(Gory, &["fort"]),
    on_nakladka(Gory, ZlozeGliny, &["glinianka"]),
    built(Gory, &["droga"]),
    on_zloze(Gory, "sol", &["warzelnia_soli"]),
    on_nakladka(Wzgorza, ZlozeGliny, &["glinianka"]),
    built(Wzgorza, &["fort"]),
    built(Gory, &["droga_brukowana"]),
    on_zloze(Wzgorza, "sol", &["warzelnia_soli"]),
    built(Wzgorza, &["farma"]),
    built(Wzgorza, &["droga"]),
    built(Wzgorza, &["droga_brukowana"]),
    built(PlytkieMorze, &["warzelnia_soli"]),
    built(Gory, &["posterunek"]),
    built(PlytkieMorze, &["lodzie_rybackie"]),
    built(Morze, &["lodzie_rybackie"]),
    built(Wzgorza, &["posterunek"]),
];

const HILL_ITEMS: [Item; 16] = [
    built(Wzgorza, &["kamieniolom"]),
    on_zloze(Wzgorza, "zelazo", &["kopalnia_zelaza"]),
    on_zloze(Wzgorza, "miedz", &["kopalnia_miedzi"]),
    TIN_MINE_WZGORZA,
    metal(Wzgorza, "zloto"),
    on_zloze(Wzgorza, "zloto", &["kopalnia_zlota"]),
    metal(Wzgorza, "sol"),
    metal(Wzgorza, "cyna"),
    on_nakladka(Wzgorza, Las, &["wyrab"]),
    metal(Wzgorza, "zelazo"),
    deposit(Wzgorza, ZlozeLamy),
    deposit(Wzgorza, ZlozeGliny),
    metal(Wzgorza, "miedz"),
    on_nakladka(Wzgorza, Las, &["tartak", "oboz_lowiecki"]),
    built(Wzgorza, &["owce"]),
    built(Wzgorza, &["lama"]),
];

/// A mine or a deposit stands behind the top of its own mountain (sector 0,
/// `compactDepositAtEdge`): on some shapes of the solid no pixel of it is left
/// in either renderer, so they stand on hexes that show them.
const MOUNTAIN_ITEMS: [Item; 16] = [
    built(Pustynia, &["droga", "fort"]),
    EMPTY,
    deposit(Pustynia, ZlozeGliny),
    metal(Gory, "sol"),
    metal(Pustynia, "sol"),
    metal(Gory, "zloto"),
    built(Gory, &["kamieniolom"]),
    built(Gory, &["lama"]),
    on_zloze(Gory, "miedz", &["kopalnia_miedzi"]),
    metal(Gory, "cyna"),
    metal(Gory, "zelazo"),
    TIN_MINE_GORY,
    deposit(Gory, ZlozeLamy),
    on_zloze(Gory, "zelazo", &["kopalnia_zelaza"]),
    deposit(Gory, ZlozeGliny),
    on_zloze(Gory, "zloto", &["kopalnia_zlota"]),
];

/// `farma` and `bydlo` hide the clump and `glinianka` hides the hill with its
/// clump, the other improvements keep both. Trees and hills can hide a whole
/// marker in both renderers, as on [`MOUNTAIN_ITEMS`]: the deposits stand on
/// hexes that show them.
const FOREST_ITEMS: [Item; 16] = [
    in_forest(Laka, "glina", &["glinianka"]),
    under_forest(Rownina, "sol"),
    in_forest(Wzgorza, "", &["lama"]),
    in_forest(Laka, "", &["farma", "bydlo"]),
    under_forest(Wzgorza, "cyna"),
    in_forest(Wzgorza, "miedz", &["kopalnia_miedzi"]),
    under_forest(Wzgorza, "zloto"),
    metal(Laka, "owce"),
    under_forest(Laka, "glina"),
    in_forest(Wzgorza, "glina", &["glinianka"]),
    under_forest(Wzgorza, "miedz"),
    metal(Laka, "bydlo"),
    in_forest(Rownina, "konie", &["stadnina"]),
    in_forest(Laka, "sol", &["droga", "warzelnia_soli", "posterunek"]),
    under_forest(Wzgorza, "glina"),
    under_forest(Wzgorza, "sol"),
];

/// Columns of the patch, its first row and the axial `q` of its first hex.
const COLUMNS: i32 = 4;
const FIRST: Hex = (15, 5);

fn items(scene: &str) -> Option<&'static [Item]> {
    match scene {
        FLAT => Some(&FLAT_ITEMS),
        FLATTENED => Some(&FLATTENED_ITEMS),
        HILLS => Some(&HILL_ITEMS),
        MOUNTAINS => Some(&MOUNTAIN_ITEMS),
        FOREST => Some(&FOREST_ITEMS),
        _ => None,
    }
}

pub fn draws(scene: &str) -> bool {
    items(scene).is_some()
}

fn hex_of(k: usize) -> Hex {
    let k = i32::try_from(k).unwrap();
    let row = k / COLUMNS;
    (FIRST.0 - (row + 1) / 2 + k % COLUMNS, FIRST.1 + row)
}

/// The hexes of the scene (camera target = their centroid).
pub fn focus(scene: &str) -> Option<Vec<Hex>> {
    items(scene).map(|i| (0..i.len()).map(hex_of).collect())
}

/// Camera distance relative to `object_camera`.
pub const ZOOM: f64 = 0.55;

fn set(full: &mut fixture::FullMap, hex: Hex, terrain: vm::Terrain) {
    let i = index(full, hex);
    full.terrain[i] = terrain;
    full.view.hexes[i].teren_bazowy = terrain;
    full.hex_state[i] = civ_renderer::session_map::default_hex_state();
}

fn set_layers(d: &mut vm::HexDynDto, layers: Vec<String>) {
    d.improvement_key = layers.last().cloned();
    d.ulepszenia = (!layers.is_empty()).then_some(layers);
}

/// Lays the patch and its objects on the map of both sides.
pub fn prepare(full: &mut fixture::FullMap, scene: &str) {
    let Some(items) = items(scene) else {
        return;
    };
    for r in FIRST.1 - 2..=FIRST.1 + 6 {
        for q in FIRST.0 - 3..=FIRST.0 + 6 {
            set(full, (q, r), Laka);
        }
    }
    for (k, item) in items.iter().enumerate() {
        let hex = hex_of(k);
        set(full, hex, item.terrain);
        let i = index(full, hex);
        let d = &mut full.hex_state[i];
        d.nakladka = item.nakladka;
        d.zloze = (!item.zloze.is_empty()).then(|| item.zloze.to_owned());
        set_layers(d, item.layers.iter().map(|&l| l.to_owned()).collect());
    }
    for k in 0..items.len() {
        let i = index(full, hex_of(k));
        full.hex_state[i].road_mask = road_mask(items, hex_of(k));
    }
}

/// `computeRoadMask` (`map/road-network.ts:75`) on the roads of the scene; in the
/// game the engine sends it in the DTO.
#[allow(clippy::cast_possible_truncation)] // whole axial steps
fn road_mask(items: &[Item], (q, r): Hex) -> u8 {
    let road = |h: Hex| {
        let on = |(k, i): (usize, &Item)| {
            hex_of(k) == h && i.layers.iter().any(|l| l.starts_with("droga"))
        };
        items.iter().enumerate().any(on)
    };
    ROAD_DIRS.iter().enumerate().fold(0, |m, (i, (dq, dr))| {
        m | u8::from(road((q + *dq as i32, r + *dr as i32))) << i
    })
}

/// Key of the ROI of the marker of `item`.
fn marker_key(item: &Item) -> String {
    match item.nakladka {
        ZlozeGliny => "zloze_gliny".to_owned(),
        ZlozeKonia => "zloze_konia".to_owned(),
        ZlozeLamy => "zloze_lamy".to_owned(),
        ZlozeRudy => "zloze_rudy".to_owned(),
        _ => format!("zloze_{}", item.zloze),
    }
}

/// The copper and the iron mine are one model in the web
/// (`robloxImprovements.ts:400`, `:418`), so no frame can tell them apart: here
/// the layer each mine key ends in, and which mines share a mesh.
#[test]
fn mine_keys_keep_their_layer_and_only_copper_and_iron_share_a_model() {
    use civ_renderer::improvements::sync::{merged_improvement_layers, MapObjectsInput};
    let keys = [
        "kopalnia_miedzi",
        "kopalnia_zelaza",
        "kopalnia_zlota",
        "kopalnia_cyny",
    ];
    let mut full = scene_map(MAP_W, MAP_H);
    for (k, key) in keys.iter().enumerate() {
        let i = index(&full, hex_of(k));
        set_layers(&mut full.hex_state[i], vec![(*key).to_owned()]);
    }
    let input = MapObjectsInput::from_dto(&full.view, &full.hex_state).expect("input");
    let mesh = |key: &str| {
        let m = civ_renderer::models::improvements::registry::build_improvement(key, 0);
        format!("{m:?}")
    };
    for (k, key) in keys.iter().enumerate() {
        let hex = input.hex(hex_of(k)).expect("hex");
        assert_eq!(merged_improvement_layers(hex), [*key]);
        for (n, other) in keys.iter().enumerate().skip(k + 1) {
            assert_eq!(mesh(key) == mesh(other), (k, n) == (0, 1), "{key} {other}");
        }
    }
}

/// The objects of the scene and its forests, and the frame json.
pub fn scene(
    full: &fixture::FullMap,
    scene: &str,
    cam: &WebInitialCamera,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let items = items(scene).expect("catalog scene");
    let compact = fixture::compact(full).compact;
    let fog = session_fog_sets(&compact, false).expect("fog off");
    let copy = || {
        let mut m = scene_map(full.view.width, full.view.height);
        prepare(&mut m, scene);
        m
    };
    let draw = |f: &fixture::FullMap| map_object_batches_at_era(f, &compact, &fog, ERA);
    let own = |all: &[MeshBatch], kind: &str, (q, r): Hex| -> Vec<MeshBatch> {
        let prefix = format!("{kind}:{q},{r}#");
        let v = all.iter().filter(|b| b.label.starts_with(&prefix));
        v.cloned().collect()
    };
    let all = draw(full);
    let mut boxes = Boxes::new();
    // One mesh per hex: the box of a layer comes from a map with that layer alone.
    let deepest = items.iter().map(|i| i.layers.len()).max().unwrap();
    for n in 0..deepest {
        let mut solo = copy();
        for (k, item) in items.iter().enumerate() {
            let i = index(&solo, hex_of(k));
            let layer = item.layers.get(n).map(|&l| l.to_owned());
            set_layers(&mut solo.hex_state[i], layer.into_iter().collect());
        }
        let drawn = draw(&solo);
        for (k, item) in items.iter().enumerate() {
            if let Some(key) = item.layers.get(n) {
                let b = own(&drawn, "improvement", hex_of(k));
                boxes.push((at(key, hex_of(k)), batch_box(&b, cam)));
            }
        }
    }
    for (k, item) in items.iter().enumerate() {
        let b = own(&all, "deposit", hex_of(k));
        assert_eq!(!b.is_empty(), item.marker, "marker on {:?}", hex_of(k));
        if item.marker {
            // A marker is a few loose lumps: one ROI each, as in `small_objects`.
            let label = at(&marker_key(item), hex_of(k));
            let mut lumps = clump_boxes(&b, cam);
            lumps.retain(|c| (c[2] - c[0]).max(c[3] - c[1]) >= CLUMP_MIN);
            // Salt on relief is smaller (`DEPOSIT_TARGET_SPAN_ELEVATED`), every
            // lump below the limit: one ROI around the marker.
            if lumps.is_empty() {
                lumps.push(batch_box(&b, cam));
            }
            boxes.extend(
                lumps
                    .into_iter()
                    .enumerate()
                    .map(|(n, c)| (format!("{label}#{n}"), c)),
            );
        }
    }

    let roi = rois(&boxes);
    for b in &mut boxes {
        b.0.truncate(b.0.find('#').unwrap_or(b.0.len()));
    }
    let drop = dropped(&boxes);
    let swap = env_label("WEB_COMPARE_SWAP_LABEL").map(|v| {
        let (label, key) = v.split_once('=').expect("<label>=<key>");
        assert!(boxes.iter().any(|b| b.0 == label), "no ROI {label}");
        (label.to_owned(), key.to_owned())
    });
    let mut wrong = copy();
    for (k, item) in items.iter().enumerate() {
        let i = index(&wrong, hex_of(k));
        let d = &mut wrong.hex_state[i];
        // `None` = drawn as it is, `Some("")` = left out.
        let change = |label: &str| match (&drop, &swap) {
            (Some(l), _) if l == label => Some(""),
            (_, Some((l, key))) if l == label => Some(key.as_str()),
            _ => None,
        };
        let layers = item.layers.iter().filter_map(|&l| {
            let l = change(&at(l, hex_of(k))).unwrap_or(l);
            (!l.is_empty()).then(|| l.to_owned())
        });
        set_layers(d, layers.collect());
        if item.marker {
            if let Some(key) = change(&at(&marker_key(item), hex_of(k))) {
                if item.nakladka != Las {
                    d.nakladka = vm::Nakladka::Brak;
                }
                d.zloze = (!key.is_empty()).then(|| key.to_owned());
            }
        }
    }
    let mut out = forest_batches(&models::relief_state(full, &compact, false).forests, None);
    if drop.is_some() || swap.is_some() {
        // `<kind>:<q>,<r>`; the rest of the label numbers the meshes of one model.
        let place = |b: &MeshBatch| b.label.split('#').next().map(str::to_owned);
        // A mine left out would show the marker of its deposit.
        let shown = |b: &MeshBatch| {
            !b.label.starts_with("deposit:") || all.iter().any(|a| place(a) == place(b))
        };
        let changed: Vec<_> = draw(&wrong).into_iter().filter(shown).collect();
        if let Some((label, key)) = &swap {
            let hex = label.split('@').nth(1).expect("label");
            let kind = if label.starts_with("zloze_") {
                "deposit"
            } else {
                "improvement"
            };
            let at = Some(format!("{kind}:{hex}"));
            assert!(changed.iter().any(|b| place(b) == at), "{key} has no model");
        }
        out.extend(changed);
    } else {
        out.extend(all);
    }
    let json = serde_json::json!({ "mapObjects": true, "depositEra": ERA, "roi": roi });
    (out, json)
}
