> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 25-final-control-r4 — R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Stan mierzony: 033a946a4d95befa43c8463f1c0726aaa9d3f417 (claude-wip/d5-odmiana-reszta), świeży worktree detached, usunięty po pomiarach. Merge-base z bazą 405177390124736a008977205162a0d75717f170 = baza. Zakres: 79 plików, wszystkie w allowliście D4 albo w kategoriach dispatchu. gra/: 0 zmian. src-tauri/src (Rust): 0. WERSJE.md, .github: 0. Uwaga do dispatchu: allowlista podaje src-tauri/frontend-v2/locales/{pl,en}, a realne pliki to locales/{pl,en} w korzeniu repo (współdzielone z civ-i18n i ładowane przez src-tauri/frontend-v2/src/i18n/index.ts). Zmiany są w właściwych plikach.
TESTY: patrz sekcje niżej (tabela K1–K8, bramki, pomiary D1–D5 i W1–W5).
BLOKADY: K8 (CI na gałęzi) NIE WYKONANO, bo wymaga pushu przez dział. Raporty katalogu runs/ nie były czytane (zakres FC); oceniono zarzuty, odpowiedzi, kod, zrzuty i wyniki pomiarów.
RUNDY: 4/5. Runda 5/5 jest ostatnia.
NASTĘPNY KROK: Obrona r5 wg „Ustalenia do naprawy” (pkt 1–7). Po poprawkach FC r5 tylko dla zmienionych punktów.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Orzeczenia per zarzut

| Nr | Orzeczenie | Uzasadnienie (pomiar) |
|---|---|---|
| 1 | NAPRAW | Kod poprawny: `hud.ts:1231` używa `pluralCountSelector(Number(summary), summary)`, manifest PORT-D zgodny (`verify-repin-ui3-copies`: niezgodnych=0). Twierdzenie odpowiedzi „przed i po identyczne dla 3/5, —, 5, 1” jest FAŁSZYWE dla „1” (pkt 1 ustaleń). |
| 2 | NAPRAW | Trzy zrzuty K7/D3 istnieją i pokazują zmianę (tabela K7). Przed dla armii i pracy to web pin, nie baza (zastrzeżenie w tabeli K7). |
| 3 | DO DECYZJI CZŁOWIEKA | Konflikt dispatchu D5 („nowe commity bez nazwy modelu”) z przypomnieniem atrybucji sesji. W zakresie 9 commitów: 6 niesie „Claude Haiku 5.5” (w tym c02e91e53, a9121eb66, 033a946a4), 3 niesie „Claude <noreply@anthropic.com>” (w tym dfbb94204). a9121eb66 jest po wydaniu D5 (be5cdb06e), odpowiedź o nim nie wspomina. Historii nie przepisywać. Wariant trailera rozstrzyga orkiestrator. |
| 4 | NAPRAW | Założenie „n całkowite” jest prawdziwe: `clampLudki` = `Math.max(1, Math.floor(...))` (gra/src/game/manpower.ts:463), `ludekNaLudka` w `gra/data/epoka-ludnosc-manpower.json` to całkowite, Rust `city_ludnosc_absolutna` (recruitment.rs:2122) ma ten sam wzór. Doc-komentarz `pluralCountSelector.ts:11–16` zapisuje założenie. Brak zmiany kodu. |
| 5 | NAPRAW | Pomiar K6 w tabeli poniżej pokazuje dwie pozostałości klasy „liczba + rzeczownik bez selektora”, a odpowiedź deklaruje tylko jedną (pkt 2 ustaleń). |
| 6 | NAPRAW | `hud.ts:1528` = `recruitCountNum: recruitCount`, bez `?? Number.NaN`; `hud.ts:1524` = `recruitCount: number`. Typecheck rc=0, repin ui3 zielony. Ta sama martwa gałąź `?? Number.NaN` zostaje w `empireDetailPanel.ts:4144` (pkt 3 ustaleń). |

---

