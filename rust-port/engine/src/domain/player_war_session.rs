//! R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: stan sesji dla komendy `declare_war` (web
//! `playerDeclareWarOnOwner`, pin `07d2fbd72`, `gra/src/main.ts:13152-13186`).
//!
//! Zawiera trzy rzeczy, ktore sa wspolne dla kroku mostu i dla zapisu:
//! - odmowy (`PlayerWarRefusal`) z kodem maszynowym, ktory most przenosi do `BridgeError::refusal`,
//! - trwale kontakty gracza (web `diplomaticallyDiscoveredOwnersByHuman`, `main.ts:10024`, zapis `:37311`):
//!   sejw w ksztalcie webu `[[humanOwnerId, [ownerId, ...]], ...]` pod kluczem `diplomaticallyDiscoveredOwners`
//!   w `war.opaque`; odczyt dla fotela czlowieka (brak klucza = pusty zbior, jak web `?? []`),
//! - liczenie kontaktow z widzenia (web `computeDiplomaticContacts`, `gra/src/game/diplomacy-layers.ts:253`):
//!   wlasciciele miast i jednostek na widocznych heksach, z pominieciem fotela `HUMAN_PLAYER_ID` (web
//!   `playerOwnerId = 0`) i barbarzyncow (w `PlayableState` ich nie ma, wiec filtr jest pusty; zob. raport).
//! - wyeliminowani: web `updateDiplomaticDiscovery` (`main.ts:22531`) nie dodaje wyeliminowanych, a `eliminateOwner`
//!   (`main.ts:35396-35398`) usuwa ich z trwalych kontaktow. Port: `forget_discovered_owner` (wolane z
//!   `eliminacja::eliminate_owner`) i pominiecie `eliminatedOwners` w `refresh_discovered`. Wlasciciel wyeliminowany
//!   zostaje w `state.players` (jak w webie, gdzie nie jest kasowany z listy graczy), ale nie wraca do kontaktow.
//!
//! Kolejnosc krokow samego wypowiedzenia jest w `PlayableGame::declare_war` (`playable.rs`), a skladowe
//! kroki (a)-(d) w `diplomacy_player_war.rs`.

use std::collections::BTreeSet;
use std::fmt;

use serde_json::{Map, Value};

use crate::domain::dto_bridge::fog_inputs_of;
use crate::domain::eliminacja::read_eliminated;
use crate::domain::playable::{PlayableFogSession, PlayableState};
use crate::domain::playable_movement::{klucz_of, ruch_mapa_from_state};
use crate::domain::terrain::visibility::fog_view::current_visible;
use crate::domain::PlayerId;

/// Klucz `war.opaque` z kontaktami (klucz web `diplomaticallyDiscoveredOwners`).
pub const KEY_DISCOVERED_OWNERS: &str = "diplomaticallyDiscoveredOwners";

/// Odmowa wypowiedzenia wojny z przyczyna, ktora ma wlasny kod maszynowy w odpowiedzi mostu.
/// Kazda odmowa konczy sie przed jakakolwiek zmiana stanu (web: `return false` przed `chargeWarDeclarationCredibility`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PlayerWarRefusal {
    /// Web `isPeaceLockedBetween(ME, owner)` (`main.ts:13153-13156`): "Traktat pokoju - nie mozesz wypowiedziec wojny".
    PeaceLocked,
    /// Web `playerDiplomacyActionAllowed(diplomacyLayerForOwner(...), 'war')` = `pre_contact` (`main.ts:13158-13165`):
    /// wlasciciel nie jest w `diplomaticallyDiscoveredOwners` gracza.
    NoContact,
}

/// Blad komendy `declare_war`: odmowa (stan bez zmian) albo odrzucenie przez silnik (argumenty spoza webu).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PlayerWarError {
    Refused(PlayerWarRefusal),
    Rejected(String),
}

