//! R-CLAUDE-TURA-AI-C-20261221 (runda 2): wybor badania AI jak web.
//!
//! Zrodlo: web pin `07d2fbd72`, `gra/src/game/ai.ts` `chooseAIResearch` (`:859`) + `scoreTech` (`:735`),
//! wpiecie `runAiResearchForOwner` (`gra/src/main.ts:34917`, wolane przed petla decyzji AI `:38990`),
//! bramki `researchGatesMet` (`gra/src/game/research.ts:234`).
//!
//! ## Zakres
//! - [`choose_ai_research`]: czysta funkcja, 1:1 z webem (premie, bramki epok/tierow/budynku/ulepszenia,
//!   remis wygrywa PIERWSZY tech w kolejnosci danych, bo web uzywa `s > bestScore`).
//! - [`run_ai_research_selection`]: wpiecie w faze AI (przed decyzjami, jak web) - zapisuje wybrany tech w
//!   `stores.ai_research_current_by_owner` (web `aiBadanaByOwner`); wybor jest powtarzany tylko gdy
//!   poprzedni przestal byc dostepny (`badanaStillValid`).
//!
//! ## Jawna DECISION (luka calego portu, nie tej czesci)
//! Stan sesji NIE ma puli Nauki AI (web `aiNaukaPoolByOwner`, dopisywana z ekonomii miast `main.ts:38995+`)
//! ani ekonomii miast (`PlayableState` nie symuluje badan: `playable.rs` doc `PlayableStores`). Bez puli
//! `researchStep` nie ma czego konsumowac, wiec AI WYBIERA technologie, ale jej nie KONCZY - zbior
//! `researched_techs_by_owner` zmienia sie tylko przez zapis stanu. Domkniecie: osobny temat z ekonomia nauki
//! AI (pula + `researchStep`, `player.rs` ma `research_step`).

use std::collections::BTreeSet;
use std::sync::OnceLock;

use crate::data::buildings_tech::{parse_buildings, parse_tech, Technologia};
use crate::domain::playable::PlayableState;
use crate::domain::player::{tempo_gry_from_speed, PlayerRules, ResearchCompletion, ResearchGate};
use crate::domain::Difficulty;
use crate::domain::PlayerId;

/// Web `AIResearchOpts` (`ai.ts:690`); `mods` jest w webie ignorowane, `techData` to argument funkcji.
#[derive(Default)]
pub struct AiResearchOpts<'a> {
    /// Liczba miast AI (`earlyPhase = < 3`, domyslnie 1 = faza wczesna).
    pub my_cities_count: Option<usize>,
    pub under_threat: bool,
    /// Zbudowane budynki w calym imperium (id).
    pub all_built_buildings: Vec<String>,
    /// Bramka budynku/ulepszenia (web `researchGate`).
    pub gate: Option<&'a dyn ResearchGate>,
}

/// Web `EmpireResearchGate` (`research.ts:151`): budynki imperium + klucze ulepszen terenu.
pub struct EmpireResearchGate {
    pub built_ids: BTreeSet<String>,
    /// (id, nazwa) wszystkich budynkow z danych.
    pub buildings: Vec<(String, String)>,
    pub improvement_keys: BTreeSet<String>,
}

fn is_no_requirement(lowered: &str) -> bool {
    matches!(
        lowered,
        "" | "-" | "\u{2014}" | "\u{2013}" | "brak" | "none"
    )
}

/// Web `slugifyImprovementLabel` (`research.ts:199`).
pub fn slugify_improvement_label(label: &str) -> String {
    let mapped: String = label
        .trim()
        .to_lowercase()
        .chars()
        .map(|c| match c {
            'ą' => 'a',
            'ć' => 'c',
            'ę' => 'e',
            'ł' => 'l',
            'ń' => 'n',
            'ó' => 'o',
            'ś' => 's',
            'ź' | 'ż' => 'z',
            other => other,
        })
        .collect();
    let mut out = String::new();
    let mut pending_sep = false;
    for c in mapped.chars() {
        if c.is_ascii_lowercase() || c.is_ascii_digit() {
            if pending_sep && !out.is_empty() {
                out.push('_');
            }
            pending_sep = false;
            out.push(c);
        } else {
            pending_sep = true;
        }
    }
    out
}