## 2. Tabela kryteriów końca (K1–K8 i dopiski)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: test na prawdziwym @fluent/bundle i locales/pl; pozycje 0,1,2,5,12,21,22,25 (+ułamek tam, gdzie wywołanie go dopuszcza) dają oczekiwany tekst; czerwony na bazie | Cel: `node --test tools/i18n-plural-odmiana.test.mjs` → 5/5 ok. Baza (ten sam plik testu w worktree 405177390): 5/5 not ok, np. oczekiwane „1 miasto”, faktyczne „1 miast”. Pełny zestaw `node --test` (370 plików testów): 370/370 ok. | SPEŁNIONE (dla 53 kluczy, bo 2 klucze gainslots zostały przywrócone do bazy wg W2; zakres 55 pozycji z raportu 14 nie był weryfikowany przez FC) |
| K2: strażnik czyta src/ i czerwieni przy napisie przechodzącym przez formater zamiast liczby; mutacja | mutA: `k04d-zycie.ts:140` `osobRazemNum: pluralCountSelector(…)` → `osobRazemNum: osobRazem` (cofnięcie W1): `i18n-plural-call.test.mjs` + `i18n-plural-odmiana-formatery.test.mjs` → 14 ok, 1 not ok, rc=1. mutB: `k08e-magazyn.ts:124` → `String(formatManpowerCompact(…))`: 14 ok, 1 not ok, rc=1. Pliki przywrócone z kopii (cmp). | SPEŁNIONE |
| K3: zapis liczby bez zmian (separatory, znak, zaokrąglenie); test 1000, 12345, ułamek | Testy K3 w `i18n-plural-odmiana.test.mjs` zielone na celu (w 370/370). Na bazie czerwone (brak wpisu web dla ng-city-limit-opt). | SPEŁNIONE |
| K4: en 1 / 2 poprawne; parytet kluczy pl/en | Test K4 zielony na celu. `npm run harness:i18n` → WYNIK: PASS; „brak w en: 0; brak w pl: 0”. | SPEŁNIONE |
| K5: różnice w istniejących mechanizmach (i18n-web-divergence.json, liczniki repin), bez wyłączania całych ekranów | `i18n-web-divergence.json`: wpisy kind:"plural" (50, test `i18n-plural.test.mjs` zielony). `npm run harness:newgame` → rc=0; „oczekiwane=139 (ODMIANA_LICZEBNIKA=12), known_bug=6, nieoczekiwane=0, nieaktualne=0”. `verify-repin-ui2-copies`, `verify-repin-ui3-copies`, `verify-repin-r4-exclusions`: niezgodnych=0. Surowe liczby różnic patrz D1. | SPEŁNIONE (mechanizm); zastrzeżenie D1 |
| K6: ponowny przegląd locales/pl grepem; lista pozostałych błędnych = 0 albo jawna z powodem | Grep FC: linie z `{ $zmienna }` i słowem bez selektora w locales/pl: 124 trafienia, w większości skróty („os.”, „jedn.”, „cyw.”, „rekr./szt.”), które nie są błędami. Klasa liczebnik + rzeczownik poza skrótami: (a) `kcs-premiatrashandlo-handlu-aktywn` (ui-city.ftl:181) i `k08d-handel-premiatrashandlo-handlu-aktywn` (ui-city3.ftl:134): „+{ $premiaTrasHandlo } Handlu”, bez zmian względem bazy, zadeklarowane w odpowiedzi. (b) `hd-utrzymanie-jednostek-utrzymani` (ui-hud.ftl:19): „{ $utrzymanieJednos } pkt Pieniądza”, wartość `String(signed(-x))` (hud.ts:1025), bez zmian względem bazy, NIEZADEKLAROWANE w odpowiedzi. | NIESPEŁNIONE: (b) nie jest zadeklarowane; dla (a) powód „do decyzji działu” nie jest technicznym uzasadnieniem (reguła masowych: 1 → mianownik, czyli „Handel”) |
| K7: ≥3 ekrany z liczbą 1 lub 2, przed i po, obejrzane i opisane, ścieżki w raporcie | Oglądnięte pary: (1) kreator, 1280x720 port: `k7c/png-base/k3-cyw-profil-rozwiniety-port-1280x720.png` („93 wskaźników”) → `k7c/png/k3-cyw-profil-rozwiniety-port-1280x720.png` („93 wskaźniki”); web po = baza (md5 identyczne). (2) panel armii, 1280x720: `odm-op-r3/png/r3e/ui2c/web-panel-armia@1280x720.png` („Głód wojska za 2 tur”) → `port-panel-armia@1280x720.png` („za 2 tury”). (3) panel pracy, 1280x720: `web-panel-praca@1280x720.png` („−2 Praca/turę”) → `port-panel-praca@1280x720.png` („−2 Pracy/turę”); różnica pikseli bbox (1058,213)-(1255,263), powiększona. Zrzut bazowy dla (2) i (3) nie istnieje; web pin jest zastępczy, a tekst bazy tych kluczy jest zgodny z web (`edpl-glod-wojska-za-zywnosckarencja`: „… tur”; `edpl-ulepszenia-utrzymanie-upkeep-p`: „Praca/turę”). Brak portu 360x640 dla armii. | SPEŁNIONE z zastrzeżeniem: „przed” dla (2) i (3) to web pin, nie baza |
| K8: przebieg CI na gałęzi | Wymaga pushu przez dział; FC nie pushuje. | NIE WYKONANO (nie mierzalne lokalnie, poza tabelą) |

