# 18-operator-r3 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
BAZA: 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba (kod bez zmian od f60dcd7dd)
GAŁĄŹ / WORKTREE: claude-wip/d5-en-przeglad-2, /tmp/claude-0/s/978716030049/scratchpad/wt-en-przeglad-2 (nie usuwany)
PIN WEBU DO SENSU: 07d2fbd72 (P2; nie 9b019a7d8)

ZMIANY/COMMIT:
- Jedyny zmieniony plik: `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/20-przeglad-r1.tsv` (nadpisany w miejscu; 5060 wierszy danych, 9 pól w każdym). `git diff --stat`: 377 wierszy zmienionych = 362 wierszy data.ftl (PL i uwaga) + 15 wierszy z ustalenia 2.
- Dodany plik: `18-operator-r3.md` (ten raport).
- Kod, `locales/`, `gra/`, `rust-port/`, `.github/`, `WERSJE.md`: 0 zmian w tej rundzie.
- SHA commita z tym raportem: w polu `commit` odpowiedzi do orkiestratora (commit nie może zawierać własnego SHA w treści).
- Nieśledzone, nie dodane do commita (pozostałości FC/Evaluatora poprzednich rund): `13-final-control-r1.md`, `15-evaluator-r2.md`, `17-final-control-r2.md`.

## 1. Wykonanie ustaleń Final Control r2

### Ustalenie 1 (important, NAJPIERW) — PL dla 362 kluczy locales/en/data.ftl

Źródło PL: katalog webu przy pinie 07d2fbd72. Mapowanie kluczy na źródło:

| prefiks klucza | liczba | źródło PL (pin 07d2fbd72) |
|---|---|---|
| data-setting-* | 102 | gra/data/ui-params.json, nowa_gra/ustawienia (label / opts / descs; slug opcji = ASCII slug PL, zgodnie z kluczami EN) |
| data-civ-name-* | 15 | gra/data/civs.json, cywilizacje[].Cywilizacja |
| data-civ-style-* | 15 | gra/data/civs.json, cywilizacje[]."Styl / charakter" |
| data-civ-religion-* | 15 | gra/data/civs.json, cywilizacje[].Religia |
| data-civ-unit-* | 15 | gra/data/civs.json, cywilizacje[]."Jednostka specjalna" |
| data-unit-* | 75 | gra/data/units.json, pole Jednostka |
| data-matrix-param-* | 93 | gra/src/game/civ-matrix-semantic.ts, civMatrixParameterLabelPl (odtworzona 1:1 ze słownika funkcji) |
| data-matrix-status-* | 8 | gra/src/game/civ-matrix-semantic.ts, statusLabel (linie 370–388) |
| data-matrix-reason-* | 12 | gra/src/game/civ-matrix-semantic.ts, statusReason (linie 398–423) |
| data-menu-desc-* | 9 | gra/src/map/newGameMapDefaults.ts (opisy opcji rywali/klastra) |
| data-menu-stage-alfa, data-power-label-moc, data-city-state | 3 | gra/data/ui-params.json (etap „alfa”), gra/src/ui/power-labels.ts (`MOC_LABEL_PL`), gra/data/diplomacy.json („miasto-państwo”) |

Wynik: 362/362 wierszy ma PL z katalogu; 0 wierszy z etykietą „(brak: data.ftl nie ma pliku PL)”. W kolumnie `uwaga` każdego wiersza data.ftl podano źródło („PL z katalogu: …”). Dla 4 wierszy z oceną sztywne/zły termin poprzednia nota zachowana (dopisane źródło); dla 5 wierszy DO DECYZJI poprzednia nota zastąpiona nową (ustalenie 3).

Przegląd par PL–EN: przejrzano wszystkie 362 pary, nie próbkę. Wynik: nie znaleziono nowego błędu sensu, urwanego zdania, złego terminu ani błędu odmiany. Oceny w data.ftl pozostają: dobrze 353, sztywne 1 (data-setting-game_speed-desc-szybka), zły termin 3 (data-setting-player_epoch_war-*), DO DECYZJI CZŁOWIEKA 5 (data-matrix-reason-*). Jedna uwaga niezwiązana z oceną (bez zmiany wiersza): EN „Wealth” (matrix, `wealth_*`) przy PL „Bogactwo” z webu; słowniczek mapuje Zamożność → Wealth, a macierz PL używa „Bogactwo”. Nie zmieniono, bo PL to tekst webu, a nie błąd EN.

### Ustalenie 2 (important) — bookkeeping tsv (14 wierszy „dobrze” ze zmienioną EN + start-notice)

