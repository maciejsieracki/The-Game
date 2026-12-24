> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224
GOAL: Harness Start Rust kreatora nowej gry (tools/dom-harness/run-newgame-rust-path.mjs, przypadki kreatora na danych z silnika) biegnie w CI przy zmianach frontendu i czerwieni się po zepsuciu kreatora lub zmianie tekstu; strażnik pokrycia harnessów run-*.mjs.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Oceniany stan: c2521dd1caf0bf008d076708d9f32ef11edb2962 (gałąź claude-wip/d5-rust-path-ci). Merge-base z bazą 49fc0717b = baza. Diff vs baza: 7 plików, wszystkie na allowliście: .github/workflows/frontend-v2.yml (M), src-tauri/frontend-v2/package.json (M), src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs (M), src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs (A), src-tauri/frontend-v2/tools/check-dom-harness-ci.test.mjs (A), src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (A), dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224/00-dispatch.md (A). Zero zmian w gra/, src/, locales/, src-tauri/src/, Cargo. git diff --check: exit 0.
TESTY: node --test (wszystkie 66 *.test.mjs, jak w CI): 603 testów, 602 pass, 0 fail, 1 skipped. npm run check, typecheck, typecheck:harness, test:i18n, harness:i18n, harness:i18n:mutate: exit 0. harness:newgame-rust-path: exit 0, 24 przypadki, 0 niespełnionych, 3 przebiegi. Pełna tabela K1 poniżej.
BLOKADY: brak blokad technicznych. H8 (przebieg CI po pushu) nie wykonane w tym etapie, zgodnie z dispatchem nie jest powodem DECISION_REQUIRED. Zarzut 2 (literały polskie w run-newgame-rust-path.mjs:259 i :272) wymaga decyzji właściciela przy D5-61 KOD-EN-BLOKADA; nie blokuje tego tematu.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (READY_FOR_DEPLOY wystawia orkiestrator po integracji, nie Final Control). Uwagi nieblokujące poniżej można zamknąć przy integracji albo w osobnym temacie.
DEPLOY/PUSH: NIE WYKONANO

## Metoda

- Świeży worktree detached na c2521dd1caf0bf008d076708d9f32ef11edb2962 (usunięty po pracy). Diff i merge-base liczone względem 49fc0717b.
- Reguła przeciw samooszukiwaniu: świeży płytki klon gałęzi (git clone --depth=1, origin ustawiony na GitHub), piny pobrane jak w kroku „Fetch web pin objects” (5 SHA, git fetch --depth=1 origin, każdy z git cat-file -e), npm ci w src-tauri/frontend-v2. Kroki CI tego tematu uruchomione w tym klonie. Klon, kopie pinów i worktree usunięto.
- Mutacje wykonane w klonie, przywracane kopią pliku (cmp), po przywróceniu baseline exit 0.
- Logi: /tmp/claude-0/s/978716030049/scratchpad/fc-logs-r1/ (rust-path-run1..3.json/.log, mut-Ma/Mb/Mc.log, guard-list.log, probeA.log, probeC.log, node-test-all.log, harness-newgame.log, actionlint-all.log, cargo-locked.log, base-rust-path.log).

