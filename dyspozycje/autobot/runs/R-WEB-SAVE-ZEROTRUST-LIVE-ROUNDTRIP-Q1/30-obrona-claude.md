# R-WEB-SAVE-ZEROTRUST-LIVE-ROUNDTRIP-Q1 — obrona Operatora (runda 1, Haiku)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo; zero zmian `gra/src`, `gra/data`, testów, progów, WERSJE.md)
TEMAT: R-WEB-SAVE-ZEROTRUST-LIVE-ROUNDTRIP-Q1
GOAL: zmierzyć na żywo (Chromium, realny zapis przez grę) skutek poprawki licznika zerowego zaufania AI w zapisie (kandydat dc57a8395 = baza f3379986c + `meta.zeroTrustCounters`).
BAZA/KANDYDAT: kandydat `dc57a8395c389cffc40a72912ea7072108c218f1` (wykonano `git checkout --detach`); baza `f3379986cc879ebed7022e76209f78ea4fa477a4`.

## Odpowiedzi na zarzuty Evaluatora

| nr | zarzut | rozstrzygnięcie | dowód |
|---|---|---|---|
| 1 | brak `10-operator-claude.md` | PRZYJMUJĘ. Dodany `10-operator-claude.md` (krótki raport Operatora, rundy 1). | pliki w tym katalogu |
| 2 | brak `gra/tools/save-zerotrust-live-*.cjs` | PRZYJMUJĘ i NAPRAWIONE. Dodany `gra/tools/save-zerotrust-live-roundtrip.cjs` (tryby `pair`, `oldload`, `compare`). | `git status`: nowy plik w allowliście |
| 3 | brak tabeli ≥8 komórek i scenariusza kontrolnego | Scenariusz kontrolny (Egipt, ziarno 4242, zapis T25): ZROBIONE, rozstrzygnięcie zgodne z oczekiwaniem (baza RÓŻNE, kandydat RÓWNE). Tabela: ZROBIONE 3 komórki, NIE ZMIERZONO pozostałe 5+ (patrz sekcja „Nie zmierzono”). Kryterium ≥8 komórek NIESPEŁNIONE. | sekcja Wyniki, `wyniki-zerotrust-live.json` |
| 4 | brak pomiaru starego zapisu z bazy f3379986c | PRZYJMUJĘ i ZROBIONE: zapis wykonany bazą (bez pola) wczytany w bundlu kandydata — gra wczytuje się, licznik 0, konsola bez błędów, przebieg identyczny z wczytaniem tego samego zapisu w bazie (T25–T31 RÓWNE). | komórka 3 |
| 5 | brak pokazanego pliku zapisu z `meta.zeroTrustCounters` i round-tripu | PRZYJMUJĘ i ZROBIONE: pokazany realny plik zapisu kandydata (24 trójki dla Egiptu, 22 dla Rzymian), round-trip zapis → wczytaj → zapis: licznik identyczny (RÓWNE). | sekcja „Plik zapisu” |
| 6 | umowy AI–gracz nierozstrzygnięte | ODPOWIEDŹ: kod POTWIERDZA, że licznik obejmuje pary AI–gracz (`zeroTrustCountersForSave`: `partners = [ME(), ...ais]`, main.ts:26154; `tickZeroTrustTreaties` zrywa też umowy z `partner === ME()`, main.ts ~26189). W zmierzonych zapisach nie ma żadnej trójki z gracza (partner 0), więc scenariusz AI–gracz NIE został wywołany na żywo → NIE ZMIERZONO (uczciwie) po próbie: w obu scenariuszach zerowego zaufania gracz nie dostał wpisu. | sekcja „Umowy z graczem” |
| 7 | brak ostrzeżeń konsoli i anomalii | PRZYJMUJĘ i ZROBIONE: unikalne błędy konsoli (error) = 0 i pageerror = 0 we wszystkich uruchomieniach; unikalne ostrzeżenia (warning, bez komunikatu GL) zliczone i zapisane; anomalie opisane niżej. | sekcja „Konsola i anomalie” |

## Ustawienia (maksimum wg ZASADY TESTOWANIA)

Trudny; koszt jednostek `wysoki`; koszt budynków `wysoki`; wzrost ludności `wysoki` (najwyższy poziom tempa w haku); barbarzyńcy `trudny`; wojna `trudna`; kultura i religia `trudny` (gracz i AI). Maksimum rozumiane jako najwyższa wartość etykiety w haku `__settingsLive.startNewGame` (`wysoki`/`trudny`/`trudna`). Brak innego, wyższego poziomu w haku — NIE ZMIERZONO, czy istnieje wyższy poziom w UI.

