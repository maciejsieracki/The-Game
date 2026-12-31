//! R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: lista cywilizacji dyplomacji dla aktywnego fotela (web
//! `buildPlayerDiploListEntries`, `gra/src/main.ts:8365`; `buildPlayerDiploRelations`, `main.ts:8319`; partnerzy
//! `gra/src/game/diplomacy-pair-summary.ts`; poziom `relationTierDisplay`, `gra/src/game/diplomacy.ts:1550`).
//!
//! Reguły odczytu, odpowiednik webowych:
//! * contact: only owners DISCOVERED by the viewer seat (web `getDiplomaticContacts(ME())` =
//!   `diplomaticallyDiscoveredOwnersSet`, `main.ts:22523-22524`; list `buildPlayerDiploRelations`, `main.ts:8321`).
//!   Read from the save by [`read_discovered`] (web numbering, per seat like `diplomaticallyDiscoveredOwnersByHuman`,
//!   `main.ts:10024`). No entry for the seat means an empty list. A malformed save entry is an error
//!   ([`diplo_list_dto`] returns `Err`), not a silent empty list. The formal contact (`diplomaticContactEstablished`,
//!   `read_established`) does NOT change the list: web does not read it in `buildPlayerDiploRelations`;
//! * aktywny właściciel (web `isActiveDiploOwner`): nie fotel; zarejestrowany w planie startu (web `aiOwnerCivMap`) albo
//!   z miastem lub jednostką. Brak zbioru `eliminatedOwners` jest luką ([`GAP_ELIMINACJA`]). Nazwa z cache
//!   `owner_labels` (web `ownerDiploLabel`), bez niej właściciel jest pominięty
//!   ([`GAP_BRAK_ETYKIETY`]);
//! * miasto-państwo (web `isOwnerClusterCityState`): flaga z `owner_labels` (klaster i typ z planu startu). Flagi
//!   `startCityState` miast port nie ma w stanie; właściciel rozpoznany tylko przez nią dostaje `isCityState` pominięte
//!   (luka `flagaMiastaPanstwaStartowa`, `civ_view_model::GAP_FLAGA_MIASTA_STARTOWA`);
//! * poziom: `relation_tier` z progami silnika (`DiplomacyParams`), 0 przy wojnie, 4 wyłącznie z aktywnym sojuszem
//!   (web `relationTierDisplay`: tier 4 bez traktatu staje się 3);
//! * zaufanie: `Math.round(clamp(zaufanie, 0, 100))` jak w webie;
//! * partnerzy wojny, sojuszu i handlu: web `warPartnerIdsForOwner` i `dealPartnerIdsForOwner` z predykatem widoczności
//!   `isMe || (isActiveDiploOwner && kontakt)`. Każdy właściciel z listy ma wszystkie trzy listy (pusta = „brak”).
//!
//! Wartości liczy silnik, teksty linii formatuje front. Pole, którego stan nie niesie, jest w `gaps` i nie w JSON.

use std::sync::OnceLock;

use civ_view_model::{DiploListDto, DiploListEntryDto, KNOWN_DIPLO_LIST_GAPS};

use crate::data::civilizations::{parse_civs, CivsFile};
use crate::domain::diplomacy::{
    relation_tier, ActiveDeal, CivilizationPair, DiplomacyParams, Relation, RelationStatus,
    TreatyKind,
};
use crate::domain::playable::PlayableState;
use crate::domain::player_war_session::read_discovered;
use crate::domain::PlayerId;

/// Odpowiedź `GetDiploList` dla fotela `viewer` przy stanie `state`. Czysta funkcja: nie zmienia stanu.
///
/// # Errors
///
/// A malformed contacts entry (`diplomaticallyDiscoveredOwners`) returns `Err` that names the key; there is no silent zero.
pub fn diplo_list_dto(state: &PlayableState, viewer: PlayerId) -> Result<DiploListDto, String> {
    let params = DiplomacyParams::default();
    let contacts = contacts_of(state, viewer)?;
    let gaps: Vec<String> = KNOWN_DIPLO_LIST_GAPS
        .iter()
        .map(|g| (*g).to_owned())
        .collect();

    let visible =
        |id: PlayerId| -> bool { id == viewer || (is_active(state, id) && contacts.contains(&id)) };

    let mut entries = Vec::new();
    for &other in &contacts {
        if other == viewer || !is_active(state, other) {
            continue;
        }
        let Some(label) = state.owner_labels.iter().find(|l| l.owner_id == other) else {
            continue;
        };
        let relation = relation_of(state, viewer, other);
        let has_alliance = has_alliance_deal(state, viewer, other);
        let entry = DiploListEntryDto {
            owner_id: other.get(),
            name: label.label.clone(),
            tier: display_tier(relation_tier(&relation, &params), has_alliance),
            is_city_state: label.is_city_state,
            zaufanie: round_zaufanie(relation.trust),
            population: population_of(state, other),
            army_count: state.units.iter().filter(|u| u.owner_id == other).count() as u64,
            kolor_hex: kolor_hex_of(state, other),
            treaty_kinds: treaty_kinds_between(state, viewer, other),
            war_partner_ids: war_partners(state, other, &visible),
            alliance_partner_ids: deal_partners(state, other, Kind::Alliance, &visible),
            trade_partner_ids: deal_partners(state, other, Kind::Trade, &visible),
        };
        entries.push(entry);
    }
    Ok(DiploListDto {
        viewer_owner_id: viewer.get(),
        entries,
        gaps,
    })
}

