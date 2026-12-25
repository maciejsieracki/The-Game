//! R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224: podgląd bitwy przed decyzją gracza (web `PreBattleInfo` i `PreBattleSide`,
//! `gra/src/ui/preBattle.ts:22-151` @ pin `07d2fbd72`; budowa: atak w polu `gra/src/main.ts:33429`, atak przychodzący
//! `main.ts:34117`, szturm `main.ts:36861`).
//!
//! DTO niesie LICZBY i IDENTYFIKATORY. Zdania („Skład (3)”, „Premia weterana +10% Obrony — 1 z 2 jednostek”, „atak
//! miasta X”) składa FRONT (`controller/preBattleInfo.ts`), tak jak web. Pole, którego silnik nie zna, jest POMINIĘTE
//! w JSON (nigdy zero ani `false` udające dane), a jego luka jest w `gaps`.
//!
//! Podgląd nie losuje: szanse to czysty wzór `autoBattleWinPct` (`gra/src/game/auto-battle-power.ts:138`).

use serde::{Deserialize, Serialize};

use crate::diplo_list::GAP_FLAGA_MIASTA_STARTOWA;

/// Luka: generał (web `RuntimeUnit.isGeneral`). `PlayableUnit` i `PlayableReplaceUnit` nie mają tego pola, więc DTO nie
/// mówi, czy skład ma wodza, a web `manualControlAllowed` (`main.ts:33635`, `main.ts:34399`) nie ma wejścia.
pub const GAP_GENERAL: &str = "generalWSkladzie";
/// Luka: „Ufortyfikuj” (web `ufortyfikowanyWPolu`, `inGarnizon`, `unitGetsFortifyBonus`, `main.ts:32915`). Stan nie ma
/// tych flag. Skutek: przy ufortyfikowanym obrońcy web liczy +50% `meleeDefence`, a tu szansa atakującego jest lekko
/// zawyżona (2 na 2 Wojowników, jeden ufortyfikowany: web 49%, port 50%) i brakuje modyfikatora `garrisonFortify`.
pub const GAP_UFORTYFIKOWANIE: &str = "ufortyfikowanie";
/// Luka: zaokrętowanie (web `embarked`: odmowa ataku z wody `main.ts:33411`, obrona ×0,5 `main.ts:33875`). Brak pola.
pub const GAP_ZAOKRETOWANIE: &str = "zaokretowanie";
/// Luka: wycofanie obrońcy (web `defenderCanRetreat`, `retreatExhaustedThisTurn`, `main.ts:34128-34129`). Stan nie ma
/// `inGarnizon` ani `retreatedThisTurn`; pól nie ma w DTO.
pub const GAP_WYCOFANIE_OBRONCY: &str = "wycofanieObroncy";
/// Luka: barbarzyńcy (web `isBarbarian`, wspólna walka `collectBarbarianAwareBattleRoster`, `main.ts:33248`). Stan nie
/// ma właścicieli-barbarzyńców.
pub const GAP_BARBARZYNCY_BITWA: &str = "barbarzyncyWBitwie";
/// Luka: awans epoki (web `empireEpochForOwner`, `main.ts:2419`). `era` to epoka startu gry: stan nie niesie epoki
/// właściciela (`turn_war_epoch::owner_era_facts`).
pub const GAP_AWANS_EPOKI: &str = "awansEpoki";
/// Luka: teren bazowy. Stan ma cztery tereny (równina, wzgórza, las, woda), web więcej (góry, pustynia, wybrzeże…).
/// `terrain` to najbliższy odpowiednik; las stanu to w webie nakładka na równinie.
pub const GAP_TEREN_BAZOWY: &str = "terenBazowy";
/// Luka: licznik garnizonu i odnowa Milicji (web `city.garnizon`, `militiaRegenAtTurn`, `game/siegeDefenders.ts`).
/// Stan ich nie ma, więc Milicja miasta z Garnizonem jest zawsze pełna, także w okresie odnowy.
pub const GAP_ODNOWA_MILICJI: &str = "odnowaMilicji";
/// Luka: „Auto” (web `doMapAutoResolve` `main.ts:33500`, `doMapAutoResolveIncoming` `main.ts:34251`,
/// `doSiegeAutoResolve` `main.ts:36930`). Silnik nie ma rozstrzygnięcia zgodnego z webem dla żadnej z trzech dróg, więc
/// nie ma komendy „Auto”.
pub const GAP_AUTO: &str = "autoRozstrzygniecie";
/// Luka: atak przychodzący (web `launchIncomingMapFieldBattle`, `main.ts:34046`). Tura AI odkłada atak na jednostkę
/// człowieka i zapamiętuje tylko licznik (`AiOwnerReport::deferred`), bez pary atakujący i cel. Komenda nie ma więc o co
/// zapytać: skład `incoming` liczy funkcja silnika, a most odmawia, żeby nie ujawniać cudzych sił na życzenie.
pub const GAP_ATAK_PRZYCHODZACY: &str = "atakPrzychodzacy";
/// Luka: miasto bez muru (web `planOpenCityFieldBattle`, `gra/src/battle/mapFieldBattle.ts:302`). Port nie ma rozkazu
/// ataku na takie miasto; podgląd miasta odmawia tą samą regułą co `StartSiegeStorm`, a podgląd jednostki w mieście
/// odsyła do miasta.
pub const GAP_MIASTO_BEZ_MURU: &str = "miastoBezMuru";
/// Luka: tryb „tylko automatyczna bitwa” (web `playerBattleAutomaticOnly`, `main.ts:33385`). Stan nie ma znacznika
/// wersji `battleModeSettingVersion`, bez którego web nie ufa ustawieniu.
pub const GAP_TRYB_BITWY: &str = "trybBitwy";

