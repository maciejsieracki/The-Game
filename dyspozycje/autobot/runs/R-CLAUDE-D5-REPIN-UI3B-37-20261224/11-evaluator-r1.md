# 11-evaluator-r1 — R-CLAUDE-D5-REPIN-UI3B-37-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPIN-UI3B-37-20261224 (runda 1/5)
GOAL: repin-ui3b kończy się zielono na bazie, a każda pozostała różnica jest jawnie wpisana z przyczyną, więc nowa różnica od razu czerwieni wynik.
ZMIANY/COMMIT: oceniany commit 7204a1ffb3b30b490b15bba759cc957d43403e85 (claude-wip/d5-repin-ui3b). Diff względem bazy 372845a3b: 4 pliki, wszystkie w allowlist: `tools/dom-harness/run-repin-ui3b.mjs`, `tools/dom-harness/expected-repin-ui3b-diffs.json`, `runs/.../00-dispatch.md`, `runs/.../10-operator-r1.md`. Brak zmian w `src/`, `gra/`, Rust, locales. Ewaluator nie zmieniał kodu; mutacje cofnięto kopią pliku (`git status` czysty).
TESTY: patrz sekcja „Pomiar Evaluatora”.
BLOKADY: brak blokad technicznych. Do naprawy: ustalenia 1–3 (K1 i cel tematu), 4 (K6, wyjaśnienie). Do decyzji właściciela: pkt 6 (blokada `auto_build_enabled`).
RUNDY: 1/5
NASTĘPNY KROK: Operator r2 (ten sam ID, ta sama gałąź) naprawia pkt 1–4; potem Evaluator r2. Pkt 6 wymaga decyzji właściciela, nie blokuje naprawy 1–5.
DEPLOY/PUSH: NIE WYKONANO

## Pomiar Evaluatora (świeży worktree `eval-5-REPIN-UI3B-37-20261224-r1` na 7204a1ff, web = `git archive 9b019a7d8 gra/src gra/data`)

- `run-repin-ui3b.mjs` ×3 pod rząd: EXIT 0 we wszystkich trzech; każdy przebieg: `BAZA-ODSTEPSTW: zaobserwowano=37 dopasowano=37 nieoczekiwanych=0 nieaktualnych=0`, `scen=173 kroków=1049 zrzutów=22 PIX_różnych=6 asercji_pokrycia=55/55 błędów_strony=0 różnic=0`, `webVectorsSha256=08e0c960de6171b1f0c53bf2b148a557b82212fcfa1670958d535ff58fe95623` (zgodny z operatorem). Czas pierwszego przebiegu: real 2m28.7s, user 22.7s, sys 6.1s.
- `run-repin-ui2c.mjs` (web 9b019a7d8): EXIT 0, `różnic=0`, `webVectorsSha256=e8441162…` (zgodny z operatorem).
- `run-repin-ui3d.mjs` (web 9b019a7d8): EXIT 0, `asercji_pokrycia=40/40`, `różnic=0`.
- `npm run harness:newgame` (pin 86d510c66, automatycznie): EXIT 0, `oczekiwane=141 known_bug=6 nieoczekiwane=0 nieaktualne=0`.
- `npm run harness:i18n`: EXIT 0, `WYNIK: PASS`.
- `npm run check`, `typecheck`, `typecheck:harness`, `test:i18n`: EXIT 0. `node --test tools/dom-harness/*.test.mjs`: EXIT 0.
- `node tools/i18n/check-new-code-en.mjs --base 372845a3b…` (uruchomione z korzenia repo): EXIT 0, `new-code-en: 0 hit(s)`. `git diff --check`: EXIT 0.
- Mutacja koloru (`src/ui/newGameFlow.ts` l.1127, `.civ-newgame .arr` `color:var(--gold)` → `var(--bd-mid)`, `--kinds ng`): EXIT 1, 30 × `NIEOCZEKIWANA`. Plik przywrócony z kopii.
- Mutacja `src/ui/siegeMapPanel.ts` (kolor `.civ-smp-target-name`, `--kinds siege`): EXIT 1, 3 × `NIEOCZEKIWANA` (tylko zrzuty 1280×720). Plik przywrócony.
- Nie powtórzono mutacji tekstu i wymiaru (N2, N3, Z4); operator podał ich wyniki (K5 wymaga jednego tekstu, koloru i wymiaru).
- Nie odtworzono `run-repin-ui3c.mjs`: operator użył kompozytu weba `fc-r3-web86u3`, którego nie ma w tym worktree. Commit nie zmienia wejść tego harnessu (brak zmian `src/`, `gra/`; żaden plik ui3c nie importuje zmienionych plików), więc wynik nie jest zależny od tego commitu.

