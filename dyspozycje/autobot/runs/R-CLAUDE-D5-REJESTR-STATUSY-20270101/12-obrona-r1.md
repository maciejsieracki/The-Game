# 12-obrona-r1 — R-CLAUDE-D5-REJESTR-STATUSY-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REJESTR-STATUSY-20270101 (poz. 234 sekcji D5 w `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`)
GOAL: odpowiedzieć na zarzuty 1–6 Evaluatora R1 i poprawić raport Operatora tak, aby każda pozycja D5 miała status w rejestrze, dowód (SHA gałęzi -fc lub SHA commita, wynik ancestry względem wip) i werdykt; rejestru nie zmieniać.
ZMIANY/COMMIT: allowlista = katalog runu. Zmienione: `dyspozycje/autobot/runs/R-CLAUDE-D5-REJESTR-STATUSY-20270101/12-obrona-r1.md` (nowy), `.../10-operator-r1.md` (poprawka zarzutów 4 i 5 w miejscach wskazanych niżej; baner przy tabeli historycznej). `gra/`, rejestr i inne pliki bez zmian. Commit: SHA w polu `commit` wyniku.
TESTY: `git diff --check` na zakresie commita: wynik w sekcji „Bramki”. Kod nie zmieniany, cargo nie uruchamiano, CARGO_TARGET_DIR nie tworzono.
BLOKADY: brak blokad technicznych. Jedna zmiana stanu odniesienia: wip przesunął się z `6ff112c652` (tip użyty przez Operatora) na `27649e3a0f` (fetch w tej rundzie). `6ff112c652` jest przodkiem `27649e3a0f`; dla wszystkich 241 pozycji wynik ancestry wobec starego i nowego tipu jest identyczny (sprawdzone). Poniższa tabela podaje wyniki wobec `27649e3a0f`.
RUNDY: 1/10 (runda obrony R1; zarzuty 1–6 Evaluatora R1)
NASTĘPNY KROK: Evaluator R2 (weryfikacja odpowiedzi i tabeli), potem Final Control. Zmiany w rejestrze wykonuje sesja D5 po integracji tego raportu.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora R1

Metoda: każdy SHA i każda gałąź sprawdzone `git cat-file -t`, `git rev-parse` i `git merge-base --is-ancestor <sha> origin/rust-port-wip/civ3-claude-20261220` (tip `27649e3a0f`). Wynik dla 241 pozycji zapisany w tabeli niżej. Skrypt i wyniki surowe: `/tmp/claude-0/s/978716030049/scratchpad/d5/parse.py`, `/tmp/claude-0/s/978716030049/scratchpad/d5/entries.json`.

1. PRZYJMUJĘ — zarzut trafny. Pozycje 237, 238, 239, 243, 244, 245 w rejestrze (`ZADANIA-DZIALOW.md`, wiersze 603–611 w kopii rejestru, sekcja D5 = wiersze 371–615 kopii) mają gałęzie: `d5-mpcz-fc@935846dad3`, `d5-tmpd-fc@65d50be110`, `d5-rfct-fc@473490a3e9`, `d5-jdlp-fc@e4c5cfdb2b`, `d5-k8hd-fc@1a61904577`, `d5-clbn-fc@a3b242748e`. Wszystkie sześć: NIE na wip (`git merge-base --is-ancestor` zwraca 1 względem `27649e3a0f` i `6ff112c652`). Poprawka: w tabeli niżej dowód „NIE na wip (SHA)”, werdykt „DO POTWIERDZENIA”, propozycja „✅ PO FC (nie na wip)”. Wiersz Operatora „bez gałęzi / zgodne” był błędny.

2. PRZYJMUJĘ — zarzut trafny dla wierszy 1, 20, 29, 30, 37, 44 i 45 (rejestr cytuje SHA, ich nie podałem w tabeli): poz. 1 `3ff2efc16` (merge, NA WIP), poz. 20 `b438b840b` (NA WIP), poz. 29 `aac032524` (NA WIP), poz. 30 `486803194` (commit „D5-21 WF-SCIEZKI-2”, NA WIP), poz. 37 `aac032524` (NA WIP), poz. 44 `aac032524` (NA WIP), poz. 45 `f596948ec` i `c621cd825` (oba NA WIP). Poprawka: SHA i wynik ancestry wpisane w kolumnie Dowód.
   Zastrzeżenie do premis zarzutu: w pozycji 86 rejestr NIE cytuje SHA (tekst: „✅ POMIAR ZROBIONY 2026-12-30, orkiestrator wybrał V1 → poz. 103”). Dowodem dla 86 jest odniesienie do poz. 103, której merge `be769948c` jest NA WIP (`git merge-base --is-ancestor` = 0). Poz. 86 ma w tabeli ten dowód. Werdykt „zgodne (odniesienie)” zostaje.

3. PRZYJMUJĘ — zarzut trafny wg K1. Pozycje 6, 15, 57 nie mają w treści SHA ani gałęzi -fc (6 i 15 podają numery przebiegów CI, np. `51506697501`, bez ich weryfikacji w tej rundzie; 57 opisuje zatwierdzenie karty i próby skryptu). Werdykt zmieniony na „niesprawdzone”. Dodatkowo, tym samym kryterium, zmieniam werdykt „zgodne” na „zgodne (odniesienie)” dla 31 i 39, które odsyłają do pozycji na wip (31 → poz. 17, `d5-fmt-clippy-fc@34b0eb79fb` NA WIP; 39 → poz. 49, `d5-renderer-silnik-fc@f78959718b` NA WIP). To rozszerzenie zarzutu 3 na dwa wiersze, których Evaluator nie wymienił — wskazuję je jawnie.

4. PRZYJMUJĘ — zarzut trafny. Liczby poprawione w `10-operator-r1.md` (§Pomiar PRZED i PO, wiersze 18–25 tamtego pliku). Zasada: pierwszy znacznik statusu w treści pozycji. Wynik skryptu (ten sam co w zarzucie):
   - PRZED: ✅ 211, ▶ 4, ⏸ 2, ⏳ 1, bez znacznika 23 (w tym 234), suma 241.
   - PO (proponowane): ✅ 213 (+103, +186), ▶ 3 (−186), ⏸ 2, ⏳ 0, bez znacznika 23, suma 241.
   - Pozycja 88 ma „✅” przed „⏸” → ✅ (proponowane „✅ ETAP 1 (SPIS) / ⏸ ETAP 2” nie zmienia znacznika głównego).
   - Pozycja 103 ma „⏳” przed „✅” → ⏳ PRZED; PO → ✅.
   - Pozycja 234 nie ma znacznika → bez znacznika (w PRZED Operator liczył ją jako ▶).