impl EmpireResearchGate {
    /// Web `resolveRequiredBuildingId` (`research.ts:164`); `None` = brak wymagania.
    fn resolve_required(&self, label: &str) -> Option<String> {
        let raw = label.trim();
        if is_no_requirement(&raw.to_lowercase()) {
            return None;
        }
        for (id, nazwa) in &self.buildings {
            if id == raw || nazwa.trim() == raw {
                return Some(id.clone());
            }
        }
        let lower = raw.to_lowercase();
        for (id, nazwa) in &self.buildings {
            if id.to_lowercase() == lower || nazwa.trim().to_lowercase() == lower {
                return Some(id.clone());
            }
        }
        Some(raw.to_owned())
    }
}

impl ResearchGate for EmpireResearchGate {
    fn gates_met(&self, tech: &Technologia) -> bool {
        // buildingGateMet
        if let Some(label) = &tech.wymagany_budynek {
            let trimmed = label.trim();
            if !is_no_requirement(&trimmed.to_lowercase()) {
                if let Some(req) = self.resolve_required(trimmed) {
                    if !self.built_ids.contains(&req) {
                        return false;
                    }
                }
            }
        }
        // improvementGateMet
        if let Some(label) = &tech.wymagane_ulepszenie {
            let trimmed = label.trim();
            if !is_no_requirement(&trimmed.to_lowercase()) {
                let wanted = slugify_improvement_label(trimmed);
                if !wanted.is_empty() && !self.improvement_keys.contains(&wanted) {
                    return false;
                }
            }
        }
        true
    }
}

/// Web `parsePrereqs` z `ai.ts:716` (lokalna kopia, bez `none` poza lista weba).
fn parse_prereqs_ai(expr: &str) -> Vec<String> {
    let t = expr.trim();
    if t.is_empty() || matches!(t, "-" | "\u{2014}" | "\u{2013}") || t.to_lowercase() == "brak" {
        return Vec::new();
    }
    t.split('+')
        .map(|s| s.trim().to_owned())
        .filter(|s| !s.is_empty())
        .collect()
}

