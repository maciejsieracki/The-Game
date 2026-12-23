//! `R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223`: zloza metali ukryte ponizej epoki fotela glownego, tak jak web
//! (`visibleZloze(hex, overlayDepositEra)`, `main.ts:3213`, `:3241`; `map/deposit-era.ts:18-28`, pin
//! `07d2fbd72`), na sciezce silnik -> most (`GetRenderFrame`) -> `MapObjectsInput` -> nakladki renderera.
//!
//! Mapa z produkcyjnego generatora sesji, NIE recznie zbudowana. Stan silnika nie awansuje epoki w turach
//! (`turn_war_epoch`, KNOWN_GAPS), wiec „zmiana epoki” = publiczne pole `state.params.epoch_id`
//! (`gameStartEra()`) na TEJ SAMEJ mapie. `zloze_hidden` jest puste: ukrycie musi przyjsc z silnika.

#[path = "../../engine/src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use std::collections::{BTreeMap, HashSet};

use bridge::{BridgeRequest, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand};
use civ_engine::domain::playable::StartGameParams;
use civ_engine::{PlayableGame, PlayableState};
use civ_renderer::improvements::sync::{ExternalInputs, MapObjectsInput, MapObjectsLayer};
use civ_renderer::models::misc::HexKey;
use civ_view_model::{MapViewDto, Nakladka, RenderLayersDto};

const METALE: [(&str, i64); 3] = [("miedz", 2), ("cyna", 2), ("zelazo", 3)];

fn generated_state() -> PlayableState {
    PlayableGame::new(StartGameParams {
        map_size: "Mały".to_owned(),
        ..StartGameParams::default()
    })
    .expect("nowa gra na mapie generatora")
    .state()
    .clone()
}

fn with_epoch(state: &PlayableState, epoch_id: &str) -> PlayableState {
    let mut s = state.clone();
    s.params.epoch_id = epoch_id.to_owned();
    s
}

/// Most z sesja `CreateSession` (generacja dla odczytow renderujacych); gre podmienia [`render`].
fn session() -> (EngineBridge<CivEngineAdapter>, u64) {
    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    let params = StartGameParams::default();
    let created = bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession { params },
        ))
        .expect("sesja");
    let generation = created.response.session_generation.expect("generacja");
    (bridge, generation)
}

fn ask(
    bridge: &mut EngineBridge<CivEngineAdapter>,
    generation: u64,
    command: EngineCommand,
) -> BridgeResult {
    bridge
        .handle(BridgeRequest::new("q", command).with_session_generation(generation))
        .expect("odczyt renderujacy")
        .response
        .result
}

/// Mapa i ramka aktywnego fotela tak, jak bierze je `RenderClient` (`seat = None`).
fn render(
    (bridge, generation): &mut (EngineBridge<CivEngineAdapter>, u64),
    state: PlayableState,
) -> (MapViewDto, RenderLayersDto) {
    let generation = *generation;
    *bridge.adapter_mut() = CivEngineAdapter::from_game(PlayableGame::from_state(state));
    let BridgeResult::RenderMap { map } = ask(bridge, generation, EngineCommand::GetRenderMap)
    else {
        panic!("RenderMap");
    };
    let frame = EngineCommand::GetRenderFrame {
        seat: None,
        ui: None,
    };
    let BridgeResult::RenderFrame { frame } = ask(bridge, generation, frame) else {
        panic!("RenderFrame");
    };
    (map.0, frame.0)
}

/// `(q, r)` -> surowe `hex.zloze` stanu.
fn raw_deposits(state: &PlayableState) -> BTreeMap<(i32, i32), String> {
    state
        .map
        .features
        .hexes
        .iter()
        .filter_map(|f| {
            let key = (i32::from(f.position.x()), i32::from(f.position.y()));
            f.deposit.clone().map(|z| (key, z))
        })
        .collect()
}

fn dto_deposits(map: &MapViewDto, frame: &RenderLayersDto) -> BTreeMap<(i32, i32), String> {
    map.hexes
        .iter()
        .zip(&frame.hex_state)
        .filter_map(|(h, d)| d.zloze.clone().map(|z| ((h.coord.q, h.coord.r), z)))
        .collect()
}

