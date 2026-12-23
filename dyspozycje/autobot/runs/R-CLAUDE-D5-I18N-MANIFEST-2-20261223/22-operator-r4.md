# 22-operator-r4 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę względem weba, a linie wyłączone z bramki są policzone, uzasadnione i nie mogą rosnąć po cichu. Runda 4: zakres wyłącznie DECYZJA-4 (12 pinowanych plików DOM z dopisku 11:30 UTC); bez zmian w `src/`.
BAZA: c844ac2bf (gałąź claude-wip/d5-i18n-manifest-2); baza tematu 5e86f9b.

## ZMIANY/COMMIT

Commit tej rundy na gałęzi `claude-wip/d5-i18n-manifest-2` (pełny SHA w polu `commit` wyniku). Allowlista, dodane konkretnymi ścieżkami (bez `git add -A`):

- `src-tauri/frontend-v2/tools/repin-r4-exclusions.json` (nowy): ledger 12 plików, 946 wyłączeń; każda linia ma klasę (`[znak, linia, klasa]`), każda klasa ma uzasadnienie, suma klas = `onlyPortCount`.
- `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.mjs` (nowy): bramka. Ta sama definicja co `overlayDomPorts`: port po `pinnedBytes` minus źródło weba (`git show <pin>:<src>`), wielozbiór linii, porównanie co do linii i znaku.
- `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs` (nowy): 15 testów `node --test`, w tym 11 mutacji.
- `src-tauri/frontend-v2/package.json`: tylko skrypt `check` (dopisano `node tools/verify-repin-r4-exclusions.mjs`).
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json`: tylko tekst `overlayDomPorts.ograniczenieBramki` (wskazuje nowy ledger). Bez zmiany sha, liczb ani wpisów.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/22-operator-r4.md`: ten raport.

Nie zmieniano: `src-tauri/frontend-v2/src/`, `locales/`, `gra/`, `tools/dom-harness/`, `tools/i18n-panels*`, żadnego manifestu poza notą. Pliki 13-final-control-r1.md i 15-evaluator-r2.md nie są w commicie.

## Dlaczego ledger, a nie nowa sekcja w manifeście

Wpisy z DECYZJA-4 leżą już w sekcjach `pin-manifest.json:files`, `repin-ui2-manifest.json` (`overlayPd`, `overlayPortsUI2D`, `portDomRefs`) i `repin-ui3-manifest.json` (`portDomUI3C`, `ui3d.portDom`). Reguła DISJ zabrania drugiego pinu tej samej ścieżki, więc nowa sekcja w `repin-ui3` musiałaby przenieść te wpisy. To osłabiłoby istniejące bramki PIN/DISJ. Ledger wskazuje istniejącą sekcję (pole `sekcja`) i sprawdza, że wpis tam jest, że `src`/`pin` się zgadzają i że sha wpisu zgadza się z ledgerem. Nie przypina plików ponownie.

## Zakres i wynik (12 plików, pomiar na wpisach ledgera)

