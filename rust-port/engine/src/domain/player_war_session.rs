//! D6-52: session state for the command `declare_war` (web
//! `playerDeclareWarOnOwner`, pin `07d2fbd72`, `gra/src/main.ts:13152-13186`).
//!
//! Zawiera trzy rzeczy, ktore sa wspolne dla kroku mostu i dla zapisu:
//! - odmowy (`PlayerWarRefusal`) z kodem maszynowym, ktory most przenosi do `BridgeError::refusal`,
//! - persistent player contacts, TWO sets per seat (web, pin `07d2fbd72`). The first is
//!   `diplomaticallyDiscoveredOwners`: odkryci w polu widzenia (`diplomaticallyDiscoveredOwnersByHuman`,
//!   `main.ts:10024`, zapis `:37307`, `updateDiplomaticDiscovery` `:22528`). Drugi to
//!   `diplomaticContactEstablished`: formalny kontakt (`diplomaticContactEstablishedByHuman`, `main.ts:10018`,
//!   zapis `:37311`, `establishDiplomaticContact` `:22557`). To on decyduje o handlu i stole (`tradeContactBetween`,
//!   `main.ts:10049`); no entry = no contact. Save in the web shape `[[humanWebId, [ownerWebId, ...]], ...]`;
//!   read for the human seat (no key = empty set, as web `?? []`). Numbering: in memory the port counts ids
//!   Rust (player = 1); conversion to web (player = 0) happens ONLY in this module, via `web_owner_id` /
//!   `rust_owner_id`.
//! - liczenie kontaktow z widzenia (web `computeDiplomaticContacts`, `gra/src/game/diplomacy-layers.ts:253`):
//!   owners of cities and units on visible hexes, skipping the seat `HUMAN_PLAYER_ID` (web
//!   `playerOwnerId = 0`) and barbarians (`PlayableState` has none, so the filter is empty; see the report).
//!   Liczy sie BIEZACE pole widzenia; wpis jest trwaly (web `Set.add`).
//! - eliminated owners: web `updateDiplomaticDiscovery` (`main.ts:22531`) does not add eliminated owners, and `eliminateOwner`
//!   (`main.ts:35396-35398`) usuwa ich z OBU trwalych zbiorow wszystkich foteli. Port: [`forget_discovered_owner`]
//!   (wolane z `eliminacja::eliminate_owner`). Wlasciciel zostaje w `state.players` (jak w webie).
//!
//! Tryb odswiezenia: [`refresh_discovered`] z `tracked = true` odpowiada `refreshFog` po `checkNewDiplomaticContacts`
//! (`main.ts:22597-22609`): nowo odkryci dostaja formalny kontakt. `tracked = false` odpowiada odswiezeniu PRZED
//! migawka `initDiplomaticContactSnapshot` (nowa gra `main.ts:11008-11009`, wczytanie `:46152-46153`): odkrycie bez
//! formalnego kontaktu.
//!
//! The order of the declaration steps is in `PlayableGame::declare_war` (`playable.rs`), and the components
//! kroki (a)-(d) w `diplomacy_player_war.rs`.

use std::collections::BTreeSet;
use std::fmt;

use serde_json::{Map, Value};

use crate::domain::dto_bridge::fog_inputs_of;
use crate::domain::eliminacja::read_eliminated;
use crate::domain::playable::{PlayableFogSession, PlayableState};
use crate::domain::playable_movement::{klucz_of, ruch_mapa_from_state};
use crate::domain::terrain::visibility::fog_view::current_visible;
use crate::domain::turn_war_inputs::{rust_owner_id, web_owner_id};
use crate::domain::PlayerId;

/// Klucz `war.opaque` z odkrytymi kontaktami (web `diplomaticallyDiscoveredOwners`).
pub const KEY_DISCOVERED_OWNERS: &str = "diplomaticallyDiscoveredOwners";

/// Klucz `war.opaque` z formalnym kontaktem (web `diplomaticContactEstablished`, zapis `main.ts:37311`).
pub const KEY_CONTACT_ESTABLISHED: &str = "diplomaticContactEstablished";

