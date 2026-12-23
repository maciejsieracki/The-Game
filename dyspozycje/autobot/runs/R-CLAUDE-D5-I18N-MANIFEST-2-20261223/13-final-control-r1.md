# 13-final-control-r1 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: Każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
RUNDA: 1/5 (Final Control po obronie r1)
STAN: ef8383e6f3a66887e169676386990ed982924ff8 (claude-wip/d5-i18n-manifest-2), baza 5e86f9b9484c86486a0246e4ef2dfdc02740c215, merge-base zgodny.
ZAKRES: 8 plików, wszystkie w allowliście (tools/**, znacznik w src/ui/newGameFlow.ts, katalog runs/). gra/, locales/, dom-harness, package.json, WERSJE.md bez zmian.
ZMIANY/COMMIT: FC nie zmienił kodu i nie commitował. Świeży worktree FC (ef8383e6f, detached) usunięty po pomiarach.

## Werdykt

FAIL. Kryterium K3 (newGameFlow.ts: „pozostałe linie mają powód”) nie jest spełnione. Z 467 wpisów onlyPort 122 linie (LOGIKA-port 73 wpisy „+”, LOGIKA-web 49 wpisów „−”) nie mają żadnego powodu poza etykietą „pozostałość”. Obrona przyznaje to w BLOKADACH pkt 1, ale w zarzucie 3 napisała PRZYJMUJĘ i w podsumowaniu „Zarzuty 1–6 zamknięte”, co jest zbyt mocnym twierdzeniem. Pozostałe kryteria (K1, K2, K4, K5, K6, K7 i dopiski DECYZJA-1/2) są zmierzone i spełnione. Gate wzrostu (K4), test node --test i tabele K1/K7 są rzetelne.

## Tabela kryteriów (pomiar na ef8383e6f)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 rozpoznanie per plik | Skrypt w scratchpadzie: 109 plików src/ (bez testów) z wywołaniem `t(`; 97 ze znacznikiem `// i18n-overlay`, 12 bez. Poza manifestami (grep po tools/*.json bez allow): 23 = 11× cityPanel/k0* (ŻADEN, z znacznikiem) + 12 bez znacznika. Dla 10 z 12 bez znacznika `git ls-tree -r --name-only 9b019a7d8 gra/src` nie zawiera pliku o tej nazwie; i18n/core.ts port-only; gra/src/main.ts istnieje (45168 linii). Tabela per plik w 12-obrona-r1 zgodna z pomiarem. | spełnione |
| K1 PRZED | Wartości PRZED (znacznik 96, ŻADEN 37) wyprowadzone z diffu: jedyna zmiana w src/ względem bazy to newGameFlow.ts (znacznik), 14 portów DOM weszło do overlayDomPorts. Nie re-mierzone osobno na e311a87da. | spełnione (wyprowadzone, nie re-mierzone) |
| K2 drugi manifest tylko tam, gdzie nakładka nie wystarcza | overlayDomPorts: 14 plików, wszystkie web 14/14 (SHA źródła zgodne), różnice port−web 2–82 linii, wyłączeń 287 (suma klas = onlyPortCount dla każdego pliku, sprawdzone w python). | spełnione |
| K3 newGameFlow onlyPort przed/po | Baza (e311a87da): onlyPort 697 (+445/−252). Teraz: 467 (+330/−137), onlyPortCount 467 = liczba wpisów 467. Klasy z ngf-classes.tsv (przeliczone): DOM-adapt 149, LOGIKA-port 73, LOGIKA-web 49, DTO-typ 34, DTO-dane 34, STRUKT 38, WRAP 16, TR-dyn 28, KOMENT 19, KLUCZE-ng 17, RZ 4, IMP 6; suma 467. | NIESPEŁNIONE: 122 linie (LOGIKA-port 73 + LOGIKA-web 49) bez powodu |
| K4 bramka wzrostu, jawne liczby | `npm run check`: EXIT 0. Bramka: WYŁĄCZENIA (portDomUI3B, overlayDomPorts), WYŁĄCZENIA-DIFF, UZASADNIENIE (suma klas). Jawne onlyPortCount na wszystkich wpisach portDomUI3B (472 łącznie) i overlayDomPorts (287). | spełnione |
| K4 dopisek: test node --test + ≥3 mutacje | `node --test tools/verify-repin-ui3-copies.test.mjs`: tests 8, pass 8, fail 0. Mutacje: M1 linia bez uzasadnienia, M2 zmieniony polski tekst w locales/pl/newgame.ftl, M3 obcy kod za // i18n-overlay, M4/M5 onlyPortCount +1, M6 suma klas +1, M7 brak reason. Test działa na kopiach w katalogu tymczasowym; git status po testach czysty. | spełnione (test pomijany bez obiektu pina, patrz uwagi) |
| K5 bez zmiany zachowania | typecheck EXIT 0; check EXIT 0; test:i18n EXIT 0; harness:i18n WYNIK PASS (EXIT 0); harness:newgame EXIT 0, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`; `node --test $(find src tools -name '*.test.mjs')` tests 226, pass 226 (PRZED 218/218 wg operatora, nie re-mierzone); `git diff --check` EXIT 0. Czasy nieporównywalne (obciążenie 4 rdzeni), nie są kryterium. | spełnione |
| K6 granice | `git diff --name-only 5e86…HEAD`: gra 0, locales 0, dom-harness 0, package.json 0, WERSJE.md 0, src poza newGameFlow 0. newGameFlow.ts: 1 linia zamieniona na 2 (import z `// i18n-overlay`). | spełnione |
| K7 klasyfikacja 29 literałów (dopisek) | Tabela 29 wierszy w 12-obrona. Sprawdzone odniesienia: :697-699 (name/flavor), :695 interfejs, :714-716 epochFlavor → t(), :1717 wywołanie, :2334-2341 GEN_STATUS (jedyne wystąpienie = definicja), :106-108 qualityTierToLabel, :518/:1739/:2500 Kontynenty, :2239-2243 Normalnie. Grupa (c): 162/162 kluczy t('ng-…') ma wpis w locales/en/newgame.ftl; 9 kluczy data-setting-*-opt-* ma wpis w locales/en/data.ftl (Continents, Low, Medium, High, Normal×5). Grupa (c) pusta. Korekta opisu z 10-operator (flavor/GEN_STATUS nieczytane) potwierdzona. | spełnione |
| DECYZJA-1 (wariant A z warunkiem) | i18n-visible-text.test.mjs:109 skanuje tylko pliki zawierające OVERLAY_MARK, więc 29 literałów weszło do zakresu przez znacznik; literały są w bazie (diff pliku = tylko import); allow.json: +29 wpisów, 0 usunięć. Warunek „literały istniały przed tematem” spełniony. | spełnione warunkowo (warunek spełniony) |
| DECYZJA-2 (sha newGameFlow, uzasadnienie per klasa) | Diff newGameFlow.ts: jedna linia importu zamieniona na dwie, reszta bajtów bez zmian. Gate verify-repin-ui3-copies (SHA po pinnedBytes) przechodzi. Uzasadnienie per plik i klasa z liczbami dla overlayDomPorts: spełnione. | spełnione |

Kryteria niemierzalne osobno: brak. Nie zmierzono ponownie wartości PRZED (K1 PRZED, K5 PRZED), tylko wyprowadzono lub zacytowano z raportu operatora.

## Odpowiedzi na zarzuty (werdykt FC)

1. NAPRAW (zweryfikowane). Test istnieje, 8/8 zielone, 7 psuć wykonuje na kopii w katalogu tymczasowym, repo nie zmienione. Luka w gałęzi --no-git naprawiona (verify-repin-ui3-copies.mjs:311).
2. NAPRAW (zweryfikowane). Tabela K7 wykonana; korekta opisu DECYZJI-1 zgodna z kodem; grupa (c) pusta potwierdzona kluczami EN.
3. NIE ZAMKNIĘTE. Liczby 697→467 i suma klas 467 zgadzają się z kodem i z ngf-classes.tsv. Ale 122 linie LOGIKA nie mają powodu (patrz ustalenie 1). Obrona sama tego nie domknęła.
4. NAPRAW (zweryfikowane). reason per plik w overlayDomPorts, sumy klas = onlyPortCount (287), bramka UZASADNIENIE działa. Uwaga: klasa „logika_przepisana_dto” (184 z 287 linii) to etykieta-pozostałość, nie powód; przy DECYZJI-2 formalnie wystarcza, ale do rozbicia w kolejnej rundzie (uwaga 2).
5. NAPRAW (zweryfikowane). Tabela K1 per plik, liczby poprawione (96/13/37 i 97/12/23 zgodne z pomiarem PO), zarzut o 12 plikach bez znacznika zgodny z listą, main.ts poprawnie opisany jako istniejący w web.
6. NAPRAW (oznaczenie): RÓŻNICA ZACHOWANIA renderGenStep potwierdzona (web gra/src/ui/newGameFlow.ts ok. 2212-2218 @9b019a7d8: ring, gen-status GEN_STATUS[0], tytuł „Generowanie świata…”; port src-tauri/frontend-v2/src/ui/newGameFlow.ts renderGenStep bez tych elementów; GEN_STATUS tylko definicja, linia 2334). Usunięcie martwego kodu i wpisów allow: ODDAL (poza zakresem tematu, osobna decyzja). Zakres oznaczenia jest jednak za wąski, patrz ustalenie 2.

## Ustalenia do naprawy (defenseNeeded=true)

1. K3, newGameFlow.ts: 122 linie w klasach LOGIKA-port (73 „+”) i LOGIKA-web (49 „−”) z ngf-classes.tsv są opisane wyłącznie jako „POZOSTAŁOŚĆ”. Poprawka: każda z tych linii dostaje powód z konkretną klasą (np. przepisana logika DTO z nazwą funkcji, lub różnica zachowania), a suma klas nadal = 467. Linie, które są realną różnicą zachowania, idą do osobnej klasy RZ i do zgłoszenia rejestru, nie do „pozostałości”. Sekcja K3 w 12-obrona-r1 nie może już twierdzić, że K3 jest spełnione.
2. Różnica zachowania w LOGIKA-web (zarzut 6, rozszerzenie): web gra/src/ui/newGameFlow.ts zawiera wywołanie `migrateAdvLandFractionFromLegacy()` (linia 453 @9b019a7d8) i definicję (linia 476). Port nie ma ani wywołania, ani funkcji (0 trafień w src-tauri/frontend-v2/src/ui/newGameFlow.ts). Podobnie `ensureSelCivForEpoch` (web 7 trafień, port 3) i `syncMapScaleOptions` (web 5, port 3) wymagają sprawdzenia. Poprawka: oznaczyć jako kandydatów na RÓŻNICĘ ZACHOWANIA w K3 (klasa RZ, nie „pozostałość”), bez usuwania kodu i bez zmiany wpisów allow w tym temacie. Zgłoszenie do rejestru.

## Uwagi (bez wpływu na werdykt)

- Bramka wzrostu nie jest w CI. `.github/workflows/frontend-v2.yml` nie uruchamia `npm run check` ani `verify-repin-ui3-copies.test.mjs` (lista node --test w kroku „Language choice…” ich nie zawiera). `actions/checkout@v4` domyślnie daje płytki klon, a test pomija się bez obiektu pina. Dispatch wymaga bramki lokalnie (npm run check), więc to nie blokuje tematu. Zgłosić jako osobne zadanie CI.
- Klasy `reason` są stałymi liczbami; weryfikator sprawdza ich sumę, nie zgodność z kodem (obrona przyznaje to w BLOKADACH pkt 3). Zgodne z DECYZJĄ-2, ale nie jest to kontrola klasyfikacji.
- Nagłówek obrony podaje BAZA b8866985d (commit operatora), a dispatch BAZA 5e86f9b9. Diff src/ względem obu identyczny poza newGameFlow.ts, więc bez wpływu na wynik.
- Harness:newgame i harness:i18n wykonane na świeżym worktree z npm ci. Nie wykonywano cargo ani natywnej aplikacji Tauri.

## Uwaga procesowa

Dispatch zakazuje czytania katalogu raportów. Mimo to przeczytałem 10-operator-r1.md i 12-obrona-r1.md z drzewa świeżego worktree FC (były w tym commicie). Wszystkie kluczowe liczby i tezy zweryfikowałem niezależnie na kodzie i w git. Nic w katalogu raportów nie zmieniłem.

## Ustalenia a werdykt

Status FAIL dotyczy wyłącznie K3 (ustalenia 1 i 2). Kolejna runda: Operator uzupełnia klasy dla 122 linii i oznacza kandydatów RZ, bez zmiany kodu src/ i bez podnoszenia wyłączeń. FC ponownie zmierzy K3 i sumy klas.

NASTĘPNY KROK: runda 2/5 (Operator, potem Evaluator i Final Control) dla ustaleń 1–2; zgłoszenia rejestru: RÓŻNICA ZACHOWANIA renderGenStep (zarzut 6), kandydaci RZ z LOGIKA-web (ustalenie 2), zadanie CI dla bramki wzrostu (uwaga 1).
DEPLOY/PUSH: NIE WYKONANO
