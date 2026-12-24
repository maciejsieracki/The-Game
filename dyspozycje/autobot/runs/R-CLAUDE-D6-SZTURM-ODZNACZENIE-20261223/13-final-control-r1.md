# FINAL CONTROL r1: R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223 (pozycja 25 D6)
GOAL: po szturmie na miasto zaznaczenie jednostki w stanie silnika jest takie samo jak w webie (pin 07d2fbd72) dla zdobycia, wygranej bez wylomu, zwycięstwa obrońcy, remisu i porzucenia.
ZMIANY/COMMIT: stan 0589c1d9de5d9d3e3689ddaee51b4b3882ddd8cc (gałąź claude-wip/d6-szturm-odzn; baza d2dfefdb; merge-base = d2dfefdb). Zakres vs baza: rust-port/engine/src/domain/siege_battle_apply.rs (43+/9-), rust-port/engine/tests/p6_szturm_odznaczenie.rs (nowy, 352 linie), dyspozycje/autobot/runs/R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223/ (00, 10, 12). Allowlista: zgodna. gra/: 0 zmian. city_capture_apply.rs: nietknięty (dozwolony, nie potrzebny). playable.rs: nietknięty. Testy inne niż nowy plik: nietknięte. git diff --check: czysty. FC nie commitował.
TESTY:
- Test celowany na stanie 0589c1d9: `cargo +1.97.0 test --test p6_szturm_odznaczenie` -> 8 passed, 0 failed (51,8 s).
- Ten sam plik testu na bazie d2dfefdb (plik skopiowany do świeżego worktree, bez zmian w src): 6 FAILED, 2 ok. FAILED: zdobycie_przez_gracza_odznacza_jednostke, wygrana_bez_wylomu_przez_gracza_odznacza_jednostke, remis_przez_gracza_odznacza_jednostke, jednostka_spoza_sceny_tez_odznaczona, zapis_i_odczyt_po_szturmie_maja_ten_sam_stan (assert przed zapisem), zwykly_plan_marszu_odznaczanej_jednostki_znika (linia 308). ok: porzucenie_szturmu_zostawia_stan_i_zaznaczenie, zwyciestwo_obroncy_odznacza_jednostke (oba zgodne z webem, więc zielone także na bazie). Test kompiluje się na bazie.
- Pełny `cargo +1.97.0 test --no-fail-fast` (CARGO_BUILD_JOBS=2, prywatny CARGO_TARGET_DIR): 4841 passed, 0 failed, 2 ignored (603 binarek/sekcji wynikowych, w tym doc-tests). Zgodne z liczbą w commicie 0589c1d9.
- `cargo +1.100.1 clippy --all-targets -- -D warnings`: Finished, 0 ostrzeżeń, 0 błędów.
- `rustfmt +stable --edition 2021 --check` na siege_battle_apply.rs i p6_szturm_odznaczenie.rs: OK (rc 0). Uwaga: 1.97.0 nie ma zainstalowanego rustfmt ani clippy, więc bramka fmt/clippy na 1.97.0 NIE ZMIERZONA (brak komponentu).
- `git diff --check d2dfefdb HEAD`: rc 0.
BLOKADY: brak blokad FC. Uwaga procesowa: pierwszy pełny przebieg testów (katalog .target w worktree d6-szturm, wspólny z autorem) został przerwany w połowie, bo katalog został usunięty w trakcie (prawdopodobnie sprzątanie bramki autora). Nie liczony. Powtórzony w prywatnym katalogu; wynik powyżej pochodzi z przebiegu powtórzonego.
RUNDY: 1/5 (FC r1)

## Tabela web (K1), pin 07d2fbd72, gra/src/main.ts

Pomiar: `git show 07d2fbd72:gra/src/main.ts`, odczyt linii podanych niżej (funkcje i wywołania).

