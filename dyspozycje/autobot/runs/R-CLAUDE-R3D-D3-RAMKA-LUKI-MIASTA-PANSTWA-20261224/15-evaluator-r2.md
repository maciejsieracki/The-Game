# EVALUATOR, runda 2: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224

STATUS: FAIL (limit 500 000 B przekroczony; 5 czerwonych testów okna 3D, których raport Operatora nie zawiera)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224
GOAL: trzy gałęzie D3 (D3-36/37/53, D3-24 z D3-8, D3-46/47) scalone z wip 7ba1ad185, a listy luk zgodne ze stanem po D6-21 i D6-29a.

Oceniany commit: aad04e812 (scalenie fbc9a2921, listy luk fa68f0da8, raport). Pomiary we własnym świeżym worktree. Uwzględniłem oba dopiski z `21-dopisek-allowlista.md`; pojawił się w runDir w trakcie oceny.

## Najważniejsze

Samo scalenie i listy luk są poprawne. Temat nie może przejść dalej z dwóch powodów:

1. Odpowiedź `render_session` ma 518 220 B przy limicie 500 000 B. Operator zgłosił to uczciwie. Dopisek 1 daje już zgodę na poprawkę w koderze.
2. `cargo test --features gpu3d` w `src-tauri` ma 5 czerwonych testów na scalonym drzewie i 0 na wip 7ba1ad185. Dispatch rundy wymagał tylko `check`, więc Operator tego nie zobaczył. Przyczyną są zmiany z gałęzi D3. Według mojej analizy nieaktualne są oczekiwania testów, a nie kod okna.

## Ustalenia

1. `src-tauri/src/render_payload.rs:492` (`encode_frame`): `overlays.workerFields` idzie bez pakowania. Test `payload_limit_continents_dense_wizard_seed_99` jest czerwony: 518 220 B. Poprawka według dopisku 1: grupowanie według właściciela z indeksami heksów, dekoder `renderPayload.ts`, wspólne wzorce, nowy numer układu, test koder → dekoder (wielu właścicieli i pusto), 13 z 13 testów `payload_limit` zielonych.
2. `src-tauri/src/gpu3d/map_click.rs:1763` i `:1863`: czerwone przez dane testowe `testdata/city-panel.json` (2 wpisy) i `testdata/city-panel-march.json` (8 wpisów). Dane mówią, że Rzym gracza jest miastem-państwem i nie jest stolicą. Ramka daje odwrotnie, czyli tak, jak naprawiły D3-37/53. Poprawka: `isCityState: false`, `isCapital: true` w tych 10 wpisach; asercje bez zmian.
3. `src-tauri/src/gpu3d/scene.rs:4430`: test zakłada, że ramka sesji nie ma żadnej nakładki. Od D3-36 ma pola robotników, a web pokazuje je domyślnie (`showWorkerOverlay = true`, main.ts:15419, pin 07d2fbd72). Poprawka: oczekiwać dokładnie nakładki robotników, nie usuwać asercji.
4. `src-tauri/src/gpu3d/scene.rs:1529`: na liście etykiet jest dodatkowo `worker:126,62`. Poprawka: porównywać plakietki miast po przedrostku `badge:` i osobno sprawdzić etykietę robotnika.
5. `src-tauri/src/gpu3d/plate_pick.rs:563`: 4 tekstury plakietek wobec 5 etykiet, bo pomocnicze `badges()` (`:274`) zwraca wszystkie etykiety, także robotnika. Poprawka: liczyć tylko `badge:`.
6. `rust-port/engine/src/domain/city_panel.rs:11`: komentarz nadal wymienia kolejkę produkcji jako D6-29, a stan już ją niesie. Poprawka: „stan niesie, podłączenie: D3-31”. Dopisek 1 na to pozwala.
7. `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223/14-operator-r2.md:86`: spacja na końcu linii, przez nią `node tools/bramki-przed-push.mjs` kończy się kodem 1. Usunąć (dopisek 1).

## Kryteria końca

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | Pliki zmienione tylko po jednej stronie są w fbc9a2921 identyczne z tą stroną (0 różnic). `bridge.rs` i `src-tauri/src/lib.rs` są identyczne z automatycznym wynikiem gita. Ręczne zmiany w scaleniu są tylko w `mod.rs`, `render_frame.rs` i `bridge_contract.rs`, a pliki `suites` zgadzają się z generatorem. Brak znaczników konfliktu. |
| 2 | FAŁSZ | Testy domyślne zielone, asercje nieosłabione. Z `--features gpu3d` 5 czerwonych (ustalenia 2–5), zielonych na wip. |
| 3 | PRAWDA | Straż zielona; po przywróceniu `clearing` i `pending_improvement` czerwona. |
| 4 | FAŁSZ | 518 220 B. Baza rundy b815c547d daje tyle samo, więc nie powstało to przy scaleniu z wip. |
| 5 | PRAWDA z jedną zmianą | Poza allowlistą tylko argument `tryT` w `hexInfoPanel.test.mjs`. Bez niego test pada („tryT is not a function”); dopisek 1 daje zgodę. |

