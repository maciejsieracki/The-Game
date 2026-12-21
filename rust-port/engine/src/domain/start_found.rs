//! R-CLAUDE-SESJA-AI-B-20261220: czyste reguly zalozenia pierwszego miasta gracza i spawnu startowego
//! (liczby jednostek wg trudnosci, tempo ruchu swiata, korekta zaufania miast-panstw).
//!
//! Zrodlo webowe (pin `07d2fbd72`): `gra/src/game/ai-difficulty-bonus.ts:132-160` (liczby jednostek
//! startowych), `gra/src/game/ruch-swiata-tempo.ts:30-40` (mnoznik tempa), `gra/src/game/city-state-difficulty.ts:68-72`
//! (odwrocenie trudnosci miast-panstw), `gra/src/game/diplomacy-layers.ts:197-215` (korekta zaufania PM).

use crate::domain::types::Difficulty;

/// Web `STARTING_SCOUT_UNIT_TYPE` (`main.ts:9610`).
pub const STARTING_SCOUT_UNIT_TYPE: &str = "Zwiadowca";

/// Web `AI_DIFFICULTY_BONUS_UNIT_TYPE` (`ai-difficulty-bonus.ts:15`).
pub const AI_DIFFICULTY_BONUS_UNIT_TYPE: &str = "Wojownik";

/// Web `playerStartUnitCount` (`ai-difficulty-bonus.ts:151-155`): easy=2, normal=1, hard=0.
pub const fn player_start_unit_count(difficulty: Difficulty) -> u32 {
    match difficulty {
        Difficulty::Easy => 2,
        Difficulty::Normal => 1,
        Difficulty::Hard => 0,
    }
}

/// Web `cityStateStartUnitCount` (`ai-difficulty-bonus.ts:139-143`): easy=0, normal=1, hard=2.
pub const fn city_state_start_unit_count(difficulty: Difficulty) -> u32 {
    match difficulty {
        Difficulty::Easy => 0,
        Difficulty::Normal => 1,
        Difficulty::Hard => 2,
    }
}

/// Web `foreignCityStateStartUnitCount` (`ai-difficulty-bonus.ts:158-162`): easy=2, normal=1, hard=0.
pub const fn foreign_city_state_start_unit_count(difficulty: Difficulty) -> u32 {
    match difficulty {
        Difficulty::Easy => 2,
        Difficulty::Normal => 1,
        Difficulty::Hard => 0,
    }
}

/// Web `cityStateDifficultyFromGameDifficulty` (`city-state-difficulty.ts:68-72`): odwrocona skala.
pub const fn city_state_difficulty_from_game_difficulty(difficulty: Difficulty) -> Difficulty {
    match difficulty {
        Difficulty::Easy => Difficulty::Hard,
        Difficulty::Hard => Difficulty::Easy,
        Difficulty::Normal => Difficulty::Normal,
    }
}

/// Etykieta/klucz trudnosci kreatora -> poziom (web `diffMap`, `main.ts:44369-44377`; nieznana = normal).
pub fn difficulty_of_label(label: &str) -> Difficulty {
    match label {
        "Łatwy" | "easy" => Difficulty::Easy,
        "Trudny" | "hard" => Difficulty::Hard,
        _ => Difficulty::Normal,
    }
}

/// Parsuje `advanced.cityStateDifficultyOverride` (`easy`/`normal`/`hard`); inne = brak nadpisania.
pub fn difficulty_of_override(value: Option<&str>) -> Option<Difficulty> {
    match value {
        Some("easy") => Some(Difficulty::Easy),
        Some("normal") => Some(Difficulty::Normal),
        Some("hard") => Some(Difficulty::Hard),
        _ => None,
    }
}

/// Web `_menuCityStateDifficulty` (`main.ts:44383-44387`): nadpisanie albo odwrocona trudnosc gry.
pub fn city_state_difficulty(game: Difficulty, override_level: Option<Difficulty>) -> Difficulty {
    override_level.unwrap_or_else(|| city_state_difficulty_from_game_difficulty(game))
}

/// Web `_menuCityStateDifficultyVsPlayer` (`main.ts:44395-44400`): nadpisanie albo wprost trudnosc gry.
pub fn city_state_difficulty_vs_player(
    game: Difficulty,
    override_level: Option<Difficulty>,
) -> Difficulty {
    override_level.unwrap_or(game)
}

/// Web `CITY_STATE_TRUST_DELTA_BY_DIFFICULTY` (`diplomacy-layers.ts:197-201`): easy +10 / normal +5 / hard 0.
pub const fn city_state_trust_delta(difficulty: Difficulty) -> f64 {
    match difficulty {
        Difficulty::Easy => 10.0,
        Difficulty::Normal => 5.0,
        Difficulty::Hard => 0.0,
    }
}

/// Web `applyCityStateDifficultyTrust` (`diplomacy-layers.ts:204-211`): zaufanie + delta, obciete do 0..=100.
pub fn apply_city_state_difficulty_trust(trust: f64, difficulty: Difficulty) -> f64 {
    let delta = city_state_trust_delta(difficulty);
    if delta == 0.0 {
        trust
    } else {
        (trust + delta).clamp(0.0, 100.0)
    }
}