/// Contacts discovered by the seat `viewer` (`diplomaticallyDiscoveredOwners`, read per seat), without the seat
/// itself and without duplicates, ascending. Ids from the save are already in port numbering (`read_discovered`
/// converts web to Rust).
///
/// Known gap: the load migration (`migrate_contacts_on_load`, `player_war_session.rs`) does not drop barbarian or
/// eliminated ids from the discovered set as web does (`main.ts:46849-46851`), and it does not treat an empty array
/// as absent (`main.ts:46845`). Such ids stay here and are listed only when [`is_active`] holds (see [`GAP_ELIMINACJA`]).
fn contacts_of(state: &PlayableState, viewer: PlayerId) -> Result<Vec<PlayerId>, String> {
    let seen = read_discovered(&state.war.opaque, viewer.get() as i64)?;
    seen.into_iter()
        .filter(|&id| id != viewer.get() as i64)
        .map(|id| {
            u64::try_from(id)
                .map(PlayerId::new)
                .map_err(|_| format!("diplomaticallyDiscoveredOwners: id {id} out of range"))
        })
        .collect()
}

/// Web `isActiveDiploOwner` without `isMe`. Barbarians are not filtered: `PlayableState` does not carry them
/// (see [`GAP_BARBARZYNCY`]). The web `eliminatedOwners` set is not read (see [`GAP_ELIMINACJA`]).
/// Web: a registered AI owner (`aiOwnerCivMap`) is active; any other owner needs a city or a unit.
fn is_active(state: &PlayableState, owner: PlayerId) -> bool {
    let registered = state
        .start_plan
        .as_ref()
        .is_some_and(|plan| plan.ai_owners.iter().any(|entry| entry.owner_id == owner));
    registered
        || state.cities.iter().any(|c| c.owner_id == owner)
        || state.units.iter().any(|u| u.owner_id == owner)
}

fn population_of(state: &PlayableState, owner: PlayerId) -> u64 {
    state
        .cities
        .iter()
        .filter(|c| c.owner_id == owner)
        .map(|c| u64::from(c.population))
        .sum()
}

/// Web `getDiploRelation` z domyślną relacją przy braku wpisu (`Relation::starting`).
fn relation_of(state: &PlayableState, a: PlayerId, b: PlayerId) -> Relation {
    state
        .war
        .diplomacy
        .relation(a, b)
        .cloned()
        .unwrap_or_else(Relation::starting)
}

/// Web `relationTierDisplay`: wojna → 0; aktywny sojusz → 4; w pozostałych przypadkach tier 4 bez sojuszu → 3.
pub fn display_tier(tier: u8, has_alliance_deal: bool) -> u8 {
    if tier == 0 {
        return 0;
    }
    if has_alliance_deal {
        return 4;
    }
    if tier == 4 {
        3
    } else {
        tier
    }
}

/// Web `Math.round(Math.max(0, Math.min(100, x)))`; wartości po przycięciu są nieujemne, więc `round` daje ten sam wynik.
pub fn round_zaufanie(trust: f64) -> i64 {
    let clamped = trust.clamp(0.0, 100.0);
    clamped.round() as i64
}

fn pair_of(a: PlayerId, b: PlayerId) -> CivilizationPair {
    CivilizationPair::new(a, b)
}

fn active_deals_between<'a>(
    state: &'a PlayableState,
    a: PlayerId,
    b: PlayerId,
) -> impl Iterator<Item = &'a ActiveDeal> + 'a {
    let pair = pair_of(a, b);
    let turn = state.turn;
    state
        .war
        .diplomacy
        .deals
        .iter()
        .filter(move |d| d.parties == pair && d.is_active_at(turn))
}

fn has_alliance_deal(state: &PlayableState, a: PlayerId, b: PlayerId) -> bool {
    active_deals_between(state, a, b).any(|d| d.kind.is_alliance())
}

/// Nazwa wire rodzaju traktatu (wartość `serde` z [`TreatyKind`], zbiór `DIPLO_LIST_TREATY_KINDS` w view-model).
/// Wyczerpujące dopasowanie: nowy wariant bez nazwy nie skompiluje się.
#[must_use]
pub fn treaty_wire_name(kind: TreatyKind) -> &'static str {
    match kind {
        TreatyKind::Nap => "pakt_nieagresji",
        TreatyKind::DefensiveAlliance => "sojusz_defensywny",
        TreatyKind::FullAlliance => "sojusz_pelny",
        TreatyKind::Exchange => "umowa_wymiany",
        TreatyKind::TradeRoute => "umowa_szlakow",
        TreatyKind::Vassalization => "wasalizacja",
        TreatyKind::MilitaryMarch => "prawo_wojskowe_przemarszu",
        TreatyKind::OpenBorders => "otwarte_granice",
        TreatyKind::BarbarianCooperation => "wspolna_walka_barbarzyncy",
    }
}

