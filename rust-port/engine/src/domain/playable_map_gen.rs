//! R-CLAUDE-MAPGEN-PODLACZENIE-A-20261220: mapa sesji z przeniesionego generatora (`generate_map`).
//!
//! Web (pin `07d2fbd72`): start nowej gry z kreatora (`gra/src/main.ts:44941-44965`, `doStartGame`)
//! robi `rozmiar = rozmiarFromMenuLabel(_menuMapSize)` i `generujSwiatAsync(newSeed, rozmiar,
//! _menuTypSwiata, genOpts)` -> `generujSwiat` (`gra/src/map/generator.ts:837-851`) ->
//! `generateMap(w, h, seed, typ, genOpts)` z `[w, h] = ROZMIAR_DIMS[rozmiar]` (`generator.ts:786`;
//! dane `map-gen-params.json generator.rozmiar_dims`). Ten modul robi to samo dla `PlayableGame::new`:
//! wymiary = `menu_label_to_dims(map_size)`, typ swiata = `typSwiata`, seed = `params.seed`
//! (0 -> normalizacja `DEFAULT_SEED` w `StartGameParams::normalized`; `generate_map` robi to samo).
//!
//! Luki wzgledem webu (NIE zgadywane, opisane w raporcie):
//! - `PlayableTerrain` ma 4 warianty (Plains/Hills/Forest/Water); generator ma 8 terenow + las. Rzutowanie
//!   jest stratne (patrz [`playable_terrain_of`]), kontrakt DTO bez zmian;
//! - rzeki (`HexTile.river`), wioski, zloza, `startPositions` (`findBestPlayerStartHex`) nie sa w stanie
//!   sesji / nie sa przeniesione (`mapgen/starts.rs`, `villages.rs`, `deposits.rs` to puste szkielety);
//! - pozycja startowa stolicy to deterministyczny PLACEHOLDER ([`pick_start`]), nie reguly weba.

use crate::domain::map_generator::{generate_map, GeneratedMap, Terrain, WorldType};
use crate::domain::mapgen::params::menu_label_to_dims;
use crate::domain::mapgen::prims::HEX_DIRECTIONS;
use crate::domain::playable::{PlayableError, PlayableMap, PlayableTerrain, PlayableTile};
use crate::domain::PositionDto;

/// Wynik generacji mapy sesji: mapa + pozycje startowe (stolica gracza i pierwsza jednostka).
#[derive(Debug, Clone)]
pub struct SessionMapPlan {
    pub map: PlayableMap,
    pub capital: PositionDto,
    pub unit: PositionDto,
}

/// Web `menuLabelToDims(label)` (`generator.ts:823`): wymiary `(szerokosc, wysokosc)` siatki hex.
pub fn session_map_dimensions(map_size: &str) -> (u16, u16) {
    let (w, h) = menu_label_to_dims(map_size);
    (
        u16::try_from(w).unwrap_or(u16::MAX),
        u16::try_from(h).unwrap_or(u16::MAX),
    )
}

/// `typSwiata` (klucz DTO) -> `WorldType`. Nieznany klucz = domyslny typ weba (`kontynenty`, parametr
/// domyslny `generujSwiat(..., typ = 'kontynenty')`).
pub fn world_type_of(world_type_id: &str) -> WorldType {
    match world_type_id.trim().to_lowercase().as_str() {
        "pangea" => WorldType::Pangea,
        "wyspy" => WorldType::Islands,
        "ziemia" => WorldType::Earth,
        _ => WorldType::Continents,
    }
}

/// Rzutowanie terenu generatora na 4-wariantowy teren sesji (stratne, kontrakt DTO bez zmian):
/// - `Sea`/`ShallowSea` -> `Water`;
/// - ladowy heks z flaga lasu -> `Forest` (web: las = nakladka na teren bazowy, nie teren bazowy);
/// - `Hills` -> `Hills`; `Mountains` -> `Hills` (LUKA: sesja nie ma gor; najblizszy przejezdny teren);
/// - `Grassland`/`Plains`/`Desert`/`Polar` -> `Plains` (LUKA: sesja nie rozroznia tych terenow).
pub const fn playable_terrain_of(terrain: Terrain, forest: bool) -> PlayableTerrain {
    match terrain {
        Terrain::Sea | Terrain::ShallowSea => PlayableTerrain::Water,
        _ if forest => PlayableTerrain::Forest,
        Terrain::Hills | Terrain::Mountains => PlayableTerrain::Hills,
        Terrain::Grassland | Terrain::Plains | Terrain::Desert | Terrain::Polar => {
            PlayableTerrain::Plains
        }
    }
}

