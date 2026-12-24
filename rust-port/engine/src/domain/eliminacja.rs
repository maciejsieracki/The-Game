//! R-RUSTPORT-P6-ELIMINACJA-Q1: czysta funkcja eliminacji wlasciciela (web `main.ts` `eliminateOwner`, pin 07d2fbd72).
//!
//! Zakres (zmierzony na pinie):
//! - pin `main.ts:35348` `eliminateOwner(ownerId)`: no-op dla `ownerId === 0` i dla wlasciciela juz w `eliminatedOwners`;
//!   w pozostalych przypadkach dopisuje do `eliminatedOwners`, usuwa jednostki wlasciciela (`disbandOwnerUnits`,
//!   `capital-capture.ts:392`), czysci akumulatory mocy (`battlePowerPtsByOwner.delete` main.ts:35399,
//!   `zdobyczePowerByOwner.delete` main.ts:35410) i usuwa pary dyplomacji zawierajace wlasciciela
//!   (`diplomacyRelations`, klucz `a_b`, `diploPairKeyHasOwner` main.ts:35242).
//! - Akumulatory: przez istniejace `WarTurnState::clear_power_accumulators_for_owner` (przez
//!   `PlayableState::power_clear_eliminated_owner`).
//! - Umowy (`activeDeals`, pin main.ts:35482) -> `DiplomacyState::clear_deals_for_owner` (diplomacy.rs).
//! - Wojny wymuszone `forced[0..2]` (pending/cycle/rest/active, pin main.ts:35418-35441) wraz z falami
//!   `forcedWarWavesByPairKey` o tych samych kluczach, tury wejscia w Braz/Zelazo (`bronzeEraEnterTurnByOwner`,
//!   `ironEraEnterTurnByOwner`), `regularWarCapturedByPairKey`, `diplomacyPairMeta`, `diplomacyFactorLog`
//!   -> `WarTurnState::clear_eliminated_owner_war_state` (war_turn_state.rs). Pola surowe (`opaque`) i typowane
//!   pola istniejace od partii W1; NIE dodano nowych pol serde, wiec zgodnosc wsteczna nie wymaga nowego testu.
//!
//! NIE_ZMIERZONO (zostaje w webie, poza tym modulem): pozostale struktury czyszczone przez `eliminateOwner`
//! (skarbce/pule AI, rejestry wiarygodnosci, `aiTargetMemoryByOwner` i inne, ...).
//! - oblezenia (`oblegajacyOwnerId`, `siegeBesiegerByCity`, `siegeTurnByCity`, `siegeAiStateByKey`) -> brak
//!   typowanej struktury oblezen w Rust (surowe `siegeTurnByCity`/`siegeBesiegerByCity` w `opaque` nie sa
//!   filtrowane tym modulem). Rejestracja jako osobny temat (decyzja orkiestratora).
//!
//! Wolanie z tur/walki: osobny temat (brak wpiecia tutaj).
//!
//! Trwaly zbior `eliminatedOwners` (R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224, poprawka r2): zapisywany w
//! `war.opaque["eliminatedOwners"]` w ksztalcie webu (`Array.from(eliminatedOwners)`, `main.ts:37437`). Eliminacja
//! dopisuje tam wlasciciela, usuwa go z trwalych kontaktow WSZYSTKICH ludzkich foteli (web `main.ts:35396-35398`,
//! `diplomaticallyDiscoveredOwnersByHuman`) i sprzata wpisy `negotiationTable` dopiero przy nastepnym
//! `pruneInvalidNegotiations` (jak web; zob. `negotiation_prune.rs`, fakt `eliminated` z tego zbioru).
//! Wejscie `wyeliminowani` (argument) zachowuje dotychczasowa semantyke: wolajacy trzyma dodatkowy zbior.

use serde_json::{Map, Value};

use super::diplomacy::CivilizationPair;
use super::ids::PlayerId;
use super::playable::PlayableState;
use super::player_war_session::forget_discovered_owner;

/// Klucz `war.opaque` z trwalym zbiorem wyeliminowanych (web `eliminatedOwners`).
pub const KEY_ELIMINATED_OWNERS: &str = "eliminatedOwners";

