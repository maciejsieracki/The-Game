# R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1 — raport Obrony Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1
GOAL: Odpowiedzieć na zarzuty Evaluatora (5882cfa16) wobec kandydata 828be551b: dla każdego zarzutu PRZYJMUJĘ (poprawka lub jawne ograniczenie) albo ODRZUCAM z dowodem.
ZMIANY/COMMIT: `gra/tools/war-limit-rebel-force-live.cjs` (poprawiony komentarz nagłówkowy, l. 17-19: S3 to captureViaBattle = lejek 2, nie captureViaSiegeSurrender) oraz ten raport. Zero zmian w `gra/src`, `gra/data`, `civ-test-hooks.ts`. Brak zmian w evidence (JSON z rundy 1 bez zmian). Commit: patrz sekcja DEPLOY/PUSH.
TESTY:
- `node --check gra/tools/war-limit-rebel-force-live.cjs`: exit 0 (SYNTAX_OK).
- `git diff --check`: exit 0 (CHECK_OK); `git diff --stat` przed commitem: 1 plik, 2 insercje, 1 usunięcie.
- Nie uruchamiano ponownie Chromium: zmiana jest czysto komentarzem, a wynik JSON z rundy 1 (`evidence/warlimit-force-run3.json`) pozostaje ważny. Nie wykonano pomiaru na poziomach maksymalnych (patrz zarzut 1) — NIE_ZMIERZONO.
- Maksymalne poziomy, o które chodzi (z opcji nowej gry, `gra/src/ui/newGameFlow.ts` l. 1823, 1841, 1914, 2149): trudność główna = Trudny; dyplomacja i wojna = Trudna; barbarzyńcy = Trudny; trudność miast-państw = Trudny; koszty jednostek = Wysoki x4. Przy zarzucie 1 uznano je za maksimum; w tym przebiegu nie były ustawione.

## Odpowiedzi na zarzuty Evaluatora

### Zarzut 1 — poziomy maksymalne nie ustawione (naruszenie zasady testowania)
**PRZYJMUJĘ jako naruszenie zasady testowania; NIE_ZMIERZONO na poziomach maksymalnych.** Nie poprawiono pomiaru w tej rundzie.

Argument, że bramka limitu nie zależy od tych poziomów (dowód kodowy, nie pomiar):
- `gra/src/game/diplomacy-war-limit.ts` l. 58-61: `isWarLimitEnabled(params)` czyta wyłącznie `flagOverride` i `params.limitWojenAktywny`.
- `gra/src/game/diplomacy-war-limit.ts` l. 124-135: `warLimitAllows(typ, attackerWars, defenderWars, params)` — sygnatura nie przyjmuje żadnego poziomu trudności, dyplomacji, barbarzyńców ani kosztów; progi pochodzą z `data/diplomacy-war-limit-params.json`.
- `gra/src/main.ts` l. 26422-26435: `warLimitPermits` i `warLimitAllowsDeclaration` przekazują tylko typ wojny i listy typów wojen obu stron.
- Wniosek: ustawienia suwaków nie wchodzą w bramkę limitu, więc wynik rundy 1 nie powinien zmienić się na poziomach maksymalnych. To jest wniosek z kodu, NIE pomiar. Zgodnie z zasadą testowania, pomiar na maksimum nie został wykonany i pozostaje NIE_ZMIERZONO.

### Zarzut 2 — nieaktualny komentarz nagłówkowy harnessu (captureViaSiegeSurrender vs captureViaBattle)
**PRZYJMUJĘ — poprawiono.** `gra/tools/war-limit-rebel-force-live.cjs` l. 17-19: opis S3 wskazuje teraz `captureViaBattle` = lejek 2 (`captureCityWithoutBattle`), a nie `resolveSiegeSurrender`. Kod harnessu (l. 160) był poprawny; zmieniono tylko komentarz.

### Zarzut 3 — wąski zasięg (brak wojny epoki, brak lejka oblężniczego, zdobywca syntetyczny, tura 1)
**PRZYJMUJĘ — zasięg pozostaje wąski; wniosek zawężono.** Nie rozszerzano harnessu w tej rundzie (wojna epoki, lejek oblężniczy l. 19284, kolejne tury i realny zdobywca AI wymagałyby nowego scenariusza i pomiaru). Wniosek tej rundy brzmi tylko: bramka `ownerDeclareWarOn(..., force=true)` pomija limit wojen naturalnych, a wojna wymuszona z ochrony rebeliantów (lejek 2) przekracza limit 1 naturalnej do 2 naturalnych w scenariuszu z rundy 1. Nie wnioskuje się o częstości zdarzenia w grze. Lejek oblężniczy i wojna epoki: NIE_ZMIERZONO.

### Zarzut 4 — bramka pomija gracza jako atakującego (`isMe`)
**PRZYJMUJĘ jako fakt do rozstrzygnięcia ABC — dodano jawne ustalenie.** `gra/src/main.ts` l. 14515: `if (!force && !isMe(attackerId) && !warLimitAllowsDeclaration(...)) return;` — gracz jako deklarujący nie podlega limitowi w ścieżce zwykłej, a przy `force=true` bramka i tak jest pominięta. Dla wariantu (a) z UWAG-DLA-ORKIESTRATORA trzeba więc jawnie rozstrzygnąć, czy gracz ma być objęty limitem także przy wymuszeniu (dziś: nie, bo limit dotyczy wyłącznie AI-deklarujących). Ta decyzja należy do pytania ABC właściciela, nie do tej rundy.

## Wpływ na rozstrzygnięcie (bez zmian)
Rozstrzygnięcie Operatora rundy 1 pozostaje: BŁĄD GRY potwierdzony dynamicznie na ścieżce lejka 2 (intencja nieudokumentowana w kodzie, dispatchach i rejestrze wg `git grep`), kandydat poprawki (a) lub (b) — decyzja o grze (pytanie ABC). Ta runda NIE zmienia kodu gry i nie wybiera wariantu.

## Notatki
- Zakres harnessu bez zmian funkcjonalnych; jedyna zmiana to komentarz (zarzut 2).
- Zakazy respektowane: brak `npm run build`/`dev`, brak `git add -A`, brak zmian WERSJE.md / gra-robocza / rust-port, brak `--no-gpg-sign`.

BLOKADY:
- Pomiar na poziomach maksymalnych (Trudny, dyplomacja Trudna, barbarzyńcy Trudny, miasta-państwa Trudny, koszty x4) — NIE_ZMIERZONO; uzasadnienie kodowe powyżej.
- Wojna epoki i lejek oblężniczy (`resolveSiegeSurrender`, main.ts l. 19284) — NIE_ZMIERZONO.
- Zdobywca to syntetyczny AI, pomiar w turze 1 — bez zmian, ograniczenie zasięgu.
- `declareWarAfterTruce` (main.ts ok. l. 13251) — NIE_ZMIERZONO.

RUNDY: 1/5 (obrona w cyklu rundy 1; Operator 1/5, Evaluator 1/5)
NASTĘPNY KROK: Evaluator (ponowna ocena zmian komentarza i odpowiedzi na zarzuty); potem Final Control; decyzja o wariancie (a)/(b) i o statusie gracza = pytanie ABC właściciela.
DEPLOY/PUSH: NIE WYKONANO