## Ustalenia

1. [important, K1] `tools/dom-harness/expected-repin-ui3b-diffs.json`, wpis `ng-k4-ziemia` część `#0` (id `ddd20be0…`, kategoria `ASYNC_QUERY_DEFAULT`), oraz `categories.ASYNC_QUERY_DEFAULT.desc` (ta sama baza). Przyczyna została wpisana jako (1) „zamierzone odstępstwo portu”, ale: (a) opis w tym samym wierszu przypisuje różnicę temu, że harness dostarcza zapytania synchronicznie, czyli błędowi harnessu (przyczyna 4), a nie zamierzonemu odstępstwu; (b) źródłowa kategoria w `tools/dom-harness/expected-newgame-diffs.json` mówi wprost „Do potwierdzenia w natywnym biegu (nie w harnessie)”, czyli przyczyna nieustalona. Wpis trafił na listę wyjątków, co narusza K1 („przyczyna nieustalona napisana wprost i nie wpisywana na listę wyjątków”). Dodatkowo opis w bazie ui3b pominął zastrzeżenie „Do potwierdzenia”. Oczekiwana poprawka: (i) usunąć wpis z bazy i ustalić przyczynę (np. harness dostarcza snapshot zapytań tak jak Rust, potem ponowny pomiar; albo wyprowadzić ze źródła Rust, która wartość jest poprawna, web 20 czy port 50), albo (ii) jeśli przyczyny nie da się ustalić w tym temacie, zapisać ją w raporcie jako „nieustaloną” i nie wpisywać na listę, a wynik zostawić czerwony; przywrócić w opisie kategorii zastrzeżenie „Do potwierdzenia w natywnym biegu”.

2. [important, cel tematu] `tools/dom-harness/expected-repin-ui3b-diffs.json`, `categories.RUST_START_STEP.desc` (skopiowany z newgame) twierdzi, że „harness klika go i porównuje parametry onStart”. W `tools/dom-harness/run-repin-ui3b.mjs` l.457 driver klika wyłącznie `.nav .nb.next`; przycisk „Utwórz grę w silniku” nigdy nie jest klikany po stronie portu, więc parametry `onStart` portu nie są porównywane (asercje `expect` l.422–432 sprawdzane są po stronie weba). Skutek: mutanty N1 (`autoBuildEnabled` odwrócone) i N4 (parametr usunięty) przeżywają (operator, uwaga 1), więc nowa różnica w parametrach startu nie czerwieni wyniku, wbrew GOAL. Oczekiwana poprawka: poprawić opis kategorii `RUST_START_STEP` na prawdziwe zachowanie i wpisać lukę jako jawny ograniczenie pokrycia w `purpose` bazy i w raporcie (rozumiem propozycję osobnego tematu). Domknięcie luki (kliknięcie startu po stronie portu) zmienia zestaw różnic i wymaga ponownej klasyfikacji 21 wpisów `RUST_START_STEP`, więc nie jest poprawką tego tematu.

3. [important, cel tematu / „bez wzorców obejmujących całe ekrany”] `tools/dom-harness/pix-text-divergence.mjs` (`PIX_TEXT_DIVERGENCE`: `siege-m7-g40-s0.08@360x640`, `siege-m0-g0-snull@360x640`, `siege-m0-g40-s0.08@360x640`) oraz `tools/dom-harness/run-repin-ui3b.mjs` l.733–737. `pixCountsAsDiff` zwraca „różnica” tylko wtedy, gdy PNG są identyczne, a zrzut liczony jest do `observed` tylko przy `pixCountsAsDiff === true`. Te trzy pary PNG nie są więc w 37, nie są w `BAZA-ODSTEPSTW` i nie są przypięte hashem: każda dalsza zmiana tych zrzutów 360×640, która nie doprowadzi ich do równości, zostaje przyjęta po cichu. Ewaluator nie wywołał tego na mutancie (w obu mutantach siege PNG 360×640 miały ten sam sha co w bazie), więc ustalenie opiera się na ścieżce kodu, nie na zaobserwowanej regresji. Oczekiwana poprawka: wpisać każdą z tych trzech par (sha web i sha port) jako wpis `PIX` w `expected-repin-ui3b-diffs.json` z kategorią np. `PIX_TEXT_DIVERGENCE` i opisem z `pix-text-divergence.mjs`, tak aby rzeczywiście zaobserwowane różnice wynosiły 40 i były dopasowane ściśle. Raport musi wtedy podać 40 (nie 37) i zaktualizować tabelę.

