//! R-CLAUDE-R3D-D3-SEJW-STAN-3D-20261223: okno 3D po zapisie i wczytaniu gry dostaje z silnika to samo,
//! co przed zapisem.
//!
//! Okno 3D czyta silnik dwiema komendami mostu: `GetRenderMap` ([`MapViewDto`]) i `GetRenderFrame`
//! ([`RenderLayersDto`]). Test gra sesje komendami mostu, zapisuje (`SaveGame`), wczytuje (`LoadGame`) i
//! porownuje obie odpowiedzi pole po polu (JSON, rekurencyjnie) dla kazdego fotela ludzkiego.
//!
//! Zasady:
//! * kazda roznica musi byc na jawnej liscie [`Wyjatek`] (pole, powod, linia weba @ `07d2fbd72`), a kazdy
//!   wyjatek z listy musi w swoim scenariuszu naprawde wystapic (brak martwych wyjatkow);
//! * porownanie pustych pol niczego nie dowodzi: lisc JSON, ktory we wszystkich ramkach ma tylko wartosc
//!   domyslna, musi byc na liscie [`LISCIE_BEZ_POKRYCIA`]. Nowe pole DTO, ktorego scenariusz nie wypelnia,
//!   czerwieni test zamiast przejsc po cichu, a pozycja listy, ktora przestala byc prawda, tez go czerwieni;
//! * nowe pole najwyzszego poziomu nie kompiluje sie bez dopisania w [`pola_mapy`] / [`pola_ramki`].

#![allow(dead_code)]

#[path = "../src/bridge.rs"]
mod bridge;
#[path = "common/render_session.rs"]
mod render_session;

use std::collections::{BTreeMap, BTreeSet};

use bridge::{
    BridgeDispatch, BridgeRequest, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand,
    StartGameParams,
};
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{
    PlayableCity, PlayableFort, PlayableFortKind, PlayableGame, PlayableHexImprovement,
    PlayablePlacedWonder, PlayablePlannedMarch, PlayableReplaceUnit, PlayableSiegeMachineKind,
    PlayableState, PlayableTerrain, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::render_frame::RenderUiParams;
use civ_engine::domain::save_migrations::ARMY_STACK_LIMIT;
use civ_engine::domain::siege_surrender::PlayableCitySiege;
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
use civ_view_model::{MapViewDto, RenderLayersDto};
use serde_json::{json, Value};

type Most = EngineBridge<CivEngineAdapter>;

const FOTEL_1: u64 = 1;

// ---------------------------------------------------------------------------------------------
// Jawne listy
// ---------------------------------------------------------------------------------------------

/// Pole, ktore po wczytaniu ma prawo byc inne niz przed zapisem.
struct Wyjatek {
    /// Sciezka liscia bez indeksow, np. `units[].hp`; obejmuje tez sciezki pod nia.
    pole: &'static str,
    /// Powod i linia weba (`gra/src` @ `07d2fbd72`).
    powod: &'static str,
}

/// Fotel glowny: brak wyjatkow.
const WYJATKI_FOTEL_1: &[Wyjatek] = &[];

/// Drugi fotel ludzki.
const WYJATKI_FOTEL_2: &[Wyjatek] = &[Wyjatek {
    pole: "overlays.pathRoute",
    powod: "web odtwarza plany marszu tylko fotela 0: `plannedMarchesFromSave(..., units, 0)` \
            main.ts:46283, filtr `u.ownerId !== playerOwnerId` planned-march.ts:462",
}];

/// Fotel, ktory stracil wszystkie miasta przed zapisem.
const WYJATKI_BEZ_MIAST: &[Wyjatek] = &[Wyjatek {
    pole: "reveal.riverRevealKeys",
    powod: "web nie zapisuje `playerEverOwnedCityByOwner`, odtwarza go z miast (main.ts:46368-46371), wiec \
            fotel bez miast znow czeka na pierwsze miasto i `startRevealKeysForRiverFog` \
            (main.ts:13074-13080) daje krag startu",
}];

/// Stos ponad limit armii.
const WYJATKI_STOS_PONAD_LIMIT: &[Wyjatek] = &[
    Wyjatek {
        pole: "units[].hex",
        powod: "web rozstawia nadmiar stosu na sasiednie heksy: `enforceArmyStackLimit('wczytanie zapisu')` \
                main.ts:47031",
    },
    Wyjatek {
        pole: "stacks",
        powod: "wynik tego samego rozstawienia stosu, main.ts:47031",
    },
];

/// BRAK PORTU (nie zachowanie weba): `serde_json` bez cechy `float_roundtrip` czyta czesc ulamkow z bledem
/// ostatniego bitu, a `JSON.parse` weba jest dokladny. Kandydat D6/D3 w raporcie tematu; po naprawie test
/// `wyjatek_ulamek_...` zglosi martwy wyjatek i pozycje trzeba usunac.
const WYJATKI_OSTATNI_BIT: &[Wyjatek] = &[
    Wyjatek {
        pole: "units[].hp",
        powod: "web zapisuje jednostki 1:1 (main.ts:37237) i czyta je JSON.parse (save.ts:682); port gubi \
                ostatni bit",
    },
    Wyjatek {
        pole: "stacks.vitalsByRepId[][]",
        powod: "suma HP tych samych jednostek; web main.ts:37237, save.ts:682",
    },
];

/// Liscie, ktore scenariusz glowny ([`scena`]) zostawia z wartoscia domyslna (`null`, `false`, `0`, `""`, `[]`)
/// we WSZYSTKICH ramkach, wiec ich porownanie niczego nie dowodzi. Powod przy kazdej pozycji. Pozycja, ktorej
/// w ramkach nie ma albo ktora dostala prawdziwa wartosc, czerwieni test ([`nieaktualne_wpisy`]).
const LISCIE_BEZ_POKRYCIA: &[(&str, &str)] = &[
    // Silnik wystawia stala (RENDER_FRAME_GAPS / RENDER_FRAME_STATE_DEFAULTS, render_frame.rs).
    (
        "battle",
        "ramka ma stale None; port odrzuca zapis w trakcie bitwy (SiegeBattleInProgress, DL-SLB-1), web go \
         nie odrzuca: main.ts:37171, 44013-44017 (kandydat K6 w raporcie tematu)",
    ),
    ("overlays.cultureRange", "stale None"),
    ("overlays.religionRange", "stale None"),
    ("overlays.okolica", "stale None (panel miasta zamkniety)"),
    ("overlays.tradeRoutes", "stan nie ma tras handlowych"),
    ("stacks.starvingRepIds", "luka RENDER_FRAME_GAPS"),
    ("stacks.goldDeficitRepIds", "luka RENDER_FRAME_GAPS"),
    (
        "cities[].badge.growthPercent",
        "CityViewCityFacts::default(): brak wzrostu na zywo",
    ),
    (
        "cities[].badge.growthStarving",
        "CityViewCityFacts::default()",
    ),
    (
        "cities[].badge.prodActive",
        "CityViewCityFacts::default(): ramka nie czyta city_prod_by_city",
    ),
    ("cities[].badge.prodCategoryLabel", "jak prodActive"),
    ("cities[].badge.prodId", "jak prodActive"),
    ("cities[].badge.prodItemName", "jak prodActive"),
    ("cities[].badge.prodKind", "jak prodActive"),
    ("cities[].badge.prodPaused", "jak prodActive"),
    ("cities[].badge.resourceWarning", "jak prodActive"),
    (
        "cities[].revolt",
        "CityViewCityFacts::default(): stan nie ma buntu",
    ),
    ("hexState[].improvementKey", "snapshot_map_of: stale None"),
    ("owners[].isBarbarian", "wlasciciele stanu to gracze"),
    (
        "reveal.revealAllLand",
        "klawisz deweloperski bez komendy mostu; web tez zeruje, main.ts:46412",
    ),
    (
        "reveal.riverRevealKeys",
        "istnieje tylko przed pierwszym miastem: test krag_startu_przed_pierwszym_miastem_wraca",
    ),
    (
        "stacks.vitalsByRepId[][].armorBadgeLevel",
        "stan nie ma pancerzBonusProc",
    ),
    (
        "stacks.vitalsByRepId[][].hasCommander",
        "stan nie ma generalow",
    ),
    ("units[].armorBadgeLevel", "stan nie ma pancerzBonusProc"),
    ("units[].dimmed", "stale false"),
    ("units[].embarked", "stan nie ma zaokretowania"),
    (
        "units[].inGarnizon",
        "stan nie ma garnizonu jako flagi jednostki",
    ),
    ("units[].isGeneral", "stan nie ma generalow"),
    (
        "wonders[].ruin",
        "owner_era_facts: epoka kazdego = epoka startu, cud nie starzeje sie",
    ),
];

/// Wszystkie pola najwyzszego poziomu [`MapViewDto`]. Bez `..`: nowe pole = blad kompilacji.
fn pola_mapy(m: &MapViewDto) -> BTreeMap<&'static str, bool> {
    let MapViewDto {
        width,
        height,
        seed,
        hexes,
        rivers,
        river_render_paths,
    } = m;
    BTreeMap::from([
        ("width", *width > 0),
        ("height", *height > 0),
        ("seed", *seed != 0.0),
        ("hexes", !hexes.is_empty()),
        ("rivers", !rivers.is_empty()),
        ("riverRenderPaths", !river_render_paths.is_empty()),
    ])
}