/// Web `scoreTech` (`ai.ts:735`); `None` = `-Infinity` (nigdy nie wybierany).
fn score_tech(
    rules: &PlayerRules,
    tech: &Technologia,
    techs: &[Technologia],
    done: &BTreeSet<String>,
    opts: &AiResearchOpts<'_>,
) -> Option<i64> {
    if done.contains(&tech.technologia) {
        return None;
    }
    if !parse_prereqs_ai(&tech.wymaga_prereq)
        .iter()
        .all(|p| done.contains(p))
    {
        return None;
    }
    if !rules.epoch_gate_met(tech, techs, done) || !rules.epoch_tier_gate_met(tech, techs, done) {
        return None;
    }
    if let Some(g) = opts.gate {
        if !g.gates_met(tech) {
            return None;
        }
    }
    let early = opts.my_cities_count.unwrap_or(1) < 3;
    let threat = opts.under_threat;
    let built = |a: &str, b: &str| opts.all_built_buildings.iter().any(|x| x == a || x == b);
    let unlocks = tech
        .odblokowuje_budynek
        .as_deref()
        .unwrap_or("")
        .to_lowercase();
    let has = |s: &str| unlocks.contains(s);
    let koszt = if tech.koszt_nauki > 0 {
        tech.koszt_nauki
    } else {
        10 + (tech.poziom - 1).max(0) * 4
    };
    let name = tech.technologia.as_str();
    let mut score: i64 = 0;
    if has("spichlerz") && !built("spichlerz", "Spichlerz") {
        score += 120;
    }
    if has("cegielnia") && !built("cegielnia", "Cegielnia") {
        score += 80;
    }
    if has("koszary") || has("jednostki bron") || has("konnica") || has("lucznik") || has("huta") {
        score += if threat {
            100
        } else if early {
            40
        } else {
            80
        };
    }
    if has("mury") || has("mury_kamienne") {
        score += 30;
    }
    if has("tartak")
        || has("targowisko")
        || has("emporion")
        || has("akwedukt")
        || has("biblioteka")
        || has("studnia")
        || has("pasterstwo")
    {
        score += if early { 50 } else { 70 };
    }
    if has("drogi") || has("rydwan") || has("statki") || has("port") {
        score += if early { 60 } else { 40 };
    }
    if has("farm") || has("pastwisko") || has("pasterstw") {
        score += if early { 55 } else { 25 };
    }
    if name == "Pismo" {
        score += if early { 20 } else { 50 };
    }
    if name == "Brazownictwo" || name == "Brązownictwo" {
        score += if threat {
            90
        } else if early {
            70
        } else {
            50
        };
    }
    if name == "Hutnictwo żelaza" {
        score += (if threat {
            100
        } else if early {
            40
        } else {
            80
        }) + if early { 60 } else { 40 };
    }
    if name == "Wojskowosc" || name == "Wojskowość" {
        score += if threat {
            95
        } else if early {
            35
        } else {
            75
        };
    }
    score += 10;
    score += (30 - koszt).max(0);
    Some(score)
}

/// Web `chooseAIResearch` (`ai.ts:859`): najlepszy tech do badania lub `None`.
pub fn choose_ai_research(
    rules: &PlayerRules,
    techs: &[Technologia],
    done: &BTreeSet<String>,
    opts: &AiResearchOpts<'_>,
) -> Option<String> {
    let mut best: Option<(i64, &Technologia)> = None;
    for tech in techs {
        if let Some(s) = score_tech(rules, tech, techs, done, opts) {
            if best.is_none_or(|(b, _)| s > b) {
                best = Some((s, tech));
            }
        }
    }
    best.map(|(_, t)| t.technologia.clone())
}

/// Bramka imperium wlasciciela z danych stanu sesji (web `researchGateForOwner`, `main.ts:4013`).
pub fn empire_gate_for_owner(state: &PlayableState, owner: PlayerId) -> EmpireResearchGate {
    let mut built_ids = BTreeSet::new();
    for city in state.cities.iter().filter(|c| c.owner_id == owner) {
        if let Some(list) = state.stores.buildings_by_city.get(&city.id.get()) {
            built_ids.extend(list.iter().cloned());
        }
    }
    // Web `empireImprovementKeysForOwner`: unia WSZYSTKICH polozonych ulepszen (bez podzialu na wlasciciela).
    let mut improvement_keys = BTreeSet::new();
    for imp in &state.map.improvements {
        if let Some(k) = &imp.ulepszenie {
            improvement_keys.insert(k.clone());
        }
        if let Some(layers) = &imp.ulepszenia {
            improvement_keys.extend(layers.iter().cloned());
        }
    }
    let buildings = parse_buildings()
        .map(|list| list.into_iter().map(|b| (b.id, b.nazwa)).collect())
        .unwrap_or_default();
    EmpireResearchGate {
        built_ids,
        buildings,
        improvement_keys,
    }
}

/// Wejscie wyboru badania (web `runAiResearchForOwner` `main.ts:34917`: `badanaStillValid` + `chooseAIResearch`).
pub struct OwnerResearchContext<'a> {
    pub rules: &'a PlayerRules,
    pub techs: &'a [Technologia],
    pub gate: &'a EmpireResearchGate,
    /// Liczba miast wlasciciela (web `myCitiesCount`).
    pub my_cities: usize,
    /// Zbudowane budynki w calym imperium (web `allBuiltBuildings`).
    pub all_built: Vec<String>,
}

