//! P6.M08 - zloza mineralne, wymuszanie pakietu zloz w komorce siatki (fair play) i wskaznik pokrycia.
//! Temat wlasciciel: R-RUSTPORT-P6-M08-ZLOZA-LAS-FAIRPLAY-Q1 (realizacja czesci A: R-CLAUDE-MAPGEN-M08-A-20261221).
//! Zakres web (P6-25 §6): gen-helpers.ts:11929-12474 (numery linii wg pinu `07d2fbd72`).
//!
//! PODZIAL A/B (odczytany z pinu, wg granic funkcji):
//! - A (to, co tu): caly blok zloz `:12080-:12474` - `HexWithZloze`, `DepositRule`, `BASE_DEPOSIT_RULES`,
//!   `DEPOSIT_RULES`, `placeDeposits` (:12224), `FAIR_PLAY_DEPOSIT_IDS` (:12286), `depositRuleById` ..
//!   `forceDepositOnHex` (:12290-:12343), `prepareTerrainForDeposit` (:12345), `pickDepositBootstrapHex`
//!   (:12377), `forceDepositInCell` (:12408), `pickDepositForceHex` (:12423), `cellHasForest` (:12447),
//!   `depositGridCoverageRatio` (:12457-:12474).
//! - B (M08-B, po M07E2): `topUpRiverGridCoverage` (:11932-:12079). ODSTEPSTWO OD "polowy wg kolejnosci pliku":
//!   funkcja jest pierwsza w pliku, ale wola `enforceMaxDryLowlandPatches` (:10895) i
//!   `ensureRiverGridAndProximity` (:11172) z zakresu M07E2 (jeszcze nieprzeniesione) - nie da sie jej
//!   wiernie przeniesc przed M07E2. Zaleznosci niezalezne od M07E2 (perf, cele masy, push*, finalize*) sa juz w
//!   `rivers_e1`/`rivers_c`/`rivers_d`.
//!
//! MODEL DANYCH. Web `HexWithZloze = Hex & { zloze?: string; zlozeMinEra?: number }`. `TerrainHex`
//! (`terrain_class`, poza allowlista M08) przechowuje tylko znacznik `has_deposit`, wiec nazwa zloza i
//! `zlozeMinEra` leza w osobnej mapie [`DepositMeta`] (klucz `"q,r"`). Inwariant: `hex.has_deposit == true`
//! wtedy i tylko wtedy, gdy web ma truthy `hex.zloze` (ustawianie/kasowanie robia funkcje tego modulu).
//! Wywolujacy (M18) przekazuje te sama pare `(HexRecord, DepositMeta)` przez caly potok.
//!
//! PRNG. `placeDeposits` tworzy wlasny strumien `mulberry32((seed ^ 0x9e3779b9) >>> 0)`; funkcje wymuszania
//! dostaja `rand` od wywolujacego (`FnMut() -> f64`). Kolejnosc i liczba wywolan `rand()` jak w webie
//! (potwierdzone licznikiem w wektorach `p6_m08_vectors`).

use std::collections::{HashMap, HashSet};
use std::fmt;
use std::sync::OnceLock;

use crate::data::terrain_map::{parse_map_gen_params, MapGenParamsFile};
use crate::domain::map_generator::Terrain;
use crate::domain::mapgen::landsea::{
    is_coastal_land_hex, is_dry_land_terrain, is_water_terrain_local,
};
use crate::domain::mapgen::prims::{hex_key, js_to_int32, mulberry32_step, mulberry32_unit};
use crate::domain::mapgen::relief::{
    cell_can_host_deposit_package, land_hexes_by_coverage_cell, min_land_hexes_for_fair_play_cell,
};
use crate::domain::mapgen::terrain_class::{parse_hex_key, HexRecord, Nakladka, TerrainHex};

// ---------------------------------------------------------------------------------------------
// Typy (gen-helpers.ts:12093-12127)
// ---------------------------------------------------------------------------------------------

/// Web `DepositRule['id']` (:12112): unia identyfikatorow zloz (w tym `owce`/`bydlo`, ktorych NIE ma
/// w `DEPOSIT_RULES` - Model B; wystepuja w licznikach i w `prepareTerrainForDeposit`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum DepositId {
    Miedz,
    Zelazo,
    Glina,
    Konie,
    Wegiel,
    Owce,
    Bydlo,
    Sol,
    Zloto,
    Cyna,
}

