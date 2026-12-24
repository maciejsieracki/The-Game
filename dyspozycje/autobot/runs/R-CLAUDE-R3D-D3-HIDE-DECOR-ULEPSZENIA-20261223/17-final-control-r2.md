STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223
GOAL: zbiór ukrytych heksów (miasta, cuda, ulepszenia według main.ts:16877-16946, pin 07d2fbd72) liczony jedną funkcją i aktualny po `apply` oraz `set_map_object_rules`, w dowolnej kolejności.
ZMIANY/COMMIT: oceniany 1f46d505cf31f06278bb6b0fcaaea0d7083ce06e; brak zmian w kodzie w tym etapie.

ZAKRES: `git merge-base HEAD 3045ba7f3` = 3045ba7f3. Zmienione pliki (15): 5 w renderer/src (view.rs, view/decor_hide.rs, view/frame.rs, view/terrain.rs, session_map/objects.rs), 4 testy renderera, client/tests/decor_hidden_improvements.rs, 5 plików runs/<ID>/. Wszystkie w allowliście rundy 2. engine, view-model, src-tauri i gra bez zmian.

ZARZUTY: brak, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0).

KRYTERIA KOŃCA (pomiar własny, świeży worktree)

| Kryterium | Pomiar | Wynik |
|---|---|---|
| R2-1: kod rundy 1 na nowej bazie, bez utraty zmian z wip | `git diff 3045ba7f3 HEAD`: usunięte są tylko stare miejsca liczenia zbioru i ich komentarze; `set_map_object_rules`, `covering_improvement` i `sync_map_objects` z D1-22 zostały; żaden test nie usunięty, 8 dodanych | spełnione |
| R2-2: jedna funkcja zbioru; `covering_improvement` nie steruje | grep `solid_hidden_hexes`: jedna definicja (view/decor_hide.rs:113), wywołania w objects.rs:252, frame.rs:469, terrain.rs:173. Mutacja włączająca `covering_improvement` czerwieni `covering_improvement_does_not_steer_the_hidden_set` i 3 dalsze testy klienta | spełnione |
| R2-3: wpływ reguł `ExternalInputs` | Nie wpływają: argumenty funkcji to mapa, `hex_state` i środki; `set_map_object_rules` (frame.rs:622-628) woła tylko `sync_map_objects` (608-616), które zmienia `map_objects`, nie teren. Test apply→rules, rules→apply i zmiany reguł wobec świeżej sceny zielony; mutacja uzależniająca zbiór od reguł go czerwieni. Zbędnego przeliczania brak | spełnione |
| R2-4: silnik→DTO→renderer: taras i farma na lesie chowają, sąsiedzi bez zmian, plac budowy nie chowa | 6 testów `decor_hidden_improvements` zielonych; bryła tarasu = macierz zerowa, kępa pod farmą ukryta, reszta pasa wzgórz identyczna; mutacja „plac budowy chowa” czerwieni `wonder_site_keeps_the_hill_until_completed` | spełnione (uwaga 2) |
| R2-5: heks wypadający ze zbioru odzyskuje bryły; różnica wobec weba opisana | Trzecia klatka testu równa scenie wyjściowej; test wydm zielony; mutacje „zbiór tylko rośnie”, „bez odtworzenia wydm”, „wydmy niechowane” czerwone. Różnica opisana w decor_hide.rs, akapit „State, not events” | spełnione |
| R2-6: mutacje tarasów, lasu i wzniesień czerwienią testy | tarasy: 1 test czerwony; las: 4 w kliencie i 1 w rendererze; wzniesienia: 3; mutacja kontrolna (sama spacja): 0 | spełnione (uwaga 1) |
| R1: dane do warunków w DTO, tylko warunki z weba | Porównanie z pinem main.ts:16877-16946, relief-preserving-improvements.ts, isImprovementBlockedOnForest i ULEPSZENIA_ZYWNOSCIOWE: zgodne. Test predykatu dla par 24 kluczy wobec portów w silniku zielony. Potrzebne pola są już w DTO | spełnione |
| R1: rozmiar DTO 168x120 w limicie | `compact_render_session_standard_168x120_is_small_and_lossless` ok (src-tauri --lib) | spełnione |
| R1: bridge_contract zielony | `cargo test --test bridge_contract` w engine: 34/0; p4_364_render_frame, p4_364_dto_bridge, p4_364_bridge_layers: 18/0, 5/0, 48/0 | spełnione |
| R1: „plac budowy → 0 brył/lasu” | unieważnione korektą rundy 2; pin main.ts:5358 nie woła `hideDecorAtHex`, woła dopiero ukończenie (:5264) | nie dotyczy |

Nie zmierzono: stanu PRZED nie uruchamiałem ponownie. Kolumna PRZED niżej pochodzi z logów bramek pozostawionych w scratchpadzie (hidedecor-przed.sum). Przyrosty zgadzają się z liczbą dodanych testów w diffie (2 w rendererze, 6 w kliencie).

TESTY (zielone / czerwone / pominięte)

| Bramka | PRZED (z logu) | PO (pomiar własny) |
|---|---|---|
| renderer | 818/0/2 | 820/0/2 |
| renderer --features gpu | 935/0/4 | 937/0/4 |
| client | 104/0/0 | 110/0/0 |
| src-tauri --features gpu3d --lib | 133/0/1 | 133/0/1 |
| clippy -D warnings, renderer bez i z gpu | exit 0, 0 | exit 0, 0 |
| cargo fmt --check, renderer | exit 0 | exit 0 |
| cargo fmt --check, client | exit 1 | exit 1 |
| git diff --check | brak pomiaru | exit 0 |

fmt klienta: odstępstwa są tylko w advance_turn_cpu_snapshot.rs i empty_map_frame_rejection.rs, których commit nie dotyka. Nowy plik testu jest sformatowany.

UWAGI (nie wymagają poprawki przed integracją)
1. Gałąź `tarasy` pilnuje tylko test predykatu. W teście sceny taras stoi na wzgórzu, więc po wyłączeniu gałęzi heks i tak chowa gałąź wzniesień. Wynik na mapie jest ten sam, a kryterium 6 wymaga czerwonego testu, który jest.
2. Stan silnika nie ma trwającej budowy cudu, więc test placu budowy używa heksu podświetlonego jako miejsce pod cud. Gdy silnik dostanie place budowy w DTO, test trzeba oprzeć na prawdziwym placu.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