/// Wszystkie luki podglądu bitwy, w kolejności tabeli raportu. [`validate_pre_battle`] wymaga dokładnie tej listy.
pub const KNOWN_PRE_BATTLE_GAPS: [&str; 13] = [
    GAP_GENERAL,
    GAP_UFORTYFIKOWANIE,
    GAP_ZAOKRETOWANIE,
    GAP_WYCOFANIE_OBRONCY,
    GAP_BARBARZYNCY_BITWA,
    GAP_AWANS_EPOKI,
    GAP_FLAGA_MIASTA_STARTOWA,
    GAP_TEREN_BAZOWY,
    GAP_ODNOWA_MILICJI,
    GAP_AUTO,
    GAP_ATAK_PRZYCHODZACY,
    GAP_MIASTO_BEZ_MURU,
    GAP_TRYB_BITWY,
];

/// Najwięcej gwiazdek weterana (web `VETERAN_MAX_BATTLES_TRACKED`, `gra/src/game/veteran.ts:65`).
pub const PRE_BATTLE_MAX_STARS: u8 = 3;

#[allow(clippy::trivially_copy_pass_by_ref)] // podpis wymagany przez serde `skip_serializing_if`
fn is_false(value: &bool) -> bool {
    !*value
}

#[allow(clippy::trivially_copy_pass_by_ref)] // podpis wymagany przez serde `skip_serializing_if`
fn is_zero(value: &u8) -> bool {
    *value == 0
}

/// Droga webu, którą powstał podgląd.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PreBattleRoute {
    /// Gracz atakuje jednostkę (`openPlayerMapUnitAttackCore`, `main.ts:33404`).
    Field,
    /// Wróg atakuje jednostki gracza (`launchIncomingMapFieldBattle`, `main.ts:34046`).
    Incoming,
    /// Szturm miasta z murem (`launchSiegeStormFromMap`, `main.ts:36799`).
    Storm,
}

/// Rodzaj miejsca bitwy; tekst składa front (web `fieldBattlePlaceInfo`, `main.ts:10812`, i szturm `main.ts:36874`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PreBattlePlaceKind {
    /// Heks miasta fotela.
    CityDefense,
    /// Heks cudzego miasta.
    CityAttack,
    /// Pole sąsiadujące z miastem.
    NearCity,
    /// Otwarte pole.
    Field,
    /// Szturm muru.
    Storm,
}

/// Miejsce bitwy.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PreBattlePlaceDto {
    /// Rodzaj miejsca.
    pub kind: PreBattlePlaceKind,
    /// Heks bitwy, `q`.
    pub q: i32,
    /// Heks bitwy, `r`.
    pub r: i32,
    /// Nazwa miasta; pominięta tylko przy [`PreBattlePlaceKind::Field`].
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub city_name: Option<String>,
}

/// Jednostka składu (web `PreBattleUnit`, `ui/preBattle.ts:22`; `preBattleUnitFromRuntime`, `main.ts:33266`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PreBattleUnitDto {
    /// `nazwa` = `u.typeId`.
    pub unit_type: String,
    /// `kategoria`.
    pub category: String,
    /// `hp`, przycięte do `0..=maxHp`.
    pub hp: f64,
    /// `maxHp` z premią parametrów i weterana (`effectiveRuntimeUnitMaxHp`, `main.ts:33101`).
    pub max_hp: f64,
    /// `atak` = `meleeAttack` z definicji, bez premii (`main.ts:33275`).
    pub attack: f64,
    /// `moc` = `armyFieldPower(def)` bez premii (`main.ts:33276`).
    pub field_power: f64,
    /// Gwiazdki weterana 1–3 (web `veteranStarCount`); pominięte przy 0. Odznakę składa front (`veteranBadgeLabel`).
    #[serde(default, skip_serializing_if = "is_zero")]
    pub veteran_stars: u8,
    /// Premia weterana w % (web `veteranBonusFracForWins * 100`); pominięta przy 0.
    #[serde(default, skip_serializing_if = "is_zero")]
    pub veteran_bonus_pct: u8,
    /// Wirtualny milicjant miasta (web `isMilitiaUnit`), liczony w tytule obrońcy; pominięte, gdy `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub is_militia: bool,
}

