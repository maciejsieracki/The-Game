FINAL CONTROL r2, TEMAT R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224 (D2-67)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224
GOAL: przycisk „Miasta” na pasku mapy otwiera i zamyka listę miast gracza jak w web; wybór miasta otwiera jego panel.
ZMIANY/COMMIT: stan 8b99c7f02eb4bb8b5427594690e9e8aa03f73c71 (gałąź lokalna claude-wip/d2-lista-miast, niewypchnięta). Baza 582e412d8 (merge-base zgodny). Zakres 174 pliki: 17 własnych plików tematu (commity 44e6bf2397, 6938c5ff6f, 8b99c7f02e), wszystkie w allowliście dispatchu (z rozszerzeniem z dopisku rundy 2); 157 plików wnosi scalenie wip b85dac39c6 (poza allowlistą, zarzut 4). Drzewo główne bez zmian; worktree FC usunięty, .target i node_modules usunięte.
TESTY:
- node --test (81 plików testowych): 760 pass, 0 fail, 1 skipped, exit 0. Log: /tmp/claude-0/s/463370339795/scratchpad/log-fc-r2/node-test-all.log
- tsc --noEmit: exit 0. npm run check: exit 0. npm run harness:i18n: WYNIK PASS. npm run typecheck:harness: exit 0. npm run harness:i18n:mutate: 32 x CZERWONY, exit 0. harness:mapa-duza: exit 0. harness:newgame: exit 0. git diff --check (baza..HEAD): exit 0.
- node tools/i18n/check-new-code-en.mjs --base 582e412d8 --head HEAD: 0 trafień blokujących, 3 ostrzeżenia, exit 0.
- check-frontend-ci-paths.mjs bez argumentów: exit 2 (usage; tryb CI wymaga logu probe). Testy tego skryptu w node --test: zielone.
- bramki-przed-push.mjs --base 582e412d8 (szybkie): ZIELONE 13 (bramki-testy, git-diff-check, i18n-kod-en, i18n-kod-en-testy, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy); NIE SPRAWDZONO 2 (actionlint, apt-install-test/shellcheck: narzędzia nieobecne w kontenerze); WYNIK NIEPELNY, exit 2. Log: .../log-fc-r2/bramki-quick.log. Tryb --pelne nie uruchomiony.
- Mutacje (plik src/main.cityList.test.mjs, baza 13 testów zielona; każda cofnięta i potwierdzona cmp):
  A cameraFocusPanels.ts:436 hideLists zamiast closeSelectionLists (Spacja): not ok 13 (CZERWONY).
  B main.ts:745 bez cityList.drop() (nowa gra): not ok 11 (CZERWONY).
  C cameraFocusPanels.ts:474 onOpenCities bez akcji: 12 z 13 not ok (CZERWONY).
  D cityListMount.ts:61 bez filtra viewerId: not ok 3, 7, 11, 12 (CZERWONY).
  E main.ts:315 bez focusPanels.hideLists() (openCity): 13/13 zielone (EKWIWALENT, zarzut 2a).
  F cameraFocusPanels.ts:402 bez warunku !isCityPanelOpen(): 13/13 zielone (EKWIWALENT, zarzut 2b).
  G main.ts:420 bez cityList.refresh() (zmiana stanu): not ok 10 (CZERWONY).
  H main.ts:526 bez cityList.drop() (wczytanie): not ok 7 (CZERWONY).
  I main.ts:671 bez cityList.drop() (ekran błędu): not ok 8 (CZERWONY).
  J main.ts:646 bez cityList.refresh() (po presentSession, tura N): not ok 6 (CZERWONY).
  K main.ts:468 bez cityList.redraw() (język): not ok 12 (CZERWONY).
  Logi: .../log-fc-r2/mut-{A..K}.log