/// Odczyt trwalego zbioru wyeliminowanych. Brak klucza = pusty zbior (stary sejw); zly ksztalt = blad.
pub fn read_eliminated(opaque: &Map<String, Value>) -> Result<Vec<i64>, String> {
    match opaque.get(KEY_ELIMINATED_OWNERS) {
        None => Ok(Vec::new()),
        Some(Value::Array(ids)) => ids
            .iter()
            .map(|id| {
                id.as_i64()
                    .ok_or_else(|| format!("{KEY_ELIMINATED_OWNERS}: wpis nie jest liczba"))
            })
            .collect(),
        Some(_) => Err(format!("{KEY_ELIMINATED_OWNERS}: oczekiwano tablicy")),
    }
}

/// Zapis trwalego zbioru (kolejnosc wstawiania, jak `Array.from` w webie).
fn store_eliminated(opaque: &mut Map<String, Value>, ids: &[i64]) {
    opaque.insert(
        KEY_ELIMINATED_OWNERS.to_owned(),
        Value::Array(ids.iter().map(|&id| Value::from(id)).collect()),
    );
}

/// Wynik eliminacji: `pominieta` = wlasciciel 0 albo juz wyeliminowany (web: wczesny `return`).
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct EliminacjaWynik {
    pub pominieta: bool,
    pub usuniete_jednostki: usize,
    pub usuniete_relacje: usize,
}

/// Mapuje id wlasciciela (web: liczba >= 0) na `PlayerId`. Ujemne id nie maja odpowiednika w Rust:
/// zadna jednostka ani para nie moze do nich nalezec, wiec `None` = brak dopasowan.
fn owner_pid(owner_id: i64) -> Option<PlayerId> {
    u64::try_from(owner_id).ok().map(PlayerId::new)
}

/// Web `eliminateOwner(ownerId)` (pin main.ts:35348) w zakresie opisanym w module.
///
/// Zwraca `Err` tylko przy zlym ksztalcie trwalego zbioru w sejwie (bez cichego pominiecia).
pub fn eliminate_owner(
    state: &mut PlayableState,
    wyeliminowani: &mut Vec<i64>,
    owner_id: i64,
) -> Result<EliminacjaWynik, String> {
    let mut trwali = read_eliminated(&state.war.opaque)?;
    if owner_id == 0 || wyeliminowani.contains(&owner_id) || trwali.contains(&owner_id) {
        return Ok(EliminacjaWynik {
            pominieta: true,
            ..EliminacjaWynik::default()
        });
    }
    // Web `eliminateOwner` (`main.ts:35396-35398`): wlasciciel znika z trwalych kontaktow kazdego ludzkiego fotela.
    // Walidacja sejwu (kontakty) przed jakakolwiek zmiana, zeby blad nie zostawil polowicznego stanu.
    forget_discovered_owner(&mut state.war.opaque, owner_id)?;
    wyeliminowani.push(owner_id);
    trwali.push(owner_id);
    store_eliminated(&mut state.war.opaque, &trwali);

    let pid = owner_pid(owner_id);
    let jednostki_przed = state.units.len();
    // ZMA-DL-7 (#354 B): pin `disbandOwnerUnits` usuwa obiekt jednostki w całości, więc wpis tablicy bocznej
    // `economy.units` (pola `RuntimeUnit` poza `PlayableUnit`) znika razem z jednostką; tak samo blokada
    // oblężenia (`oblegaCityId`), patrz `drop_unit_records`.
    let rozwiazane: Vec<u64> = state
        .units
        .iter()
        .filter(|u| Some(u.owner_id) == pid)
        .map(|u| u.id.get())
        .collect();
    for uid in &rozwiazane {
        state.drop_unit_records(*uid);
    }
    state.units.retain(|u| Some(u.owner_id) != pid);
    let usuniete_jednostki = jednostki_przed - state.units.len();

    state.power_clear_eliminated_owner(owner_id);

    state.war.diplomacy.clear_deals_for_owner(pid);
    state.war.clear_eliminated_owner_war_state(owner_id);

    let relacje_przed = state.war.diplomacy.relations.len();
    state
        .war
        .diplomacy
        .relations
        .retain(|para: &CivilizationPair, _| Some(para.first) != pid && Some(para.second) != pid);
    let usuniete_relacje = relacje_przed - state.war.diplomacy.relations.len();

    Ok(EliminacjaWynik {
        pominieta: false,
        usuniete_jednostki,
        usuniete_relacje,
    })
}