Listy luk przeczytałem w całości, razem z 13 lukami `pre_battle`. Pola dodane przez wip do stanu i sesji to `postep_budynkow_usuniete_by_city`, `pending_improvements` i `hex_clearing`; żadne nie unieważnia pozostałych pozycji. Cytaty `playable.rs` :733-748, :747 i :1366 oraz web main.ts:16958-16973 zgadzają się.

`bridge_contract` obejmuje 35 komend, w tym `GetPreBattle`, `BuildImprovement`, `UndoImprovement` i cztery komendy kolejki. `guarded_commands` obejmuje 8 komend powłoki.

### Mutacje

| Mutacja | Wynik |
|---|---|
| `clearing` i `pending_improvement` z powrotem w `absent` | czerwona straż (`PlayableGame.pending_improvements`) |
| `session_render_frame` z pustymi kluczami tury | czerwone 2 testy D6-21, w tym `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` |
| `overlays_view` z pustymi faktami miast-państw | czerwony `founding_highlight_keeps_the_web_distance_and_city_limit` |

ZMIANY/COMMIT: brak zmian w kodzie w tym etapie, brak commita. Zapisany tylko ten raport.

## TESTY

| Bramka | Wynik |
|---|---|
| engine, wszystkie testy | 5790 zielonych, 0 czerwonych, 8 pominiętych |
| w tym bridge_contract, p4_364_render_frame, suite_guard | 67, 81, 7 |
| w tym r3d_podswietlenie_budowy, r3d_sejw_stan_3d | 41 (2 pominięte), 42 |
| w tym suite_g08, g11, g12 | 410, 511, 519 |
| view-model; client | 162; 329 |
| renderer; `--features gpu --no-run` | 847 (2 pominięte); kompiluje się |
| src-tauri `--lib` | 57 zielonych, 13 pominiętych |
| src-tauri `payload_limit -- --ignored` | **12 zielonych, 1 czerwony** |
| src-tauri `check --lib --features gpu3d` | zielona |
| src-tauri `test --features gpu3d`, aad04e812 | **283 zielone, 5 czerwonych, 21 pominiętych** |
| to samo, wip 7ba1ad185 | 284 zielone, 0 czerwonych, 8 pominiętych |
| clippy `-D warnings`, `fmt --check`: engine, view-model, client, src-tauri | zielone |
| `cargo +1.88.0 check --locked`: engine, view-model | zielone |
| front: `npm ci`, `tsc --noEmit`, `npm run check` | zielone |
| front: `node --test` | 738 zielonych, 0 czerwonych, 1 pominięty |
| `harness:mapa-duza` | zielona |
| `node tools/bramki-przed-push.mjs` | **kod 1**, tylko `git-diff-check` (ustalenie 7) |
| `generate.py` | bez różnic |

Największe odpowiedzi: Kontynenty 99 gęste 518 220 B, Kontynenty 13732 gęste 489 455 B, Wyspy 13732 gęste 483 650 B. Wszystkie w stanie syntetycznym; ten sam świat 99 w zwykłej późnej grze ma 276 129 B.

Liczby Operatora zgadzają się z moimi we wszystkich wspólnych bramkach. Nie uruchamiałem natywnej aplikacji ani części tylko dla CI (Windows, e2e Tauri, web_compare). Udziału pól robotników (71 228 B) nie mierzyłem osobno; pasuje do przyrostu z 446 226 B do 518 220 B.

BLOKADY: brak. Zgody potrzebne do ustaleń 1–7 dają dopiski 1 i 2.

Do wiadomości orkiestratora:
- Stopka trzech commitów rundy zawiera nazwę modelu, a dispatch i dopisek 1 wymagają wersji bez niej. Operator to zgłosił i uzasadnił regułą sesji. Commity są lokalne; decyzja przed publikacją.
- Próbne scalenie z aktualnym wip 7820ae10c ma jeden konflikt, w generowanym `rust-port/engine/tests/suites/README.md`. Wystarczy generator, potem `suite_guard`.
- Komentarz w `src-tauri/src/render_payload_limit_tests.rs:231` podaje jako największy rozmiar 446 226 B. To już nieprawda, a po pakowaniu wartość znów się zmieni. Dopisek 1 zakazuje zmian w testach limitu, więc komentarz wymaga osobnej zgody.

RUNDY: 2/5
NASTĘPNY KROK: Obrona r2 naprawia ustalenia 1–7, potem Final Control z pełnym `cargo test --features gpu3d` i 13 testami `payload_limit`.
DEPLOY/PUSH: NIE WYKONANO