| wynik | co robi web z selectedId | linie | wynik po zdarzeniu |
|---|---|---|---|
| zdobycie (atakujący = gracz, wyłom, hak) | applyMapBattleOutcome nie zapisuje selectedId (zapis tylko dla obrońcy, 34713). Podsumowanie gracza (showSummary = atkOwner===0, 36626) -> afterSummary: auto 36959, ręczny 37027-37031 -> clearBattleUiState 36904-36906 -> clearPlayerUnitSelection() 7090-7092 -> clearPlannedMarch(selectedId,false) 31050-31067 (usuwa plan bez attackUnitId) -> clearPlayerUnitSelectionStateOnly 7096-7097 (selectedId=null) | null; zwykły plan odznaczanej jednostki usunięty; plan z atakiem zostaje |
| wygrana bez wylomu (mur stoi) | ta sama ścieżka co zdobycie (mapWinner 'atakujacy', stormCaptureBlocked tylko zmienia komunikat, 36596-36727) | jak wyżej | null; plan jak wyżej |
| zwycięstwo obrońcy | applyMapBattleOutcome: `if (mapWinner === 'obronca') selectedId = null` (34713). Potem afterSummary -> clearPlayerUnitSelection przy selectedId===null: clearPlannedMarch nie wołany (7091) | 34462-34466, 34713, 7090-7097 | null; plan odznaczanej jednostki zostaje |
| remis | mapWinner 'remis' (34462-34466), 34713 nie dotyczy. afterSiegeUi 'remis' woła endMapSiege (17880-17899, brak zapisu selectedId). Potem afterSummary jak przy zdobyciu | 34462-34466, 17880-17899, 36904-36906, 7090-7097 | null; zwykły plan usunięty |
| porzucenie (w trakcie bitwy) | „Wycofaj się z bitwy” (battleScene.ts:3359) -> dispose + onCancelCb, czyli onCancel przekazany do BattleScene = setMood('mapa') (main.ts:37018). Nie ma finishSiegeStormBattle, więc brak zastosowania wyniku. Porzucenie na etapie deployu: onCancel preBattle (main.ts:37035-37038: hidePreBattle, showSiegeMapPanel). Żadna z tych ścieżek nie zapisuje selectedId | 3359, 2719, 37018, 37035-37038 | bez zmian; plan bez zmian |
| szturm AI (atkOwner != 0) | brak summary -> brak afterSummary -> brak clearBattleUiState (36626) | 36626, 36707-36725 | bez zmian (Rust: ten sam warunek HUMAN_OWNER_ID) |

## Mapowanie Rust (stan 0589c1d9)

- siege_battle_apply.rs:1931-1937 (apply_outcome): zerowanie selected przy zwycięstwie obrońcy, bez clear_planned_march (zgodne z 34713).
- siege_battle_apply.rs:2113-2149 (finish): zamienione na apply_finished_outcome.
- siege_battle_apply.rs:2160-2191 (apply_finished_outcome): po apply_outcome i konsumencie haka zdobycia, dla atk_roster.first().owner_id == HUMAN_OWNER_ID: clear_planned_march_for_unit(selected, false) (2185-2187), potem selected_unit_id=None i selected=false dla wszystkich jednostek (2188-2190).
- playable.rs:1248-1261 (clear_planned_march_for_unit): force=false pomija plan z attack_unit_id (warunek web zgodny).
- playable.rs:2047-2075 (finish_siege_battle): Err inny niż NotFinished -> Aborted, stan nieprzepisany. Porzucenie (siege_battle_apply.rs:722 request_abort, abort_requested) daje Aborted.

## Pomiary kryteriów końca (K1-K5, dispatch)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 tabela web kompletna dla czterech wyników, z liniami | ręczny odczyt `git show 07d2fbd72:gra/src/main.ts` (linie w tabeli powyżej); przypadki 4 wyników + porzucenie + szturm AI | spełnione |
| K2 test przez komendy bitwy, asercje selected_unit_id i selected, przypadki różne od bazy czerwone na bazie | `cargo +1.97.0 test --test p6_szturm_odznaczenie` na 0589c1d9: 8 ok. Ten sam plik na d2dfefdb: 6 FAILED (zdobycie, wygrana bez wylomu, remis, jednostka spoza sceny, zapis/odczyt, plan marszu), 2 ok (porzucenie, obrońca). Scenariusze idą przez start_siege_storm / skip_siege_battle / finish_siege_battle (play_storm, linie 144-148) i request_abort (porzucenie, 250-254). Brak wywołań apply_finished_outcome ani ręcznego SessionOutcome w tests/ | spełnione |
| K3 zaznaczona jednostka niebiorąca udziału zachowuje się jak w webie | test jednostka_spoza_sceny_tez_odznaczona: ok na 0589c1d9, FAILED na bazie (selected_unit_id). Web: clearPlayerUnitSelection nie sprawdza udziału (7090-7097, 36904-36906) | spełnione |
| K4 brak zaznaczenia po szturmie (także zginęła/zmieniła miejsce); stan po zapisie i odczycie taki sam | test zapis_i_odczyt_po_szturmie_maja_ten_sam_stan: ok na 0589c1d9 (zdobycie i remis), FAILED na bazie w assert_cleared przed zapisem. Wzór po_odczycie jest identyczny z expected_after_load w tests/p4_save_load_bridge.rs:142-152. Zerowanie zaznaczenia nie zależy od losów jednostki, ale nie ma osobnego scenariusza „jednostka zginęła”. | spełnione (zdobycie, remis; scenariusz śmierci nie testowany osobno) |
| K5 pozostałe testy oblężeń bez zmian asercji | `git diff --name-status d2dfefdb HEAD -- rust-port/engine/tests`: wyłącznie A p6_szturm_odznaczenie.rs. Pełny engine test: 4841 passed, 0 failed, 2 ignored | spełnione |

