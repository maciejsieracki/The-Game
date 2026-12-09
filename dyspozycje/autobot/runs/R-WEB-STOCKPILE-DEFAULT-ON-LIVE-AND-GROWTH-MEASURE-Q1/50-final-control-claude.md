STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-STOCKPILE-DEFAULT-ON-LIVE-AND-GROWTH-MEASURE-Q1
GOAL: niezależny końcowy werdykt dla kandydata ad9c5349a41f12cd1e17f3bb8b5b8ec55285f327 (baza d16e1d04497b39412922bf79c0cab8e95b3fd1da): weryfikacja na żywo i pomiar skutku „Korzystaj z zapasów” domyślnie włączone (FALA 979).

## ZMIANY/COMMIT
- merge-base --is-ancestor d16e1d044 ad9c5349a: exit 0 (kandydat jest potomkiem bazy).
- git diff --stat d16e1d044..ad9c5349a: 7 plików, +145, wyłącznie runs/R-WEB-STOCKPILE-DEFAULT-ON-LIVE-AND-GROWTH-MEASURE-Q1/** (10-operator, 30-obrona, 4 PNG, live-wynik.json). Pliki poza allowlistą: 0. `git diff -- gra`: pusty (gra/ bez zmian).
- Ten raport: jedyny dodany plik w commicie FC.

## WŁASNE BRAMKI (świeży odczyt na d16e1d044 = kod kandydata, bo gra/ identyczne)
node_modules: dowiązanie symboliczne do gra/node_modules innego worktree (read-only, nieśledzone), bo w moim worktree nie ma node_modules, a dysk miał 268 MB wolnego (potem 4,1 GB).
- tsc --noEmit: 1 błąd TS2488 src/ui/eventViewport.ts:38 (NodeListOf bez iteratora). Przedistniejący (kod nietknięty tym tematem, Operator zgłosił ten sam), wartość referencyjna w R-PROC-AUTOBOT mówi 0 — odchyłka zgłoszona w UWAGACH.
- logic-test: 213/213, exit 0
- tech-tree-test: 20/0, exit 0
- research-test: 33/33, exit 0
- unit-replace-test: 21/21, exit 0
- combat-test: 6/6, exit 0
- unit-power-test: 6/0, exit 0
- stockpile-default-on-test (test tematu FALI 979): pass 11, fail 0, exit 0 (A1 domyślnie włączone, A6 stary zapis bez pola = wyłączone, C1 zapis serializuje autoRationsStockpileOwners, mutacje B0/B1 czerwienią).
- empire-stockpile-toggle-style-test: asercje statyczne (S) PASS, następnie błąd środowiskowy buildu esbuild „No loader is configured for .webp” (exit 1) — to problem ścieżki buildu testu w tym środowisku, niezwiązany z tą zmianą (gra/ nietknięta); NIE ZMIERZONO jako zielone.

## OCENA ZARZUTÓW (bez etykiet ról)
1. Pomiar 40 tur NIE ZMIERZONO, powód „brak migawki” niewystarczający: zarzut słuszny co do pierwotnego powodu; obrona go wycofała i podała powód prawdziwy. Zweryfikowałem sam: wolne miejsce na dysku na starcie mojej rundy = 268 MB (wcześniej 1,6 GB), gra/node_modules w worktree nie istnieje; łańcuch to 5 patchów + 2 buildy + 8 przebiegów, więc odtworzenie w tej rundzie nie było wykonalne bez usuwania cudzych katalogów. Dispatch dopuszczał „NIE ZMIERZONO z powodem”. Rozstrzygnięcie: ODDAL (uwaga, nie FAIL), z warunkiem — pomiar zostaje otwartym tematem (STOCKMEAS #426) do rundy z ≥4 GB wolnego i pełnym czasem. Własnego pomiaru 40 tur NIE wykonałem (też NIE ZMIERZONO, ten sam powód); po mojej rundzie dysk wskazał 4,1 GB, ale łańcuch patchów na dwóch bazach przekracza zakres rundy FC.
2. Zapis→wczytanie tylko w pamięci: zarzut słuszny; obrona to przyznała i podała dowód z kodu (JSON.stringify/JSON.parse w save.ts, tablica liczb). Dodatkowo test tematu (11/0) potwierdza serializację pola w zapisie i zgodność ze starym zapisem. Okno Zapisz/Wczytaj i plik z dysku: NIE ZMIERZONO na żywo. Rozstrzygnięcie: ODDAL (uwaga).
3. Mylna nazwa zrzutu 01-B: naprawione (git mv + odwołanie w 10-operator). Zweryfikowane w diffie kandydata (plik 01-B-przed-recznym-wylaczeniem-panel-domyslnie.png). Zamknięte.

## LIVE (przegląd dowodu, bez ponownego uruchomienia przeglądarki)
live-wynik.json: A po założeniu stolicy checked=true, po saveLoadRoundTrip true; B po założeniu true, po ręcznym wyłączeniu false, po roundtrip false; errors []. Spójne z kodem (main.ts:6683 komentarz Q110=A) i z testem tematu 11/0. Przeglądarki w tej rundzie nie uruchamiałem (Evaluator ponowił przebieg niezależnie i potwierdził).

## TEKSTY (pkt 3 zadania)
Własny grep „Korzystaj z zapasów” w gra/src, docs/PORADNIK-GRACZA, docs/encyklopedia oraz wzorce „zapas… włącz/wyłącz/domyślnie” w gra/src/ui, wikiBundle.json, poradniku: 0 tekstów twierdzących, że przełącznik jest domyślnie wyłączony lub każących go włączyć (trafienia tylko etykieta/komentarze w empireDetailPanel.ts:282,288,469 i main.ts:6683). Lista do poprawy: pusta — zgodnie z raportem Operatora.

## TESTY
Jak wyżej. NIE ZMIERZONO: pomiar 40 tur (baza 3e81324e8 vs kandydat d16e1d044; ziarna 42/7/123/4242; wzrost %/turę, zapas żywności, luka AI−gracz), zapis z dysku/okno Zapisz-Wczytaj, ponowny live w przeglądarce w tej rundzie, empire-stockpile-toggle-style-test w części renderowej (błąd buildu środowiska).

## BLOKADY
- Pomiar 40 tur: dysk (1,6 GB u Operatora/obrony, 268 MB na starcie rundy FC) i brak node_modules; wymaga osobnej rundy.
- Brak blokady dla samej zmiany FALI 979: kod bez zmian względem bazy, bramki zielone poza przedistniejącym TS2488.

## RUNDY
FC 1; rundy tematu: 2/5 (Operator r1, obrona r1) + ten werdykt.

## UWAGI-DLA-ORKIESTRATORA
- Wniosek co do skutku dla gracza (wzrost, luka AI−gracz) NIE jest udokumentowany pomiarem; READY_FOR_DEPLOY dla FALI 979 nie zależy od niego (FALA 979 już wdrożona na ROBOCZĄ), ale decyzje o grze oparte na skutku wzrostu wymagają STOCKMEAS (#426) z ≥4 GB wolnego miejsca. Narzędzia: runs/R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1/pomiary-r3/narzedzia/ (gałąź dispatchów), setup: pomiary-r3/00-setup-r3.md; uwaga: setup opisuje wariant aktywnego gracza, a dispatch tego tematu wymaga serii B (gracz pasywny) — przy zleceniu doprecyzować wariant.
- Przedistniejące: TS2488 w src/ui/eventViewport.ts:38 (tsc nie daje 0 błędów); empire-stockpile-toggle-style-test nie buduje się w tym środowisku (brak loadera .webp w wywołaniu esbuild) — kandydat do osobnego drobnego tematu.
- Dysk: 268 MB wolnego w trakcie rundy FC (potem 4,1 GB) — ryzyko dla kolejnych rund FC/Evaluator (INFRAFORK #171).

## NASTĘPNY KROK
Orkiestrator: przyjąć LIVE PASS + teksty PASS, zamknąć część dostarczoną; pomiar 40 tur zostawić jako STOCKMEAS (#426) do osobnej rundy z miejscem na dysku.

DEPLOY/PUSH: NIE WYKONANO
