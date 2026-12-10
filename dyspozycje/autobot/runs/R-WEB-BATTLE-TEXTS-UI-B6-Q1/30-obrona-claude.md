STATUS: BLOCK (jedyna pozostała bramka: K5 — zrzuty PNG panelu hybrydy NIE ZMIERZONO; zarzuty 1, 2, 4, 5, 6 wykonane w tej rundzie; zarzut 3 przyjęty, zarzut 7 jako uwaga)
DOMAIN: GAME (teksty/UI/dokumentacja; zero zmian logiki walki, zero zmian liczb jednostek)
TEMAT: R-WEB-BATTLE-TEXTS-UI-B6-Q1
GOAL: teksty i UI bitwy zgodne z USTALENIAMI Z1–Z10 oraz danymi jednostek (rubryki WRĘCZ/RZUT, podpowiedzi zasięgu, odmiana pocisków, testy etykiet)
ZMIANY/COMMIT: baza c36ae43cb (runda 2), commit obrony r3 = SHA w polu sha orkiestratora (zob. git log). Pliki:
- gra/data/units.json — wyłącznie pole „Opis” sześciu hybryd: „rzut: siła N, M pocisków” → „M pociski” (Hastati 2, Gaesatae 4, Wojownik germański 4, Thorakites 2, Drużynnik 2, Evocati 2; liczby bez zmian, tylko odmiana).
- gra/src/data/wikiBundle.json — wyłącznie przez node gra/tools/bundle-wiki-for-game.cjs.
- gra/src/ui/unitEngineStats.ts — wspólne helpery isHybridThrower(def, atakDystansowy) i formatPociski(n) (odmiana 1 pocisk / 2–4 pociski / 5+ pocisków). Kopia lokalna w unitInfoCard.ts usunięta, import z helpera.
- gra/src/ui/unitInfoCard.ts — import helpera (bez zmiany zachowania r2).
- gra/src/ui/cityPanel.ts — hybryda: „Zasięg wręcz” + „Rzut (siła)” (wartość z silnika), „Pociski” bez zmian.
- gra/src/ui/entityCards/unitAdapter.ts — hybryda: „Zasięg wręcz” + wiersz „Rzut (siła)” w statystykach bojowych; odczyt wyłącznie „Rola (linia)” i „Ilość pocisków” (nie kolumny PL walki — test canon zielony).
- gra/src/ui/hexContextTooltip.ts — pole `rzut?: { sila, pociski }` w UnitContextTooltipInput; tooltip pokazuje „Zasięg wręcz” i „Rzut (siła): siła N; M pocisków, po wyczerpaniu walka wręcz”.
- gra/src/main.ts — buildUnitContextTooltipForUnit wypełnia `rzut` z danych jednostki (defRec, isHybridThrower, unitEngineStats).
- docs/encyklopedia/jednostki/hastati.md, gaesatae.md, wojownik-germanski.md — nowy blok „### Walka: zasięg wręcz i rzut” (Zasięg wręcz 1 heks; Rzut: siła X, N pociski; po wyczerpaniu pocisków walczy wręcz) przed „Countery i taktyka”.
- docs/PORADNIK-GRACZA/57-katalog-jednostek.md — linia „**Zasięg wręcz:** 1 heks · **Rzut:** siła …” pod opisem Hastati, Gaesatae, Wojownik germański.
- gra/tools/unit-descriptions-hybrid-test.cjs — nowe asercje (odmiana w units.json, etykiety w 5 plikach źródłowych, podpowiedź w tooltipie, rubryki w 4 dokumentach).
- dyspozycje/autobot/runs/R-WEB-BATTLE-TEXTS-UI-B6-Q1/K1-audyt.md — wiersze unitAdapter, hexContextTooltip, cityPanel zaktualizowane do stanu po r3.
Wartości siły rzutu i liczby pocisków pochodzą z gra/data/units.json (kolumny „Atak dystansowy” i „Ilość pocisków” — Hastati 6/2, Evocati 6/2, Gaesatae 4/4, Wojownik germański 4/4, Thorakites 4/2, Drużynnik 4/2). Nie dodano pola zasięgu rzutu (zgodnie z dispatchem: „NIE jest to zmiana danych”).

