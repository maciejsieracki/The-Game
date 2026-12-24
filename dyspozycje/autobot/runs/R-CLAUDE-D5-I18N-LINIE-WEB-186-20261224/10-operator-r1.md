STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: Każda ze 186 linii ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.
ZMIANY/COMMIT: allowlista = tylko runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/ (tabela-186.tsv, 10-operator-r1.md, 12-obrona-r1.md). Brak zmian w kodzie, locales, rejestrze i gra/. Commit tematu w worktree claude-wip/d5-linie-web (SHA w polu commit wyniku obrony; plik nie zawiera własnego SHA). Korekty po zarzutach Evaluatora r1: patrz 12-obrona-r1.md.
TESTY: (1) sprawdzenie treści (każdy wiersz `tresc` = `git show <pin>:gra/<plik>` linia `linia`, po obcięciu białych znaków): 186/186 dosłownie, 0 niedosłownych (polecenie niżej). (2) Liczby statusów po deduplikacji: wiersze=186, unikalne=176, PRZENIESIONE=17, ODSTĘPSTWO=19, ZBĘDNE=25, BRAK=2, NIEUSTALONE=113; suma unikalnych = 176 (polecenie niżej). (3) `git diff --check` dla tabela-186.tsv: RC=0. (4) Brak cargo i npm: zmian w kodzie nie ma, bramka tematu tego nie wymaga; CARGO_TARGET_DIR nie utworzono.
BLOKADY: brak blokad wykonawczych. Otwarte rozstrzygnięcia danych (nie blokują tabeli, ale blokują status ODSTĘPSTWO/PRZENIESIONE): P-1 (tech.json), dane buildings.json (Mury, koszt_surowce), units.json (Zastąp specjalnie; pole Tech @07d2fbd72), wonders.json (Kamień Ha'amonga) — wszystkie do działu danych; brak zapisanej decyzji.
RUNDY: 1/5 (korekta po zarzutach Evaluatora r1 = FAIL w tej samej rundzie; opis w 12-obrona-r1.md).
NASTĘPNY KROK: Evaluator r2 sprawdza tabela-186.tsv (kolumna duplikat_z, statusy po korekcie, grupy G-A..G-M, dane pinów) względem L1-L5.
DEPLOY/PUSH: NIE WYKONANO

## Pomiar i metoda
- Pin każdego wiersza jest w kolumnie `pin` (9b019a7d8 lub 07d2fbd72, zgodnie z K4). Web-pliki czytane przez `git show <pin>:gra/<plik>`. Port: stan f87e6bb58 (src-tauri/frontend-v2, rust-port/engine).
- Kolumna `duplikat_z`: `-` dla wiersza unikalnego; numer wiersza pierwszego wystąpienia dla duplikatu (ten sam plik, linia i pin). 10 duplikatów: 2→1, 4→3, 10→9, 13→12, 14→12, 54→53, 67→66, 122→121, 171→170, 173→172. Liczby statusów liczone tylko po wierszach z `-`.
- 186 to liczba wpisów K4 (k4-kandydaci.txt, PIN-RESZTA-20261223). Unikalnych linii weba (plik, linia, pin) jest 176.
- Dane (L3/L4): porównanie plików JSON web (pin wiersza) z port rust-port/engine/data/*.json (f87e6bb58):
  - counters.json: bajt-w-bajt równe @9b019a7d8 (pin wiersza 111).
  - civs.json: bajt-w-bajt równe (07d2fbd72 i 9b019a7d8).
  - terrain-improvements.json: bajt-w-bajt równe (9b019a7d8).
  - power-params.json: bajt-w-bajt równe (07d2fbd72 i 9b019a7d8).
  - tech.json @9b019a7d8: 7 z 32 rekordów różni się (bez klucza id, który ma tylko port): Koszt nauki (Brązownictwo, Gospodarka wodna, Koło), Poziom/Wymaga (Garncarstwo), Odblokowuje budynek (Hutnictwo żelaza, Obróbka żelaza, Sztuka wojenna), Wymaga (Sztuka wojenna). Zbiór 32 nazw identyczny, kolejność różna (poz. 2: Garncarstwo vs Murarstwo). Opisane też w P5-5-PORT-POZIOM2.md:121 (3 technologie, pomiar wcześniejszy).
  - tech.json @07d2fbd72: 5 rekordów różni się: Odblokowuje budynek (Murarstwo, Jeździectwo, Budownictwo, Sztuka wojenna), Uwagi i Odblokowuje budynek (Oblężnictwo).
  - buildings.json @9b019a7d8: web 43 rekordy, port 44: web 'Mury' (techUnlock Budownictwo) vs port 'Mury ceglane' (Budownictwo) i 'Mury kamienne' (Murarstwo); koszt_surowce różny w 30 rekordach (np. Akademia: web drewno 40 + cegla 70, port drewno 70 + kamien 70 + cegla 70). buildings.json @07d2fbd72 = port (bajt-w-bajt).
  - units.json @9b019a7d8: 75 rekordów, nazwy i pole Tech zgodne; 21 rekordów różni się polem 'Zastąp specjalnie' (np. Berserker germański: web '—', port 'Wojownik germański').
  - units.json @07d2fbd72: pole Tech różni się w 27 jednostkach (web 'Sztuka wojenna', port np. Konnica 'Jeździectwo', Katapulta 'Oblężnictwo').
  - wonders.json @9b019a7d8: Kamień Ha'amonga — web bonusy.teren (2 wpisy) brak w porcie. @07d2fbd72 = port (bajt-w-bajt).
- Osiągalność (L2, pomiar operatora, nie powtórzony w obronie): statyczny graf importów od src-tauri/frontend-v2/src/main.ts (90 modułów). Z 16 plików osiągalny tylko ui/icons/brandAssets.ts (przez ui/newGameFlow.ts). Pozostałe 15 nie jest osiągalnych z main.ts (main.ts ok. 158-160: „Other panels stay unmounted”).
- Rozbieżność dispatchu (nit): 00-dispatch.md mówi „186 linii w 17 plikach”; tabela ma 16 plików (bez unitMiniPreview.ts i diplomacyAcceptanceBalance.ts, które są poza zakresem K4). Liczba 186 zgadza się z dispatchem.

## Ustalenia ponad tabelą
- P-1 (dane tech.json): patrz wyżej. Wiersze 108, 140, 163, 164, 165, 179 mają NIEUSTALONE z dowodem danych, nie PRZENIESIONE. Dział danych (decyzja właściciela danych), bez zapisanej decyzji nie ma ODSTĘPSTWA.
- P-2 (provider koszyka): DiplomacyQueriesProvider nie jest instalowany w src-tauri/frontend-v2/src. installDiplomacyQueries występuje w controller/diplomacyQueries.ts:57 i reeksporcie controller/index.ts:26; diplomacyQueries() rzuca wyjątek (diplomacyQueries.ts:67). Funkcje Rust sum_basket_pn*, fair_give_pn, trade_trust_from_deal, gift_trust_from_pn: 0 odwołań w src-tauri/src. Wiersze wykorzystujące tę ścieżkę mają NIEUSTALONE („Rust-only, niepodłączone”).
- P-3 (rozbieżność domyślnej wartości): web treatySummaryHtml `rel = ctx.relacjaTotal ?? 100` (wiersze 53-54, web 1125); port computeAvailableTypes `?? 0`. NIEUSTALONE.
- P-4 (identyfikatory właściciela): web proposerOwnerId: 0 i playerOwnerId: 0 (web 200-201, 2771-2772); port rulesCtx (port 72-80) nie przenosi pól. Rust ProposalPnOptions (diplomacy.rs:2104-2110) ma proposer_owner_id: Option, a basket_side_difficulty_multiplier (diplomacy.rs:2126) dla None zwraca 1.0. NIEUSTALONE (grupa G-L).
- P-5 (sprzeczność komentarza): port 225-227 twierdzi, że wycenę miasta liczy Rust. Rust nie ma wariantu miasta (diplomacy_basket.rs:69-70 NIE_ZMIERZONO). Wiersze 30, 36: BRAK.
- P-6 (tempo): Rust ProposalPnOptions nie ma pola tempa, a web przekazuje tempoGry do wyceny koszyka. Wiersze 18, 19, 27, 33, 35: NIEUSTALONE (grupa G-K). Dane tempa istnieją w web (tech.json, klucz tempo_gry).

## Grupy (L2)
Każdy wiersz 1-186 należy do dokładnie jednej grupy (sprawdzone: suma 186, bez duplikatów i braków). Wiersze duplikatów należą do grupy swojego wiersza pierwotnego.

G-A BRAK, wycena miasta w koszyku (wiersze 30, 36)
- Gracz w webie: pozycja „miasto” w koszyku z ceną PW i „(pokój)”. W porcie renderowanie pozycji miasta istnieje (port 235-239), wyceny nie ma.
- Pliki: web gra/src/ui/diplomacyTradeBasket.ts:191-229; port src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:217-227; Rust rust-port/engine/src/domain/diplomacy_basket.rs:69-70.
- Dane z silnika: wycena miasta (cityPn, cityWeight, basketActionId); w Rust brak wariantu BasketItemKind.
- Panel nieosiągalny z main.ts. Dział: propozycja D3 (dyplomacja/handel), do potwierdzenia przez orkiestratora. Rozmiar: średni.

G-B ODSTĘPSTWO i NIEUSTALONE, wycena koszyka przez DiplomacyQueriesProvider (wiersze 5-8, 16, 20, 22, 23, 26, 28, 29, 31, 32, 34 — Rust-only; 89, 90, 100 — ODSTĘPSTWO; 91, 92, 94, 97, 98, 101-104 — NIEUSTALONE)
- Gracz: balans do minimum sprawiedliwości, szybki koszyk, wycena PW pozycji. Port deleguje do DiplomacyQueriesProvider (P5.6-Z5, P5-6-PORT-CYKLE.md:214, :230). Brak funkcji Rust: balance_to_fair, quick_deal, turns_multiplier( bez definicji.
- Pliki: web gra/src/game/diplomacy-ai-offer-balance.ts:677, gra/src/game/diplomacy-pn-engine.ts:397; port diplomacyTradeBasket.ts:2755-2757, 3049.
- Panel nieosiągalny z main.ts. Dział: propozycja D3. Rozmiar: duży.

G-C ODSTĘPSTWO, bonusy cywilizacji w oknie bitwy (wiersze 120-136; 118 PRZENIESIONE: sygnatura commanderHtml)
- Gracz: chipy bonusów cywilizacji w oknie przedbitewnym. Port czyta gotowe PreBattleSide.bonusChips z DTO (preBattle.ts:89, 716). Producent w Rust nie istnieje (grep bonus_chip, bonusChip, chip_text w rust-port/engine, view-model, src-tauri/src: 0). Odstępstwo zapisane jako otwarta pozycja: P5-6-PORT-CYKLE.md:230.
- Pliki: web gra/src/ui/preBattle.ts:609-616, 716-727, 907, 925-926; gra/src/game/civ-bonuses.ts; port src-tauri/frontend-v2/src/ui/preBattle.ts:706-730, 890-926.
- Dane z silnika: CivBonusLite, efekty bonusów, teren, skład armii do bonusów. preBattle nieosiągalny z main.ts. Dział: do ustalenia przez orkiestratora. Rozmiar: średni.

G-D NIEUSTALONE, podsumowanie traktatu, strony i zapytania o wycenę (wiersze 55-67, 69-79, 84-88)
- Gracz: podgląd PW traktatu i podsumowanie koszyka. Port liczy przez basketSummary/treatyBasketSummary z DTO providera, który nie jest instalowany (wiersze 72, 77, 78, 88 — Rust-only, port czyta s.summaryFairMinPn i s.giftTrust z DTO, port 2073, 2137).
- Brak Rust dla computePlayerAcceptanceSides, bilateralTreatyDisplayPw, sideDisplayOfferPw, validateTradeBasketSides, diplomacyDobraWolaFromSurplus (typ Goodwill w diplomacy.rs:1308 istnieje, funkcji nie znaleziono).
- Dział: D3. Rozmiar: średni.

G-E NIEUSTALONE, nauka i koszty na drzewku (wiersze 141-159, 167-169)
- Gracz: koszt nauki z tempem i trudnością, epoka na drzewku, lista badań. Port czyta ResearchViewDto (treeEpoch, effectiveCost, hubEntries). Producent żadnego z pól nie istnieje w drzewie (grep tree_epoch|treeEpoch|effective_cost|effectiveCost|hub_entries|hubEntries w rust-port i src-tauri/src: 0). Rust ma scaled_research_cost (player.rs:559), ale nie jest podłączony do DTO. Tempo i trudność nie są czytane w techTreeView.readState (port 249-256).
- Dział: do ustalenia. Rozmiar: średni do duży.

G-F NIEUSTALONE, panel miasta (wiersze 170-175)
- Typ City zmieniony na CityRefDto, parametr map usunięty (cityUxFrame.ts:219-222). Czy sekcje wymagające mapy mają odpowiednik, nieustalone. Rozmiar: mały do średni.

G-G NIEUSTALONE, kategoria jednostki (wiersze 112-116, 182)
- categoryOf (web units/setup.ts:244, cztery argumenty) zastąpione unitCategoryFromCatalog(name, withDef) (controller/staticCatalog.ts:43). Inna sygnatura, logika nieporównana. Rozmiar: mały.

G-H NIEUSTALONE, pojedyncze wartości i funkcje (wiersze 49, 50, 53, 54, 106, 137, 139, 166, 184)
- Klucze surowców (diplomacyHandelSurowceCatalog vs handelSurowceKeys), scaleTerrainImprovementWorkCost, terrainUnlockLabelsForTech, PLAN_MAX (= RESEARCH_QUEUE_MAX = 4 w gra/src/game/playerState.ts:82), CIV_BUILD_STAMP vs perfDiagnostics().buildStamp. Rozmiar: mały.

G-I PRZENIESIONE i NIEUSTALONE, katalog danych zamiast importu JSON (PRZENIESIONE: 105, 107, 110, 111, 160, 162, 176, 178, 183, 185; NIEUSTALONE z danymi: 42, 108, 109, 140, 161, 163, 164, 165, 177, 179, 180, 181, 186)
- Ta sama konstrukcja, źródło staticCatalog() albo import JSON. Dla PRZENIESIONE: dane porównane (patrz wyżej: counters, civs, terrain-improvements, power-params bajt-w-bajt; pole Tech w units @9b019a7d8 zgodne we wszystkich 75 rekordach). Dla NIEUSTALONE: rozbieżność danych (P-1, Mury, koszt_surowce, Zastąp specjalnie, Kamień Ha'amonga, pole Tech @07d2fbd72).
- Dział: dział danych (D2 lub właściciel tech.json/buildings.json, do potwierdzenia). Rozmiar: mały (ujednolicenie danych), średni (decyzje o Mury i kosztach).

G-J ZBĘDNE (wiersze 1, 3, 9, 11, 12, 15, 17, 21, 38-41, 43-48, 52, 83, 93, 99, 117, 119, 138)
- Linie składniowe (puste, nawiasy, `);`, `});`) oraz martwy kod na pinie: defaultUnitOptions, defaultZlozeOptions, defaultResourceOptions nie mają wywołań w 9b019a7d8 (grep). Port usunął je (diplomacyTradeBasket.ts:444-445, komentarz P5.6). Rzutowanie `as ProposalActionId` (wiersz 52) nie ma skutku w runtime.

G-K NIEUSTALONE, tempo gry w wycenie koszyka (wiersze 18, 19, 27, 33, 35)
- Gracz w webie: koszt PW pozycji koszyka zależy od tempa gry (resolveTempo: ctx.tempoGry ?? 'standardowa', web diplomacy-acceptance-points.ts:361-368). W porcie resolveTempo i pole tempo przechodzą do rulesCtx (port 72-80, tempoGry) i do DTO providera, ale Rust ProposalPnOptions (diplomacy.rs:2104-2110) nie ma pola tempa. Czy wpływ tempa na PN jest w Rust, nieustalone.
- Pliki: web gra/src/ui/diplomacyTradeBasket.ts:187-188, 203, 224, 228; port src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts (resolveTempo, rulesCtx :72-80). Dane: gra/data/tech.json, klucz tempo_gry.
- Panel nieosiągalny z main.ts (pomiar operatora). Dział: propozycja D3 (wycena dyplomacji), do potwierdzenia. Rozmiar: średni (pole w Rust plus test parzystości).

G-L NIEUSTALONE, identyfikatory właściciela w wycenie (wiersze 24, 25, 95, 96)
- Gracz: wycena PW propozycji zależy od poziomu trudności strony; web przekazuje proposerOwnerId: 0 i playerOwnerId: 0 (web 200-201, 2771-2772). Port rulesCtx nie przenosi tych pól (port 72-80). Rust basket_side_difficulty_multiplier (diplomacy.rs:2126) dla proposer = None zwraca 1.0, więc skutek może różnić się od web (bez potwierdzenia).
- Pliki: web gra/src/ui/diplomacyTradeBasket.ts:200-201, 2771-2772; port src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:72-80; Rust rust-port/engine/src/domain/diplomacy.rs:2104-2126.
- Panel nieosiągalny z main.ts. Dział: propozycja D3. Rozmiar: mały (ustalić, czy 0 oznacza „brak właściciela”, i przekazać pole).

G-M PRZENIESIONE, renderowanie pozycji i formatowania koszyka (wiersze 37, 51, 68, 80, 81, 82)
- Gracz: opis pozycji koszyka (da-deal-item) i tryb „na turę / jednorazowo”. Port ma te same linie (port 1960-1962 fmtCtx; 1975 i 1067 znacznik da-deal-item z renderBasketItemValueHtml). Nie ma braku dla gracza, ale panel nieosiągalny z main.ts.
- Pliki: web gra/src/ui/diplomacyTradeBasket.ts:238, 1088, 1988, 2103-2105; port src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:235, 1067, 1975, 1960-1962.
- Dział: brak pracy; do potwierdzenia przy G-B (ten sam panel). Rozmiar: brak.

## Statusy (ID wierszy; unikalne, bez duplikatów)
- PRZENIESIONE (17): 37, 51, 68, 80, 81, 82, 105, 107, 110, 111, 118, 160, 162, 176, 178, 183, 185
- ODSTĘPSTWO (19): 89, 90, 100, 120, 121, 123-136
- BRAK (2): 30, 36
- ZBĘDNE (25): 1, 3, 9, 11, 12, 15, 17, 21, 38-41, 43-48, 52, 83, 93, 99, 117, 119, 138
- NIEUSTALONE (113): 5-8, 16, 18-20, 22-29, 31-35, 42, 49, 50, 53, 55-66, 69-79, 84-88, 91, 92, 94, 95, 96, 97, 98, 101-104, 106, 108, 109, 112-116, 137, 139-159, 161, 163-175 (bez 171, 173: duplikaty), 177, 179-182, 184, 186

Uwaga do listy NIEUSTALONE: liczba 113 jest liczbą unikalnych wierszy po wykluczeniu duplikatów; wiersze 54, 67, 122, 171, 173 są duplikatami i nie są liczone osobno.

## Podsumowanie dla orkiestratora (L5)
- Liczby (unikalne wiersze, suma 176; 186 = wpisy K4, z tego 10 duplikatów): PRZENIESIONE 17, ODSTĘPSTWO 19, ZBĘDNE 25, BRAK 2, NIEUSTALONE 113.
- Grupy BRAK od najważniejszej dla gracza: G-A wycena miasta w koszyku (wiersze 30, 36). Grupy ODSTĘPSTWO: G-B (część: wycena koszyka przez provider, który nie jest instalowany), G-C (bonusy bitewne). Wszystkie panele są nieosiągalne z main.ts (pomiar operatora).
- NIEUSTALONE koncentruje się w G-B (Rust-only), G-D i G-E. Rozstrzygnięcie wymaga: zainstalowania DiplomacyQueriesProvider (P5.6-Z5), decyzji o parzystości danych (P-1, Mury, koszty budynków, Zastąp specjalnie, Kamień Ha'amonga, pole Tech @07d2fbd72), oraz tempa i identyfikatorów właściciela (G-K, G-L).
- Grupy tempa (G-K, 5 wierszy) i identyfikatorów właściciela (G-L, 4 wiersze) są w podsumowaniu, z polami L2.

## Polecenie sprawdzające (uruchomione w katalogu worktree, z korzenia repo)
```
python3 - <<'EOF'
import subprocess
TSV = "dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/tabela-186.tsv"
rows = [l.split("\t") for l in open(TSV, encoding="utf-8").read().split("\n")[1:] if l]
cache, bad = {}, []
for r in rows:
    nr, plik, linia, pin, tresc = r[0], r[1], int(r[2]), r[3], r[4]
    if (pin, plik) not in cache:
        cache[(pin, plik)] = subprocess.run(["git", "show", f"{pin}:gra/{plik}"], capture_output=True, text=True, check=True).stdout.split("\n")
    s = cache[(pin, plik)][linia - 1].strip()
    if (tresc if tresc != "<pusta>" else "") != s:
        bad.append(nr)
print("wiersze:", len(rows), "niedosłowne:", bad)
EOF
awk -F'\t' 'NR>1{n++; if($8=="-"){u++; s[$6]++}} END{printf "wiersze=%d unikalne=%d", n, u; for(k in s) printf " %s=%d", k, s[k]; print ""}' dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/tabela-186.tsv
```
Wynik (r1 po korekcie): wiersze: 186 niedosłowne: [] ; wiersze=186 unikalne=176 PRZENIESIONE=17 ODSTĘPSTWO=19 ZBĘDNE=25 BRAK=2 NIEUSTALONE=113.

DEPLOY/PUSH: NIE WYKONANO