/// Dane civs.json, czytane raz (web `data.civs`).
fn civs_data() -> Option<&'static CivsFile> {
    static CIVS: OnceLock<Option<CivsFile>> = OnceLock::new();
    CIVS.get_or_init(|| parse_civs().ok()).as_ref()
}

/// Web `civColorHex` (`gra/src/game/civ-visual.ts:34-41`) dla poprawnego wpisu: opcjonalny `#`, 3 lub 6 cyfr
/// szesnastkowych; 3 cyfry rozwijane (`abc` → `#aabbcc`). Inne wejście = `None` (web wtedy daje paletę zapasową,
/// luka [`civ_view_model::GAP_KOLOR_ZAPASOWY`]). Wielkość liter zostaje, jak w webie.
#[must_use]
pub fn normalize_kolor_hex(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    let hex = trimmed.strip_prefix('#').unwrap_or(trimmed);
    if !hex.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }
    match hex.len() {
        3 => {
            let doubled: String = hex.chars().flat_map(|c| [c, c]).collect();
            Some(format!("#{doubled}"))
        }
        6 => Some(format!("#{hex}")),
        _ => None,
    }
}

/// Id cywilizacji właściciela (web `civTypeForOwner`): wpis planu startu (`aiOwnerCivMap`), inaczej rekord gracza.
pub(crate) fn civ_key_of(state: &PlayableState, owner: PlayerId) -> Option<String> {
    let registered = state
        .start_plan
        .as_ref()
        .and_then(|plan| plan.ai_owners.iter().find(|entry| entry.owner_id == owner))
        .map(|entry| entry.civ_id.clone());
    registered.or_else(|| {
        state
            .players
            .iter()
            .find(|p| p.id == owner)
            .map(|p| p.civilization.clone())
    })
}

/// Web `civKolorHexFn` (`main.ts:4070`) bez palety zapasowej: kolor poprawnego wpisu civs.json dla cywilizacji właściciela.
fn kolor_hex_of(state: &PlayableState, owner: PlayerId) -> Option<String> {
    let key = civ_key_of(state, owner)?;
    let civs = civs_data()?;
    let row = civs.cywilizacje.iter().find(|c| c.ikona_id == key)?;
    normalize_kolor_hex(&row.kolor_hex)
}

/// Web `activeTreatyLabelsForPair`: rodzaje traktatów między dwoma właścicielami, w kolejności `deals`.
fn treaty_kinds_between(state: &PlayableState, a: PlayerId, b: PlayerId) -> Vec<String> {
    active_deals_between(state, a, b)
        .map(|d| treaty_wire_name(d.kind).to_owned())
        .collect()
}

/// Web `warPartnerIdsForOwner`: partnerzy w relacji „wojna” z `owner`, widoczni; kolejność po parze (rosnąco).
fn war_partners(
    state: &PlayableState,
    owner: PlayerId,
    visible: &impl Fn(PlayerId) -> bool,
) -> Vec<u64> {
    let mut out = Vec::new();
    for (pair, relation) in &state.war.diplomacy.relations {
        if relation.status != RelationStatus::War {
            continue;
        }
        let Some(other) = pair.other(owner) else {
            continue;
        };
        if other == owner || !known_owner(state, other) || !visible(other) {
            continue;
        }
        out.push(other.get());
    }
    out
}

/// Partnerzy traktatu danego rodzaju (web `dealPartnerIdsForOwner`): kolejność `deals`, bez duplikatów.
fn deal_partners(
    state: &PlayableState,
    owner: PlayerId,
    kind: Kind,
    visible: &impl Fn(PlayerId) -> bool,
) -> Vec<u64> {
    let mut out: Vec<u64> = Vec::new();
    let turn = state.turn;
    for deal in &state.war.diplomacy.deals {
        if !deal.is_active_at(turn) || !kind.matches(deal.kind) {
            continue;
        }
        let Some(other) = deal.parties.other(owner) else {
            continue;
        };
        if other == owner || !known_owner(state, other) || !visible(other) {
            continue;
        }
        if !out.contains(&other.get()) {
            out.push(other.get());
        }
    }
    out
}

/// Właściciel znany stanowi: ma etykietę albo jest fotelem (partnerzy spoza tej listy są pomijani; zob. [`GAP_BRAK_ETYKIETY`]).
fn known_owner(state: &PlayableState, owner: PlayerId) -> bool {
    state.owner_labels.iter().any(|l| l.owner_id == owner)
        || state.players.iter().any(|p| p.id == owner)
}

#[derive(Clone, Copy)]
enum Kind {
    Alliance,
    Trade,
}

impl Kind {
    fn matches(self, kind: TreatyKind) -> bool {
        match self {
            Self::Alliance => kind.is_alliance(),
            Self::Trade => matches!(kind, TreatyKind::TradeRoute | TreatyKind::Exchange),
        }
    }
}
