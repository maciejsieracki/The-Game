STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru" ma własny kod odmowy w SiegeBattleErrorDto. Runda 3: wykonanie dopisku RUNDA 3 z dispatchu (zgoda orkiestratora 2026-12-31 na dwa pliki gpu3d, potwierdzenie allowlisty locales, luki UI, luka inGarnizon).

ZMIANY/COMMIT: commit w worktree tematu (gałąź claude-wip/d6-zajecie-miasta, baza 839f9c760b). Pliki (git add konkretnych plików):
- src-tauri/src/gpu3d/siege_tests.rs: przypadek „no defenders, a catapult" usunięty z listy odmów (test `refused_storms_answer_what_the_fixture_says`, lista 8 → 7); nowy test `no_defenders_with_a_catapult_takes_the_city_without_battle` (zdobycie bez bitwy: brak bitwy, właściciel = gracz, gotowe machiny miasta zużyte). Asercje odmów nie osłabione.
- src-tauri/src/gpu3d/testdata/city-attack.json: usunięty wpis odmowy „no defenders, a catapult"; wpis „the wall is gone" ma teraz kod `city_without_wall` (`cityId` 900) i tekst z silnika „siege storm: city 900 has no wall (a normal skirmish is used instead)".
- dyspozycje/autobot/runs/R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230/18-operator-r3.md (ten raport).
Brak zmian w rust-port/engine (patrz punkt 4 poniżej), gra/, WERSJE.md, locales/, cityAttack.ts, DTO klatki i renderera.

Linie webu (pin 07d2fbd72):
- odmowa „miasto bez muru": `gra/src/main.ts:36814-36817` (`if (!city.maMur)`, komunikat „Miasto bez muru — użyj zwykłej potyczki"); kolejność przed brakiem obrońców zgodna z portem.
- zdobycie bez bitwy: `gra/src/main.ts:36830-36834` (`consumeReadyMachines(city)`, potem `captureCityWithoutBattle`), przy braku obrońców i bramie zdobycia.

TESTY:
- `cargo +1.100.1 test --locked --manifest-path src-tauri/Cargo.toml --features gpu3d --lib siege_tests::refused_storms_answer_what_the_fixture_says` → 1 passed, 0 failed (przed zmianą: FAIL, zob. zarzut 1 Evaluatora r2; po zmianie fixture uzupełniony o dokładny tekst silnika, bez osłabiania asercji).
- `cargo +1.100.1 test ... --lib siege_tests::no_defenders_with_a_catapult` → 1 passed, 0 failed.
- `cargo +1.100.1 clippy --locked --manifest-path src-tauri/Cargo.toml --features gpu3d --lib --tests -- -D warnings` → EXIT 0.
- `rustfmt +1.100.1 --check --edition 2021 src-tauri/src/gpu3d/siege_tests.rs` → EXIT 0.
- `git diff --check` → EXIT 0.
- `node tools/i18n/check-new-code-en.mjs --base 3b5257c767` → 0 trafień, 2 ostrzeżenia (niebloking, bez zmian względem r2; dotyczą cityAttack.test.mjs:437, a dopisek i18n-allow nie wycisza ostrzeżenia w tym trybie).
- NIE WYKONANO w tej rundzie: pełny `cargo test` silnika (rust-port/engine nie zmieniany w r3; ostatni wynik 5918/0 z rundy 1, bridge_contract 66/0); pełny zestaw gpu3d; harness DOM (`npm run harness`); testy klienta rust-port/client; `generate.py --check`; `node tools/bramki-przed-push.mjs`. Powód: zakres rundy 3 i limit dysku; do wykonania w etapie wskazanym przez orkiestratora.

BLOKADY:
- Luka inGarnizon (K1 wiersz 13 z r2): NIE ZAMKNIĘTA W KODZIE. Ustalenie: web kasuje `inGarnizon` jednostkom zdobywcy (`gra/src/game/post-battle-map.ts:535` @07d2fbd72: `if (live.inGarnizon) delete live.inGarnizon;`, w pętli atkRoster, po `ruchLeft - 1`). Port NIE MA tego pola w stanie gry: `PlayableUnit` (rust-port/engine/src/domain/playable.rs:775-787) nie zawiera `in_garnizon`, a `playable_movement.rs:246-247` i `:137` mówią wprost, że `PlayableState` nie ma garnizonu (adapter Q4: `in_garnizon = false`). Dispatch: „jeśli port nie ma, zapisz lukę" — zapisano. Skutek dla gracza: po zdobyciu brak utraty stanu garnizonu (w porcie brak stanu do utraty, więc skutek w grze jest niewidoczny, dopóki garnizon nie trafi do PlayableState). Wpis do rejestru z numerem: do przydzielenia przez orkiestratora.
- Luki UI przyjęte jako jawne luki D2-53 (zgodnie z dopiskiem pkt 3, nie implementowano): przycisk „Wejdź do miasta", bilans, „ELIMINACJA!", odświeżenie mapy 3D (web: `gra/src/main.ts:36270` `refreshMapAfterCityCapture`, `cityAttack.ts:157-158` `rows: []`).
- Zgodnie z dopiskiem pkt 2: ścieżka locales/{pl,en}/city-attack.ftl w korzeniu repo jest potwierdzona na allowliście (plików `src-tauri/frontend-v2/locales` nie ma).
- Otwarta z rundy 2 (poza tą rundą): D6-30 BUNT-MIASTA — właściciel miasta spoza `state.players` nadal daje odmowę (siege_battle_apply.rs:1140-1146); nieruszone.

ODPOWIEDZI NA USTALENIA FINAL CONTROL R2:
- Ustalenie 1 (gpu3d, FAIL): ZAMKNIĘTE w tej rundzie. Test `refused_storms_answer_what_the_fixture_says` zielony; przypadek catapult przeniesiony do zdobycia (nowy test), wall → `city_without_wall`.
- Ustalenie 2 (K1 otwarte): TABELA K1 z r2 pozostaje ważna; pozycja 13 (inGarnizon) — luka zapisana (patrz BLOKADY); pozycje 18 i 19-20 — luki wskazane w r2, nieruszone w r3 zgodnie z dopiskiem.
- Ustalenie 3 (playable.rs): poza zakresem rundy 3 (dopisek nie wymienia; zmiana w r2 pozostaje).
- Ustalenie 4 (locales): ZAMKNIĘTE dopiskiem orkiestratora (ścieżka potwierdzona).
- Ustalenie 5 (UI D2-53): ZAMKNIĘTE jako jawna luka (dopisek pkt 3), nie implementowano.
- Ustalenie 6 (i18n nit): bez zmian, zob. wynik checkera.
- Ustalenie 7 (weryfikacja): częściowo — zob. TESTY; pełne bramki NIE WYKONANO w r3.

RUNDY: 3/10; ten sam ID; poprzedni werdykt Evaluatora r2: FAIL (zarzut 1 zamknięty w tej rundzie).
NASTĘPNY KROK: ocena Evaluatora i Final Control dla rundy 3 (ten sam ID); orkiestrator: przydział numeru pozycji rejestru dla luki inGarnizon; pełne bramki tematu (bramki-przed-push, harness DOM, testy klienta, pełny cargo test engine i gpu3d) w etapie wskazanym przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
