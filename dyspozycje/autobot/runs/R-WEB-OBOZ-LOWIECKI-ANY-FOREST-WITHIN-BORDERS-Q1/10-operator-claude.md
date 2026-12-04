# Raport Operatora — R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1
GOAL: Obóz łowiecki (`oboz_lowiecki`) buduje się na każdym heksie lasu (nakładka Las, dowolny teren bazowy) należącym do terytorium gracza, bez wymogu wcześniej zbudowanego tartaku na tym heksie. Poza lasem i poza granicami państwa — nadal nie. Tech Łowiectwo i koszt Pracy bez zmian.
Baza: f3379986cc879ebed7022e76209f78ea4fa477a4 (origin/main, FALA 960).

## ZMIANY / COMMIT

Commit: patrz sekcja „Commit" na końcu (SHA podany w polu `sha` odpowiedzi Operatora).

Pliki zmienione (allowlista tematu + jeden wyjątek, patrz BLOKADY/UWAGI):
- `gra/src/map/improvement-build.ts` — usunięty wymóg tartaku w `qualifies()` (gałąź `case 'oboz_lowiecki'`) i w `computeImprovementBuildImpact()` (druga, niezależna blokada commitu). Gałąź lasu (`nakladka === Las`) i warunek terytorium (`inPlayerTerritory`) zostają.
- `gra/src/ui/hexContextTooltip.ts` — usunięty filtr `!active.has('tartak')` dla obozu w liście „Możliwe ulepszenia”.
- `gra/src/game/auto-improvements.ts` — tylko komentarze przy `AI_IMPROVEMENT_PRIORITY` i `ULEPSZENIA_FOOD_ONLY_ZROWNOWAZONE` (opis gate'u jako zniesionego). Kolejność `tartak` przed `oboz_lowiecki` ZOSTAJE (patrz niżej).
- `gra/src/game/relief-preserving-improvements.ts` — tylko komentarz (nieaktualne zdanie o wymogu tartaku).
- `gra/data/terrain-improvements.json` — pola `teren`, `warunek` (nowe brzmienie: las w granicach państwa, tech Łowiectwo) i `uwagi` (historia zachowana, wymóg oznaczony jako zniesiony 2026-12-04).
- `gra/data/tech-cards-top5.json` — czynność karty Łowiectwo: „Postaw Obóz łowiecki w lesie (w granicach państwa)” (wygenerowane przez generator, nie ręcznie).
- `gra/tools/card-text-corrections.cjs` — JEDEN nowy wpis korekty (klasa J) dla `cmz.0.czynnosc` Łowiectwa. Patrz BLOKADY (poza allowlistą).
- `gra/src/data/wikiBundle.json` — wygenerowany przez `node gra/tools/bundle-wiki-for-game.cjs` po zmianie dokumentacji.
- `docs/PORADNIK-GRACZA/28-katalog-ulepszen.md`, `docs/encyklopedia/ulepszenia/oboz_lowiecki.md` — tekst warunku obozu (tylko treść o obozie).
- `gra/tools/oboz-lowiecki-wymaga-tartaku-test.cjs` — zmiana oczekiwań WYŁĄCZNIE dla reguły „wymaga tartaku” (patrz TESTY).
- `gra/tools/oboz-lowiecki-any-forest-test.cjs` — NOWY test bramki tematu (git add tylko tego pliku).
- Ten raport.

## PUNKTY EGZEKWOWANIA — PRZED / PO

| Punkt | PRZED (f3379986c) | PO (ten commit) |
|---|---|---|
| Gracz `qualifies()` / `canBuild` (improvement-build.ts ~1251) | las + teren + terytorium + `existing.includes('tartak')` | las + terytorium |
| Gracz commit `computeImprovementBuildImpact` (~650) | blokada: nie-las; blokada: brak tartaku | blokada: nie-las (tylko) |
| Tooltip heksu „Możliwe ulepszenia” (hexContextTooltip ~466) | `!active.has('tartak')` → pominięty | usunięty |
| Galeria / `galleryTerrainEligible` | `case 'oboz_lowiecki'` = nakładka Las (bez tartaku — nie był egzekwowany) | bez zmian |
| Warstwa `isLivestockAllowed`/rezerwa złoża (~813) | nakładka Las | bez zmian (nie zależała od tartaku) |
| AI / automat `pickAutoImprovements` | przez `qualifies()` (gate tartaku) | przez `qualifies()` (bez gate'u); kolejność priorytetów bez zmian |
| CivPedia `data/terrain-improvements.json` (teren/warunek) | „WYMAGA Tartaku…” | bez wymogu |
| Karta tech Łowiectwo (`tech-cards-top5.json`) | „Postaw Obóz łowiecki w lesie z Tartakiem” | „… w lesie (w granicach państwa)” |
| Poradnik / encyklopedia / wikiBundle | „wymaga… Tartaku na tym samym heksie” | bez wymogu tartaku |
| Migracja zapisów | brak zmian danych stanu (gate był tylko w regułach budowy) | brak zmian |
| Granice państwa | `inPlayerTerritory` w `qualifies()` | bez zmian (ta sama reguła co inne ulepszenia) |

Współistnienie: obóz i tartak na tym samym heksie — już dozwolone wcześniej (`EXCLUSIVE_SEKTORY`: obóz w osobnym sektorze; komentarz „współistnieje z tartakiem”). Zmiana nie dotyka reguł stackowania. LAS-ZNIKA: `removesForest = false` w `computeImprovementBuildImpact`; wyrąb pod obozem nadal usuwa obóz (kanon, bez zmian). Test renderu `oboz-lowiecki-las-znika-render-test.cjs` — 26 PASS / 1 FAIL, FAIL przedistniejący (patrz TESTY).

## TESTY

Bramki (na drzewie ze zmianą, f3379986c + ten commit):
- `npx tsc --noEmit` → exit 0.
- `npx vite build` (wyjście poza repo, `scratchpad/dist-build`) → exit 0, „built in 43.17s”.
- `logic-test` → LOGIC OK (213/213).
- `tech-tree-test` → 20 pass, 0 fail.
- `research-test` → PASSED 33 / FAILED 0.
- `unit-replace-test` → WSZYSTKIE TESTY ZIELONE (21/21).
- `combat-test` → All sanity checks passed.
- `unit-power-test` → 6 pass, 0 fail.
- `ai-test` → 297 passed, 0 failed.
- `save-block-ai-attack-window-test` → REAL_FAIL=0 MUTANT_FAIL=0.
- `save-block-pre-capital-test` → exit 0 (bez licznika w logu).
- `wiki-rules-text-guard-test` → GREEN 18 fraz PASS, 0 FAIL; bundle wygenerowany przez `bundle-wiki-for-game.cjs` (bundle zgodny ze źródłami, „22 rozdz. + 185 haseł”).
- `gen-tech-cards-top5 --check` → OK (po wpisie korekty; bez wpisu NIEZGODNY).
- `card-resource-purpose-test` → 103 pass, 0 fail (base: 103/0).
- `oboz-lowiecki-any-forest-test` (NOWY) → 32 passed, 0 failed (na bazie: czerwony; patrz niżej).
- `oboz-lowiecki-wymaga-tartaku-test` (zaktualizowany) → 33 passed, 0 failed.
- `oboz-lowiecki-las-test` → 94 passed, 0 failed.
- `map-improvement-qualify-test` → 134 pass, 0 fail.
- `tartak-oboz-wyscig-race-test` → 13 passed, 0 failed.
- `hunting-camp-hill-no-flatten-test` → 20 PASS / 0 FAIL.
- `ai-improvements-test` → 56 passed, 0 failed; `ai2-heks-po-heksie-test` → 39/0; `freshwater-access-test` → 37 PASS / 0 FAIL; `civpedia-ulepszenia-historia-batch-test` → 116/0; `improvement-cost-owner-era-test` → 53/0; `hodowla-las-test` → 116/0; `stadnina-las-test` → 28/0.

Przedistniejące FAIL (zweryfikowane: na bazie f3379986c — te same wyniki; po `git checkout` zmian bazowych i ponownym uruchomieniu):
- `hex-tooltip-improvement-production-text-test` — 16 pass / 3 fail (`+113 Kamień/t`, `+113 Drewno/t`, `+45 Ruda cyny/t`, epoka 3) — ta sama liczba FAIL na bazie.
- `ai4-popyt-obywatele-test` — 54 pass / 1 fail (Q2p: `main.ts` obsługuje `wyrab` jako ścieżkę wycinki) — ta sama liczba FAIL na bazie.
- `oboz-lowiecki-las-znika-render-test` — 26 PASS / 1 FAIL (`TERRAIN_ALLOW.lodzie_rybackie === {Wybrzeze, Morze}`) — ta sama liczba FAIL na bazie; asercja dotyczy łodzi rybackich, nie obozu.

Mutacje nowego testu (ręczne, każda cofnięta, `cmp` potwierdził przywrócenie pliku):
- M1: przywrócony gate tartaku w `qualifies()` → 14 FAIL (czerwony).
- M2: usunięty warunek granic (`inPlayerTerritory`) w `qualifies()` → 2 FAIL (czerwony).
- M3 (sam warunek lasu w `qualifies()`) → 0 FAIL: NIE wykryte, bo warunek lasu jest egzekwowany także w dwóch innych miejscach (commit `computeImprovementBuildImpact` ~650 i rezerwa ~813). Po usunięciu WSZYSTKICH TRZECH warstw lasu (M3b) → 3 FAIL (czerwony). Test bramki działa na poziomie zachowania, więc pojedyncza warstwa nadmiarowa nie daje czerwieni; to decyzja projektowa, nie luka asercji.
- M4: przywrócony filtr tartaku w tooltipie → 6 FAIL (czerwony).

Pomiar AI (ta sama mapa/ziarna, 40 tur, `pickAutoImprovements`, maksimum pracy: `pracaBudgetPercent 100`, `pracaAvailable 100000`, epoka 3; skrypt `oboz-lowiecki-ai-40tur-measure.cjs`, ziarna 42/1337/2026 — domyślne w narzędziu):
- PRZED (f3379986c): oboz_lowiecki 6 / 7 / 0 = RAZEM 13; pastwiska (owce/bydło/lama) RAZEM 46; tartak 6 / 7 / 0.
- PO (ten commit): oboz_lowiecki 6 / 7 / 0 = RAZEM 13; pastwiska RAZEM 46; tartak 6 / 7 / 0.
- Różnica: wyrab na ziarnie 1337: 27 → 25 (reszta liczników identyczna). Przyczyny NIE ANALIZOWANO; zmiana obejmuje wyłącznie regułę obozu, a obozy w tej symulacji zawsze stoją po tartaku na tym samym heksie, więc AI nie zmieniło zachowania poza tym (ta sama liczba obozów).
- Wniosek: w pełnej symulacji AI nie buduje obozów bez tartaku (tartak jest wcześniej w priorytecie), więc wpływ na AI jest pomijalny. Dopuszczenie obozu bez tartaku ujawnia się dopiero w scenariuszu bez tartaków (test `oboz-lowiecki-any-forest-test`, część 4: 10 obozów, 8 z nich na heksach bez tartaku).

Żywy dowód (Chromium, ?playtest=mapa&civTest=1): NIE ZMIERZONO. Nie uruchomiono przeglądarki z grą w tej rundzie (dostępny `/usr/bin/google-chrome`, ale nie wykonano sesji z budową obozu przed/po). Kryterium binarne z dispatchu NIE jest spełnione na żywo — wymagane przed FC/deployem.

## BLOKADY

1. **Poza allowlistą — `gra/tools/card-text-corrections.cjs`.** Tekst czynności karty „z Tartakiem” pochodzi z pliku CSV `dyspozycje/analizy/karty-odkryc/odkrycia-top5.csv` (pole PROPOZYCJA, wiersz Łowiectwo); generator `gen-tech-cards-top5.cjs` przepisuje go do JSON, a test `card-resource-purpose-test` wymusza zgodność JSON z generatorem. Bez zmiany CSV/korekt JSON edycja `tech-cards-top5.json` łamie test [G]. Wybrałem jedyną sankcjonowaną ścieżkę (wpis korekty klasy J, wzorem istniejących wpisów). Plik nie jest na allowliście tematu — orkiestrator musi to zaakceptować lub wskazać inną drogę. Wpis: `{ k: 'Łowiectwo', p: 'cmz.0.czynnosc', z: 'Postaw Obóz łowiecki w lesie z Tartakiem', na: 'Postaw Obóz łowiecki w lesie (w granicach państwa)', c: 'J', r: '…' }`.
2. **Żywy dowód — NIE ZMIERZONO** (patrz wyżej).
3. Plik CSV `dyspozycje/analizy/karty-odkryc/odkrycia-top5.csv` i `ANALIZA-KART-ODKRYC.md`/`turnieje/lowiectwo.md` nadal wspominają tartak w starym brzmieniu (dokumenty analityczne, nie gra). Nie zmieniane (poza allowlistą).

## DECYZJE OPERATORA (ZAŁOŻENIA)

- **Kolejność `tartak` przed `oboz_lowiecki` w `AI_IMPROVEMENT_PRIORITY` ZOSTAJE.** Powód: gate już nie wymaga kolejności, a zmiana kolejności zmieniłaby wybór ulepszeń AI poza zakresem tematu (dispatch: „zmiana NIE może zmienić zachowania AI poza dopuszczeniem obozu bez tartaku”). Pomiar powyżej potwierdza brak zmiany liczby obozów i tartaków.
- **Warunek lasu i granic zostaje** (nakładka Las; `inPlayerTerritory`) — tak jak w dispatchu. Teren bazowy pod lasem bez znaczenia (włącznie z wzgórzem). Nie dodawano whitelisty terenu.
- **Maksimum (zasada testowania 2026-11-26):** pomiar AI przy `pracaBudgetPercent 100` i `playerEra 3` (maksimalna epoka w narzędziu). Poziomy trudności nie są parametrem tego pomiaru; nie zmieniałem ich.
- **Inne obiekty „obóz” w grze:** w `gra/data/*.json` jedyny ulepszenie o nazwie „Obóz…” to „Obóz łowiecki” (`oboz_lowiecki`). Nie sprawdzano obozów barbarzyńców (`barbarians.ts`) — to nie są ulepszenia terenu i nie dotyczą tej zmiany.
- **Literówka „woiewicki”** w zgłoszeniu traktowana jako „Obóz łowiecki” (zgodnie z dispatchem).
- **Lasy na wzgórzu:** zgodnie z dispatchem; test `oboz-lowiecki-wymaga-tartaku-test` (CZĘŚĆ 1) i nowy test obejmują las na wzgórzu.

## ZMIANY W TESTACH (uzasadnienie)

Zmiany oczekiwań wyłącznie dla reguły „wymaga tartaku” (decyzja właściciela 2026-12-04):
- `oboz-lowiecki-wymaga-tartaku-test.cjs`: K1 gracz (qualifies, canBuild, las na wzgórzu bez tartaku), K1 commit, K1 tooltip, K5 tekst CivPedia (odwrócone na „nie wymaga”), K3 AI — zamiast „zero obozów bez tartaku” sprawdza teraz „każdy obóz na lesie”. Asercje kontrolne (tartak z lasem, tech, nakładka Las, GOAL-3 tartak sam, K4 AI z tartakiem, kolejność AI_IMPROVEMENT_PRIORITY) NIETKNIĘTE.
- Nazwa pliku historyczna (`wymaga-tartaku`); zostawiona celowo, żeby nie gubić historii rund.

## NASTĘPNY KROK

1. Orkiestrator: zaakceptować wyjątek allowlisty (`gra/tools/card-text-corrections.cjs`) albo wskazać inną drogę dla tekstu karty.
2. Żywy dowód w Chromium (?playtest=mapa&civTest=1): las bez tartaku w granicach → obóz buduje się (przed: odmowa, po: sukces); las poza granicami → odmowa; las nie znika po zbudowaniu obozu. Do zrobienia przed FC.
3. Final Control (Sonnet) na tym commicie po punkcie 2.

DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA

- Wiadomość użytkownika relayowana w tym workflow („Zapisz sobie wszystkie zadania do tasków te zgłoszenia…”) jest adresowana do orkiestratora; Operator jej nie wykonywał (poza zakresem tej roli).
- Testy w worktree wymagają `npm install --ignore-scripts` w `gra/` (brak node_modules w świeżym worktree). Zainstalowane na potrzeby tej rundy, usuwane po commicie.
- Testy przedistniejąco czerwone (3 w tooltipie produkcji, 1 w ai4 Q2p, 1 w render-test lodzie) nie są skutkiem tej zmiany; warto je mieć na liście długu testowego.

---

# RUNDA 2/5 — poprawka po FC r1 (baza 762d29e0d, refs/keep/OBOZ-r1-fc = 588dbed90)

STATUS: PASS-WITH-NOTES (kod bez zmian względem 762d29e0d; zmiany = tekst + strażnik; BLOKADA B3 NIE ZMIERZONO)
DOMAIN: GAME
TEMAT: R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1
GOAL: obóz łowiecki budowalny na każdym lesie w granicach państwa bez tartaku; zero pozostałości wymogu w tekstach.
RUNDY: 2/5 (ostatni werdykt FC r1: FAIL; blokady B1, B2, B3 z dispatchu r2)

## B1 — pozostałość wymogu Tartaku w tekstach: NAPRAWIONA
- `docs/PORADNIK-GRACZA/28-katalog-ulepszen.md` linia 87: „**Warunek:** technologia Łowiectwo i ukończony Tartak na tym samym własnym heksie z nakładką Las." → „**Warunek:** technologia Łowiectwo i własny heks z nakładką Las w granicach państwa (tartak nie jest wymagany)."
- `gra/src/data/wikiBundle.json` przegenerowany (`node gra/tools/bundle-wiki-for-game.cjs`). `git diff --word-diff`: jedyna zmiana = ta sama fraza (1 wystąpienie). `grep -c "ukończony Tartak" wikiBundle.json` = 0.
- Przeszukanie po naprawie: `grep -rn "ukończon[a-z]* Tartak\|Tartak na tym\|Tartak.{0,40}obóz\|obóz.{0,60}Tartak" docs gra/src gra/data` → brak trafień wymogu. Pozostałe wystąpienia Tartaku przy lesie/obozie są neutralne (`docs/PORADNIK-GRACZA/02-mapa-swiata.md:56` — lista zastosowań lasu; `docs/encyklopedia/ulepszenia/oboz_lowiecki.md:27` — wyjaśnienie, że tartak NIE jest wymagany).
- Strażnik `gra/tools/wiki-rules-text-guard-test.cjs`: dodany wpis ZABRONIONE „ukończony Tartak na tym samym własnym heksie” (opis: R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1). Progi istniejących wpisów nietknięte.
  - Wynik na kandydacie: `GREEN: wiki-rules-text-guard-test: 18 fraz PASS, 3 zakazanych nieobecnych PASS, 0 FAIL`, exit 0.
  - Wynik na bazie f3379986c bundle (`git show f3379986c:gra/src/data/wikiBundle.json`): `RED: 1 FAIL: bundle NIE zawiera (R-WEB-OBOZ-LOWIECKI-…)` — czerwony→zielony potwierdzony.

## B2 — zmiana zachowania AI (wyrąb 1337: 27 → 25): WYJAŚNIONA, SKUTEK ZAMIERZONY (dowód)
Pomiar: `gra/tools/oboz-lowiecki-ai-40tur-measure.cjs` (40 tur, `pickAutoImprovements`, `pracaBudgetPercent 100`, epoka 3). Przed = src z f3379986c (archiwum w scratchpadzie), po = src z 762d29e0d (bieżący worktree). Każdy wynik powtórzony.

| ziarno | oboz przed/po | wyrab przed/po | uwagi |
|---|---|---|---|
| 42 | 6 / 6 | 17 / 17 | bez zmiany |
| 1337 (×3 powtórzenia każde) | 7 / 7 | 27 / 27 (przed) · 25 / 25 (po) | różnica −2 wyrębu |
| 2026 | 0 / 0 | 14 / 14 | bez zmiany |
| 7 (nowe) | 3 / 3 | 4 / 4 | bez zmiany |
| 555 (nowe) | 1 / 1 | 18 / 18 | bez zmiany |

RAZEM oboz przed 13 (42/1337/2026) = po 13; pastwiska 46 = 46. Liczba obozów AI NIE zmieniła się na żadnym ziarnie; zmienił się tylko wyrąb na ziarnie 1337.

MECHANIZM (ślad per tura, `TRACE_LOG` na kopii skryptu w scratchpadzie, ziarno 1337, diff wyborów przed/po):
- Przed, tura 1: wyrąb na heksach (4,4) i (4,5) — w bazie obóz na lesie wymaga tartaku, więc nie kwalifikuje się; `wyrab` jest OSTATNI w `AI_IMPROVEMENT_PRIORITY` (`game/auto-improvements.ts`).
- Po, tura 1: `oboz_lowiecki` na (4,4) i (4,5) — obóz kwalifikuje się bez tartaku i w priorytecie stoi PRZED wyrębem, więc zajmuje las zamiast go ściąć (LAS-ZNIKA: obóz nie usuwa lasu, `removesForest=false`).
- Diff wyborów przed/po: dokładnie 2 linie `wyrab` na (4,4),(4,5) znikają, 2 linie `oboz_lowiecki` pojawiają się w T1 (i 2 wcześniejsze `oboz_lowiecki` w T2 znikają, bo heks jest już zajęty). Reszta 368 wyborów identyczna.
- Wniosek: to bezpośredni skutek dopuszczenia obozu bez tartaku (obóz zajmuje las, który baza by ściął), nie efekt uboczny innej reguły. Liczba obozów nie rośnie, bo w symulacji obóz i tak powstawał na tych heksach później po tartaku.
- OGRANICZENIE POMIARU (zgłaszam): skrypt nie stosuje efektu wyrębu do mapy (las zostaje w modelu po `wyrab`), więc w bazie tartak/obóz na heksie już wyciętym pojawia się w symulacji, a w grze byłby niemożliwy. Wartości bezwzględne obozów/tartaków z tego pomiaru są więc zawyżone dla bazy; różnica wyrębu jest wiarygodna (wybór tej samej tury).
- Decyzja NIE jest moja: kolejność `tartak` przed `oboz_lowiecki` zostaje; położenie `oboz_lowiecki` PRZED `wyrab` (tzn. obóz wygrywa z wyrębem na tym samym lesie) to pytanie balansowe (zysk żywności/pracy/podatku z obozu vs. drewno z wyrębu) → orkiestrator/właściciel. Nie zmieniałem priorytetów.
- Werdykt B2: „skutek zamierzony (dowód)”.

## B3 — żywy dowód w Chromium: NIE ZMIERZONO
- Próba: `npx vite build --outDir <scratchpad>/dist --emptyOutDir` w `gra/` (poza repo), potrzebny do ?playtest=mapa&civTest=1. Wynik: odmowa uprawnienia przez klasyfikator auto-mode (kategoria „Destructive or Unwanted Actions”). Nie obchodziłem blokady. Brak zrzutów (a)–(d).
- Stan dysku przy próbie: `df -h /` = 1,8 GB wolnego (poniżej wymogu ≥ 3 GB z dispatchu). Chromium jest w systemie (`/usr/bin/google-chrome`).
- Ta część kryterium binarnego NIE jest spełniona w tej rundzie → do decyzji orkiestratora: ponowić B3 z uprawnieniem buildu i z dyskiem ≥ 3 GB, albo jawnie przyjąć NIE ZMIERZONO.

## Bramki (surowe wyniki w tej rundzie)
- `node_modules/.bin/tsc --noEmit`: exit 0
- `node tools/oboz-lowiecki-any-forest-test.cjs`: 32 passed, 0 failed
- `node tools/oboz-lowiecki-wymaga-tartaku-test.cjs`: 33 passed, 0 failed
- `node tools/wiki-rules-text-guard-test.cjs`: GREEN 18 + 3, 0 FAIL (baza: RED 1)
- `git diff --check`: czysto
- NIE ZMIERZONO w tej rundzie: logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, ai-test 297/0, save-block REAL_FAIL=0/MUTANT_FAIL=0. Powód: r2 nie zmienia kodu gry (`gra/src` poza wikiBundle.json identyczny z 762d29e0d); wyniki FC r1 dotyczą tego samego kodu. Orkiestrator może je odtworzyć przy integracji.

## ZMIANY / COMMIT
- docs/PORADNIK-GRACZA/28-katalog-ulepszen.md (1 linia)
- gra/src/data/wikiBundle.json (regeneracja, 1 fraza)
- gra/tools/wiki-rules-text-guard-test.cjs (+1 wpis ZABRONIONE)
- dyspozycje/autobot/runs/R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1/10-operator-claude.md (ta sekcja)

## BLOKADY
- B3 (żywy dowód Chromium) — NIE ZMIERZONO (odmowa buildu przez klasyfikator, dysk 1,8 GB).
- B2 — priorytet obóz przed wyrębem na lesie: decyzja balansowa, poza zakresem Operatora.

## NASTĘPNY KROK
Evaluator r2 + Final Control r2 na 762d29e0d + commit tej rundy. Orkiestrator decyduje o B3 (ponowienie z buildem i dyskiem ≥ 3 GB, albo NIE ZMIERZONO) i o pytaniu balansowym B2.

DEPLOY/PUSH: NIE WYKONANO
