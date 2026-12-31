# DISPATCH R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231 (dział D2 OKNO, pozycja D2-81)
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231 · RUNDA: 1/10 · DATA: 2026-12-31 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: haiku, effort medium (praca nie-3D); po 5 nieudanych rundach sonnet medium

## WYZWALACZ
Bitwa w porcie jest niema: brak dźwięków walki i tła, klawisz M nic nie wycisza.

## WZORZEC (web, pin 07d2fbd72, tylko git show)
- gra/src/battle/battleScene.ts:10936-10995 (klawisz M, przełączniki, wzmocnienia), :11043-11176 (AudioContext przy pierwszym geście, dźwięki syntetyzowane, tło). Przeczytaj cały blok audio i wszystkie miejsca, które wywołują dźwięki (_sfx*, _startAmbient), z progami i ograniczeniami częstości.

## NAJPIERW
Stan PRZED: co port ma z dźwięku; skąd front wie o zdarzeniach bitwy (battlePanels, zdarzenia z gpu3d); które okno ma fokus i gest użytkownika w bitwie.

## GOAL
W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach, a M wycisza i włącza jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-dzwieki.md: dźwięk → web (plik:linia, kiedy, parametry) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA (np. zdarzenie, którego port nie dostaje — nie zgaduj).
2. Parametry syntezy (częstotliwości, obwiednie, wzmocnienia, limity) identyczne z web.
3. M działa w oknie main i w oknie 3D, raz na naciśnięcie, z warunkami weba (pola tekstowe, Ctrl/Cmd/Alt).
4. Po końcu bitwy tło i dźwięki milkną; kolejna bitwa nie dubluje źródeł ani kontekstu audio.
5. Test przez prawdziwy kod frontu z atrapą AudioContext zapisującą węzły, czerwienieje po cofnięciu. Istniejące testy nie usunięte ani nie osłabione. Bramki zielone. Odsłuch na prawdziwym sprzęcie: NIE_ZMIERZONO.