/// Stan badan jednego wlasciciela AI (web `aiNaukaPoolByOwner` / `aiBadanaByOwner` / zbior ukonczonych).
#[derive(Debug, Clone, Default, PartialEq)]
pub struct OwnerResearchState {
    pub pool: f64,
    pub done: BTreeSet<String>,
    pub current: Option<String>,
}

/// Wybor aktualnego badania (web `main.ts:34921-34934`): zachowaj poprzednie, dopoki jest dostepne
/// (`badanaStillValid`), inaczej `chooseAIResearch`. Zwraca nowy `current`.
pub fn select_current_research(
    ctx: &OwnerResearchContext<'_>,
    done: &BTreeSet<String>,
    current: Option<&String>,
) -> Option<String> {
    if let Some(cur) = current {
        let still_valid = !done.contains(cur)
            && ctx
                .rules
                .available_techs(ctx.techs, done, Some(ctx.gate))
                .iter()
                .any(|t| &t.technologia == cur);
        if still_valid {
            return Some(cur.clone());
        }
    }
    let opts = AiResearchOpts {
        my_cities_count: Some(ctx.my_cities),
        under_threat: false,
        all_built_buildings: ctx.all_built.clone(),
        gate: Some(ctx.gate),
    };
    choose_ai_research(ctx.rules, ctx.techs, done, &opts)
}

/// Cala `runAiResearchForOwner` (web `main.ts:34917-34970`) dla jednego wlasciciela: wybor badania, potem
/// `researchStep` na `PlayerState` zlozonym z puli (`nauka`), zbioru ukonczonych i wybranego celu; wynik
/// (pula, ukonczone, `badana`) wraca do `research`. `tempo` = `PlayerState.tempoGry` (web uzywa tempa
/// czlowieka, `player.tempoGry`), `difficulty` = `_menuDifficulty`. Pozostale pola `PlayerState` web
/// zeruje/ustawia stalymi (`researchQueue: []`, `skarbiec: 0`); `era` nie wchodzi do kosztu ani wyboru.
/// Zwraca ukonczone technologie tej tury.
pub fn run_owner_research(
    ctx: &OwnerResearchContext<'_>,
    research: &mut OwnerResearchState,
    tempo: &str,
    difficulty: Difficulty,
) -> Vec<ResearchCompletion> {
    research.current = select_current_research(ctx, &research.done, research.current.as_ref());
    let mut ai_state = ctx.rules.create_player_state_for_speed("");
    ai_state.skarbiec = 0.0;
    ai_state.nauka = research.pool;
    ai_state.zbadane = research.done.clone();
    ai_state.badana = research.current.clone();
    ai_state.player_research_target_id = research.current.clone();
    ai_state.research_queue = Vec::new();
    ai_state.tempo_gry = tempo.to_owned();
    // Web wywoluje `researchStep` bez obslugi bledu; brak kosztu w tabeli nie zdarza sie na danych gry
    // (Err zostawia stan nietkniety - pula nadal rosnie, badanie czeka).
    let completed = ctx
        .rules
        .research_step(&mut ai_state, ctx.techs, Some(ctx.gate), difficulty)
        .map(|r| r.completed)
        .unwrap_or_default();
    research.pool = ai_state.nauka;
    research.current = ai_state.badana;
    research.done = ai_state.zbadane;
    completed
}

/// Web `difficultyScienceBonusForOwner` (`main.ts`): bonus Nauki trudnosci na ture, wylacznie dla glownych AI
/// (nie miasta-panstwa, nie barbarzyncy); `max(0, trudnosc_poziom{level}_bonus_nauka)`.
pub fn difficulty_science_bonus(level: u8) -> f64 {
    let fallback = match level {
        1 => 0.0,
        2 => 1.0,
        _ => 2.0,
    };
    let key = format!("trudnosc_poziom{level}_bonus_nauka");
    let value = crate::domain::ai_turn_core::ai_param(&key, fallback);
    value.max(0.0)
}

