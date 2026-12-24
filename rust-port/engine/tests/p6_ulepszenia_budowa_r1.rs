//! R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (etap 1, K1-K2): budowa i cofniecie ulepszen terenu
//! komendami silnika. Test wydaje `build_improvement` / `undo_improvement` i przechodzi przez `advance_turn`;
//! nie wpisuje warstw do stanu wprost. Web: `applyBuildRequest` (`main.ts:16637`), `undoPendingBuildRequest`
//! (`main.ts:16548`) @ `07d2fbd72`.

use std::collections::BTreeSet;

use civ_engine::domain::improvement_build::get_improvement_meta;
use civ_engine::{PlayableGame, StartGameParams};

const HUMAN_OWNER: u64 = 1;
const BIG_POOL: f64 = 1_000_000.0;
const KEYS: &[&str] = &[
    "farma",
    "irygacja",
    "kopalnia_zelaza",
    "droga",
    "pastwisko",
    "tartak",
    "kamieniolom",
    "hodowla_solo",
    "owce",
    "bydlo",
    "lama",
];

/// Sesja z miastem gracza i zbadanymi technologiami tabeli `KEYS` (scenariusz startowy nie ma badan, a bramka
/// technologii odrzuca wtedy kazde ulepszenie). Badania ustawiane przez stan sesji (`from_state`), nie przez
/// wpis w mapie.
fn new_plain_game() -> PlayableGame {
    PlayableGame::new_with_founded_start_city(StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("scenariusz: sesja z miastem gracza")
}

fn new_game() -> PlayableGame {
    let game = new_plain_game();
    let mut state = game.state().clone();
    let techs: BTreeSet<String> = KEYS
        .iter()
        .filter_map(|key| get_improvement_meta(key))
        .filter_map(|meta| meta.tech_id)
        .collect();
    state
        .stores
        .researched_techs_by_owner
        .insert(HUMAN_OWNER, techs);
    PlayableGame::from_state(state)
}

/// Lekki zrzut stanu, ktory komendy budowy moga zmienic: warstwy, pula Pracy, liczba lasow.
fn snapshot(game: &PlayableGame) -> (String, f64, usize) {
    let state = game.state();
    (
        serde_json::to_string(&state.map.improvements).expect("warstwy jako JSON"),
        state
            .economy
            .praca_pool_by_owner
            .get(&HUMAN_OWNER)
            .copied()
            .unwrap_or(0.0),
        state
            .map
            .tiles
            .iter()
            .filter(|t| format!("{:?}", t.terrain) == "Forest")
            .count(),
    )
}

/// Heksy w poblizu stolicy gracza (kandydaci do budowy w tescie).
fn candidates_near_capital(game: &PlayableGame) -> Vec<(i32, i32)> {
    let state = game.state();
    let capital = state
        .cities
        .iter()
        .find(|c| c.owner_id.get() == HUMAN_OWNER)
        .map(|c| (i32::from(c.position.x()), i32::from(c.position.y())))
        .expect("scenariusz: miasto gracza");
    state
        .map
        .tiles
        .iter()
        .map(|t| (i32::from(t.position.x()), i32::from(t.position.y())))
        .filter(|(q, r)| (q - capital.0).abs() <= 3 && (r - capital.1).abs() <= 3)
        .collect()
}

/// Pierwsza para (klucz, heks) przyjeta przez `build_improvement` przy duzej puli. Po kazdej odmowie stan
/// (warstwy, pula, lasy) musi byc taki sam jak przed proba. Zwraca tez stan sprzed udanej budowy.
fn first_accepted(game: &mut PlayableGame) -> (&'static str, i32, i32, (String, f64, usize)) {
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let mut rejected = 0usize;
    for (q, r) in candidates_near_capital(game) {
        for key in KEYS {
            let before = snapshot(game);
            match game.build_improvement(key, q, r) {
                Ok(()) => {
                    assert!(rejected > 0, "brak odmowy przed pierwsza budowa");
                    return (key, q, r, before);
                }
                Err(_) => {
                    rejected += 1;
                    assert_eq!(
                        snapshot(game),
                        before,
                        "odmowa {key} @ {q},{r} zmienila stan"
                    );
                }
            }
        }
    }
    panic!("zadne ulepszenie nie przeszlo budowy w poblizu stolicy");
}

#[test]
fn k1_rejections_leave_state_unchanged() {
    let mut game = new_game();
    // Heks, na ktorym budowa przechodzi przy duzej puli: kolejne odmowy dotycza tej samej pary.
    let (key, q, r, _) = first_accepted(&mut game);
    // Budowa zostaje cofnieta w tej turze (ponowny klik bylby cofnieciem, nie odmowa).
    game.undo_improvement(key, q, r).expect("cofniecie probne");
    // Brak puli Pracy: odmowa z komunikatem puli, stan bez zmian.
    game.set_owner_praca_pool(HUMAN_OWNER, 0.0).expect("pula");
    let before = snapshot(&game);
    let error = game.build_improvement(key, q, r).expect_err("brak Pracy");
    assert!(error.to_string().contains("Za malo Pracy"), "{error}");
    assert_eq!(snapshot(&game), before);
    // Brak technologii (sesja bez badan): odmowa, stan bez zmian.
    let mut plain = new_plain_game();
    plain
        .set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let before = snapshot(&plain);
    let error = plain
        .build_improvement(key, q, r)
        .expect_err("brak technologii");
    assert!(error.to_string().contains("Wymaga technologii"), "{error}");
    assert_eq!(snapshot(&plain), before);
    // Heks poza mapa.
    game.set_owner_praca_pool(HUMAN_OWNER, BIG_POOL)
        .expect("pula");
    let before = snapshot(&game);
    assert!(game.build_improvement(key, -1, -1).is_err());
    assert_eq!(snapshot(&game), before);
    // Cofniecie bez wpisu tury.
    assert!(game.undo_improvement(key, q, r).is_err());
    assert_eq!(snapshot(&game), before);
}

#[test]
fn k2_build_places_layer_and_takes_work_cost() {
    let mut game = new_game();
    let (key, q, r, before) = first_accepted(&mut game);
    let cost = get_improvement_meta(key).map_or(0.0, |m| m.koszt_praca);
    let after = snapshot(&game);
    assert!(
        game.state().map.improvements.iter().any(|e| {
            e.position.x() == u16::try_from(q).unwrap()
                && e.position.y() == u16::try_from(r).unwrap()
                && e.ulepszenia
                    .as_ref()
                    .is_some_and(|l| l.iter().any(|k| k == key))
        }),
        "warstwa {key} @ {q},{r} nie trafila do map.improvements"
    );
    assert!(
        (before.1 - after.1 - cost).abs() < 1e-9,
        "koszt Pracy {cost} nie zostal pobrany ({} -> {})",
        before.1,
        after.1
    );
}

#[test]
fn k2_same_turn_undo_restores_layers_and_work() {
    let mut game = new_game();
    let (key, q, r, before) = first_accepted(&mut game);
    let after_build = snapshot(&game);
    // Ponowny klik w tej samej turze = cofniecie (web toggle, `applyBuildRequest`).
    game.build_improvement(key, q, r)
        .expect("cofniecie w tej samej turze");
    let undone = snapshot(&game);
    assert_eq!(
        undone.0, before.0,
        "warstwy nie wrocily do stanu sprzed budowy"
    );
    assert!(
        (undone.1 - before.1).abs() < 1e-9,
        "Praca nie zwrocona po cofnieciu"
    );
    assert_ne!(after_build.0, undone.0);
    // Ponowna budowa daje stan jak po pierwszej budowie.
    game.build_improvement(key, q, r).expect("ponowna budowa");
    assert_eq!(snapshot(&game), after_build);
}

#[test]
fn k2_undo_after_end_of_turn_is_rejected() {
    let mut game = new_game();
    let (key, q, r, _) = first_accepted(&mut game);
    let built = snapshot(&game);
    game.advance_turn().expect("koniec tury");
    let after_turn = snapshot(&game);
    assert!(
        game.undo_improvement(key, q, r).is_err(),
        "cofniecie po koncu tury przyjete"
    );
    assert_eq!(snapshot(&game), after_turn);
    assert_eq!(
        after_turn.0, built.0,
        "koniec tury nie moze zmienic zatwierdzonych warstw"
    );
}