Odstępstwo harnessu (identyczne w obu bundlach): przed każdym końcem tury skarb gracza doładowywany do 300 i zapas żywności do 300 (`__ledgerRealPathDebug.setTreasury`, `__hudGrossNetTestDebug.setFoodReserve`). Powód: przedistniejąca bramka „EndTurn blocked: prognoza skarbca/spichlerza < 0 (NNS)” zatrzymywała partię w T20 (pierwszy przebieg kontrolny kandydata, zapisany w logu jako błąd „tura nie przechodzi”). Ta sama procedura w kontroli i w zapisie.

## Wyniki

Zapis w T25, przebieg N = 6 tur po wczytaniu (T25–T31). Porównanie: tura po turze, pola miasta/jednostki/skarb/zapas żywności każdego właściciela (`wyniki-zerotrust-live.json`, pełne dane w scratchpadzie).

### Komórka 1 — Egipt, ziarno 4242, T25 (scenariusz kontrolny)

Przebieg „kontrola” (bez zapisu) vs „zapis” (realny `saveRoundTrip` + wczytanie):

| tura | baza f3379986c | kandydat dc57a8395 |
|---|---|---|
| T25 | RÓWNE | RÓWNE |
| T26 | RÓWNE | RÓWNE |
| T27 | RÓŻNE — skarb: AI 4 = 936 (kontrola) vs 1010 (zapis); AI 7 = 260 vs 332 | RÓWNE |
| T28–T31 | RÓŻNE (skarb; T30 +jednostki; T31 +miasta, jednostki, skarb) | RÓWNE |

Wartości z dispatchu (rozjazd 936/260 vs 1010/332) odtworzone dokładnie. Przebiegi kontrolne baza vs kandydat: identyczne T25–T31 (poprawka nie zmienia gry bez zapisu).

Uwaga o czasie: dispatch podawał zerwanie umowy handlowej w T26 (kontrola) vs T30 (zapis). Harness nie przechwytywał komunikatów `console.log` (tylko error/warning), więc momentu zerwania umowy NIE ZMIERZONO bezpośrednio; rozjazd mierzony jest na skarbie, nie na zdarzeniu dyplomatycznym.

### Komórka 2 — Rzymianie, ziarno 1337, T25

| tura | baza | kandydat |
|---|---|---|
| T25–T29 | RÓWNE | RÓWNE |
| T30–T31 | RÓŻNE — skarb (zapis vs kontrola) | RÓWNE |

Przebiegi kontrolne baza vs kandydat: identyczne T25–T31.

### Komórka 3 — stary zapis (baza f3379986c, bez pola) wczytany w kandydacie, Egipt 4242 T25

- Plik zapisu bazy: brak `meta.zeroTrustCounters` (potwierdzone: `present: false`).
- Kandydat wczytuje go realnie (`__truceTestDebug.loadForTest` → `loadGameFromSlot`), licznik po wczytaniu = 0, brak błędu konsoli, brak pageerror.
- Przebieg T25–T31 kandydata po wczytaniu: RÓWNE względem przebiegu zapisu w bazie (ten sam zapis wczytany w bazie). Konkretnie: AI 4 skarb 1010 i AI 7 skarb 332 w T27 — jak w bazie.

### Plik zapisu (kandydat) — `meta.zeroTrustCounters`

Egipt T25 (format `[ai, partner, licznik]`, 24 trójki), fragment: `[[1,28,3],[4,7,4],[4,10,3],[4,31,2],[7,4,4],[10,4,3],[10,16,2],[10,19,2],[10,25,14],[10,28,5],[10,34,3],[13,37,6],[16,10,2],[16,22,7],[19,10,2],[19,31,5],[22,16,7],[25,10,14],[28,1,3],[28,10,5],[31,4,2],[31,19,5],[34,10,3],[37,13,6]]`

Rzymianie s1337 T25 (22 trójki), fragment: `[[1,7,3],[1,22,3],[1,34,3],[4,10,4],[4,34,8],[4,37,4],[7,1,3],[7,34,16],...]`

Round-trip (zapis → wczytaj → zapis ponownie): licznik identyczny w obu komórkach (`roundTrip2` = pierwszy zapis, RÓWNE).

Baza: pola `meta.zeroTrustCounters` brak (nie zapisuje) — zgodne z oczekiwaniem.

### Umowy z graczem

