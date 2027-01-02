# 10-operator-r1 — R-CLAUDE-D5-REJESTR-STATUSY-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REJESTR-STATUSY-20270101 (poz. 234 sekcji D5 w `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`)
GOAL: sprawdzić statusy pozycji sekcji D5 w rejestrze względem faktycznego stanu gałęzi `rust-port-wip/claude-d5-*-fc` i wip (`rust-port-wip/civ3-claude-20261220`), wypisać rozjazdy i proponowane brzmienie statusów. Rejestru nie zmieniano (robi to sesja D5).

## Zakres i metoda

- Rejestr: `claude-wip/d5-rjst:dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`, sekcja `## D5 CI-NARZEDZIA-I18N` (linie 371–615 kopii), 241 pozycji (ID 1…248 z lukami).
- Wip: `origin/rust-port-wip/civ3-claude-20261220` = `6ff112c652` (fetch 2027-01-01).
- Dowód gałęzi: `git merge-base --is-ancestor <tip -fc> origin/rust-port-wip/civ3-claude-20261220` (czy tip -fc jest przodkiem wip); dowód SHA: każdy 7–40-znakowy hash cytowany w wierszu pozycji sprawdzony `git cat-file` + ancestry.
- Dowód runów: `git ls-tree` / `git show` katalogów `dyspozycje/autobot/runs/R-CLAUDE-D5-*` na wip, ostatni `STATUS:`.
- Worktree nie zmieniało `gra/`; web (pin 07d2fbd72) nie był potrzebny do rozstrzygnięć.

## Pomiar PRZED i PO (K3)

| Stan | PRZED (rejestr) | PO (proponowane, rejestr nietknięty) |
|---|---|---|
| ✅ | 211 | 213 (+103, +186) |
| ▶ W TOKU | 4 | 3 (−186) |
| ⏸ | 2 | 2 |
| ⏳ | 1 | 0 (103 → ✅) |
| bez znacznika statusu | 23 (w tym 234) | 23 (w tym 234) |
| Razem | 241 | 241 |

Zasada liczenia (poprawka, Obrona R1, zarzut 4): liczy się pierwszy znacznik statusu w treści pozycji. Pozycja 88 ma „✅” przed „⏸” → liczona jako ✅; pozycja 103 ma „⏳” przed „✅” → liczona jako ⏳ przed zmianą. Pozycja 234 nie ma znacznika → bez znacznika. Źródło liczb: skrypt nad `ZADANIA-DZIALOW.md`, sekcja D5 (wiersze 371–615), wynik PRZED: ✅ 211, ▶ 4, ⏸ 2, ⏳ 1, bez 23 (suma 241).

Zmiany w rejestrze: brak (K3: zmiany tylko w katalogu runu). Pozycje „GOTOWE DO INTEGRACJI” na wip są rozjazdem danych, nie zmianą stanu — patrz §Rozjazdy.

## Podsumowanie rozjazdów

1. **34 pozycje ze statusem „✅ GOTOWE DO INTEGRACJI” są już na wip** (gałąź -fc jest przodkiem wip). Proponowane brzmienie: „✅ NA WIP”. Lista: 51, 55, 66, 81, 83, 84, 87, 89, 91–93, 94–102, 104–108, 111, 116, 117, 119, 120, 121, 124, 125, 131.
2. **103 CI-MSRV-RENDERER-NO-RUN** ma naraz „⏳” i „✅”; wariant V1 (`claude-d5-msrv-no-run-fc`, merge `be769948c`) jest na wip. Proponowane: „✅ NA WIP”.
3. **186 CI-KOLEJKA-GALEZIE** stoi w „▶ W TOKU”, ale run `R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231` ma na wip ostatni werdykt `STATUS: PASS-WITH-NOTES` (runda 2, `17-final-control-r2.md`), a commit `bc75adce64` („CI: push na rust-port-wip/claude-* bez pełnego CI, workflow_dispatch wszędzie”) jest na wip i dotyczy wiersza 186 (poprawka, Obrona R1, zarzut 5). Proponowane: „✅ ZROBIONE” (do potwierdzenia przez sesję D5, bo treść pozycji mówi „zmiana wyzwalaczy tylko po decyzji”).
4. **88 I18N-TEKSTY-3D-RUST** ma „✅” przy niezakończonym etapie 2 (wg treści: 214 niewidocznych, 765 nierozstrzygniętych). Proponowane: „✅ ETAP 1 (SPIS)” i „⏸ ETAP 2 (widoczność)”.
5. **134 DEP-PARSE5** (W TOKU) jest częściowo zrobione: `src-tauri/frontend-v2/package-lock.json` ma `parse5 8.1.1` (na wip przez `ebd5341ef6`), a `gra/package-lock.json` ma `parse5 8.0.1`. Zmiana w `gra/` jest zakazana bez zgody, więc pozycja zostaje W TOKU do decyzji właściciela.