/// Wszystkie pola najwyzszego poziomu [`RenderLayersDto`] i czy sa wypelnione. Bez `..`.
fn pola_ramki(f: &RenderLayersDto) -> BTreeMap<&'static str, bool> {
    let RenderLayersDto {
        contract_version,
        viewer,
        turn,
        hex_state,
        fog,
        owners,
        cities,
        units,
        stacks,
        sieges,
        wonders,
        territory,
        overlays: _,
        battle,
        reveal,
    } = f;
    BTreeMap::from([
        ("contractVersion", *contract_version > 0),
        ("viewer", viewer.fog_active),
        ("turn", *turn > 1),
        ("hexState", !hex_state.is_empty()),
        ("fog", !fog.state.is_empty()),
        ("owners", owners.len() > 1),
        ("cities", cities.len() > 1),
        ("units", !units.is_empty()),
        ("stacks", !stacks.vitals_by_rep_id.is_empty()),
        ("sieges", !sieges.is_empty()),
        ("wonders", !wonders.is_empty()),
        ("territory", !territory.by_owner.is_empty()),
        ("battle", battle.is_some()),
        ("reveal", reveal.is_some()),
    ])
}

// ---------------------------------------------------------------------------------------------
// Most
// ---------------------------------------------------------------------------------------------

fn wyslij(b: &mut Most, cmd: EngineCommand) -> BridgeDispatch {
    let opis = format!("{cmd:.200?}");
    let request = render_session::request_for_session(b, "sejw", cmd);
    b.handle(request)
        .unwrap_or_else(|e| panic!("{opis:.200}: {}", e.message))
}

fn ramka(b: &mut Most, seat: u64, ui: &RenderUiParams) -> RenderLayersDto {
    let d = wyslij(
        b,
        EngineCommand::GetRenderFrame {
            seat: Some(seat),
            ui: Some(ui.clone()),
        },
    );
    match d.response.result {
        BridgeResult::RenderFrame { frame } => frame.0,
        _ => panic!("RenderFrame"),
    }
}

fn mapa(b: &mut Most) -> MapViewDto {
    match wyslij(b, EngineCommand::GetRenderMap).response.result {
        BridgeResult::RenderMap { map } => map.0,
        _ => panic!("RenderMap"),
    }
}

fn zapisz(b: &mut Most) -> String {
    wyslij(b, EngineCommand::SaveGame)
        .response
        .save_game
        .expect("saveGame")
}

/// Sesja na malej mapie fixture 8x5 z innym ziarnem.
fn pusta_sesja() -> Most {
    let mut b = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    wyslij(
        &mut b,
        EngineCommand::CreateSession {
            params: StartGameParams {
                seed: 999,
                ..StartGameParams::default()
            },
        },
    );
    b
}