| plik | wyłączeń | sekcja (pin) | klasy (liczba linii) |
|---|---:|---|---|
| buildModeHud.ts | 31 | ui3 portDomUI3C (9b019a7d8) | komentarze 10, typy 1, importy 14, kod_portu_lokalny 2, katalog_staticCatalog 2, odczyt_pola_dto 1, wyrazenie_logiki_web 1 |
| diploListHud.ts | 15 | ui2 overlayPd (86d510c6) | importy 2, komentarze 1, kod_portu_lokalny 1, odczyt_pola_dto 1, wywolanie_logiki_web 1, wyrazenie_logiki_web 8, struktura_nawiasy 1 |
| diploUiSkin.ts | 11 | pin-manifest files (edb8fb56) | importy 1, kod_portu_lokalny 6, wyrazenie_logiki_web 4 |
| diplomacyAudience.ts | 195 | ui2 overlayPd (86d510c6) | komentarze 45, importy 46, struktura_nawiasy 13, katalog_staticCatalog 3, kod_portu_lokalny 29, kopia_funkcji_z_pinu 14, wyrazenie_logiki_web 15, odczyt_pola_dto 16, wywolanie_logiki_web 14 |
| diplomacyNegotiationModal.ts | 25 | ui2 overlayPd (86d510c6) | komentarze 11, importy 6, struktura_nawiasy 1, typy 2, katalog_staticCatalog 1, wyrazenie_logiki_web 4 |
| diplomacyPanel.ts | 3 | ui2 overlayPd (86d510c6) | kod_portu_lokalny 1, importy 1, wywolanie_logiki_web 1 |
| empireDetailPanel.ts | 146 | ui3 portDomUI3C (9b019a7d8) | komentarze 46, importy 26, katalog_staticCatalog 12, typy 2, kod_portu_lokalny 6, zapytanie_silnika 4, kopia_funkcji_z_pinu 14, struktura_nawiasy 6, odczyt_pola_dto 7, wyrazenie_logiki_web 21, wywolanie_logiki_web 2 |
| entityCards/buildingAdapter.ts | 82 | ui2 overlayPortsUI2D (86d510c6) | komentarze 7, importy 17, struktura_nawiasy 2, typy 6, kod_portu_lokalny 19, katalog_staticCatalog 1, zapytanie_silnika 1, odczyt_pola_dto 10, wywolanie_logiki_web 13, wyrazenie_logiki_web 6 |
| hexContextTooltip.ts | 386 | ui3 portDomUI3C (9b019a7d8) | komentarze 106, importy 50, typy 3, struktura_nawiasy 26, kod_portu_lokalny 39, odczyt_pola_dto 23, wyrazenie_logiki_web 76, wywolanie_logiki_web 63 |
| hud.ts | 39 | ui3 ui3d.portDom (9b019a7d8) | komentarze 12, struktura_nawiasy 6, typy 1, blok_adaptera_pin 17, importy 2, kod_portu_lokalny 1 |
| minimapHud.ts | 4 | ui3 ui3d.portDom (9b019a7d8) | importy 2, katalog_staticCatalog 1, wywolanie_logiki_web 1 |
| unitReplacePicker.ts | 9 | ui2 portDomRefs (86d510c6) | komentarze 6, kod_portu_lokalny 1, odczyt_pola_dto 1, wyrazenie_logiki_web 1 |
| **razem** | **946** | | |

Znak `−` = linia tylko w webie (wyłączenie po stronie weba), `+` = linia tylko w porcie. Każdy wpis ledgera ma klasę; 946 wpisów = 946 linii wielozbioru.

## Jak przypisano klasy (dla Evaluatora)

- Klasy przypisano regułami per linia, nie ręcznie linia po linii. Kolejność: struktura (same nawiasy/puste), komentarz, import (także wieloliniowe bloki importów), typ, `staticCatalog()`, wywołanie z `controller/`, po stronie weba wywołanie symbolu z `game/ map/ render/ types/ data/ audio/`, po stronie weba pozostałe wyrażenie, po stronie portu odczyt pola DTO, po stronie portu pozostałe to `kod_portu_lokalny`. Dwie klasy są wyznaczone po miejscu: `kopia_funkcji_z_pinu` (cztery funkcje w empireDetailPanel, dwie w diplomacyAudience) i `blok_adaptera_pin` (hud.ts, blok z `pin-adapter`).
- Każda klasa ma uzasadnienie opisujące mechanizm. Przy `kopia_funkcji_z_pinu` sprawdzono ciała funkcji po odwróceniu nakładki wobec pinu: formatObywateleLabel i taxForWorkAmount są identyczne; formatWyzwienieLabel ma inlinowany clampPoziomRacji (ta sama formuła, w uzasadnieniu); audienceActionStatusNote i audienceActionBarLockNote różnią się tylko nazwą typu w `Pick<…>` (`AudienceAction` zamiast `AudienceActionBuilt`).
- Bramka sprawdza liczności i spójność uzasadnień, a nie poprawność semantyczną pojedynczej linii. Dlatego przy przeglądzie warto próbkować klasy `kod_portu_lokalny` (hexContextTooltip 39, diplomacyAudience 29, buildingAdapter 19).
- Kilka wyjaśnień dla przeglądu: w hexContextTooltip reguły kwalifikacji ulepszeń są po stronie weba (`−`), a w porcie ich nie ma (wynik z `HexTooltipViewDto.possible`), więc nie ma lustra reguł w UI. W diplomacyPanel nazwa `Sparta · miasto-państwo` jest literałem w danych szkicowych (tylko do wiadomości; to nie jest zmiana tej rundy).

## Bramka: definicja i zakres

`tools/verify-repin-r4-exclusions.mjs` (EXIT 0 tylko gdy wszystkie są spełnione):