## Pozycje do potwierdzenia (DO POTWIERDZENIA)

- **14 CI-WINDOWS-ODCZYT**: ✅ FC, ale gałąź `claude-d5-ci-windows-odczyt-fc@32bfa4500` nie jest na wip, a raport `RAPORT.md` nie został znaleziony na wip.
- **147 CI-WINDOWS-CHUNKS**: ✅ „FC (raport: Windows zielony)”; gałąź `claude-d5-winch-fc` zawiera tylko raporty (`105e0473c1`), nie na wip.
- **156 ZLOTE-MAPY-CI**: ✅ FC, skrócenia nie osiągnięto; gałąź `claude-d5-zlote-fc` nie na wip (tylko raport).
- **224 HARNESS-P5-CZERWONE**: ✅ „PO FC”, gałąź `hcz-fc` (`a27c2405ca`, raporty) nie na wip; harnessy według treści nadal czerwone. Status ✅ dotyczy raportu FC, nie zielonego harnessu. Pozycja 246 ma zależność od 224, więc jest zablokowana do czasu scalenia 224 lub decyzji.

Kilka „✅” z gałęzią nie na wip jest zamierzonych (pomiar/brak zmiany kodu): 24 (wynik na wip przez `30b9e64df`), 63, 64, 90, 109, 110. Uznane za zgodne.

## Pozycje niepodjęte i zablokowane (K2)

22 pozycje bez znacznika statusu w rejestrze; dla każdej brak dowodu na wip. Powód z treści pozycji (zależność):

- 34 GEN-STATUS-PORT — przeniesiona do D2-33 (GEN-STATUS-EKRAN); zależy od D3-34 na wip.
- 112 HARNESS-UI3C-UI3D-PNG — po poz. 55 (55 jest na wip, więc można podjąć).
- 114 RAPORTY-AGENTOW-SCIEZKA — bez zależności; niepodjęte.
- 122 CI-INSTALATOR-WYZWALACZ, 123 CI-INSTALATOR-GPU3D — zależą od decyzji właściciela o koszcie / analizy trwającego tematu 3D.
- 130 HARNESS-MUTACJE-CI — cykliczny job tylko po decyzji o koszcie.
- 140 ASYNC-QUERY-DEFAULT, 141 I18N-TEKSTY-SILNIK — przejęte z D6-14/D6-15; niepodjęte.
- 146 CI-ODCZYT-PARTIA2 — prawdopodobnie objęte przez 157 (✅ na wip); do potwierdzenia.
- 168 BLEDY-I18N-UI — po D3-81.
- 170 HARNESS-K04B — naprawa czerwonego k04b (pozostałość 144; 144 jest na wip).
- 221 BRAMKI-POLACZENIE — po integracji bdsm-fc i bsr-fc (bdsm/bsr weszły jako bp21 wg treści 203).
- 226 HARNESS-PIN-EDB8FB56-PRZEPIECIE — niepodjęte.
- 231 CI-BRIDGE-CACHE-TRAFIENIE — po 214/219 (oba na wip).
- 232 CI-CZASY-CHROMIUM — po 126/127.
- 233 OWNED-PURCHASE-PIN-07D2 — po wiringu D3.
- 240 PIN-CACHE-ZAPIS-ATOMOWY — niepodjęte.
- 241 CI-FIXTURE-POMIAR-PO — po wejściu 218 na wip (218 jest na wip).
- 242 CI-WINDOWS-POMIAR-2 — po 5 zielonych przebiegach Windows; niepodjęte.
- 246 HARNESSY-UI2-NAPRAWA — po 224 (-fc nie na wip, patrz wyżej).
- 247 CI-CZASY-PO-PARTII-26 — po partii 26; niepodjęte.
- 248 BRAMKI-PELNY-BIEG-2 — po 227 (227 bez znacznika); niepodjęte.

Zablokowane decyzją (nie techniczne): 122, 123, 130 (koszt CI), 215 (⏸ BLOCK: brak reguły walidacji, czeka na D3), 47 (⏸ czeka na montaż karty w UI).

Pozycje W TOKU bez dowodu zakończenia na wip (zostają W TOKU): 176 TESTY-CZAS-SILNIKA (ostatni ślad `613c8a230c` „D5-176 w toku”, brak runu końcowego), 197 BRAMKI-PELNY-BIEG (brak runu/raportu na wip), 134 (patrz rozjazd 5).

## Tabela pozycji D5 (K1)

