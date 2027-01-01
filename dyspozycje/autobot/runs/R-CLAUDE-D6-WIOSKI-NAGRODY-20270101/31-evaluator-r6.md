STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72) w zakresie zawężonym po rundzie 4 (marsz gracza, AI, zapis/wczytanie, nagrody).
ZMIANY/COMMIT: brak zmian przez Evaluatora. Oceniony 3228064b22369b1678793c125dbbee56cdc24c61 (claude-wip/d6-wioski), baza 72f2815d74. Diff mieści się w allowliście (engine/src, engine/tests, engine/Cargo.toml, katalog runu); gra/ i bridge.rs bez zmian; w czterech fixture JSON zmienia się tekst flagi villageRewardsEnabled (w dwóch z nich diff słowny pokazuje też linie bez widocznej różnicy w obciętym fragmencie). Delta r6 względem a57657f to literały testów i komentarz nagłówka.

USTALENIE (wada w zakresie, marsz gracza):
1. rust-port/engine/src/domain/playable_movement.rs:749-755: heks pojawienia się jednostki-nagrody liczony jest na nieaktualnej eksploracji.
   Web (main.ts:31636 i 43637/44137) najpierw robi addExplored(computeVisibleAlongPath(trasa, unitSight)), a dopiero potem checkVillageRewardsAlongPath (31643). Port czyta fog.explored_by_human sprzed ruchu; odsłonięcia wzdłuż trasy w ogóle nie ma.
   findVillageRewardSpawnHex sortuje: dystans, odkryte przed nieodkrytymi, q, r, więc port wybiera inny heks.
   Pomiar (test tymczasowy, potem usunięty): korytarz równin 14x1, Wojownik gracza na (8,0), wioska (5,0), ziarno dające nagrodę-jednostkę, session_render_layers (explored = q 6..10), move_unit do (3,0). Port: jednostka 901 na (6,0). Web dla tych danych: (4,0) i (6,0) są odkryte przez trasę, więc wygrywa mniejsze q, czyli (4,0) (wynik weba wyprowadzony z kodu pinu, nie uruchomiony).
   Poprawka: przed hakiem zbudować lokalny zbiór explored = fog.explored_by_human[owner] plus widoczność ze wszystkich heksów move_path dla każdej jednostki stosu (odpowiednik computeVisibleAlongPath z unitSight; w porcie jest compute_visible_along_path w domain/state.rs:952), dodać test na powyższym scenariuszu (czerwony przed poprawką). Zbiór przekazywany fazie AI (playable.rs:3327-3332) dziedziczy ten sam brak odsłonięć z marszów gracza: jeśli trwałe odsłanianie mgły wzdłuż trasy jest poza tematem, dopisać to jako jawną lukę w nagłówku village_rewards_session.rs.

KRYTERIA:
- K1: niespełnione (pkt 1). Pozostałe sprawdzone hooki zgodne: marsz gracza (web 31643), AI/miasta-państwa (42537), kolejność "raz na unikalny heks", rollback przy błędzie; luki zawężonego zakresu opisane w nagłówku i fladze PARTIAL.
- K2: kolejność decyzji (spawn przed losowaniem, kategoria, potem kwota) zgodna z main.ts:31823-31920. Wektory w tests/village_rewards_web_vectors.rs przechodzą; web nie był przeze mnie uruchamiany.
- K3: spełnione. Wyłączenie haka marszu (`if false && ...`) daje FAILED move_unit_over_village_loots_it_and_serde_keeps_it_looted (village_rewards_session.rs:728; 10 passed, 1 failed), czego Final Control r5 nie weryfikował; zmiana cofnięta. Mutacji serializacji nie powtarzałem (zmierzył ją FC r5); tests/village_rewards_save_load.rs przechodzi w pełnym zestawie.
- K4: spełnione (pomiar niżej).

TESTY (własny świeży worktree na 3228064b22):
- cargo test --locked (rust-port/engine): EXIT 0; 53 wyniki, 6062 passed, 0 failed, 10 ignored (zgodne z 30-operator-r6.md).
- cargo clippy --locked --all-targets -- -D warnings: EXIT 0.
- cargo fmt --all -- --check: EXIT 0.
- node tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220 --cel-cargo <target>: rc 0; 10 szybkich bramek zielonych. Długie i tylko-CI (m.in. gpu3d-lokalnie, bridge-contract-cjs) NIE URUCHOMIONE.
- Aplikacji Tauri nie uruchamiałem. Worktree oceny i CARGO_TARGET_DIR usunięte.
BLOKADY: brak.
RUNDY: 6/10
NASTĘPNY KROK: Obrona (pkt 1), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
