# R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 — raport Operatora, runda 4

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.

ZMIANY/COMMIT:
- Commit 8757f97d18e17d4e149160578fc03aa105396c0e (gałąź claude-wip/d3-karta-budynku, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-karta): naprawa ustalenia 1 z Final Control (bramka i18n-kod-en).
- Pliki (git add konkretnych plików, bez git add -A): src-tauri/frontend-v2/src/controller/buildingCardRules.test.mjs, src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts, src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts, src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs, src-tauri/frontend-v2/tools/dom-harness/run-c4.mjs, src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2d.mjs, src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs, src-tauri/frontend-v2/tools/repin-r4-exclusions.json (25 wstawień, 25 usunięć).
- Zmiana wyłącznie tekstowa: komentarze, nazwy testów i komunikaty przetłumaczone na angielski, bez zmiany logiki. Wpisy ledgera (repin-r4-exclusions.json) dla sześciu zmienionych linii buildingAdapter.ts zaktualizowano tekstem; klasa (komentarze) i liczba wyłączeń (2360) bez zmian; zaktualizowano sha256 i rozmiar portu po odwróceniu nakładki (sha256 a22ffb3db3e16052f955daa8fffe8d06b7f47ef3cdee56182fdb13aad4b2dc5d, 20550 bajtów; poprzednio f045538dcf8a…/20528).
- Nie zmieniano: gra/, WERSJE.md, playbook.json, reguł D6, lib.rs, bridge_contract.cjs, stanu silnika. Ostrzeżenia nieblokujące w rust-port/engine/src/domain/building_card_view.rs (7 trafień słowa „miast” w identyfikatorach istniejącego API: MiastoParams, parse_miasto_params, nazwa pliku miasto-params.json) nie zostały zmienione, bo zmiana nazwy zmieniłaby publiczne API i ścieżkę pliku.
- Untracked, nie moje, nie dodane: runs/.../19-evaluator-r3.md, runs/.../21-final-control-r3.md.
- Raport tej rundy (22-operator-r4.md) jest w osobnym commicie po commicie poprawki.

TESTY (pomiary na 8757f97d18):

Ustalenie 1 (bramka i18n-kod-en):
- node tools/i18n/check-new-code-en.mjs (argumenty bramki i18n-kod-en): przed poprawką 15 trafień blokujących, po poprawce 0 trafień blokujących; 7 ostrzeżeń nieblokujących (jak wyżej).
- Przed poprawką wykryto dodatkowo 3 trafienia, których FC nie wymienił (buildingCardRules.test.mjs:91, :93, :98); przetłumaczono je razem z pozostałymi (łącznie 15 wskazanych przez checker).
- npm run check (frontend-v2): kod 0; verify-repin-r4-exclusions: wyłączeń=2360, niezgodnych=0.
- node --test src/controller/buildingCardRules.test.mjs: 7 pass, 0 fail.

Ustalenie 2 (pomiary niewykonane w kontroli):
- cargo +1.100.1 fmt --all -- --check: view-model kod 0; engine kod 0; src-tauri kod 0 (fmt renderer/tools/web_compare/engine_inputs: w bramce engine-inputs-clippy, zielona).
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings: view-model kod 0; engine kod 0; src-tauri kod 0; src-tauri z --features gpu3d -- -D warnings kod 0; client, renderer, engine_inputs: w bramkach client-clippy, renderer-clippy, engine-inputs-clippy zielone.
- cargo +1.88.0 check --locked --all-targets (engine): kod 0 (Finished).
- Pełny cargo test --locked --all-targets --no-fail-fast (engine, bramka engine-testy): zielona, kod 0, 2545 s. Liczby passed nie odnotowano w logu bramki; kontrola FC miała 2292 passed, 0 failed przed przerwaniem.
- cargo +1.100.1 test --locked --lib (src-tauri): 85 passed, 0 failed.
- Bramki z przebiegu bramki-przed-push --pelne (wszystkie zielone): git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, view-model-testy, engine-inputs-clippy, gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, view-model-clippy, client-clippy, renderer-clippy, renderer-testy.
- Czerwone: brak.
- Wynik tekstowy bramki --pelne: NIEPELNY. Powód: pozycje tylko-CI (frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml) oraz harnessy Chromium/Playwright (mapa-duza, newgame), które lokalnie nie są gwarantowane. Kod wyjścia tego przebiegu nie został odnotowany w logu, więc nie podaję go jako 0.
- src-tauri-clippy (w bramce: NIE SPRAWDZONO, brak dist): dist zbudowano przez npx vite build (kod 0), następnie zmierzono ręcznie komendy tej bramki (fmt, clippy -D warnings, clippy z gpu3d): wszystkie kod 0. Po pomiarze dist usunięto.
- git diff --check (HEAD~1..HEAD): kod 0.