KRYTERIA KOŃCA (K1): pomiar na 8b99c7f02e
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela web (plik:linia) -> port -> status dla każdego otwarcia, zamknięcia, odświeżenia i pola | tabela-lista-miast.md w 6938c5ff6f; wiersze A1-A17, B1-B16, C, D. Sprawdzenie odnośników z pinu (git show 07d2fbd72) i portu: błędne B2-B10 (przesunięcie o 9-12 linii, zob. finding 1), błędne A1 (:465 zamiast :474), A3, A6, A11. Poprawne: A7 (:327, :329), A12 (:319, :436, :506). | NIESPEŁNIONE w części odnośników (kompletność spełniona) |
| 2. Klik „Miasta”: otwiera, drugi klik zamyka, podświetlenie; Spacja i inne listy jak w web | node --test: testy 2, 4, 9, 13 zielone; mutant A czerwony; web: selectPlayerUnit (main.ts:7233-7275) nie zamyka listy miast, cykl Spacji (main.ts:7308-7322) też nie | SPEŁNIONE |
| 3. Tylko miasta gracza, kolejność i wartości silnika, pole bez źródła nieobecne, front nie liczy reguł | test 3 zielony; cityListMount.ts:60-61 filtr viewerId; :71 i :73 pola warunkowe (brak progress, cost, queueEmpty, manualTryb); :64-65 garnizon liczony z flag DTO (in_garnizon), uzasadnienie w tabeli sekcja C, dopuszczone w dopisku pkt 3 | SPEŁNIONE (garnizon z uzasadnieniem) |
| 4. Klik miasta zamyka listę armii, panel przez cityPanelHost, dalej jak w web | test 5 zielony (lista zamknięta, panel Ostia odczytany); cityListMount.ts:155-158; main.ts:310-316; mutant E zielony: wywołanie hideLists w openCity nie ma obserwowalnego skutku (zarzut 2a) | SPEŁNIONE w zachowaniu; wywołanie zamykające armię bez skutku obserwowalnego (wyjątek, zob. niżej) |
| 5. Odświeżenie po turze i zmianie stanu, język, nowa gra, wczytanie, ekran błędu | mutanty G, J, K, H, I, B: czerwone (testy 10, 6, 12, 7, 8, 11) | SPEŁNIONE |
| 6. Test przez prawdziwy main.ts: klik w przycisk, lista, klik miasta, panel; co najmniej 2 miasta gracza i 1 obce; czerwieni po usunięciu onOpenCities i filtra właściciela | CITIES: Rzym i Ostia (gracz 1), Ateny (gracz 2), test 5 przez prawdziwy przycisk; mutant C: 12 z 13 czerwonych; mutant D: 4 czerwone | SPEŁNIONE (literalnie); M6 (E) i M13 (F) to osobne mutanty zarzutów 2a i 2b |
| 7. Porównanie w Chromium obok web z pinu: położenie, rozmiar, DOM | porownanie-miasta-wynik.txt: 1280x800 i 1920x1080, 44 z 44 elementów, brak różnic, page errors []; zakres jak w dopisku (panel z pinu, wpisy zbudowane w skrypcie, pinowy main.ts nie uruchomiony). Skryptu nie odtwarzałem. | SPEŁNIONE w zadeklarowanym zakresie (wynik z artefaktu) |
| 8. Nieaktualne wyjątki i18n usunięte; żaden test nie usunięty ani osłabiony; bramki zielone | harness:i18n PASS; harness:i18n:mutate 32 CZERWONE; testy istniejące zmienione tylko w oczekiwanej liście przycisków (main.cameraFocus.test.mjs, main.diploList.test.mjs: dodano 'cities'); test 11 przepisany na mocniejszy; bramki frontu zielone; bramki-przed-push szybkie: NIEPELNE (2 narzędzia nieobecne) | CZĘŚCIOWO (bramki frontu tak; bramki-przed-push kod 2; wpływ wip, zob. zarzut 4) |
| R2-1. Skrypt porównania w runie, dwa rozmiary, te same dane, wynik i zrzuty, różnice w tabeli | zrzut-chromium-miasta.mjs, porownanie-miasta-wynik.txt, 4 pliki PNG w katalogu runu | SPEŁNIONE |
| R2-2. Testy: wczytanie, ekran błędu, tura, zamknięcie armii przy wyborze miasta; każdy czerwieni po usunięciu swojego wywołania | wczytanie, ekran błędu, tura: tak (H, I, J/G); zamknięcie armii (main.ts:315, mutant E): zielone | NIESPEŁNIONE literalnie; wyjątek ekwiwalentny udokumentowany (tabela U1, komentarz w teście 5) |
| R2-3. Tabela w commicie; braki DTO dla D3; filtr garnizonu | tabela w 6938c5ff6f, sekcje C i D (cztery kandydaty DTO) | SPEŁNIONE (odnośniki błędne, zob. kryterium 1) |
| R2-4. Stopka `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu | 6938c5ff6f: zgodna. 8b99c7f02e: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` | NIESPEŁNIONE dla HEAD (zarzut 8) |

KRYTERIA NIEMOŻLIWE DO ZMIERZENIA W TYM PRZEBIEGU (z powodem):
- Natywna aplikacja Tauri: poza zakresem dispatchu (NIE_ZMIERZONO).
- bramki-przed-push --pelne (engine-clippy, engine-testy, client-clippy, src-tauri-clippy, i18n-testy, bridge-contract-cjs, kroki CI-only): nie uruchomione; wymagałyby długiej pracy na współdzielonym cargo.lock, a decyzja zależy od zarzutu 4.
- actionlint i shellcheck: nieobecne w kontenerze (which zwraca pusto).
- check-frontend-ci-paths --dynamic: wymaga logu probe z CI.
- Chromium: wynik odczytany z artefaktu, skrypt nie odtwarzany.