/// Wczytanie w INNEJ sesji: nic nie moze przetrwac z poprzedniej gry.
fn wczytaj_w_nowej_sesji(text: &str) -> Most {
    let mut b = pusta_sesja();
    wyslij(
        &mut b,
        EngineCommand::LoadGame {
            save: text.to_owned(),
        },
    );
    b
}

/// Zmiana stanu gry, dla ktorej silnik nie ma komendy. Most (generacja sesji) i odkryta mgla zostaja.
fn zmien_stan(b: &mut Most, zmiana: impl FnOnce(&mut PlayableState)) {
    let mut st = stan(b).clone();
    zmiana(&mut st);
    let odkryte = b.adapter().fog_session().explored_by_human.clone();
    let mut gra = PlayableGame::from_state(st);
    gra.fog_session_parts().1.explored_by_human = odkryte;
    *b.adapter_mut() = CivEngineAdapter::from_game(gra);
}

fn stan(b: &Most) -> &PlayableState {
    b.adapter().state()
}

// ---------------------------------------------------------------------------------------------
// Porownanie
// ---------------------------------------------------------------------------------------------

/// Roznice dwoch wartosci JSON: sciezka bez indeksow -> pierwszy przyklad.
fn roznice(a: &Value, b: &Value, sciezka: &str, out: &mut BTreeMap<String, String>) {
    match (a, b) {
        (Value::Object(x), Value::Object(y)) => {
            for k in x.keys().chain(y.keys()).collect::<BTreeSet<_>>() {
                let p = if sciezka.is_empty() {
                    k.clone()
                } else {
                    format!("{sciezka}.{k}")
                };
                // Klucz obecny tylko po jednej stronie to tez roznica (null = brak nie jest rownowazny).
                match (x.get(k), y.get(k)) {
                    (Some(u), Some(v)) => roznice(u, v, &p, out),
                    (u, v) => {
                        out.entry(p)
                            .or_insert_with(|| format!("{u:.80?} -> {v:.80?}"));
                    }
                }
            }
        }
        (Value::Array(x), Value::Array(y)) if x.len() == y.len() => {
            for (u, v) in x.iter().zip(y) {
                roznice(u, v, &format!("{sciezka}[]"), out);
            }
        }
        _ if a == b => {}
        _ => {
            let skrot = |v: &Value| v.to_string().chars().take(120).collect::<String>();
            out.entry(sciezka.to_owned())
                .or_insert_with(|| format!("{} -> {}", skrot(a), skrot(b)));
        }
    }
}

fn json_dto<T: serde::Serialize>(dto: &T) -> Value {
    serde_json::to_value(dto).expect("json DTO")
}

fn pod_polem(sciezka: &str, pole: &str) -> bool {
    sciezka
        .strip_prefix(pole)
        .is_some_and(|r| r.is_empty() || r.starts_with(['.', '[']))
}

/// Roznice spoza listy = blad; wyjatek, ktory nie wystapil w zadnej ramce = blad.
fn sprawdz_wyjatki(kontekst: &str, znalezione: &BTreeMap<String, String>, lista: &[Wyjatek]) {
    let obce: Vec<_> = znalezione
        .iter()
        .filter(|(p, _)| !lista.iter().any(|w| pod_polem(p, w.pole)))
        .collect();
    assert!(
        obce.is_empty(),
        "{kontekst}: pola nie wracaja z zapisu, a nie ma ich na liscie wyjatkow: {obce:#?}"
    );
    for w in lista {
        assert!(
            znalezione.keys().any(|p| pod_polem(p, w.pole)),
            "{kontekst}: martwy wyjatek {} ({})",
            w.pole,
            w.powod
        );
        assert!(
            w.powod.contains("main.ts:"),
            "{kontekst}: wyjatek {} bez linii weba",
            w.pole
        );
    }
}

/// Liscie JSON: sciezka bez indeksow -> czy gdziekolwiek ma wartosc rozna od domyslnej.
fn liscie(v: &Value, sciezka: &str, out: &mut BTreeMap<String, bool>) {
    let mut lisc = |zywy: bool| {
        let e = out.entry(sciezka.to_owned()).or_insert(false);
        *e |= zywy;
    };
    match v {
        Value::Null => lisc(false),
        Value::Bool(x) => lisc(*x),
        Value::Number(x) => lisc(x.as_f64() != Some(0.0)),
        Value::String(x) => lisc(!x.is_empty()),
        Value::Array(x) => {
            lisc(!x.is_empty());
            for u in x {
                liscie(u, &format!("{sciezka}[]"), out);
            }
        }
        Value::Object(x) => {
            lisc(!x.is_empty());
            for (k, u) in x {
                let p = if sciezka.is_empty() {
                    k.clone()
                } else {
                    format!("{sciezka}.{k}")
                };
                liscie(u, &p, out);
            }
        }
    }
}

/// Pozycje listy lisci bez pokrycia, ktore nie sa juz prawda: liscia nie ma w zadnej ramce albo gdzies ma
/// wartosc rozna od domyslnej.
fn nieaktualne_wpisy(lista: &[(&str, &str)], zywe: &BTreeMap<String, bool>) -> Vec<String> {
    lista
        .iter()
        .filter_map(|(p, powod)| match zywe.get(*p) {
            Some(false) => None,
            Some(true) => Some(format!("{p}: ma juz wartosc, a lista mowi: {powod}")),
            None => Some(format!("{p}: nie ma takiego liscia w ramkach")),
        })
        .collect()
}

// ---------------------------------------------------------------------------------------------
// Scenariusz glowny
// ---------------------------------------------------------------------------------------------

struct Scena {
    b: Most,
    fotel_2: u64,
    /// Jednostka fotela 1 z zaplanowanym marszem (rozkaz `MoveUnit`).
    marsz_1: u64,
    /// Jednostka fotela 1 z pelnym ruchem i bez planu.
    wolna_1: u64,
    /// Jednostka fotela 2 z planem marszu.
    marsz_2: u64,
}