impl DepositId {
    /// Wartosc tekstowa weba (`'miedz'`, `'zelazo'`, ...).
    pub const fn key(self) -> &'static str {
        match self {
            Self::Miedz => "miedz",
            Self::Zelazo => "zelazo",
            Self::Glina => "glina",
            Self::Konie => "konie",
            Self::Wegiel => "wegiel",
            Self::Owce => "owce",
            Self::Bydlo => "bydlo",
            Self::Sol => "sol",
            Self::Zloto => "zloto",
            Self::Cyna => "cyna",
        }
    }
}

/// Web `DepositRule` (:12112-:12127). `allowedOn` jako wskaznik funkcji (reguly sa stale).
#[derive(Debug, Clone, Copy)]
pub struct DepositRule {
    pub id: DepositId,
    /// Web `nakladka: Nakladka | null` (`None` = uzywamy pola `zloze`).
    pub nakladka: Option<Nakladka>,
    /// Web `allowedOn(hex)`.
    pub allowed_on: fn(&TerrainHex) -> bool,
    /// Web `requiresCoastalLand?` (brak = `false`).
    pub requires_coastal_land: bool,
    /// Rzadkosc 0..1.
    pub rarity: f64,
}

/// Wycinek `HexWithZloze` poza `TerrainHex`: `zloze` i `zlozeMinEra` jednego heksa.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct HexDeposit {
    /// Web `hex.zloze` (`None` = pole nieustawione / skasowane).
    pub zloze: Option<String>,
    /// Web `hex.zlozeMinEra` (`None` = `== null`).
    pub zloze_min_era: Option<f64>,
}

/// Web pola `zloze`/`zlozeMinEra` wszystkich heksow: mapa klucz `"q,r"` -> [`HexDeposit`].
#[derive(Debug, Clone, Default, PartialEq)]
pub struct DepositMeta {
    map: HashMap<String, HexDeposit>,
}

impl DepositMeta {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn get(&self, key: &str) -> Option<&HexDeposit> {
        self.map.get(key)
    }

    /// Web `hex.zloze` (nazwa zloza).
    pub fn zloze(&self, key: &str) -> Option<&str> {
        self.map.get(key).and_then(|d| d.zloze.as_deref())
    }

    /// Web `hex.zlozeMinEra`.
    pub fn min_era(&self, key: &str) -> Option<f64> {
        self.map.get(key).and_then(|d| d.zloze_min_era)
    }

    /// Web `hex.zloze = value`.
    pub fn set_zloze(&mut self, key: &str, value: &str) {
        self.map.entry(key.to_string()).or_default().zloze = Some(value.to_string());
    }

    /// Web `hex.zlozeMinEra = value`.
    pub fn set_min_era(&mut self, key: &str, value: f64) {
        self.map.entry(key.to_string()).or_default().zloze_min_era = Some(value);
    }

    /// Web `delete hex.zloze` (`zlozeMinEra` zostaje).
    pub fn delete_zloze(&mut self, key: &str) {
        if let Some(d) = self.map.get_mut(key) {
            d.zloze = None;
        }
    }

    /// Finishes the web `delete hex.zloze` of functions that only see [`HexRecord`] (relief, coast,
    /// Earth template: they clear `has_deposit`): drops the name of every deposit whose hex no longer
    /// has the marker. `zlozeMinEra` stays, as in the web.
    ///
    /// Pin lines of the replayed web deletions (`delete (hex as HexWithZloze).zloze`,
    /// gen-helpers.ts @07d2fbd72): 2115, 2225, 2262, 2596, 2908, 2914, 3020, 3026, 3058, 3128,
    /// 3138, 3329, 3335, 3403, 3408, 4063, 4093, 4297, 4329, 4355, 4459, 4864, 4900, 4927, 5046,
    /// 5087, 5133, 5375.
    /// Lines 12347 (`prepareTerrainForDeposit`), 12614 (`stripDepositsFromWater`) and 12663
    /// (`relocateForestHorses`) take `DepositMeta` directly and are not replayed here.
    pub fn sync_deleted(&mut self, hexes: &HexRecord) {
        for (key, deposit) in &mut self.map {
            if deposit.zloze.is_some() && !hexes.get(key).is_some_and(|h| h.has_deposit) {
                deposit.zloze = None;
            }
        }
    }