impl fmt::Display for PlayerWarError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Refused(PlayerWarRefusal::PeaceLocked) => {
                f.write_str("declare_war: traktat pokoju blokuje wypowiedzenie wojny (web isPeaceLockedBetween)")
            }
            Self::Refused(PlayerWarRefusal::NoContact) => {
                f.write_str("declare_war: brak kontaktu dyplomatycznego z tym wlascicielem (web pre_contact)")
            }
            Self::Rejected(message) => write!(f, "declare_war: {message}"),
        }
    }
}

impl std::error::Error for PlayerWarError {}

/// Kontakty fotela `human` z sejwu. Brak klucza = pusty zbior. Zly ksztalt = blad (bez cichego zera).
pub fn read_discovered(opaque: &Map<String, Value>, human: i64) -> Result<BTreeSet<i64>, String> {
    let rows = match opaque.get(KEY_DISCOVERED_OWNERS) {
        None => return Ok(BTreeSet::new()),
        Some(Value::Array(rows)) => rows,
        Some(_) => return Err(format!("{KEY_DISCOVERED_OWNERS}: oczekiwano tablicy")),
    };
    let mut out = BTreeSet::new();
    for row in rows {
        let pair = row
            .as_array()
            .filter(|p| p.len() == 2)
            .ok_or_else(|| format!("{KEY_DISCOVERED_OWNERS}: wpis nie jest [humanId, ownerIds]"))?;
        let owner_of_human = pair[0]
            .as_i64()
            .ok_or_else(|| format!("{KEY_DISCOVERED_OWNERS}: humanId nie jest liczba"))?;
        if owner_of_human != human {
            continue;
        }
        let ids = pair[1]
            .as_array()
            .ok_or_else(|| format!("{KEY_DISCOVERED_OWNERS}: ownerIds nie jest tablica"))?;
        for id in ids {
            out.insert(
                id.as_i64()
                    .ok_or_else(|| format!("{KEY_DISCOVERED_OWNERS}: ownerId nie jest liczba"))?,
            );
        }
    }
    Ok(out)
}

/// Usuwa wlasciciela `owner` z trwalych kontaktow KAZDEGO fotela (web `diplomaticallyDiscoveredOwnersByHuman`
/// `.delete(ownerId)` po wszystkich wartosciach Mapy, `main.ts:35396-35398`). Wpisy fotelow zostaja (jak web: Set
/// pusty). Zwraca liczbe usunietych kontaktow. Zly ksztalt sejwu = blad przed jakakolwiek zmiana.
pub fn forget_discovered_owner(
    opaque: &mut Map<String, Value>,
    owner: i64,
) -> Result<usize, String> {
    let rows = match opaque.get(KEY_DISCOVERED_OWNERS) {
        None => return Ok(0),
        Some(Value::Array(rows)) => rows.clone(),
        Some(_) => return Err(format!("{KEY_DISCOVERED_OWNERS}: oczekiwano tablicy")),
    };
    let mut removed = 0;
    let mut out = Vec::with_capacity(rows.len());
    for row in &rows {
        let pair = row
            .as_array()
            .filter(|p| p.len() == 2)
            .ok_or_else(|| format!("{KEY_DISCOVERED_OWNERS}: wpis nie jest [humanId, ownerIds]"))?;
        let ids = pair[1]
            .as_array()
            .ok_or_else(|| format!("{KEY_DISCOVERED_OWNERS}: ownerIds nie jest tablica"))?;
        let kept: Vec<Value> = ids
            .iter()
            .filter(|id| {
                let is_owner = id.as_i64() == Some(owner);
                removed += usize::from(is_owner);
                !is_owner
            })
            .cloned()
            .collect();
        out.push(Value::Array(vec![pair[0].clone(), Value::Array(kept)]));
    }
    if removed > 0 {
        opaque.insert(KEY_DISCOVERED_OWNERS.to_owned(), Value::Array(out));
    }
    Ok(removed)
}