ODPOWIEDZI NA ZARZUTY EVALUATORA:
1. Rubryki WRĘCZ/RZUT w encyklopedii/poradniku — PRZYJMUJĘ, WYKONANE dla Hastati, Gaesatae, Wojownik germański (encyklopedia + katalog). Evocati, Thorakites i Drużynnik nie mają osobnych plików encyklopedii ani wpisów prozą w katalogu (są tylko wierszami tabeli 57-katalog); ich rubryka istnieje w opisie units.json (wiki bundle). Uwaga: ścieżka „docs/encyklopedia/57-katalog-jednostek.md” z zarzutu nie istnieje; właściwy plik to docs/PORADNIK-GRACZA/57-katalog-jednostek.md.
2. Podpowiedzi zasięgu w bitwie (hexContextTooltip) — PRZYJMUJĘ, WYKONANE (rzut obok zasięgu wręcz, pole rzut z main.ts).
3. K5 PNG panelu hybrydy — PRZYJMUJĘ, NIE WYKONANE w tej rundzie: NIE ZMIERZONO. /usr/bin/google-chrome istnieje, ale nie uruchomiono renderu panelu (wymaga zbudowania gry poza repo i strony testowej). Bramka otwarta do r4 albo do decyzji orkiestratora.
4. K1 niekompletny — PRZYJMUJĘ w zakresie trzech wskazanych miejsc: unitAdapter.ts, hexContextTooltip.ts:913, cityPanel.ts:8333–8345 — poprawione i wpisane do K1-audyt.md. Pełnego ponownego skanu wszystkich trafień gra/src/ui/** nie powtarzano w tej rundzie (NIE ZMIERZONO w całości); tabela K1 nadal opiera się na trafieniach słów kluczowych.
5. Brak pokrycia testem etykiet UI — PRZYJMUJĘ, WYKONANE: unit-descriptions-hybrid-test sprawdza etykiety „Zasięg wręcz”/„Rzut (siła)” w unitInfoCard, cityPanel, unitAdapter, hexContextTooltip oraz wywołanie isHybridThrower i pole rzut w main.ts; test jest źródłowy (nie renderuje DOM), więc to pokrycie przypięcia tekstu, nie zachowania renderu.
6. Błąd gramatyczny „2 pocisków” — PRZYJMUJĘ, WYKONANE: 6 wystąpień w units.json (Opis) zmienione na „pociski”; asercja w teście; wikiBundle przegenerowany.
7. Uwaga o zasadzie zwarcia (D2 vs dispatch) i Medżaj zasięg 2 — ODRZUCAM zmianę Medżaja z DOWODEM: gra/tools/units-battle-rules-data-test.cjs (asercje „Zasięg ataku = 2 (bez zmian)”, „Atak wręcz 10 (bez zmian)”) — zmiana wartości jest decyzją liczbową, nie tekstową; pozostaje DECISION dla właściciela. Część „dystansowi strzelają do atakującego wręcz” (USTALENIA D2) nie została zmieniona w tej rundzie — punkt do potwierdzenia przez orkiestratora, bez zmian kodu.

TESTY (surowe wyniki, katalog gra/, worktree na c36ae43cb + zmiany r3):
- npx tsc --noEmit: 1 błąd, znany: src/ui/eventViewport.ts(38,24) TS2488 (dozwolony wyjątek). Pozostałe 0.
- node tools/unit-descriptions-hybrid-test.cjs: 86 pass / 0 fail (wcześniej 54/0 w r2).
- node tools/unit-card-stats-engine-canon-test.cjs: PASS (helper obecny, brak odczytu kolumn PL walki w unitAdapter).
- node tools/unit-context-card-test.cjs: 29 pass / 0 fail.
- node tools/wiki-rules-text-guard-test.cjs: GREEN 28 fraz PASS, 6 zakazanych nieobecnych PASS, 0 FAIL.
- node tools/units-battle-rules-data-test.cjs: 76 pass / 0 fail.
- Nie uruchamiano: zelazo-super-rzym-grecja-real-render-test (Chromium), testy Chromium/Playwright. NIE ZMIERZONO.
- Nie uruchamiano npm run build/dev w gra/ (zakaz). Zainstalowano node_modules przez npm ci --ignore-scripts (niecommitowane).

BLOKADY: (a) K5 PNG panelu jednostki hybrydowej — NIE ZMIERZONO (jedyna pozostała bramka tej rundy); (b) Medżaj zasięg 1 vs 2 — DECISION właściciela (test danych wymaga 2); (c) pełny ponowny skan K1 gra/src/ui/** — NIE ZMIERZONO w całości.

RUNDY: 3/5 (runda 1: BLOCK częściowy 1c63450ab; runda 2: BLOCK 2/5 ac7b74a33; runda 3: ta).
NASTĘPNY KROK: runda 4 albo orkiestrator — (1) PNG K5 hybrydy (panel jednostki + tooltip bitwy), (2) pełny skan K1 gra/src/ui/**, (3) decyzja właściciela Medżaj zasięg 1 vs 2 (kandydat pytania ABC), (4) potwierdzenie zasady D2 (dystansowi strzelają do atakującego wręcz) przez orkiestratora.
UWAGI-DLA-ORKIESTRATORA: wikiBundle.json przegenerowany tylko przez generator; node_modules w gra/ z npm ci --ignore-scripts (nie commitowane). Brak zmian liczb danych jednostek poza polem Opis.
DEPLOY/PUSH: NIE WYKONANO