    /// Web `Boolean(hex.zloze)`: obecne i niepuste (pusty napis jest falsy).
    pub fn has_zloze(&self, key: &str) -> bool {
        self.zloze(key).is_some_and(|z| !z.is_empty())
    }
}

/// Web `throw new Error('Brak reguły złoża: <id>')` z `depositRuleById` (:12290).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MissingDepositRule(pub &'static str);

impl fmt::Display for MissingDepositRule {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "Brak reguły złoża: {}", self.0)
    }
}

impl std::error::Error for MissingDepositRule {}

// ---------------------------------------------------------------------------------------------
// Reguly (gen-helpers.ts:12130-12207)
// ---------------------------------------------------------------------------------------------

fn dry_hills(h: &TerrainHex) -> bool {
    is_dry_land_terrain(h.terrain) && h.terrain == Terrain::Hills
}

fn dry_mountains(h: &TerrainHex) -> bool {
    is_dry_land_terrain(h.terrain) && h.terrain == Terrain::Mountains
}

fn dry_with_river(h: &TerrainHex) -> bool {
    is_dry_land_terrain(h.terrain) && h.river_present
}

fn dry_plains(h: &TerrainHex) -> bool {
    is_dry_land_terrain(h.terrain) && h.terrain == Terrain::Plains
}

fn dry_land(h: &TerrainHex) -> bool {
    is_dry_land_terrain(h.terrain)
}

fn dry_hills_or_mountains(h: &TerrainHex) -> bool {
    is_dry_land_terrain(h.terrain)
        && (h.terrain == Terrain::Hills || h.terrain == Terrain::Mountains)
}

/// Web `BASE_DEPOSIT_RULES` (:12130-:12201); kolejnosc wazna (pierwsza pasujaca regula z udanym rzutem).
fn base_deposit_rules() -> [DepositRule; 8] {
    [
        DepositRule {
            id: DepositId::Miedz,
            nakladka: None,
            allowed_on: dry_hills,
            requires_coastal_land: false,
            rarity: 0.10,
        },
        DepositRule {
            id: DepositId::Zelazo,
            nakladka: None,
            allowed_on: dry_mountains,
            requires_coastal_land: false,
            rarity: 0.08,
        },
        DepositRule {
            id: DepositId::Glina,
            nakladka: Some(Nakladka::ZlozeGliny),
            allowed_on: dry_with_river,
            requires_coastal_land: false,
            rarity: 0.30,
        },
        DepositRule {
            id: DepositId::Konie,
            nakladka: Some(Nakladka::ZlozeKonia),
            allowed_on: dry_plains,
            requires_coastal_land: false,
            rarity: 0.10,
        },
        DepositRule {
            id: DepositId::Wegiel,
            nakladka: None,
            allowed_on: dry_mountains,
            requires_coastal_land: false,
            rarity: 0.10,
        },
        DepositRule {
            id: DepositId::Sol,
            nakladka: None,
            allowed_on: dry_land,
            requires_coastal_land: true,
            rarity: 0.12,
        },
        DepositRule {
            id: DepositId::Zloto,
            nakladka: None,
            allowed_on: dry_hills_or_mountains,
            requires_coastal_land: false,
            rarity: 0.03,
        },
        DepositRule {
            id: DepositId::Cyna,
            nakladka: None,
            allowed_on: dry_hills_or_mountains,
            requires_coastal_land: false,
            rarity: 0.02,
        },
    ]
}

fn map_gen_params() -> &'static MapGenParamsFile {
    static PARAMS: OnceLock<MapGenParamsFile> = OnceLock::new();
    PARAMS.get_or_init(|| {
        parse_map_gen_params().expect("map-gen-params.json (zalaczony) jest poprawny")
    })
}

