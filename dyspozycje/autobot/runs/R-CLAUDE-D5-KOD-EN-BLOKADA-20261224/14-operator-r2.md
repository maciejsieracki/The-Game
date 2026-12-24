# 14 Operator r2 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (linie wniesione scaleniem i linie z gałęzi kandydata nie są liczone autorowi scalenia).
ZMIANY/COMMIT:
- kod: `8bdc4f8a5618545aa614c1649eef03a251ccf7b3` (gałąź `claude-wip/d5-kod-en-blokada`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-blokada`; punkt startowy `9e183bad9`). Allowlista: `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.test.mjs`. Nie zmieniono: `gra/`, `DZIALY.md`, kodu działów, `WERSJE.md`, `.github/workflows/code-language.yml`, `tools/i18n/kod-en-dopuszczenia.tsv`.
- Historia kodu r2 przed wypchnięciem (nic nie wypchnięto): pierwszy commit `5ff93ba05`; poprawki po nim w `--amend` (jedno trafienie własnej kontroli w komentarzu checkera, błędna liczba testów w wiadomości). Końcowy kod jest w `8bdc4f8a5`.
- Raport: osobny commit po kodzie (SHA w polu `commit` wyniku).
- Atrybucja: trailer `Co-Authored-By` ustawiono na `Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z instrukcją atrybucji sesji, a nie `Claude <noreply@anthropic.com>` z dispatchu (tak samo jak w r1). `Claude-Session` zgodnie z dispatchem.

## Wykonanie punktów DOPISKU DZIAŁU D5 — RUNDA 2

### 1. B7: baza lokalna jak w CI dla nowej gałęzi
- `tools/bramki-przed-push.map.json`, bramka `i18n-kod-en`: `--base` to 40 zer zamiast `{BAZA}`. Reszta jak w CI: `--mode error`, `--fallback-base origin/main`, `--base-candidate refs/remotes/origin/rust-port-wip/civ3-*`. Bez `--own-branch`: checker bierze bieżącą gałąź (zachowanie już testowane w r1).
- Opis rozbieżności w mapie (`code-language.yml`, `rozbieznosci`) przepisany do stanu faktycznego: CI przy pushu sprawdza tylko nowe commity (od poprzedniego tipu) albo zakres PR; lokalnie liczone są wszystkie własne commity gałęzi, także już wypchnięte. Nie ma już opisu „do decyzji orkiestratora”: baza została rozstrzygnięta zgodnie z dopiskiem.
- Test `B7: the local i18n gate has the same mode...` (`tools/bramki-przed-push.test.mjs`) sprawdza flagi, `--base` równe 40 zerom i wpis rozbieżności; test nie wymagał `{BAZA}`.
- Nowy test `B7 behaviour` na repozytorium tymczasowym: M0 na main; wip z polską linią; main z polską linią (P); gałąź `dev2` od main z angielskim commitem → lokalna komenda z mapy exit 0 i krok CI dla nowej gałęzi exit 0; gałąź `dev3` od M0 z własną polską linią → 1 i 1.
- Dodatkowo zerowa baza lokalnie na 10 gałęziach -fc (głowy z pinów r1): 0 trafień i 0 ostrzeżeń na każdej gałęzi (własne commity 0–10 na gałąź, linie w zakresie netto 0).

### 2. B5: słowa bez diakrytyków
Nowe funkcje w `check-new-code-en.mjs` (eksportowane): `judgeLine` (wyrok linii), `isPlainWord` (czy trafienie jest zwykłym słowem, a nie częścią nazwy), `blankQuoted` (zasłania cytaty w odwróconych apostrofach).

| Miejsce linii | Słowo z polskimi znakami | Słowo bez znaków (stem z listy) |
|---|---|---|
| komentarz, zwykłe słowo | blokuje | blokuje |
| komentarz, cytat w odwróconych apostrofach | nie jest trafieniem (`quoted`) | ostrzeżenie |
| komentarz, nazwa (snake_case, camelCase, kebab-case, ścieżka, `nazwa(`, `obiekt.pole`, `a::b`) | blokuje | ostrzeżenie |
| tytuł `test(`, `it(`, `describe(` (zwykłe słowo) | blokuje | blokuje |
| linia `fn` w pliku testu (identyfikator, parametr) | blokuje | ostrzeżenie |
| kod, literał, komunikat | blokuje (dopuszczenie znacznikiem albo listą) | ostrzeżenie |

- Kod wyjścia: liczą się tylko trafienia (`hits`) w trybie `error`. Ostrzeżenia (`warnings`, nowe pole JSON) są adnotacjami `::warning` i nie zmieniają kodu wyjścia.
- Komunikat: „Polskie znaki” dla diakrytyków, „Polskie słowo bez znaków diakrytycznych” dla stemów; ostrzeżenie mówi, że nie blokuje.
- Poprawka po pierwszym pomiarze: linie `fn` w plikach testowych liczyły parametry jak tytuły testów (7 trafień, np. `fn with_gracze(gracze: Value)`). Teraz tytuł to pierwszy string `test(`, `it(` lub `describe(`. Liczby poniżej są po tej poprawce.

### 3. Pomiar: NAJPIERW i 1266 pojedynczych pushów
Wejścia i skrypty z r1 (piny WIP `1edc369d`, MAIN `0168941e`, lista 1267 commitów), wyniki w `/tmp/claude-0/s/978716030049/scratchpad/kod-en-r2/`. Checker: kod `8bdc4f8a5` (ta sama logika co `2df1c520f`).

Zakresy NAJPIERW (CI-równoważnie: base = M^1 dla scaleń; base = main lub wip dla -fc):

| Zakres | Zakresów | Blokujące | Ostrzeżenia | Uwagi |
|---|---|---|---|---|
| 20 ostatnich scaleń wip (M^1 → M) | 20 | 0 | 0 | 20 scaleń nieliczonych, 0 linii w zakresie |
| 10 gałęzi -fc, baza = wip | 10 | 0 | 0 | 1762 własne commity, 0 linii w zakresie netto |
| 10 gałęzi -fc, baza = main | 10 | 0 | 0 | 28 własnych commitów, 0 linii w zakresie netto |
| 10 gałęzi -fc, baza zerowa lokalnie | 10 | 0 | 0 | jak w pkt 1 |

Próbka 1267 commitów z listy: 1266 zmierzonych jako pojedyncze pushy (base = rodzic, head = commit, tryb warn, JSON). Jeden commit główny (root) daje exit 2 „awaria kontroli, to nie wina kodu” (B6).

Wyniki z 1266 pushów:
- blokujące: 16 037 (komentarz 12 717; literał 2 314; komunikat 552; nazwa testu 286; kod 168). Z polskimi znakami 10 903; bez znaków 5 134 (komentarz 5 127, nazwa testu 7).
- ostrzeżenia: 5 903 (literał 2 615; kod 1 837; komunikat 635; nazwa testu 321; komentarz 495).
- cytat (`quoted`, nie liczy się): 62. Przeniesione linie (`moved`): 4 180. Wyłączenia `web:`: 23.
- Spójność z r1: kod po obronie r1 (`9e183bad9`) na tych samych 1266 commitach daje 22 002 trafienia. 16 037 + 5 903 + 62 = 22 002, a zbiory linii są równe (62 wyjęte, nic nie dodano).

Ręczna ocena trafień blokujących bez polskich znaków (próg B5 1/20 dotyczy tego zbioru):
- Losowanie 120 (ziarno 20261224) z puli 5 140 trafień bez znaków; każdy fragment (ok. 80 znaków) oceniony ręcznie. Wynik: 120/120 to polskie słowa w komentarzach, 0 pomyłek. Przykłady: `rust-port/engine/src/domain/playable.rs:367` „/// brak danych. Dane juz wyprowadzalne ze stanu…”; `rust-port/engine/src/domain/turn_war_epoch.rs:13` „ustaw… ownerEraByOwner…”; `rust-port/engine/src/domain/siege_enter_city.rs:22` „`None` nie pasuje do zadnego miasta”. Górna granica 95 % to ok. 2,5 % (3/120), poniżej progu 5 %. Późniejsza poprawka usunęła 6 trafień nazw `fn` z puli, wszystkie próbkowane to komentarze, więc próbka zostaje ważna.
- Wszystkie 7 trafień nazw testów bez znaków ocenione ręcznie: 7/7 polskie (np. `test('brak lub pusty kolor = brak deklaracji')`, `test('K2 mutacja: szablon zamiast liczby…')`).
- Przejrzane 223 różne formy słów w zbiorze blokującym: wszystkie polskie (także rzadkie, np. `zmiennoprzecinkowy`, `brzmienie`, `farmie`). Część tokenów to artefakty wycinania fragmentu (np. „nie ma” obok innego słowa), nie angielskie słowa.
- Linie, które w r1 blokowały wbrew znaczeniu, w r2 nie są już trafieniami: `// Brake power is computed per army…` (brake), `export const bitwiseMask` (bitwise), `const kit = ArmIkKit` (ArmIK), `TextureFilter.LinearMipmapLinear` (linearMipmap).
- Przykład ostrzeżenia (nie blokuje): `rust-port/engine/src/domain/turn_economy_empirefood.rs:306` `let koszt_armii = …` (kod, nazwa z `_`).

Wniosek z pomiaru: B5 spełnione dla zbioru blokującego (komentarze i tytuły testów). Polskie słowa bez znaków w kodzie i literałach są przeniesione do ostrzeżeń (5 903 w historii, bez wpływu na wynik).

### 4. Sprostowanie r1 i propozycja dla działów (B8)
- Zdanie r1 „160/160 polskie, 0 pomyłek” (`10-operator-r1.md`, pkt 3) jest wycofane: nie było dowodem. Próbka r1 nie opisuje losowania i nie wyklucza angielskich trafień, które Ewaluator wykazał (2,8 % dopasowań w tym samym drzewie, 491 z 17 440). Zastępuje je pomiar r2 powyżej (120/120 polskie, 0 pomyłek, 7/7 nazw testów).
- Liczba r1 „PO końcowy 22 433” nie odtwarza się: kod po obronie r1 na tym samym zestawie commitów daje 22 002. Różnicy 431 nie rozłożono na linie (prawdopodobnie inny stan kodu w chwili pomiaru r1). Nie opieram na niej wniosków.
- Propozycja dla działów (3 zdania):
  1. Od tej zmiany blokada KOD-EN czerwieni push lub PR, który dodaje w komentarzu albo w nazwie testu polskie słowo (z polskimi znakami albo zwykłe słowo bez nich, np. „brak”), oraz polskie znaki w kodzie i literałach; liczy tylko linie Twoich własnych commitów, bez linii wniesionych scaleniem z innej gałęzi.
  2. Komentarze i nazwy testów poprawiasz na angielski; polskie nazwy w kodzie i literałach bez polskich znaków dają tylko ostrzeżenie, a dane gry z polskimi znakami dopuszczasz z powodem znacznikiem `i18n-allow: <powód>` na tej linii albo wpisem w `tools/i18n/kod-en-dopuszczenia.tsv` (w komentarzach i nazwach testów znacznik nie działa).
  3. Lokalnie `tools/bramki-przed-push.mjs` (krok i18n-kod-en) daje ten sam kod wyjścia co CI dla nowej gałęzi, ale liczy wszystkie własne commity gałęzi, także już wypchnięte, więc stare linie mogą czerwienić lokalnie, zanim CI je sprawdzi.

### 5. Kryteria B1–B9 (stan po r2)
- B1: bez zmian względem r1 (testy zielone, logika scalania nieruszona).
- B2: spełnione. Komentarze i tytuły testów blokują bez dopuszczenia. Uwaga (nit): komunikat dla komentarza nadal podaje wskazówkę o znaczniku, który tam jest ignorowany; test B3 przypina ten tekst.
- B3: spełnione (dwa warianty komunikatu; ostrzeżenie mówi, że nie blokuje).
- B4: spełnione dla zakresów NAJPIERW: 0 fałszywych blokad, tabela w pkt 3. Trafienia w 1266 pushach są prawdziwe w ocenionej próbce (120 bez znaków, 7 nazw testów). Trafień z polskimi znakami w r2 nie oceniano ręcznie.
- B5: spełnione dla zbioru blokującego (pkt 2–3).
- B6: bez zmian (root commit: exit 2, „awaria kontroli, to nie wina kodu”).
- B7: spełnione: flagi, baza zerowa, kandydaci i własna gałąź jak w CI dla nowej gałęzi; test zachowania dev2/dev3; opis rozbieżności do stanu faktycznego. Konsekwencja w pkt 6a.
- B8: pkt 4.
- B9: NIE WYKONANO (bez push, bez CI).

### 6. Blokady i decyzje dla orkiestratora
- Brak blokad technicznych.
- a) Baza zerowa lokalnie liczy wszystkie własne commity, także wypchnięte. Lokalny wynik może więc być czerwony za stare linie, których kolejny push w CI nie sprawdzi. Dla 10 gałęzi -fc skutku nie ma (0 trafień). Dla dev2/dev3 zachowanie jest w teście. Decyzja: ostrzec działy przed pierwszym pushem.
- b) Komentarz w tej samej linii co kod (np. `x(); // brak`) jest klasyfikowany jako kod, więc słowo bez znaków daje ostrzeżenie, nie blokadę. Nie zmierzono, ile takich linii jest w historii. Do decyzji, czy B5 ma to objąć w tej rundzie.
- c) Skala wdrożenia: w tej historii wip blokada trafiłaby 16 037 linii w 1266 pushach, głównie w komentarzach (12 717 wszystkich blokujących trafień to komentarze). Wdrożenie etapowe (r1 pkt 5.1) pozostaje do decyzji orkiestratora; ta runda go nie rozstrzyga.
- Dispatch rozstrzygnął bazę (Obrona r1, zarzut 2); nie zgłaszam jej jako DECISION_REQUIRED.