---

## 3. Bramki (.github/workflows/frontend-v2.yml, po kolei; katalog src-tauri/frontend-v2)

| Krok | Wynik |
|---|---|
| Pobranie pinów webu | Obiekty obecne lokalnie: 86d510c, 9b019a7d, dde5e903, edb8fb56 (`git cat-file -e`), 4/4. |
| `npm ci` | rc=0 (worktree). |
| `node --test` (wszystkie `*.test.mjs` z src i tools) | 370 pass, 0 fail, EXIT 0. |
| `npm run check` | rc=0. self-test 33 pos./15 neg.; check-no-logic-imports trafień 0; verify-pin-copies niezgodnych=0; verify-repin-ui2 niezgodnych=0; verify-repin-ui3 niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0. |
| `npm run harness:i18n` | WYNIK: PASS (klucze w src: 4470; brak w en: 0; brak w pl: 0). |
| `npm run typecheck:harness` | rc=0. |
| `npm run harness:i18n:mutate` | rc=0 (mutacje M19, M20 czerwone, zgodnie z oczekiwaniem). |
| `npm run typecheck` | rc=0. |
| `npm run harness:mapa-duza` | rc=0; consoleErrors 0; clickMismatches 0. |
| `npm run harness:newgame` | rc=0; oczekiwane=139, known_bug=6 (istniejący Q27), nieoczekiwane=0. |
| `git diff --check` (405177390..033a946a4) | rc=0. |

Środowisko: Playwright 1.63.0 z /opt/node-tools (zgodny z PLAYWRIGHT_VERSION) i systemowy Chrome 159 headless. To nie jest dokładnie `playwright install` z CI.

---

## 4. Pomiary D1–D5 i W1–W5

- D1 (liczba różnic jak na bazie; surowe liczby, worktree bazowy vs cel, ten sam pin webu):
  - ui3b: 0 vs 0, rc=1 na obu drzewach (istniejący stan, poza CI).
  - ui3c: 40 vs 40, rc=1 na obu.
  - ui3d: 0 vs 0, rc=0 na obu.
  - ui2c: 562 (baza) vs 560 (cel), rc=1 na obu.
  - ui2f (w harness:newgame): 105 (baza) vs 124 (cel). Wzrost to 12 pozycji ODMIANA_LICZEBNIKA: port pokazuje poprawną formę, a web pin nie. Wg D2 bramką jest harness:newgame z 0 nieoczekiwanych, a ta bramka jest zielona.
  - Wniosek: D1 dosłownie („jak na bazie”) spełnione dla ui3b/ui3c/ui3d, nie dla ui2c i ui2f. Raport musi podać surowe liczby i wskazać D2 jako rozstrzygającą. Status: SPEŁNIONE z zastrzeżeniem.
