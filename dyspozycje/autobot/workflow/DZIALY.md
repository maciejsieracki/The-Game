# Działy AutoBot 3D (decyzja właściciela 2026-12-23: 3 sesje-działy)
Orkiestrator: sesja główna (integracja na rust-port-wip/civ3-claude-20261220, rejestry, raporty dla właściciela).
| Dział | Dziedzina plików | Gałęzie |
|---|---|---|
| D1 RENDERER | rust-port/renderer/** (bez src-tauri), tools/web_compare, testy renderera | claude-wip/d1-<temat>, wynik rust-port-wip/claude-d1-<temat>-fc |
| D2 OKNO | src-tauri/src/gpu3d/** (pętla, animacje, kamera, wejście), frontend-v2 tylko wywołania 3D | claude-wip/d2-…, …-d2-…-fc |
| D3 SILNIK-DTO | rust-port/engine/src/** (DTO/most dla 3D), src-tauri/src/render_payload.rs | claude-wip/d3-…, …-d3-…-fc |
Zasady działu: temat TYLKO z dispatchu orkiestratora (dyspozycje/autobot/runs/<ID>/00-dispatch.md na wip); pętla przez Workflow ze skryptem dyspozycje/autobot/workflow/autobot-temat-wf.js (opModel/evalModel opus, effort low); po FC: push commita FC na rust-port-wip/claude-dN-<temat>-fc, raporty 1*.md do runs/<ID>/ w tym commicie lub osobnym na tej gałęzi; NIE merge do wip, NIE PR, NIE parity-v2, NIE deploy; po temacie sprzątanie worktree/target; meldunek do orkiestratora (send_message) z SHA FC, werdyktem i jednym zdaniem.
| D4 MAPGEN | rust-port/engine/src/mapgen/** i przełączenie sesji na wierny generator (session start), testy mapgen; D3 nie dotyka mapgen | claude-wip/d4-…, …-d4-…-fc |
| D5 CI-NARZEDZIA-I18N | .github/**, tools/**, skrypty środowiska, harnessy, wolne testy (tylko ich infrastruktura), locales/** i i18n frontu | claude-wip/d5-…, …-d5-…-fc |
| D6 ROZGRYWKA | rust-port/engine/src/** poza DTO/render (D3) i mapgen (D4): tura AI, ustawienia gry, barbarzyńcy, sejw, zasady | claude-wip/d6-…, …-d6-…-fc |
Właściciel 2026-12-23: ograniczenie „tylko 3D” zniesione dla D5/D6 (duży wolny limit); 3D pracuje dalej.

### D5: testy silnika w grupach (obowiązuje po wejściu poz. 24 na wip)

- Nowy, usunięty lub przemianowany plik `rust-port/engine/tests/<nazwa>.rs`: z katalogu `rust-port/engine` uruchom `python3 tests/suites/generate.py` i zacommituj zmienione pliki `tests/suites/*` oraz `Cargo.toml`. Bez tego test `suite_guard` jest czerwony.
- Pliki z `crate::` (także pośrednio przez `tests/common/*`) generator wykrywa sam i daje im osobny program. Ręcznie do `MANUAL_STANDALONE` w `generate.py`, z powodem, dopisz tylko plik zmieniający stan procesu (env, katalog, hook paniki, globalne nadpisania) albo uruchamiany w skrypcie po nazwie `--test <nazwa>`; potem uruchom generator.
- Jeden dawny plik: `cargo test --locked --test suite_gNN <nazwa>::`; grupę podaje `tests/suites/README.md`. Plik samodzielny: `cargo test --locked --test <nazwa>`.
- Konflikt scalania w `tests/suites/*` lub w bloku GENERATED w `Cargo.toml`: weź dowolną stronę i uruchom generator ponownie.

- Testy silnika dzielą się na grupy `suite_gNN` po skrócie nazwy pliku, więc nowy test wystarczy dodać jako `tests/<nazwa>.rs` i uruchomić `python3 tests/suites/generate.py`; zmienia to co najwyżej jedną grupę i nie wymaga ręcznej rejestracji.
- Test trwający ponad 60 s solo dopisz do `SLOW_TESTS` w `tests/suites/generate.py` z pomiarem, do kroków „Slow engine targets” oraz „Clippy (slow targets)” w `.github/workflows/rust-engine.yml`, a także do poleceń `cargo test --locked --test <stem>` (bramka `engine-testy`) i `cargo clippy --locked --test <stem>` (bramka `engine-clippy`) w `tools/bramki-przed-push.map.json`; bez któregokolwiek z tych wpisów czerwieni `suite_guard` albo test K2 mapy bramek.

## Modele (dyspozycja właściciela 2026-12-23; źródło dla działów)

- Prace 3D (renderer, okno, kamera, mapa 3D, DTO/mosty pod 3D, generator map pod 3D): OPUS, effort LOW, wszystkie etapy (Operator, Evaluator, Obrona, Final Control).
- Pozostałe prace (CI, narzędzia, i18n, rozgrywka, raporty nie-3D): HAIKU, effort HIGH, wszystkie etapy.
- Effort HIGH dla prac nie-3D pochodzi z zasady modeli z 2026-12-21 w CLAUDE.md gałęzi dokumentacji `claude/rust-sivvrn`; właściciel 2026-12-23 zmienił tylko model (Sonnet → Haiku).
- Przydział: D1–D4 = OPUS low; D5, D6 = HAIKU high; D3 poz. 20 (raport obozów) = HAIKU high.

## Ciągłość pracy i rejestr (właściciel, 2026-12-23)

- Każdy dział prowadzi DOKŁADNIE 3 tematy naraz (decyzja właściciela 2026-12-23: wszystkie czaty mają takie same zasoby, czwartego Workflow nie startujemy), każdy jako osobny Workflow AutoBot. Kolejne rundy trwającego tematu to nie nowy start. Pracy nie prowadzi się ręcznie przez zwykłe subagenty.
- Gdy Workflow się kończy, w tej samej turze: push -fc, zgłoszenie SHA orkiestratorowi, sprzątanie dysku, start kolejnej pozycji.
- Stan pozycji dział zapisuje w swojej sekcji ZADANIA-DZIALOW.md znacznikami ▶ W TOKU / ✅ ZROBIONE / ⛔ BLOK. Commit tylko tego pliku, push przez fetch + rebase, bez force.
- Czytaj: docs/decyzje/R-PROC-AUTOBOT.md oraz skille .claude/skills/civ-autobot i civ-autobot-workflow.

- Brakujące pliki raportów (lista `missingReports` w wyniku Workflow): przed push -fc uruchom `node dyspozycje/autobot/workflow/zapisz-raporty.mjs` wg README.md obok skryptu, potem sprawdź pliki w runs/<ID>/.
