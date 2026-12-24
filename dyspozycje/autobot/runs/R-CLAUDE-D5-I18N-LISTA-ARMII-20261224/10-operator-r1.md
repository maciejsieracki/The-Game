# 10-operator-r1 — R-CLAUDE-D5-I18N-LISTA-ARMII-20261224 (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224
GOAL: W wersji angielskiej gracz widzi angielskie nazwy jednostek wszędzie tam, gdzie gra dziś je pokazuje; wersja polska się nie zmienia.
ZMIANY/COMMIT: commit 8e7ca477bcd4250280d5bc925f57eecee3a5e5e7 na gałęzi claude-wip/d5-lista-armii (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-lista-armii), baza BAZA ccc7fe6bc. Allowlista zachowana: locales/en/data.ftl; src-tauri/frontend-v2/src/ui/{engineTextKeys,hexInfoPanel,cityAttackChoice}.ts; src-tauri/frontend-v2/src/controller/{cameraFocusPanels,hexInfoPresenter}.ts; src-tauri/frontend-v2/src/main.ts (przekazanie tryT); testy obok; src-tauri/frontend-v2/tools/** (narzędzie, manifest, nowe testy); runs/<ID>. Brak zmian w Rust, workflow i gra/. armyListHud.ts nie wymagał zmiany kodu: pokazuje a.name i a.metaLine, które przychodzą już przetłumaczone.
TESTY: (szczegóły w sekcji „Pomiary” i „Bramki”)
BLOKADY: brak blokad wykonawczych. Uwagi: (1) check-new-code-en.mjs w trybie error (domyślny) zgłasza 25 trafień, wszystkie to polskie literały danych w testach i fixturach (nazwy jednostek jako wejście i oczekiwany tekst PL); CI używa --mode warn, exit 0. (2) Manifest repin-ui3 (cityAttackChoice.ts) zmieniony świadomie: bez tego `npm run check` jest czerwony, patrz „Odchylenia”. (3) A9 (CI po pushu) NIE WYKONANO, zgodnie z dispatchem nie jest powodem DECISION_REQUIRED.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (runda 1) na commicie 8e7ca477b, potem Obrona/Final Control wg dispatchu. Dział: przegląd tabeli PL → EN poniżej (A4).
DEPLOY/PUSH: NIE WYKONANO

## 1. Źródła typeId (NAJPIERW 1)

- `rust-port/engine/data/units.json`, pole `Jednostka`: 75 wartości, wszystkie unikalne (typeId = klucz typu, PL nazwa wyświetlana). Wartości są unikalne także po slugowaniu (`dataSlug`), więc klucze `data-unit-<slug>` nie kolidują.
- Jednostki specjalne cywilizacji: `production.ts` (`findUnit(data, name)`, `id: specialUnit.Jednostka`) biorą typeId z units.json. `civs.json` „Jednostka specjalna” zawiera teksty typu „Falanga (Hoplita)”, „Legion (Legionista)”, które nie są typeId (nie ma ich w units.json). Poza zakresem tematu, zgłoszone jako obserwacja.
- Barbarzyńcy: `gra/src/game/barbarians.ts` (`unitTypeId: 'Wojownik'`) i `rust-port/engine/src/domain/barbarians.rs:345` (`unit_type: "Wojownik"`). Oba to wartości z units.json.
- Zapisy gry: w repo nie ma pliku zapisu z typeId; w `rust-port/engine/src` nie ma innych literałów typu jednostki (poza „Wojownik”, „Łucznik” itp. w testach). Nie zbadano zapisów poza repo.
- Fixtury testów renderera używają małych liter (`lucznik`, `wojownik`); to dane testowe, nie typy silnika.

## 2. Miejsca pokazujące typeId w modułach osiągalnych z main.ts (NAJPIERW 2)

Osiągalność: narzędzie `tools/i18n-dto-text-fields.mjs` (82 pliki ts/tsx osiągalne, bez zmian przed i po).

| Miejsce | Co pokazuje | Stan |
|---|---|---|
| controller/cameraFocusPanels.ts `armyEntries` (name, ×N, metaLine) | nazwa stosu, „Nazwa ×N”, lista typów w stosie mieszanym | przetłumaczone (`unitTypeDisplay`) |
| ui/armyListHud.ts :215-216, :289-292, :185-194 (title, aria-label, tekst) | a.name, a.metaLine | bez zmian kodu; wartości przychodzą przetłumaczone |
| sortowanie listy armii (cameraFocusPanels `localeCompare(getLanguage())`) | sortowanie po nazwie pokazywanej | zgodne (sort po a.name, czyli po nazwie w języku) |
| ui/hexInfoPanel.ts :155 (hex-units), :164 (hex-field-power-unit) | typ i właściciel na heksie, moc pola | przetłumaczone (tryT w opcjach) |
| ui/cityAttackChoice.ts :203 | „Atakujesz jednostką …” | przetłumaczone |
| controller/cityAttack.ts :165 | mapowanie danych do ctx | bez wyświetlania, bez zmian |

Poza zakresem (nieosiągalne z main.ts; tylko lista): ui/siegeMapPanel.ts:272 (`atakujacy.typeId`), ui/postBattleSummary.ts:189 i :252 (`u.typeId`), ui/armyStackLabel.ts (wariant po nazwie typu), ui/unitReplacePicker.ts:19 (komentarz), ui/cityPanel/k06b-jednostki.ts i k08b/k08c (etykiety rekrutacji `unitLabel`; w osiągalnym kodzie nie ustawiane). Nie zbadano źródła `item.label` w tych panelach.

Miejsca, w których typeId zostaje (klucz lub wejście silnika): `unitTypeId` w ArmyListEntry (karta generyczna), `FrameUnit.typeId` jako wejście `armyEntries`, ikony, `cityAttack.ts` mapowanie, wszystkie komendy do silnika.

## 3. Pomiar PRZED i PO (inwentarz tools/i18n-dto-text-fields.mjs)

- PRZED (b2aade075 = baza z dispatchem): „poza inwentarzem” = 106; klasy a=29 b=9 c=7 d=13 e=10 f=248, suma 316, poza inwentarzem 15.
- PO (8e7ca477b): „poza inwentarzem” = 100; klasy a=30 b=10 c=7 d=17 e=10 f=248, suma 322, poza inwentarzem 21. Zmiana: +6 pól wpisanych w sekcji 5 (ArmyListEntry.name i metaLine, FrameUnit.typeId, OwnerLabel.label klasa d; NewGameFlowConfig.startNotice klasa b, startBlockedReason klasa a).
- Uwaga: Final Control r5 podał 96 na commicie e93633b; baza b2aade075 ma już kolejne commity i daje 106. Nagłówek narzędzia zaktualizowany do obu liczb.

Czasy (dispatch: porównuj w tych samych warunkach): `harness:i18n` wall 2171 ms, CPU 2697 ms (budżet 60000 ms, WYNIK PASS). `harness:mapa-duza` razem 247 ms (informacyjnie). Pomiary wykonane na współdzielonej maszynie, bez porównania z bazą.

## 4. Kryteria końca (A1–A9)

- A1: `src/ui/engineTextKeys.ts`: `unitTypeKey` (`data-unit-<slug>`) i `unitTypeDisplay(tryT, typeId)` (wzór `civNameDisplay`). 75 kluczy w `locales/en/data.ftl`. Nieznana wartość pokazuje typeId. SPEŁNIONE.
- A2: helper użyty w cameraFocusPanels (nazwa, ×N, metaLine), hexInfoPanel (hex-units i field-power), cityAttackChoice. Sortowanie po wyświetlanej nazwie. SPEŁNIONE (dla osiągalnych miejsc, patrz §2).
- A3: PL znak w znak (test `PL: the same places...` i `A3:` w `tools/dom-harness/unit-names.test.mjs`, `A3` w `unit-type-names.test.mjs`). Identyfikator do silnika i klucze ikon pozostają typeId (`armyTypeIds` równe we wszystkich językach). SPEŁNIONE.
- A4: tabela PL → EN poniżej; brytyjska pisownia (test), jedna nazwa na typ (test), zgodność z `data-civ-unit-*` i `uic-*` dla tych samych typów (test). Wartości z `data-civ-unit-*` zachowane: Impi, Jeździec chiński (Chinese horseman), Medjay (Pharaoh's Guard), Royal Guard of Sumer, Cappadocian chariot, Guard of Ishtar, Assyrian archer, Tyrian swordsman, Gatekeeper of Harappa, Druzhinnik, Soldurii. SPEŁNIONE.
- A5: test zupełności (`A5: every typeId of units.json has an EN key`) czyta units.json; brak klucza = czerwony. Mutacja: usunięcie `data-unit-impi` w locales/en/data.ftl → 2 testy czerwone (A5, A4). SPEŁNIONE.
- A6: testy EN/PL/nieznany typ dla listy armii, panelu pola i okna ataku w prawdziwych modułach (bundle esbuild jak w innych harnessach, jsdom); przełączenie EN → PL → EN; test `main.cameraFocus` (EN „Scout” po `choose('en')`). Mutacje czerwienią: M1 helper (typeId) → 2 testy; M2 armia (typeId w typeName) → 1; M3 panel pola → 1; M4 okno ataku → 1; M5 klucz EN → 2. Każda mutacja cofnięta z kopii, cmp zgodny. SPEŁNIONE.
- A7: F3, F4, F5 z Final Control r5 poz. 43, sprawdzone na aktualnym kodzie:
  - F3 (nit): nagłówek `_opis` spoza-inwentarza wyjaśnia wpisy RivalsState (pole zagnieżdżone `[]`, nie `owner.field`); OwnerLabel.label dopisany jako klasa d (tłumaczony przez localizeOwnerLabel). Nagłówek narzędzia (sekcja 6) podaje liczby 96/106/100 i 21 wpisów.
  - F4 (nit): częściowo nieaktualne. `startNotice` JEST ustawiany w `main.ts:585` (`t('start-notice')`), więc klasa b. `startBlockedReason` nigdzie nie jest ustawiane: klasa a (martwa ścieżka), wpis w spoza-inwentarza.
  - F5 (nit): nazwa testu `language switch` zmieniona na opisującą to, co test sprawdza (render EN, PL, EN; redraw zdarzenia pokrywa harness:i18n).
  SPEŁNIONE.
- A8: bramki poniżej, wszystkie zielone; repin-ui2c, ui3c, ui3d: różnic = 0. SPEŁNIONE (z uwagą o manifeście).
- A9: CI po pushu NIE WYKONANO.

## 5. Bramki (A8 + dispatch)

Na worktree (rc / wynik):
- `npm run typecheck` rc=0; `npm run typecheck:harness` rc=0.
- `npm run check` rc=0 (po re-pinie cityAttackChoice, patrz „Odchylenia”).
- `npm run test:i18n` rc=0.
- `node --test $(find src tools -name '*.test.mjs')`: 627 testów, 626 pass, 0 fail, 1 skipped (pre-existing „measurement … SKIP on demand”).
- `npm run harness:i18n` rc=0 (WYNIK PASS; klucze użyte w src: 4496, brak w en: 0, brak w pl bez data-*: 0).
- `npm run harness:newgame` rc=0; `npm run harness:mapa-duza` rc=0.
- `run-repin-ui2c.mjs`, `run-repin-ui3c.mjs`, `run-repin-ui3d.mjs` z `--web-dir` = `git archive 9b019a7d8 gra/src gra/data`: różnic = 0 (ui2c: 752 wektorów; ui3c: 696 przypadków, PIX różnych 0; ui3d: 282 kroki, PIX różnych 0).
- `node tools/i18n-dto-text-fields.mjs` rc=0.
- `tools/i18n/check-new-code-en.mjs --base ccc7fe6bc --mode warn` rc=0; `--mode error`: 25 trafień, wszystkie literały PL w testach i fixturach (żadnego komentarza PL w nowym kodzie; test `check-new-code-en.test.mjs` 60/60).
- `git diff --check`: czysty.
- Cargo: nie uruchamiano (brak zmian w Rust); brak katalogu CARGO_TARGET_DIR do usunięcia. Aplikacja natywna Tauri: nie uruchamiana. gra/: nie zmieniane.

## 6. Odchylenia od dispatchu (do wiadomości orkiestratora)

1. Manifest `tools/repin-ui3-manifest.json` (overlayDomPorts, cityAttackChoice.ts): po zmianie `npm run check` był czerwony (zmieniony import i linia nazwy typu łamią odwrócenie nakładki i18n, więc sha256 nie zgadza się z pinem). Dodano 4 wyłączenia (2 importy: klasa `importy_dto_uslugi`; 2 linie: klasa `nazwa_typu_jednostki`), zaktualizowano sha256/bytes (re-pin portu), onlyPortCount 6 i uzasadnienia. Linia `import { tryT }` jest osobną linią, bo `t` musi zostać w formie rozpoznawanej przez `reverseImports` (`import { t } from '../i18n'; // i18n-overlay`). To decyzja wykonawcza portu, nie zmiana progu ani produktu, ale orkiestrator powinien ją zobaczyć.
2. Test `unitTypeNames` przeniesiony do `tools/dom-harness/unit-type-names.test.mjs` (plik w `src/` czytał `rust-port/engine/data/units.json`, co łamie `check-no-logic-imports`).
3. Trailery commita: dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`; użyto atrybucji wskazanej w instrukcjach systemowych sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`) oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`.
4. Nazwy EN dla uThulwana i iButho bez CamelCase („Uthulwana (White Shields)”, „Ibutho with iklwa”): wykrywacz nazw kodowych w `i18n-nazwy-z-kodu` oflagował oryginalną pisownię.
5. Zmieniono trzy istniejące testy, bo ich oczekiwania opierały się o stare wartości: `main.cameraFocus.test.mjs` (EN „Zwiadowca” → „Scout”), `hexInfoPanel.test.mjs` (regex wywołania `presentHexInfo` z `tryT`), `verify-repin-ui3-copies.test.mjs` (liczba wyłączeń 287 → 291).

## 7. Tabela PL → EN (A4, do przeglądu przez dział)

Klucz: `data-unit-<slug>`; wartości zapisane w `locales/en/data.ftl`. Dwie pozycje (uThulwana, iButho) mają wersje bez CamelCase, jak w punkcie 5.4.

| PL (typeId) | EN |
|---|---|
| Wojownik | Warrior |
| Procarz | Slinger |
| Oszczepnik | Javelineer |
| Łucznik | Archer |
| Zwiadowca | Scout |
| Włócznik | Spearman |
| Wojownik z mieczem i tarczą | Warrior with sword and shield |
| Rydwan (woły) | Ox chariot |
| Konnica | Cavalry |
| Galera | Galley |
| Falanga | Phalanx |
| Hieros Lochos (Święty Zastęp) | Sacred Band |
| Hastati | Hastati |
| Triari | Triarii |
| Jeździec chiński | Chinese horseman |
| Hu Ben Wei (Gwardia Tygrysa) | Tiger Guard |
| Impi | Impi |
| Oszczepnik Zulu (Izijula) | Zulu izijula thrower |
| uThulwana (Białe Tarcze) | Uthulwana (White Shields) |
| Wojownik z maczugą (Chaska) | Mace warrior (Chaska) |
| Wojownik z toporem | Axe warrior |
| Procarz (Huaracoc) | Huaraca slinger |
| Oszczepnik (Estólica) | Atlatl thrower |
| Królewska Gwardia | Royal Guard |
| Rydwan konny | Horse chariot |
| Łucznik egipski | Egyptian archer |
| Rydwan egipski | Egyptian chariot |
| Wojownik z khopesh | Khopesh warrior |
| Medżaj (Gwardia Faraona) | Medjay (Pharaoh's Guard) |
| Łucznik nubijski | Nubian archer |
| Łucznik sumeryjski | Sumerian archer |
| Rydwan sumeryjski | Sumerian chariot |
| Włócznik sumeryjski | Sumerian spearman |
| Gwardia Królewska Sumeru | Royal Guard of Sumer |
| Wojownik mykeński | Mycenaean warrior |
| Rydwan mykeński | Mycenaean chariot |
| Wojownik Sherden | Sherden warrior |
| Halabardnik Shang | Shang halberdier |
| Rydwan Shang | Shang chariot |
| Łucznik akadyjski | Akkadian archer |
| Gaesatae | Gaesatae |
| Soldurii | Soldurii |
| Rydwan celtycki | Celtic chariot |
| Wojownik germański | Germanic warrior |
| Berserker germański | Germanic berserker |
| Taran | Ram |
| Taran okuty | Iron-shod ram |
| Katapulta | Catapult |
| Wieża oblężnicza | Siege tower |
| Wojownik tyrreński | Tyrrhenian warrior |
| Wojownik szekelesz | Szekely warrior |
| Konnica lancowa asyryjska | Assyrian lance cavalry |
| Konnica łucznicza asyryjska | Assyrian horse archer |
| Łucznik asyryjski | Assyrian archer |
| Drużynnik | Druzhinnik |
| Jeździec z oszczepami | Javelin horseman |
| Strażnik bram Harappy | Gatekeeper of Harappa |
| Piechota induska | Indus infantry |
| Garnizon Harappy | Harappan garrison |
| Rydwan Kapadokijski | Cappadocian chariot |
| Piechota hetycka | Hittite infantry |
| Gwardia hetycka | Hittite guard |
| Gwardia Ishtar | Guard of Ishtar |
| Wojownik babiloński | Babylonian warrior |
| Piechota neobabilońska | Neo-Babylonian infantry |
| Tyrski miecznik | Tyrian swordsman |
| Wojownik fenicki | Phoenician warrior |
| Gwardia Tyreńska | Tyrian guard |
| Thorakites | Thorakites |
| Evocati | Evocati |
| iButho z iklwa | Ibutho with iklwa |
| Gwardzista z champi | Champi guard |
| Wojownik z żelaznym khopesh | Iron khopesh warrior |
| Mur tarcz (Sargonid) | Shield wall (Sargonid) |
| Miecznik galijski | Gallic swordsman |

Uwaga do przeglądu: „Jeździec chiński” z `data-civ-unit-jezdziec_chinski` ma w EN „Chinese horseman” (zgodne). Nazwy kulturowe (Estólica → Atlatl thrower, Huaracoc → Huaraca slinger) to propozycje wykonawcze; dział może je zmienić w jednym miejscu (locales/en/data.ftl).