/// Web `RUCH_SWIATA_PACE` (`ruch-swiata-tempo.ts:30-34`): krotki x1, normalny x3, dlugi x6 (nieznany: x1).
pub fn ruch_swiata_multiplier(pace: &str) -> f64 {
    match pace {
        "normalny" => 3.0,
        "dlugi" => 6.0,
        _ => 1.0,
    }
}

/// Web `applyRuchSwiataPace` (`ruch-swiata-tempo.ts:37-43`): `max(1, round(bazowyRuch * mnoznik))`
/// (`Math.round`: polowki w gore).
pub fn apply_ruch_swiata_pace(base_ruch: f64, pace: &str) -> f64 {
    ((base_ruch * ruch_swiata_multiplier(pace)) + 0.5)
        .floor()
        .max(1.0)
}

/// Odleglosc heksow (web `hexDistance`, `units/setup.ts:354`: `max(|dq|, |dr|, |ds|)`, `s = -q - r`).
pub fn hex_distance(aq: i32, ar: i32, bq: i32, br: i32) -> i32 {
    let dq = (aq - bq).abs();
    let dr = (ar - br).abs();
    let ds = ((-aq - ar) - (-bq - br)).abs();
    dq.max(dr).max(ds)
}

/// Web `loadDifficultyParams(...).startoweJednostki / startoweMiasta` (`ai-params.json`, sekcje §7 Trudnosc Lv1-3):
/// `(dodatkowe jednostki startowe, dodatkowe miasta startowe)` major AI wg poziomu.
pub fn ai_difficulty_start_bonuses(level: Difficulty) -> (u32, u32) {
    static PARAMS: std::sync::OnceLock<crate::data::economy_society_part2::AiParams> =
        std::sync::OnceLock::new();
    let params = PARAMS.get_or_init(|| {
        crate::data::economy_society_part2::parse_ai_params().expect("ai-params.json must parse")
    });
    let (units, cities) = match level {
        Difficulty::Easy => (
            params.trudnosc_poziom1_startowe_jednostki.wartosc,
            params.trudnosc_poziom1_startowe_miasta.wartosc,
        ),
        Difficulty::Normal => (
            params.trudnosc_poziom2_startowe_jednostki.wartosc,
            params.trudnosc_poziom2_startowe_miasta.wartosc,
        ),
        Difficulty::Hard => (
            params.trudnosc_poziom3_startowe_jednostki.wartosc,
            params.trudnosc_poziom3_startowe_miasta.wartosc,
        ),
    };
    (
        u32::try_from(units.max(0)).unwrap_or(0),
        u32::try_from(cities.max(0)).unwrap_or(0),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unit_counts_follow_web_tables() {
        assert_eq!(player_start_unit_count(Difficulty::Easy), 2);
        assert_eq!(player_start_unit_count(Difficulty::Normal), 1);
        assert_eq!(player_start_unit_count(Difficulty::Hard), 0);
        assert_eq!(city_state_start_unit_count(Difficulty::Hard), 2);
        assert_eq!(foreign_city_state_start_unit_count(Difficulty::Easy), 2);
    }

    #[test]
    fn city_state_difficulty_is_inverted_unless_overridden() {
        assert_eq!(
            city_state_difficulty(Difficulty::Easy, None),
            Difficulty::Hard
        );
        assert_eq!(
            city_state_difficulty(Difficulty::Easy, Some(Difficulty::Normal)),
            Difficulty::Normal
        );
        assert_eq!(
            city_state_difficulty_vs_player(Difficulty::Easy, None),
            Difficulty::Easy
        );
    }

    #[test]
    fn pace_rounds_like_js_and_floors_at_one() {
        assert_eq!(apply_ruch_swiata_pace(2.0, "krotki"), 2.0);
        assert_eq!(apply_ruch_swiata_pace(2.0, "normalny"), 6.0);
        assert_eq!(apply_ruch_swiata_pace(2.0, "dlugi"), 12.0);
        assert_eq!(apply_ruch_swiata_pace(0.0, "krotki"), 1.0);
    }

    #[test]
    fn ai_start_bonuses_follow_ai_params() {
        assert_eq!(ai_difficulty_start_bonuses(Difficulty::Easy), (0, 0));
        assert_eq!(ai_difficulty_start_bonuses(Difficulty::Normal), (1, 0));
        assert_eq!(ai_difficulty_start_bonuses(Difficulty::Hard), (2, 1));
    }

    #[test]
    fn trust_delta_is_clamped() {
        assert_eq!(
            apply_city_state_difficulty_trust(40.0, Difficulty::Easy),
            50.0
        );
        assert_eq!(
            apply_city_state_difficulty_trust(98.0, Difficulty::Normal),
            100.0
        );
        assert_eq!(
            apply_city_state_difficulty_trust(40.0, Difficulty::Hard),
            40.0
        );
    }
}