5. PRZYJMUJĘ — zarzut trafny (nit). W `10-operator-r1.md` (§Podsumowanie rozjazdów, pkt 3) usunięto „poz. 167” i wpisano: commit `bc75adce64` („CI: push na rust-port-wip/claude-* bez pełnego CI, workflow_dispatch wszędzie”) NA WIP, dotyczy wiersza 186. Wiersz 167 (CI-ARTEFAKTY-LOGI) nie jest powiązany z tym commitem.

6. PRZYJMUJĘ — zarzut trafny (nit). Kolumna Dowód w tabeli niżej podaje dla każdego wiersza z gałęzią -fc: nazwę gałęzi, 10-znakowy SHA tipu i wynik ancestry. Legenda „-fc na wip” bez SHA została zastąpiona.

Uzupełnienia wykryte przy naprawie (poza zarzutami):
- Pozycja 221 (BRAMKI-POLACZENIE): gałęzie `d5-bdsm-fc@a6fa323598` i `d5-bsr-fc@21d2edbcf6` są NA WIP. Warunek „po integracji bdsm-fc i bsr-fc” jest spełniony; status pozostaje „brak” (niepodjęte), bo nie ma dowodu uruchomienia bramek na wip.
- Pozycje 213 i 226 zawierają w nazwie etykietę pinu `EDB8FB56`, a nie SHA commita. Skrypt złapał `edb8fb56` jako commit (nie na wip); to fałszywy trop, nie dowód. Werdykty bez zmiany.
- Pozycja 146 w rejestrze ma dopisek „(dopisane 2026-12-31, orkiestrator)” i odsyła do 157 (NA WIP); werdykt „niepodjęte”, bez zmiany.

## Pozycje do potwierdzenia przez sesję D5 (DO POTWIERDZENIA / niesprawdzone)

- DO POTWIERDZENIA, gałąź -fc NIE na wip: 14, 147, 156, 224, 237, 238, 239, 243, 244, 245.
- niesprawdzone (brak SHA/gałęzi w treści): 6, 15, 57.
- Poz. 88: ✅ dotyczy etapu 1; etap 2 (widoczność, `d5-widocznosc-fc@30dc2cb779` NIE na wip) ma ⏸.
- Poz. 186: ✅ ZROBIONE proponowane na podstawie runu na wip i commita `bc75adce64` (NA WIP); do potwierdzenia przez D5, bo treść mówi „zmiana wyzwalaczy tylko po decyzji”.

## Tabela pozycji D5 (K1, poprawiona)

Konwencja: „d5-X-fc” = gałąź `origin/rust-port-wip/claude-d5-X-fc`; tip = pierwsze 10 znaków SHA; „NA WIP” = tip jest przodkiem `27649e3a0f`; „NIE” = nie jest. „SHA” = commit cytowany w treści pozycji (też sprawdzony wynikiem ancestry). „ROZJAZD” = status „✅ GOTOWE DO INTEGRACJI” przy gałęzi NA WIP (34 pozycje, propozycja „✅ NA WIP”).