- D2: harness:newgame rc=0, nieoczekiwane=0. SPEŁNIONE.
- D3: trzy miejsca przed/po (tabela K7). SPEŁNIONE z zastrzeżeniem (przed = web pin dla 2 miejsc).
- D4: wszystkie 79 plików w allowliście (poza ścieżką locales w dispatchu). SPEŁNIONE.
- D5: K8 NIE WYKONANO. Trailery: patrz zarzut 3. CZĘŚCIOWO, DO DECYZJI CZŁOWIEKA.
- W1 (cztery klucze osób): `k04c-wyzywienie-ludnoscabsolutna-osob`, `k04d-zycie-osobrazem-osob`, `k08e-karty-a-osobrazem-osob`, `k08e-magazyn-osobrazem-osob` mają `*Num` z `pluralCountSelector`. Dla skrótu (np. „1,2 tys.”) wybierany jest `*[other]` = „osób”. SPEŁNIONE (test i mutacja A).
- W2 (gainslots): `kcs-gainslots-obywatela-t-gainpeop` (ui-city.ftl:100) i `k08e-magazyn-gainslots-obywatela-t-gainpeop` (ui-city3.ftl:528), pl i en, identyczne z bazą. Wywołania `k03-cards.ts:88` i `k08e-magazyn.ts:71` bez zmian. Brak wpisów plural w `i18n-web-divergence.json`. SPEŁNIONE.
- W3 (NaN): `recruitCountNum` usunięto NaN (hud.ts:1528). `countNum` w `session-map-summary` (main.ts:362): przy NaN tekst „Rust zwrócił mapę 3 × 4 (brak liczby kafli).” identyczny z bazą (Fluent). `zywnoscKarencjaZNum` (empireDetailPanel.ts:4144): gałąź chroniona warunkiem `glodZaTur` (linia 4069), więc NaN jest nieosiągalne. Martwe `?? Number.NaN` zostało. SPEŁNIONE z zastrzeżeniem (pkt 3 ustaleń).
- W4 (tabela przeglądu 55 wywołań): nie da się zmierzyć bez czytania raportu 22 (poza zakresem FC). Częściowo: pięć wywołań `pluralCountSelector` (k04c, k04d, k08e-magazyn ×2, k08e-karty-a) i hud.ts:1231 mają helper Num. NIE ZMIERZONE w całości.
- W5 (test z prawdziwymi formaterami, strażnik): `i18n-plural-odmiana-formatery.test.mjs` używa VALUES = [1, 2, 5, 22, 999, 1000, 1234, 1532, 12003, 1500000] z prawdziwymi formaterami. Mutacja A czerwieni. SPEŁNIONE.

Znak „¤” (poz. 13, ustalenie do zapisania): w porcie występuje w `src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:755` i `:1001` oraz w `locales/pl/ui-diplomacy.ftl:145,172,173,177` jako symbol waluty ogólnej. W `gra/src` nie ma tekstu z „¤” (tylko binaria). Nic nie zmieniano. Ustalenie nie jest zapisane w odpowiedzi.

Pomiar przeglądu `summaryNum` (zarzut 1, dla pełnej jasności):

| Wejście `surowceSummary` | Baza | Cel | Identyczne |
|---|---|---|---|
| „3/5” | Podsumowanie: 3/5 surowców magazynowanych bez alertu | to samo | tak |
| „—” | Podsumowanie: — surowców magazynowanych … | to samo | tak |
| „5” | 5 surowców magazynowanych | to samo | tak |
| „03” | 03 surowców magazynowanych | to samo | tak |
| „0/0”, „12/15”, „1/1” | jak wejście, forma „surowców magazynowanych” | to samo | tak |
| „1” | 1 surowców magazynowanych | 1 surowiec magazynowany | NIE |