Przeklasyfikowano 14 wierszy z oceną „dobrze” i EN_przed≠EN_po (każdy ma teraz uwagę):
- skrót PL w EN — 8: ttvw-pn, ttvw-przy-rate-pn-ture, ttvw-kosztcelu-pn, ttvw-baza-koszt-pn, ttvw-rate-tur-przy-rate2, ttvw-pula-pn-zostaje-w, dae-na-stole-przyjmij-w, edpl-pn-2 (PN → SP);
- zły termin — 5: ttvw-epoka, smpl-milicja-przy-szturmie, smpl-szturm (Assault → Storm), hd-epoka, tdne-epoka (Age → Era);
- błąd sensu — 1: k06b-garnizon-klik-ppm-przypisuje-pracownika („assigns a worker on a hex” → „to a hex”; PL „przypisuje pracownika na heksie” oznacza przypisanie do heksu).

Dodatkowo `session.ftl` / `start-notice` przeklasyfikowany z „sztywne, ale poprawne” na „zły termin” (EN_przed „Epoch war”, EN_po „Era war”).

Naprawa bookkeepingu: w wierszu `ttvw-rate-tur-przy-rate2` kolumna EN_po w r2 zawierała tylko pierwszą linię wielowierszowej wartości Fluent; uzupełniono pełną wartość (`⏎` jak w EN_przed) z `SP/turn` zgodną z locales/en/ui-cards.ftl:146–149.

Liczby po korekcie (wszystkie 5060 wierszy):

| ocena | r2 | r3 |
|---|---|---|
| dobrze | 4966 | 4952 |
| sztywne, ale poprawne | 36 | 35 |
| zły termin | 39 | 45 |
| skrót PL w EN | 2 | 10 |
| błąd sensu | 4 | 5 |
| błąd odmiany | 4 | 4 |
| błąd terminu | 2 | 2 |
| DO DECYZJI CZŁOWIEKA | 5 | 5 |
| OTWARTE | 2 | 2 |

Suma 5060 = 4698 kluczy locales/pl + 362 kluczy locales/en/data.ftl (P1).

### Ustalenie 3 (nit) — 5 wierszy DO DECYZJI CZŁOWIEKA (data-matrix-reason-*)

Teksty PL są identyczne z webem. Potwierdzone 5/5 przy 07d2fbd72 (w r2 sprawdzono 4/5; piąty, `pole_wymaga_decyzji…`, potwierdzony teraz):
- `unwired-wyjatek-dip-nastawienie` — gra/src/game/civ-matrix-semantic.ts:403;
- `wylaczone_dla_egiptu…` — :410;
- `decision-wyjatek-dip-nastawienie` — :418;
- `decision-wyjatek-dip-agresja` — :421;
- `pole_wymaga_decyzji_wlasciciela…` — :423.

W uwagach dopisano zgodność z webem i sformułowano wyłącznie pytanie produktowe: czy pokazywać graczowi notatkę procesową (np. „owner decision 1B”, „Round 2”, „packets A/B/C”, „before wiring”). Pytanie nie jest decyzją językową i nie blokuje integracji; status wiersza to DO DECYZJI CZŁOWIEKA, nie DECISION_REQUIRED tematu.

### Ustalenie 4 (nit) — liczby w raporcie

- Pin do sensu: 07d2fbd72 (wszędzie w tym raporcie).
- Sztywne po korekcie F2: 35 (nie 36).
- Lista 30 najgorszych: sekcja 3.
- „Age” w znaczeniu epoki: **4** wartości od bazy 772bb221 (spr-epoka-2, ttvw-epoka, hd-epoka, tdne-epoka). Potwierdzone trzema pomiarami: `git diff 772bb221 f60dcd7dd -- locales/en` (usunięte linie z „Age” w znaczeniu epoki: 4), `git grep -w Age 772bb221 -- locales/en` (12 linii: 4 epoki + 8 nazw „Stone/Bronze/Iron Age”), kolumna EN_przed w tsv (4 wiersze). **Nie wpisano 16**: liczba 16 z uwagi FC odpowiada liczbie wartości zawierających „epoch” (`git diff … | grep -c epoch` = 16), a nie „Age”. Liczba 15 z r2 była błędna. FC proszę o weryfikację tej korekty.
- Pozostałe liczby słownikowe zweryfikowane w tej rundzie: „PN” 11 kluczy (r2 podało 10; lista z diffu: spr-pn, spr-koszt-nauki-activeowner-pn, ttvw-pn, ttvw-przy-rate-pn-ture, ttvw-kosztcelu-pn, ttvw-baza-koszt-pn, ttvw-rate-tur-przy-rate2, ttvw-pula-pn-zostaje-w, dae-na-stole-przyjmij-w, edpl-pn-2, shhd-pn); „Assault” 4 linie; „Lumber mill” 2 linie (bez rozróżniania wielkości liter, zgodnie z r2); „Research cost” 3 linie; „Science pts” 3 linie. Pozostałe wiersze słowniczka bez zmian względem 16-obrona-r2 §3.

