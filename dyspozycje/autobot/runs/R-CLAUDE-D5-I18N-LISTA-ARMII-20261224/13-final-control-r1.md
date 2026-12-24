> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-I18N-LISTA-ARMII-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224
GOAL: W wersji angielskiej gracz widzi angielskie nazwy jednostek tam, gdzie gra dziś pokazuje typeId (lista armii, panel pola, okno ataku, ⓘ); wersja polska się nie zmienia.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: 83b73c6de3512673010048c7f684f8f637c67a44 (gałąź claude-wip/d5-lista-armii). Baza ccc7fe6bcd212633027ace5abf2e7081d62fdab3, merge-base = baza. Zakres 25 plików, wszystkie w allowliście; 0 plików w gra/, rust-port/, src-tauri/src. Worktree FC (fc-18N-LISTA-ARMII-20261224-r1, detached 83b73c6de) utworzony i usunięty. Ten raport jest jedynym zapisem (untracked, bez commita).
TESTY: patrz tabela K1 i rozstrzygnięcia zarzutów poniżej.
BLOKADY: (1) Raport Operatora 10-operator-r1.md §2 i §6 nadal twierdzi, że armyListHud nie wymagał zmiany. Obrona to przyznaje. Teza jest fałszywa, a korekta należy do Operatora r2. Nie czytałem katalogu raportów (ograniczenie zadania); tezę przyjmuję z zarzutu 1 i odpowiedzi Obrony. (2) Kryterium A7 (F4) nie jest w pełni spełnione, patrz finding 2. (3) A9 (CI po pushu) poza zakresem tej rundy, nie jest powodem DECISION_REQUIRED. (4) Harnessy repin-ui2c/ui3c/ui3d nie przechodzą na snapshocie origin/main (brak loadera .webp i katalogu audio/utwory/zelazo w drzewie gita), ale przechodzą na pinie webu 9b019a7d8 (webRev z manifestu), więc to ograniczenie środowiska, nie kodu tematu.
RUNDY: 1/5
NASTĘPNY KROK: Operator r2 (ta sama gałąź i ID): korekta §2/§6 raportu r1 (finding 1), finding 2 i finding 3. Potem Evaluator i Final Control r2 z tym samym ID. Przed integracją wymagana korekta raportu.
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcia zarzutów

Zarzut 1 (armyListHud.ts aria-label ⓘ, surowy typeId w EN): NAPRAW
- Kod: armyListHud.ts:232 `cardBtn.setAttribute('aria-label', … + (a.unitTypeName ?? a.unitTypeId))`. Pole unitTypeName (armyListHud.ts:42) ustawiane w cameraFocusPanels.ts:141 (`typeName(lead.typeId)`). unitTypeId zostaje argumentem onOpenUnitCard (armyListHud.ts:236). Zgodne z odpowiedzią Obrony.
- Test: tools/dom-harness/unit-names.test.mjs asercje EN „Open unit card Archer / Chinese horseman / Tajemnicza jednostka” i PL „Otwórz kartę jednostki Łucznik / Jeździec chiński”. Zielone: 4/4.
- Mutacja (sed: aria-label na a.unitTypeId, na kopii pliku): test EN czerwony, `ⓘ labels: Open unit card Łucznik | … | Open unit card Jeździec chiński`. Przywrócenie z kopii: sha256 d6739226bee87b31 (zgodny z odpowiedzią), 4/4 zielone, git status czysty.
- Otwarte: korekta raportu Operatora r1 §2/§6 (finding 1).

Zarzut 2 (dowód cytuje src/ui/unitTypeNames.test.mjs; nit): NAPRAW
- grep `src/ui/unitTypeNames` w tools/i18n-dto-text-fields.spoza-inwentarza.json: 0 trafień. grep `tools/dom-harness/unit-type-names.test.mjs`: 2 trafienia (linie 146 i 173). JSON poprawny (JSON.parse OK). Wpis ArmyListEntry.unitTypeName dodany (linia 159–164, klasa d). `node tools/i18n-dto-text-fields.mjs` EXIT 0.