## ALLOWLISTA
src-tauri/frontend-v2/**, src-tauri/src/gpu3d/** (bez scene.rs; tylko klawisz M i zdarzenia bitwy), src-tauri/src/lib.rs (tylko jeśli konieczne), locales/{pl,en}/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/**.
NIE: src-tauri/Cargo.toml, .github/, rust-port/**, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-bitwa-dzwieki, baza ede04721a5185f54ba7d32edd94ec5be208996b1 (wip). Zakres liczony względem niej. Równolegle D2-93 i D2-69 (window_keys, mapWindowKeys, main) oraz praca orkiestratora nad podpowiedzią heksa; D2-70 (battlePanels/page.ts) czeka na integrację (origin/rust-port-wip/claude-d2-podpowiedzi-fc): wypisz próbne scalenie z nim i z claude-wip/d2-klawisze-zapisu.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test funkcji syntezy niczego nie dowodzi, jeśli żadne zdarzenie bitwy jej nie wywołuje. Natywne okno: NIE_ZMIERZONO.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, git diff --check; frontend-v2: tsc, node --test, npm run check, harnessy i18n; node tools/bramki-przed-push.mjs; po zmianie lib.rs także bridge_contract.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; limit 10 rund.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Pliki pomocnicze tylko w worktree tematu lub w katalogu logów.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).
REGUŁA KOD-EN (wip od 25752064e, blokująca w CI): komentarze i nazwy testów w nowych liniach WYŁĄCZNIE po angielsku (bez polskich słów, także bez znaków diakrytycznych); w kodzie żadnych polskich znaków. Dane gry i oczekiwane teksty w kodzie: `i18n-allow: <powód>` w tej samej linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (można go dopisać poza allowlistą). Sprawdzenie na zatwierdzonym commicie gałęzi, w każdej roli: node tools/i18n/check-new-code-en.mjs --base <baza z IZOLACJI> --head HEAD (kod 0). Opisy commitów i raporty zostają po polsku.
Rust: CI używa 1.100.1. Wszystkie polecenia cargo uruchamiaj z RUSTUP_TOOLCHAIN=1.100.1 (toolchain jest zainstalowany; nie zmieniaj domyślnego, bo pracują na nim inne tematy).
Od wip f054416f0 (D5-70) node tools/bramki-przed-push.mjs przy zmianie frontend-v2 lub locales uruchamia też kroki frontu, mutacje i18n i harness kreatora (ok. 2-3 min): ustaw limit czasu co najmniej 10 min. Kod 2 z powodu node_modules lub pinów weba to brak środowiska: wykonaj podane polecenie w worktree albo wpisz NIESPRAWDZONE.
Zasada z wip (D5-53): test lub narzędzie frontu, które czyta NOWY pin weba (inny niż już wpisane), wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i w FRONTEND_CI_PINS w jego teście. Pin 07d2fbd72 sprawdź w web-pins.tsv przed użyciem w nowym teście.
Zasada z wip (D5-72): zmiana w rust-port/client wymaga node tools/bramki-przed-push.mjs --pelne przed oddaniem rundy; nowy crate z testami wymaga kroku cargo test w CI.
Nowa reguła wip (D5-82): każdy nowy plik *.json i generator gen-* w src-tauri/src/gpu3d/testdata musi mieć wpis w src-tauri/frontend-v2/tools/testdata-gen.registry.json (generators albo manual z powodem, po angielsku); bramka: w src-tauri/frontend-v2 node --test tools/testdata-gen.test.mjs. Rejestr dopisz do allowlisty.
MODELE 2026-12-30 (zastępuje wcześniejsze przydziały): prace 3D = sonnet, effort high; pozostałe = haiku, effort medium; wszystkie role. Przy pracy nad grafiką dispatch zawiera dokładny opis wyglądu i wzorce (web na pinie, plik:linia, zrzuty).
LIMIT RUND 2026-12-30 (wip 204a9f119, decyzja właściciela): do 10 rund na jedno ID bez pytania (zastępuje wcześniejsze 5).
Po 5 nieudanych rundach Haiku rundy 6-10 robi Sonnet medium (skrypt sam; wip 93e2e7736).
Po D1-26 (claude-d1-okno-lista-fc@918de8e55, info D1 dot. D2-49): lista okna trzyma SharedBatch = Arc<MeshBatch>; nowe grupy okna muszą trafić do gpu/list_cache.rs i do testu exported_batches w scene.rs.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-bitwa-dzwieki-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/10 (wdrożenie)
Runda 1 (10-operator-r1.md) zrobiła tylko pomiar i tabelę; BLOCK nie ma przyczyny zewnętrznej. W tej rundzie WDRÓŻ temat do końca, nie kończ na analizie.
1. Doczytaj web: battleScene.ts obwiednie taranu i katapulty (ok. :7366-7390, :7608-7625), koniec bitwy (ok. :10673), pozostałe wywołania _sfx*.
2. Łącznik zdarzeń bitwy z gpu3d do frontu (wzór: zdarzenia map3d://..., gpu3d/state_event.rs i battle_layer.rs); playback w rendererze czytaj, nie zmieniaj (rust-port/** poza allowlistą — czego nie da się dostać, wpisz jako BRAK ŹRÓDŁA).
3. Moduł syntezy w frontend-v2 z parametrami 1:1, klawisz M w main i w oknie 3D, sprzątanie po bitwie, testy na atrapie AudioContext.
4. Wszystkie bramki z dispatchu, commit kodu i raportu.
Stopka commita DOKŁADNIE jak w prompcie: `Co-Authored-By: Claude <noreply@anthropic.com>`, bez nazwy modelu (reguła działu; nie ma tu konfliktu do rozstrzygania).

## DOPISEK, RUNDA 3/10 (podłączenie)
Moduł battleAudio.ts i testy są gotowe (48705cc80b po poprawce stopki: patrz git log). Zostało podłączenie; bez niego w grze nadal panuje cisza.
1. Rust: kanał zdarzeń dźwiękowych z okna 3D. Znajdź, gdzie src-tauri/src/gpu3d konsumuje SceneCall z playbacku (rust-port/renderer/src/battle/playback.rs tylko czytaj), i wyślij stamtąd zdarzenie (wzór: gpu3d/state_event.rs, MainEvent, battle_layer.rs) z rodzajem dźwięku dla: LungeStart, UnitProjectile, TowerProjectile, KillUnit, RoutSfx, RamStart, BoulderLaunch, WallHit oraz koniec bitwy (zwycięstwo).
2. Front: odbiór w prawdziwym kodzie (page.ts albo main.ts), start przy geście, teardown po bitwie; klawisz M w oknie main i 3D raz na naciśnięcie.
3. Test przez prawdziwą pętlę okna (zdarzenie bitwy → send) i test frontu przez prawdziwy odbiór; oba czerwienieją po cofnięciu.
4. Zaktualizuj tabelę dźwięków (kolumna „port po”). Uruchom WSZYSTKIE bramki z dispatchu (cargo także), check-new-code-en: tools/i18n/check-new-code-en.mjs istnieje w katalogu głównym worktree.
Jeżeli czegoś nie da się zrobić w allowliście, opisz konkretny plik i linię.
Stopka commita: `Co-Authored-By: Claude <noreply@anthropic.com>`, bez nazwy modelu (decyzja działu, obowiązuje w tym repo).

## DOPISEK, RUNDA 5/10
Integracja: scal bazę integracyjną orkiestratora przez `git merge --no-ff 514eb8103d020e6b5bac143608721b7ab6eb3d87` (rust-port-wip/claude-orch-partia2-wip; bez rebase). Konflikt w src-tauri/frontend-v2/src/main.ts: zachowaj OBIE strony (klawisze zapisu z D2-69 i dźwięki bitwy z D2-81). Sprawdź po scaleniu, że M i Ctrl+S / Ctrl+L działają (testy obu tematów), uruchom pełne bramki. Zmian poza rozwiązaniem konfliktu i koniecznym dopasowaniem nie rób. Baza zakresu dla KOD-EN i przeglądu: 514eb8103d020e6b5bac143608721b7ab6eb3d87.

Dopisek orkiestratora do rundy 5 (2026-12-31): czerwień rust-testy-po-lint (6 naruszeń „Slow engine targets” w .github/workflows/rust-engine.yml) pochodzi z bazy 514eb8103; naprawia ją dział D5. Ta jedna znana czerwień nie jest wadą tematu i nie blokuje; Final Control opisuje ją w raporcie. Bramki po scaleniu puszcza orkiestrator.

## DOPISEK, RUNDA 7/10
Integracja: scal wip przez `git merge --no-ff 4cdff8dbfb9e00b310c771c9f947ed87b432f7ec` (bez rebase). Konflikt w src-tauri/src/gpu3d/runtime.rs (i ewentualne inne): zachowaj OBIE strony. Po scaleniu uruchom pełne bramki. Zmian poza rozwiązaniem konfliktów i koniecznym dopasowaniem nie rób. Baza zakresu dla KOD-EN i przeglądu: 4cdff8dbfb9e00b310c771c9f947ed87b432f7ec. Znana czerwień bazy rust-testy-po-lint (naprawia D5), jeśli występuje, nie blokuje.

Aktualizacja (partia 6 na wip): zamiast SHA z rundy 7 scalaj i licz zakres od 546483fb5d65590c05958953a5e6a65c7609ec6f; rozwiąż wszystkie konflikty, zachowując obie strony.

Aktualizacja (partia 7 na wip): scalaj i licz zakres od 9b951a538d5b2418626cf659151c14f7d1e3eb1a zamiast wcześniejszych SHA; rozwiąż wszystkie konflikty, zachowując obie strony.