ZARZUTY (rozstrzygnięcie):
1. NAPRAW (wykonane w 8b99c7f02e). cameraFocusPanels.ts:319-323 closeSelectionLists bez lista miast; cycleUnit :436 i selectUnitIf :506 go używają; hideLists zostaje dla zamknięć z mapy i panelu. Mutant A (hideLists w :436) czerwieni test 13. Potwierdzone.
2a. ODDAL (wyjątek zaakceptowany przez FC). Fakt potwierdzony: wywołanie hideLists w openCity (main.ts:315) przeżywa. Powód: wiersz listy wykonuje hud.hide() przed deps.openCity (cityListMount.ts:156-157), a armie, dyplomacja i miasta nie są otwarte razem: armies.show tylko w cameraFocusPanels.ts:363 (toggleArmyList, zamyka miasta w :355), diploList.open w :388, cityList.open w :413; wszystkie w jednej kolejce enqueue (cameraFocusPanels.ts:268-275). Wywołanie zostaje jako parytet z web (onSelectCity hideArmyListHud, main.ts:26536; openCityPanelForPlayer dismissMapOverlayModes, main.ts:7195-7200). Uwaga: literalny warunek R2-2 („każdy czerwienieje”) nie jest spełniony; orkiestrator może to odnotować jako wyjątek albo zlecić usunięcie wywołania (bez zmiany zachowania).
2b. ODDAL (przyjęte). Warunek !isCityPanelOpen (cameraFocusPanels.ts:402) jest nieosiągalny medalionem: otwarcie panelu (cityPanelMount.ts:290-294) wywołuje hideLists i setHidden(true); applyHidden (cameraFocusPanels.ts:325-328) ustawia display none na pasku; toggleCityList otwiera listę tylko gdy !hidden (:413). Mutant F zielony zgodnie z tym. Nie sprawdzałem testu main.cityPanel.test.mjs cytowanego w odpowiedzi.
3. NAPRAW (wykonane w 8b99c7f02e). afterEach zamyka listę po każdym teście (main.cityList.test.mjs:180-186); test 11 zawiera precondition i odczyt wierszy po nowej grze; mutant B (main.ts:745) czerwieni test 11 w pliku. Test 3 nie zależy od testu 2. Drobna różnica tekstu odpowiedzi: M5 daje „not ok 11”, nie „12”.
4. DO DECYZJI CZŁOWIEKA (fakty, nie poprawka Obrony). Zakres: 174 pliki (nie 176), 17 własnych w allowliście, 157 ze scalenia b85dac39c6. Scalone pliki Rust: src-tauri/src/gpu3d/*.rs, rust-port/engine (Cargo.toml, testy p6_d4, suites README), locales/{pl,en}/*.ftl, tools/bramki-przed-push.* i .github/workflows/frontend-v2.yml. Usunięcia w testach wip: i18n-cudzyslowy.test.mjs (-5), bramki-przed-push.test.mjs (-4), i18n-ticket-number.test.mjs (-3), verify-repin-r4-exclusions.test.mjs (-1), verify-repin-ui3-copies.test.mjs (-2). Dispatch twierdzi, że bramki Rust nie dotyczą; to jest nieprawdziwe dla scalonej treści. Wybór: (a) zaakceptować scalenie i uruchomić --pelne oraz CI dla treści Rust, albo (b) zintegrować bez scalenia wip.
5. NAPRAW (wykonane). Tabela E podaje zakres porównania wprost; B6-B8 i B16 oznaczone NIE PORÓWNANO; niezmierzone twierdzenia usunięte. Uwaga: B13 i B14 („Chromium: zgodne”) nie zweryfikowałem, czy ich teksty są w 44 porównanych elementach.
6. NAPRAW częściowo (wykonane: A7 i A12). Pozostałe błędne odnośniki: patrz finding 1 w polu findings (A1, A3, A6, A11, B2-B10). Wymaga rundy Obrony.
7. ODDAL (nit). check-new-code-en: 0 trafień, 3 ostrzeżenia w main.cityList.test.mjs:201 i :342 oraz main.diploList.test.mjs:197 (checker nie honoruje i18n-allow dla ostrzeżeń). Dodano 3 wpisy w tools/i18n/kod-en-dopuszczenia.tsv; nie blokuje, exit 0.
8. DO DECYZJI CZŁOWIEKA. 8b99c7f02e ma stopkę Haiku 5.5 (zgodnie z przypomnieniem systemowym), dispatch r2 pkt 4 wymaga stopki bez nazwy modelu. Commit niewypchnięty; poprawka tylko wiadomości commita, bez zmiany kodu.

PODSUMOWANIE ZMIAN OD RUNDY 1: kod poprawiony zgodnie z zarzutami 1, 3 (zweryfikowane mutacjami). Pozostają: błędne odnośniki w tabeli (wymaga obrony), decyzja o scaleniu wip (zarzut 4) i stopka commita (zarzut 8).

RUNDY: 2/5 (Final Control r2). Ostatni werdykt Obrony: runda 2. Decyzja wymagana: zarzut 4 i zarzut 8 (właściciel/orkiestrator).

NASTĘPNY KROK: runda Obrony 3: poprawić odnośniki A1, A3, A6, A11, B2-B10 w tabela-lista-miast.md (commit), następnie ponowny pomiar odnośników. Równolegle decyzja orkiestratora: zarzut 4 (wariant a albo b) i zarzut 8 (poprawka wiadomości commita). Po naprawie: FC r3 tylko na zmienionych elementach.

DEPLOY/PUSH: NIE WYKONANO