/// Save rows of contacts in WEB numbering: `(humanWebId, [ownerWebId, ...])`.
type WebRows = Vec<(i64, Vec<i64>)>;

/// Odmowa wypowiedzenia wojny z przyczyna, ktora ma wlasny kod maszynowy w odpowiedzi mostu.
/// Kazda odmowa konczy sie przed jakakolwiek zmiana stanu (web: `return false` przed `chargeWarDeclarationCredibility`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PlayerWarRefusal {
    /// Web `isPeaceLockedBetween(ME, owner)` (`main.ts:13153-13156`): "Traktat pokoju - nie mozesz wypowiedziec wojny".
    PeaceLocked,
    /// Web `playerDiplomacyActionAllowed(diplomacyLayerForOwner(...), 'war')` = `pre_contact` (`main.ts:13158-13165`):
    /// the owner is not in the player's `diplomaticallyDiscoveredOwners`.
    NoContact,
    /// The pair is already at war (`RelationStatus::War`). Web has no own guard here: the player path
    /// `withPlayerWarConsent` (`main.ts:13266-13270`) skips the declaration when `playerIsAtWarWith`, so the port
    /// rejects the second declaration explicitly, before any state change (K5, round 3 item 1).
    AlreadyAtWar,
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
                f.write_str("declare_war: no diplomatic contact with this owner (web pre_contact)")
            }
            Self::Refused(PlayerWarRefusal::AlreadyAtWar) => {
                f.write_str("declare_war: para jest juz w wojnie (web withPlayerWarConsent, main.ts:13266-13270)")
            }
            Self::Rejected(message) => write!(f, "declare_war: {message}"),
        }
    }
}

impl std::error::Error for PlayerWarError {}

/// Reads the rows of key `key` in web numbering. Web shape `[[humanId,[ownerIds]]]`; the older flat
/// `[ownerId, ...]` = main owner (web 0, `HUMAN_OWNER_PRIMARY`, `main.ts:46828-46843`). No key = no rows.
/// Zly ksztalt = blad (bez cichego pominiecia).
fn read_web_rows(opaque: &Map<String, Value>, key: &str) -> Result<WebRows, String> {
    let rows = match opaque.get(key) {
        None => return Ok(Vec::new()),
        Some(Value::Array(rows)) => rows,
        Some(_) => return Err(format!("{key}: oczekiwano tablicy")),
    };
    if rows.iter().all(|row| row.as_i64().is_some()) {
        let ids: Vec<i64> = rows.iter().filter_map(Value::as_i64).collect();
        return Ok(vec![(0, ids)]);
    }
    rows.iter()
        .map(|row| {
            let pair = row
                .as_array()
                .filter(|p| p.len() == 2)
                .ok_or_else(|| format!("{key}: wpis nie jest [humanId, ownerIds]"))?;
            let human = pair[0]
                .as_i64()
                .ok_or_else(|| format!("{key}: humanId nie jest liczba"))?;
            let ids = pair[1]
                .as_array()
                .ok_or_else(|| format!("{key}: ownerIds nie jest tablica"))?
                .iter()
                .map(|id| {
                    id.as_i64()
                        .ok_or_else(|| format!("{key}: ownerId nie jest liczba"))
                })
                .collect::<Result<Vec<i64>, String>>()?;
            Ok((human, ids))
        })
        .collect()
}

/// Writes rows in web numbering, in the given order (web shape `[[humanId,[ownerIds]]]`).
fn write_web_rows(opaque: &mut Map<String, Value>, key: &str, rows: &WebRows) {
    let value: Vec<Value> = rows
        .iter()
        .map(|(human, ids)| {
            Value::Array(vec![
                Value::from(*human),
                Value::Array(ids.iter().map(|&id| Value::from(id)).collect()),
            ])
        })
        .collect();
    opaque.insert(key.to_owned(), Value::Array(value));
}

