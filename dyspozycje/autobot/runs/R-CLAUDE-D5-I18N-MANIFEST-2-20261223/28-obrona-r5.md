# 28-obrona-r5 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
BAZA: c8249d2a8 (claude-wip/d5-i18n-manifest-2; runda 5 Operatora). Zakres tej obrony: zarzuty 1–4 Evaluatora r5 (27-evaluator-r5.md). Bez zmian w src/ (poza tym, co już jest w c8249d2a8), locales/, gra/, tools/dom-harness/, tools/i18n-panels*.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — zarzut trafny. Naprawione:
   - Przeklasyfikowano 55 wpisów „+” z klasy IMP-dto-zamiast-game do PORT-kod-lokalny (plik tools/repin-ui3-manifest.json, portDomUI3B, src/ui/newGameFlow.ts). Są to stałe, typy, adaptery `newGameQueries()/staticCatalog()`, funkcje i zmiany wyrażeń, np. `const DEFAULT_PLAYER_CIV_ID = staticCatalog().constants.newGameDefaultPlayerCivId;`, `function normQualityLabel(label: string): string {`, `  if (filter === 'inactive') return !cell.visibleByDefault;`, `    for (const [k, v] of p.startPreview.summaryRows) {`. Wpisów importu nie ruszono.
   - Zmierzone liczby (uwaga do ustalenia 1: Evaluator podał 54; policzone dokładnie to 55, bo 70 wpisów „+” w IMP zawiera 15 linii składni importu: `import type {`, 12 specyfikatorów `Nazwa as Alias,`, `} from '../viewmodel/types';`, `import { staticCatalog } …`). IMP przed: 110 (70 „+”, 40 „−”); po: 55 (15 „+”, 40 „−”, wszystkie to składnia importu). PORT-kod-lokalny przed: 1; po: 56. Sumy: odziedziczoneCount 163, onlyPortCount 467, wylaczeniaRazem 630 — bez zmian. Klasa PORT-kod-lokalny dla newGameFlow.ts ma nowe uzasadnienie opisujące faktyczną treść linii (nie „Import: …”).
   - Dodano kontrolę treści per klasa w tools/verify-repin-ui3-copies.mjs: stała TRESC_KLASY (linie ~307–311: IMP = składnia importu, KOMENT = `//`, `/*`, `*`, STRUKT = pusta albo same nawiasy/średniki/przecinki) i funkcja trescBlad (linia ~312–316). Kontrola działa na odziedziczone (linia ~383–386) i na onlyPort wg onlyPortKlasa (linia ~378–382), przed gałęzią git, więc też przy --no-git. Czerwień: `KLASA-TREŚĆ <plik> (portDomUI3B, odziedziczone): wpis <znak>"<linia>" w klasie <klasa> nie jest linią <wzorzec>`.
   - Dowód działania: (a) na manifeście sprzed poprawki (kopia przywrócona, cmp zgodne) nowy weryfikator daje exit 1 i 55 komunikatów KLASA-TREŚĆ dla src/ui/newGameFlow.ts, z liczbą `niezgodnych=55` (log: scratchpad analysis/before-run.log); (b) na poprawionym manifeście: 0 niezgodności treści dla klas IMP/KOMENT/STRUKT we wszystkich 5 plikach portDomUI3B, także dla onlyPort (kontrola pełna w npm run check, rc 0 po poprawce).
   - Mutacje w tools/verify-repin-ui3-copies.test.mjs: M17 (linia kodu `const DEFAULT_PLAYER_CIV_ID …` z klasą PORT-kod-lokalny oznaczona IMP-dto-zamiast-game, liczby klas spójne) → KLASA-TREŚĆ z nazwą pliku i linii, bez UZASADNIENIE; M18 (ta sama linia oznaczona KOMENT-komentarz-portu) → KLASA-TREŚĆ. Oba zielone.

