STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-PLAYER-FEEDBACK-MEASURE-Q1
GOAL: ustalić, co widzi GRACZ przy próbie wypowiedzenia wojny przy wyczerpanym limicie wojen naturalnych (fakty do pytania ABC) oraz zmierzyć limit 2 sojuszy.
ZMIANY/COMMIT: zero zmian w gra/src i gra/data. Dodane: gra/tools/war-limit-feedback-measure.cjs (allowlista gra/tools/war-limit-feedback-*.cjs), dane i zrzuty w runs/R-WEB-WAR-LIMIT-PLAYER-FEEDBACK-MEASURE-Q1/dane/. BAZA: dc4149b70 (origin/main). Commit: patrz pole sha w odpowiedzi.
DEPLOY/PUSH: NIE WYKONANO

## 1. Fakty z kodu (dc4149b70, zmierzone czytaniem źródła)

Reguła limitu: `gra/src/game/diplomacy-war-limit.ts` (`warLimitAllows`, `maxWojenNaturalnych` = 1, `limitWojenAktywny` = true w `gra/data/diplomacy-war-limit-params.json`). Limit liczy wojny naturalne i epoki OSOBNO po stronie napastnika i obrońcy; rozejm (pokój + truceUntilTurn) LICZY SIĘ jako wojna (`isWarForLimit`, `warTypesForOwner` w main.ts ~26400).

Ścieżki decyzji (main.ts):

| Warunek | Co dzieje się w UI gracza | Miejsce w kodzie |
|---|---|---|
| Gracz wypowiada wojnę (przycisk „Wypowiedz wojnę” w oknie dyplomacji, akcja 11, lub pasek akcji „Wojna”) | Modal „Wypowiedz wojnę” → `playerDeclareWarOnOwner`. BRAK wywołania bramki limitu. Wojna powstaje; komunikat sukcesu „Wypowiedziałeś wojnę: …” | diplomacyAudience.ts:1135–1172; main.ts:14479 (`playerDeclareWarOnOwner`), :28257 (akcja 11) |
| Gracz jako napastnik, limit wyczerpany | Brak odmowy i brak komunikatu. Komentarz w kodzie: „Gracz jako napastnik nieograniczony (jego wybór)” (main.ts ~26459) | main.ts:26459–26470; `ownerDeclareWarOn` pomija bramkę dla `isMe(attackerId)` (main.ts:14532) |
| AI wypowiada wojnę graczowi, limit obrońcy (gracza) wyczerpany | Wojna nie wybucha; UI NIE pokazuje nic. Jedyny ślad: `console.debug('[war-limit] tura N: odmowa wojny …')` | main.ts:26453–26457 (`warLimitAllowsDeclaration`), :14532 |
| AI↔AI, limit przekroczony | Ten sam log konsolowy, bez UI | main.ts:12764, :46556, :48282 |
| Wojna wymuszona z ochrony rebeliantów | Limit respektowany (Q50=B), bez UI | main.ts:14532 (`force=true`) |

Wyszukiwanie w `gra/src/ui/*`: brak jakiegokolwiek tekstu/stanu przycisku związanego z limitem wojen (`warLimit`, „limit wojen” — 0 trafień). Przycisk „Wypowiedz wojnę” nie ma stanu wyłączonego z powodu limitu.

## 2. Pomiar na żywo (Chromium, ?playtest=mapa&civTest=1, headless)

Skrypt: `gra/tools/war-limit-feedback-measure.cjs`. Wynik: `dane/war-limit-feedback-result.json`, `dane/probe-s2.json`, zrzuty `dane/S1-okno-po-kliku.png`, `dane/S2-kontrola-ponizej-limitu-audiencja-brak-przycisku.png`.

Ustawienia: limitWojenAktywny = true, maxWojenNaturalnych = 1, maxWojenEpoki = 1 (domyślne dane). Trudność: NIE ZMIENIANA; sandbox ?playtest=mapa nie daje hakiem wyboru Trudnego/Egiptu/kosztów (dispatch: „maksimum tam, gdzie hak pozwala” — hak nie pozwala, NIE ZMIERZONO na maksimum). Zrzuty przy deviceScaleFactor 1.

Ograniczenie sandboksa (kluczowe): w ?playtest=mapa są 2 realni gracze (owner 0 = gracz, owner 1 = AI). Gracz zaczyna w stanie WOJNY z owner 1 (naturalna). Syntetyczni owner 2..5 (`__audienceRelTestDebug.setupThirdParties`, `__aggressorTestDebug.contact`) nie mają danych dyplomatycznych: okno audiencji pokazuje „Brak danych audiencji.” (zrzut S1), więc przycisk „Wypowiedz wojnę” wobec nich nie istnieje. Realny klik w oknie dyplomacji wobec drugiego państwa nie był więc możliwy w tym sandboksie.