Kryteriów nie dało się zmierzyć: brak. Bramki nie zmierzone: clippy i fmt na 1.97.0 (brak komponentów w toolchainie).

## Weryfikacja zarzutów (per numer)

1. NAPRAW. Test porzucenia istnieje (p6 linie 245-265). Zielony na poprawce, zielony na bazie (zgodnie z webem). Asercje: Aborted, bitwa zamknięta, stan == przed, selected_unit_id == ANCHOR i flaga selected. Uwaga nieblokująca: odpowiedź cytuje onCancel 37035-37038, a to onCancel deployu. Porzucenie w trakcie bitwy idzie przez onCancel bitwy 37018 (setMood). Oba bez zapisu selectedId, więc wniosek się nie zmienia.
2. NAPRAW. Testy budują wynik przez play_storm (start_siege_storm, skip_siege_battle, finish_siege_battle). finish_storm usunięty. Zdobycie: taran, ziarno 1, wyłom i hak (asercja 193-197). Wygrana bez wylomu: wieża, ziarno 1, capture_blocked i !wall_breached (210). Obrońca: taran, ziarno 4 (226). Remis: bez machiny, ziarno 1 (238-239). Brak odstępstwa od K2.
3. NAPRAW. Test zapis_i_odczyt (linie 318-339) dla zdobycia i remisu: assert_cleared przed zapisem, save_json -> load_json, porównanie z po_odczycie, ponowny zapis bajt w bajt. Na bazie FAILED w assert przed zapisem, więc test rozróżnia. Zastrzeżenie z odpowiedzi potwierdzone: sam round-trip zapis/odczyt zeruje zaznaczenie już w save_snapshot (playable.rs:2656) i load (2716-2717). Test jest zatem wiarygodny dzięki assert_cleared przed zapisem.
4. NAPRAW. Poprawka w siege_battle_apply.rs:2185-2188 (clear_planned_march_for_unit(UnitId(selected), false) przed zerowaniem). Zgodna z web 7090-7092 i 31050-31067. Test zwykly_plan_marszu_odznaczanej_jednostki_znika (287-314) zielony na poprawce, FAILED na bazie (linia 308). Zmiana mieści się w allowlist (siege_battle_apply.rs). Notatka 2 operatora „poza allowlistą” była błędna. Uwaga nieblokująca: gałąź „plan z atakiem zostaje” (force=false, playable.rs:1249-1256) jest prawdziwa w kodzie, ale nie ma na nią testu.
5. NAPRAW (opis w r2). Odpowiedź ma rację: baza d2dfefdb nie ma apply_finished_outcome, więc „czerwone na kodzie bazy” z r1 nie było pomiarem bazy. Test z tej rundy kompiluje się na bazie (zweryfikowane) i daje pomiar: 6 FAILED, 2 ok. Opis r2 powinien podać ten wynik zamiast „4 czerwone” i mutacji. Nie blokuje integracji kodu.

## Uwagi nieblokujące (do raportu r2 lub integracji, bez zmian kodu)

- Opis r2: podać pomiar bazy z tej rundy (6 FAILED, 2 ok) zamiast „4 czerwone” z r1 (zarzut 5).
- Komentarz w teście (p6 linia 243): „onCancel sceny” można uzupełnić o rozróżnienie deploy (37035) i bitwa (37018).
- Brak testu dla gałęzi „plan z atakiem zostaje” (zarzut 4).
- Test zapis/odczyt obejmuje zdobycie i remis, nie wygraną bez wylomu ani obrońcę (wystarczające dla K4).

## Bramki i granice

- Przed FC: nic nie pushowane, nie zmergowane, bez PR. `git branch -r --contains` nie zwraca gałęzi zdalnych.
- gra/ i WERSJE.md nietknięte (diff nie zawiera tych ścieżek). Brak npm run build/dev.
- Worktree FC (fc-URM-ODZNACZENIE-20261223-r1) i pomocniczy base (fc-base-r1) usunięte po zakończeniu, katalogi cargo targetów FC usunięte.

NASTĘPNY KROK: integracja orkiestratora (Medium) po akceptacji FC, a w r2 poprawka opisu (zarzut 5). Bez deployu i push.
DEPLOY/PUSH: NIE WYKONANO