/// Contacts of seat `human` (Rust id) from key `key`, in Rust ids. No key = empty set.
fn read_fotel(opaque: &Map<String, Value>, key: &str, human: i64) -> Result<BTreeSet<i64>, String> {
    let web_human = web_owner_id(human);
    Ok(read_web_rows(opaque, key)?
        .into_iter()
        .filter(|(row_human, _)| *row_human == web_human)
        .flat_map(|(_, ids)| ids)
        .map(rust_owner_id)
        .collect())
}

/// Trwale dopisanie kontaktow do wpisu fotela `human` (id Rust) w kluczu `key` (suma zbiorow; web `Set.add`).
/// Other entries are kept in order. Returns `true` when the save content changed.
fn merge_fotel(
    opaque: &mut Map<String, Value>,
    key: &str,
    human: i64,
    owners: &BTreeSet<i64>,
) -> Result<bool, String> {
    let web_human = web_owner_id(human);
    let mut known = read_fotel(opaque, key, human)?;
    let before = known.len();
    known.extend(owners.iter().copied());
    if known.len() == before {
        return Ok(false);
    }
    let fotel_web: Vec<i64> = known.iter().map(|&id| web_owner_id(id)).collect();
    let mut out: WebRows = Vec::new();
    let mut placed = false;
    for (row_human, ids) in read_web_rows(opaque, key)? {
        if row_human == web_human {
            if !placed {
                out.push((web_human, fotel_web.clone()));
                placed = true;
            }
        } else {
            out.push((row_human, ids));
        }
    }
    if !placed {
        out.push((web_human, fotel_web));
    }
    write_web_rows(opaque, key, &out);
    Ok(true)
}

/// Contacts of seat `human` from the save (discovered). No key = empty set. Bad shape = error (no silent zero).
pub fn read_discovered(opaque: &Map<String, Value>, human: i64) -> Result<BTreeSet<i64>, String> {
    read_fotel(opaque, KEY_DISCOVERED_OWNERS, human)
}

/// Formal contacts of seat `human` from the save (web `diplomaticContactEstablishedSet`). No key = empty set.
pub fn read_established(opaque: &Map<String, Value>, human: i64) -> Result<BTreeSet<i64>, String> {
    read_fotel(opaque, KEY_CONTACT_ESTABLISHED, human)
}

/// Trwale dopisanie odkrytych kontaktow fotela (zapis `diplomaticallyDiscoveredOwners`).
pub fn merge_discovered(
    opaque: &mut Map<String, Value>,
    human: i64,
    owners: &BTreeSet<i64>,
) -> Result<bool, String> {
    merge_fotel(opaque, KEY_DISCOVERED_OWNERS, human, owners)
}

/// Trwale dopisanie formalnych kontaktow fotela (zapis `diplomaticContactEstablished`).
pub fn merge_established(
    opaque: &mut Map<String, Value>,
    human: i64,
    owners: &BTreeSet<i64>,
) -> Result<bool, String> {
    merge_fotel(opaque, KEY_CONTACT_ESTABLISHED, human, owners)
}

/// Usuwa wlasciciela `owner` (id Rust) z trwalych kontaktow KAZDEGO fotela, w obu zbiorach (web
/// `diplomaticallyDiscoveredOwnersByHuman` i `diplomaticContactEstablishedByHuman` `.delete(ownerId)` po wartosciach
/// Map, `main.ts:35396-35397`). Seat entries stay (as web: the Set is empty). Returns the number of removed entries.
/// Zly ksztalt sejwu = blad PRZED jakakolwiek zmiana.
pub fn forget_discovered_owner(
    opaque: &mut Map<String, Value>,
    owner: i64,
) -> Result<usize, String> {
    let web_owner = web_owner_id(owner);
    let mut removed = 0;
    let mut updates: Vec<(&str, WebRows)> = Vec::new();
    for key in [KEY_DISCOVERED_OWNERS, KEY_CONTACT_ESTABLISHED] {
        if !opaque.contains_key(key) {
            continue;
        }
        let mut hit = 0;
        let kept: WebRows = read_web_rows(opaque, key)?
            .into_iter()
            .map(|(human, ids)| {
                let before = ids.len();
                let ids: Vec<i64> = ids.into_iter().filter(|&id| id != web_owner).collect();
                hit += before - ids.len();
                (human, ids)
            })
            .collect();
        if hit > 0 {
            removed += hit;
            updates.push((key, kept));
        }
    }
    for (key, rows) in &updates {
        write_web_rows(opaque, key, rows);
    }
    Ok(removed)
}