## K1: kryteria końca (dispatch 00-dispatch.md; dopisków rund brak poza rundą 1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| H1: skrypt npm i krok w istniejącym jobie z powodem w komentarzu; wejścia dostępne przy płytkim klonie; pin dopisany do listy, jeśli brak | package.json: `harness:newgame-rust-path` = `node tools/dom-harness/run-newgame-rust-path.mjs`. Workflow: krok „Harness Start Rust kreatora nowej gry (jsdom)” w jobie `frontend-v2`, linie 110-120, komentarz z powodem linie 110-112. Pin edb8fb56 już na liście „Fetch web pin objects” (linia 71), nie trzeba dopisywać. W świeżym płytkim klonie: `git fetch --depth=1 origin edb8fb56…` OK; `git archive edb8fb56 gra/src gra/data \| tar -x` OK; `npm run harness:newgame-rust-path -- --pin-dir <dir>` exit 0. actionlint (cały .github/workflows): exit 0. | spełnione |
| H2: teksty z locales/pl tam, gdzie sprawdzane jest zachowanie; przypadki brzmienia dosłowne z powodem; podać liczby | Liczby z pola expectation kinds (identycznie w 3 przebiegach): locale=7, brzmienie=2, dane=6, strukturalne=9 (razem 24). Brzmienie: dwa przypadki (run-newgame-rust-path.mjs linie 257-259 i 271-272) z komentarzem uzasadniającym. Rodzaje zdefiniowane w linii 201. | spełnione |
| H3: 23 przypadki zielone (lub nowa liczba z uzasadnieniem); trzy przebiegi pod rząd zgodne; czas z pomiaru | Wersja bazowa 49fc0717b uruchomiona w kliencie: exit 0, 23 przypadki, 0 niespełnionych. HEAD: 24 przypadki (dodany „wizard: create-game button is enabled without a block”, uzasadnienie w komentarzu nad nim w kodzie). Trzy przebiegi: exit 0, 24/0 każdy. Czas real 1,69 / 1,76 / 1,77 s; user 1,49 / 1,53 / 1,58 s (maszyna współdzielona z innymi tematami; baza nie mierzona w tym samym oknie). | spełnione (24 z uzasadnieniem) |
| H4: mutacje (usunięty klucz tekstu, zablokowany przycisk tworzenia, zmieniona kolejność kroków); każda daje kod != 0 | Ma: usunięty klucz `ng-loading` z locales/pl/newgame.ftl → exit 1 (loading: text is non-empty). Mb: `start.disabled = true` zamiast linii 2449 newGameFlow.ts → exit 1 (wizard: create-game button enabled without a block). Mc: zamiana gałęzi kroku 3 i 4 (newGameFlow.ts:2617 i :2620) → exit 1 (4 niespełnione: click missing .btn-adv, missing .adv-close, unsupported-setting note, wizard name .dn). Po przywróceniu cmp OK, baseline exit 0. | spełnione |
| H5: brak wejścia (pin) = błąd z jasnym komunikatem, nie pominięcie ani zielony wynik | Bez --pin-dir: exit 2 + komunikat użycia. Nieistniejący katalog: exit 2, „missing input pin: gra/src”. Pusty katalog: exit 2, to samo. Tylko gra/src: exit 2, „missing input pin: gra/data”. Harness jest jsdom, przeglądarka nie jest wejściem. | spełnione |
| H6: każdy run-*.mjs uruchamiany przez CI albo z wpisem i powodem; test w node --test; nieuruchamiane wypisane, nie podłączane | `node tools/check-dom-harness-ci.mjs --list`: exit 0, „reached from CI: 12; outside CI with an entry: 58”. Pliki run-*.mjs: 62 = 4 osiągnięte + 58 z wpisem. Wpisy: 58, każdy z uzasadnieniem >= 20 znaków. Test guard: 15/15 pass w pełnym node --test. Sondy w klonie: C (nowy run-probe-zz.mjs bez wpisu) → exit 1; B (wzmianka w komentarzu) → bez zmiany pokrycia (12); A (cytat w kodzie spoza spawn) → pokrycie, patrz zarzut 1. Wszystkie sondy cofnięte, cmp OK. | spełnione |
| H7: node --test, npm run check, typecheck, typecheck:harness, test:i18n, harness:newgame bez pogorszenia | node --test (66 plików): 603 testów, 602 pass, 0 fail, 1 skipped, exit 0. npm run check: exit 0. npm run typecheck: exit 0. npm run typecheck:harness: exit 0. npm run test:i18n: exit 0. npm run harness:newgame (Chromium, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright): exit 0, nieoczekiwane=0. Dodatkowo: harness:i18n exit 0, harness:i18n:mutate exit 0. | spełnione |
| H7 (bramki): actionlint, tools/cargo-locked-check.mjs, check-new-code-en --base 49fc0717b, git diff --check | actionlint 1.7.12 na całym .github/workflows: exit 0. node tools/cargo-locked-check.mjs: exit 0 (workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0). tools/i18n/check-new-code-en.mjs --base 49fc0717b: exit 0, 2 trafienia (mode=warn), patrz zarzut 2. git diff --check 49fc0717b HEAD: exit 0. | spełnione (2 trafienia zgłoszone) |
| H8: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów; nie jest powodem DECISION_REQUIRED | Nie wykonywano i nie jest wykonywalne w tym etapie (push zakazany). | nie mierzone w tym etapie (poza zakresem) |
| Reguła przeciw samooszukiwaniu: krok w CI dowodem dopiero po uruchomieniu w świeżym płytkim klonie | Kroki CI uruchomione w świeżym płytkim klonie (sekcja Metoda). | spełnione |
| Allowlista | 7 plików w diffie, wszystkie na liście; zero zmian w gra/, src/, locales/, Rust, Cargo. | spełnione |
| Granice: bez push, merge, PR, parity-v2, deployu, natywnego Tauri; gra/ nietknięte | Nie wykonywano. Mutacje wyłącznie w kliencie scratch. | spełnione |
| Komentarze w nowym kodzie po angielsku | Komentarze nowego kodu po angielsku. check-new-code-en: 2 literały (zarzut 2). Nazwy przypadków „krok 5: …” po polsku (diff, check(...) przy startNotice i przycisku startu), nie są komentarzami i tryb warn ich nie łapie (uwaga b). | spełnione z uwagą |
| Raport w kontrakcie (STATUS/DOMAIN/TEMAT/GOAL/ZMIANY/TESTY/BLOKADY/RUNDY/NASTĘPNY KROK/DEPLOY) | Ten plik. | spełnione |