/// Trwale dopisanie kontaktow do wpisu fotela `human` (suma zbiorow; web `Set.add`). Pozostale wpisy zachowane
/// w kolejnosci. Zwraca `true`, gdy zmienila sie zawartosc sejwu.
pub fn merge_discovered(
    opaque: &mut Map<String, Value>,
    human: i64,
    owners: &BTreeSet<i64>,
) -> Result<bool, String> {
    let mut known = read_discovered(opaque, human)?;
    let before = known.len();
    known.extend(owners.iter().copied());
    if known.len() == before {
        return Ok(false);
    }
    let mut rows: Vec<Value> = match opaque.get(KEY_DISCOVERED_OWNERS) {
        Some(Value::Array(rows)) => rows.clone(),
        _ => Vec::new(),
    };
    let fotel_ids: Vec<Value> = known.iter().map(|&id| Value::from(id)).collect();
    let mut replaced = false;
    for row in rows.iter_mut() {
        if row.get(0).and_then(Value::as_i64) == Some(human) {
            *row = Value::Array(vec![Value::from(human), Value::Array(fotel_ids.clone())]);
            replaced = true;
        }
    }
    if !replaced {
        rows.push(Value::Array(vec![
            Value::from(human),
            Value::Array(fotel_ids),
        ]));
    }
    opaque.insert(KEY_DISCOVERED_OWNERS.to_owned(), Value::Array(rows));
    Ok(true)
}

/// Web `computeDiplomaticContacts(visible, cities, units)` dla fotela `seat` (`playerOwnerId = seat`,
/// `gra/src/game/diplomacy-layers.ts:253-266`): wlasciciele miast i jednostek stojacych na widocznych heksach
/// tego fotela. Widocznosc = web `currentVisible()` (`fog_view::current_visible`) z zasiegiem `seat`.
/// Wlasciciel `seat` jest pomijany; barbarzyncow `PlayableState` nie niesie. Wyeliminowani sa odfiltrowywani
/// w [`refresh_discovered`] (web `if (!eliminatedOwners.has(oid))`, `main.ts:22531`).
pub fn contacts_from_visibility(
    state: &PlayableState,
    fog: &PlayableFogSession,
    seat: PlayerId,
) -> BTreeSet<i64> {
    let map = ruch_mapa_from_state(state);
    let visible = current_visible(state, &map, &fog_inputs_of(fog, seat));
    let mut out = BTreeSet::new();
    for city in &state.cities {
        if city.owner_id != seat && visible.contains(&klucz_of(city.position)) {
            out.insert(city.owner_id.get() as i64);
        }
    }
    for unit in &state.units {
        if unit.owner_id != seat && visible.contains(&klucz_of(unit.position)) {
            out.insert(unit.owner_id.get() as i64);
        }
    }
    out
}

/// Odswiezenie trwalych kontaktow KAZDEGO ludzkiego fotela (web `updateDiplomaticDiscovery(visible)`,
/// `main.ts:22528-22533`, wolane z `refreshFog`; per fotel jak `diplomaticallyDiscoveredOwnersByHuman`,
/// `main.ts:10024`). Zwraca `true`, gdy doszedl nowy kontakt dla dowolnego fotela.
pub fn refresh_discovered(
    state: &mut PlayableState,
    fog: &PlayableFogSession,
) -> Result<bool, String> {
    let seats: Vec<PlayerId> = state
        .players
        .iter()
        .filter(|p| p.is_human)
        .map(|p| p.id)
        .collect();
    let eliminated = read_eliminated(&state.war.opaque)?;
    let mut changed = false;
    for seat in seats {
        let mut seen = contacts_from_visibility(state, fog, seat);
        seen.retain(|owner| !eliminated.contains(owner));
        changed |= merge_discovered(&mut state.war.opaque, seat.get() as i64, &seen)?;
    }
    Ok(changed)
}