Zarzut 3 (test A5 „added without a key” nie czyta units.json; przypięcie 75; nit): NAPRAW (nit otwarty, finding 3)
- Test z tools/dom-harness/unit-type-names.test.mjs: test A5 na realnej liście (`missingEnKeys(typeIds)` z units.json, `typeIds.length > 0`) zielony. Test „added” sprawdza `missingEnKeys([...typeIds, added])` deepEqual [added]. Przypięcie 75 usunięte z asercji.
- Nit: tytuł testu A1 nadal mówi „slugs of the 75 types are distinct”. Asercji nie ma, ale to przypięcie w nazwie.

Zarzut 4 (verify-repin-ui3-copies.test.mjs:102 przypina wyłączeń=291; nit; czy to adaptacja, a nie poluzowanie): NAPRAW. Potwierdzam adaptację.
- Przypięcie liczby usunięte: test:103 ma `wyłączeń=\d+`, `niezgodnych=0` zostaje. git diff verify-repin-ui3-copies.mjs: 0 linii (bramka bez zmian).
- Wyłączenia: 287 w bazie (ccc7fe6bc) → 295 na HEAD. Przyrost 8 = armyListHud onlyPort 20→24 (pole_nazwy_typu 2 + nazwa_typu_jednostki 2) + cityAttackChoice onlyPort 2→6 (importy_dto_uslugi 2 + importy_i18n_nazwy 2 + nazwa_typu_jednostki 2). Suma klas = onlyPortCount w obu wpisach.
- Każda nowa klasa ma uzasadnienie opisujące realną różnicę portu do webu (i18n w porcie, web nie ma tej nakładki). Wynik weryfikatora: `overlayDomPorts plików=14 web_sprawdzone=14 wyłączeń=295` oraz `niezgodnych=0`, EXIT 0.
- Brak stałej wzrostu w weryfikatorze (grep: brak 287/295/291/MAX/baseline). Przypięcie liczby było tylko w teście. Gate wzrostu pozostaje w testach M1, M4 i M5 (25/25 zielone). Skutek uboczny: nowe wyłączenia z uzasadnieniem przechodzą bez zmiany testu. Zgodne z regułą dispatchu „nie przypinaj liczb”.

