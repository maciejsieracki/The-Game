# R-WEB-LIVE-VERIFY-TRADE-LABELS-HOTSEAT-VEIL-AFTER-FALA990-Q1 — Final Control (Sonnet)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na zywo; zero zmian w grze)
TEMAT: R-WEB-LIVE-VERIFY-TRADE-LABELS-HOTSEAT-VEIL-AFTER-FALA990-Q1
GOAL: zmierzyc na zywo L1 (lista ofert / koszyk), L2 (zapis->wczytanie z ruda zelaza i legacy 'ruda'), L3 (zasłona hot-seat po wczytaniu).
ZMIANY/COMMIT: kandydat 462bcb873 (baza 886a4736a). `git merge-base --is-ancestor 886a4736a 462bcb873` = TAK. `git diff --stat`: 12 plikow, +495, WSZYSTKIE pod runs/<ID>/ (10-operator, 30-obrona, pomiary/*.cjs, *.json, 4 PNG). Brak zmian w gra/src, gra/tools, gra/data -> allowlista zachowana.

TESTY: bramki tsc i 5 referencyjnych NIE uruchomione swiadomie: diff nie dotyka gra/, wiec wynik = wynik bazy 886a4736a (nie zmierzono ponownie). Sprawdzono surowe wyniki pomiarow z JSON:
- L1 (l1-result.json): chipy zasobow "Sol3, Kon3, Zelazo3, Ruda mied...3, Ruda zela...3, Ruda cyny3" = osobne pozycje rud (PASS); licznik "hex.zloze"=0 (PASS); consoleErrors [].
- L2 (l2-result.json): ruda_zelaza=4 i ruda=2 przed = po zapisie/wczytaniu, roundTripOk true, pageErrors [] (PASS czesciowo).
- L3 (l3-result.json): A jednoosobowa brak zaslony po wczytaniu (PASS); B hot-seat po wczytaniu zaslona true + tekst "Kliknij aby kontynuowac", po kliknieciu false (PASS dla tego samego aktywnego fotela).

OCENA ZARZUTOW (bez etykiet rol):
1. prepareContact istnieje (main.ts; uzycie w tools/diplo-live-verify-s2c-s3c.cjs:214) — obrona przyjela, hak nie dodany: odpowiedz wystarczajaca.
2. Owner 1: przycisk 14 disabled przed kontaktem, aktywny po (pre/owners w JSON) — dowod jest; przyczyna (prog Relacji) niepotwierdzona tekstem: ODDAL jako uwaga, nie blokuje celu.
3. Sciezki wzgledne (__dirname), probe z twardymi sciezkami usuniety: OK.
4. L2 i L3 wykonane z jawnymi ograniczeniami: OK jako czesciowe.
5. Zasoby gracza ustawione (setStock), lista niepusta: OK.

BLOKADY (NIE ZMIERZONO, przeniesione, nie ukryte):
- L1: "x0" przy Sol/Kon/Zelazo (chipy filtruja maxQty>0; etykieta x0 w innej liscie), nazwa "Plytkie morze", "Polarny" zamiast "Snieg".
- L2: trwalosc otwartej oferty z kluczem ruda_zelaza; wczytanie prawdziwego pliku starego formatu (legacy 'ruda' ustawione przez stan, nie plik).
- L3: wczytanie z menu glownego; zmiana fotela przy wczytaniu.
- Przyczyna blokady przycisku 14 dla ownera 1 (hipoteza: prog Relacji).
- Poziom: domyslne ustawienia ?playtest=mapa; zadnych suwakow/trudnosci nie zmieniano (zasada maksimum: nie dotyczy).

UWAGI-DLA-ORKIESTRATORA: wynik NIE jest dowodem bledu gry; potwierdza rozdzielenie rud w koszyku i zasłone hot-seat po wczytaniu (ten sam fotel). Pozostale NIE ZMIERZONO mozna domknac malym osobnym tematem (L1 tooltip terenu + lista wyceny x0; L3 menu glowne); nie wymagaja zmian w kodzie gry.

RUNDY: 3/5 (FC)
NASTEPNY KROK: integracja dokumentacyjna przez orkiestratora (tylko runs/<ID>/), rejestr; opcjonalnie temat domykajacy NIE ZMIERZONO.
DEPLOY/PUSH: NIE WYKONANO