| Scenariusz | Ustawienie | Wynik pomiaru | Wojna gracz↔3 powstała? |
|---|---|---|---|
| S1 limit wyczerpany + klik | gracz↔1 w wojnie (nat=1) | NIE ZMIERZONO: okno audiencji dla owner 3 = „Brak danych audiencji.”, brak przycisku | nie zmierzono (stan: neutralni) |
| S2 kontrola poniżej limitu | gracz↔1 zakończona pokojem (`endWarByPeaceForTest`, blokada pokoju do tury 11), nat=0 | NIE ZMIERZONO: ten sam brak przycisku dla owner 3 | nie zmierzono |
| S3 limit z rozejmem | gracz↔1 pokój, gracz↔2 rozejm (`acceptTruceForTest(2,10)` = „Rozejm zawarty”, truceUntilTurn 11) | NIE ZMIERZONO: brak przycisku dla owner 3 | nie zmierzono |
| S4 limit 2 sojuszy | — | NIE ZMIERZONO: sandbox ma 1 realnego AI; brak hakiem ścieżki sojuszy gracz↔AI z dwoma partnerami | — |

Konsola: 0 wpisów `[war-limit]` i 0 błędów strony we wszystkich przebiegach (bez wojny wywołanej AI nie ma odmowy do zalogowania).

Weryfikacja hakiem wojny (poza pomiarem UI): `__truceTestDebug.declareWar(0,2)` (wojna realna, bez force) — w poprzednim przebiegu skrypt ustawiał to dla S1, potem usunięte, bo owner 2 nie ma audiencji. Nie wnioskuję z tego nic o UI.

## 3. Wniosek w słowach gry (z kodu; na żywo NIE ZMIERZONO)

- Gracz nie dostaje informacji o limicie, bo limit go nie dotyczy przy własnym wypowiedzeniu: przycisk działa, wojna powstaje, a komunikat dotyczy sukcesu. To wynika z zamierzonej reguły „gracz jako napastnik nieograniczony”, nie z braku komunikatu. Gracz nie zobaczy więc odmowy, bo odmowy nie ma.
- Limit dotyczy: AI wypowiadających wojnę graczowi (gdy gracz ma już 1 wojnę naturalną lub rozejm, AI nie wypowie), AI↔AI i wojen wymuszonych. Te odmowy są ciche (tylko console.debug). Gracz może więc odczytać to jako „AI nie chce wojny” albo „gra się zawiesiła” — to hipoteza, nie zmierzona.
- Rozbieżność do decyzji właściciela (pytanie ABC, nie wniosek techniczny): gracz może mieć dowolnie wiele wojen naturalnych jako napastnik, a AI nie może wypowiedzieć wojny graczowi powyżej limitu obrońcy. Opis danych („na cywilizację, atakujący i obrońca osobno”) nie mówi wprost, czy gracz jest wyjątkiem.

## 4. Limit wojen — fakty do pytania ABC (czy gracz potrzebuje komunikatu)

Warianty do rozstrzygnięcia przez właściciela, bez decyzji w tym temacie:
- A: brak komunikatu (stan dzisiejszy; gracz nie ma odmowy do pokazania, bo własna wojna nie jest limitowana).
- B: komunikat przy odmowie AI (np. „AI nie może wypowiedzieć wojny: limit wojen”) — wymaga zmiany w `warLimitAllowsDeclaration`, które dziś loguje tylko do konsoli.
- C: limit także dla gracza jako napastnika — zmienia zamierzoną regułę; wymaga osobnej decyzji.
Konsekwencja testowa: pomiar S1–S3 do powtórzenia po naprawie sandboksa (dwóch realnych przeciwników w audiencji, np. przez playtest z trzecim realnym AI), oraz S4.

## 5. Uwagi dla orkiestratora

- Brak zmian w grze; allowlista zachowana (gra/tools/war-limit-feedback-*.cjs, runs/R-WEB-…/**). `git add` tylko ścieżek tematu.
- node_modules w gra/ zainstalowane przez `npm ci --ignore-scripts` (poza repo, nie commitowane); build do /tmp/claude-0-warlimit-build — do usunięcia przy sprzątaniu.
- Do zrobienia przed pomiarem S1–S4 w pełni: sandbox z 3 realnymi przeciwnikami (lub hak ustawiający kontakt i dane audiencji dla syntetycznego owner) — NIE wykonane w tej rundzie.
- Tematy pokrewne (nie ruszane): REBELFORCE/WARRESPECT, VERIFY-LIVE-MAX (limit z graczem seed 4242, 0 naruszeń).

RUNDY: 1/5
BLOKADY: brak realnej audiencji dla drugiego państwa w ?playtest=mapa (S1–S4 NIE ZMIERZONO); brak haka do ustawienia trudności/kosztów na maksimum.
NASTĘPNY KROK: decyzja orkiestratora, czy powtórzyć pomiar S1–S4 w sandboksie z trzema realnymi przeciwnikami (osobny temat), oraz pytanie ABC wg wariantów A/B/C z sekcji 4 po turnieju C-018.
DEPLOY/PUSH: NIE WYKONANO