Kod: licznik obejmuje pary AI–gracz (partner = `ME()`), a zerwanie przez zerowe zaufanie działa też dla gracza (komunikat w dzienniku, `warEventLog`). W zmierzonych zapisach (obie komórki) nie wystąpiła żadna trójka z partnerem 0 → scenariusz „umowa AI z graczem, ≥5 tur zerowego zaufania, zapis w trakcie” NIE został wywołany. Próba: standardowe partie bez ręcznie zawartej umowy z graczem. NIE ZMIERZONO na żywo (potrzebna jest ręczna umowa z graczem, której harness nie buduje).

### Nie zmierzono (jawnie)

- Tabela ≥8 komórek (ziarna 4242/1337/7 × cywilizacje × punkty T10/T25/T40 × tryb Menu→Wczytaj). Zmierzono 3 komórki (2 pary kontrola/zapis + 1 wczytanie starego zapisu). NIE ZMIERZONO: ziarno 7, punkt T40 (≥6 tur po wczytaniu), T10, cywilizacja inna niż Egipt i Rzymianie, wczytanie przez UI Menu→Wczytaj (harness używa haka `loadForTest`).
- Zerwanie umowy handlowej: moment w T26/T30 z dispatchu NIE ZMIERZONO (brak przechwycenia logów dyplomatycznych).
- Umowy AI–gracz na żywo: NIE ZMIERZONO (patrz wyżej).

## Konsola i anomalie

- Unikalne `error` = 0 i `pageerror` = 0 we wszystkich uruchomieniach (kontrola/zapis/wczytanie × 2 bundle × 3 komórki).
- Unikalne `warning` bez komunikatu GL (sterownik WebGL), liczba unikalnych linii na uruchomienie: Egipt baza kontrola 83, Egipt kandydat kontrola 83, Egipt baza zapis 85, Egipt kandydat zapis 85, Egipt kandydat wczytanie starego zapisu 26; Rzymianie baza kontrola 85, Rzymianie kandydat kontrola 85, Rzymianie baza zapis 87, Rzymianie kandydat zapis 87. Ostrzeżenia to komunikaty gry (np. „Build blocked”, „Deficyt”, „[EndTurn] triggerPlayerEndTurn”), nie błędy. Liczby unikalnych ostrzeżeń kontroli baza/kandydat są równe (83/83 dla Egiptu, 85/85 dla Rzymian); zbiorów treści nie porównywano.
- Anomalia 1 (przebieg harnessu, nie gra): pierwszy przebieg kontrolny bazy rzymian w T20 — „tura nie przechodzi”, bramka NNS „EndTurn blocked: prognoza skarbca/spichlerza < 0”. Powtórzony z tym samym kodem — przeszedł (zapisany wynik kontrolny bazy rzymian).
- Anomalia 2 (harness): pierwszy przebieg rzymski przerwany limitem budżetu czasu (1500 s), co obcięło przebieg zapisu do T26/T29; wynik odrzucony i powtórzony z budżetem 4000 s. Tylko powtórzone wyniki są w tabeli.
- Anomalia 3: maszyna była mocno obciążona (load ~15–19), przebiegi trwały 14–28 min na uruchomienie.

## Pliki

- `gra/tools/save-zerotrust-live-roundtrip.cjs` (nowy; tryby `pair`, `oldload`, `compare`; zmienna `ZT_ONLY=control|save`; zero zmian w `gra/src`).
- `dyspozycje/autobot/runs/R-WEB-SAVE-ZEROTRUST-LIVE-ROUNDTRIP-Q1/wyniki-zerotrust-live.json` (surowe porównania tura po turze i metadane uruchomień).
- `dyspozycje/autobot/runs/R-WEB-SAVE-ZEROTRUST-LIVE-ROUNDTRIP-Q1/10-operator-claude.md`.

## BLOKADY

- Kryterium binarne ≥8 komórek NIESPEŁNIONE (3 komórki). Scenariusz kontrolny i stary zapis: SPEŁNIONE.
- Umowy AI–gracz na żywo: NIE ZMIERZONO.
- UI Menu→Wczytaj: NIE ZMIERZONO.

## RUNDY

1/5 (jedna runda obrony). Ostatni werdykt Evaluatora: FAIL (zarzuty 1–7). Decyzja wymagana: brak (wszystkie zarzuty przyjęte lub odrzucone z dowodem; nie wymaga decyzji właściciela).

## NASTĘPNY KROK

Evaluator: weryfikacja `gra/tools/save-zerotrust-live-roundtrip.cjs` i `wyniki-zerotrust-live.json`. Jeśli wymagane ≥8 komórek — kolejna runda z ziarnem 7, T40 i wczytaniem przez UI (osobny temat). Integracja i deploy: wyłącznie orkiestrator.

## DEPLOY/PUSH

NIE WYKONANO (zakaz: deploy/push/integracja dla Operatora).
