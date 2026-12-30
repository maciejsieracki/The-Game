# 13-final-control-r1 — R-CLAUDE-D5-REPIN-UI3B-37-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPIN-UI3B-37-20261224
GOAL: repin-ui3b kończy się zielono na bazie, a każda pozostała różnica jest jawnie wpisana z przyczyną, więc nowa różnica od razu czerwieni wynik.
ZMIANY/COMMIT: badany stan 7b85faf3aea06a92b239b9ffa3a043a6827274c7 (gałąź claude-wip/d5-repin-ui3b), merge-base z bazą 372845a3b131f4e74d55e2bd1ce5ba11034c22d6. Zakres zmian mieści się w allowliście: src-tauri/frontend-v2/tools/dom-harness/{expected-repin-ui3b-diffs.json, pix-text-divergence.mjs, pix-text-divergence.test.mjs, run-repin-ui2c.mjs (tylko komentarz nagłówka), run-repin-ui3b.mjs} oraz runs/<ID>/ (00, 10, 12). Brak zmian w src/, gra/ i Rust. FC niczego nie commitował ani nie pushował. Worktree tymczasowy usunięto; wyniki przebiegów zostały w scratchpadzie (/tmp/claude-0/s/978716030049/scratchpad/fc5-out).
TESTY: patrz tabela poniżej (K1–K7 i bramki). Główny pomiar: run-repin-ui3b na pinie weba (git archive 9b019a7d8 gra/src gra/data) → BAZA-ODSTEPSTW: zaobserwowano=40 dopasowano=39 nieoczekiwanych=1 nieaktualnych=0, EXIT 1 (trzy przebiegi, identyczne identyfikatory).
BLOKADY: (1) nieustalona różnica ng-k4-ziemia DOM #0 (ASYNC, id ddd20be04d) — wynik czerwony zgodnie z K1, GOAL (zielony na bazie) niespełniony. (2) K5/bramka mutate fałszywie raportuje mutanty N1 i N4 jako WYKRYTE. (3) repin-ui3c niezmierzony (patrz tabela). (4) K7 (CI po pushu) poza zakresem etapu. Obejrzano zrzuty: wszystkie trzy pary PIX z podtytułem prebattle (siege-m7-g40-s0.08@360x640 przez Obronę; siege-m0-g0-snull@360x640 i siege-m0-g40-s0.08@360x640 przez FC), różnica tylko w etykiecie podtytułu.
RUNDY: 1/5
NASTĘPNY KROK: Operator r2 (to samo ID, ta sama gałąź): naprawić ustalenia 1–2 poniżej, powtórzyć run-repin-ui3b i mutate-repin-ui3b; następnie Evaluator r2 i Final Control r2. Domknięcie GOAL wymaga ustalenia przyczyny ASYNC (osobny temat albo kolejna runda); czy temat może zakończyć się z tą jedną różnicą czerwoną, rozstrzyga właściciel.
DEPLOY/PUSH: NIE WYKONANO