/// Strona bitwy (web `PreBattleSide`, `ui/preBattle.ts:50`; `preBattleSideFromRoster`, `main.ts:33318`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PreBattleSideDto {
    /// Właściciel pierwszej jednostki składu.
    pub owner_id: u64,
    /// `civId` (`civTypeForOwner`).
    pub civ_id: String,
    /// `cywilizacja` (`ownerDiploLabel`); pominięte, gdy stan nie zna etykiety.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub civ_label: Option<String>,
    /// `wodz`: imię władcy z puli cywilizacji (`leaderNameForOwnerId`, `main.ts:33307`). To władca państwa, nie generał.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub leader_name: Option<String>,
    /// `era`; zawsze epoka startu (luka [`GAP_AWANS_EPOKI`]).
    pub era: f64,
    /// `isCityState` (`portraitForceCultureIcon`, `main.ts:10442`); pominięte, gdy `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub is_city_state: bool,
    /// Bonusy bojowe cywilizacji działające na skład (`effectiveCombatBonusChipTexts`, `game/civ-bonuses.ts:213`): id
    /// parametrów macierzy, bez powtórzeń.
    pub bonus_param_ids: Vec<String>,
    /// Skład, jednostka prowadząca pierwsza.
    pub units: Vec<PreBattleUnitDto>,
}

/// Modyfikator obrony (web `warunki`: `cityDefenseBreakdownLines`, `gra/src/game/defenseBreakdown.ts:296`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum PreBattleModifierKind {
    /// Garnizon „Ufortyfikuj” (`garrisonFortifyBreakdown`).
    GarrisonFortify {
        /// Premia Obrony w %.
        pct: u32,
        /// Jednostki z premią.
        affected: u32,
        /// Jednostki właściciela w składzie.
        total: u32,
    },
    /// Najwyższa premia weterana w składzie (`bestVeteranAmongRoster`).
    Veteran {
        /// Premia w %.
        pct: u32,
        /// Jednostki dokładnie na tym poziomie.
        affected: u32,
        /// Jednostki właściciela w składzie.
        total: u32,
    },
    /// Bonus obrony cywilizacji (`defenderCivBonusBreakdown`).
    CivBonus {
        /// Id parametru macierzy cywilizacji.
        param_id: String,
        /// Jednostki, na które bonus działa.
        affected: u32,
        /// Jednostki właściciela w składzie.
        total: u32,
    },
    /// Premia trudności AI, tylko dodatnia, jak w webie.
    Difficulty {
        /// Premia Ataku i Obrony w %.
        pct: u32,
    },
}

/// Modyfikator obrony z właścicielem jednostek, których dotyczy.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PreBattleModifierDto {
    /// Właściciel jednostek.
    pub owner_id: u64,
    /// Etykieta sojusznika broniącego miasta (web przedrostek `ownerDiploLabel(ownerId) + ': '`, `main.ts:33378`);
    /// pominięta dla głównego obrońcy.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub owner_label: Option<String>,
    /// Rodzaj i liczby.
    #[serde(flatten)]
    pub modifier: PreBattleModifierKind,
}

/// Odpowiedź `GetPreBattle` (klucz `preBattle`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PreBattleDto {
    /// Droga webu.
    pub route: PreBattleRoute,
    /// Aktywny fotel (web `ME()`); front rozpoznaje po nim „Ty”.
    pub viewer_owner_id: u64,
    /// `tura`.
    pub turn: u32,
    /// `teren` = `hex.terenBazowy` heksu bitwy (np. `wzgorza`).
    pub terrain: String,
    /// Miejsce bitwy (web `miejsce` i `lokacja`).
    pub place: PreBattlePlaceDto,
    /// `szanseAtkPct`, 0–100.
    pub attacker_win_pct: u8,
    /// `canRetreat`: czy atakujący gracz może się wycofać bez bitwy.
    pub can_retreat: bool,
    /// `atakujacy`.
    pub attacker: PreBattleSideDto,
    /// `obronca`.
    pub defender: PreBattleSideDto,
    /// `warunki`, w kolejności webu.
    pub defense_modifiers: Vec<PreBattleModifierDto>,
    /// Dokładnie [`KNOWN_PRE_BATTLE_GAPS`].
    pub gaps: Vec<String>,
}