/// Web `mapGenAllDepositRarities()` (map-gen-params-loader.ts:245) dla znanych regul: wartosc z danych, gdy
/// `typeof === 'number'` i `>= 0`; inaczej `FALLBACK_DEPOSIT_RARITY` weba (tu: wartosc bazowa reguly).
fn data_rarity(id: DepositId, fallback: f64) -> f64 {
    let r = &map_gen_params().deposit_rules;
    let from_data = match id {
        DepositId::Miedz => r.miedz.rarity,
        DepositId::Zelazo => r.zelazo.rarity,
        DepositId::Glina => r.glina.rarity,
        DepositId::Konie => r.konie.rarity,
        DepositId::Wegiel => r.wegiel.rarity,
        DepositId::Sol => r.sol.rarity,
        DepositId::Zloto => r.zloto.rarity,
        DepositId::Cyna => r.cyna.rarity,
        DepositId::Owce | DepositId::Bydlo => return fallback,
    };
    if from_data >= 0.0 {
        from_data
    } else {
        fallback
    }
}

/// Web `DEPOSIT_RULES` (:12204-:12207): `BASE_DEPOSIT_RULES` z rzadkoscia z danych (`map-gen-params.json`).
pub fn deposit_rules() -> &'static [DepositRule] {
    static RULES: OnceLock<Vec<DepositRule>> = OnceLock::new();
    RULES.get_or_init(|| {
        base_deposit_rules()
            .into_iter()
            .map(|mut rule| {
                rule.rarity = data_rarity(rule.id, rule.rarity);
                rule
            })
            .collect()
    })
}

/// Web `FAIR_PLAY_DEPOSIT_IDS` (:12286).
pub const FAIR_PLAY_DEPOSIT_IDS: [DepositId; 4] = [
    DepositId::Zelazo,
    DepositId::Miedz,
    DepositId::Glina,
    DepositId::Cyna,
];

// ---------------------------------------------------------------------------------------------
// placeDeposits (:12224-:12281)
// ---------------------------------------------------------------------------------------------