fn id_nowej_jednostki(st: &PlayableState) -> u64 {
    st.units.iter().map(|u| u.id.get()).max().unwrap_or(0) + 1
}

fn dodaj_jednostke(st: &mut PlayableState, owner: u64, pos: PositionDto, typ: &str) -> u64 {
    let id = id_nowej_jednostki(st);
    st.units.push(PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: pos,
        movement: 2u8.into(),
        movement_max: 2u8.into(),
        selected: false,
    });
    st.economy.units.insert(
        id,
        PlayableReplaceUnit {
            type_id: Some(typ.to_owned()),
            ..PlayableReplaceUnit::default()
        },
    );
    id
}

fn sasiedzi(p: PositionDto) -> Vec<PositionDto> {
    [(1, 0), (0, 1), (-1, 1), (-1, 0), (0, -1), (1, -1)]
        .into_iter()
        .filter_map(|(dq, dr)| {
            Some(PositionDto::new(
                u16::try_from(i32::from(p.x()) + dq).ok()?,
                u16::try_from(i32::from(p.y()) + dr).ok()?,
            ))
        })
        .collect()
}

fn odleglosc(a: PositionDto, b: PositionDto) -> i32 {
    let (dq, dr) = (
        i32::from(a.x()) - i32::from(b.x()),
        i32::from(a.y()) - i32::from(b.y()),
    );
    (dq.abs() + dr.abs() + (dq + dr).abs()) / 2
}

/// Wolne, przechodnie heksy ladu wokol `p`, od najblizszych.
fn lad_wokol(st: &PlayableState, p: PositionDto) -> Vec<PositionDto> {
    let mut out: Vec<PositionDto> = st
        .map
        .tiles
        .iter()
        .filter(|t| t.passable && t.terrain != PlayableTerrain::Water)
        .map(|t| t.position)
        .filter(|&q| st.cities.iter().all(|c| c.position != q))
        .filter(|&q| st.units.iter().all(|u| u.position != q))
        .collect();
    out.sort_by_key(|&q| (odleglosc(p, q), q.y(), q.x()));
    out
}

/// Rozkaz `MoveUnit` jak klient: zaznaczenie, ruch, ramka (`refreshFog` po ruchu).
fn rozkaz(b: &mut Most, unit_id: u64, cel: PositionDto) {
    wyslij(b, EngineCommand::SelectUnit { unit_id });
    wyslij(
        b,
        EngineCommand::MoveUnit {
            unit_id,
            destination: cel,
            attack_unit_id: None,
        },
    );
    ramka(b, FOTEL_1, &RenderUiParams::default());
}

/// `CreateSession` na mapie z generatora produkcyjnego.
fn nowa_gra() -> Most {
    let mut b = EngineBridge::new(CivEngineAdapter::default());
    wyslij(
        &mut b,
        EngineCommand::CreateSession {
            params: StartGameParams {
                seed: 11,
                map_size: "Mały".to_owned(),
                ..StartGameParams::default()
            },
        },
    );
    b
}

