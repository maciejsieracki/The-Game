//! R-CLAUDE-SESJA-AI-C-A-20261221: AI jako pelni gracze w `state.players` (decyzja techniczna portu D1/D2).
//!
//! Web nie ma rekordow graczy AI: AI i miasta-panstwa to niejawny rejestr map per ownerId
//! (pin `07d2fbd72`: `aiOwnerCivMap`/`ownerDisplayName`, `gra/src/main.ts:10932-10943`, `:11128-11140`;
//! "czy AI" = `isAiOwner`, `gra/src/game/human-owners.ts:47-52`). Port wymaga wpisu w `players` dla kazdego
//! wlasciciela (inaczej `UnknownOwner` w `advance_turn`: "wlasciciel N bez wpisu w players"), wiec
//! `PlayableState::sync_ai_players_from_plan` dopisuje wpisy z `start_plan.ai_owners`
//! (`civilization = civ_id`, `name = display_name`, `is_human = false`).

use civ_engine::domain::playable::{PlayableGame, PlayableState, StartGameParams};
use civ_engine::domain::PlayerId;

const HUMAN: PlayerId = PlayerId::new(1);

fn game(seed: u32, difficulty: &str) -> PlayableGame {
    PlayableGame::new(StartGameParams {
        seed,
        difficulty: difficulty.to_owned(),
        ..StartGameParams::default()
    })
    .expect("sesja")
}

fn assert_players_match_plan(state: &PlayableState, ctx: &str) {
    let plan = state.start_plan.as_ref().expect("plan startu");
    assert_eq!(
        state.players.len(),
        1 + plan.ai_owners.len(),
        "{ctx}: gracze = czlowiek + rejestr AI"
    );
    let human = &state.players[0];
    assert_eq!(human.id, HUMAN, "{ctx}: czlowiek pierwszy");
    assert!(human.is_human, "{ctx}: czlowiek zachowuje flage");
    for entry in &plan.ai_owners {
        let player = state
            .players
            .iter()
            .find(|p| p.id == entry.owner_id)
            .unwrap_or_else(|| panic!("{ctx}: brak gracza {}", entry.owner_id.get()));
        assert_eq!(player.civilization, entry.civ_id, "{ctx}: civ_id");
        assert_eq!(player.name, entry.display_name, "{ctx}: display_name");
        assert!(!player.is_human, "{ctx}: AI nie jest czlowiekiem");
    }
}

#[test]
fn kryterium_1_po_zalozeniu_miasta_gracze_odpowiadaja_planowi() {
    for (seed, difficulty) in [(11, "Normalny"), (7, "Łatwy"), (42, "Trudny")] {
        let mut game = game(seed, difficulty);
        game.found_first_city(None).expect("pierwsze miasto");
        assert_players_match_plan(game.state(), &format!("seed {seed} / {difficulty}"));
        assert!(
            game.state().players.len() > 28,
            "po zalozeniu dochodza PM/kopie i obce klastry"
        );
    }
}

#[test]
fn kryterium_2_advance_turn_przechodzi_pieciokrotnie_po_zalozeniu_miasta() {
    for (seed, difficulty) in [(11, "Normalny"), (7, "Łatwy"), (42, "Trudny")] {
        let mut game = game(seed, difficulty);
        game.found_first_city(None).expect("pierwsze miasto");
        let start = game.state().turn;
        for step in 1..=5_u32 {
            game.advance_turn()
                .unwrap_or_else(|e| panic!("seed {seed}: tura {step}: {e:?}"));
        }
        assert_eq!(game.state().turn, start + 5, "seed {seed}: tura rosnie");
    }
}

#[test]
fn kryterium_3_sync_jest_idempotentny_a_czlowiek_nietkniety() {
    let mut game = game(11, "Normalny");
    game.found_first_city(None).expect("pierwsze miasto");
    let mut state = game.state().clone();
    let before = state.players.clone();
    state.sync_ai_players_from_plan();
    state.sync_ai_players_from_plan();
    assert_eq!(state.players, before, "drugie sync nic nie zmienia");

    // Zmieniona nazwa AI w rejestrze -> aktualizacja; czlowiek nietkniety nawet przy kolizji id.
    let human_before = state.players[0].clone();
    let plan = state.start_plan.as_mut().expect("plan");
    plan.ai_owners[0].display_name = "Inna nazwa".to_owned();
    let first_ai = plan.ai_owners[0].owner_id;
    state.sync_ai_players_from_plan();
    assert_eq!(state.players[0], human_before);
    let ai = state.players.iter().find(|p| p.id == first_ai).expect("AI");
    assert_eq!(ai.name, "Inna nazwa");
    assert_eq!(state.players.len(), before.len());
}

#[test]
fn kryterium_4_stary_zapis_z_jednym_graczem_jest_migrowany_przy_wczytaniu() {
    let mut game = game(11, "Normalny");
    game.found_first_city(None).expect("pierwsze miasto");
    // Zapis sprzed zmiany: 1 gracz + AI tylko w planie + miasta AI.
    let mut old = game.state().clone();
    old.players.truncate(1);
    assert!(old.cities.iter().any(|c| c.owner_id != HUMAN));
    let old_game = PlayableGame::from_state(old);
    let text = old_game.save_json().expect("zapis starego formatu");

    let (mut loaded, _) = PlayableGame::load_json(&text).expect("wczytanie");
    assert_players_match_plan(loaded.state(), "stary zapis po wczytaniu");
    let turn = loaded.state().turn;
    loaded.advance_turn().expect("advance_turn po wczytaniu");
    assert_eq!(loaded.state().turn, turn + 1);
}

#[test]
fn kryterium_4b_round_trip_save_load_save_bajt_w_bajt() {
    let mut game = game(11, "Normalny");
    game.found_first_city(None).expect("pierwsze miasto");
    game.advance_turn().expect("tura");
    let first = game.save_json().expect("zapis 1");
    let (loaded, _) = PlayableGame::load_json(&first).expect("wczytanie");
    let second = loaded.save_json().expect("zapis 2");
    assert_eq!(first, second, "save -> load -> save bajt w bajt");
}

#[test]
fn kryterium_5_przed_zalozeniem_miasta_gracze_to_czlowiek_i_ai_z_planu() {
    // Decyzja: rejestr AI planu jest w `players` juz od startu sesji (wlasciciele pojawiaja sie w stanie
    // razem z wpisem planu); `advance_turn` przed zalozeniem miasta dalej przechodzi (P1: Ok dla 0 miast).
    for (seed, difficulty) in [(11, "Normalny"), (7, "Łatwy"), (42, "Trudny")] {
        let mut game = game(seed, difficulty);
        assert!(game.state().cities.is_empty());
        assert_players_match_plan(game.state(), &format!("start seed {seed}"));
        game.advance_turn()
            .unwrap_or_else(|e| panic!("seed {seed}: advance_turn bez miast: {e:?}"));
    }
}
