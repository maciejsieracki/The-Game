# 22 Operator r4 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad. Ta runda: poprawka dwóch zarzutów Final Control r3 (F1: liczby pomiaru odtwarzalne z podaną definicją populacji; F2: próbka trafień bez diakrytyków, co najmniej 60, z oceną ręczną i przykładami linii). Bez zmian w kodzie.

ZMIANY/COMMIT:
- Kod: brak zmian. Checker `tools/i18n/check-new-code-en.mjs` i testy są takie jak w `a38d50935` (`git diff --stat a38d50935 f6f29e83f -- tools/ .github/` jest pusty). Nie zmieniono `gra/`, `DZIALY.md`, `WERSJE.md`, kodu działów ani `tools/i18n/kod-en-dopuszczenia.tsv`.
- Pliki commita (`git add` konkretnych plików):
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/21-pomiar-r4.tsv` (poprawiony: 66 zakresów, liczby z pomiaru z §1),
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/23-proba-b5-r4.tsv` (nowy: próbka B5, 97 wierszy z oceną każdej linii),
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/22-operator-r4.md` (ten raport).
- SHA commita podaje wynik operatora w polu `commit` (commit nie może zawierać własnego SHA).
- `20-obrona-r3.md` nie zmieniono (zapis historyczny). Poprawione liczby są w §1 tego raportu i w `21-pomiar-r4.tsv`.

## 1. F1: liczby pomiaru (poprawka)

### 1.1 Definicje, polecenia i piny

Wszystkie pomiary: checker z worktree tematu (`f6f29e83f`, kod jak w `a38d50935`), `--repo /home/user/The-Game`, `TMPDIR` w scratchpadzie tematu. Skrypt i wyniki surowe: `/tmp/claude-0/s/978716030049/scratchpad/kod-en-r5/` (`run-all.sh`, `out-merge/`, `out-fc-pin/`, `out-sweep/`, `agg/sweep.py`, `agg/ranges.py`).

- **Populacja pojedynczych pushów (1267 commitów):**
  `git rev-list --no-merges 1edc369d -- rust-port/ src-tauri/ tools/ .github/`
  Pin `1edc369d` to wip z 11:28 (pin r1/r2). Zbiór jest identyczny z listą r3 (`kod-en-r3/scope-commits.txt`, różnica 0 wierszy).
  Wyjaśnienie zarzutu FC (1290): ta sama komenda dla dzisiejszego tipu `origin/rust-port-wip/civ3-claude-20261220` (`59b222ed9`) daje 1290. Między pinem a tipem jest 102 nowe commity (`git rev-list --count 1edc369d..origin/rust-port-wip/civ3-claude-20261220`).
- **Pojedynczy push:** `--base "C^" --head C --mode warn --json`. Commit główny `dde5e90348c6` daje exit 2 („awaria kontroli, to nie wina kodu”, B6), więc zmierzonych jest 1266 z 1267.
- **Scalenia (NAJPIERW):** 20 ostatnich scaleń pierwszego rodzica z `git rev-list --merges --first-parent -n 20 f0cbb6f40ec5d4cb15788437990c8cec026e0d3d` (pin wip z 12:12; lista r4 zweryfikowana). Dla każdego: `--base M^1 --head M^2 --mode warn --fallback-base origin/main --json` (druga gałąź jako własny zakres; zakres mergeBase..M^2, bez kandydatów i bez `--push`).
- **Gałęzie -fc (NAJPIERW):** 46 refów `refs/remotes/origin/rust-port-wip/claude-d5-*-fc` (`kod-en-r5/fc-refs.txt`). Dla każdego: `--base f0cbb6f40ec5d4cb15788437990c8cec026e0d3d --head REF --mode warn --fallback-base origin/main --json`.
- **Dlaczego pin, a nie baza zerowa z kandydatami:** wariant CI dla nowej gałęzi (baza zerowa, `--base-candidate refs/remotes/origin/rust-port-wip/civ3-*`) liczy dziś od bieżącego tipu wip, do którego te commity już weszły. Daje wtedy 0 linii dla 45 z 46 gałęzi, więc nie mierzy zakresu z r4. Pin zachowuje stan z chwili pomiaru, tak jak r2 („baza = wip”).

### 1.2 Poprawione liczby NAJPIERW (66 zakresów)

| Pozycja | Wartość w r3 (Obrona r3, TSV r3) | Wartość po pomiarze r4 |
|---|---|---|
| zakresy z commitami własnymi | „15 niepustych, 51 pustych” | 24 (20 scaleń + 4 -fc); 42 bez commitów |
| zakresy z liniami w zakresie (`inScopeAddedLines` > 0) | (nie podano) | 15 (12 scaleń + 3 -fc) |
| commity własne, suma po zakresach | 183 | 184 |
| linie w zakresie, suma | 16 187 | 16 187 = scalenia 14 177 + -fc 2 010 |
| linie dodane (`addedLines`), suma | (nie podano) | 16 809 = scalenia 14 799 + -fc 2 010 |
| to samo dla scaleń z `--push` (zakres netto base..M^2) | (nie liczono) | linie w zakresie 16 099 (14 089 + 2 010); linie dodane 16 721 (14 711 + 2 010) |
| trafienia | 299 | 299 (bez zmian) |
| rodzaje trafień | komentarz 174, nazwa testu 17, komunikat 19, literał 84, kod 5 | bez zmian: komentarz 174, nazwa testu 17, komunikat 19, literał 84 (64 w pliku testu, 20 poza testem), kod 5 |
| ostrzeżenia | 136 | 136 (bez zmian) |
| cytaty z weba (`webSkipped`, pominięte przez regułę `web:`, nie trafienia i nie ostrzeżenia) | (nie podano) | 0 w każdym z 66 zakresów (kolumna `web_cytat` w `21-pomiar-r4.tsv`, pole `webSkipped` z JSON checkera); suma 0 = scalenia 0 + -fc 0 |

Wyjaśnienia do zarzutów FC:
- (a) „15 niepustych” w r3 znaczyło 15 zakresów z liniami w zakresie, a nie zakresów z commitami. Zakresów z commitami jest 24, z liniami w zakresie 15. Zarzutu „23 z liniami” nie odtwarzam.
- (b) Różnica 88 linii (16 187 wobec 16 099) pochodzi wyłącznie ze scaleń liczonych z `--push`, czyli netto `M^1..M^2`. Wariant bez `--push` (zakres mergeBase..M^2, jak pull request) zostaje przy 16 187; obie wartości są odtwarzalne poleceniami z §1.1. FC liczył wariant `--push`.
- Commity: w grupy-stabilne-fc jest 6 pierwszych-rodziców nie-scaleniowych poza pinem (`986c42f34`, `2a0a9d2b9`, `1f46bc3fe`, `b176c8f44`, `ad567adb8`, `9ab6cf777` = dispatch grupy). Szósty commit (`9ab6cf777`) nie był liczony w r3, więc poprawna wartość to 6, a nie 5. Suma commitów: 144 (scalenia) + 40 (-fc: 15 + 10 + 6 + 9) = 184.

### 1.3 Populacja 1266 pushów (poprawiona)

- Pula 1267 commitów (§1.1), zmierzono 1266, jeden root z exit 2.
- Blokujące trafienia: **16 093** (komentarz 12 814; literał 2 314 = 1 483 w pliku testu + 831 poza testem; komunikat 552; nazwa testu 286; kod 127). Pushe z co najmniej jednym trafieniem: 843.
- Ostrzeżenia: **5 876** (komentarz 659; literał 2 613; kod 1 648; komunikat 635; nazwa testu 321).
- Cytaty z weba w populacji 1266 pushów: **6** (3 pushe: `455a59793f8990a3d1bdaf647e3eb21b994fe2a1` 3, `ff639233609fd25daca3d8c994cbe1d9e49c4144` 1, `5df81ba45d2b37389a5c01544eca2646c6fad343` 2), pominięte przez regułę `web:` i nie wliczone do blokad ani ostrzeżeń.
- Blokujące z polskimi znakami diakrytycznymi: 10 906. Bez znaków: **5 187** (komentarz 5 180, nazwa testu 7).
- Liczby 16 093 i 5 876 zgodne z raportem Obrony r3. Wartość 16 095 z `18-operator-r3.md` pochodzi sprzed poprawki zarzutu 4 w Obronie r3 (dwie linie przeszły na ostrzeżenia).

## 2. F2: próbka trafień bez diakrytyków (B5)

- Populacja: 5 187 blokujących trafień bez znaków diakrytycznych z pomiaru §1.3.
- Losowanie: `random.Random(20261224).sample(lista, 90)`, lista w kolejności pomiaru (`kod-en-r5/sweep-rc.txt`). Dodatkowo wszystkie 7 nazw testów z tej populacji (cała klasa, bez losowania).
- Ocena: każda linia odczytana ręcznie z `git show <commit>:<plik>` w linii N. Pełny tekst linii, słowo trafienia i słowo w tekście są w `23-proba-b5-r4.tsv` (97 wierszy).
- Wynik:
  - 90 losowych: **90/90 to polskie słowa w komentarzach, 0 pomyłek.**
  - 7 nazw testów: **7/7 polskie**: `ci-raport.test.mjs:118` (`wiersz`), `ci-raport.test.mjs:176` (`brak`), `i18n-plural-call.test.mjs:120` (`miast` w `zamiast`), `png-diff-map.test.mjs:73` (`wiersz`), `rust-lint-coverage.test.mjs:48` (`brak`), `verify-repin-ui3-copies.test.mjs:127` (`zmien` w `zmieniony`), `newGameFlow.kolorhex.test.mjs:28` (`brak`).
  - Razem 97/97 polskie, 0 pomyłek.
- Górna granica 95 % dla 0 pomyłek z 90 (jednostronna, dokładna): 1 − 0,05^(1/90) ≈ 3,3 %, poniżej progu B5 (mniej niż 1 na 20 = 5 %).
- Przykłady linii (pełna lista w pliku 23):
  - `rust-port/engine/src/domain/turn_events.rs:55` (`brak`): ``/// (`war.opaque["pendingDiplomacyInbox"]`: id, ownerId, cmdType, reason), ale brak typowanego odczytu i portu``
  - `rust-port/engine/src/domain/road_network.rs:7` (`KOLEJN`): ``/// Web `ROAD_DIRS` (`road-network.ts:32-34`). KOLEJNOSC JEST KONTRAKTEM: indeks kierunku = numer``
  - `rust-port/engine/src/domain/render_frame.rs:5` (`nie ma`): `//! Skladacz nie ma wlasnej logiki gry: kazde pole ramki ma jawne zrodlo - istniejacego producenta albo`
  - `rust-port/engine/tests/view_overlays_siege_wonder.rs:173` (`miast`): `/// obozu nalezy do wlasciciela miasta, druga do trzeciej strony (bez wojny), trzecia do wroga: obozem`
  - `src-tauri/frontend-v2/tools/dom-harness/run-k07b-units.mjs:195` (`brak`): `// R-RUSTPORT-REPIN-WEB-UI-3-E-Q1: web 9b019a7d8 ... brak = hak nieobecny.`
  - `tools/ci-raport.test.mjs:118` (nazwa testu, `wiersz`): `test('przebieg w toku nie wchodzi do wierszy tabeli', () => {`