| ID | Nazwa | Rejestr | Dowód | Werdykt | Propozycja |
|---|---|---|---|---|---|
| 1 | CI-ODCZYT-STAN | ✅ | SHA 3ff2efc16 NA WIP | zgodne | — |
| 1a | WF-SCIEZKI | ✅ | d5-wf-sciezki-fc@598793b7dd NA WIP | zgodne | — |
| 2 | CI-TESTY-WOLNE | ✅ | d5-ci-testy-wolne-fc@b359c6c73f NA WIP | zgodne | — |
| 3 | ENV-VULKAN | ✅ | d5-env-vulkan-fc@b968db9db5 NA WIP | zgodne | — |
| 4 | CI-BRIDGE-CONTRACT-B | ✅ | d5-ci-bridge-contract-b-fc@5e6950b633 NA WIP | zgodne | — |
| 5 | CI-CACHE-CARGO | ✅ | d5-ci-cache-fc@56bfd95644 NA WIP; SHA 56bfd9564 NA WIP | zgodne | — |
| 6 | CI-DYSK-STRAZNIK | ✅ | brak SHA/gałęzi w treści (run 51506697501 niezweryfikowany) | niesprawdzone | bez zmiany rejestru; dowód do dopisania |
| 7 | ENV-SKRYPT-WERYFIKACJA | ✅ | d5-env-skrypt-fc@1865b20b5d NA WIP | zgodne | — |
| 8 | HARNESS-DYSK | ✅ | d5-harness-dysk-fc@579913bec2 NA WIP | zgodne | — |
| 9 | I18N-TEST-PL-EN | ✅ | d5-i18n-test-pl-en-fc@419b5ced3c NA WIP | zgodne | — |
| 10 | I18N-MANIFEST-2 | ✅ | d5-i18n-manifest-2-fc@0576b393d0 NA WIP | zgodne | — |
| 11 | KOD-EN-REGULA | ✅ | d5-kod-en-regula-fc@22332c1887 NA WIP | zgodne | — |
| 12 | I18N-TEKSTY-UI-B | ✅ | d5-teksty-ui-b-fc@e3c7620658 NA WIP | zgodne | — |
| 13 | I18N-EN-PRZEGLAD | ✅ | d5-i18n-en-przeglad-fc@a43552883b NA WIP | zgodne | — |
| 14 | CI-WINDOWS-ODCZYT | ✅ | d5-ci-windows-odczyt-fc@32bfa45006 NIE | DO POTWIERDZENIA | ✅ FC (nie na wip) — DO POTWIERDZENIA |
| 15 | CI-RENDERER-CZAS | ✅ | brak SHA/gałęzi w treści (wynik z 8 przebiegów, bez SHA) | niesprawdzone | bez zmiany rejestru; dowód do dopisania |
| 16 | ACTIONLINT-WSZYSTKIE | ✅ | d5-actionlint-fc@c0d09d49c5 NA WIP | zgodne | — |
| 17 | FMT-CLIPPY-WSZYSTKIE | ✅ | d5-fmt-clippy-fc@34b0eb79fb NA WIP | zgodne | — |
| 18 | CARGO-LOCK-SPOJNOSC | ✅ | d5-cargo-lock-fc@3e55584eed NA WIP | zgodne | — |
| 19 | HARNESS-NEWGAME-CI | ✅ | d5-harness-newgame-ci-fc@3dadf85a6a NA WIP | zgodne | — |
| 20 | RAPORT-CI-ZBIORCZY | ✅ | SHA b438b840b NA WIP | zgodne | — |
| 21 | WF-SCIEZKI-2 | ✅ | d5-wf-sciezki-2-fc@9f58949fd0 NA WIP; SHA 9f58949fd0 NA WIP | zgodne | — |
| 22 | I18N-HARNESS-CI | ✅ | d5-i18n-harness-ci-fc@4abbedc5a5 NA WIP | zgodne | — |
| 23 | I18N-ODSWIEZANIE-WIDOKOW | ✅ | d5-odswiezanie-fc@88c939a71c NA WIP | zgodne | — |
| 24 | TESTY-ENGINE-BINARKI | ✅ | d5-testy-engine-binarki-fc@21a13e1bf1 NIE; wynik SHA 30b9e64df NA WIP | zgodne (pomiar; wynik na wip) | — |
| 25 | I18N-ODMIANA-PL | ✅ | d5-odmiana-pl-fc@0bc1f376bb NA WIP | zgodne | — |
| 26 | I18N-EN-GB | ✅ | d5-en-gb-fc@772bb22177 NA WIP | zgodne | — |
| 27 | I18N-NUMER-ZGLOSZENIA | ✅ | d5-numer-zgl-fc@2dfd846dc8 NA WIP | zgodne | — |
| 28 | I18N-PARITY-CI | ✅ | d5-parity-ci-fc@82dfd949d5 NA WIP | zgodne | — |
| 29 | I18N-CUDZYSLOWY-SRC | ✅ | SHA aac032524 NA WIP | zgodne | — |
| 30 | WF-RAPORT-TRESC | ✅ | SHA 486803194 NA WIP | zgodne | — |
| 31 | FMT-CLIENT-TESTY | ✅ | odniesienie do poz. 17 (NA WIP) | zgodne (odniesienie) | — |
| 32 | CARGO-LOCK-UJEDNOLICENIE | ✅ | d5-lock-ujed-fc@c7c67df21f NA WIP | zgodne | — |
| 33 | I18N-PIN-RESZTA | ✅ | d5-pin-reszta-fc@aff69b6b9e NA WIP | zgodne | — |
| 34 | GEN-STATUS-PORT | brak | brak gałęzi; przeniesiona do D2-33 | niepodjęte | — |
| 35 | CI-GPU3D-E2E | ✅ | d5-ci-gpu3d-e2e-fc@8fd08151b5 NA WIP | zgodne | — |
| 36 | HARNESS-GPU3D-PUNKT4 | ✅ | d5-gpu3d-punkt4-fc@db656ab023 NA WIP | zgodne | — |
| 37 | MSRV-DEKLARACJA | ✅ | SHA aac032524 NA WIP | zgodne | — |
| 38 | BRIDGE-CONTRACT-CJS | ✅ | d5-bridge-cjs-fc@ad57d015e9 NA WIP | zgodne | — |
| 39 | RENDERER-WYZWALACZ-ENGINE | ✅ | odniesienie do poz. 49 (NA WIP) | zgodne (odniesienie) | — |
| 40 | I18N-ODMIANA-RESZTA | ✅ | d5-odmiana-reszta-fc@b3b09f118f NA WIP | zgodne | — |
| 41 | I18N-TEKSTY-TECHNICZNE | ✅ | d5-teksty-tech-fc@8bc9d8c9b7 NA WIP | zgodne | — |
| 42 | HARNESS-NEWGAME-STABILNOSC | ✅ | d5-newgame-stab-fc@d7a57fd699 NA WIP | zgodne | — |
| 43 | I18N-TEKSTY-SILNIK | ✅ | d5-teksty-silnik-fc@ccc7fe6bcd NA WIP | zgodne | — |
| 44 | I18N-NAZWY-Z-KODU | ✅ | SHA aac032524 NA WIP | zgodne | — |
| 45 | CI-ODCZYT-PACZKI | ✅ | SHA f596948ec NA WIP; c621cd825 NA WIP | zgodne | — |
| 46 | I18N-EN-PRZEGLAD-2 | ✅ | d5-en-przeglad-2-fc@55c31fa80d NA WIP | zgodne | — |
| 47 | HARNESS-KARTA-JEDNOSTKI | ⏸ | brak gałęzi | zgodne (⏸ czeka na montaż karty) | — |
| 48 | KREATOR-PO-BLEDZIE | ✅ | d5-kreator-blad-fc@a9e920d05f NA WIP | zgodne | — |
| 49 | CI-RENDERER-SCIEZKI-SILNIK | ✅ | d5-renderer-silnik-fc@f78959718b NA WIP | zgodne | — |
| 50 | BRAMKI-PRZED-PUSH | ✅ | d5-bramki-push-fc@847785fa1e NA WIP | zgodne | — |
| 51 | TESTY-GRUPY-STABILNE | ✅ | d5-grupy-stabilne-fc@8cad745f9b NA WIP | ROZJAZD | ✅ NA WIP |
| 52 | CI-PLAYWRIGHT-SERWER | ✅ | d5-playwright-serwer-fc@a8924158bc NA WIP | zgodne | — |
| 53 | CI-PINY-LISTA | ✅ | d5-piny-lista-fc@34beb536ef NA WIP | zgodne | — |
| 54 | REPIN-UI3B-37 | ✅ | d5-repin-ui3b-fc@556a78144e NA WIP | zgodne | — |
| 55 | HARNESS-REPIN-CI | ✅ | d5-repin-ci-fc@dd3d05caa9 NA WIP | ROZJAZD | ✅ NA WIP |
| 56 | HARNESS-RUST-PATH-CI | ✅ | d5-rust-path-ci-fc@ed4a9ce442 NA WIP | zgodne | — |
| 57 | ENV-RUST-WERSJA | ✅ | brak SHA/gałęzi w treści | niesprawdzone | bez zmiany rejestru; dowód do dopisania |
| 58 | CI-WERSJA-RUST-PRZYPIETA | ✅ | d5-rust-przypiety-fc@0f7ca556cf NA WIP | zgodne | — |
| 59 | CLIPPY-CHUNKS | ✅ | d5-chunks-fc@2a64399bc3 NA WIP | zgodne | — |
| 60 | MSRV-TESTY-SILNIKA | ✅ | d5-msrv-testy-fc@7bd17fcef5 NA WIP | zgodne | — |
| 61 | KOD-EN-BLOKADA | ✅ | d5-kod-en-blokada-fc@f404f87f53 NA WIP | zgodne | — |
| 62 | I18N-NAWIASY-SRC | ✅ | d5-nawiasy-src-fc@7ad1707bbe NA WIP | zgodne | — |
| 63 | I18N-KLUCZE-NIEUZYWANE | ✅ | d5-klucze-nieuzywane-fc@524704e9f2 NIE | zgodne (pomiar bez integracji kodu) | — |
| 64 | I18N-DLUGOSC-TEKSTU | ✅ | d5-dlugosc-tekstu-fc@cb0da7a0ad NIE | zgodne (pomiar bez zmian w grze) | — |
| 65 | I18N-LINIE-WEB-186 | ✅ | d5-linie-web-fc@1003aa916e NA WIP | zgodne | — |
| 66 | I18N-PANELE-MONTAZ | ✅ | d5-panel-miasta-fc@fea6bcb865 NA WIP | ROZJAZD | ✅ NA WIP |
| 67 | I18N-CITY-ATTACK-LOCALES | ✅ | d5-city-attack-locales-fc@751a7565cc NA WIP | zgodne | — |
| 68 | I18N-LISTA-ARMII | ✅ | d5-lista-armii-fc@392f85c5a4 NA WIP | zgodne | — |
| 69 | CI-FRONTEND-SCIEZKI | ✅ | d5-frontend-sciezki-fc@04e635fda5 NA WIP | zgodne | — |
| 70 | BRAMKI-FRONTEND-I18N | ✅ | d5-bramki-frontend-fc@0e5c01ce76 NA WIP | zgodne | — |
| 71 | BRAMKI-KOD-EN-LOKALNIE | ✅ | d5-kod-en-lokalnie-fc@2e05c6a124 NA WIP | zgodne | — |
| 72 | CI-TESTY-CLIENT-VIEWMODEL | ✅ | d5-testy-client-vm-fc@88644bb27a NA WIP | zgodne | — |
| 73 | CI-GPU3D-CZAS | ✅ | d5-gpu3d-czas-fc@9acda14d32 NA WIP | zgodne | — |
| 74 | CI-GPU3D-NAJWOLNIEJSZE | ✅ | d5-gpu3d-wolne-fc@a0912113f7 NA WIP | zgodne | — |
| 75 | CI-RENDERER-TESTY-PO-CLIPPY | ✅ | d5-testy-po-clippy-fc@4f636063b6 NA WIP | zgodne | — |
| 76 | WEB-COMPARE-LISTA-HIGH | ✅ | d5-lista-high-fc@bb0db3cbdd NA WIP | zgodne | — |
| 77 | WEB-COMPARE-PODSUMOWANIE | ✅ | d5-podsumowanie-fc@ac536f8498 NA WIP | zgodne | — |
| 78 | WEB-COMPARE-TREND | ✅ | SHA d52318cd7 NA WIP | zgodne | — |
| 79 | WEB-COMPARE-CHECKOUT | ✅ | d5-wc-checkout-fc@c30a582053 NA WIP | zgodne | — |
| 80 | BRAMKI-WEB-COMPARE-LOKALNIE | ✅ | d5-wc-lokalnie-fc@bff1553172 NA WIP | zgodne | — |
| 81 | BRAMKI-GPU3D-LOKALNIE | ✅ | d5-gpu3d-lokalnie-fc@eb61567673 NA WIP | ROZJAZD | ✅ NA WIP |
| 82 | TESTDATA-GENERATORY-GPU3D | ✅ | d5-testdata-gen-fc@e290aca8fa NA WIP | zgodne | — |
| 83 | FIXTURES-GENERATORY-RENDERER | ✅ | d5-fixtures-fc@641d0eda3d NA WIP | ROZJAZD | ✅ NA WIP |
| 84 | TESTY-IGNOROWANE-3D | ✅ | d5-ignorowane-3d-fc@625e500a8d NA WIP | ROZJAZD | ✅ NA WIP |
| 85 | CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW | ✅ | d5-windows-testy-fc@e403c165d8 NA WIP | zgodne | — |
| 86 | CI-MSRV-RENDERER-DUBEL | ✅ | odniesienie do poz. 103 → SHA be769948c NA WIP (sama pozycja bez SHA) | zgodne (odniesienie) | — |
| 87 | BRAMKI-BRIDGE-SZYBKA-CZESC | ✅ | d5-bridge-szybka-fc@4899be9ff9 NA WIP | ROZJAZD | ✅ NA WIP |
| 88 | I18N-TEKSTY-3D-RUST | ✅ (etap 1); ⏸ (etap 2) | d5-widocznosc-fc@30dc2cb779 NIE | ROZJAZD: ✅ przy niezakończonym etapie 2 | ✅ ETAP 1 (SPIS) / ⏸ ETAP 2 (widoczność) |
| 89 | I18N-OKNA-3D | ✅ | d5-okna-3d-fc@4ddefba971 NA WIP | ROZJAZD | ✅ NA WIP |
| 90 | CI-SILNIK-WINDOWS-CZAS | ✅ | d5-win-czas-fc@e1155f3385 NIE | zgodne (zamknięte bez zmian kodu) | — |
| 91 | CI-AKCJE-NODE24 | ✅ | d5-node24-fc@e439c9b459 NA WIP | ROZJAZD | ✅ NA WIP |
| 92 | I18N-RESZTKI-PO-46 | ✅ | d5-resztki-46-fc@bca6083921 NA WIP | ROZJAZD | ✅ NA WIP |
| 93 | CI-RENDERER-TESTY-DWA-RAZY | ✅ | d5-renderer-dwa-fc@ff24713250 NA WIP | ROZJAZD | ✅ NA WIP |
| 94 | CI-CLIENT-TESTY-DUBEL | ✅ | d5-client-dubel-fc@fc8914b373 NA WIP | ROZJAZD | ✅ NA WIP |
| 95 | STRAZNIK-POKRYCIA-LUKI | ✅ | d5-straznik-luki-fc@bc752f7bae NA WIP | ROZJAZD | ✅ NA WIP |
| 96 | STAN-CI-ODSWIEZENIE | ✅ | d5-stan-ci-fc@6e4f8e66aa NA WIP | ROZJAZD | ✅ NA WIP |
| 97 | BRAMKA-KOD-EN-NA-WIP | ✅ | d5-kod-en-wip-fc@77224eaae6 NA WIP | ROZJAZD | ✅ NA WIP |
| 98 | CI-PATHS-DYNAMIC-LOKALNIE | ✅ | d5-ci-paths-fc@afdc3be2d6 NA WIP | ROZJAZD | ✅ NA WIP |
| 99 | CI-TESTY-TOOLS | ✅ | d5-testy-tools-fc@6df53e701c NA WIP | ROZJAZD | ✅ NA WIP |
| 100 | I18N-ERA-FORMA | ✅ | d5-era-forma-fc@72066445a5 NA WIP | ROZJAZD | ✅ NA WIP |
| 101 | FRONT-TEST-OOM | ✅ | d5-front-oom-fc@f0bd76b659 NA WIP | ROZJAZD | ✅ NA WIP |
| 102 | KOD-EN-LUKI-SCALEN | ✅ | d5-kod-en-luki-fc@ddfbeb6e0d NA WIP | ROZJAZD | ✅ NA WIP |
| 103 | CI-MSRV-RENDERER-NO-RUN | ⏳ przed ✅ | d5-msrv-no-run-fc@7e42c0460c NA WIP; merge SHA be769948c NA WIP | ROZJAZD: ⏳ przy scalonym na wip | ✅ NA WIP (be769948c) |
| 104 | CI-CACHE-NODE24 | ✅ | d5-cache-node24-fc@737e7c9834 NA WIP | ROZJAZD | ✅ NA WIP |
| 105 | CI-IGNOROWANE-MACIERZ | ✅ | d5-macierz-fc@1fc832d001 NA WIP | ROZJAZD | ✅ NA WIP |
| 106 | CI-REPIN-PNG-ARTEFAKT | ✅ | d5-repin-png-fc@24585a844b NA WIP | ROZJAZD | ✅ NA WIP |
| 107 | BRAMKI-OPISY-NIEAKTUALNE | ✅ | d5-opisy-fc@18bc23d2c7 NA WIP | ROZJAZD | ✅ NA WIP |
| 108 | BRAMKI-SCIEZKA-ZE-SPACJA | ✅ | d5-spacja-fc@e48c6b6dbc NA WIP | ROZJAZD | ✅ NA WIP |
| 109 | BRAMKI-MAPA-KONFLIKTY | ✅ | d5-mapa-fc@0d01c198a1 NIE | zgodne (zamknięte bez zmian kodu) | — |
| 110 | KOD-EN-OSTRZEZENIA | ✅ | d5-kod-en-ostrz-fc@c711dfd947 NIE | zgodne (zamknięte bez zmian reguł) | — |
| 111 | FIXTURES-BROWSER-CI | ✅ | d5-fix-browser-fc@c67e1dd3c8 NA WIP | ROZJAZD | ✅ NA WIP |
| 112 | HARNESS-UI3C-UI3D-PNG | brak | brak gałęzi; zależność 55 NA WIP | niepodjęte | — |
| 113 | CI-MAP-FLAT-ODCZYT | ✅ | d5-map-flat-fc@6db8cdb7a4 NA WIP | zgodne | — |
| 114 | RAPORTY-AGENTOW-SCIEZKA | brak | brak gałęzi | niepodjęte | — |
| 115 | CI-CZASY-RAPORT | ✅ | d5-ci-czasy-fc@a452e7d23f NA WIP | zgodne | — |
| 116 | KOD-EN-IGNOROWANE-TESTY | ✅ | d5-ignor-en-fc@5147ad78cb NA WIP | ROZJAZD | ✅ NA WIP |
| 117 | CI-PERSIST-CREDENTIALS | ✅ | d5-persist-fc@f0aa5522f5 NA WIP | ROZJAZD | ✅ NA WIP |
| 118 | CI-AKCJE-SHA | ✅ | d5-akcje-fc@a8031072cc NA WIP | zgodne | — |
| 119 | CI-AUDYT-ZALEZNOSCI | ✅ | d5-audyt-fc@6f0250f0fb NA WIP | ROZJAZD | ✅ NA WIP |
| 120 | CI-TEST-CZYSZCZENIA-BINAREK | ✅ | d5-czysc-fc@a9449226f2 NA WIP | ROZJAZD | ✅ NA WIP |
| 121 | CI-SHELLCHECK-SKRYPTY | ✅ | d5-shellcheck-fc@333ae8b0c0 NA WIP | ROZJAZD | ✅ NA WIP |
| 122 | CI-INSTALATOR-WYZWALACZ | brak | brak gałęzi | zablokowane decyzją o koszcie | — |
| 123 | CI-INSTALATOR-GPU3D | brak | brak gałęzi | zablokowane (zależność od tematu 3D) | — |
| 124 | HARNESS-K-CI-A | ✅ | d5-harness-ka-fc@ab1d44961d NA WIP | ROZJAZD | ✅ NA WIP |
| 125 | HARNESS-K-CI-B | ✅ | d5-harness-kb-fc@9dd1d3aad6 NA WIP | ROZJAZD | ✅ NA WIP |
| 126 | HARNESS-P5-CI | ✅ | d5-p5ci-fc@6de23a99e0 NA WIP | zgodne | — |
| 127 | HARNESS-REPIN-CI-RESZTA | ✅ | d5-repr-fc@776679320a NA WIP | zgodne | — |
| 128 | STRAZNIK-HARNESS-PETLA | ✅ | d5-petla-fc@b5777d8d09 NA WIP | zgodne | — |
| 129 | CI-BRAMKI-REPIN-WERYFIKACJE | ✅ | d5-repinb-fc@9c5d783faf NA WIP | zgodne | — |
| 130 | HARNESS-MUTACJE-CI | brak | brak gałęzi | zablokowane decyzją o koszcie | — |
| 131 | I18N-FORMAT-I-SORTOWANIE | ✅ | d5-i18n-format-fc@263ac0952c NA WIP | ROZJAZD | ✅ NA WIP |
| 132 | I18N-RAPORT-CZASOW | ✅ | d5-raport-czasow-fc@6c89c3d03c NA WIP | zgodne | — |
| 133 | DEP-VITE | ✅ | d5-vite8-fc@f109cdf29c NA WIP | zgodne | — |
| 134 | DEP-PARSE5 | ▶ | brak gałęzi; w treści frontend-v2 8.1.1 na wip (ebd5341ef6), gra/ 8.0.1 | zgodne z W TOKU | — |
| 135 | DEP-SERDE-JSON | ✅ | d5-deps-patch-fc@55bcee5f49 NA WIP | zgodne | — |
| 136 | DEP-TOKIO | ✅ | d5-deps-tcu-fc@e4a2c3c1b3 NA WIP | zgodne | — |
| 137 | DEP-COOKIE | ✅ | d5-deps-tcu-fc@e4a2c3c1b3 NA WIP | zgodne | — |
| 138 | DEP-URL | ✅ | d5-deps-tcu-fc@e4a2c3c1b3 NA WIP | zgodne | — |
| 139 | DEP-ESBUILD | ✅ | d5-vite8-fc@f109cdf29c NA WIP | zgodne | — |
| 140 | ASYNC-QUERY-DEFAULT | brak | brak gałęzi | niepodjęte | — |
| 141 | I18N-TEKSTY-SILNIK | brak | brak gałęzi | niepodjęte | — |
| 142 | SYMULACJA-100-TUR | ✅ | d5-sym100-fc@8fe03307e1 NA WIP | zgodne | — |
| 143 | PROFIL-SILNIKA-K5LOOP | ✅ | d5-prof-fc@bb061c1344 NA WIP | zgodne | — |
| 144 | HARNESS-CZERWONE-K-A | ✅ | d5-k04cd-fc@be32b14cd7 NA WIP | zgodne | — |
| 145 | HARNESS-CZERWONE-K-B | ✅ | d5-hkb-fc@220c2ad3ce NA WIP | zgodne | — |
| 146 | CI-ODCZYT-PARTIA2 | brak | brak gałęzi; objęte przez 157 (NA WIP) | niepodjęte | — |
| 147 | CI-WINDOWS-CHUNKS | ✅ | d5-winch-fc@105e0473c1 NIE | DO POTWIERDZENIA | ✅ FC (nie na wip) — DO POTWIERDZENIA |
| 148 | AUDYT-PO-PODBICIACH | ✅ | d5-audyt2-fc@0bd000b4bd NA WIP | zgodne | — |
| 149 | REJESTR-RUST-WPISY | ✅ | d5-rejestr-rust-fc@f3e0c5d207 NA WIP | zgodne | — |
| 150 | BRAMKI-DLUGIE-SKRYPT | ✅ | d5-bramki-dlugie-fc@8067d6ab2a NA WIP | zgodne | — |
| 151 | GALEZIE-WIP-INWENTARZ | ✅ | d5-inwentarz-galezi-fc@ac3ac42dc4 NA WIP | zgodne | — |
| 152 | OBOZY-PARYTET-SEEDY | ✅ | d5-obozy-fc@00a6fc2d81 NA WIP | zgodne | — |
| 153 | BARBARZYNCY-RUCH-SEEDY | ✅ | d5-barb-fc@5d0d021dd4 NA WIP | zgodne | — |
| 154 | WIOSKI-NAGRODY-SEEDY | ✅ | d5-wioski-fc@07dde2d7bc NA WIP | zgodne | — |
| 155 | SEJW-STAN-MAPY | ✅ | d5-sejw-fc@d5a6bc3044 NA WIP | zgodne | — |
| 156 | ZLOTE-MAPY-CI | ✅ | d5-zlote-fc@66438d834d NIE | DO POTWIERDZENIA | ✅ FC (nie na wip) — DO POTWIERDZENIA |
| 157 | CI-PO-PARTII-2 | ✅ | d5-ci-p2-fc@3a4ea93ce6 NA WIP | zgodne | — |
| 158 | BROWSER-RECEPTURY | ✅ | d5-browser-rec-fc@19ce515552 NA WIP | zgodne | — |
| 159 | CLIPPY-ROZNICE-WERSJI | ✅ | d5-clippy-w-fc@fe4f5a1aa5 NA WIP | zgodne | — |
| 160 | PARSE5-DEV | ✅ | d5-p5-fc@72a92058a6 NA WIP | zgodne | — |
| 161 | WEB-ZGLOSZENIA-GRA | ✅ | d5-webzg-fc@dd28dd67b4 NA WIP | zgodne | — |
| 162 | PINY-BEZ-TOKENU | ✅ | d5-piny-fc@25e7c060ff NA WIP | zgodne | — |
| 163 | CI-ANULOWANIA | ✅ | d5-anul-fc@bfe1b2449e NA WIP; SHA 9b951a538d NA WIP | zgodne | — |
| 164 | CI-CZAS-SILNIKA | ✅ | d5-czas-fc@a325efa147 NA WIP | zgodne | — |
| 165 | BRAMKI-FRONT | ✅ | d5-bfront-fc@b627b96c41 NA WIP | zgodne | — |
| 166 | I18N-KLUCZE-BRAKI | ✅ | d5-klucze-fc@25bd311458 NA WIP | zgodne | — |
| 167 | CI-ARTEFAKTY-LOGI | ✅ | d5-logi-fc@1072f86eeb NA WIP | zgodne | — |
| 168 | BLEDY-I18N-UI | brak | brak gałęzi | niepodjęte | — |
| 169 | HARNESS-K01A-K03 | ✅ | d5-k01a-fc@2dde9830c6 NA WIP | zgodne | — |
| 170 | HARNESS-K04B | brak | brak gałęzi | niepodjęte | — |
| 171 | HARNESS-K05B | ✅ | d5-k05b-fc@1a878dd38f NA WIP | zgodne | — |
| 172 | HARNESS-DOM-BAZA | ✅ | d5-dbaz-fc@8a96e9450f NA WIP | zgodne | — |
| 173 | CI-ANUL-POMIAR | ✅ | d5-apom-fc@0ae2df6582 NA WIP | zgodne | — |
| 174 | CI-KOLEJKA | ✅ | d5-kolejka-fc@32d71c22b2 NA WIP | zgodne | — |
| 175 | BRAMKI-SKRYPT | ✅ | d5-bskr-fc@3356ee9635 NA WIP | zgodne | — |
| 176 | TESTY-CZAS-SILNIKA | ▶ | brak gałęzi i SHA w treści | zostaje W TOKU (brak dowodu zakończenia) | — |
| 177 | EN-PARYTET-RAPORT | ✅ | d5-enpar-fc@cde7a35c79 NA WIP | zgodne | — |
| 186 | CI-KOLEJKA-GALEZIE | ▶ | run R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231 r2 PASS-WITH-NOTES na wip; SHA bc75adce64 NA WIP (dotyczy 186) | zgodne z treścią runu | ✅ ZROBIONE (do potwierdzenia przez D5) |
| 187 | BRAMKI-SONDY | ✅ | d5-sond-fc@e964cfdd43 NA WIP | zgodne | — |
| 188 | BRAMKI-KROK-BEZ-PINU | ✅ | d5-kbp-fc@26d5e6ef31 NA WIP | zgodne | — |
| 189 | HARNESS-K08C-MUTANTY | ✅ | d5-mut-fc@5a6e10c489 NA WIP | zgodne | — |
| 190 | HARNESS-K06B-OKOLICA | ✅ | d5-okol-fc@56d8fba45c NA WIP | zgodne | — |
| 191 | CI-LOGI-NAZWY | ✅ | d5-lnaz-fc@3dd5558502 NA WIP | zgodne | — |
| 192 | CI-LOGI-PROBA | ✅ | d5-cipp-fc@dbc46df467 NA WIP | zgodne | — |
| 193 | CI-WOLNE-JOBY-POMIAR | ✅ | d5-cipp-fc@dbc46df467 NA WIP | zgodne | — |
| 194 | KOD-EN-ZAKRES-PUSHU | ✅ | d5-kenz-fc@515d382e72 NA WIP | zgodne | — |
| 195 | CI-PIERWSZY-PRZEBIEG | ✅ | d5-cipp-fc@dbc46df467 NA WIP | zgodne | — |
| 196 | HARNESS-K04-RESZTA | ✅ | d5-k04r-fc@b174954464 NA WIP | zgodne | — |
| 197 | BRAMKI-PELNY-BIEG | ▶ | brak gałęzi i SHA w treści | zostaje W TOKU (brak dowodu) | — |
| 198 | TESTY-DATA-STREFA | ✅ | d5-tdat-fc@1dd26d9830 NA WIP | zgodne | — |
| 199 | BRAMKI-DYSK | ✅ | d5-bdsk-fc@7a0cea910f NA WIP | zgodne | — |
| 200 | CI-NAJWOLNIEJSZY-JOB | ✅ | d5-njob-fc@16723a02c5 NA WIP | zgodne | — |
| 201 | BRAMKI-SUITE-SLOW | ✅ | d5-slow-fc@a397b92002 NA WIP | zgodne | — |
| 202 | BRAMKI-STRAZNIK-JEZYKA-SCALENIA | ✅ | d5-sjsc-fc@045fad36b9 NA WIP | zgodne | — |
| 203 | TESTY-LOCALE | ✅ | d5-locl-fc@364e96d402 NA WIP | zgodne | — |
| 204 | TESTY-DATA-STREFA-2 | ✅ | d5-tds2-fc@4f8565c2a6 NA WIP | zgodne | — |
| 205 | HARNESS-K08C-PIN | ✅ | d5-k8cp-fc@c702fd7bac NA WIP; SHA 9b019a7d8 NA WIP | zgodne | — |
| 206 | HARNESS-MINIMAPA-PIN | ✅ | d5-mmap-fc@96e1f65521 NA WIP | zgodne | — |
| 207 | HARNESS-JEZYK-DLUG | ✅ | d5-hjd-fc@7a2ea8bbd2 NA WIP | zgodne | — |
| 208 | VERIFY-K08B-KOPIE | ✅ | d5-k8bv-fc@e48ea4ddc0 NA WIP | zgodne | — |
| 209 | BRAMKI-SKRYPT-W-REPO | ✅ | d5-bsr-fc@21d2edbcf6 NA WIP | zgodne | — |
| 210 | STRAZNIK-JEZYKA-CALOSC | ✅ | d5-sjca-fc@7ab5ffb5c3 NA WIP | zgodne | — |
| 211 | CI-CZASY-PO-PARTII | ✅ | d5-ciczp-fc@d98441a3c8 NA WIP | zgodne | — |
| 212 | CI-VERIFY-K08B | ✅ | d5-civk-fc@146a9726ab NA WIP; d5-k8bv-fc@e48ea4ddc0 NA WIP | zgodne | — |
| 213 | KOMENTARZE-PIN-EDB8FB56 | ✅ | d5-civk-fc NA WIP; d5-kpin-fc@1d0272ee2f NA WIP (edb8fb56 w nazwie to etykieta pinu, nie dowód) | zgodne | — |
| 214 | CI-BRIDGE-CONTRACT-PODZIAL-CACHE | ✅ | d5-cbpc-fc@2e58dce141 NA WIP | zgodne | — |
| 215 | I18N-KLUCZE-DYPLOMACJA | ⏸ | brak gałęzi | zgodne (⏸ BLOCK 2027-01-01) | — |
| 216 | HARNESS-JEZYK-RESZTA | ✅ | d5-hjr-fc@1f4f3aa693 NA WIP | zgodne | — |
| 217 | FLAKE-MAPSTATE | ✅ | d5-flms-fc@b308a5860f NA WIP | zgodne | — |
| 218 | CI-CACHE-FIXTURE | ✅ | d5-cfix-fc@db5c99069d NA WIP | zgodne | — |
| 219 | CI-CZASY-PO-PODZIALE | ✅ | d5-cpp-fc@98b144483f NA WIP | zgodne | — |
| 220 | CI-CZASY-WINDOWS | ✅ | d5-cwin-fc@2c9f63d7c5 NA WIP | zgodne | — |
| 221 | BRAMKI-POLACZENIE | brak | d5-bdsm-fc@a6fa323598 NA WIP; d5-bsr-fc@21d2edbcf6 NA WIP (zależność spełniona) | niepodjęte (uzupełnione o dowód zależności) | — |
| 222 | BIALE-ZNAKI-WIP | ✅ | d5-bzn-fc@bba5b1f1b7 NA WIP | zgodne | — |
| 223 | RAPORT-WYJATKOW-CI | ✅ | d5-rwci-fc@f7943c2819 NA WIP | zgodne | — |
| 224 | HARNESS-P5-CZERWONE | ✅ | d5-hcz-fc@a27c2405ca NIE | DO POTWIERDZENIA (✅ dotyczy raportu FC, harnessy wg treści czerwone) | ✅ FC (nie na wip) — DO POTWIERDZENIA |
| 225 | HARNESS-K05B-CI | ✅ | d5-k5ci-fc@7b7a122925 NA WIP | zgodne | — |
| 226 | HARNESS-PIN-EDB8FB56-PRZEPIECIE | brak | brak gałęzi (edb8fb56 w nazwie = etykieta pinu) | niepodjęte | — |
| 227 | BRAMKA-JEZYKA-CZAS | ✅ | d5-bjcz-fc@4bea1ed7de NA WIP | zgodne | — |
| 228 | SPRZATANIE-FIXTURES | ✅ | d5-sfix-fc@6c1809aaf4 NA WIP | zgodne | — |
| 229 | README-NARZEDZI-LICZBY | ✅ | d5-rdme-fc@52785c4451 NA WIP | zgodne | — |
| 230 | KOMENTARZE-K08B-LINIE | ✅ | d5-k8ln-fc@5690371d90 NA WIP | zgodne | — |
| 231 | CI-BRIDGE-CACHE-TRAFIENIE | brak | brak gałęzi | niepodjęte | — |
| 232 | CI-CZASY-CHROMIUM | brak | brak gałęzi | niepodjęte | — |
| 233 | OWNED-PURCHASE-PIN-07D2 | brak | brak gałęzi (07d2fbd72 to pin) | niepodjęte | — |
| 234 | REJESTR-D5-STATUSY | brak | zadanie (ten temat) | zadanie; nie liczy się do statusów | — |
| 235 | WYZWALACZE-NOWYCH-BRAMEK | ✅ | d5-wnb-fc@2fcaf419ea NA WIP | zgodne | — |
| 236 | BRAMKI-WYBOR-HARNESY-K | ✅ | d5-bwhk-fc@0ae1e9e766 NA WIP | zgodne | — |
| 237 | MAPSTATE-CZEKANIE-NA-ZDARZENIE | ✅ PO FC | d5-mpcz-fc@935846dad3 NIE | DO POTWIERDZENIA (zarzut 1) | ✅ PO FC (nie na wip) |
| 238 | TESTY-SPRZATANIE-TMPDIR | ✅ PO FC | d5-tmpd-fc@65d50be110 NIE | DO POTWIERDZENIA (zarzut 1) | ✅ PO FC (nie na wip) |
| 239 | REFSCONTAINING-TEST | ✅ PO FC | d5-rfct-fc@473490a3e9 NIE | DO POTWIERDZENIA (zarzut 1) | ✅ PO FC (nie na wip) |
| 240 | PIN-CACHE-ZAPIS-ATOMOWY | brak | brak gałęzi | niepodjęte | — |
| 241 | CI-FIXTURE-POMIAR-PO | brak | brak gałęzi; zależność 218 NA WIP | niepodjęte | — |
| 242 | CI-WINDOWS-POMIAR-2 | brak | brak gałęzi | niepodjęte | — |
| 243 | JEZYK-DLUG-D5-PLAN | ✅ PO FC | d5-jdlp-fc@e4c5cfdb2b NIE | DO POTWIERDZENIA (zarzut 1) | ✅ PO FC (nie na wip) |
| 244 | VERIFY-K08B-NAGLOWEK | ✅ PO FC | d5-k8hd-fc@1a61904577 NIE | DO POTWIERDZENIA (zarzut 1) | ✅ PO FC (nie na wip) |
| 245 | CLEAN-BINARIES-BRAMKA | ✅ PO FC | d5-clbn-fc@a3b242748e NIE | DO POTWIERDZENIA (zarzut 1) | ✅ PO FC (nie na wip) |
| 246 | HARNESSY-UI2-NAPRAWA | brak | brak gałęzi; zależność 224 NIE na wip | zablokowane zależnością | — |
| 247 | CI-CZASY-PO-PARTII-26 | brak | brak gałęzi | niepodjęte | — |
| 248 | BRAMKI-PELNY-BIEG-2 | brak | brak gałęzi; zależność 227 NA WIP | niepodjęte | — |