## 2. Słowniczek P5 (skrót)

Pełna tabela: 16-obrona-r2 §3, z korektami z tej rundy:
- Epoka → Era: odrzucone „Age” w znaczeniu epoki **4** (nie 15); „epoch” 16 bez zmian.
- PN (Punkty Nauki) → SP: odrzucone „PN” **11 kluczy** (nie 10).
- Pozostałe pozycje bez zmian (Koszt nauki → Science cost, Szturm → Storm, Tartak → Sawmill, Praca → Labour, Handel → Trade itd.).

## 3. Lista 30 najgorszych „sztywnych, ale poprawnych” (P2, po korekcie F2)

Zbiór: 35 wierszy sztywne po korekcie. Pominięto 5 czysto stylistycznych (tile-yield-none, smpl-milicja-odnawia-sie-za, gpm-autosave-aria, eohd-do-progu, data-setting-game_speed-desc-szybka). Pozostałe 30 jest w kolejności plików w tsv, nie w rankingu. Kryterium: zrozumienie przez gracza (żargon, skrót, myląca nazwa).

1. ui-cards2.ftl / uic-super — „Super” bez rzeczownika
2. ui-city.ftl / kcs-mln — „m” dla miliona bywa czytane jako metr
3. ui-city.ftl / kcs-gainslots-obywatela-t-gainpeop — „/t” zamiast „/turn”
4. ui-city.ftl / k04c-kultura-kultura-stan-miasta — „city state” myli się z miasto-państwo
5. ui-city.ftl / k04c-kultura-religia-stan-miasta — j.w.
6. ui-city.ftl / k04c-wyzywienie-racje-t-wyzywienie-bilansdispl — „/t”
7. ui-city.ftl / k04c-wyzywienie-spichlerz-wzrost-limit-ludnosc — „full II” bez wyjaśnienia
8. ui-city.ftl / k04c-zamoznosc-stan-miasta — „City state” jako nagłówek
9. ui-city.ftl / k04d-kultura-stan-miasta-silnik — „City state (engine)”
10. ui-city.ftl / k04d-zycie-racje-t-wyzywienie-bilansdispl — „/t”
11. ui-city2.ftl / k05b-jednostki-statystyki-silnik — dopisek „(engine)” z kodu
12. ui-city2.ftl / k05b-karty-l-displaylevel-epoka-miasta — „as the engine computes”
13. ui-city2.ftl / k07b-p1-gdy-silnik-dostarczy — „when the engine provides”
14. ui-city2.ftl / k07b-p1-pelna-okolica-widoczna-na — „(rendered by MAP)”, nazwa modułu
15. ui-city3.ftl / k08d-religia-brak-danych-silnika-hak — „No engine data.”
16. ui-city3.ftl / k08d-wealth-stan-miasta — „City state” jako nagłówek
17. ui-city3.ftl / k08e-karty-a-racje-t-wyzywienie-bilansdispl — „/t”
18. ui-city3.ftl / k08e-karty-b-stan-miasta-silnik — „City state (engine)”
19. ui-city3.ftl / k08e-magazyn-gainslots-obywatela-t-gainpeop — „/t”
20. ui-city3.ftl / k08e-magazyn-suwak-wyzywienie-po-wpieciu — „after wiring the engine”, notatka deweloperska
21. ui-city3.ftl / k08e-magazyn-racje-t-wyzywienie-bilansdispl — „/t”
22. ui-diplomacy.ftl / dtbt-brak-technologii-silnik — „ENGINE”/„SILNIK” w tekście gracza
23. ui-diplomacy.ftl / dae-bez-ataku-w-tej — „karencja N1”
24. ui-empire.ftl / edpl-5-budynek — „5% building”
25. ui-misc3.ftl / edts-armia-poza-wlasnym-terytorium — „Food pt/turn”
26. ui-panels2.ftl / bmhd-za-malo-pracy-potrzeba — „L” nieobjaśnione
27. ui-panels2.ftl / dnml-reparacje-preset-v1-1 — nazwa presetu z kodu
28. ui-panels3.ftl / dae-zerwanie — „break:” niejasne
29. ui-panels3.ftl / dae-klamra — „clamp:” żargon
30. ui-values.ftl / sldg-world-ziemia — „Earth” może czytać się jako planeta

Propozycje zmian pozostają w kolumnie `propozycja` tsv. Nie przepisano ich (P2).

## 4. Liczby na plik (P1)