/// Reads the save after loading (web `main.ts:46820-46867`): no `diplomaticallyDiscoveredOwners` = formal contacts
/// przepisane do odkrytych; potem auto-kontakt: kazdy odkryty staje sie formalnym (zawsze, jak web). Wolane przy
/// wczytaniu, przed odswiezeniem nie sledzonym ([`PlayableGame::init_diplomatic_discovery`]).
pub fn migrate_contacts_on_load(opaque: &mut Map<String, Value>) -> Result<(), String> {
    // Web `savedDiscoveredRaw.length` (main.ts:46834): an EMPTY saved array counts as missing.
    let saved_nonempty = match opaque.get(KEY_DISCOVERED_OWNERS) {
        None => false,
        Some(Value::Array(rows)) => !rows.is_empty(),
        Some(_) => return Err(format!("{KEY_DISCOVERED_OWNERS}: expected an array")),
    };
    if saved_nonempty {
        // Web main.ts:46840: saved discovered owners skip the eliminated ones (`!eliminatedOwners.has(aid)`).
        let eliminated = read_eliminated(opaque)?;
        let rows = read_web_rows(opaque, KEY_DISCOVERED_OWNERS)?;
        let kept: WebRows = rows
            .iter()
            .map(|(human, ids)| {
                let ids = ids
                    .iter()
                    .copied()
                    .filter(|&id| !eliminated.contains(&rust_owner_id(id)))
                    .collect();
                (*human, ids)
            })
            .collect();
        if kept != rows {
            write_web_rows(opaque, KEY_DISCOVERED_OWNERS, &kept);
        }
    } else {
        // Web main.ts:46859-46867: without saved discovered owners, the formal contacts are copied (unfiltered).
        let formal = read_web_rows(opaque, KEY_CONTACT_ESTABLISHED)?;
        if formal.iter().any(|(_, ids)| !ids.is_empty()) {
            write_web_rows(opaque, KEY_DISCOVERED_OWNERS, &formal);
        }
    }
    for (human_web, ids) in read_web_rows(opaque, KEY_DISCOVERED_OWNERS)? {
        let owners: BTreeSet<i64> = ids.iter().map(|&id| rust_owner_id(id)).collect();
        merge_fotel(
            opaque,
            KEY_CONTACT_ESTABLISHED,
            rust_owner_id(human_web),
            &owners,
        )?;
    }
    Ok(())
}

/// Web `computeDiplomaticContacts(visible, cities, units)` dla fotela `seat` (`playerOwnerId = seat`,
/// `gra/src/game/diplomacy-layers.ts:253-266`): owners of cities and units standing on visible hexes
/// of this seat. Visibility = web `currentVisible()` (`fog_view::current_visible`) with the range of `seat`.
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
/// `main.ts:10024`). `tracked = true`: nowo odkryci dostaja formalny kontakt (`checkNewDiplomaticContacts`,
/// `main.ts:22597-22609`); `tracked = false`: tylko odkrycie (odswiezenie przed migawka startu/wczytania).
/// Returns `true` when the save content changed.
pub fn refresh_discovered(
    state: &mut PlayableState,
    fog: &PlayableFogSession,
    tracked: bool,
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
        let seat_id = seat.get() as i64;
        let mut seen = contacts_from_visibility(state, fog, seat);
        seen.retain(|owner| !eliminated.contains(owner));
        let known = read_discovered(&state.war.opaque, seat_id)?;
        let newly: BTreeSet<i64> = seen.difference(&known).copied().collect();
        changed |= merge_discovered(&mut state.war.opaque, seat_id, &seen)?;
        if tracked && !newly.is_empty() {
            changed |= merge_established(&mut state.war.opaque, seat_id, &newly)?;
        }
    }
    Ok(changed)
}