Podsumowanie tabeli: 241 pozycji. Werdykty: zgodne (także „zgodne (odniesienie)” i „zgodne (pomiar…)”) i ROZJAZD to reszta ✅ z dowodem; DO POTWIERDZENIA: 10 (14, 147, 156, 224, 237, 238, 239, 243, 244, 245); niesprawdzone: 3 (6, 15, 57); ROZJAZD (NA WIP, status „GOTOWE DO INTEGRACJI”): 34; niepodjęte/zablokowane: pozostałe brak-i-⏸ zgodnie z K2.

## Pomiar PRZED i PO (zarzut 4, po poprawce)

| Stan | PRZED (rejestr) | PO (proponowane) |
|---|---|---|
| ✅ | 211 | 213 (+103, +186) |
| ▶ W TOKU | 4 | 3 (−186) |
| ⏸ | 2 | 2 |
| ⏳ | 1 | 0 (103 → ✅) |
| bez znacznika | 23 (w tym 234) | 23 |
| Razem | 241 | 241 |

## Bramki

- `git diff --check` na zakresie commita (katalog runu): wynik podany przy commicie (patrz sekcja TESTY w nagłówku).
- Bramka języka `tools/i18n/check-new-code-en.mjs` dotyczy kodu i komentarzy; zmiany są wyłącznie w Markdown, bez kodu. Uruchomiono na zakresie zmienionych plików (0 trafień wymagane).
- Cargo, npm, build, dev: nie uruchamiano (brak zmian kodu). Brak katalogu CARGO_TARGET_DIR do usunięcia.
- `gra/`, rejestr `ZADANIA-DZIALOW.md`, `WERSJE.md`: bez zmian.

## Granice

Bez push, merge do wip, PR, deployu, zmian w `gra/`, zmian w rejestrze i `git add -A`. Pliki dodane do commita wymienione jawnie. Worktree tematu nie usunięto. Plik `11-evaluator-r1.md` pozostaje nieśledzony i nie jest częścią tego commita.