/// `BridgeResponse` wyprowadza `Eq`; liczby `f64` są skończone (pilnuje tego [`validate_pre_battle`]), więc `==` jest
/// zwrotne (wzorzec `UnitCardDto`).
impl Eq for PreBattleDto {}

/// Pole podglądu łamie regułę (błąd [`validate_pre_battle`]).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PreBattleInvalid {
    /// Ścieżka pola w JSON, np. `defender.units[1].hp`.
    pub field: String,
    /// Złamana reguła.
    pub reason: &'static str,
}

impl std::fmt::Display for PreBattleInvalid {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.field, self.reason)
    }
}

impl std::error::Error for PreBattleInvalid {}

fn invalid(field: impl Into<String>, reason: &'static str) -> PreBattleInvalid {
    PreBattleInvalid {
        field: field.into(),
        reason,
    }
}

fn validate_side(name: &str, side: &PreBattleSideDto) -> Result<(), PreBattleInvalid> {
    if side.units.is_empty() {
        return Err(invalid(format!("{name}.units"), "empty roster"));
    }
    if side.civ_id.is_empty() {
        return Err(invalid(format!("{name}.civId"), "empty id"));
    }
    if !side.era.is_finite() {
        return Err(invalid(format!("{name}.era"), "not finite"));
    }
    for (field, text) in [
        ("civLabel", &side.civ_label),
        ("leaderName", &side.leader_name),
    ] {
        if text.as_deref() == Some("") {
            return Err(invalid(format!("{name}.{field}"), "empty text"));
        }
    }
    let ids = &side.bonus_param_ids;
    if ids.iter().enumerate().any(|(i, id)| ids[..i].contains(id)) {
        return Err(invalid(format!("{name}.bonusParamIds"), "id listed twice"));
    }
    for (i, unit) in side.units.iter().enumerate() {
        let at = |field: &str| format!("{name}.units[{i}].{field}");
        if unit.unit_type.is_empty() {
            return Err(invalid(at("unitType"), "empty type"));
        }
        for (field, value) in [
            ("hp", unit.hp),
            ("maxHp", unit.max_hp),
            ("attack", unit.attack),
            ("fieldPower", unit.field_power),
        ] {
            if !value.is_finite() || value < 0.0 {
                return Err(invalid(at(field), "not a finite non-negative number"));
            }
        }
        if unit.hp > unit.max_hp {
            return Err(invalid(at("hp"), "above maxHp"));
        }
        if unit.veteran_stars > PRE_BATTLE_MAX_STARS {
            return Err(invalid(at("veteranStars"), "above 3"));
        }
        if (unit.veteran_stars == 0) != (unit.veteran_bonus_pct == 0) {
            return Err(invalid(
                at("veteranBonusPct"),
                "stars and bonus go together",
            ));
        }
    }
    Ok(())
}

/// Sprawdza podgląd: składy niepuste, liczby skończone i w zakresach, liczności modyfikatorów spójne ze składem,
/// `gaps` = [`KNOWN_PRE_BATTLE_GAPS`].
///
/// # Errors
///
/// Zwraca [`PreBattleInvalid`] z pierwszym złamanym polem.
pub fn validate_pre_battle(dto: &PreBattleDto) -> Result<(), PreBattleInvalid> {
    if dto.attacker_win_pct > 100 {
        return Err(invalid("attackerWinPct", "above 100"));
    }
    if dto.terrain.is_empty() {
        return Err(invalid("terrain", "empty id"));
    }
    if (dto.place.kind == PreBattlePlaceKind::Field) != dto.place.city_name.is_none() {
        return Err(invalid(
            "place.cityName",
            "present exactly when not a field",
        ));
    }
    validate_side("attacker", &dto.attacker)?;
    validate_side("defender", &dto.defender)?;
    let roster = dto.defender.units.len();
    for (i, line) in dto.defense_modifiers.iter().enumerate() {
        let counts = match &line.modifier {
            PreBattleModifierKind::GarrisonFortify {
                affected, total, ..
            }
            | PreBattleModifierKind::Veteran {
                affected, total, ..
            }
            | PreBattleModifierKind::CivBonus {
                affected, total, ..
            } => Some((*affected, *total)),
            PreBattleModifierKind::Difficulty { .. } => None,
        };
        if let Some((affected, total)) = counts {
            if affected == 0 || affected > total || total as usize > roster {
                return Err(invalid(
                    format!("defenseModifiers[{i}]"),
                    "counts do not fit the roster",
                ));
            }
        }
    }
    if dto.gaps != KNOWN_PRE_BATTLE_GAPS {
        return Err(invalid("gaps", "gaps must be the known list in order"));
    }
    Ok(())
}