4. [nit, K6] `10-operator-r1.md`, sekcja „Testy i bramki”, uwaga o `run-repin-ui2c`. Nagłówek `tools/dom-harness/run-repin-ui2c.mjs` l.15 podaje 15 różnic dla pinu 9b019a7d8; Ewaluator zmierzył dziś 0 na tym samym pinie (EXIT 0, `różnic=0`). Raport wyjaśnia tylko zależność od pinu (0 dla 9b019a7d8, ok. 560 dla 86d510c66), a stwierdzenie, że „15” jest nieaktualne, nie ma dowodu. Oczekiwana poprawka: podać zmierzoną wartość i przyczynę zmiany z dowodem (np. wersja Chromium, z podaniem co sprawdzono), albo poprawić l.15 nagłówka; nie zostawiać tego bez wyjaśnienia (K6 „wyjaśnij, od czego to zależy”).

5. [note, nie wada] Decyzja właściciela (poza zakresem poprawek Operatora): `run-repin-ui3b.mjs` l.11–13 opisuje ustawienie „Automatyzacja budowy” jako mapowane na `NewGameParams.autoBuildEnabled`, a port blokuje je w UI (`src/ui/newGameFlow.ts` l.1811–1818, `unsupportedStartSetting`, klucz `auto_build_enabled`). Baza klasyfikuje tę blokadę jako `NOT_IMPLEMENTED_DISABLED` na podstawie bazy newgame (`NOT_IMPLEMENTED` w Rust `CreateSession`), co jest przyczyną (1) z istniejącym odniesieniem. Czy blokada jest zamierzona, rozstrzyga właściciel; jeśli nie, jest to przyczyna (2) i wymaga osobnego tematu. Ten raport nie ustawia DECISION_REQUIRED, bo ustalenia 1–4 są naprawialne w tym temacie.

6. [note] Ewaluator sprawdził, że mechanizm dopasowania jest ścisły: id to SHA-256 pełnej treści kroku (web i port) lub obu PNG, a wpis dopasowuje się po scenariuszu, rodzaju, części i id. Zmiana w porcie zmienia id i otwiera różnicę. Przepisanie porównania z liczenia na dopasowanie nie osłabia wyniku przy pustej bazie (`diffs += unexpected + stale` zastępuje wcześniejsze `diffs++`). Wady opisane w pkt 2 i 3 dotyczą zakresu, nie samego dopasowania.

## Zakres diffu (allowlista)

Tylko `src-tauri/frontend-v2/tools/**` i `runs/<ID>/`. Brak zmian `src/`, `gra/`, Rust, locales, workflow. Komentarze w nowym kodzie po angielsku (potwierdzone przez `check-new-code-en.mjs`).

## Kryteria końca (K1–K7) — stan

- K1: NIESPEŁNIONE (pkt 1; pkt 3 dotyczy kompletności tabeli). Suma 37 zgadza się z bazą, ale wpis ASYNC nie ma ustalonej przyczyny.
- K2: spełnione (brak przyczyny 2 w bazie; pkt 5 dotyczy decyzji).
- K3: spełnione co do formy (przyczyna 1 z odniesieniem do tematu w bazie newgame), z zastrzeżeniem pkt 1.
- K4: spełnione (3 przebiegi EXIT 0, ten sam wynik, 0 nieoczekiwanych, 0 nieaktualnych).
- K5: spełnione dla koloru (zmierzone przez Ewaluatora), tekstu i wymiaru (operator; nie powtórzono).
- K6: spełnione z zastrzeżeniem pkt 4; ui3c nie odtworzone (nie zależy od commitu).
- K7: poza oceną (NIE WYKONANO, nie jest powodem DECISION_REQUIRED).

## Co Operator ma naprawić w r2 (ten sam ID, ta sama gałąź)

1. Usunąć wpis `ng-k4-ziemia #0` z bazy albo ustalić jego przyczynę; przywrócić zastrzeżenie w opisie `ASYNC_QUERY_DEFAULT`.
2. Poprawić opis `RUST_START_STEP` i wpisać lukę startu jako ograniczenie pokrycia.
3. Przypiąć trzy pary PNG z `pix-text-divergence.mjs` jako wpisy PIX w bazie; zaktualizować liczby (40).
4. Wyjaśnić wartość 15 vs 0 dla `run-repin-ui2c` (albo poprawić nagłówek).
5. Przy ponownym pomiarze powtórzyć 3 przebiegi K4, bramki K6 i mutację koloru.

Usuń po bramkach wszystkie katalogi cargo target (w tej rundzie Ewaluator nie uruchamiał cargo).