Kryteria niemierzalne w tym etapie: wyłącznie H8 (wymienione osobno, z powodem: przebieg CI po pushu).

## Zarzuty

1. NAPRAW (w c2521dd1c; uwaga nieblokująca co do nagłówka). Komentarze są usuwane przed skanem: check-dom-harness-ci.mjs:37 `stripComments`, :96 `const src = stripComments(readHarness(...))`. Potwierdzenie: w kopii z wyłączonym stripComments testy 11 i 12 dają „not ok”; po przywróceniu 15/15 pass. Pokrycie poprzedniego commita 997d661a1 i c2521dd1c: 12 = 12, zbiory identyczne, błędy 0 i 0.
   Odpowiedź twierdzi, że nagłówek (linie 7-11) jest zgodny z kodem. Tylko częściowo: nagłówek (linie 9-10) mówi o „quoted file names ('x.mjs') in code that a runner passes to spawn”, a QUOTED_RE (linia 25, używany w linii 97-98) liczy każdą cytowaną nazwę *.mjs w osiągniętym pliku, nie tylko argument spawn. Sonda A (`const probeNonSpawn = 'run-k01a.mjs';` dopisany do run-newgame-current.mjs) daje pokrycie i błąd „stale exception”, exit 1. Obecnie bez skutku: zbiór pokrycia jest identyczny, a osiągnięte pliki mają uzasadnione krawędzie (np. run-repin-ui2f.mjs jest uruchamiany przez spawn w run-newgame-current.mjs:54). Poprawka opcjonalna, bez kolejnej rundy: zawęzić QUOTED_RE do argumentu spawn/spawnSync albo wpisać w nagłówku „quoted names anywhere in reached code”.

2. DO DECYZJI CZŁOWIEKA. Fakt potwierdzony: check-new-code-en zgłasza run-newgame-rust-path.mjs:259 i :272 (exit 0, mode=warn). Odpowiedź odwołuje się do komentarzy „literal on purpose” w liniach 8-9 i 22: to błędne odwołanie, właściwe komentarze są w liniach 257 i 271 (definicja rodzajów w linii 201; linie 8-9 to opis użycia, linia 22 nie zawiera tych słów). Literały są wymagane przez H2 (przypadki brzmienia). Sposób wyjęcia spod trybu block (wyjątek w tools/i18n/check-new-code-en.mjs, poza allowlistą) to decyzja przy D5-61 KOD-EN-BLOKADA. Nie blokuje PASS.

3. Brak zarzutu. Zmiana kolejności kroków (M3), która nie była powtórzona w Evaluatorze, zmierzona teraz niezależnie: mutacja Mc → exit 1 (patrz H4).

## Uwagi nieblokujące (bez kolejnej rundy)

a. Nagłówek guarda (linie 9-10) węższy niż kod: szczegóły w zarzucie 1.
b. Nazwy przypadków w nowym kodzie są po polsku (check('krok 5: startNotice jako tekst', ...) i check('krok 5: przycisk „Start zablokowany”…', ...)). Nie są komentarzami, tryb warn ich nie łapie. Do ujednolicenia przy D5-61, opcjonalnie.
c. Konsekwencja H2 wobec celu: 7 przypadków typu locale czyta tekst z locales/pl, więc zmiana brzmienia klucza (np. ng-return) nie czerwieni harnessu; czerwieni usunięcie klucza albo zmiana zachowania. Czerwienieją na zmianę brzmienia tylko 2 przypadki brzmienia. To świadome rozstrzygnięcie H2, ale nie w pełni zgodne ze sformułowaniem GOAL („czerwieni się po zmianie tekstu”). Wymaga świadomej akceptacji właściciela.
d. Koszt czasu: nowy krok trwa ok. 2 s (real) lokalnie; job ma timeout 15 min, bez wpływu.

## Sprzątanie

Worktree fc-SS-RUST-PATH-CI-20261224-r1 usunięty (git worktree remove --force, prune). Klon fc-ci-clone-r1 i kopie pinów usunięte. Logi zostają w scratchpad (fc-logs-r1). Nie wykonano push, merge, PR ani zmian w gra/.