/// Oczekiwanie liczone niezaleznie od silnika: tabela `metal_deposit_min_era` pinu, `wegiel` nigdy.
fn expected(raw: &BTreeMap<(i32, i32), String>, era: i64) -> BTreeMap<(i32, i32), String> {
    raw.iter()
        .filter(|(_, z)| {
            z.as_str() != "wegiel"
                && METALE
                    .iter()
                    .find(|(m, _)| m == z)
                    .is_none_or(|(_, min)| era >= *min)
        })
        .map(|(k, z)| (*k, z.clone()))
        .collect()
}

fn overlays(map: &MapViewDto, frame: &RenderLayersDto) -> HashSet<HexKey> {
    let input = MapObjectsInput::from_dto(map, &frame.hex_state).expect("MapObjectsInput");
    let ext = ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: HashSet::new(),
        deposit_overlay_suppressed: HashSet::new(),
        preserves_hill_relief: HashSet::new(),
    };
    let mut layer = MapObjectsLayer::new();
    layer.rebuild_resource_overlays(&input, &ext);
    layer.resource_overlays().iter().map(|g| g.hex).collect()
}

#[test]
fn zloza_metali_pojawiaja_sie_z_epoka_na_tej_samej_mapie() {
    let mut state = generated_state();
    // Wegiel (generator go nie kladzie): jedno zloze miedzi zamienione w stanie silnika.
    let coal = {
        let f = state
            .map
            .features
            .hexes
            .iter_mut()
            .find(|f| f.deposit.as_deref() == Some("miedz"))
            .expect("miedz na mapie generatora");
        f.deposit = Some("wegiel".to_owned());
        f.deposit_min_era = Some(1);
        (i32::from(f.position.x()), i32::from(f.position.y()))
    };
    let raw = raw_deposits(&state);
    for (metal, _) in METALE {
        assert!(raw.values().any(|z| z == metal), "brak {metal} na mapie");
    }

    let mut session = session();
    let frames: Vec<(i64, MapViewDto, RenderLayersDto)> =
        [(1, "kamien"), (2, "braz"), (3, "zelazo")]
            .into_iter()
            .map(|(era, id)| {
                let (map, frame) = render(&mut session, with_epoch(&state, id));
                (era, map, frame)
            })
            .collect();

    for (era, map, frame) in &frames {
        let shown = dto_deposits(map, frame);
        assert_eq!(shown, expected(&raw, *era), "epoka {era}: hexState.zloze");
        assert!(!shown.contains_key(&coal), "epoka {era}: wegiel nigdy");
        // Kazde ukryte zloze ma podpowiedz dla panelu kafla, widoczne i brak zloza nie.
        for (h, d) in map.hexes.iter().zip(&frame.hex_state) {
            let key = (h.coord.q, h.coord.r);
            assert_eq!(
                d.zloze_ukryte.is_some(),
                raw.contains_key(&key) && !shown.contains_key(&key),
                "epoka {era}: podpowiedz na {key:?}"
            );
        }
        // Renderer: heks, ktorego jedynym zlozem jest ukryte `zloze`, nie dostaje nakladki; widoczne tak.
        let drawn = overlays(map, frame);
        for (h, d) in map.hexes.iter().zip(&frame.hex_state) {
            let key = (h.coord.q, h.coord.r);
            let Some(z) = raw.get(&key) else { continue };
            if !matches!(d.nakladka, Nakladka::Brak | Nakladka::Las) {
                continue;
            }
            assert_eq!(
                drawn.contains(&key),
                shown.contains_key(&key),
                "epoka {era}: nakladka {z} na {key:?}"
            );
        }
    }

    // Zmiana epoki zmienia TYLKO `zloze` (i gasi jego podpowiedz), i tylko na heksach zloz, ktore sie odslaniaja.
    for pair in frames.windows(2) {
        let ((_, map_a, a), (era_b, map_b, b)) = (&pair[0], &pair[1]);
        assert_eq!(map_a, map_b, "ta sama mapa");
        let mut changed = 0;
        for (i, (x, y)) in a.hex_state.iter().zip(&b.hex_state).enumerate() {
            if x == y {
                continue;
            }
            changed += 1;
            let coord = map_a.hexes[i].coord;
            let mut same = y.clone();
            same.zloze = None;
            assert!(x.zloze_ukryte.is_some() && y.zloze_ukryte.is_none());
            same.zloze_ukryte.clone_from(&x.zloze_ukryte);
            assert_eq!(*x, same, "epoka {era_b}: inne pole niz zloze zmienione");
            assert_eq!(y.zloze.as_ref(), raw.get(&(coord.q, coord.r)));
        }
        assert!(changed > 0, "epoka {era_b} nic nie odslonila");
    }
}