| plik | wierszy | dobrze | sztywne | zły termin | pozostałe oceny |
|---|---|---|---|---|---|
| battle-end.ftl | 27 | 27 | 0 | 0 | 0 |
| battle-panels.ftl | 21 | 19 | 0 | 0 | 2 |
| city-attack.ftl | 9 | 9 | 0 | 0 | 0 |
| common.ftl | 69 | 68 | 1 | 0 | 0 |
| data.ftl | 362 | 353 | 1 | 3 | 5 DO DECYZJI |
| menu.ftl | 3 | 3 | 0 | 0 | 0 |
| newgame.ftl | 186 | 174 | 0 | 10 | 2 |
| session.ftl | 106 | 104 | 0 | 2 | 0 |
| ui-b4.ftl | 50 | 50 | 0 | 0 | 0 |
| ui-cards.ftl | 168 | 149 | 0 | 10 | 9 |
| ui-cards2.ftl | 315 | 310 | 2 | 3 | 0 |
| ui-city-panel.ftl | 28 | 28 | 0 | 0 | 0 |
| ui-city.ftl | 654 | 645 | 9 | 0 | 0 |
| ui-city2.ftl | 564 | 556 | 4 | 1 | 3 |
| ui-city3.ftl | 576 | 569 | 7 | 0 | 0 |
| ui-diplomacy.ftl | 462 | 459 | 2 | 0 | 1 |
| ui-empire.ftl | 524 | 519 | 1 | 1 | 3 |
| ui-errors.ftl | 22 | 22 | 0 | 0 | 0 |
| ui-hud.ftl | 168 | 165 | 0 | 3 | 0 |
| ui-misc3.ftl | 88 | 84 | 2 | 0 | 2 |
| ui-notices.ftl | 73 | 72 | 0 | 0 | 1 |
| ui-panels.ftl | 242 | 240 | 1 | 1 | 0 |
| ui-panels2.ftl | 233 | 221 | 2 | 10 | 0 |
| ui-panels3.ftl | 66 | 64 | 2 | 0 | 0 |
| ui-shared.ftl | 3 | 2 | 0 | 1 | 0 |
| ui-values.ftl | 41 | 40 | 1 | 0 | 0 |
| RAZEM | 5060 | 4952 | 35 | 45 | 28 (skrót PL 10, błąd sensu 5, błąd odmiany 4, błąd terminu 2, DO DECYZJI 5, OTWARTE 2) |

Kontrola kompletności (P1): wiersze tsv przed i po tej rundzie: 5060 = 4698 kluczy locales/pl + 362 kluczy locales/en/data.ftl (liczby z 17-final-control-r2 §2, P1); r3 nie dodaje ani nie usuwa wierszy.

## 5. Bramki i testy

- Kod: brak zmian w kodzie i locales w tej rundzie. Pełne bramki kodu (typecheck, check, test:i18n, harness:i18n, harness:i18n:mutate, harness:newgame, node --test, repin ui2c/3b/3c/3d, cargo i18n, check-new-code-en) są zmierzone w 17-final-control-r2 §1 dla tego samego kodu (f60dcd7dd). Nie uruchamiano ich ponownie; nie utworzono `.target` ani nie instalowano node_modules.
- `git diff --check` (worktree, po zmianach): RC 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 772bb221`: 0 hit(s), 0 warning(s), RC 0.
- Kontrola struktury tsv: 5060 wierszy danych, każdy z 9 polami; 0 wierszy z etykietą „(brak…”; diff poza wierszami data.ftl i 15 wierszami ustalenia 2 nie zmienia nic.
- Żaden plik kodu ani bramki nie odwołuje się do `20-przeglad-r1.tsv` (`git grep -l 20-przeglad HEAD -- . ':!dyspozycje'`: 0 trafień), więc zmiana tsv nie wpływa na testy.

## 6. Procedura i granice

- Nie pushowano, nie tworzono PR, nie mergowano, nie uruchamiano natywnej aplikacji Tauri.
- Web czytany tylko przez `git show` / `git grep` przy 07d2fbd72; `gra/` nietknięte.
- Nie usunięto worktree tematu.
- Trailery commita: wg bieżących zasad atrybucji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`); zamiast linii `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Zmiana dotyczy tylko nazwy współautora.

## BLOKADY

Brak blokad technicznych. Do decyzji FC: korekta „Age” 16 → 4 (ustalenie 4) wymaga potwierdzenia, bo różni się od uwagi FC; pomiar podano wyżej.

## RUNDY

3/5. Poprzedni werdykt: FAIL (Final Control r2, ustalenia 1–4). Ustalenia 1–4 wykonane w tej rundzie.

## NASTĘPNY KROK

Evaluator r3 na commicie zawierającym ten raport: sprawdzić, że 362 PL pochodzi z katalogu (wybrane 20 kluczy z różnych prefiksów), wylosować 100 kluczy ocenionych „dobrze” i przeczytać je samodzielnie (próg: więcej niż 5 przeoczonych błędów sensu = FAIL), sprawdzić 14 + 1 przeklasyfikowanych wierszy i pięć wierszy DO DECYZJI. Potem Final Control r3.

DEPLOY/PUSH: NIE WYKONANO
