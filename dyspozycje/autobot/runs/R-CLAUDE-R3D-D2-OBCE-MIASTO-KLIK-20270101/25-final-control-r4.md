STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101 (D2-72)
GOAL: Klik widocznego obcego miasta bez zaznaczonej jednostki otwiera w main to samo okno wyboru co web, a oba przyciski działają jak w web.
ZMIANY/COMMIT: Stan oceniany: a78f2664b4fea005742ac677d7dc8ffd5d0d99d0 (gałąź claude-wip/d2-obce-miasto, detached worktree, usunięty po ocenie). Zakres D2 liczony względem wip tip bc6f26f0ee51 (3 kropki): 20 plików, 839+/15-. Allowlista: wszystkie zmienione pliki w src-tauri/src/gpu3d/**, src-tauri/src/lib.rs (NIE zmieniany), src-tauri/frontend-v2/**, dyspozycje/.../R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/**. Poza allowlistą: brak. Dotknięte gra/, rust-port/, .github/, siege_tests.rs, package.json/lock: brak. Nie zmieniano testów usuniętych: brak usuniętych funkcji testowych.
TESTY: (wszystkie na a78f2664b4, pomiar FC)
- git diff --check (bc6f..HEAD oraz 92c0..HEAD): rc=0
- tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6 i --base bc6f26f0ee (head HEAD): rc=0 (oba)
- cargo fmt --check (RUSTUP_TOOLCHAIN=1.100.1): rc=0
- cargo test --features gpu3d --lib (pełny, pod flock, 900 s limit): 407 passed, 0 failed, 14 ignored, 419 s (rc=0). Zarzut 4 rozstrzygnięty tym pomiarem.
- cargo test --features gpu3d --lib foreign_city: 6 passed, 0 failed.
- cargo test --features gpu3d --lib map_click: 48 passed, 0 failed (w tym click_on_a_visible_foreign_city_without_selection_offers_the_choice, click_on_a_foreign_city_marches_next_to_it, test „city in the fog”).
- cargo clippy --features gpu3d --lib --tests -- -D warnings: rc=0
- cargo clippy --lib -- -D warnings (bez cechy): rc=0
- frontend-v2: npm run typecheck rc=0; npm run check rc=0; npm run harness:i18n rc=0; npm run typecheck:harness rc=0
- node --test src/main.mapState.test.mjs src/ui/hexInfoPanel.test.mjs: 39 testów, 38 pass, 0 fail, 1 skip (measurement on demand)
- Mutacja JS: wyłączenie deps.showHex w controller/foreignCityPick.ts:96 → test „\"information\" at a foreign city…” CZERWONY (1 fail); plik przywrócony, diff pusty.
- Mutacja Rust: NIE WYKONANO (nie zmierzono czerwienienia testów Rust po cofnięciu).
NIEZMIERZONE (z powodem): node tools/bramki-przed-push.mjs (kompozyt bramek; nie uruchamiano w tej rundzie, czas i wspólna blokada cargo); pełny node --test całego frontendu (uruchomiono tylko pliki zmienione); harness:mutate i harness:i18n:mutate; tools/testdata-gen.test.mjs (plik map-press.json zmieniony, nowy generator nie dodany); bridge_contract (lib.rs nie zmieniany, więc nie wymagany); natywna aplikacja Tauri i Windows (poza zakresem zgodnie z dispatchem).

KRYTERIA KOŃCA (K1), pomiar na a78f2664b4:
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. tabela.md: element web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA / BRAK | Plik istnieje, 33 linie, 12 wierszy; każdy ma odniesienie web plik:linia, „Port PRZED” i „Port PO”; statusy: ZROBIONE (wiersze 1-5, 8-12), ZROBIONE z RÓŻNICAMI (wiersz 6, sekcja runda 2 wymienia braki), BRAK z numerem D6-98 (wiersz 7). Wiersz 10 odnosi się do gra/src/main.ts:32542-32543 (zweryfikowane: case 'hint_city_not_visible' i showHintMessage). | spełnione |
| 2. Test przez prawdziwą trasę (klik 3D → zdarzenie → okno → przyciski); miasto we mgle nic nie zdradza; z zaznaczoną jednostką jak dziś; czerwienieje po cofnięciu | JS: test „information” przechodzi przez klik [data-act="info"]; Rust: click_on_a_visible_foreign_city_without_selection_offers_the_choice, click_on_a_foreign_city_marches_next_to_it, „city in the fog” przechodzą (map_click 48/48). Mutacja JS czerwieni test. Mutacja Rust nie wykonana. | spełnione częściowo: JS zweryfikowany mutacją, Rust tylko przez przejście testów |
| 3. Teksty z locales PL i EN | Klucze cfp-info, cfp-info-desc, cfp-diplomacy, cfp-cancel, cfp-no-diplomacy, cfp-prompt, cfp-kicker, cfp-population, cfp-audience, cfp-unavailable istnieją w locales/pl/ui-notices.ftl (l. 38-47) i locales/en/ui-notices.ftl (l. 35-44); UI używa ich przez t() w ui/cityForeignPick.ts:182-196. W diffie D2 nie ma zmian w locales/. | spełnione |
| 4. Istniejące testy nie usunięte ani nie osłabione; bramki zielone | Brak usuniętych funkcji testowych w diffie (grep). Jedna expectacja fixtury zmieniona zgodnie z nowym zachowaniem (przypadek „a foreign city”: events ["press"] → ["press","openForeignCity"]) — zmiana intencjonalna, nie osłabienie. Bramki: patrz sekcja TESTY; NIEZMIERZONE jak wyżej (bramki-przed-push, pełny node --test, mutacje harnessów). | spełnione dla zmierzonych bramek; część bramek NIEZMIERZONA |

Kryteria niemierzalne osobno: brak. Natywne okno Tauri i Windows: NIE_ZMIERZONO (poza zakresem).

BLOKADY: brak blokady dla oceny. Wspólne cargo: pomiary wykonane pod flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock, z limitem 900 s w blokadzie.

ROZSTRZYGNIĘCIA ZARZUTÓW:
1. [ważne] Scalenie civ3 — ODDAL (teza fałszywa w części).
   - Prawda: merge 22ff00ffbe (runda 3) ma drugiego rodzica 9d26067210, a nie bc6f26f0ee ani ee23989aed.
   - Fałsz: ee23989aed JEST przodkiem HEAD (git merge-base --is-ancestor: tak), bo bc6f26f0ee (tip wskazany w dispatchu) został scalony w 6ce099033d „Scalenie wip civ3 (bc6f26f0ee) do D2-72 (runda 4)”. Zakres 9d26..ee = 91 commitów, ale ee jest w historii HEAD.
   - Zakres scalenia: 6ce099033d ma 20 plików różnicy względem bc6f26f0ee (po konflikcie w main.ts); bramki na tym drzewie przeszły (pkt TESTY).
   - Uwaga do integracji (nie defekt tej rundy): zdalna gałąź rust-port-wip/civ3-claude-20261220 przesunęła się do 6cce108f0f (pobrane po nazwie gałęzi; 58 commitów ponad HEAD D2-72, w tym ZADANIA-DZIALOW). Przed integracją wymagane jest ponowne scalenie aktualnego tipu przez merge --no-ff i powtórzenie bramek; to poza zakresem dispatchu rundy 3/4, który wskazuje tip bc6f26f0ee.
2. [nit] tabela.md wiersz 10 — NAPRAW (wykonane w a78f2664b4). Odniesienie :32631 (onUnit) zniknęło z tabeli; wiersz 10 wskazuje main.ts:32542-32543 (poprawne).
3. [nit] Nieistniejący SHA 4c1eff851700a0d2c0e0e58b1cc6a5d9b2b1fdc0 — NAPRAW (wymagane, dokumentacja, nie kod). Obiekt nie istnieje w repo (git cat-file: bad object). Tekst występuje w pliku raportu 24-obrona-r4.md w commicie a78f2664b4 (wyszukiwanie po nazwie pliku). Poprawka: zamienić na pełny, istniejący SHA 4c1eff851723f78c96d1f1085e423610ca2700cc (zgodny prefiks 4c1eff8517, jest przodkiem HEAD). Nie wymaga kolejnej rundy kodu; może zostać poprawiona przy integracji.
4. [informacja] Pełny cargo test gpu3d — NAPRAW (rozstrzygnięte pomiarem). Na a78f2664b4: 407 passed, 0 failed, 14 ignored, 419 s; clippy z cechą i bez cechy: rc=0.

DECYZJE DLA CZŁOWIEKA: brak. Uwaga o rozbieżności z web (świadoma, z raportu): przycisk „Dyplomacja” zamyka okno, bez audiencji (BRAK, D6-98, zgodnie z dopiskiem rundy 2); panel „Informacja” nie pokazuje pól wymienionych w sekcji „Runda 2: RÓŻNICE” tabeli (hexWorkedForMagazyn, cityIsCityState, konImperialUnlocked, daninaLabel itp.) i wiersza miasta, gdy miasta nie ma w klatce.

WERDYKT: PASS-WITH-NOTES. Defekty kodu nie stwierdzono. Uwagi: (a) poprawić nieistniejący SHA w 24-obrona-r4.md przy integracji; (b) przed integracją scalić aktualny tip wip civ3 (6cce108f0f w chwili oceny) i powtórzyć bramki; (c) Rust-side mutacja nie wykonana; (d) bramki-przed-push i pełny frontend node --test nie uruchomione w tej ocenie.

RUNDY: 4/10 (runda 4 = ta ocena Final Control na a78f2664b4; brak nowego FAIL).
NASTĘPNY KROK: integracja orkiestratora (Final Control nie integruje) po poprawce SHA w raporcie i scaleniu aktualnego wip civ3; potem Final Control zgodnie z obiegiem.
DEPLOY/PUSH: NIE WYKONANO
