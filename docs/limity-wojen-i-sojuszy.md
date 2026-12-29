# Limity wojen i sojuszy według epoki

Audyt opisuje reguły z kodu i plików danych. Nie zmienia mechaniki. „AI” oznacza główne cywilizacje sterowane przez komputer; państwa-miasta bywają liczone jak cywilizacje w limitach wojen, lecz są wyłączone z limitu sojuszy AI.

## Wojny

Działają równolegle dwa niezależne limity:

- **Zwykła deklaracja (R1/R2):** wojny międzycywilizacyjne otwierają się od tury 40. AI będące w Kamieniu może mieć najwyżej jedną aktywną wojnę, a AI będące celem w Kamieniu również nie może zostać wciągnięte do kolejnej. W Brązie i późniejszych epokach limit łącznej liczby wojen ma wartość `null` i nie ogranicza.
- **Typ wojny:** gdy flaga jest aktywna, każda strona może mieć najwyżej jedną wojnę typu `epoki` i jedną `naturalna`. Sloty są niezależne. Brak lub nieznany typ w starym zapisie oznacza `naturalna`. Wojna w rozejmie nadal zajmuje slot. Barbarzyńcy są pomijani; państwa-miasta są liczone. `wspolna` omija sloty typów.

R1 pomija wymuszone wojny Brązu i Żelaza, ale nie Kamienia. Wymuszone wojny są włączone dla wszystkich trzech epok. Wojna Kamienia startuje od tury 40; wymuszone wojny Brązu i Żelaza mogą ruszyć od wejścia danego właściciela w epokę (próg 0), o ile nie trwa już inna wojna epoki tej pary. Zwykłe wojny nadal czekają do tury 40.

Dodatkowy licznik wymuszonych wojen epoki jest **per cywilizacja i epoka**: AI lub gracz zużywa jeden udział jako napastnik albo cel; limit wynosi 1. Limit globalny na świat jest wyłączony (`null`). Awans odświeża klucz epoki. Dla wojny starszej epoki licznik przypisuje się do wcześniejszej z epoki wojny i bieżącej epoki właściciela.

## Sojusze

Ogólny limit wynosi 2 aktywne sojusze dla każdej cywilizacji AI, licząc partnerów będących główną AI albo graczem. Limit nie ogranicza samego gracza i nie obejmuje państw-miast. Jest stosowany przy wyborze sojuszy przez AI, także gdy partnerem jest gracz. Nie jest jednak egzekwowany we wszystkich ścieżkach zawierania sojuszu: zaakceptowana oferta złożona przez gracza może przekroczyć ogólny limit AI.

Dla rozgrywki jawnie rozpoczętej w Kamieniu działa dodatkowa reguła R46: tworzenie sojuszy jest zamknięte przed turą 40 oraz do rozpoczęcia pierwszej wojny otwierającej epokę. Później każda strona, która **obecnie** jest w Kamieniu, może mieć najwyżej jeden sojusz. Reguła obejmuje również gracza i może odrzucić przyjętą ofertę. Strony w Brązie lub Żelazie nie mają tego dodatkowego sufitu. Kampanie rozpoczęte w Brązie/Żelazie oraz zapisy bez jawnej epoki startowej omijają reguły R46; przy wyborze sojuszy przez AI pozostaje ogólny limit AI. Ograniczenia R46 przyjętych ofert nie należy utożsamiać z powszechnym egzekwowaniem ogólnego limitu.

## Wyjątki ścieżek

- Gracz jako deklarujący omija bramki R1/R2 i limit typu deklaracji. Gdy AI atakuje gracza, limit R2 celu gracza jest pominięty, ale test limitu typu nadal sprawdza jego istniejące wojny.
- Zobowiązanie sojusznika stosuje limity wojen dla AI; gracz dostaje wybór. Po przyjęciu wezwania gracz dołącza do wojny źródłowej z odziedziczonym typem, bez ponownego testu slotu typu. Wtórna deklaracja gracza w wyborze konfliktu również jest ścieżką bez ogólnej bramki limitu typu.
- AI może wejść najwyżej do jednej wojny wspólnej (`wspolna`), gdy limit wojen jest włączony. Ta wojna nie zużywa slotu typu `epoki` ani `naturalna`.

## Źródła i weryfikacja

Parametry: `gra/data/war-rules-params.json`, `gra/data/diplomacy-war-limit-params.json`, `gra/data/ai-ai-treaty-params.json`. Implementacje: `gra/src/game/war-rules-multiwar.ts`, `gra/src/game/diplomacy-war-limit.ts`, `gra/src/game/ai-ai-alliance-limit.ts`, `gra/src/game/r46-war-order.mjs`. Główne integracje i wyjątki są w `gra/src/main.ts` (deklaracje wojen, R46, wezwania sojusznicze i wojny wspólne). Test `gra/tools/c22-limits32-test.cjs` wywołuje funkcje polityk z rzeczywistych modułów i sprawdza kluczowe połączenia w `main.ts`.