2. PRZYJMUJĘ — zarzut trafny. Naprawione:
   - tools/port-web-diff.mjs: `SIGNS = new Set(['+', '−'])` (U+2212), funkcja `badSigns(entries, label)` zwraca komunikaty `ZNAK <label>: znak "x" ≠ "+" ani "−" (U+2212) przy linii …` (linia ~42–49). `signedSum` (linia ~53–58) POMIJA wpisy o złym znaku i już nie liczy ich jako −1.
   - tools/verify-repin-ui3-copies.mjs linia ~372: badSigns nad onlyWeb, onlyPort i odziedziczone każdego pliku portDomUI3B, z nazwą pliku w komunikacie.
   - Testy: M19 (w newGameFlow.ts jeden znak „−” zmieniony na ASCII „-”) → `ZNAK src/ui/newGameFlow.ts: znak "-" ≠ "+" ani "−" (U+2212)`, exit ≠ 0; M20 (test jednostkowy port-web-diff): `signedSum([['+','a'],['−','b'],['x','c'],['-','d']])` = {a:+1, b:−1}, `badSigns` zgłasza dokładnie 2 wpisy z nazwą pliku.
   - Stan danych: wszystkie znaki w manifeście to „+” lub „−” (U+2212); bramka nie czerwieni się na obecnym manifeście.

3. PRZYJMUJĘ — zarzut trafny. Naprawione w odziedziczoneUzasadnienia wszystkich 5 plików portDomUI3B (tools/repin-ui3-manifest.json). Stary tekst „wobec weba 86d510c6 (ewentualnie zmiana weba…); partia UI-3-B tego nie zmienia.” zastąpiono tekstem: „Odziedziczone z bazy portu dde5e90: linia różni się od weba 86d510c6 i nie jest ruszana w tej partii; zmierzone dla wszystkich 5 plików portDomUI3B: odziedziczone = (dde5e90 − 86d510c6) bez wyjątków onlyWeb tego pliku; bramka sprawdza port − pin 9b019a7d8 = onlyPort + odziedziczone.” Dodano też zdanie do portDomUI3BNote.
   - Pomiar (skrypt scratchpad analysis/ledger2.mjs, poza repo): dla każdego z 5 plików odziedziczone = signedLineDelta(portBase dde5e90, web 86d510c6) − signedSum(onlyWeb); rozbieżności 0 we wszystkich 5 plikach. Zgodnie z tym: armyStackHud.ts, newGameFlow.ts, empireDetailTypes.ts — onlyWeb puste, odziedziczone = dde5e90 − 86d510c6 dokładnie (0 różnic). siegeMapPanel.ts — 9 wpisów onlyWeb, 8 różnic wobec dde5e90 − 86d510c6 to dokładnie te wyjątki. unitRecruitCard.ts — 2 różnice to para onlyWeb (import formatManpower / formatManpowerCompact).
   - Relacja wynika też algebraicznie z istniejących bramek DELTA i WYŁĄCZENIA-DIFF (port − pin = onlyPort + odziedziczone oraz port − base = (web86→pin) − onlyWeb + onlyPort). Nie dodano osobnej bramki, bo nic by nie dołożyła.

4. PRZYJMUJĘ — zarzut trafny. Dodano do commitu konkretnymi ścieżkami, bez git add -A: dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/23-evaluator-r4.md oraz .../25-final-control-r4.md, razem z poprawką i raportem 28-obrona-r5.md. Plik 27-evaluator-r5.md (Evaluator r5, także untracked) NIE został dodany, bo zarzut 4 wymienia tylko 23 i 25. Pozostaje do decyzji orkiestratora (patrz BLOKADY).

## ZMIANY/COMMIT

Commit w gałęzi claude-wip/d5-i18n-manifest-2 (SHA w polu commit wyniku). Zmienione pliki (allowlista, bez gra/ i bez src/):
- src-tauri/frontend-v2/tools/repin-ui3-manifest.json — reklasyfikacja 55 wpisów (zarzut 1), uzasadnienia 5 plików (zarzut 3), notka portDomUI3BNote.
- src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs — TRESC_KLASY/trescBlad, badSigns, wywołania (zarzuty 1, 2).
- src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs — M17–M20 (zarzuty 1, 2).
- src-tauri/frontend-v2/tools/port-web-diff.mjs — SIGNS, badSigns, signedSum pomija zły znak (zarzut 2).
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/23-evaluator-r4.md, 25-final-control-r4.md (zarzut 4; dotąd untracked), 28-obrona-r5.md (ten raport).
Nie zmieniano: src/ (w tym newGameFlow.ts), locales/, gra/, tools/dom-harness/, tools/i18n-panels*, package.json, żadnych sha256/bytes/webSha256/onlyPortCount/odziedziczoneCount/limitów wyłączeń. Liczby onlyPortCount (467), odziedziczoneCount (163) i wylaczeniaRazem (630) dla newGameFlow.ts bez zmian.