- ZAKRES: dokładnie 12 ścieżek z DECYZJA-4, każda raz;
- PIN: wpis istnieje w sekcji `sekcja`, ta sama ścieżka, `src`/`pin`, sha i rozmiar zgodne z ledgerem (dla sekcji repin-ui2 sha wpisu = sha źródła weba, dla pozostałych sha = port);
- SHA: sha256/rozmiar portu po `pinnedBytes` = wpis ledgera;
- WEB: sha256/rozmiar `git show <pin>:<src>` = wpis (brak obiektu git = błąd; `--no-git` = jawny NIE_ZMIERZONO dla WEB/DIFF);
- WYŁĄCZENIA: `onlyPortCount` = liczba wpisów;
- DIFF: wpisy (znak + linia) = wielozbiór port − web; brak wpisu lub wpis martwy = czerwień z nazwą pliku i liczbami;
- KLASY: liczności wpisów per klasa = `reason.klasy`; każda klasa ma uzasadnienie ≥ 40 znaków bez etykiety „pozostałość”; suma klas = `onlyPortCount`.

Podniesienie liczby (K4) przechodzi tylko razem ze zmianą ledgera i uzasadnienia, a bramka czerwieni każdą niezgodność z nazwą pliku i liczbami. To jest zgodne z DECYZJA-3 (porównanie z manifestem, bez osobnego poziomu bazowego).

## Mutacje (tools/verify-repin-r4-exclusions.test.mjs, w pamięci, pliki repo nietknięte)

- M1: linia dopisana do portu bez wpisu → `WYŁĄCZENIA-DIFF src/ui/hud.ts … bez wpisu 1`.
- M2: zmieniony polski literał w porcie (buildModeHud, `Włącz automatyzację…!`) → `SHA … nakładka i18n nie odwraca się`, wpis DIFF nie jest liczony, bo nakładka nie odwróciła tekstu. Zmiana tekstu w `.ftl` idzie tą samą ścieżką (odwrócenie `t()` zmienia się lub przestaje działać), ale nie zmierzono tego bezpośrednio: `pinnedBytes` czyta `locales/` z modułu, nie da się tego podmienić w pamięci.
- M3: kod za znacznikiem `// i18n-overlay` (diplomacyAudience) → `WYŁĄCZENIA-DIFF … ukrytyKodR4`.
- M4: `onlyPortCount` +1 bez linii → `WYŁĄCZENIA … onlyPortCount=5 ≠ wpisów onlyPort 4`.
- M5: klasa wpisu spoza `reason.klasy` → `KLASY … nowa_klasa_bez_powodu … zapisano 0`.
- M6: etykieta „pozostałość” w uzasadnieniu → `UZASADNIENIE … ma etykietę „pozostałość”`.
- M7: suma klas ≠ `onlyPortCount` → `UZASADNIENIE … suma klas` i `KLASY …`.
- M8: martwy wpis (linia, której nie ma w zmianie) → `WYŁĄCZENIA-DIFF … martwych wpisów 1`.
- M9: zmiana portu poza wyłączeniami (wspólna linia importu) → `SHA src/ui/hud.ts`.
- M10: usunięty plik z zakresu → `ZAKRES:`.
- M11: zły wpis sekcji → `PIN src/ui/hud.ts`.
- Dodatkowo: stan bieżący (0 błędów, 12/12 web z git, 946 wyłączeń), kontrola rozmiarów pinnedBytes, `--no-git`.

## K5 — PRZED / PO (ta sama maszyna, równoległe tematy na rdzeniach)

| bramka | PRZED (c844ac2bf) | PO (ta runda) |
|---|---|---|
| `npm run typecheck` | rc 0 | rc 0 |
| `npm run check` | rc 0 (pin 426/0; ui2 4/0; ui3 kopii 12/0, overlayDomPorts 14 plików / 287 wyłączeń) | rc 0 (to samo + `verify-repin-r4-exclusions`: 12 plików, 946 wyłączeń, 0 niezgodnych) |
| `npm run test:i18n` | rc 0 | rc 0 (7/7 pass) |
| `npm run harness:i18n` | rc 0, WYNIK PASS, klucze użyte 4463, brak w en 0, brak w pl 0 | rc 0, WYNIK PASS, to samo |
| `npm run harness:newgame` | rc 0, oczekiwane=124, known_bug=6, nieoczekiwane=0 | rc 0, to samo |
| `node --test $(find src tools -name '*.test.mjs')` | 231 pass / 0 fail / 0 skipped | 246 pass / 0 fail / 0 skipped (+15 testów nowej bramki) |
| `git diff --check` (drzewo vs 5e86f9b) | rc 0 | rc 0 |

