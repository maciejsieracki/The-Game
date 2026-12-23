# DISPATCH R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223 (dział D3 SILNIK-DTO, pozycja 24)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 24); zwolnił się slot po D3-8.
BAZA: 60227c2c439f45b2fda438967c113ea9f756816c = lokalne scalenie wip b0810f4c2a27974e51c8be12260411ddd8b73b11 z gałęzią rust-port-wip/claude-d3-zloza-era-dto-fc@44ef1afbc (D3-8, jeszcze niescalona; dokłada pole hexState.zlozeUkryte).

## KONTEKST
- Kompaktowy render_session, format 2: src-tauri/src/render_payload.rs (koder i dekoder Rust), dekoder frontu frontend-v2/src/rendering/renderPayload.ts, wspólne wzorce frontend-v2/src/rendering/fixtures/render-session-{compact,full}.json.
- Decyzja orkiestratora 2026-12-23: limit 500 000 B przy 168x120 obowiązuje dla KAŻDEGO typu świata, także w późnej grze; wariant V2 z raportu D3-6 (dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223/10-operator-r1.md): rzeki jako indeksy heksów zamiast {q,r} plus hexState jako słownik powtarzalnych wpisów i pary indeks-wzorzec.
- Pomiary sprzed D3-8: Wyspy/13732 start 550 681 B (V2 szacunkowo 280 155), po 600 turach z wyłączoną mgłą 638 499 B. D3-8 dołożyło na Kontynentach ok. 26 kB.

## NAJPIERW
1. Baza się nie kompiluje w testach renderera: w rust-port/renderer/tests/view_frame_objects.rs dopisz `zloze_ukryte: None,` po `zloze: None,` w literale HexDynDto (warunek integracji z Final Control D3-8). Osobny commit.
2. Stan PRZED: bramki i tabela bajtów całości oraz pól (hexState, rivers, riverEdges, riverRenderPaths, reszta) dla wszystkich typów świata z generatora.

## GOAL
Odpowiedź render_session przy 168x120 mieści się w 500 000 B dla każdego typu świata, na starcie i w późnej grze, a front i Rust odtwarzają z niej dokładnie te same dane co przed zmianą.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Koder i oba dekodery (Rust, front) obsługują V2; numer formatu podniesiony; odpowiedź w nieznanym formacie albo z indeksem spoza zakresu daje czytelny błąd, nie ciche złe dane.
2. Bezstratność: encode -> tekst JSON -> decode równa się pełnym DTO dla każdego mierzonego stanu; front dekoduje wspólny wzorzec do tego samego pełnego JSON.
3. Test limitu 500 000 B: Kontynenty i Wyspy, start i późna gra, 4 seedy. Pozostałe typy świata zmierzone w raporcie (przynajmniej jeden seed) i mieszczące się w limicie.
4. „Późna gra" jest zdefiniowana i uczciwa: stan z komend silnika albo publicznego API stanu, z miastami i odkrytą lub wyłączoną mgłą; ulepszenia i drogi na wielu heksach (słownik rośnie), a jeśli silnik ich sam nie tworzy, stan syntetyczny oznaczony jako syntetyczny. Zapas do limitu podany liczbowo.
5. Gdy któryś stan nadal przekracza limit: pomiar w raporcie i DECISION_REQUIRED, bez podnoszenia limitu i bez pomijania stanu.
6. Mutacje: wyłączenie słownika hexState i osobno indeksów rzek czerwieni test limitu; błąd w jednym wpisie słownika czerwieni test bezstratności.
7. Czas kodowania i dekodowania przed i po (jeden pomiar na Wyspach), a łączny czas testów src-tauri --lib podany przed i po; ciężkie przebiegi wielu seedów nie mogą wydłużyć bramki więcej niż dwukrotnie (resztę oznacz #[ignore] z komendą uruchomienia i uruchom ją w tym temacie).
8. Pełne DTO (MapViewDto, RenderLayersDto) i komendy mostu bez zmian.

## ALLOWLISTA
src-tauri/src/render_payload.rs, src-tauri/src/render_payload_fog_tests.rs, src-tauri/src/lib.rs (tylko testy i deklaracje modułów testowych), nowe src-tauri/src/render_payload_*_tests.rs; src-tauri/frontend-v2/src/rendering/renderPayload.ts, renderPayload.test.mjs, fixtures/render-session-*.json; typy formatu kompaktowego we froncie, jeśli leżą w frontend-v2/src/viewmodel/types.ts (tylko one); jeden wiersz w rust-port/renderer/tests/view_frame_objects.rs; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223/.
NIE: rust-port/engine/src/** (bridge.rs: trwa D3-25; render_frame.rs, save_load.rs, playable.rs: D4), rust-port/view-model/src/**, rust-port/renderer/src/** (D1), src-tauri/src/gpu3d/** (D2), gra/, WERSJE.md, playbook.json.

## BRAMKI
src-tauri: cargo test --lib, clippy testów (znany dług: incompatible_msrv w engine/src/bridge.rs:34), fmt; front: node --test na wszystkich *.test.mjs, tsc, npm run check w frontend-v2; renderer: cargo test --test view_frame_objects; git diff --check. Wynik obok stanu PRZED. Przed Final Control git merge-tree ze świeżym wip.
PLIKI POMOCNICZE: tylko nazwy `wyspy-*` w scratchDir (równolegle pracują inne tematy); mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz podawania szacunku jako pomiaru. Zakaz testu limitu tylko na stanie, który i tak się mieścił. Zakaz przedstawiania stanu syntetycznego jako stanu z gry. Zakaz stopek z nazwą modelu: Co-Authored-By: Claude <noreply@anthropic.com>.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