/// Gra z generatora: komendy (zalozenie miasta, spawn AI, ruchy, tury) + fakty, dla ktorych silnik nie ma
/// jeszcze komendy (ulepszenia, fort, cud, budynki, drugi fotel, start oblezenia), wpisane w publiczny stan
/// PRZED dalsza gra komendami.
fn scena() -> Scena {
    let mut b = nowa_gra();
    wyslij(&mut b, EngineCommand::FoundFirstCity { position: None });
    wyslij(&mut b, EngineCommand::AdvanceTurn);

    let mut st = stan(&b).clone();
    let stolica = st
        .cities
        .iter()
        .find(|c| c.owner_id == PlayerId::new(FOTEL_1))
        .expect("stolica fotela 1")
        .clone();
    let mut obce: Vec<PlayableCity> = st
        .cities
        .iter()
        .filter(|c| c.owner_id != PlayerId::new(FOTEL_1))
        .cloned()
        .collect();
    obce.sort_by_key(|c| odleglosc(stolica.position, c.position));
    let oblegane = obce.first().expect("miasto obce").clone();
    let miasto_2 = obce
        .iter()
        .rev()
        .find(|c| c.owner_id != oblegane.owner_id)
        .expect("miasto drugiego fotela")
        .clone();
    let fotel_2 = miasto_2.owner_id.get();

    // Drugi fotel ludzki: istniejacy wlasciciel z miastem (jak hook weba `seedSecondSeat`, main.ts:29702).
    st.players
        .iter_mut()
        .find(|p| p.id == miasto_2.owner_id)
        .expect("gracz fotela 2")
        .is_human = true;

    // Wojna i oblezenie z garnizonem (glod garnizonu zmienia HP w `AdvanceTurn`).
    st.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(FOTEL_1), oblegane.owner_id),
        Relation::new(50.0, 50.0, RelationStatus::War),
    );
    st.oblegane.insert(oblegane.id);
    st.siege_machines_ready.insert(
        oblegane.id,
        vec![
            PlayableSiegeMachineKind::Wieza,
            PlayableSiegeMachineKind::Taran,
        ],
    );
    st.siege_city.insert(
        oblegane.id,
        PlayableCitySiege {
            oblegajacy_owner_id: Some(PlayerId::new(FOTEL_1)),
            siege_turn: 1,
            ..PlayableCitySiege::default()
        },
    );
    let oboz = sasiedzi(oblegane.position)
        .into_iter()
        .find(|&p| {
            st.map
                .tile(p)
                .is_some_and(|t| t.passable && t.terrain != PlayableTerrain::Water)
        })
        .expect("heks obozu");
    for typ in ["Wojownik", "Łucznik"] {
        let id = dodaj_jednostke(&mut st, FOTEL_1, oboz, typ);
        st.oblega_city_by_unit.insert(UnitId::new(id), oblegane.id);
        let r = st.economy.units.get_mut(&id).expect("wpis");
        // Ulamek bez skonczonego zapisu dwojkowego i awanse: HP, gwiazdki i odznaki musza wrocic dokladnie.
        r.hp = Some(10.0 / 3.0);
        r.battles_survived = Some(2.0);
        r.parametry_bonus_proc = Some(0.25);
    }
    for _ in 0..2 {
        dodaj_jednostke(
            &mut st,
            oblegane.owner_id.get(),
            oblegane.position,
            "Wojownik",
        );
    }

    // Miasta: obwarowania, ludnosc (zasieg terytorium), fort.
    st.stores
        .buildings_by_city
        .insert(stolica.id.get(), vec!["palisada".to_owned()]);
    st.stores
        .buildings_by_city
        .insert(miasto_2.id.get(), vec!["mury".to_owned()]);
    st.stores
        .buildings_by_city
        .insert(oblegane.id.get(), vec!["palisada".to_owned()]);
    st.cities
        .iter_mut()
        .find(|c| c.id == stolica.id)
        .expect("stolica")
        .population = 4;
    let wolne = lad_wokol(&st, stolica.position);
    let fort = *wolne
        .iter()
        .find(|p| odleglosc(**p, stolica.position) >= 6)
        .expect("heks fortu");
    st.forts.push(PlayableFort {
        q: i32::from(fort.x()),
        r: i32::from(fort.y()),
        owner_id: PlayerId::new(FOTEL_1),
        kind: PlayableFortKind::Posterunek,
        contested_useless: None,
        built_at_turn: Some(2),
        seq: Some(1),
    });

    // Ulepszenia: droga na dwoch sasiadach (maska drogi), farma, tarasy, posterunek.
    let droga_a = wolne[0];
    let droga_b = *wolne
        .iter()
        .find(|p| odleglosc(**p, droga_a) == 1)
        .expect("sasiad drogi");
    let reszta: Vec<PositionDto> = wolne
        .iter()
        .copied()
        .filter(|p| ![droga_a, droga_b, fort].contains(p))
        .take(2)
        .collect();
    for (pos, pole, warstwy) in [
        (droga_a, None, vec!["droga"]),
        (droga_b, Some("farma"), vec!["farma", "droga"]),
        (reszta[0], None, vec!["tarasy"]),
        (reszta[1], Some("farma"), vec!["farma"]),
        (fort, None, vec!["posterunek"]),
    ] {
        st.map.improvements.push(PlayableHexImprovement {
            position: pos,
            ulepszenie: pole.map(str::to_owned),
            ulepszenia: Some(warstwy.into_iter().map(str::to_owned).collect()),
        });
    }

    // Mapa zmieniona w grze (wyciety las, wyrownane wzgorze, zlupiona wioska): zapis musi niesc mape,
    // a nie odtwarzac jej z ziarna.
    for teren in [PlayableTerrain::Forest, PlayableTerrain::Hills] {
        st.map
            .tiles
            .iter_mut()
            .find(|t| t.terrain == teren)
            .expect("teren do zmiany")
            .terrain = PlayableTerrain::Plains;
    }
    let wioska = st
        .map
        .features
        .hexes
        .iter_mut()
        .find(|h| h.village)
        .expect("wioska");
    wioska.village = false;
    wioska.village_population = 0;

    // Cuda: `wielka_stela` + `piramidy` (dwoch wlascicieli, kolejnosc nie-alfabetyczna).
    for (id, pos, owner) in [
        ("wielka_stela", wolne[7], FOTEL_1),
        ("piramidy", wolne[5], fotel_2),
    ] {
        st.placed_world_wonders.push(PlayablePlacedWonder {
            wonder_id: id.to_owned(),
            q: i32::from(pos.x()),
            r: i32::from(pos.y()),
            owner_id: PlayerId::new(owner),
        });
    }

    let wolna_1 = dodaj_jednostke(&mut st, FOTEL_1, wolne[3], "Wojownik");

    // Fotel 2: zwiadowca daleko od miasta z planem marszu (`MoveUnit` obsluguje tylko fotel glowny).
    let pola_2 = lad_wokol(&st, miasto_2.position);
    let daleko = *pola_2
        .iter()
        .find(|p| odleglosc(**p, miasto_2.position) >= 9)
        .expect("heks zwiadowcy");
    let marsz_2 = dodaj_jednostke(&mut st, fotel_2, daleko, "Wojownik");
    st.planned_marches.push(PlayablePlannedMarch {
        unit_id: UnitId::new(marsz_2),
        dest_q: i32::from(pola_2[8].x()),
        dest_r: i32::from(pola_2[8].y()),
        attack_unit_id: None,
        general_target_id: None,
    });

    // Dalej gra na tym stanie.
    zmien_stan(&mut b, |s| *s = st);
    ramka(&mut b, FOTEL_1, &RenderUiParams::default());
    ramka(&mut b, fotel_2, &RenderUiParams::default());
    // Zwiadowca fotela 2 odchodzi: okolica `daleko` zostaje odkryta, ale niewidoczna.
    zmien_stan(&mut b, |s| {
        s.units
            .iter_mut()
            .find(|u| u.id.get() == marsz_2)
            .expect("zwiadowca")
            .position = pola_2[0];
    });
    let marsz_1 = stan(&b)
        .units
        .iter()
        .find(|u| u.owner_id == PlayerId::new(FOTEL_1) && u.position != oboz)
        .expect("jednostka startowa")
        .id
        .get();
    // Tam i z powrotem: zostaja heksy odkryte, ale juz niewidoczne.
    for krok in 0..3 {
        let p = stan(&b)
            .units
            .iter()
            .find(|u| u.id.get() == marsz_1)
            .expect("jednostka")
            .position;
        let cel = najdalszy_w_zasiegu(&mut b, marsz_1, if krok < 2 { stolica.position } else { p });
        rozkaz(&mut b, marsz_1, cel);
        wyslij(&mut b, EngineCommand::AdvanceTurn);
        ramka(&mut b, FOTEL_1, &RenderUiParams::default());
        ramka(&mut b, fotel_2, &RenderUiParams::default());
    }
    marsz_wieloturowy(&mut b, marsz_1);
    start_forest_clearing(&mut b, stolica.position);
    ramka(&mut b, FOTEL_1, &RenderUiParams::default());
    ramka(&mut b, fotel_2, &RenderUiParams::default());
    Scena {
        b,
        fotel_2,
        marsz_1,
        wolna_1,
        marsz_2,
    }
}