Pomiar wykonano prawdziwym @fluent/bundle na `locales/pl/ui-hud.ftl` obu drzew. Wejście „1” nie jest produkowane: jedyny producent (`gra/src/main.ts:18770`) zwraca „ok/total” albo „—”. Zmiana dla „1” jest poprawą, ale odpowiedź deklaruje tożsamość, co jest nieprawdą.

---

## 5. Ustalenia do naprawy (defenseNeeded=true)

1. [zarzut 1, fałszywa teza] Odpowiedź na zarzut 1 i wiersz 47 / sekcja POZOSTAŁOŚĆ w raporcie: zdanie „identyczne … 1” jest fałszywe. Poprawić na: dla „1” forma zmienia się na „1 surowiec magazynowany” (baza „1 surowców magazynowanych”); wejście nieosiągalne z producenta (`gra/src/main.ts:18770`). Kod bez zmian.
2. [K6, niezadeklarowana pozostałość] Dopisać do sekcji K6: `hd-utrzymanie-jednostek-utrzymani` (`locales/pl/ui-hud.ftl:19`, wywołanie `hud.ts:1025`, „pkt Pieniądza” przy liczbie ze znakiem; bez zmian względem bazy). Rozstrzygnąć, czy klucz jest na liście 55 (jeśli tak, K6 jest fałszywe i trzeba zmienić kod). Dla `kcs-premiatrashandlo-handlu-aktywn` i `k08d-handel-premiatrashandlo-handlu-aktywn` („+1 Handlu”) podać powód techniczny (reguła masowych: 1 → mianownik).
3. [W3, martwe NaN i dokumentacja] `src-tauri/frontend-v2/src/ui/empireDetailPanel.ts:4144`: `zywnoscKarencjaZNum: e.zywnoscKarencjaZaTur ?? Number.NaN` jest martwe (gałąź chroniona warunkiem z linii 4069). Usunąć `?? Number.NaN` jak w hud.ts (albo dopisać komentarz). Dopisać do raportu: `countNum` w main.ts:362 przy NaN daje tekst identyczny z bazą (zmierzone), a zywnosc jest nieosiągalne.
4. [D1, surowe liczby] Raport musi podać surowe liczby różnic (ui2f 105 → 124; ui2c 562 → 560; ui3b 0/0; ui3c 40/40; ui3d 0/0) i wskazać D2 (harness:newgame, 0 nieoczekiwanych) jako bramkę. ui2c, ui3b, ui3c mają rc=1 także na bazie (stan istniejący, poza CI).
5. [K7, przed] W raporcie zaznaczyć, że „przed” dla armii i pracy to web pin (nie baza), i że tekst bazy tych kluczy jest zgodny z web. Brak portu 360x640 dla armii zostaje jako zastrzeżenie.
6. [¤, poz. 13] Zapisać ustalenie o znaku „¤” (pkt w sekcji „Znak ¤” wyżej).
7. [zarzut 3, decyzja orkiestratora] Trailery: zakres tematu ma commity z nazwą modelu także po wydaniu D5 (a9121eb66, c02e91e53, 033a946a4). Decyzja wariantu należy do orkiestratora (DO DECYZJI CZŁOWIEKA). Historii nie przepisywać.

Uwagi (bez wymogu poprawki):
- Allowlista dispatchu: ścieżka locales. Poprawić dispatch, nie kod.
- K8 NIE WYKONANO (wymaga pushu przez dział).
- Raportów katalogu runs/ FC nie czytał. Poprawność tekstu raportów 22/24 (K7, K6, W4) nie została zweryfikowana.

---

## 6. Wskazówka dla orkiestratora

Kod zachowuje się poprawnie we wszystkich zmierzonych przypadkach (K1–K5, W1–W3, W5 zielone; mutacje czerwone; bramki CI zielone). Punkty 1–6 dotyczą raportu, dokumentacji i jednej martwej gałęzi kodu. Pozostają jako FAIL, bo fałszywa teza jest podstawą do FAIL (pkt 1) i K6 nie jest zamknięte (pkt 2). Runda 5/5 jest ostatnia.