Zmiany poza `tools/`, `package.json` i runs/ nie wpływają na wykonanie: `git diff c844ac2bf -- src-tauri/frontend-v2/src src-tauri/frontend-v2/locales gra` jest puste. Cargo nie uruchamiano (brak zmian w Rust), natywnej aplikacji Tauri nie uruchamiano (zakaz z dispatchu), katalog `.target` nie powstał.

## K1 — aktualizacja (rozpoznanie)

- Liczby z r3 bez zmian: 139 plików z `t()` (alias uwzględniony), 103 w manifestach, 36 bez manifestu.
- Dla 12 plików z DECYZJA-4 teraz są liczby wyłączeń i klasy (tabela wyżej). Pozostałe 91 plików z manifestu mają liczby z istniejących bramek (overlayDomPorts 14/287, portDomUI3B 5, kblocks, files, adaptery) bez zmiany.
- Luka K1 bez zmian w tej rundzie: 10 niepinowanych kopii weba z adaptacjami portu (DECYZJA-5: poza tematem, do rejestru) i main.ts (nie jest kopią). Lista z r3, K1.

## K4 — aktualizacja

- Luka 12 plików (r3, sekcja K4) jest zamknięta: każdy z 12 plików ma `onlyPortCount` i klasy, a wzrost jest czerwony z nazwą pliku.
- Pozostaje: 10 niepinowanych plików (DECYZJA-5, do rejestru). Ograniczenie z DECYZJA-3 (porównanie z manifestem, nie z poziomem bazowym) jest zapisane w ograniczeniuBramki i nie jest blokadą.

## K2 / K3 / K6 / K7

- K2: nie dodano drugiego mechanizmu dla plików, które mają już bramkę; ledger obejmuje tylko 12 plików DECYZJA-4.
- K3: bez zmian (onlyPort newGameFlow 467 z r3).
- K6: `gra/` nietknięte (git diff pusty); web czytany tylko przez `git show` pinów zapisanych w manifestach.
- K7: bez zmian w tej rundzie (klasyfikacja 29 literałów newGameFlow z r3).

## Odpowiedzi na ustalenia Final Control r2

- Pkt 1–5: naprawione w r3 (faa7abb38, c844ac2bf), nie powtarzano.
- Pkt 6 (K4 — czerwień przy wzroście): rozstrzygnięte przez DECYZJA-3 (dopisek 11:30 UTC); nie jest już DECISION_REQUIRED.

## Notatki (PASS-WITH-NOTES)

