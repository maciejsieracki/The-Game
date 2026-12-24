> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17-final-control-r2 — R-CLAUDE-D5-REPIN-UI3B-37-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPIN-UI3B-37-20261224 (runda 2/5)
GOAL: repin-ui3b kończy się zielono na bazie, a każda pozostała różnica jest jawnie wpisana z przyczyną, więc nowa różnica od razu czerwieni wynik.
ZMIANY/COMMIT: mierzony stan 748c55df4 (gałąź claude-wip/d5-repin-ui3b; świeży worktree detached FC, usunięty na końcu). Baza 372845a3b, merge-base z bazą = baza. Zakres 14 plików, wszystkie w allowliście: `src-tauri/frontend-v2/src/ui/newGameFlow.ts` (+9 linii, przyczyna (2), dozwolone wg K2); `src-tauri/frontend-v2/tools/**` (expected-repin-ui3b-diffs.json, expected-newgame-diffs.json, run-repin-ui3b.mjs, mutate-repin-ui3b.mjs, pix-text-divergence.mjs i test, run-repin-ui2c.mjs (tylko komentarz nagłówka), repin-ui3-manifest.json); `runs/R-CLAUDE-D5-REPIN-UI3B-37-20261224/` (00, 10, 12, 14, 16). Poza allowlistą: brak. `gra/`, Rust, locales, workflow: 0 zmian. `git diff --check` EXIT 0. FC nie commitował i nie pushował.
TESTY: patrz tabela „Bramki” i „Kryteria końca” niżej (wszystkie pomiary FC na 748c55df4).
BLOKADY: (a) zarzut 5 — ograniczenie pokrycia N1/N4 — DO DECYZJI CZŁOWIEKA; (b) blokada UI `auto_build_enabled` (otwarty zarzut 5 z rundy 1) — DO DECYZJI CZŁOWIEKA; (c) K7 (CI po pushu) — NIE WYKONANO, poza tematem, nie jest powodem DECISION_REQUIRED.
RUNDY: 2/5
NASTĘPNY KROK: decyzja właściciela w zarzucie 5 (akceptacja ograniczenia pokrycia albo osobny temat) i w sprawie `auto_build_enabled`; dopiero potem integracja przez orkiestratora. K7 po osobnej autoryzacji push.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

PASS-WITH-NOTES, defenseNeeded=false. Wszystkie kryteria K1–K6 są spełnione na 748c55df4 (K1–K6 w tabeli niżej, z zastrzeżeniami). Zarzuty 1–4 są naprawione i zweryfikowane. Zarzut 5 wymaga decyzji właściciela, nie poprawki Obrony. Zarzut 6 jest poza tym tematem. Uwagi nieblokujące są w sekcji „Uwagi”.

## Zarzuty — orzeczenie

1. NAPRAW (zweryfikowane). Przyczyna `ng-k4-ziemia` #0 to przyczyna (2): zapis prefs w porcie niesie udział poprzedniego typu świata. Dowód FC:
   - web `gra/src/ui/newGameFlow.ts` l.469–473 (reset ustawia udział nowego typu przed zapisem) i l.1688–1690 (handler) — potwierdzone `git show 9b019a7d8:...`.
   - Domyślne udziały (web `gra/src/map/gen-helpers.ts` l.3254–3262): pangea 0.60, kontynenty 0.30, wyspy 0.50, ziemia 0.21 → zaokrąglone do opcji 20/30/50/60. Sekwencja „30/60/50 zamiast 20” z pomiaru Obrony jest spójna z tą tabelą.
   - Poprawka (`src/ui/newGameFlow.ts`, flaga w l.518, `syncAdvLandFromWorldType` l.520–528 z ponownym zapisem w bloku l.524–527, ustawienie flagi w `resetAdvLandOnWorldTypeChange` l.534). Wartość w pamięci i render są bez zmian.
   - K2 potwierdzone pomiarem: zbiór 39 kroków/zrzutów po poprawce jest identyczny (kod + id SHA-256 pełnej treści) jak zbiór 39 wpisów bazy zapisany przed poprawką (commit 7b85faf3a, pliki identyczne, `only_old=0 only_cur=0`). Zmieniona jest wyłącznie treść localStorage (wpis LOG ng-k4-ziemia), nie DOM ani PNG.
   - Dwa wpisy NIEAKTUALNE w `expected-newgame-diffs.json` (k4-typ-wyspy, k4-typ-ziemia) usunięte; w bazie newgame zostało 139 oczekiwanych, 6 known_bug, 0 nieaktualnych (EXIT 0).