## Testy (w worktree, commit `8bdc4f8a5`)
- `node --test tools/i18n/check-new-code-en.test.mjs`: 77/77 (było 69; +8 testów B5 r2).
- `node --test tools/bramki-przed-push.test.mjs`: 46/46 (+1 test zachowania B7).
- `node --test tools/cargo-locked-check.test.mjs`: 18/18; `node tools/cargo-locked-check.mjs`: naruszeń=0.
- `actionlint -no-color .github/workflows/code-language.yml`: OK (workflow bez zmian).
- `git diff --check`: czysto.
- Mutacja (kopia w scratchpadzie, usunięta): `isPlainWord` zawsze prawda → 4 testy B5 r2 czerwone (73/77). Kod przywrócony.
- Samokontrola blokująca na zakresie `9e183bad9..8bdc4f8a5` (kontrola z flagami CI): exit 0, 0 trafień, 22 ostrzeżenia (literały w fixture'ach testów), 319 linii w zakresie, 1 commit własny. Pierwsza wersja zgłosiła jedno trafienie w komentarzu checkera; poprawione przed commitem końcowym.
- Cargo: nie uruchamiano kompilacji (zmiany nie dotykają Rust). `CARGO_TARGET_DIR` nie powstał, nic do usunięcia. `npm ci` nie był potrzebny.

RUNDY: 2/5 (Operator r2). Ustalenia Evaluatora r1: 1 (B5) i 2 (B7 część flag i gałęzi) są naprawione w tym commicie; B7 baza rozstrzygnięta zerowa, zgodnie z dopiskiem.

NASTĘPNY KROK: Evaluator r2 (`11-evaluator-r2.md`) na commicie `8bdc4f8a5` i tym raporcie; potem Obrona lub Final Control. Decyzje 6a–6c przed włączeniem na wip.

DEPLOY/PUSH: NIE WYKONANO