/// Mapa generatora -> mapa sesji (ta sama kolejnosc wierszowa `r`, potem `q`; `position = (q, r)`).
pub fn playable_map_from_generated(generated: &GeneratedMap) -> Result<PlayableMap, PlayableError> {
    let width = u16::try_from(generated.width).map_err(|_| too_big(generated))?;
    let height = u16::try_from(generated.height).map_err(|_| too_big(generated))?;
    let tiles = generated
        .tiles
        .iter()
        .map(|tile| {
            let terrain = playable_terrain_of(tile.terrain, tile.forest);
            let x = u16::try_from(tile.coord.q).map_err(|_| too_big(generated))?;
            let y = u16::try_from(tile.coord.r).map_err(|_| too_big(generated))?;
            Ok(PlayableTile {
                position: PositionDto::new(x, y),
                terrain,
                passable: terrain.is_passable(),
            })
        })
        .collect::<Result<Vec<_>, PlayableError>>()?;
    Ok(PlayableMap {
        width,
        height,
        tiles,
        improvements: Vec::new(),
    })
}

fn too_big(generated: &GeneratedMap) -> PlayableError {
    PlayableError::InvalidStartParams(format!(
        "mapa {}x{} przekracza zakres wspolrzednych sesji",
        generated.width, generated.height
    ))
}

/// Generuje mape sesji jak web: wymiary z rozmiaru menu, typ swiata, seed.
pub fn generate_session_map(
    map_size: &str,
    world_type_id: &str,
    seed: u32,
) -> Result<SessionMapPlan, PlayableError> {
    let (width, height) = session_map_dimensions(map_size);
    let generated = generate_map(
        u32::from(width),
        u32::from(height),
        seed,
        world_type_of(world_type_id),
    )
    .map_err(|e| PlayableError::InvalidStartParams(format!("generate_map: {e:?}")))?;
    let map = playable_map_from_generated(&generated)?;
    let (capital, unit) = pick_start(&map)?;
    Ok(SessionMapPlan { map, capital, unit })
}

/// (odleglosc od srodka, pole stolicy, pole jednostki) w `(q, r)`.
type StartCandidate = (i32, (i32, i32), (i32, i32));

fn axial_distance(a: (i32, i32), b: (i32, i32)) -> i32 {
    let dq = a.0 - b.0;
    let dr = a.1 - b.1;
    (dq.abs() + (dq + dr).abs() + dr.abs()) / 2
}

fn tile_at(map: &PlayableMap, q: i32, r: i32) -> Option<&PlayableTile> {
    if q < 0 || r < 0 || q >= i32::from(map.width) || r >= i32::from(map.height) {
        return None;
    }
    let index = usize::try_from(r).ok()? * usize::from(map.width) + usize::try_from(q).ok()?;
    map.tiles.get(index)
}