/// Licznik zloz per typ w kolejnosci kluczy weba (`miedz, zelazo, glina, konie, wegiel, owce, bydlo, sol,
/// zloto, cyna`).
pub type DepositCounts = [(&'static str, i64); 10];

fn empty_counts() -> DepositCounts {
    [
        ("miedz", 0),
        ("zelazo", 0),
        ("glina", 0),
        ("konie", 0),
        ("wegiel", 0),
        ("owce", 0),
        ("bydlo", 0),
        ("sol", 0),
        ("zloto", 0),
        ("cyna", 0),
    ]
}

/// Strumien `mulberry32(seed)` weba (`seed >>> 0`).
struct Mulberry32 {
    state: u32,
    calls: u64,
}

impl Mulberry32 {
    fn new(seed: u32) -> Self {
        Self {
            state: seed,
            calls: 0,
        }
    }

    fn next(&mut self) -> f64 {
        let (state, out) = mulberry32_step(self.state);
        self.state = state;
        self.calls += 1;
        mulberry32_unit(out)
    }
}

/// Web `nakladkaBlocksDepositSpawn` (:12316): ruda/glina itd. blokuja, las i brak - nie.
pub fn nakladka_blocks_deposit_spawn(nakladka: Nakladka) -> bool {
    nakladka != Nakladka::Brak && nakladka != Nakladka::Las
}

/// Web `applyDepositToHex` (:12329). `key` = klucz `"q,r"` heksa (adresuje `meta`).
pub fn apply_deposit_to_hex(
    hex: &mut TerrainHex,
    meta: &mut DepositMeta,
    key: &str,
    rule: &DepositRule,
) {
    if hex.overlay == Nakladka::Las {
        meta.set_zloze(key, rule.id.key());
        hex.has_deposit = true;
    } else if let Some(n) = rule.nakladka {
        hex.overlay = n;
    } else {
        meta.set_zloze(key, rule.id.key());
        hex.has_deposit = true;
    }
    if rule.id == DepositId::Miedz && meta.min_era(key).is_none() {
        meta.set_min_era(key, 2.0);
    }
    if rule.id == DepositId::Zelazo && meta.min_era(key).is_none() {
        meta.set_min_era(key, 3.0);
    }
}

/// Web `placeDeposits(hexes, seed, rules, resourceMult, baselineMult)` (:12224). Mutuje `hexes`/`meta`.
/// `seed` to liczba JS (`seed ^ 0x9e3779b9` = `ToInt32`). Zwraca liczniki per typ.
pub fn place_deposits(
    hexes: &mut HexRecord,
    meta: &mut DepositMeta,
    seed: f64,
    rules: &[DepositRule],
    resource_mult: f64,
    baseline_mult: f64,
) -> DepositCounts {
    place_deposits_counted(hexes, meta, seed, rules, resource_mult, baseline_mult).0
}

/// To samo co [`place_deposits`], dodatkowo zwraca liczbe wywolan `rand()` wlasnego strumienia
/// (weryfikacja zgodnosci liczby losowan z webem w testach).
pub fn place_deposits_counted(
    hexes: &mut HexRecord,
    meta: &mut DepositMeta,
    seed: f64,
    rules: &[DepositRule],
    resource_mult: f64,
    baseline_mult: f64,
) -> (DepositCounts, u64) {
    let mut rng = Mulberry32::new((js_to_int32(seed) ^ 0x9e37_79b9_u32 as i32) as u32);

    // Deterministyczna kolejnosc iteracji: klucze "q,r" sortowane numerycznie (stabilnie).
    let mut keys: Vec<String> = hexes.keys().cloned().collect();
    keys.sort_by(|a, b| {
        let (aq, ar) = parse_hex_key(a);
        let (bq, br) = parse_hex_key(b);
        if aq != bq {
            aq.partial_cmp(&bq).unwrap_or(std::cmp::Ordering::Equal)
        } else {
            ar.partial_cmp(&br).unwrap_or(std::cmp::Ordering::Equal)
        }
    });

    let mut counts = empty_counts();

    for key in &keys {
        {
            let Some(hex) = hexes.get(key) else { continue };
            // Web: `if (hex.zloze) continue;` (truthy).
            if hex.has_deposit || meta.has_zloze(key) {
                continue;
            }
            // Las nie blokuje zloza; inne nakladki tak.
            if nakladka_blocks_deposit_spawn(hex.overlay) {
                continue;
            }
            // Woda nigdy nie dostaje zloza.
            if is_water_terrain_local(hex.terrain) {
                continue;
            }
        }
        let (dep_q, dep_r) = {
            let (q, r) = parse_hex_key(key);
            (q as i64, r as i64)
        };
        for rule in rules {
            let hex = hexes.get(key).expect("klucz z listy kluczy");
            if !(rule.allowed_on)(hex) {
                continue;
            }
            // C-MAP-SOL-ZIEMIA=B: regula "lad przy wybrzezu" (sol).
            if rule.requires_coastal_land && !is_coastal_land_hex(hexes, dep_q, dep_r) {
                continue;
            }
            // Rzut PRNG dla kazdej pasujacej reguly.
            if rng.next() < (rule.rarity * baseline_mult * resource_mult).min(1.0) {
                let hex = hexes.get_mut(key).expect("klucz z listy kluczy");
                apply_deposit_to_hex(hex, meta, key, rule);
                if let Some(slot) = counts.iter_mut().find(|(k, _)| *k == rule.id.key()) {
                    slot.1 += 1;
                }
                break; // jedno zloze na heks
            }
        }
    }

    // Metadane epoki dla metali (E-P0-04/05), po WSZYSTKICH heksach z `zloze` (kolejnosc bez znaczenia).
    let with_zloze: Vec<String> = hexes
        .keys()
        .filter(|k| meta.has_zloze(k))
        .cloned()
        .collect();
    for key in with_zloze {
        let z = meta.zloze(&key).unwrap_or_default().trim().to_lowercase();
        if z == "miedz" && meta.min_era(&key).is_none() {
            meta.set_min_era(&key, 2.0);
        }
        if z == "zelazo" && meta.min_era(&key).is_none() {
            meta.set_min_era(&key, 3.0);
        }
    }

    (counts, rng.calls)
}

// ---------------------------------------------------------------------------------------------
// Wymuszanie zloz w komorce (:12290-:12445)
// ---------------------------------------------------------------------------------------------

/// Web `depositRuleById` (:12290): regula z `DEPOSIT_RULES` albo blad (dla `owce`/`bydlo`).
pub fn deposit_rule_by_id(id: DepositId) -> Result<&'static DepositRule, MissingDepositRule> {
    deposit_rules()
        .iter()
        .find(|r| r.id == id)
        .ok_or(MissingDepositRule(id.key()))
}

/// Web `hexCarriesDepositType` (:12296).
pub fn hex_carries_deposit_type(
    hex: &TerrainHex,
    meta: &DepositMeta,
    key: &str,
    id: DepositId,
) -> Result<bool, MissingDepositRule> {
    if meta.zloze(key) == Some(id.key()) {
        return Ok(true);
    }
    let rule = deposit_rule_by_id(id)?;
    if let Some(n) = rule.nakladka {
        return Ok(hex.overlay == n);
    }
    Ok(false)
}

/// Web `cellCarriesDepositType` (:12303).
pub fn cell_carries_deposit_type(
    cell_land: &[(i64, i64)],
    hexes: &HexRecord,
    meta: &DepositMeta,
    id: DepositId,
) -> Result<bool, MissingDepositRule> {
    for &(q, r) in cell_land {
        let key = hex_key(q, r);
        if let Some(hex) = hexes.get(&key) {
            if hex_carries_deposit_type(hex, meta, &key, id)? {
                return Ok(true);
            }
        }
    }
    Ok(false)
}

/// Web `hexCanAcceptDeposit` (:12320).
pub fn hex_can_accept_deposit(
    hex: &TerrainHex,
    meta: &DepositMeta,
    key: &str,
    rule: &DepositRule,
) -> bool {
    if is_water_terrain_local(hex.terrain) {
        return false;
    }
    if hex.has_deposit || meta.has_zloze(key) {
        return false;
    }
    if nakladka_blocks_deposit_spawn(hex.overlay) {
        return false;
    }
    (rule.allowed_on)(hex)
}

/// Web `forceDepositOnHex` (:12341).
pub fn force_deposit_on_hex(
    hex: &mut TerrainHex,
    meta: &mut DepositMeta,
    key: &str,
    rule: &DepositRule,
) {
    apply_deposit_to_hex(hex, meta, key, rule);
}

/// Web `prepareTerrainForDeposit` (:12345): czysci nakladke i `zloze`, wymusza teren pod zloze.
pub fn prepare_terrain_for_deposit(
    hex: &mut TerrainHex,
    meta: &mut DepositMeta,
    key: &str,
    rule: &DepositRule,
) {
    hex.overlay = Nakladka::Brak;
    meta.delete_zloze(key);
    hex.has_deposit = false;
    match rule.id {
        DepositId::Zelazo | DepositId::Wegiel => hex.terrain = Terrain::Mountains,
        DepositId::Miedz | DepositId::Owce | DepositId::Cyna => hex.terrain = Terrain::Hills,
        DepositId::Konie => hex.terrain = Terrain::Plains,
        DepositId::Bydlo => hex.terrain = Terrain::Grassland,
        // glina i sol nie wymuszaja terenu (TEMAT 12 / C-MAP-SOL-ZIEMIA=B); zloto: `default` weba.
        DepositId::Glina | DepositId::Sol | DepositId::Zloto => {}
    }
}

/// Web `pickDepositBootstrapHex` (:12377): najwyzszy `rand()`; mutuje teren wybranego heksa.
pub fn pick_deposit_bootstrap_hex(
    land: &[(i64, i64)],
    hexes: &mut HexRecord,
    meta: &mut DepositMeta,
    rule: &DepositRule,
    rand: &mut dyn FnMut() -> f64,
) -> Option<(i64, i64)> {
    let mut ranked: Vec<(i64, i64, f64)> = Vec::new();
    for &(q, r) in land {
        let Some(hex) = hexes.get(&hex_key(q, r)) else {
            continue;
        };
        if is_water_terrain_local(hex.terrain) {
            continue;
        }
        if rule.id == DepositId::Glina && !(rule.allowed_on)(hex) {
            continue;
        }
        ranked.push((q, r, rand()));
    }
    ranked.sort_by(|a, b| b.2.partial_cmp(&a.2).unwrap_or(std::cmp::Ordering::Equal));
    let &(q, r, _) = ranked.first()?;
    let key = hex_key(q, r);
    let hex = hexes.get_mut(&key).expect("heks wybrany z mapy");
    prepare_terrain_for_deposit(hex, meta, &key, rule);
    Some((q, r))
}

/// Web `pickDepositForceHex` (:12423): ranking z bonusem dla gliny (rzeka +2, laka +1) i szumem `rand()*0.2`.
pub fn pick_deposit_force_hex(
    land: &[(i64, i64)],
    hexes: &HexRecord,
    meta: &DepositMeta,
    rule: &DepositRule,
    rand: &mut dyn FnMut() -> f64,
) -> Option<(i64, i64)> {
    let mut ranked: Vec<(i64, i64, f64)> = Vec::new();
    for &(q, r) in land {
        let key = hex_key(q, r);
        let Some(hex) = hexes.get(&key) else { continue };
        if !hex_can_accept_deposit(hex, meta, &key, rule) {
            continue;
        }
        let mut score = 0.0_f64;
        if rule.id == DepositId::Glina && hex.river_present {
            score += 2.0;
        }
        if rule.id == DepositId::Glina && hex.terrain == Terrain::Grassland {
            score += 1.0;
        }
        score += rand() * 0.2;
        ranked.push((q, r, score));
    }
    ranked.sort_by(|a, b| b.2.partial_cmp(&a.2).unwrap_or(std::cmp::Ordering::Equal));
    ranked.first().map(|&(q, r, _)| (q, r))
}

/// Web `forceDepositInCell` (:12408): `false` gdy komorka ma juz zloze tego typu albo brak miejsca.
pub fn force_deposit_in_cell(
    land: &[(i64, i64)],
    hexes: &mut HexRecord,
    meta: &mut DepositMeta,
    id: DepositId,
    rand: &mut dyn FnMut() -> f64,
) -> Result<bool, MissingDepositRule> {
    if cell_carries_deposit_type(land, hexes, meta, id)? {
        return Ok(false);
    }
    let rule = deposit_rule_by_id(id)?;
    let mut spot = pick_deposit_force_hex(land, hexes, meta, rule, rand);
    if spot.is_none() {
        spot = pick_deposit_bootstrap_hex(land, hexes, meta, rule, rand);
    }
    let Some((q, r)) = spot else { return Ok(false) };
    let key = hex_key(q, r);
    let hex = hexes.get_mut(&key).expect("heks wybrany z mapy");
    force_deposit_on_hex(hex, meta, &key, rule);
    Ok(true)
}

/// Web `cellHasForest` (:12447).
pub fn cell_has_forest(cell_land: &[(i64, i64)], hexes: &HexRecord) -> bool {
    cell_land.iter().any(|&(q, r)| {
        hexes
            .get(&hex_key(q, r))
            .is_some_and(|h| h.overlay == Nakladka::Las)
    })
}

/// Web `depositGridCoverageRatio` (:12457): ulamek komorek z pelnym pakietem zloz `required`.
pub fn deposit_grid_coverage_ratio(
    mass_land_keys: &[String],
    hexes: &HexRecord,
    meta: &DepositMeta,
    cell_size: f64,
    required: &[DepositId],
) -> Result<f64, MissingDepositRule> {
    // `new Set(massLandKeys)`: duplikaty znikaja, kolejnosc pierwszego wystapienia zostaje.
    let mut seen: HashSet<&str> = HashSet::new();
    let mass_set: Vec<String> = mass_land_keys
        .iter()
        .filter(|k| seen.insert(k.as_str()))
        .cloned()
        .collect();
    let min_land = min_land_hexes_for_fair_play_cell(cell_size);
    let mut need = 0_i64;
    let mut hit = 0_i64;
    for (_, land) in land_hexes_by_coverage_cell(&mass_set, cell_size) {
        if !cell_can_host_deposit_package(&land, hexes, min_land) {
            continue;
        }
        need += 1;
        let mut ok = true;
        for &id in required {
            if !cell_carries_deposit_type(&land, hexes, meta, id)? {
                ok = false;
                break;
            }
        }
        if ok {
            hit += 1;
        }
    }
    Ok(if need > 0 {
        hit as f64 / need as f64
    } else {
        1.0
    })
}