## Tabela K1 (kryteria końca z dispatchu, pomiar na 83b73c6de)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| A1 helper w ui/engineTextKeys.ts (wzór civNameDisplay) | grep: `export const unitTypeDisplay` engineTextKeys.ts:55; `dataText(tryT, unitTypeKey(typeId), typeId)` | spełnione |
| A1 klucz data-unit-* dla każdego typeId z units.json (75) | node --test unit-type-names.test.mjs, test A5 realnej listy: ok. Mutacja: usunięty `data-unit-lucznik` → czerwony („no EN key for: Łucznik”); po przywróceniu cmp identyczny z oryginałem | spełnione |
| A1 nieznana wartość → tekst silnika (K4) | test K4 i test EN „Tajemnicza jednostka” ok | spełnione |
| A2 helper w osiągalnych miejscach z NAJPIERW 2 | Graf importów od src/main.ts (98 modułów, skrypt w scratchpadzie): osiągalne i zmienione: armyListHud (aria-label :232), cameraFocusPanels (name, metaLine, ×N), hexInfoPanel (:159, :168), cityAttackChoice (:205). Nieosiągalne i poza zakresem: siegeMapPanel.ts:272, postBattleSummary.ts:252, armyStackLabel.ts, unitReplacePicker.ts | spełnione dla osiągalnych |
| A2 „×N” i lista typów w stosie | test EN: `Archer ×2`, metaLine `Archer, Warrior` | spełnione |
| A2 sortowanie wg nazwy pokazywanej | cameraFocusPanels.ts:154 `a.name.localeCompare(b.name, getLanguage())`, name to nazwa z tryT | spełnione |
| A2 aria-label ⓘ (wymóg z zarzutu 1) | test EN/PL + mutacja (patrz zarzut 1) | spełnione po naprawie |
| A3 PL znak w znak bez zmian | test PL: `Łucznik ×2`, `Jeździec chiński`, `Otwórz kartę jednostki Łucznik` ok | spełnione |
| A3 typeId do silnika i jako klucz to nadal typeId | test A3: armyTypeIds równe w en/pl/back | spełnione |
| A4 jedna nazwa na typ, bez duplikatów, pisownia brytyjska | test A4: dup=[], regex US-spelling=[] | spełnione (mierzone testem) |
| A4 zgodność z data-civ-unit-* i uic-* | test A4: 11 slugów civ i 4 pary uic | spełnione częściowo (tylko wskazane pary) |
| A4 tabela PL→EN do przeglądu działu, historyczność nazw | nie mierzalne automatycznie | nie da się zmierzyć → DO DECYZJI CZŁOWIEKA (dział) |
| A5 nowy typ bez klucza czerwieni | test A5 realnej listy + mutacja usunięcia klucza (czerwony) | spełnione |
| A6 testy EN/PL/nieznany dla listy, panelu i okna ataku | node --test unit-names.test.mjs + unit-type-names.test.mjs: 11/11 ok (jsdom, nie przeglądarka) | spełnione |
| A6 przełączenie języka odświeża napisy | test „language switch: EN → PL → EN”: back == en | spełnione |
| A6 mutacja czerwieni | mutacja aria-label (czerwony) i mutacja klucza A5 (czerwony) | spełnione |
| A7 F3 opis liczby wpisów, bez przypinania | `node tools/i18n-dto-text-fields.mjs` → „poza inwentarzem … : 100”, zgodne z opisem w nagłówku. Liczba 106 na b2aade075 nie została ponownie zmierzona | spełnione (106 nieponowione) |
| A7 F4 martwe pola startNotice i startBlockedReason | startNotice ma producenta: src/main.ts:585 (`startNotice: t('start-notice')`). startBlockedReason nie ma producenta w src (typ newGameFlow.ts:557, odczyt :2469–2479, ustawiane tylko w harnessie) | niespełnione częściowo (startBlockedReason), finding 2 |
| A7 F5 nazwa testu „language switch” | rivalsPanel.test.mjs:100 przemianowany na wariant render-only; unit-names.test.mjs:116 opisuje prawdziwe przełączenie | spełnione |
| A8 node --test (wszystkie *.test.mjs/ts w src i tools) | 627 testów: pass 626, fail 0, skipped 1 (EXIT 0) | spełnione |
| A8 npm run check | EXIT 0 | spełnione |
| A8 npm run test:i18n | EXIT 0 | spełnione |
| A8 npm run typecheck | EXIT 0 | spełnione |
| A8 npm run typecheck:harness | EXIT 0 | spełnione |
| A8 npm run harness:i18n | EXIT 0 | spełnione |
| A8 npm run harness:newgame | EXIT 0 | spełnione |
| A8 npm run harness:mapa-duza | EXIT 0 | spełnione |
| A8 harness:repin-ui2c / ui3c / ui3d („bez różnic”) | Na webie pinowanym 9b019a7d8 (`git archive 9b019a7d8 gra/src gra/data`): EXIT 0 każdy. ui2c: różnic=0 (752 wektorów). ui3c: różnic=0, 14/14 asercji. ui3d: różnic=0, 40/40. Na snapshocie origin/main EXIT 2 (brak loadera .webp, brak audio/utwory/zelazo) | spełnione (na pinie webu) |
| A8 tools/i18n/check-new-code-en.mjs --base ccc7fe6bc | EXIT 0, mode=warn, 27 trafień na 370 dodanych linii | spełnione z uwagą, finding 4 |
| A8 git diff --check ccc7fe6bc 83b73c6de | pusty wynik, EXIT 0 | spełnione |
| A9 przebieg CI po pushu | nie wykonywano w tej rundzie (przez dział po pushu) | nie da się zmierzyć w tej rundzie (poza zakresem, nie DECISION_REQUIRED) |
| GRANICE: bez zmian w gra/ i Rust, bez push/PR/merge | git diff --name-only ccc7fe6bc..83b73c6de: 0 plików w gra/, rust-port/, src-tauri/src | spełnione |
| ALLOWLISTA | Wszystkie zmienione pliki są w allowliście (locales/en/data.ftl; ui/engineTextKeys, armyListHud, hexInfoPanel, cityAttackChoice; controller/cameraFocusPanels, hexInfoPresenter; main.ts; testy obok; tools/**; runs/<ID>/) | spełnione |
| Komentarze w nowym kodzie po angielsku | Komentarze w engineTextKeys.ts, armyListHud.ts, cameraFocusPanels.ts i data.ftl są po angielsku. Trafienia check-new-code-en to literały PL danych (finding 4) | spełnione z uwagą |
| REGUŁA: pomiar miejsc w harnessie (EN bez polskiej nazwy na ekranie) | jsdom: test „EN: …” sprawdza, że widoczny tekst EN nie zawiera „Łucznik”, „Wojownik”, „Jeździec chiński” | spełnione (jsdom, nie przeglądarka) |
| NAJPIERW 1: źródła typeId poza units.json (barbarzyńcy, zapisy gry) | Literały nazw jednostek w rust-port/engine/src (Wojownik, Łucznik, Oszczepnik, Rydwan (woły), Konnica, Wojownik z mieczem i tarczą) są w units.json. „Jeździectwo” to technologia. Zapisy gry nie były zliczane. Nieznane typeId pokazują tekst silnika (K4) | spełnione częściowo (zapisy gry nie zmierzone) |

## Ustalenia do naprawy

1. [Operator r2] Raport 10-operator-r1.md §2 i §6 twierdzi, że armyListHud nie wymagał zmiany. To fałszywa teza, przyznana przez Obronę. Korekta przed integracją: raport ma opisywać faktyczne zmiany w armyListHud.ts (aria-label, pole unitTypeName, re-pin manifestu repin-ui3).
2. [Obrona lub Operator r2] A7/F4: startBlockedReason (src/ui/newGameFlow.ts:557, odczyt :2469–2479) nie ma producenta w kodzie produkcyjnym, tylko harness. Należy albo wpiąć producenta, albo udokumentować pole jako używane wyłącznie przez harness. Usunięcie wymaga zmiany newGameFlow.ts, a ten fragment jest przypięty w tools/repin-ui3-manifest.json (linie ~1744, 2388–2424), więc trzeba zrobić re-pin. startNotice (main.ts:585) nie jest martwe, więc F4 w tej części jest nieaktualne.
3. [Obrona, nit] tools/dom-harness/unit-type-names.test.mjs: tytuł testu A1 („slugs of the 75 types are distinct”) nadal przypina liczbę. Zmienić na „every type”.
4. [Operator r2 lub dział, nit] tools/i18n/check-new-code-en.mjs --base ccc7fe6bc: 27 trafień w trybie warn (EXIT 0), wszystkie literały PL danych (np. tools/dom-harness/unit-names-entry.ts:25 'Łucznik', unit-names.test.mjs:88, unit-type-names.test.mjs:39, hexInfoPanel.test.mjs:65, verify-repin-ui3-copies.test.mjs:103 i :180). Nie blokuje, ale dział powinien zdecydować o wyjątku dla literałów danych.
5. [dział, poza tą rundą] Tabela PL→EN (A4) i ocena historyczności nazw do przeglądu przez dział.

## Uwagi poza zakresem
- Nie czytałem katalogu raportów, zgodnie z zadaniem. Korekta §2/§6 jest przyjęta z zarzutu i odpowiedzi.
- Harnessy repin na origin/main nie są uruchamialne w tym środowisku (brak loadera .webp i katalogu audio/utwory/zelazo w drzewie). Na pinie 9b019a7d8 przechodzą.
- Liczba 106 w komentarzu i18n-dto-text-fields.mjs (base b2aade075) nie została ponownie zmierzona. Zmierzone 100 na HEAD zgadza się z komentarzem.
- Pozostałe miejsca ze skanu typeId (siegeMapPanel.ts:272, postBattleSummary.ts:252, armyStackLabel.ts, unitReplacePicker.ts) nie są osiągalne z src/main.ts, więc nie wchodzą w A2.

## Podsumowanie werdyktu
Kod zarzutu 1 naprawiony i zweryfikowany mutacją. Zarzuty 2, 3 i 4 rozstrzygnięte zgodnie z odpowiedziami (4 jako adaptacja portu, nie poluzowanie). Bramki A8 zielone (repin na pinie webu). Werdykt FAIL: fałszywa teza w raporcie Operatora (finding 1) i niedomknięte F4 (finding 2) wymagają rundy 2. Nie ma wady kodu blokującej integrację poza tymi punktami.