/// PLACEHOLDER pozycji startowej (web `findBestPlayerStartHex` / `startPositions` nie jest przeniesiony,
/// `mapgen/starts.rs` jest szkieletem): stolica = przejezdny heks ladowy NAJBLIZSZY srodka mapy
/// (remis: pierwszy w kolejnosci wierszowej), ktory ma przejezdnego sasiada; jednostka = pierwszy taki
/// sasiad wg `HEX_DIRECTIONS`. Deterministyczne, zalezne tylko od mapy.
fn pick_start(map: &PlayableMap) -> Result<(PositionDto, PositionDto), PlayableError> {
    let center = (i32::from(map.width) / 2, i32::from(map.height) / 2);
    let mut best: Option<StartCandidate> = None;
    for tile in &map.tiles {
        if !tile.passable {
            continue;
        }
        let here = (i32::from(tile.position.x()), i32::from(tile.position.y()));
        let distance = axial_distance(here, center);
        if best.is_some_and(|(d, _, _)| d <= distance) {
            continue;
        }
        let neighbor = HEX_DIRECTIONS.iter().find_map(|(dq, dr)| {
            let (nq, nr) = (here.0 + dq, here.1 + dr);
            tile_at(map, nq, nr)
                .filter(|n| n.passable)
                .map(|_| (nq, nr))
        });
        if let Some(neighbor) = neighbor {
            best = Some((distance, here, neighbor));
        }
    }
    let (_, capital, unit) = best.ok_or_else(|| {
        PlayableError::InvalidStartParams("wygenerowana mapa nie ma pola startowego".to_owned())
    })?;
    let to_dto = |(q, r): (i32, i32)| {
        PositionDto::new(
            u16::try_from(q).unwrap_or_default(),
            u16::try_from(r).unwrap_or_default(),
        )
    };
    Ok((to_dto(capital), to_dto(unit)))
}

// ---------------------------------------------------------------------------
// Fixture testowy (dawna mapa sesji sprzed podlaczenia generatora)
// ---------------------------------------------------------------------------

/// Wymiary fixture (dawna `map_dimensions`): Standardowy 8x5, Maly 6x4, Duzy 10x6, itd.
fn fixture_dimensions(map_size: &str) -> (u16, u16) {
    let normalized = map_size.to_lowercase();
    if normalized.contains("malenki")
        || normalized.contains("maleńki")
        || normalized.contains("tiny")
    {
        (5, 4)
    } else if normalized.contains("mały")
        || normalized.contains("maly")
        || normalized.contains("small")
    {
        (6, 4)
    } else if normalized.contains("duż")
        || normalized.contains("duz")
        || normalized.contains("large")
    {
        (10, 6)
    } else if normalized.contains("super") {
        (16, 10)
    } else if normalized.contains("ogrom") || normalized.contains("huge") {
        (12, 8)
    } else {
        (8, 5)
    }
}

/// Fixture testowy: STARA, reczna mapa sesji (LCG po seedzie, stala dolina rownin na `y == 1`, woda w
/// `(0,0)` i `(0,1)`), stolica `(1, 1)`, jednostka `(2, 1)`; wymiary jak dawna `map_dimensions`
/// (Standardowy 8x5). To NIE jest sciezka produkcyjna: sesje z kreatora buduje [`generate_session_map`].
/// Fixture istnieje po to, by testy ruchu / mgly / zapisu / barbarzyncow, ktore sprawdzaja logike na
/// malej, znanej siatce, dalej testowaly to samo zachowanie na jawnie zadanym stanie (a nie na losowym
/// fragmencie mapy generatora). Uzycie: `PlayableGame::new_with_fixture_map(params)` albo
/// `CivEngineAdapter::with_fixture_map()`.
pub fn fixture_session_map(map_size: &str, seed: u32) -> SessionMapPlan {
    const MOVE_TARGET_X: u16 = 3;
    let (width, height) = fixture_dimensions(map_size);
    let mut state = if seed == 0 { 42 } else { seed };
    let mut tiles = Vec::with_capacity(usize::from(width) * usize::from(height));
    for y in 0..height {
        for x in 0..width {
            state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            let terrain = if (x == 0 && y == 0) || (x == 0 && y == 1) {
                PlayableTerrain::Water
            } else if y == 1 && x <= MOVE_TARGET_X + 1 {
                PlayableTerrain::Plains
            } else {
                match state % 10 {
                    0 => PlayableTerrain::Water,
                    1..=2 => PlayableTerrain::Hills,
                    3..=4 => PlayableTerrain::Forest,
                    _ => PlayableTerrain::Plains,
                }
            };
            tiles.push(PlayableTile {
                position: PositionDto::new(x, y),
                terrain,
                passable: terrain.is_passable(),
            });
        }
    }
    SessionMapPlan {
        map: PlayableMap {
            width,
            height,
            tiles,
            improvements: Vec::new(),
        },
        capital: PositionDto::new(1, 1),
        unit: PositionDto::new(2, 1),
    }
}
