# 00-dispatch — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 099b82819a9565c69edb308763b65a0bf3064ea7
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-resztki-46, gałąź claude-wip/d5-resztki-46

## WYZWALACZ
Rejestr D5 poz. 92. Final Control poz. 46 zostawił błędy tekstów wymagające zmian w kodzie frontu, a dział zmienił po FC siedem tekstów EN, których nikt niezależny nie ocenił (uwaga orkiestratora z 2026-12-25).

## GOAL
Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę.

## STAN (miejsca z raportów poz. 46; numery linii sprawdź na bazie)
- T1: src-tauri/frontend-v2/src/ui/techTreeView.ts:615-616 składa „Era Bronze”; locales/en/ui-cards.ftl i newgame.ftl mają „Bronze Age”. PL: „Epoka Brązu” czy „Epoka Brąz”? Sprawdź, co pokazuje web i co port.
- T2: brak odmiany i tłumaczenia „hex”: src/ui/cityPanel/k05b-jednostki.ts:130-134, src/ui/empireOverlayHud.ts:98.
- T3: src/ui/cityAttackChoice.ts:183 dokleja liczbę poza kluczem `cac-garrison-units` („unit(s)”); wpis w tools/i18n-nazwy-z-kodu.exceptions.json.
- T4: locales/pl/newgame.ftl ng-sum-easy „Latwy” (web „Łatwy”, gra/data/ui-params.json:88 @07d2fbd72); locales/pl/ui-cards.ftl spr-nie-udalo-sie-odswiezyc bez polskich znaków (sprawdź web).
- T5: siedem tekstów EN: tdne-awans-do-epoki, tdne-kamien-milowy-awans-do, shhd-awans-do-epoki, shhd-technologie-epoki, dae-na-stole-przyjmij-w, smpl-milicja-przy-szturmie, bpan-breach-hint (uzasadnienie: dopisek w dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/00-dispatch.md).

## KRYTERIA
- R1: dla każdego miejsca T1–T5 tabela: gdzie w kodzie, pełny złożony tekst PRZED i PO w PL i EN na przykładowych danych (1, 2, 5, 22 dla liczb), pin weba z plik:linia.
- R2: T1–T4 naprawione przez klucze z odmianą (wzór: poz. 40 i 46, osobna zmienna liczbowa), bez sklejania liczby poza kluczem. PL zgodne z webem poza odmianą (decyzja właściciela z 23.12, poz. 25) i poprawą polskich znaków. Wyjątek T3 usunięty, jeśli stał się zbędny.
- R3: T5: każdy tekst oceniony osobno po obejrzeniu złożonego wyniku; „zostaje” albo lepszy wariant z powodem. Termin zgodny ze słowniczkiem poz. 46.
- R4: nazwa epoki spójna w całym EN: jedna forma dla etykiety pola („Era: Bronze”) i jedna dla nazwy samodzielnej („Bronze Age”); lista miejsc, w których kod dokleja nazwę epoki.
- R5: test, który czerwieni się po przywróceniu każdego z błędów T1–T3 (renderowanie prawdziwego modułu w jsdom lub test funkcji składającej).
- R6: bramki: `node tools/bramki-przed-push.mjs --pelne --base <BAZA>` w części frontendu i i18n (typecheck, check, harness:i18n, mutate, testy node), manifesty repin i wyjątki r4 zaktualizowane z uzasadnieniem, repin ui2c/3b/3c/3d bez nowych różnic nieopisanych, KOD-EN, `git diff --check`.

## ALLOWLISTA
src-tauri/frontend-v2/src/ui/{techTreeView,empireOverlayHud,cityAttackChoice}.ts, src-tauri/frontend-v2/src/ui/cityPanel/k05b-jednostki.ts, locales/{pl,en}/*.ftl (tylko klucze T1–T5 i nowe klucze z odmianą), testy frontendu dla tych miejsc, src-tauri/frontend-v2/tools/ (manifesty, listy wyjątków i rozbieżności), katalog runu. Cargo niepotrzebne poza testem rust-port/i18n, jeśli zmienią się klucze.

## PLAN TESTÓW
R5, R6.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie oceniaj samej wartości klucza. Zawsze pokaż cały napis tak, jak składa go kod: właśnie na tym poz. 46 przepuściła „Advance to the next era Bronze”.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU, RUNDA 2 (2026-12-25): decyzje techniczne
1. T2 w empireOverlayHud.ts:98: wariant A, w tym temacie. Plik przechodzi z pin-manifest do ledgera repin-ui3, tak jak wcześniej inne pliki z odstępstwem (wzór: poz. 40 i 62), z opisaną różnicą. Odmiana „hex” była już rozstrzygnięta przez właściciela (poz. 25, 23.12), więc nie jest to pytanie do niego. Pliki tools/pin-manifest.json i ledger są w allowliście.
2. dae-na-stole-przyjmij-w (EN): web rozstrzyga tylko tekst PL. Skrót „PN” nie jest w EN nigdzie wyjaśniony, a gracz zna z podpowiedzi „Exchange points (PW)” (dabe-exchange-tooltip) i z sąsiedniego klucza dae-ta-umowa-juz-lezy „use Accept at the PW panel”. EN ma używać terminu, który gra wyjaśnia. Operator podaje wariant, Evaluator ocenia go niezależnie na złożonym ekranie audiencji; tekst działu nie ma pierwszeństwa.
Reszta wyniku rundy 1 zostaje do oceny Evaluatora bez zmian.

## DOPISEK DZIAŁU 2026-12-30 (Obrona rundy 4)
Obronę rundy 4 przerwał limit użycia 2026-12-25; jej niezapisane zmiany są w worktree. Dołączony wip e5fad4d3f; zakres diffu licz względem niego. Decyzje techniczne działu:
1. technologyAdapter.ts: allowlista ROZSZERZONA o ten plik. Zostaje osobny klucz `tar-epoka-podtytul` = „Era:” dla podpisu, a `tar-epoka` = „Era” dla etykiety komórki siatki, bo sąsiednie etykiety („Level”, „Requirements”) nie mają dwukropka. Wycofanie tego klucza w niezapisanych zmianach należy cofnąć.
2. k05b-karty.ts:176: `.toLowerCase()` ZOSTAJE bez zmian. Tak robi web (pin 07d2fbd72, gra/src/ui/cityPanel.ts:7305), a CSS wyświetla ten napis wielkimi literami. Klucz EN `k05b-karty-epoka` = „Era:”. To nie jest już sprawa do decyzji człowieka.
3. `bar-epoka` EN = „Era:”.

## DOPISEK 2026-12-30, RUNDA 6 (zgoda właściciela)
Zgoda właściciela w sesji działu D5, 2026-12-30: „Masz zgodę na kolejną rundę.” (wcześniej także w czacie orkiestratora). Jedna runda ponad limit 5, rundy 7 nie będzie. Modele: haiku, effort medium.
Zakres wyłącznie:
- dopisać do src-tauri/frontend-v2/tools/dom-harness/expected-newgame-diffs.json zamierzoną różnicę „Latwy” (web) → „Łatwy” (port), z polami jak w innych wpisach pliku;
- uruchomić harness:newgame i powtórzyć bramki frontendu.
Kod gry i teksty bez zmian. Zakres diffu rundy licz od scalenia z wip 3f310b473. Czerwony przebieg: 52713346354 (k4-siatka-dodatkowe, odcisk d376d23c8211b307).

Model rundy 6 (zmiana zasady na wip 93e2e7736, przekazana przez orkiestratora): sonnet, effort medium, zamiast haiku.