## Pomiary kryteriów końca (stan 7b85faf3a)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela różnic, suma, przyczyny, nieustalona poza listą | run-repin-ui3b.mjs --web-dir (pin 9b019a7d8) → zaobserwowano=40 dopasowano=39 nieoczekiwanych=1 nieaktualnych=0. Podział 40: NOT_IMPLEMENTED_DISABLED 9 + RUST_START_STEP 21 + PIX_DERIVED 6 + PIX_TEXT_DIVERGENCE 3 + ASYNC_QUERY_DEFAULT (nieustalona, poza listą) 1. Liczba 37 z dispatchu wynikała z poprzedniego porównania, które pomijało 3 pary PIX z tekstem; src/ nie zmienił się względem bazy, więc prawdziwa liczba różnic to 40. | spełnione z korektą: suma 40, nie 37; przyczyna nieustalona napisana wprost i poza listą |
| K2 lista działu dla przyczyny (2) | W bazie nie ma wpisu z przyczyną (2); ASYNC nie jest zaklasyfikowana jako (2) | nie dotyczy (0 wpisów) |
| K3 przyczyna (1) na mechanizmie z numerem lub tematem; przyczyna (3) z naprawą pomiaru | NOT_IMPLEMENTED_DISABLED, RUST_START_STEP, PIX_DERIVED: ref wskazuje temat R-CLAUDE-HARNESS-NEWGAME-B-20261220 (pole topic w expected-newgame-diffs.json, sprawdzone). PIX_TEXT_DIVERGENCE: tools/i18n-web-divergence.json zawiera wpis smpl-prebattle-bitwa-z-murem (sprawdzone). Przyczyna (3): brak wpisów. | spełnione dla mechanizmu; opis RUST_START_STEP wymaga poprawki cytatu (ustalenie 1) |
| K4 różnice nieopisane 0, kod 0, trzy przebiegi pod rząd | r1, r2, r3 (HEAD): ten sam zbiór 40 identyfikatorów, EXIT 1 we wszystkich; NIEOCZEKIWANA ng-k4-ziemia DOM #0 (ddd20be04d) | niespełnione (1 nieopisana różnica, kod 1); stabilność spełniona; zgodnie z K1 wynik czerwony |
| K4 wpis nieaktualny czerwieni wynik | mutant kolor (ustalenie w K5): NIEAKTUALNY 22 i EXIT 1 | spełnione |
| K5 zmiana tekstu, koloru i wymiaru w porcie daje różnicę ponad bazę | tekst: mutate N3 (glif Au→Ab) różnic=25 (baza 1), E1 (Spichlerz II) różnic=2. Kolor (ad hoc, .civ-newgame .srow background → #ff0000, kopia src przez --src): różnic=45, nieoczekiwanych=23. Wymiar (ad hoc, .civ-newgame .srow-ic width 28px → 31px): różnic=59, nieoczekiwanych=31. Mutanty N1 (autoBuildEnabled odwrócone) i N4 (brak autoBuildEnabled): różnic=1, czyli bez nowej różnicy, a mutate-repin-ui3b.mjs raportuje je jako WYKRYTA (EXIT 1 pochodzi z ASYNC). | spełnione dla tekstu, koloru i wymiaru; bramka mutate niespełniona (ustalenie 2) |
| K6 repin-ui2c | run-repin-ui2c.mjs --web-dir (pin 9b019a7d8) → różnic=0, webVectorsSha256=e8441162d9269b9eaae2dd6688b28e6a53d2d806a4979c40f764875e2ceab00c, HeadlessChrome/159.0.0.0, EXIT 0. Zmiana pliku względem bazy dotyczy wyłącznie komentarza nagłówka. | spełnione (nie porównano osobno z bazą; kod identyczny poza komentarzem) |
| K6 repin-ui3c | nie uruchomiono: wymaga składu WEB86U3 przez overlay, którego skryptu nie znaleziono w tools/dom-harness; pełne 9b019a7d8 daje tylko wynik informacyjny. Grep: run-repin-ui3c.mjs nie importuje zmienionych plików. | NIEZMIERZONE (powód jak wyżej) |
| K6 repin-ui3d | run-repin-ui3d.mjs --web-dir (pin 9b019a7d8) → różnic=0, asercji 40/40, EXIT 0 | spełnione |
| K6 harness:newgame | run-newgame-current.mjs → EXIT 0; oczekiwane=141, known_bug=6, nieoczekiwane=0, nieaktualne=0 | spełnione |
| K6 harness:i18n | i18n-panels.mjs → WYNIK: PASS, EXIT 0 | spełnione |
| K6 node --test | node --test na 62 plikach *.test.mjs z src/ i tools/ → tests 533, pass 532, fail 0, skipped 1, EXIT 0 | spełnione |
| K6 npm run check | EXIT 0 (verify-* bez niezgodności) | spełnione |
| K6 typecheck, typecheck:harness | tsc --noEmit EXIT 0; tsc -p tools/dom-harness/tsconfig.json EXIT 0 | spełnione |
| Bramka i18n | node tools/i18n/check-new-code-en.mjs --base 372845a3 --head HEAD → 0 trafień, 60 dodanych linii w 4 plikach, EXIT 0 | spełnione |
| Bramka diff | git diff --check 372845a3 HEAD → EXIT 0 | spełnione |
| K7 CI po pushu | nie wykonywano: push zakazany dispatchem, brak uruchomienia CI | nie da się zmierzyć na tym etapie; nie jest powodem DECISION_REQUIRED |

Wszystkie wpisy K6 mierzono na HEAD; porównanie z bazą wykonano tylko tam, gdzie zmienione pliki mają wpływ (run-repin-ui3b, mutate). Dla pozostałych bramek wynik 0 błędów nie może być gorszy od bazy.

## Ocena zarzutów

1. NAPRAW (wykonano zgodnie z poprawką). Wpis ng-k4-ziemia #0 usunięto (39 wpisów). Opis ASYNC_QUERY_DEFAULT oznaczono jako NIEUSTALONA z zastrzeżeniem „Do potwierdzenia w natywnym biegu (nie w harnessie)”. Wynik czerwony zgodnie z K1. Odwołania do kodu sprawdzone: newGameFlow.ts l.1792–1794 (resetAdvLandOnWorldTypeChange, potem markNewGamePrefsDirtyAndSave), l.2150 (renderSettStep), l.2517–2521 (render bez prepareQueries, ścieżka synchroniczna), l.2536 (ścieżka asynchroniczna). Zmierzone: zapisane prefs portu mają landFractionPercent 50, web 20 (DOM diff ng-k4-ziemia #0). Różnica nie wynika wyłącznie z asynchroniczności, bo ścieżka synchroniczna też zapisuje prefs przed przeliczeniem. Zgodne z odpowiedzią. Doprecyzowanie w ustaleniu 3.

2. NAPRAW (wymaga poprawki). Luka potwierdzona: driver run-repin-ui3b.mjs l.457 klika tylko .nav .nb.next, nigdy przycisku startu; asercje pokrycia (coverage(web)) sprawdzają tylko wektory weba; port wysyła autoBuildEnabled w onStart (newGameFlow.ts l.2318), a onStart nie jest wywoływany. Mutanty N1 i N4 nie zmieniają obserwacji (różnic=1), więc akapit „Ograniczenie pokrycia” w purpose jest zgodny z pomiarem. Błąd w tym zarzucie: cytat przycisku (ustalenie 1) i błędne raportowanie mutate (ustalenie 2).

3. NAPRAW (wykonano i zmierzono). pixCountsAsDiff(equal) = !equal; run-repin-ui3b obserwuje każdą parę o różnych bajtach; dodano trzy wpisy PIX z pełnymi identyfikatorami, które zgadzają się z obserwacjami (potwierdzone w observed.json). Test pix-text-divergence.test.mjs przechodzi w node --test. Bounding box różnicy w każdej z trzech par: x 40–187, y 420–429 (tylko etykieta podtytułu). Zrzut siege-m0-g0-snull@360x640: web „preBattle · bitwa z murem”, port „ekran przed bitwą · bitwa z murem” (oglądnięte przez FC). Pozostałe pary: siege-m7 oglądnięty przez Obronę, siege-m0-g40 oglądnięty przez FC.

4. NAPRAW (wykonano i zmierzono). Pomiar 0 różnic na pinie 9b019a7d8 zgodny z nagłówkiem (EXIT 0, e8441162…, HeadlessChrome 159). Wartość 15 pochodzi z nagłówka commita a9121eb66 (linia 16), co potwierdzono w historii pliku. Przyczyna zmiany 15 → 0 oznaczona jako NIEUSTALONA, uczciwie. Zmiana w pliku wyłącznie w komentarzu.

5. DO DECYZJI CZŁOWIEKA. Za klasyfikacją (1) „zamierzone”: newGameFlow.ts l.1808–1810 („These WEB settings are intentionally not represented in Rust StartGameParams”), unsupportedStartSetting l.1811–1819, a w DOM portu strzałki wiersza mają atrybut disabled. Przeciw: docstring run-repin-ui3b.mjs l.11–13 mapuje wiersz na NewGameParams.autoBuildEnabled, a port wysyła autoBuildEnabled w onStart (l.2318). Intencję rozstrzyga właściciel; FC nie ustawia DECISION_REQUIRED zgodnie z dispatchem. Drobna nieścisłość odpowiedzi: zakresy linii to 1808–1810 i 1811–1819.

## Ustalenia do naprawy

1. [important] src-tauri/frontend-v2/tools/dom-harness/expected-repin-ui3b-diffs.json, l.13 (desc) i l.14 (ref), kategoria RUST_START_STEP: cytat „Utwórz grę w silniku” jest fałszywy. Port renderuje „Utwórz grę” (src/ui/newGameFlow.ts l.2447, t('ng-create-session'); locales/pl/newgame.ftl l.234: ng-create-session = Utwórz grę); web ma ten sam napis (tools/repin-ui3-manifest.json l.2448). Poprawka: zastąpić cytat na „Utwórz grę” w desc i ref, a w ref wskazać klucz ng-create-session. Ten sam błąd jest w expected-newgame-diffs.json (l.12–13), poza zakresem tego tematu; odnotować.

2. [important] src-tauri/frontend-v2/tools/dom-harness/mutate-repin-ui3b.mjs, l.115: const ok = r.status === 1 ... uznaje mutanta za wykrytego wyłącznie na podstawie EXIT 1. Przy czerwonej bazie (ASYNC) każdy mutant w kindzie ng daje EXIT 1. Dowód: N1 i N4 mają różnic=1 (identycznie jak baza), a skrypt raportuje je jako WYKRYTA; podsumowanie „przeżyło=0” jest fałszywe. Poprawka: mutant wykryty tylko wtedy, gdy zbiór NIEOCZEKIWANA/NIEAKTUALNY różni się od zbioru uruchomienia bez mutacji (np. porównanie --dump-diffs z bazą uruchomioną na niezmienionym porcie); N1 i N4 wtedy raportować jako PRZEŻYŁA, zgodnie z akapitem „Ograniczenie pokrycia” w purpose. Zmiana w tools/ (allowlista).

3. [nit] expected-repin-ui3b-diffs.json, l.18 (desc ASYNC): zdanie „nie zmierzono wartości w pamięci” jest nieprecyzyjne, bo zapisane prefs zostały zmierzone (port 50, web 20). Doprecyzować. W l.19 ref „~l.519” powinno wskazywać komentarz o asynchronicznym snapshocie w l.524.

4. [nit] W odpowiedzi na zarzut 5 zakresy linii newGameFlow.ts poprawić na 1808–1810 i 1811–1819.

5. [nit] Raporty etapu i odpowiedzi muszą podawać liczbę 40 (nie 37) jako liczbę różnic na bazie; „37 = baza” jest nieprawdziwe.

## Uwagi procesowe

- Przy ustalaniu użycia pixCountsAsDiff grep po repo objął także katalog runs/ i pokazał linie z raportów (w tym 10 i 12 tego tematu oraz raporty innych tematów). Nie użyto ich jako dowodu; ocena opiera się na kodzie, dispatchu, odpowiedziach na zarzuty i pomiarach.
- Operator i Obrona nie zostali zapytani o treść raportów; FC ocenia zarzuty, odpowiedzi, stan repo i wytwór.
- Raport zapisany w głównym checkoucie jako plik nieśledzony; nie został scommitowany.