1. Atrybucja commita: polecenie dispatchu podaje `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja systemowa sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wersję systemową (jak w r3) plus linię `Claude-Session`. DECYZJA-6 mówi, że to nie jest podstawa do FAIL; do potwierdzenia przez orkiestrator.
2. Klasy są regułowe (patrz wyżej); bramka sprawdza liczności i uzasadnienia, nie semantykę linii. Przegląd próbkowy zalecany.
3. Mutacja `.ftl` nie została przetestowana bezpośrednio (patrz M2).
4. Poza zakresem tej rundy (DECYZJA-5): 10 niepinowanych kopii z adaptacjami portu oraz różnica zachowania GEN_STATUS (r3, K7) do rejestru.

RUNDY: 4/5 (ta runda; poprzedni werdykt Final Control r2: FAIL, pkt 1–5 naprawione w r3, pkt 6 rozstrzygnięty DECYZJA-3). Limit 5/5 nie został osiągnięty.
NASTĘPNY KROK: Evaluator r4 (weryfikacja ledgera, próbka klas, mutacji i K5 PRZED/PO), następnie Final Control r4 i integracja przez orkiestratora. Bez deployu i pushu.
DEPLOY/PUSH: NIE WYKONANO

## UZUPEŁNIENIE PO OBRONIE r4 (ustalenia Evaluatora r4, pkt 3 i 4; zmierzone w worktree, bez zmiany wyników bramek)

### K3 — miary newGameFlow.ts (wielozbiór linii, port − web; web = `9b019a7d8:gra/src/ui/newGameFlow.ts`, 124356 B)

- PRZED: surowy port `5e86f9b:src-tauri/frontend-v2/src/ui/newGameFlow.ts` (134240 B), bez odwrócenia nakładki: **848** linii.
- PO: `pinnedBytes` (postać odwrócona, 137554 B): **620** linii (zgodnie z sumą 620 z raportu 18).
- `onlyPort` = 467 w `portDomUI3B` to NIE miara względem weba. To miara DELTA względem `portBase` (`dde5e90`): DELTA portBase→port = **474** linie; z nich **7** wyjaśnia zmiana weba `86d510c6→9b019a7d8` (dWeb = 7 linii, sprawdzone: multizbiór równy), a pozostałe **467** to wyjątki `onlyPort` (`onlyPortCount` = 467 = liczba wpisów).

### K1 — metoda liczenia plików z `t()` (opis brakujący w r4)

- Liczba **139 to liczba plików, nie wywołań** (r3, `18-operator-r3.md`: „Pliki z t() (alias uwzględniony): 139”; r4 pkt K1 mówi „139 plików”).
- Metoda (odtworzona w tej rundzie, wynik 139 zgodny): pliki `src/**/*.ts` i `*.tsx` bez plików `*.test.*`, które spełniają jedno z: (a) zawierają wywołanie `t(` (słowo zaczynające się poza `.`, `[A-Za-z0-9_$]`): **108** plików; (b) importują z `i18n` alias `t as tx` albo `t as i18nT` i wywołują ten alias: **31** plików, rozłącznych z (a). Suma **139**. (Korekta r5, ustalenie 7 FC r4: wcześniej podano 109/30; zmierzone 108/31.)
- Wywołań `(t|tryT|tx)(` w `src/**/*.ts(x)`: **4267** wystąpień (`grep -o`), to inna miara i nie jest liczbą 139. Wywołanie `tryT(` nie wchodzi do metody 139.
- Plików z importem z `i18n` (dowolna forma importu): **131**. To osobna miara, nie była użyta do liczby 139.
- Metoda nie zmienia liczb w manifestach ani w ledgerze; jest tylko opisana.

## KOREKTA R5 — port − web dla portDomUI3B (ustalenia 1 i 7 Final Control r4)

Poprzednie liczby K3 w tym raporcie były miarą DELTA względem `portBase` (dde5e90), nie różnicą port − web. Poniżej miara port − web (wielozbiór znakowany, web = `9b019a7d8:gra/src/ui/*`, port = `pinnedBytes`):

| plik | port − web (linii) | onlyPort (delta) | odziedziczone (z bazy) | wylaczeniaRazem | skompensowane pary |
|---|---:|---:|---:|---:|---:|
| src/ui/armyStackHud.ts | 5 | 0 | 5 | 5 | 0 |
| src/ui/siegeMapPanel.ts | 70 | 5 | 67 | 72 | 1 |
| src/ui/unitRecruitCard.ts | 42 | 0 | 42 | 42 | 0 |
| src/ui/newGameFlow.ts | 620 | 467 | 163 | 630 | 5 |
| src/ui/empireDetailTypes.ts | 72 | 0 | 72 | 72 | 0 |
| razem | 809 | 472 | 349 | 821 | 6 |

Odziedziczone = linie port − web, których nie obejmuje onlyPort (różnica port − web minus onlyPort, ze znakiem). Pochodzą z różnicy bazy portu dde5e90 wobec weba 86d510c6 (oraz świadomie nieprzeniesionych zmian weba, onlyWeb), a ta partia ich nie rusza. Każda ma znak, linię i klasę regułową (`odziedziczone`), a liczby per klasa i uzasadnienia są w `odziedziczoneKlasy` i `odziedziczoneUzasadnienia`.

Pary skompensowane: dla 6 linii wpis onlyPort i wpis odziedziczony mają przeciwne znaki i znoszą się w różnicy port − web. Obie strony są w liczniku, więc `wylaczeniaRazem` (821) = |port − web| (809) + 2 × 6 skompensowanych par. Gate sprawdza równość znakowaną per linia, więc ta różnica nie ukrywa linii.

Brakujące w r4 wpisy K3 (pkt 1 FC r4): „153 linie poza licznikiem” dla newGameFlow to uproszczenie (620 − 467). Dokładnie: 163 wpisy odziedziczone w 153 liniach, 5 par skompensowanych. Rozstrzygnięcie: wariant a (domyślny) — linie dopisane do manifestu, bramka DIFF sprawdza port − web = onlyPort + odziedziczone per linia (verify-repin-ui3-copies.mjs), test M13–M16. Wariant b (semantyka delta jako decyzja działu) nie został wybrany.