- Uwaga mechaniczna (bez wpływu na wynik): część dopasowań to podciągi dłuższych polskich słów, np. `zmien` w `brzmienie` (`run-newgame-rust-path.mjs:201`), `miast` w `zamiast` (`ai_turn_exec.rs:15`), `armi` w `armii` (`p6_k5loop_close_r4_gen.mjs:25`). Wszystkie są polskie. Lista `UNACCENTED_POLISH` nie była zmieniana w tej rundzie.

## 3. Stan kryteriów po r4

- B1, B2, B3, B6, B7, B8: bez zmian w kodzie od r3 (testy zielone, §4).
- B4: liczby trafień i rodzaje w zakresach NAJPIERW odtworzone (§1.2). Klasyfikacji 299 trafień z r3 nie czytano ponownie w tej rundzie. Ręcznie oceniono 97 trafień z populacji bez znaków (§2).
- B5: spełnione. Dowód: 0 pomyłek w 97 ocenionych trafieniach, górna granica 3,3 % < 5 %. Blokada tylko w komentarzach i nazwach testów pozostaje (decyzja r2).
- B9: NIE WYKONANO (bez pusha i bez przebiegu CI po pushu).

## 4. Bramki (na `f6f29e83f` przed commitem; kod bez zmian)

- `node --test tools/i18n/check-new-code-en.test.mjs`: 94/94 pass.
- `node --test tools/bramki-przed-push.test.mjs`: 47/47 pass.
- `node --test tools/cargo-locked-check.test.mjs`: 18/18 pass; `node tools/cargo-locked-check.mjs`: `naruszeń=0`.
- `actionlint -no-color .github/workflows/code-language.yml`: rc 0.
- `git diff --check`: rc 0.
- Cargo: nie kompilowano (zmiany nie dotyczą Rust), `CARGO_TARGET_DIR` nie powstał, nic do usunięcia. `npm ci` niepotrzebne.
- Samokontrola blokująca (`--mode error --base f6f29e83f --head <commit>`) jest uruchamiana po commicie; jej wynik podaje odpowiedź operatora. Commit zmienia tylko pliki w `dyspozycje/`, poza zakresem checkera.