Uwaga Obrony R1: poniższa tabela jest historyczna. Poprawiona tabela (SHA tipów gałęzi, wynik ancestry, werdykty) jest w `12-obrona-r1.md` (zarzuty 1, 2, 3, 6). Legenda dowodu: „-fc na wip” = tip gałęzi -fc jest przodkiem wip; „-fc NIE na wip” = nie jest; „bez gałęzi” = brak odwołania do gałęzi w treści (dowód z treści / SHA); „brak” = brak znacznika statusu.

| ID | Nazwa | Rejestr | Dowód | Wniosek |
|---|---|---|---|---|
| 1 | CI-ODCZYT-STAN | ✅ | bez gałęzi | zgodne |
| 1a | WF-SCIEZKI | ✅ | -fc na wip | zgodne |
| 2 | CI-TESTY-WOLNE | ✅ | -fc na wip | zgodne |
| 3 | ENV-VULKAN | ✅ | -fc na wip | zgodne |
| 4 | CI-BRIDGE-CONTRACT-B | ✅ | -fc na wip | zgodne |
| 5 | CI-CACHE-CARGO | ✅ | -fc na wip | zgodne |
| 6 | CI-DYSK-STRAZNIK | ✅ | bez gałęzi | zgodne |
| 7 | ENV-SKRYPT-WERYFIKACJA | ✅ | -fc na wip | zgodne |
| 8 | HARNESS-DYSK | ✅ | -fc na wip | zgodne |
| 9 | I18N-TEST-PL-EN | ✅ | -fc na wip | zgodne |
| 10 | I18N-MANIFEST-2 | ✅ | -fc na wip | zgodne |
| 11 | KOD-EN-REGULA | ✅ | -fc na wip | zgodne |
| 12 | I18N-TEKSTY-UI-B | ✅ | -fc na wip | zgodne |
| 13 | I18N-EN-PRZEGLAD | ✅ | -fc na wip | zgodne |
| 14 | CI-WINDOWS-ODCZYT | ✅ | -fc NIE na wip (32bfa4500) | DO POTWIERDZENIA: raport RAPORT.md tylko na -fc |
| 15 | CI-RENDERER-CZAS | ✅ | bez gałęzi | zgodne |
| 16 | ACTIONLINT-WSZYSTKIE | ✅ | -fc na wip | zgodne |
| 17 | FMT-CLIPPY-WSZYSTKIE | ✅ | -fc na wip | zgodne |
| 18 | CARGO-LOCK-SPOJNOSC | ✅ | -fc na wip | zgodne |
| 19 | HARNESS-NEWGAME-CI | ✅ | -fc na wip | zgodne |
| 20 | RAPORT-CI-ZBIORCZY | ✅ | bez gałęzi | zgodne |
| 21 | WF-SCIEZKI-2 | ✅ | -fc na wip | zgodne |
| 22 | I18N-HARNESS-CI | ✅ | -fc na wip | zgodne |
| 23 | I18N-ODSWIEZANIE-WIDOKOW | ✅ | -fc na wip | zgodne |
| 24 | TESTY-ENGINE-BINARKI | ✅ | -fc NIE na wip (21a13e1bf); wynik na wip (30b9e64df) | zgodne |
| 25 | I18N-ODMIANA-PL | ✅ | -fc na wip | zgodne |
| 26 | I18N-EN-GB | ✅ | -fc na wip | zgodne |
| 27 | I18N-NUMER-ZGLOSZENIA | ✅ | -fc na wip | zgodne |
| 28 | I18N-PARITY-CI | ✅ | -fc na wip | zgodne |
| 29 | I18N-CUDZYSLOWY-SRC | ✅ | bez gałęzi | zgodne |
| 30 | WF-RAPORT-TRESC | ✅ | bez gałęzi | zgodne |
| 31 | FMT-CLIENT-TESTY | ✅ | bez gałęzi | zgodne (w poz. 17) |
| 32 | CARGO-LOCK-UJEDNOLICENIE | ✅ | -fc na wip | zgodne |
| 33 | I18N-PIN-RESZTA | ✅ | -fc na wip | zgodne |
| 34 | GEN-STATUS-PORT | brak | bez gałęzi | przeniesiona do D2-33; brak dowodu na wip |
| 35 | CI-GPU3D-E2E | ✅ | -fc na wip | zgodne |
| 36 | HARNESS-GPU3D-PUNKT4 | ✅ | -fc na wip | zgodne |
| 37 | MSRV-DEKLARACJA | ✅ | bez gałęzi | zgodne |
| 38 | BRIDGE-CONTRACT-CJS | ✅ | -fc na wip | zgodne |
| 39 | RENDERER-WYZWALACZ-ENGINE | ✅ | bez gałęzi | zgodne (zastąpiona przez 49) |
| 40 | I18N-ODMIANA-RESZTA | ✅ | -fc na wip | zgodne |
| 41 | I18N-TEKSTY-TECHNICZNE | ✅ | -fc na wip | zgodne |
| 42 | HARNESS-NEWGAME-STABILNOSC | ✅ | -fc na wip | zgodne |
| 43 | I18N-TEKSTY-SILNIK | ✅ | -fc na wip | zgodne |
| 44 | I18N-NAZWY-Z-KODU | ✅ | bez gałęzi | zgodne |
| 45 | CI-ODCZYT-PACZKI | ✅ | bez gałęzi | zgodne |
| 46 | I18N-EN-PRZEGLAD-2 | ✅ | -fc na wip | zgodne |
| 47 | HARNESS-KARTA-JEDNOSTKI | ⏸ | bez gałęzi | zgodne: czeka na montaż karty |
| 48 | KREATOR-PO-BLEDZIE | ✅ | -fc na wip | zgodne |
| 49 | CI-RENDERER-SCIEZKI-SILNIK | ✅ | -fc na wip | zgodne |
| 50 | BRAMKI-PRZED-PUSH | ✅ | -fc na wip | zgodne |
| 51 | TESTY-GRUPY-STABILNE | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 52 | CI-PLAYWRIGHT-SERWER | ✅ | -fc na wip | zgodne |
| 53 | CI-PINY-LISTA | ✅ | -fc na wip | zgodne |
| 54 | REPIN-UI3B-37 | ✅ | -fc na wip | zgodne |
| 55 | HARNESS-REPIN-CI | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 56 | HARNESS-RUST-PATH-CI | ✅ | -fc na wip | zgodne |
| 57 | ENV-RUST-WERSJA | ✅ | bez gałęzi | zgodne |
| 58 | CI-WERSJA-RUST-PRZYPIETA | ✅ | -fc na wip | zgodne |
| 59 | CLIPPY-CHUNKS | ✅ | -fc na wip | zgodne |
| 60 | MSRV-TESTY-SILNIKA | ✅ | -fc na wip | zgodne |
| 61 | KOD-EN-BLOKADA | ✅ | -fc na wip | zgodne |
| 62 | I18N-NAWIASY-SRC | ✅ | -fc na wip | zgodne |
| 63 | I18N-KLUCZE-NIEUZYWANE | ✅ | -fc NIE na wip (524704e9f) | zgodne: pomiar bez integracji kodu |
| 64 | I18N-DLUGOSC-TEKSTU | ✅ | -fc NIE na wip (cb0da7a0a) | zgodne: pomiar bez zmian w grze |
| 65 | I18N-LINIE-WEB-186 | ✅ | -fc na wip | zgodne |
| 66 | I18N-PANELE-MONTAZ | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 67 | I18N-CITY-ATTACK-LOCALES | ✅ | -fc na wip | zgodne |
| 68 | I18N-LISTA-ARMII | ✅ | -fc na wip | zgodne |
| 69 | CI-FRONTEND-SCIEZKI | ✅ | -fc na wip | zgodne |
| 70 | BRAMKI-FRONTEND-I18N | ✅ | -fc na wip | zgodne |
| 71 | BRAMKI-KOD-EN-LOKALNIE | ✅ | -fc na wip | zgodne |
| 72 | CI-TESTY-CLIENT-VIEWMODEL | ✅ | -fc na wip | zgodne |
| 73 | CI-GPU3D-CZAS | ✅ | -fc na wip | zgodne |
| 74 | CI-GPU3D-NAJWOLNIEJSZE | ✅ | -fc na wip | zgodne |
| 75 | CI-RENDERER-TESTY-PO-CLIPPY | ✅ | -fc na wip | zgodne |
| 76 | WEB-COMPARE-LISTA-HIGH | ✅ | -fc na wip | zgodne |
| 77 | WEB-COMPARE-PODSUMOWANIE | ✅ | -fc na wip | zgodne |
| 78 | WEB-COMPARE-TREND | ✅ | SHA d52318cd7 na wip | zgodne |
| 79 | WEB-COMPARE-CHECKOUT | ✅ | -fc na wip | zgodne |
| 80 | BRAMKI-WEB-COMPARE-LOKALNIE | ✅ | -fc na wip | zgodne |
| 81 | BRAMKI-GPU3D-LOKALNIE | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 82 | TESTDATA-GENERATORY-GPU3D | ✅ | -fc na wip | zgodne |
| 83 | FIXTURES-GENERATORY-RENDERER | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 84 | TESTY-IGNOROWANE-3D | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 85 | CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW | ✅ | -fc na wip | zgodne |
| 86 | CI-MSRV-RENDERER-DUBEL | ✅ | bez gałęzi | zgodne: pomiar; wybrano V1 (103) |
| 87 | BRAMKI-BRIDGE-SZYBKA-CZESC | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 88 | I18N-TEKSTY-3D-RUST | ✅ etap 1, ⏸ etap 2 | -fc NIE na wip (widocznosc-fc) | ROZJAZD: ✅ przy niezakończonym etapie 2 → „✅ ETAP 1 (SPIS) / ⏸ ETAP 2” |
| 89 | I18N-OKNA-3D | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 90 | CI-SILNIK-WINDOWS-CZAS | ✅ | -fc NIE na wip (win-czas-fc) | zgodne: zamknięte bez zmian kodu |
| 91 | CI-AKCJE-NODE24 | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 92 | I18N-RESZTKI-PO-46 | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 93 | CI-RENDERER-TESTY-DWA-RAZY | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 94 | CI-CLIENT-TESTY-DUBEL | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 95 | STRAZNIK-POKRYCIA-LUKI | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 96 | STAN-CI-ODSWIEZENIE | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 97 | BRAMKA-KOD-EN-NA-WIP | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 98 | CI-PATHS-DYNAMIC-LOKALNIE | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 99 | CI-TESTY-TOOLS | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 100 | I18N-ERA-FORMA | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 101 | FRONT-TEST-OOM | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 102 | KOD-EN-LUKI-SCALEN | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 103 | CI-MSRV-RENDERER-NO-RUN | ⏳ i ✅ | -fc na wip (msrv-no-run-fc, merge be769948c) | ROZJAZD: ⏳ przy scalonym na wip → ✅ NA WIP |
| 104 | CI-CACHE-NODE24 | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 105 | CI-IGNOROWANE-MACIERZ | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 106 | CI-REPIN-PNG-ARTEFAKT | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 107 | BRAMKI-OPISY-NIEAKTUALNE | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 108 | BRAMKI-SCIEZKA-ZE-SPACJA | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 109 | BRAMKI-MAPA-KONFLIKTY | ✅ | -fc NIE na wip (mapa-fc) | zgodne: zamknięte bez zmian kodu |
| 110 | KOD-EN-OSTRZEZENIA | ✅ | -fc NIE na wip (kod-en-ostrz-fc) | zgodne: zamknięte bez zmian reguł |
| 111 | FIXTURES-BROWSER-CI | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 112 | HARNESS-UI3C-UI3D-PNG | brak | bez gałęzi | niepodjęte; po poz. 55 (na wip) |
| 113 | CI-MAP-FLAT-ODCZYT | ✅ | -fc na wip | zgodne |
| 114 | RAPORTY-AGENTOW-SCIEZKA | brak | bez gałęzi | niepodjęte; brak dowodu |
| 115 | CI-CZASY-RAPORT | ✅ | -fc na wip | zgodne |
| 116 | KOD-EN-IGNOROWANE-TESTY | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 117 | CI-PERSIST-CREDENTIALS | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 118 | CI-AKCJE-SHA | ✅ | -fc na wip | zgodne |
| 119 | CI-AUDYT-ZALEZNOSCI | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 120 | CI-TEST-CZYSZCZENIA-BINAREK | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 121 | CI-SHELLCHECK-SKRYPTY | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 122 | CI-INSTALATOR-WYZWALACZ | brak | bez gałęzi | niepodjęte; decyzja właściciela o koszcie |
| 123 | CI-INSTALATOR-GPU3D | brak | bez gałęzi | niepodjęte; po sprawdzeniu wpływu tematu 3D |
| 124 | HARNESS-K-CI-A | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 125 | HARNESS-K-CI-B | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 126 | HARNESS-P5-CI | ✅ | -fc na wip | zgodne |
| 127 | HARNESS-REPIN-CI-RESZTA | ✅ | -fc na wip | zgodne |
| 128 | STRAZNIK-HARNESS-PETLA | ✅ | -fc na wip | zgodne |
| 129 | CI-BRAMKI-REPIN-WERYFIKACJE | ✅ | -fc na wip | zgodne |
| 130 | HARNESS-MUTACJE-CI | brak | bez gałęzi | niepodjęte; cykliczny job po decyzji o koszcie |
| 131 | I18N-FORMAT-I-SORTOWANIE | ✅ | -fc na wip | ROZJAZD: „GOTOWE DO INTEGRACJI”, na wip → ✅ NA WIP |
| 132 | I18N-RAPORT-CZASOW | ✅ | -fc na wip | zgodne |
| 133 | DEP-VITE | ✅ | -fc na wip | zgodne |
| 134 | DEP-PARSE5 | ▶ W TOKU | częściowo: frontend-v2 8.1.1 na wip (ebd5341ef6); gra/ 8.0.1 | zgodne z W TOKU; zmiana gra/ wymaga decyzji |
| 135 | DEP-SERDE-JSON | ✅ | -fc na wip | zgodne |
| 136 | DEP-TOKIO | ✅ | -fc na wip | zgodne |
| 137 | DEP-COOKIE | ✅ | -fc na wip | zgodne |
| 138 | DEP-URL | ✅ | -fc na wip | zgodne |
| 139 | DEP-ESBUILD | ✅ | -fc na wip | zgodne |
| 140 | ASYNC-QUERY-DEFAULT | brak | bez gałęzi | niepodjęte (przejęte z D6-14) |
| 141 | I18N-TEKSTY-SILNIK | brak | bez gałęzi | niepodjęte (przejęte z D6-15) |
| 142 | SYMULACJA-100-TUR | ✅ | -fc na wip | zgodne |
| 143 | PROFIL-SILNIKA-K5LOOP | ✅ | -fc na wip | zgodne |
| 144 | HARNESS-CZERWONE-K-A | ✅ | -fc na wip | zgodne |
| 145 | HARNESS-CZERWONE-K-B | ✅ | -fc na wip | zgodne |
| 146 | CI-ODCZYT-PARTIA2 | brak | bez gałęzi | prawdopodobnie objęte przez 157 (na wip); do potwierdzenia |
| 147 | CI-WINDOWS-CHUNKS | ✅ | raport FC tylko na -fc (105e0473c1); NIE na wip | DO POTWIERDZENIA: brak wyniku Windows na wip |
| 148 | AUDYT-PO-PODBICIACH | ✅ | -fc na wip | zgodne |
| 149 | REJESTR-RUST-WPISY | ✅ | -fc na wip | zgodne |
| 150 | BRAMKI-DLUGIE-SKRYPT | ✅ | -fc na wip | zgodne |
| 151 | GALEZIE-WIP-INWENTARZ | ✅ | -fc na wip | zgodne |
| 152 | OBOZY-PARYTET-SEEDY | ✅ | -fc na wip | zgodne |
| 153 | BARBARZYNCY-RUCH-SEEDY | ✅ | -fc na wip | zgodne |
| 154 | WIOSKI-NAGRODY-SEEDY | ✅ | -fc na wip | zgodne |
| 155 | SEJW-STAN-MAPY | ✅ | -fc na wip | zgodne |
| 156 | ZLOTE-MAPY-CI | ✅ | raport FC tylko na -fc (zlote-fc); NIE na wip | DO POTWIERDZENIA: skrócenia nie osiągnięto |
| 157 | CI-PO-PARTII-2 | ✅ | -fc na wip | zgodne |
| 158 | BROWSER-RECEPTURY | ✅ | -fc na wip | zgodne |
| 159 | CLIPPY-ROZNICE-WERSJI | ✅ | -fc na wip | zgodne |
| 160 | PARSE5-DEV | ✅ | -fc na wip | zgodne |
| 161 | WEB-ZGLOSZENIA-GRA | ✅ | -fc na wip | zgodne |
| 162 | PINY-BEZ-TOKENU | ✅ | -fc na wip | zgodne |
| 163 | CI-ANULOWANIA | ✅ | -fc na wip | zgodne |
| 164 | CI-CZAS-SILNIKA | ✅ | -fc na wip | zgodne |
| 165 | BRAMKI-FRONT | ✅ | -fc na wip | zgodne |
| 166 | I18N-KLUCZE-BRAKI | ✅ | -fc na wip | zgodne |
| 167 | CI-ARTEFAKTY-LOGI | ✅ | -fc na wip | zgodne |
| 168 | BLEDY-I18N-UI | brak | bez gałęzi | niepodjęte; po D3-81 |
| 169 | HARNESS-K01A-K03 | ✅ | -fc na wip | zgodne |
| 170 | HARNESS-K04B | brak | bez gałęzi | niepodjęte; naprawa czerwonego k04b |
| 171 | HARNESS-K05B | ✅ | -fc na wip | zgodne |
| 172 | HARNESS-DOM-BAZA | ✅ | -fc na wip | zgodne |
| 173 | CI-ANUL-POMIAR | ✅ | -fc na wip | zgodne |
| 174 | CI-KOLEJKA | ✅ | -fc na wip | zgodne |
| 175 | BRAMKI-SKRYPT | ✅ | -fc na wip | zgodne |
| 176 | TESTY-CZAS-SILNIKA | ▶ W TOKU | brak runu/raportu na wip | zgodne z 613c8a230c; zostaje W TOKU |
| 177 | EN-PARYTET-RAPORT | ✅ | -fc na wip | zgodne |
| 186 | CI-KOLEJKA-GALEZIE | ▶ W TOKU | run PASS-WITH-NOTES r2 na wip; bc75adce64 na wip | ROZJAZD: proponowane ✅ ZROBIONE |
| 187 | BRAMKI-SONDY | ✅ | -fc na wip | zgodne |
| 188 | BRAMKI-KROK-BEZ-PINU | ✅ | -fc na wip | zgodne |
| 189 | HARNESS-K08C-MUTANTY | ✅ | -fc na wip | zgodne |
| 190 | HARNESS-K06B-OKOLICA | ✅ | -fc na wip | zgodne |
| 191 | CI-LOGI-NAZWY | ✅ | -fc na wip | zgodne |
| 192 | CI-LOGI-PROBA | ✅ | -fc na wip | zgodne |
| 193 | CI-WOLNE-JOBY-POMIAR | ✅ | -fc na wip | zgodne |
| 194 | KOD-EN-ZAKRES-PUSHU | ✅ | -fc na wip | zgodne |
| 195 | CI-PIERWSZY-PRZEBIEG | ✅ | -fc na wip | zgodne |
| 196 | HARNESS-K04-RESZTA | ✅ | -fc na wip | zgodne |
| 197 | BRAMKI-PELNY-BIEG | ▶ W TOKU | brak runu/raportu na wip | zgodne: brak dowodu; zostaje W TOKU |
| 198 | TESTY-DATA-STREFA | ✅ | -fc na wip | zgodne |
| 199 | BRAMKI-DYSK | ✅ | -fc na wip | zgodne |
| 200 | CI-NAJWOLNIEJSZY-JOB | ✅ | -fc na wip | zgodne |
| 201 | BRAMKI-SUITE-SLOW | ✅ | -fc na wip | zgodne |
| 202 | BRAMKI-STRAZNIK-JEZYKA-SCALENIA | ✅ | -fc na wip | zgodne |
| 203 | TESTY-LOCALE | ✅ | -fc na wip | zgodne |
| 204 | TESTY-DATA-STREFA-2 | ✅ | -fc na wip | zgodne |
| 205 | HARNESS-K08C-PIN | ✅ | -fc na wip | zgodne |
| 206 | HARNESS-MINIMAPA-PIN | ✅ | -fc na wip | zgodne |
| 207 | HARNESS-JEZYK-DLUG | ✅ | -fc na wip | zgodne |
| 208 | VERIFY-K08B-KOPIE | ✅ | -fc na wip | zgodne |
| 209 | BRAMKI-SKRYPT-W-REPO | ✅ | -fc na wip | zgodne |
| 210 | STRAZNIK-JEZYKA-CALOSC | ✅ | -fc na wip | zgodne |
| 211 | CI-CZASY-PO-PARTII | ✅ | -fc na wip | zgodne |
| 212 | CI-VERIFY-K08B | ✅ | -fc na wip | zgodne |
| 213 | KOMENTARZE-PIN-EDB8FB56 | ✅ | -fc na wip | zgodne |
| 214 | CI-BRIDGE-CONTRACT-PODZIAL-CACHE | ✅ | -fc na wip | zgodne |
| 215 | I18N-KLUCZE-DYPLOMACJA | ⏸ | bez gałęzi | zgodne: ⏸ BLOCK 2027-01-01 (brak reguły walidacji) |
| 216 | HARNESS-JEZYK-RESZTA | ✅ | -fc na wip | zgodne |
| 217 | FLAKE-MAPSTATE | ✅ | -fc na wip | zgodne |
| 218 | CI-CACHE-FIXTURE | ✅ | -fc na wip | zgodne |
| 219 | CI-CZASY-PO-PODZIALE | ✅ | -fc na wip | zgodne |
| 220 | CI-CZASY-WINDOWS | ✅ | -fc na wip | zgodne |
| 221 | BRAMKI-POLACZENIE | brak | bez gałęzi | niepodjęte; po integracji bdsm/bsr |
| 222 | BIALE-ZNAKI-WIP | ✅ | -fc na wip | zgodne |
| 223 | RAPORT-WYJATKOW-CI | ✅ | -fc na wip | zgodne |
| 224 | HARNESS-P5-CZERWONE | ✅ | -fc NIE na wip (hcz-fc, a27c2405ca) | DO POTWIERDZENIA: ✅ dotyczy raportu FC, harnessy czerwone |
| 225 | HARNESS-K05B-CI | ✅ | -fc na wip | zgodne |
| 226 | HARNESS-PIN-EDB8FB56-PRZEPIECIE | brak | bez gałęzi | niepodjęte |
| 227 | BRAMKA-JEZYKA-CZAS | ✅ | -fc na wip | zgodne |
| 228 | SPRZATANIE-FIXTURES | ✅ | -fc na wip | zgodne |
| 229 | README-NARZEDZI-LICZBY | ✅ | -fc na wip | zgodne |
| 230 | KOMENTARZE-K08B-LINIE | ✅ | -fc na wip | zgodne |
| 231 | CI-BRIDGE-CACHE-TRAFIENIE | brak | bez gałęzi | niepodjęte; po 214/219 (na wip) |
| 232 | CI-CZASY-CHROMIUM | brak | bez gałęzi | niepodjęte; po 126/127 |
| 233 | OWNED-PURCHASE-PIN-07D2 | brak | bez gałęzi | niepodjęte; po wiringu D3 |
| 234 | REJESTR-D5-STATUSY | ▶ W TOKU | to zadanie | zgodne; zamknięcie po integracji raportu |
| 235 | WYZWALACZE-NOWYCH-BRAMEK | ✅ | -fc na wip | zgodne |
| 236 | BRAMKI-WYBOR-HARNESY-K | ✅ | -fc na wip | zgodne |
| 237 | MAPSTATE-CZEKANIE-NA-ZDARZENIE | ✅ | bez gałęzi | zgodne |
| 238 | TESTY-SPRZATANIE-TMPDIR | ✅ | bez gałęzi | zgodne |
| 239 | REFSCONTAINING-TEST | ✅ | bez gałęzi | zgodne |
| 240 | PIN-CACHE-ZAPIS-ATOMOWY | brak | bez gałęzi | niepodjęte |
| 241 | CI-FIXTURE-POMIAR-PO | brak | bez gałęzi | niepodjęte; po wejściu 218 na wip (jest) |
| 242 | CI-WINDOWS-POMIAR-2 | brak | bez gałęzi | niepodjęte; po 5 zielonych przebiegach Windows |
| 243 | JEZYK-DLUG-D5-PLAN | ✅ | bez gałęzi | zgodne |
| 244 | VERIFY-K08B-NAGLOWEK | ✅ | bez gałęzi | zgodne |
| 245 | CLEAN-BINARIES-BRAMKA | ✅ | bez gałęzi | zgodne |
| 246 | HARNESSY-UI2-NAPRAWA | brak | bez gałęzi | zablokowane zależnością od 224 (-fc nie na wip) |
| 247 | CI-CZASY-PO-PARTII-26 | brak | bez gałęzi | niepodjęte; po partii 26 |
| 248 | BRAMKI-PELNY-BIEG-2 | brak | bez gałęzi | niepodjęte; po 227 |

