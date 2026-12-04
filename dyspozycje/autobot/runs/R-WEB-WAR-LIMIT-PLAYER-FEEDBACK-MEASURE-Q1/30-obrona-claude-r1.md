STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-PLAYER-FEEDBACK-MEASURE-Q1
GOAL: ustalić, co widzi GRACZ, gdy próbuje wypowiedzieć wojnę przy wyczerpanym limicie wojen naturalnych, oraz co widzi przy limicie sojuszy (fakty do pytania ABC). Zero zmian w gra/src i gra/data.
ZMIANY/COMMIT: gra/tools/war-limit-feedback-measure.cjs (przepisany: S1–S6, hak kontaktu, poprawki z zarzutów 7); dyspozycje/.../dane/war-limit-feedback-result.json (jeden spójny zbiór, przebieg 6); zrzuty dane/*-po-kliku.png (S1–S3); usunięte: dane/probe-s2.json, dane/S1-okno-po-kliku.png, dane/S2-…-audiencja-brak-przycisku.png (nadpisane przez spójny przebieg); ten raport. Commit: patrz pole sha. Baza: 3cf72bc41 (detached).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

1. Kryterium binarne (S1–S4 NIE ZMIERZONO). PRZYJMUJĘ. Naprawione: sandbox daje realny kontakt z owner 3 przez `__dyploMapaOdkrycieTestDebug.prepareContact` (ta sama funkcja, która odkrywa cywilizację; bez tego okno pokazuje „Brak danych audiencji.”). S1–S3 mierzone realnym kliknięciem w oknie audiencji; S4 realną ścieżką propozycji sojuszu; dodane S5–S6 (AI → gracz). Wszystkie w dane/war-limit-feedback-result.json.
2. Brak werdyktu S1 w wymaganej formie. PRZYJMUJĘ. Werdykt S1 wprost: GRACZ NIE DOSTAJE INFORMACJI (o limicie). Nie dostaje odmowy, bo wypowiedzenie wojny przez gracza nie przechodzi przez bramkę limitu; wojna powstaje (dowód: S1 warPowstala = true, log [war-limit] pusty).
3. Brak pomiaru na maksimum ustawień. PRZYJMUJĘ jako BLOKADĘ, nie zmierzono. Próba: przeszukano hooki testowe (`__*TestDebug`) i `src/main.ts` pod kątem ustawienia trudności, kosztów, kultury, barbarzyńców, rzek i liczby cywilizacji — brak haka w ?playtest=mapa (jedyne parametry to dane z gra/data, których nie wolno zmieniać w tym temacie). Maksimum wg dispatchu to Trudny + Egipt + koszty ×4 + dyplomacja trudna + rivers=Dużo + civTypesCount=14. Wyniki poniżej są na DOMYŚLNYCH ustawieniach gry (flagi: limitWojenAktywny=true, maxWojenNaturalnych=1, maxWojenEpoki=1). Trudność w JSON: „NIE ZMIERZONO na maksimum”.
4. S4 nie zmierzony i nie przeanalizowany z kodu. PRZYJMUJĘ, z korektą tezy. Reguła `sojuszLimitPozwala` (ai-ai-alliance-limit.ts:60) sprawdza tylko strony będące cywilizacjami AI, ale licznik `liczbaSojuszyCywilizacji` liczy sojusze AI także z graczem (liczoneStrony = ME + owners). Ścieżka gracza↔AI jest bramkowana w `applyProposalOutcomeImpl` (main.ts:27477–27479): zaakceptowany wniosek z sojuszem jest odrzucany, gdy licznik AI strony wynosi już 2. Gracz dostaje baner. Zmierzone: S4-limit (AI 1, licznik 2): baner „Odrzucono” + „Limit 2 sojuszy na cywilizację AI został osiągnięty”, brak tekstu „Sojusz obronny zawarty”. Kontrola (licznik 1): „Przyjęto” + „Sojusz obronny zawarty”. Zastrzeżenie: pole `wynik.accepted` z hooka pokazuje wynik PRZED bramką (true w obu przypadkach); właściwy wynik to baner. Brak hooka pokazującego listę umów, więc brak dowodu w danych, że umowa nie trafiła do activeDeals — dowodem jest brak komunikatu o zawarciu.
5. Tabela ścieżek niepełna. PRZYJMUJĘ. Uzupełniona tabela w sekcji 1 niżej (zbuntowane miasto, ai.ts P4, ścieżka gracza-napastnika, sojusz gracza).
6. Wniosek §3 tylko z kodu. PRZYJMUJĘ. Zmierzone na żywo: S1 (gracz nie dostaje odmowy), S5 (AI wobec gracza z wyczerpanym limitem: wojna nie powstaje, tylko console.debug, brak nowych tekstów w UI). Interpretacja „gracz może myśleć, że AI nie chce wojny” pozostaje hipotezą — pomiar mierzy UI, nie odbiór gracza.
7. Jakość skryptu. PRZYJMUJĘ i naprawiono: usunięty martwy kod (sandboxSetup, `void`), audienceOpen liczone z DOM (wcześniej `|| true`), nagłówek zgodny z implementacją (S1 = wojna startowa 0↔1), brak zrzutu S3 — jest zrzut dane/S3-limit-z-rozejmem-po-kliku.png, jeden spójny zbiór danych (dane/war-limit-feedback-result.json), probe-s2.json usunięty.
8. Odwołanie do „poprzedniego przebiegu” z __truceTestDebug.declareWar(0,2). PRZYJMUJĘ. Odwołanie usunięte z raportu i z danych; nie ma go w skrypcie ani w wynikach, nie wykorzystuję go.

## 1. Ścieżki odmowy i wypowiedzenia (kod, zamrożony dc4149b70 + 3cf72bc41 bez zmian w grze)

Reguła: gra/src/game/diplomacy-war-limit.ts (warLimitAllows, maxWojenNaturalnych=1, limitWojenAktywny=true). Wojna i rozejm (pokój + truceUntilTurn) liczą się jako wojna; pokój bez rozejmu nie.

| Warunek | Co widzi gracz w UI | Miejsce w kodzie | Stan pomiaru |
|---|---|---|---|
| Gracz wypowiada wojnę (przycisk „Wypowiedzenie wojny” w oknie audiencji, modal „Wypowiedz wojnę”, akcja 11) | Brak odmowy i brak komunikatu o limicie; wojna powstaje; „Wypowiedzieliśmy wojnę: …” | main.ts:14532 — bramka pominięta dla `isMe(attackerId)`; diplomacyAudience.ts:1135–1172 | ZMIERZONE (S1–S3) |
| AI wypowiada wojnę graczowi, limit gracza wyczerpany | Nic w UI; wojna nie powstaje | main.ts:14532 `warLimitAllowsDeclaration` → console.debug | ZMIERZONE (S5) |
| AI wypowiada graczowi poniżej limitu | „Inkowie wypowiedziało wojnę” | ta sama ścieżka, bramka przepuszcza | ZMIERZONE (S6) |
| AI proponuje wojnę graczowi (P4) przy limicie gracza | Brak propozycji (AI nie składa wniosku) | ai.ts:7811 `!rel.limitWojenNaturalnaZablokowana`; main.ts:47701 (`limitWojenNaturalnaZablokowana: !warLimitPermits(ownerId, ME(), 'naturalna')`) | KOD; live NIE ZMIERZONO (P4 wymaga stanu zaufania i przewagi, nie ustawiono) |
| AI↔AI, limit przekroczony | Tylko console.debug | main.ts:47753 (`limitWojenNaturalnaZablokowana` dla par AI), ai.ts:7811 | KOD |
| Przejęcie zbuntowanego miasta (FALA 954): wojna wymuszona z ochrony rebeliantów | Wojna nie wybucha, przejęcie miasta zostaje (wołający ignoruje wynik bramki) | main.ts:14529–14533 (`force=true`, limit respektowany, Q50=B) | KOD; live NIE ZMIERZONO |
| Sojusz gracza z AI, licznik AI = 2 | Baner „Odrzucono” + „Limit 2 sojuszy na cywilizację AI został osiągnięty” | main.ts:27477–27479 (applyProposalOutcomeImpl), ai-ai-alliance-limit.ts:60 | ZMIERZONE (S4) |
| Sojusz AI↔AI, licznik = 2 | Brak wpływu na UI gracza (filtr dla par AI) | main.ts:26193–26205, ai-ai-alliance-tick.ts | KOD |

Przeszukanie `gra/src/ui/*`: brak tekstu ani stanu przycisku związanego z limitem wojen (0 trafień na „warLimit”/„limit wojen”). Przycisk „Wypowiedzenie wojny” nie ma stanu wyłączonego z powodu limitu (S1: disabled=false, opacity 1, pointerEvents auto).

## 2. Pomiar na żywo (Chromium headless, ?playtest=mapa&civTest=1, viewport 1600×1000, deviceScaleFactor 1, zero błędów strony)

Owner 3 („Inkowie”) dostał kontakt przez prepareContact (zaufanie 100, respekt 100, relacja neutralna). Dane: dane/war-limit-feedback-result.json.

| Scenariusz | Ustawienie przed kliknięciem | Przycisk / ścieżka | Komunikat UI | Log [war-limit] | Wojna gracz↔3 | Naturalne (wojna/rozejm) przed → po |
|---|---|---|---|---|---|---|
| S1 limit wyczerpany + klik | wojna 0↔1 (1 naturalna) | przycisk „Wypowiedzenie wojny” (aktywny), modal „Wypowiedz wojnę / Anuluj”, potwierdzenie | „Wypowiedzieliśmy wojnę: Inkowie” | brak | TAK | 1 → 2 |
| S2 kontrola poniżej limitu | pokój 0↔1, 0 naturalnych | ta sama | „Wypowiedzieliśmy wojnę: Inkowie” | brak | TAK | 0 → 1 |
| S3 limit z rozejmem | pokój 0↔1, rozejm 0↔2 (liczy się) | ta sama | „Wypowiedzieliśmy wojnę: Inkowie” | brak | TAK | 1 → 2 |
| S4 limit sojuszy (AI 1 licznik 2) | wojna zakończona pokojem; dane 1↔3 + gracz 0↔1 | propozycja „sojusz_defensywny” (realna ścieżka) | baner „Odrzucono” + „Limit 2 sojuszy na cywilizację AI został osiągnięty” | — | sojusz nie zawarty | — |
| S4 kontrola (AI 1 licznik 1) | jw. bez sojuszu gracza | ta sama | „Przyjęto” + „Sojusz obronny zawarty” | — | sojusz zawarty | — |
| S5 AI → gracz, limit gracza wyczerpany | wojna 0↔1 (1 naturalna) | __aggressorTestDebug.declareWar(3,0) = ownerDeclareWarOn | brak nowych tekstów | „[war-limit] tura 1: odmowa wojny naturalna 3->0 (limit wojen)” | NIE (neutralni) | 1 → 1 |
| S6 kontrola AI → gracz poniżej limitu | pokój 0↔1 | ta sama | „Inkowie wypowiedziało wojnę” | brak | TAK | 0 → 1 |

Zrzuty: dane/S1-limit-wyczerpany-klik-po-kliku.png, dane/S2-kontrola-ponizej-limitu-po-kliku.png, dane/S3-limit-z-rozejmem-po-kliku.png.

## 3. Werdykt dla S1 (kryterium binarne)

GRACZ NIE DOSTAJE INFORMACJI (o limicie). Przy wyczerpanym limicie gracz nie dostaje odmowy: klik w „Wypowiedzenie wojny” otwiera modal, potwierdzenie tworzy wojnę i pokazuje tylko komunikat sukcesu. Skutek dla gracza: gracz może mieć 2 wojny naturalne przy limicie 1 (S1: 1 → 2). Czy to zamierzone, rozstrzyga właściciel (pytanie ABC, warianty A/B/C z poprzedniego raportu aktualne). Zachowanie tylko po stronie AI (S5) jest ciche: gracz nie widzi żadnego komunikatu, więc odebrać może to jako „AI nie chce wojny” albo „gra nie reaguje” — to hipoteza, UI jej nie pokazuje.

## 4. Wniosek w słowach gry

- Gracz, który sam wypowiada wojnę przy limicie 1, dostaje wojnę bez ostrzeżenia i bez wyjaśnienia (sukces, nie odmowa). Limit nie działa na jego decyzje.
- Gdy AI chce wypowiedzieć wojnę graczowi, a gracz ma już wojnę lub rozejm, wojna się nie zaczyna i nic się nie pojawia na ekranie. Gra nie zawiesza się (0 błędów strony), ale brak sygnału.
- Gdy gracz chce sojuszu z AI, które ma już 2 sojusze, dostaje czytelny baner z powodem.

## 5. Stan i ograniczenia

- Trudność/koszty/kultura: NIE ZMIERZONO na maksimum (brak haka, patrz zarzut 3).
- Ścieżki bez pomiaru na żywo (tylko kod): P4 ai.ts, AI↔AI, wojna wymuszona z ochrony rebeliantów. Ich odbiór przez gracza NIE ZMIERZONO.
- Bramka `wynik.accepted` w hooku pokazuje wynik przed bramką (patrz zarzut 4); dowód odmowy to baner.
- node_modules w gra/ zainstalowane przez `npm ci --ignore-scripts` (ignorowane przez git); build w /tmp/claude-0-warlimit-build — sprzątane po commicie.

BLOKADY: maksimum ustawień (Trudny, Egipt, koszty ×4 itd.) nie ustawialne hakiem w ?playtest=mapa — pomiar na domyślnych ustawieniach; ścieżki P4/AI↔AI/rebelianci tylko z kodu.
RUNDY: 2/5 (obrona po FAIL rundy 1; zarzuty 1–8 przyjęte, 8/8 z poprawką lub dowodem).
NASTĘPNY KROK: orkiestrator — Final Control (SONNET) na commicie obrony; ewentualnie pytanie ABC o limit wojen gracza (zamierzony wyjątek vs. ograniczenie) i o komunikat przy odmowie AI.
DEPLOY/PUSH: NIE WYKONANO