2. NAPRAW (zweryfikowane). `tools/dom-harness/mutate-repin-ui3b.mjs` l.109, 113, 158: komunikaty po angielsku (`BASELINE … (expected 0 or 1)`, `differences=`, `vs baseline: new= removed=`). `node tools/i18n/check-new-code-en.mjs --base 372845a3b131f4e74d55e2bd1ce5ba11034c22d6` na 748c55df4: `0 hit(s); 117 in-scope added line(s) in 6 file(s)`, EXIT 0 (także `--mode error`, EXIT 0). Wpis 14 („0 hit(s), 60 linii w 4 plikach”) był nieaktualny i jest wycofany w 16.
3. NAPRAW (zweryfikowane). Tabela K1 w 16-obrona-r2.md: NOT_IMPLEMENTED_DISABLED 9, RUST_START_STEP 21, PIX_DERIVED 6, PIX_TEXT_DIVERGENCE 3 = 39. FC sprawdził: zbiór (scenariusz, rodzaj, część, id) z `--dump-diffs` jest równy zbiorowi wpisów bazy (39 = 39). Tabela z 10-operator-r1.md (37 wierszy) pozostaje historyczna.
4. NAPRAW (zweryfikowane). `expected-repin-ui3b-diffs.json` `purpose`: `grep -c "w silniku"` = 0. Cytat „Utwórz grę” zgodny z `src/ui/newGameFlow.ts` l.2456 (`t('ng-create-session')`) i `locales/pl/newgame.ftl` l.234 (`ng-create-session = Utwórz grę`). Ref w `RUST_START_STEP` (l.2456) poprawny; ref w `NOT_IMPLEMENTED_DISABLED` (`unsupportedStartSetting`, l.1820) poprawny.
5. DO DECYZJI CZŁOWIEKA. Luka pokrycia jest rzeczywista i udokumentowana w `purpose` (akapit „Ograniczenie pokrycia”). FC potwierdził: mutanty N1 (#15) i N4 (#18) dają EXIT 0 i `vs baseline: new=0 removed=0`, czyli przeżywają. Driver nie klika „Utwórz grę”, więc `onStart` (w tym `autoBuildEnabled`) nie jest porównywany. Zgodnie z K5 czułość na tekst, kolor i wymiar jest spełniona (patrz K5). Wytwór nie rozstrzyga akceptacji: potrzebna jest jawna decyzja właściciela albo osobny temat. Obrona nie zmieniała tego w tym temacie, co jest zgodne z dispatchem.
   - Część zarzutu „blokada `auto_build_enabled`” (otwarta z rundy 1): `unsupportedStartSetting` (l.1820) blokuje UI dla `auto_build_enabled`, a port nadal mapuje je do `NewGameParams.autoBuildEnabled` (nagłówek run-repin-ui3b.mjs i manifest). To sprzeczność, którą rozstrzyga właściciel. Kategoria NOT_IMPLEMENTED_DISABLED jest klasyfikowana jako przyczyna (1) na podstawie istniejącej bazy harness:newgame (topic R-CLAUDE-HARNESS-NEWGAME-B-20261220), nie na podstawie tego tematu.
6. ODDAL (poza tym tematem; zgłoszone do tematu harness:newgame). `expected-newgame-diffs.json` l.12–13 nadal zawiera „Utwórz grę w silniku” (`grep -c "w silniku"` = 2). Dispatch wymaga zmiany w temacie harness:newgame, nie tutaj.

## Bramki i pomiary FC (748c55df4, świeży worktree, `npm ci` w src-tauri/frontend-v2, web pin 9b019a7d8 = `git archive`, Chromium 159 headless)

| Bramka | Polecenie | Wynik FC |
|---|---|---|
| repin-ui3b ×3 pod rząd | `node tools/dom-harness/run-repin-ui3b.mjs --web-dir <9b019a7d8> --dump-diffs …` | EXIT 0 ×3; `BAZA-ODSTEPSTW: zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0`; `scen=173 kroków=1049 zrzutów=22 PIX_różnych=9 asercji_pokrycia=55/55 błędów_strony=0 różnic=0`; webVectorsSha256=08e0c960… (identyczny jak w rundach 1–2) |
| harness:newgame | `npm run harness:newgame` (pin 86d510c66) | HEAD: EXIT 0, `oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0`; baza 372845a3b: EXIT 0, `oczekiwane=141` |
| harness:i18n | `npm run harness:i18n` | EXIT 0, `WYNIK: PASS` |
| node --test | `node --test tools/dom-harness/*.test.mjs` | EXIT 0, pass 29, fail 0 |
| npm run check | `npm run check` | EXIT 0 (verify-repin-ui3-copies: niezgodnych=0; verify-repin-r4-exclusions: niezgodnych=0; verify-port-completeness: bez_wpisu=0) |
| typecheck / typecheck:harness | `npm run typecheck`, `npm run typecheck:harness` | EXIT 0 / EXIT 0 |
| test:i18n | `npm run test:i18n` | EXIT 0, pass 7, fail 0 |
| repin-ui2c (pin 9b019a7d8) | `run-repin-ui2c.mjs --web-dir <9b019a7d8>` | HEAD: EXIT 0, różnic=0; baza: EXIT 0, różnic=0 |
| repin-ui2c (pin 86d510c66) | jw., web `git archive 86d510c66` | HEAD: EXIT 1, różnic=557; baza: EXIT 1, różnic=557 (bez zmiany) |
| repin-ui3d | `run-repin-ui3d.mjs --web-dir <9b019a7d8>` | EXIT 0, różnic=0, asercje 40/40 |
| repin-ui3c | `run-repin-ui3c.mjs --web-dir fc-r3-web86u3` (composite z wcześniejszej rundy FC, walidowany markerami 9b019a7d8 przez harness) | EXIT 0, różnic=0, PIX_różnych=0, asercje 14/14 |
| check-new-code-en | `node tools/i18n/check-new-code-en.mjs --base 372845a3b…` | 0 hit(s); 117 linii w 6 plikach; EXIT 0 (warn i error) |
| git diff --check | `git diff --check 372845a3b…HEAD` | EXIT 0 |
| allowlista | `git diff --name-only 372845a3b…HEAD` | wszystkie ścieżki w `tools/**`, `runs/R-CLAUDE-D5-REPIN-UI3B-…`, `src/ui/newGameFlow.ts`; `gra/`: 0 |

Uwaga do repin-ui2c: liczba zależy od pinu weba (`--web-dir`), nie od wersji kodu tematu. Na 9b019a7d8 wynik to 0 (zgodnie z nagłówkiem po zmianie komentarza); na 86d510c66 wynik to 557 na bazie i na HEAD. Nagłówek podaje 562 (baza) i 560 (WIP) z pomiaru Evaluatora r3; FC tych liczb nie odtworzył (dziś 557/557). To nie jest pogorszenie względem bazy. Przyczyna zmiany 15 → 0 na pinie 9b019a7d8 pozostaje nieustalona (nagłówek to mówi wprost).

## Kryteria końca (K1–K7 z dispatchu; dopiski rund 10/12/14/16 nie dodały kryteriów)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela różnic z przyczyną i dowodem; suma się zgadza; nieustalona przyczyna wprost, nie na liście | `--dump-diffs` ×3; zbiór obserwacji = zbiór bazy (39 = 39, 0 nieoczekiwanych, 0 nieaktualnych); podział: NOT_IMPLEMENTED_DISABLED 9 (DOM), RUST_START_STEP 21 (DOM), PIX_DERIVED 6 (PIX), PIX_TEXT_DIVERGENCE 3 (PIX); 9+21+6+3 = 39; ng-k4-ziemia #0 usunięte jako naprawione, brak nieustalonych | SPEŁNIONE (przyczyny (1) i (2); brak (3) i (4)) |
| K2: przyczyna (2): lista dla działu z plikiem i linią; bez zmiany wyglądu, chyba że poprawka przywraca wygląd weba i nie zmienia świadomej decyzji | `newGameFlow.ts` +9 linii (l.518–534); manifest `onlyPort` +9 (ADAPT-zapis-prefs-po-sync 5, KOMENT 2, STRUKT 2), `npm run check` EXIT 0; zbiór id kroków/PNG po poprawce = zbiór przed poprawką (7b85faf3a), czyli DOM i PNG bez zmian; zmiana dotyczy wyłącznie zapisu localStorage (przywrócenie zgodności z webem); brak wpisu decyzji o starej kolejności zapisu | SPEŁNIONE |
| K3: przyczyna (1) na istniejącym mechanizmie z numerem decyzji/tematu; przyczyna (3) naprawą pomiaru, nie progiem pikseli | (1): wpisy na bazie harness:newgame (topic R-CLAUDE-HARNESS-NEWGAME-B-20261220) i pix-text-divergence (D5 nazwy-z-kodu); brak przyczyny (3); brak progu pikseli. Pix-text-divergence zaostrzony: pary PNG są teraz obserwowane i przypięte SHA-256, a nie pomijane | SPEŁNIONE |
| K4: różnic nieopisanych 0, kod 0, trzy przebiegi pod rząd z tym samym wynikiem; wpis nieaktualny czerwieni | 3 × EXIT 0 z tym samym wynikiem (39/39/0/0); nieaktualność wykryta w pomiarze mutacji koloru (`nieaktualnych=28`) | SPEŁNIONE |
| K5: mutacja jednego tekstu, jednego koloru i jednego wymiaru daje czerwony wynik | tekst: Z4 (#3) WYKRYTA (EXIT 1, new=71); wymiar: N2 (#16) WYKRYTA (new=34), N3 (#17, glif) WYKRYTA (new=24); kolor ad hoc (`.civ-newgame .arr` color `--gold` → `--bd-mid`, kopia pliku, cmp OK): EXIT 1, 30 NIEOCZEKIWANA, 28 NIEAKTUALNY, `różnic=58` (Obrona podała 31 nowych; FC zmierzył 30 linii NIEOCZEKIWANA, wynik czerwony w obu przypadkach) | SPEŁNIONE (z zastrzeżeniem N1/N4, zarzut 5) |
| K6: repin-ui2c, ui3c, ui3d, harness:newgame, harness:i18n, node --test, npm run check, typecheck, typecheck:harness bez pogorszenia; stan ui2c na bazie zapisany liczbą z wyjaśnieniem | wszystkie EXIT 0 (patrz tabela bramek); ui2c na bazie: 0 (pin 9b019a7d8) i 557 (pin 86d510c66), zależne od pinu; wyjaśnienie 562/560 vs 557 i 15 vs 0 w „Uwagach” | SPEŁNIONE (z wyjaśnieniem pinu; 15 → 0 nieustalone i tak oznaczone w kodzie) |
| K7: przebieg CI po pushu przez dział | NIE WYKONANO (brak pushu, zgodnie z dispatchem) | NIEMIERZALNE w tym temacie: wymienione osobno, nie jest powodem DECISION_REQUIRED |

Kryteria K1–K6 mierzone są na tym samym stanie 748c55df4; K7 nie da się zmierzyć przed pushem.

## Uwagi (nieblokujące)

- Obrona r2, zarzut 1: numery linii w 16-obrona-r2.md są przesunięte o jeden: flaga deklarowana jest w l.518 (nie 517–519), blok ponownego zapisu w l.524–527 (nie 525–528), ustawienie flagi w resetcie w l.534 (nie 535). Nie wpływa na bramki; do poprawienia przy następnej okazji w raporcie.
- Obrona r2, zarzut 5: liczba nowych różnic po mutacji koloru to 30 linii NIEOCZEKIWANA (w sumie 58 różnic), a nie 31. Wniosek (wynik czerwony) nie zmienia się.
- Zarzut 5 z rundy 1 (`auto_build_enabled`) nie jest zamknięty przez tę rundę. Sprzeczność między `unsupportedStartSetting` a mapowaniem do `autoBuildEnabled` wymaga rozstrzygnięcia przez właściciela.
- Dla zarzutu 5 (N1/N4) właściciel powinien rozstrzygnąć wprost: albo akceptacja ograniczenia w tym temacie, albo osobny temat „harness repin-ui3b: klik startu po stronie portu i porównanie onStart”. Ta decyzja jest warunkiem integracji wg GOAL (w części o onStart).
- Mutanty zmienione w mutate-repin-ui3b.mjs liczą wykrycie wg różnicy zbioru względem bazy (nie wg samego EXIT). To wzmocnienie. Zaostrzony został też pix-text-divergence.mjs (dawne wyjątki listy są teraz przypięte SHA-256).
- Worktree FC (`fc-5-REPIN-UI3B-37-20261224-r2`) i worktree bazowy zostały usunięte po pomiarach. Gałąź `claude-wip/d5-repin-ui3b` nie została zmieniona (HEAD 748c55df4).

DEPLOY/PUSH: NIE WYKONANO