## TESTY

Przed (c8249d2a8, wg 27-evaluator-r5 i 26-operator-r5): npm run check rc 0; node --test 252/252; test:i18n 7/7; harness:i18n PASS; harness:newgame oczekiwane=124, known_bug=6, nieoczekiwane=0.

Po (ta obrona, świeży stan worktree):
- npm run check: rc 0. Wynik: ui3 kopii 12, niezgodnych 0; portDomUI3B plików 5, web 5, delta 5; overlayDomPorts 14 plików / 287 wyłączeń; r4 12 plików / 946 wyłączeń / 0 niezgodnych.
- npm run typecheck: rc 0.
- node --test tools/verify-repin-ui3-copies.test.mjs: 21/21 (kontrola kopii + M1–M20), 0 SKIP.
- node --test $(find src tools -name '*.test.mjs'): 256 testów, 256 pass, 0 fail, 0 skipped (przed 252; +4 = M17–M20).
- npm run test:i18n: rc 0, 7/7.
- npm run harness:i18n: rc 0, WYNIK: PASS; klucze en 4707, pl 4603; użyte w src 4463; brak w en 0; brak w pl 0.
- npm run harness:newgame: rc 0; oczekiwane=124, known_bug=6, nieoczekiwane=0, nieaktualne=0; pageerror 0.
- git diff --check: rc 0.
- Mutacje na kopii drzewa (repo nietknięte): M17, M18, M19 — patrz wyżej. Przywracanie zrobione przez kopię pliku; po przywróceniu git status zgodny z allowlistą.
- Cargo: nie uruchamiano (brak zmian w Rust), katalog .target nie powstał. Natywnej aplikacji Tauri nie uruchamiano. Czasy: harness:newgame około 2,5 min wall (równoległe tematy na rdzeniach).

## BLOKADY

- Brak blokad technicznych; wszystkie bramki zielone.
- DECYZJA-6 / atrybucja: dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja systemowa sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wersję systemową i linię `Claude-Session`, tak jak w r4 i r5. Dispatch sam zaznacza to jako nie-podstawę do FAIL. Do potwierdzenia przez orkiestrator.
- 27-evaluator-r5.md pozostaje untracked (poza zarzutem 4). Decyzja orkiestratora, czy ma wejść do commita.
- Zarzut 3 jest spełniony tekstem i pomiarem, nie nową bramką (patrz odpowiedź 3). Jeśli właściciel chce bramki tekstu uzasadnienia, to jest zmiana zakresu, nie poprawka.
- Liczba 55 zamiast 54 (zarzut 1) to korekta pomiaru, nie zmiana zakresu.
- Dług D5-33 I18N-PIN-RESZTA (36 plików z t() bez pinu) i ustalenia 8–9 Final Control r4 bez zmian, poza zakresem tej rundy.

## RUNDY

5/5 (ostatnia zaplanowana). Evaluator r5 dał FAIL, więc ta obrona jest odpowiedzią w rundzie 5/5. Jeśli Final Control r5 da FAIL, to wg 26-operator-r5 i dispatchu: LIMIT-5-EXCEEDED z decyzją właściciela (naprawa poza limitem albo świadoma akceptacja klas regułowych wg DECYZJA-3).

## NASTĘPNY KROK

Final Control r5 (ta sama runda 5/5, bez integracji, deployu i pusha). Dla Final Control: kontrola ustalenia 1 (liczby 55/15/40 i klasy PORT-kod-lokalny), TRESC_KLASY w verify-repin-ui3-copies.mjs, M17–M20, oraz commit z trzema dodatkowymi plikami dyspozycji.

DEPLOY/PUSH: NIE WYKONANO