/// A forest clearing in progress next to the capital (`hexState[].forestClearing`), started by the command
/// after the last turn, so that the save has to carry it.
fn start_forest_clearing(b: &mut Most, capital: PositionDto) {
    let st = stan(b);
    let at = lad_wokol(st, capital)
        .into_iter()
        .find(|&p| {
            odleglosc(p, capital) == 1
                && !st.map.improvements.iter().any(|i| i.position == p)
                && !st.units.iter().any(|u| u.position == p)
        })
        .expect("free hex next to the capital");
    zmien_stan(b, |s| {
        s.map
            .tiles
            .iter_mut()
            .find(|t| t.position == at)
            .expect("hex on the map")
            .terrain = PlayableTerrain::Forest;
        s.economy.praca_pool_by_owner.insert(FOTEL_1, 1000.0);
    });
    wyslij(
        b,
        EngineCommand::BuildImprovement {
            key: "wyrab".to_owned(),
            q: i32::from(at.x()),
            r: i32::from(at.y()),
        },
    );
}

/// Heks z `overlays.reachable` najdalszy od `od`.
fn najdalszy_w_zasiegu(b: &mut Most, unit_id: u64, od: PositionDto) -> PositionDto {
    wyslij(b, EngineCommand::SelectUnit { unit_id });
    let f = ramka(b, FOTEL_1, &zaznaczenie(unit_id));
    f.overlays
        .reachable
        .iter()
        .map(|h| {
            PositionDto::new(
                u16::try_from(h.q).expect("q"),
                u16::try_from(h.r).expect("r"),
            )
        })
        .max_by_key(|p| (odleglosc(od, *p), p.y(), p.x()))
        .expect("zasieg ruchu niepusty")
}

/// Rozkaz do heksu na kilka tur: pierwszy odcinek wykonany, reszta zostaje planem marszu.
fn marsz_wieloturowy(b: &mut Most, unit_id: u64) {
    let p = stan(b)
        .units
        .iter()
        .find(|u| u.id.get() == unit_id)
        .expect("jednostka")
        .position;
    let cele: Vec<PositionDto> = lad_wokol(stan(b), p)
        .into_iter()
        .filter(|q| (6..=9).contains(&odleglosc(p, *q)))
        .collect();
    for cel in cele {
        wyslij(b, EngineCommand::SelectUnit { unit_id });
        // Odrzucony rozkaz (cel nieosiagalny) = probuj nastepny cel.
        let _ = b.handle(BridgeRequest::new(
            "plan",
            EngineCommand::MoveUnit {
                unit_id,
                destination: cel,
                attack_unit_id: None,
            },
        ));
        if stan(b)
            .planned_marches
            .iter()
            .any(|m| m.unit_id == UnitId::new(unit_id))
        {
            return;
        }
    }
    panic!("zaden cel nie zostawil planu marszu");
}

fn zaznaczenie(unit_id: u64) -> RenderUiParams {
    RenderUiParams {
        selected_unit_id: Some(unit_id),
        ..RenderUiParams::default()
    }
}

/// Stany UI okna, dla ktorych pytamy o ramke fotela. UI trzyma klient, nie zapis (web `selectedId = null`,
/// main.ts:47328): po wczytaniu podajemy te same parametry, wiec porownujemy sam silnik.
fn stany_ui(s: &Scena, seat: u64) -> Vec<(&'static str, RenderUiParams)> {
    let jednostka = if seat == FOTEL_1 {
        s.marsz_1
    } else {
        s.marsz_2
    };
    let kursor = lad_wokol(
        stan(&s.b),
        stan(&s.b)
            .units
            .iter()
            .find(|u| u.id.get() == s.wolna_1)
            .expect("jednostka")
            .position,
    )[10];
    vec![
        ("bez zaznaczenia", RenderUiParams::default()),
        ("jednostka z marszem", zaznaczenie(jednostka)),
        (
            "jednostka z ruchem i kursor",
            RenderUiParams {
                hover: Some(kursor),
                ..zaznaczenie(s.wolna_1)
            },
        ),
        (
            "zakladanie miasta",
            RenderUiParams {
                found_city_mode: true,
                ..RenderUiParams::default()
            },
        ),
        (
            "ulepszenie",
            RenderUiParams {
                build_mode_open: true,
                active_improvement_key: Some("droga".to_owned()),
                ..RenderUiParams::default()
            },
        ),
    ]
}

