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
use crate::domain::player::{PlayerRules, ResearchGate};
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

/// Czesc `runAiResearchForOwner` (`main.ts:34917`) bez puli Nauki (zob. DECISION w naglowku): wybiera
/// technologie, gdy brak aktualnej albo przestala byc dostepna. Zwraca wybrany tech.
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
    let cities = state.cities.iter().filter(|c| c.owner_id == owner).count();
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
    if let Some(cur) = state.stores.ai_research_current_by_owner.get(&owner.get()) {
        let still_valid = !done.contains(cur)
            && rules
                .available_techs(techs, &done, Some(&gate))
                .iter()
                .any(|t| &t.technologia == cur);
        if still_valid {
            return Some(cur.clone());
        }
    }
    let opts = AiResearchOpts {
        my_cities_count: Some(cities),
        under_threat: false,
        all_built_buildings: all_built,
        gate: Some(&gate),
    };
    let chosen = choose_ai_research(rules, techs, &done, &opts);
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
pub fn run_ai_research_selection(state: &mut PlayableState, owners: &[PlayerId]) {
    static DATA: OnceLock<Option<(PlayerRules, Vec<Technologia>)>> = OnceLock::new();
    let Some((rules, techs)) = DATA
        .get_or_init(|| {
            let rules = PlayerRules::load().ok()?;
            let file = parse_tech().ok()?;
            Some((rules, file.technologie))
        })
        .as_ref()
    else {
        return;
    };
    for owner in owners {
        choose_for_owner(state, rules, techs, *owner);
    }
}
