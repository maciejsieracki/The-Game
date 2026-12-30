STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224
GOAL: Po odcinku marszu z atakiem silnik otwiera bitwę w polu jak web tryLaunchMarchAttack → openPlayerMapUnitAttack (pin 07d2fbd72), a gracz rozstrzyga ją automatycznie z tym samym skutkiem na mapie. Final Control r5: ocena zarzutów 1-3 i kryteriów K1-K8 na stanie 9a54cd54820ab8160167e16ec111024a9e8a89fd.
ZMIANY/COMMIT: Brak zmian przez Final Control (nic nie commitowano, nie poprawiano kodu). Ocenione commity tematu: ca0cfd1f97 (rust-port/engine/src/domain/field_battle.rs, rust-port/engine/tests/p6_marsz_bitwa.rs), b1cdef259e (raport operatora), 9a54cd5482 (rust-port/engine/src/domain/city_capture_apply.rs: dwie funkcje na pub(crate); field_battle.rs; p6_marsz_bitwa.rs; plik raportu operatora). Baza merge: 59b222ed95 (merge-base OK). Zakres zmian rundy 5: 3 pliki w rust-port/engine.
TESTY:
- Zakres: `cargo +1.100.1 test --locked --test suite_g08 p6_marsz_bitwa` → 30 passed, 0 failed (K1 x6, K2 x5, K3 x9 w tym k3_fort_on_battle_hex_is_captured_only_when_attacker_stands_alone i k3_wonder_on_captured_fort_hex_passes_to_the_attacker, K4 x2, K5 x3, K6 x1).
- Pełny silnik: `cargo +1.100.1 test --locked --no-fail-fast` (rust-port/engine) → EXIT 0; 53 binarek wyników, sumarycznie 5864 passed, 0 failed.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` → EXIT 0.
- `cargo +1.100.1 fmt --check` → rc 0.
- `cargo +1.88.0 check --locked --lib` (MSRV) → rc 0.
- `git diff --check e8115e5f29 HEAD` → rc 0.
- `node tools/i18n/check-new-code-en.mjs --mode error ...` → 0 błędów, 33 ostrzeżeń niebloková (polskie słowo „BITW” w nazwach/komentarzach nowych linii: g08.rs:27 `mod p6_marsz_bitwa`, bridgeTypes.ts:77 i :432); exit 0.
- Generator wektorów K3: `node rust-port/engine/tests/p6_marsz_bitwa_gen.mjs <pin>/gra/src <frontend-v2/node_modules>` na `git archive 07d2fbd72` → wynik identyczny bajt w bajt z `tests/p6_marsz_bitwa_vectors/k3.json` (cmp OK).
- `cd src-tauri/frontend-v2 && npm run typecheck` → rc 0; `npm run typecheck:harness` → rc 0; `npx vitest run src/controller` → rc 0.
- `node tests/bridge_contract.cjs --handlers-only` → PASS (listy komend zgodne); tryb pełny z sondą Tauri NIE uruchomiony.
- Bramka `node tools/bramki-przed-push.mjs --base e8115e5f29`: NIE uruchomiono w całości (tylko --plan). Pozycje niesprawdzone: frontend-v2 newgame-rust-path, frontend `npm run check` i `harness:i18n`, `engine_inputs` (rust-port/renderer/tools/web_compare) clippy/fmt, `frontend-ci-sciezki-testy`, sonda Tauri bridge-contract. Żadna z nich nie dotyczy zmienionych w rundzie 5 plików (poza bridgeTypes.ts, który nie zmienił się w rundzie 5 i przeszedł typecheck).
- Usunięto worktree przeglądu i katalog CARGO_TARGET_DIR tematu po bramkach.

TABELA KRYTERIÓW (K1, dispatch + dopiski rund) — pomiar na 9a54cd5482:
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 otwarcie bitwy przy celu w zasięgu 1 i kasowanie planu; osobny test na każdy przypadek | p6_marsz_bitwa, filtr k1_: 6 testów ok (visible_target_at_order_opens_battle_on_arrival, target_in_reach_after_march..., target_farther_than_1..., nonexistent_target..., hidden_target_at_order..., segment_ends_two_hexes...) | spełnione |
| K1 test czerwony na bazie | NIE MIERZONO: plik p6_marsz_bitwa.rs nie istnieje na 59b222ed95; czerwony pomiar wymaga przeniesienia testów na bazę i osobnej kompilacji. Zmiany rundy 5 nie dotykają ścieżki K1 | niezmierzone (powód podany) |
| K2 składy, kotwica, teren, premia struktury, dane bitwy addytywnie w DTO | p6_marsz_bitwa, filtr k2_: 5 testów ok (w tym battle_data_in_state_dto_is_additive, fort_and_outpost_give_bonus..., combat_unit_from_march_is_anchor...) | spełnione; odmowa dla zaokrętowanej — nie zweryfikowano osobno w tej rundzie (poza zmianą rundy 5) |
| K3 rozstrzygnięcie automatyczne, straty, ruch zwycięzcy, odwrót, ziarno w sejwie, powtarzalność; wektory z generatora | filtr k3_: 9 testów ok; k3_same_game_same_outcome ok; k3_save_load_round_trip ok; generator K3 → cmp identyczny z k3.json | spełnione |
| K3 nowe: zdobycie fortu po bitwie (apply_fort_capture_by_occupation) i cud na terytorium zdobytego fortu | k3_fort_on_battle_hex_is_captured_only_when_attacker_stands_alone ok; k3_wonder_on_captured_fort_hex_passes_to_the_attacker ok (asercja pozytywna wymaga settle; test padłby bez poprawki) | spełnione |
| K4 rezygnacja z okna przed bitwą | filtr k4_: k4_cancel_closes_window_without_state_change ok, k4_without_window_cancel_and_resolve_are_rejected ok | spełnione |
| K5 co wolno przy czekającej bitwie, zapis/odczyt | filtr k5_: 3 testy ok (production_and_improvements_refused, during_battle_move_and_end_turn_rejected, save_with_window_does_not_contain_battle_as_web); k3_save_load_round_trip ok | spełnione |
| K6 brak wojny: jawna odmowa z kodem, bez zmiany stanu | k6_no_war_refuses_without_state_change ok | spełnione |
| K7 p4_1h_move_q6 zmieniony z uzasadnieniem; bridge_contract zgodny; typy frontu; tsc zielone | pełny silnik: p4_1h_move_q6 i bridge_contract ok (w 5864 passed, 0 failed); typecheck i typecheck:harness rc 0 | spełnione (uzasadnienie zmiany p4_1h_move_q6 nie audytowane w tej rundzie) |
| K8 jawna lista skutków webu bez cichych wartości domyślnych, z liniami webu | field_battle.rs nagłówek: nieprawdziwa pozycja o forcie usunięta; poz. 17 dopisana; linie webu sprawdzone: 16114 (funkcja), 16116 (begin), 16124 (settle), 16125 (overlay), 16126-16131 (hinty), 16132 (markCityStateDirty), 16134 (refreshFog), 34615 (wywołanie w bitwie). Różnica: web fort-territory.ts „331” wskazuje interfejs FortCaptureUnit, sama funkcja to 360-381 | spełnione z uwagą (nit: numer linii) |
| A1 dopiski r5: wip z fix bridge-contract-cjs (fba0026e82) dołączony; bramka zielona | `git merge-base --is-ancestor fba0026e82 HEAD` → tak; `bridge_contract.cjs --handlers-only` PASS; cargo bridge_contract ok w pełnym teście | spełnione (sonda Tauri nie uruchomiona) |
| A2 dopiski r5: apply_fort_capture_by_occupation w ścieżce zwycięstwa + test | field_battle.rs:479 sweep_fort_captures po apply_movement dla każdej rozstrzygniętej bitwy (jak web 34615); testy k3_fort_* ok | spełnione |
| A3 (dopisek r5 pkt 3, nazwy) | nie jest kryterium końca; nazwy zostają zgodnie z dopiskiem | nie dotyczy |
| A4 pełny test silnika, testy klienta, clippy, fmt, bramki | test silnika 5864 passed/0 failed; clippy -D warnings rc 0; fmt rc 0; testy klienta: typecheck + vitest src/controller rc 0; bramki-przed-push: tylko plan, niepełny przebieg (patrz TESTY) | częściowo: spełnione poza pełną bramką; pełnej bramki nie uruchomiono |

Kryteria niemierzalne osobno: brak. Kryteria z powodem niezmierzonym: K1 czerwony na bazie (plik testów nieobecny na bazie, osobna kompilacja poza zakresem rundy 5), pełna bramka przed pushem (poz. wymienione w TESTY).

OCENA ZARZUTÓW (brak odpowiedzi z autorów, każdy zarzut liczy się jak PRZYJMUJĘ, §3c pkt 2):
1. sweep_fort_captures nie przenosi cudów: NAPRAW (zrobione w 9a54cd5482). Zweryfikowane: field_battle.rs:507 `wonder_snapshot` przed zdobyciem, field_battle.rs:549 `settle_wonders` po zdobyciu tylko gdy `events` niepuste; web main.ts:16116/16124 i warunek `if (evs.length === 0) return 0` (main.ts:16123) są odwzorowane. Test K3 z cudem na hexie fortu; asercja pozytywna wymaga transferu.
2. Nagłówek field_battle.rs (lista K8): NAPRAW. Nieprawdziwa pozycja o forcie usunięta; poz. 17 z fog (refreshFog, main.ts:16134), markCityStateDirty (16132), overlay (16125), hinty (16126-16131), powiadomienia o cudach. Uwaga do zarzutu: w zarzucie podano linie 16137-16139 dla refreshFog; właściwa linia to 16134 i tak jest w nagłówku.
3. Raport operatora 26-operator-r5 „Port robi to samo”: NAPRAW (plik raportu zmieniony w 9a54cd5482, +5 linii). Treści raportu nie oceniano: katalog raportów nie był czytany zgodnie z zleceniem; ocena dotyczy wyłącznie zmiany w kodzie i nagłówku.

NOTATKI (nie blokują integracji):
a. field_battle.rs (blok ca0cfd1f97, odwołanie „game/fort-territory.ts:331”) oraz fort_territory.rs (komentarz „fort-territory.ts:331-349”): linia 331 to interfejs FortCaptureUnit, funkcja applyFortCaptureByOccupation to 360-381. Poprawka: zmienić numer linii na 360-381 (styl/numer linii, nie wada).
b. K8 nie wymienia pozostałych wywołań web sweepFortCaptures: main.ts:15146, 38139 (koniec tury), 43062 (faza AI), 43428, 43661, 44158 (koniec ruchu gracza i AI). Port wywołuje sweep wyłącznie na ścieżce bitwy (field_battle.rs:479) i nie ma zdobywania fortów przez wejście wojska na zwykłym ruchu ani w fazie AI. Nagłówek poz. 17 ogranicza zakres do „for every decided battle”, więc nie jest to ukryty skutek tego tematu, ale to osobna luka względem webu. Zalecenie dla integratora: osobna pozycja w rejestrze (nie w tym temacie).
c. Pełna bramka przed pushem nie została uruchomiona w tej ocenie (patrz TESTY). Żadna pozycja niesprawdzona nie dotyczy plików zmienionych w rundzie 5.

DECYZJE: brak pytań do właściciela; web rozstrzyga wszystkie zarzuty (dopisek działu r5).
BLOKADY: brak blokad naruszających zakres. Zmierzone bramki zielone. Niezmierzone: K1 czerwony na bazie, pełna bramka.
RUNDY: 5/10 (zlecone); ostatni werdykt: PASS-WITH-NOTES; decyzja wymagana: brak.
NASTĘPNY KROK: integracja przez orkiestrator po zatwierdzeniu Final Control (bez deployu i pushu). Notatki a-b jako pozycje do rejestru lub do poprawki kosmetycznej przed integracją według uznania orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