/// Web `isCityStateOwner` (`main.ts:8310`): `simplifiedDiplomacyOwners.has(id) || typCityCopyOwners.has(id)`.
fn is_city_state_owner(state: &PlayableState, owner: PlayerId) -> bool {
    state.start_plan.as_ref().is_some_and(|plan| {
        plan.simplified_diplomacy_owners.contains(&owner)
            || plan.typ_city_copy_owners.contains(&owner)
    })
}

/// Zrodlo Nauki z ekonomii miast AI na ture (web `aiEcon.nauka`, `main.ts:38975`).
///
/// DECISION (luka calego portu): `advance_turn` nie symuluje ekonomii miast (brak liczenia produkcji/nauki
/// miast), wiec dochod Nauki z miast jest tu 0.0. Pula AI rosnie wylacznie o premie trudnosci. Wstrzykniecie
/// dochodu to parametr [`bank_ai_science`] (testy i przyszla ekonomia miast).
pub fn ai_city_economy_science(_state: &PlayableState, _owner: PlayerId) -> f64 {
    0.0
}

/// Dopisanie Nauki do puli wlasciciela (web `aiNaukaPoolByOwner += aiEcon.nauka + bonus`, `main.ts:38985`).
pub fn bank_ai_science(state: &mut PlayableState, owner: PlayerId, income: f64) {
    if income == 0.0 {
        // Web dopisuje takze 0, ale brak wpisu == 0 (`?? 0`): nie tworzymy pustych wpisow.
        return;
    }
    *state
        .economy
        .ai_science_pool_by_owner
        .entry(owner.get())
        .or_insert(0.0) += income;
}

fn research_data() -> Option<&'static (PlayerRules, Vec<Technologia>)> {
    static DATA: OnceLock<Option<(PlayerRules, Vec<Technologia>)>> = OnceLock::new();
    DATA.get_or_init(|| {
        let rules = PlayerRules::load().ok()?;
        let file = parse_tech().ok()?;
        Some((rules, file.technologie))
    })
    .as_ref()
}

fn owner_context<'a>(
    state: &PlayableState,
    rules: &'a PlayerRules,
    techs: &'a [Technologia],
    gate: &'a EmpireResearchGate,
    owner: PlayerId,
) -> OwnerResearchContext<'a> {
    let my_cities = state.cities.iter().filter(|c| c.owner_id == owner).count();
    let all_built: Vec<String> = state
        .cities
        .iter()
        .filter(|c| c.owner_id == owner)
        .flat_map(|c| {
            state
                .stores
                .buildings_by_city
                .get(&c.id.get())
                .cloned()
                .unwrap_or_default()
        })
        .collect();
    OwnerResearchContext {
        rules,
        techs,
        gate,
        my_cities,
        all_built,
    }
}

/// Wybor badania wlasciciela z danych stanu sesji (bez puli; samo `badanaStillValid` + `chooseAIResearch`).
/// Zwraca wybrany tech i zapisuje go w `stores.ai_research_current_by_owner`.
pub fn choose_for_owner(
    state: &mut PlayableState,
    rules: &PlayerRules,
    techs: &[Technologia],
    owner: PlayerId,
) -> Option<String> {
    let done = state
        .stores
        .researched_techs_by_owner
        .get(&owner.get())
        .cloned()
        .unwrap_or_default();
    let gate = empire_gate_for_owner(state, owner);
    let ctx = owner_context(state, rules, techs, &gate, owner);
    let chosen = select_current_research(
        &ctx,
        &done,
        state.stores.ai_research_current_by_owner.get(&owner.get()),
    );
    match &chosen {
        Some(t) => {
            state
                .stores
                .ai_research_current_by_owner
                .insert(owner.get(), t.clone());
        }
        None => {
            state
                .stores
                .ai_research_current_by_owner
                .remove(&owner.get());
        }
    }
    chosen
}