type Zdjecie = (MapViewDto, BTreeMap<(u64, &'static str), RenderLayersDto>);

fn zdjecie(b: &mut Most, ui: &BTreeMap<u64, Vec<(&'static str, RenderUiParams)>>) -> Zdjecie {
    let mut ramki = BTreeMap::new();
    for (&seat, stany) in ui {
        for (nazwa, params) in stany {
            ramki.insert((seat, *nazwa), ramka(b, seat, params));
        }
    }
    (mapa(b), ramki)
}

/// Roznice wszystkich ramek danego fotela (suma po stanach UI).
fn roznice_fotela(a: &Zdjecie, b: &Zdjecie, seat: u64) -> BTreeMap<String, String> {
    let mut out = BTreeMap::new();
    for (klucz, x) in a.1.iter().filter(|(k, _)| k.0 == seat) {
        roznice(&json_dto(x), &json_dto(&b.1[klucz]), "", &mut out);
    }
    out
}

fn sprawdz_ze_jest_co_zgubic(s: &Scena, przed: &Zdjecie) {
    for (pole, pelne) in pola_mapy(&przed.0) {
        assert!(
            pelne,
            "GetRenderMap: pole {pole} puste, porownanie bez wartosci"
        );
    }
    let bez_pokrycia: BTreeSet<&str> = LISCIE_BEZ_POKRYCIA.iter().map(|(p, _)| *p).collect();
    let mut zywe = BTreeMap::new();
    for ((seat, ui), f) in &przed.1 {
        for (pole, pelne) in pola_ramki(f) {
            assert!(
                pelne || bez_pokrycia.contains(pole),
                "fotel {seat}, {ui}: pole {pole} puste, porownanie bez wartosci"
            );
        }
        liscie(&json_dto(f), "", &mut zywe);
        // Mgla: sa heksy odkryte, ale niewidoczne - te po wczytaniu moga pochodzic tylko z zapisu.
        let kody = json_dto(&f.fog);
        let ile = |kod: u64| {
            kody["state"]
                .as_array()
                .expect("mgla")
                .iter()
                .filter(|v| v.as_u64() == Some(kod))
                .count()
        };
        assert!(
            ile(0) > 0 && ile(1) > 0 && ile(2) > 0,
            "fotel {seat}: mgla {} / {} / {}",
            ile(0),
            ile(1),
            ile(2)
        );
    }
    let martwe: Vec<&String> = zywe
        .iter()
        .filter(|(p, zywy)| !**zywy && !bez_pokrycia.contains(p.as_str()))
        .map(|(p, _)| p)
        .collect();
    assert!(
        martwe.is_empty(),
        "liscie ramki bez pokrycia (uzupelnij scenariusz albo dopisz powod do LISCIE_BEZ_POKRYCIA): {martwe:#?}"
    );
    let nieaktualne = nieaktualne_wpisy(LISCIE_BEZ_POKRYCIA, &zywe);
    assert!(
        nieaktualne.is_empty(),
        "usun nieaktualne wpisy z LISCIE_BEZ_POKRYCIA: {nieaktualne:#?}"
    );
    for seat in [FOTEL_1, s.fotel_2] {
        assert!(
            przed.1[&(seat, "jednostka z marszem")]
                .overlays
                .path_route
                .is_some(),
            "fotel {seat}: trasa zaplanowanego marszu"
        );
    }
}

fn ui_foteli(s: &Scena) -> BTreeMap<u64, Vec<(&'static str, RenderUiParams)>> {
    [FOTEL_1, s.fotel_2]
        .into_iter()
        .map(|seat| (seat, stany_ui(s, seat)))
        .collect()
}

// ---------------------------------------------------------------------------------------------
// Testy
// ---------------------------------------------------------------------------------------------

/// Kryteria 2, 3 i 4: zapis -> wczytanie w innej sesji -> ta sama mapa i ramki obu foteli; drugi zapis
/// i drugie wczytanie niczego juz nie zmieniaja.
#[test]
fn okno_3d_po_wczytaniu_dostaje_to_samo_co_przed_zapisem() {
    let mut s = scena();
    let ui = ui_foteli(&s);
    let przed = zdjecie(&mut s.b, &ui);
    sprawdz_ze_jest_co_zgubic(&s, &przed);
    let zapis_1 = zapisz(&mut s.b);

    let mut wczytana = wczytaj_w_nowej_sesji(&zapis_1);
    let po = zdjecie(&mut wczytana, &ui);
    let mut mapy = BTreeMap::new();
    roznice(&json_dto(&przed.0), &json_dto(&po.0), "", &mut mapy);
    sprawdz_wyjatki("GetRenderMap", &mapy, &[]);
    for (seat, lista) in [(FOTEL_1, WYJATKI_FOTEL_1), (s.fotel_2, WYJATKI_FOTEL_2)] {
        let r = roznice_fotela(&przed, &po, seat);
        sprawdz_wyjatki(&format!("GetRenderFrame fotel {seat}"), &r, lista);
    }

    // Zapis nie zmienia zywej sesji.
    let zywa = zdjecie(&mut s.b, &ui);
    assert!(zywa == przed, "SaveGame zmienil obraz zywej sesji");

    // Kryterium 4: zapis wczytanej sesji rozni sie od pierwszego tylko planem marszu fotela 2 (wyjatek),
    // a kolejny obieg jest punktem stalym bajt w bajt.
    let zapis_2 = zapisz(&mut wczytana);
    let wartosc = |t: &str| serde_json::from_str::<Value>(t).expect("json zapisu");
    let mut z = BTreeMap::new();
    roznice(&wartosc(&zapis_1), &wartosc(&zapis_2), "", &mut z);
    assert!(
        z.keys()
            .all(|p| pod_polem(p, "plannedMarches") || pod_polem(p, "autoMarch")),
        "drugi zapis: {z:#?}"
    );
    let mut drugi = wczytaj_w_nowej_sesji(&zapis_2);
    let po_2 = zdjecie(&mut drugi, &ui);
    assert!(po_2 == po, "drugie wczytanie zmienia obraz");
    assert_eq!(zapisz(&mut drugi), zapis_2, "trzeci zapis = drugi zapis");
}

/// Ramka bez podanego fotela = aktywny fotel (web `ME()`, zapis `activeHumanOwnerId` main.ts:37242, odczyt
/// main.ts:46379-46382).
#[test]
fn ramka_bez_fotela_po_wczytaniu_to_ten_sam_aktywny_fotel() {
    let mut s = scena();
    let mut zapis: Value = serde_json::from_str(&zapisz(&mut s.b)).expect("json");
    // Przelaczenie fotela nie ma komendy mostu; wartosc wpisana jak w zapisie weba.
    zapis["activeHumanOwnerId"] = json!(s.fotel_2);
    let mut a = wczytaj_w_nowej_sesji(&zapis.to_string());
    let widz = |b: &mut Most| {
        let d = wyslij(
            b,
            EngineCommand::GetRenderFrame {
                seat: None,
                ui: None,
            },
        );
        match d.response.result {
            BridgeResult::RenderFrame { frame } => frame.0,
            _ => panic!("RenderFrame"),
        }
    };
    let przed = widz(&mut a);
    assert_eq!(json_dto(&przed.viewer.owner_id), json!(s.fotel_2));
    let mut b = wczytaj_w_nowej_sesji(&zapisz(&mut a));
    assert!(widz(&mut b) == przed);
}

/// Przed pierwszym miastem gracz widzi krag startu (heks startu z planu sesji): wraca z zapisu.
#[test]
fn krag_startu_przed_pierwszym_miastem_wraca() {
    let mut b = nowa_gra();
    let ui = BTreeMap::from([(
        FOTEL_1,
        vec![("bez zaznaczenia", RenderUiParams::default())],
    )]);
    let przed = zdjecie(&mut b, &ui);
    let klucze = przed.1[&(FOTEL_1, "bez zaznaczenia")]
        .reveal
        .as_ref()
        .and_then(|r| r.river_reveal_keys.as_ref())
        .expect("krag startu");
    assert!(!klucze.is_empty());
    let po = zdjecie(&mut wczytaj_w_nowej_sesji(&zapisz(&mut b)), &ui);
    assert!(po == przed);
}

/// Wyjatek nazwany: fotel, ktory stracil ostatnie miasto, po wczytaniu znow "czeka na pierwsze miasto".
#[test]
fn wyjatek_fotel_bez_miast_dostaje_krag_startu_jak_web() {
    let mut s = scena();
    wyslij(&mut s.b, EngineCommand::ClearSelection);
    let nowy = PlayerId::new(s.fotel_2);
    let mut b = s.b;
    zmien_stan(&mut b, |st| {
        for c in &mut st.cities {
            if c.owner_id == PlayerId::new(FOTEL_1) {
                c.owner_id = nowy;
            }
        }
    });
    assert!(stan(&b).ever_owned_city(PlayerId::new(FOTEL_1)));
    let ui = RenderUiParams::default();
    let przed = ramka(&mut b, FOTEL_1, &ui);
    let mut po = wczytaj_w_nowej_sesji(&zapisz(&mut b));
    let mut r = BTreeMap::new();
    roznice(
        &json_dto(&przed),
        &json_dto(&ramka(&mut po, FOTEL_1, &ui)),
        "",
        &mut r,
    );
    sprawdz_wyjatki("fotel bez miast", &r, WYJATKI_BEZ_MIAST);
}

/// Wyjatek nazwany: stos ponad limit armii jest przy wczytaniu rozstawiany na sasiednie heksy.
#[test]
fn wyjatek_stos_ponad_limit_jest_rozstawiany_jak_web() {
    let mut s = scena();
    wyslij(&mut s.b, EngineCommand::ClearSelection);
    let mut b = s.b;
    let stolica = stan(&b)
        .cities
        .iter()
        .find(|c| c.owner_id == PlayerId::new(FOTEL_1))
        .expect("stolica")
        .position;
    let pole = lad_wokol(stan(&b), stolica)[0];
    zmien_stan(&mut b, |st| {
        for _ in 0..=ARMY_STACK_LIMIT {
            dodaj_jednostke(st, FOTEL_1, pole, "Wojownik");
        }
    });
    let ui = RenderUiParams::default();
    let przed = ramka(&mut b, FOTEL_1, &ui);
    let mut po = wczytaj_w_nowej_sesji(&zapisz(&mut b));
    let f = ramka(&mut po, FOTEL_1, &ui);
    assert_eq!(f.units.len(), przed.units.len(), "nikt nie ginie");
    let mut r = BTreeMap::new();
    roznice(&json_dto(&przed), &json_dto(&f), "", &mut r);
    sprawdz_wyjatki("stos ponad limit", &r, WYJATKI_STOS_PONAD_LIMIT);
}

/// Oblezenie doprowadzone do szturmu komendami: po bitwie (HP po walce, zuzyte machiny) ramka tez wraca.
#[test]
fn okno_3d_po_szturmie_wraca_z_zapisu() {
    let mut s = scena();
    let st = stan(&s.b);
    let miasto: CityId = *st.oblegane.iter().next().expect("oblezenie");
    let jednostka = st
        .oblega_city_by_unit
        .keys()
        .next()
        .expect("oblegajacy")
        .get();
    let hp_przed = json_dto(&st.economy.units);
    let ui = BTreeMap::from([(
        FOTEL_1,
        vec![("bez zaznaczenia", RenderUiParams::default())],
    )]);
    wyslij(
        &mut s.b,
        EngineCommand::StartSiegeStorm {
            city_id: miasto.get(),
            unit_id: jednostka,
        },
    );
    wyslij(&mut s.b, EngineCommand::SkipSiegeBattle);
    wyslij(&mut s.b, EngineCommand::FinishSiegeBattle);
    assert_ne!(
        json_dto(&stan(&s.b).economy.units),
        hp_przed,
        "bitwa zmienila jednostki"
    );
    let przed = zdjecie(&mut s.b, &ui);
    let mut po = wczytaj_w_nowej_sesji(&zapisz(&mut s.b));
    let po = zdjecie(&mut po, &ui);
    sprawdz_wyjatki("po szturmie", &roznice_fotela(&przed, &po, FOTEL_1), &[]);
}

/// Wyjatek nazwany, BRAK PORTU: ulamkowe HP wraca z bledem ostatniego bitu (niewidocznym na ekranie, ale to
/// nie jest "dokladnie to samo"). Roznica wieksza niz blad zaokraglenia czerwieni test.
#[test]
fn wyjatek_ulamek_hp_gubi_ostatni_bit_przy_odczycie_json() {
    let mut s = scena();
    let id = s.wolna_1;
    zmien_stan(&mut s.b, |st| {
        st.economy.units.get_mut(&id).expect("wpis").hp = Some(3.928_571_428_571_429_3);
    });
    let ui = RenderUiParams::default();
    let hp = |f: &RenderLayersDto| {
        f.units
            .iter()
            .find(|u| json_dto(&u.id) == json!(id))
            .expect("jednostka widoczna")
            .hp
    };
    let przed = ramka(&mut s.b, FOTEL_1, &ui);
    let po = ramka(&mut wczytaj_w_nowej_sesji(&zapisz(&mut s.b)), FOTEL_1, &ui);
    let mut r = BTreeMap::new();
    roznice(&json_dto(&przed), &json_dto(&po), "", &mut r);
    sprawdz_wyjatki("ulamek HP", &r, WYJATKI_OSTATNI_BIT);
    assert!(
        hp(&przed).to_bits().abs_diff(hp(&po).to_bits()) == 1,
        "HP {} -> {}",
        hp(&przed),
        hp(&po)
    );
}