Pozostałe punkty FC (decyzje, nie naprawy):
- Pkt 3 (ledger buildingAdapter 83 -> 147, verifier 2296 -> 2360): w tej rundzie nie zmieniono liczby, tylko tekst i sha wpisów. Przyrost +64 pozostaje do decyzji właściciela. Operator nie przedstawia go jako mały.
- Pkt 4 (zakres poza allowlistą: rust-port/engine/Cargo.toml [[test]], pliki tools/dom-harness, tools/repin-r4-exclusions.json, tools/verify-repin-r4-exclusions.test.mjs): bez zmian. Decyzja właściciela.
- Pkt 5 (prefetch 107 zapytań, karta poza panelem miasta pokazuje „—”): NIE ZMIERZONO. Pozostaje do decyzji.
- Pkt 6 (parytet c4 213 i repin-ui2d 390 vs 318): harness:c4 w tej rundzie nie był uruchamiany. harness:repin-ui2d próbowano uruchomić: wymaga drzewa web z gra/src/audio/utwory/zelazo, którego nie ma w pinie 07d2fbd72 (harness oczekuje innego drzewa web, origin/main). NIE ZWERYFIKOWANO. Harness nie został zmieniony ani pominięty w gate'ach kryterium 5.
- Pkt 7 (civBonusy): nie zmieniono. Uwaga do rozliczenia: w raporcie rundy 3 napisałem, że warunek dispatchu r3 pkt 3 jest spełniony, a nie wdrożyłem go. To był mój błąd rozliczenia. Stan faktyczny według FC: silnik ma civ_bonusy_for_civ_key (rust-port/engine/src/domain/economy_city_fns.rs:249), ale BuildingCardQuery (building_card_view.rs:61-70) nie niesie klucza cywilizacji. W tej rundzie nie ustalono, czy stan sesji niesie cywilizację właściciela. Nazwana luka w DTO (view-model/src/building_card.rs:19-23) istnieje. Decyzja: zaakceptować nazwaną lukę albo zlecić osobny temat z implementacją.
- Pkt 8 (nota pre-existing): patrz pkt 6; nie zweryfikowano.

BLOKADY:
- Brak blokad technicznych kryterium 5 (wszystkie zmierzone bramki zielone, patrz wyżej).
- Do decyzji właściciela: pkt 3 (ledger +64), pkt 4 (zakres poza allowlistą), pkt 5 (prefetch 107 i „—” poza panelem), pkt 6 (parytet c4/repin-ui2d, bez pomiaru), pkt 7 (civBonusy, luka do zaakceptowania lub implementacja).
- Kryterium 5 w sensie literalnym („bramki zielone”): zielone poza pozycjami tylko-CI i Playwright, oraz src-tauri-clippy mierzonym ręcznie.

RUNDY: 4/10

NASTĘPNY KROK: Evaluator i Final Control rundy 4 dla commitów 8757f97d18 oraz raportu 22-operator-r4.md. Decyzje właściciela w pkt 3–7 przed integracją. Operator nie integruje, nie deployuje i nie pushuje.

DEPLOY/PUSH: NIE WYKONANO