/// Wpiecie w faze AI: dla kazdego wlasciciela AI wybor badania PRZED petla decyzji (web `:38990`).
///
/// R-CLAUDE-TURA-AI-D-A-20261221: wlasciciel z miastami dostaje najpierw dopisanie Nauki do puli (web
/// `main.ts:38985`: `aiNaukaPoolByOwner += aiEcon.nauka + difficultyScienceBonusForOwner`), potem pelny
/// `runAiResearchForOwner` ([`run_owner_research`]): pula jest konsumowana przez `researchStep`, ukonczone
/// technologie trafiaja do `stores.researched_techs_by_owner`. Wlasciciel bez miast tylko wybiera badanie
/// (jak dotad). Zwraca liczbe technologii ukonczonych w tej turze przez wszystkich wlascicieli.
///
/// Znane luki (nie ten temat): `syncOwnerEraFromResearch` (epoka AI z badan - wymaga
/// `computeMainCivEraFromResearch` i cudow), sprawdzenie wyeliminowanego wlasciciela (port nie ma stanu
/// eliminacji). Bonus trudnosci jest bramkowany jak web `difficultyScienceBonusForOwner`: wlasciciel
/// miasto-panstwo (`isCityStateOwner` = `simplifiedDiplomacyOwners` lub `typCityCopyOwners`) dostaje 0.
/// `ai_owner_list` wyklucza tylko kopie typu, wiec bramka dotyczy tez `simplified_diplomacy_owners`
/// niebedacych kopiami.
pub fn run_ai_research_selection(state: &mut PlayableState, owners: &[PlayerId]) -> usize {
    let Some((rules, techs)) = research_data() else {
        return 0;
    };
    let level = crate::domain::ai_turn_core::difficulty_level(&state.params.difficulty);
    let difficulty = crate::domain::playable::replace_difficulty_of(&state.params.difficulty)
        .unwrap_or(Difficulty::Normal);
    let tempo = tempo_gry_from_speed(&state.params.speed);
    let mut completed_total = 0;
    for owner in owners {
        let has_cities = state.cities.iter().any(|c| c.owner_id == *owner);
        if !has_cities {
            choose_for_owner(state, rules, techs, *owner);
            continue;
        }
        let bonus = if is_city_state_owner(state, *owner) {
            0.0
        } else {
            difficulty_science_bonus(level)
        };
        let income = ai_city_economy_science(state, *owner) + bonus;
        bank_ai_science(state, *owner, income);
        let gate = empire_gate_for_owner(state, *owner);
        let ctx = owner_context(state, rules, techs, &gate, *owner);
        let mut research = OwnerResearchState {
            pool: state
                .economy
                .ai_science_pool_by_owner
                .get(&owner.get())
                .copied()
                .unwrap_or(0.0),
            done: state
                .stores
                .researched_techs_by_owner
                .get(&owner.get())
                .cloned()
                .unwrap_or_default(),
            current: state
                .stores
                .ai_research_current_by_owner
                .get(&owner.get())
                .cloned(),
        };
        let completed = run_owner_research(&ctx, &mut research, tempo, difficulty);
        completed_total += completed.len();
        if research.pool == 0.0 {
            state.economy.ai_science_pool_by_owner.remove(&owner.get());
        } else {
            state
                .economy
                .ai_science_pool_by_owner
                .insert(owner.get(), research.pool);
        }
        if !research.done.is_empty()
            || state
                .stores
                .researched_techs_by_owner
                .contains_key(&owner.get())
        {
            state
                .stores
                .researched_techs_by_owner
                .insert(owner.get(), research.done);
        }
        match research.current {
            Some(t) => {
                state
                    .stores
                    .ai_research_current_by_owner
                    .insert(owner.get(), t);
            }
            None => {
                state
                    .stores
                    .ai_research_current_by_owner
                    .remove(&owner.get());
            }
        }
    }
    completed_total
}