## 5. Uwagi

- Atrybucja: dispatch kazał `Co-Authored-By: Claude <noreply@anthropic.com>`. Commit ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją sesji z instrukcji systemowych (tak jak commity r1–r3). Orkiestrator może to zmienić przed integracją. Linia `Claude-Session` jest taka sama.
- Liczby NAJPIERW w `21-pomiar-r4.tsv` odpowiadają wariantom bez `--push` dla scaleń i z pinem `f0cbb6f40` dla -fc. Wariant z `--push` (16 099 / 16 721) jest podany w §1.2 i ma to samo polecenie z flagą.

## 6. BLOKADY i decyzje

- Brak blokad technicznych.
- Decyzja wdrożeniowa (włączenie na wip, etapowanie, próg) poza tym tematem. Liczby do decyzji: w historii 1266 pushów blokada trafiłaby 16 093 linie, z tego 12 814 w komentarzach, w 843 pushach. Orkiestrator rozstrzyga.

## 7. Propozycja dla działów (B8), 3 zdania, po jednym na punkt

Zastępuje sześciozdaniową wersję z `18-operator-r3.md` (§Blokady, 2+3+1 zdań); ta wersja jest wiążąca dla r4.

1. Od tej zmiany blokada KOD-EN czerwieni push lub PR, który dodaje w komentarzu albo w nazwie testu polskie słowo (z polskimi znakami albo bez nich, na przykład „brak”), a w kodzie i literałach polskie znaki, i liczy tylko linie Twoich własnych commitów, bez linii wniesionych scaleniem z innej gałęzi.
2. Komentarze i nazwy testów piszesz po angielsku, bo znacznik `i18n-allow` w nich nie działa; polskie nazwy w kodzie i literałach bez polskich znaków dają tylko ostrzeżenie, a dane gry z polskimi znakami cytujesz w odwróconych apostrofach w komentarzu albo dopuszczasz w kodzie z powodem znacznikiem `i18n-allow: <powód>` na tej linii lub wpisem w `tools/i18n/kod-en-dopuszczenia.tsv`.
3. Lokalnie `tools/bramki-przed-push.mjs` (krok i18n-kod-en) daje ten sam kod wyjścia co CI dla nowej gałęzi, ale liczy wszystkie własne commity gałęzi, także już wypchnięte, więc stare linie mogą czerwienić lokalnie wcześniej niż w CI.

RUNDY: 4/5 (Operator r4; po Obronie r3 i Final Control r3 z zarzutami F1 i F2).
NASTĘPNY KROK: Evaluator r4 na nowym commicie i tym raporcie (sprawdzić §1.1 poleceniami, `21-pomiar-r4.tsv` i `23-proba-b5-r4.tsv`), potem Final Control r4.
DEPLOY/PUSH: NIE WYKONANO.