Uwaga do kolumny „bez gałęzi”: te wiersze nie mają odwołania do gałęzi -fc w treści, więc ich status oceniono z treści i z SHA (dla 78, 86); nie zweryfikowano każdego zdarzenia osobno.

## Proponowane brzmienie zmian (do wykonania przez sesję D5, nie tutaj)

- 34 wiersze „✅ GOTOWE DO INTEGRACJI” → „✅ NA WIP” (lista w §Rozjazdy 1).
- 103: „⏳ … ✅ claude-d5-msrv-no-run-fc” → „✅ NA WIP (merge be769948c)”.
- 186: „▶ W TOKU 2026-12-31” → „✅ ZROBIONE (raport FC r2 na wip)”, po potwierdzeniu przez D5.
- 88: „✅ ETAP 1 (SPIS) GOTOWY. ⏸ Etap 2 …” → znacznik ETAP 1 ✅ / ETAP 2 ⏸.
- 134: zostaje „▶ W TOKU” z dopiskiem o parse5 8.1.1 na frontend-v2 i 8.0.1 w gra/ (decyzja o gra/).
- 14, 147, 156, 224: dopisać „raport na -fc, nie na wip” lub scalić raport.

## Bramki

- `git diff --check` na zakresie zmian (tylko katalog runu): patrz TESTY poniżej.
- Bramka języka `tools/i18n/check-new-code-en.mjs`: uruchomiona na zakresie zmian (plik .md, bez kodu).
- Brak `cargo`, brak `npm`: zmiany nie dotykają kodu.

## Rundy i granice

- RUNDY: 1/10.
- Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano `gra/`, nie zmieniano rejestru ani innych plików niż katalog runu.
- Worktree tematu nie usunięto.

BLOKADY: brak blokad technicznych. Zależności w tabeli (§Niepodjęte) są treściowe. Gałęzie -fc 14, 147, 156, 224 nieobecne na wip — decyzja o scaleniu raportów należy do sesji D5.

NASTĘPNY KROK: Evaluator R1 (weryfikacja tabeli i proponowanych statusów), potem Final Control. Po zaakceptowaniu sesja D5 wprowadza zmiany w rejestrze (to zadanie nie zmienia rejestru).

DEPLOY/PUSH: NIE WYKONANO
