# Operator (runda 2/5) — R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1

STATUS: BLOCK
DOMAIN: GAME (pomiar na żywo; zero zmian w gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: zmierzyć na żywo Z1 (×0 przy Soli/Koniu/Żelazie, kontrola pozytywna z AKTYWNYM dostępem), Z2 (nazwy terenów), Z3 (zasłona hot-seat po wczytaniu z menu), Z4 (trwałość otwartej oferty z ruda_zelaza).
ZMIANY/COMMIT: baza 886a4736a (origin/main, detach). Allowlista: runs/R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1/** — dodano wyłącznie pomiary/live-z1.cjs (kopia skryptu r1 z gałęzi dispatchów, bez zmian) i ten raport. Zero zmian w gra/. Bundle vite NIE budowany w tej rundzie (patrz BLOKADY).

TESTY:
- `npm ci --ignore-scripts` w gra/ (worktree): wykonane, node_modules obecne (57 wpisów).
- Analiza kodu (bez przeglądarki) dla Z1 — wynik: patrz sekcja „Ustalenia Z1”.
- Pomiar live Z1 z aktywnym dostępem: NIE ZMIERZONO (patrz BLOKADY).
- Z2, Z3, Z4: NIE ZMIERZONO w tej rundzie.

Tabela Z1–Z4:

| # | Oczekiwane | Zmierzone | PNG | Werdykt |
|---|---|---|---|---|
| Z1a (zapas 0, AKTYWNY dostęp) | „Sól ×0" w liście dóbr / karcie umowy | NIE ZMIERZONO live. Kod: `tradableGoodsForOwner` (gra/src/game/diplomacy-goods.ts:110-125) dodaje wpis ×0 tylko dla etykiety z `activeResourceLabels`; test `gra/tools/resource-zero-mark-test.cjs` potwierdza „Sól ×0", „Koń ×0", „Żelazo ×0" (wpis node, nie live) | — | NIE ZMIERZONO (kontrola pozytywna nieosiągnięta) |
| Z1b (zapas 3) | „×3" | r1: 3 trafienia „×3" w oknie audiencji; chipy Sól3/Koń3/Żelazo3 — patrz Ustalenia Z1 (źródło: gałąź zapasu, nie aktywność) | z1-3-koszyk.png (r1) | ZGODNE z kodem, ale NIE dowodzi aktywności |
| Z1c (brak duplikatu) | 1 wpis na zasób | r1: po 1 trafieniu każdego zasobu | — | ZGODNE (r1) |
| Z2 | „Płytkie morze" / „Polarny" w tooltipie ścieżki | NIE ZMIERZONO | — | NIE ZMIERZONO |
| Z3 | zasłona „Kliknij aby kontynuować" po wczytaniu z menu; brak zasłony w 1-os. | NIE ZMIERZONO | — | NIE ZMIERZONO |
| Z4 | otwarta oferta z ruda_zelaza przez zapis→wczytanie | NIE ZMIERZONO | — | NIE ZMIERZONO |

## Ustalenia Z1 (z kodu, nie z przeglądarki)

1. `tradableGoodsForOwner` buduje indeks w dwóch pętlach: (a) po `activeResourceLabels` — każda aktywna etykieta dostaje wpis z `ilosc` = zapas lub 0; (b) po `citySurowceSum` — tylko klucze z zapasem > 0. Zatem wpis „×0" istnieje wyłącznie przy AKTYWNEJ etykiecie (dostęp przez warzelnię/kopalnię na złożu, `empireActiveResourceLabelsForOwnerRaw`, gra/src/main.ts:3846; dla Żelaza także `ownerHasNativeZelazoAccess`, main.ts:3889).
2. Wniosek dla r1: w fixture `setStock(…, 0)` nie było aktywnej etykiety Soli/Konia/Żelaza (brak warzelni/kopalni), więc „×0" nie mogło się pojawić — i nie pojawiło się. Chipy „Sól3/Koń3/Żelazo3" przy zapasie 3 pochodzą z pętli (b) (zapas > 0), czyli NIE dowodzą aktywnego dostępu. R-WEB r1 słusznie wycofany kandydat błędu (FC r2: brak kontroli pozytywnej).
3. Kontrola pozytywna LIVE wymaga zbudowania warzelni soli (na wybrzeżu/złożu soli) albo kopalni żelaza w zasięgu miasta gracza. Istniejące haki testowe (`__aiTradeWiringTestDebug.setStock`, `__audienceRelTestDebug`, `__dyploMapaOdkrycieTestDebug`) nie ustawiają budynków ani etykiet dostępu. Hak `cityBuilt.set` istnieje tylko w ścieżkach wczytania/presetu (main.ts:33806, 34415, 53058, 53301), nie jako test-hak dla gracza w ?playtest=mapa.

## BLOKADY

- Z1 kontrola pozytywna LIVE (aktywny dostęp + zapas 0 → „Sól ×0") wymaga warzelni/kopalni w mieście gracza. Brak haka testowego do postawienia budynku w ?playtest=mapa bez zmiany gra/ — zgodnie z dispatchem nie dodaję hooków w gra/. Możliwe wyjścia do decyzji orkiestratora: (i) osobny temat z wąskim hakiem tylko za ?civTest=1 (zmiana gra/ — wymaga zgody zakresu), (ii) preset wczytania zapisu z warzelnią soli (zapis w allowliście runs/ jako fixture JSON) — wymaga sprawdzenia formatu zapisu.
- Bundle `vite build --outDir /home/user/vb-zero-out` NIE uruchomiony w tej rundzie: priorytetem było ustalenie, czy kontrola pozytywna jest w ogóle osiągalna bez zmian kodu (odpowiedź: nie bez fixture'u budynku — patrz wyżej). Uruchomienie samego r1-skryptu odtworzyłoby wynik r1 i nie dałoby nowej informacji.
- Z2, Z3, Z4: NIE ZMIERZONO. Powód techniczny: wymagają bundle + Chromium (HOTSEAT_CHROME_PATH) i odpowiednio: Z2 — tooltip ścieżki na heksie płytkiego morza/polarnym (wymaga ustawienia pozycji jednostki na takim heksie w ?playtest=mapa — brak haka w skrypcie r1); Z3 — zapis hot-seat z menu (wymaga zapisu wieloosobowego jako fixture); Z4 — zapis z otwartą ofertą ruda_zelaza (wymaga stanu koszyka przed zapisem, którego r1 nie tworzy). Każdy z tych przebiegów to osobny skrypt, nie kopia r1.
- Kontrola Z1 wymaga zgody/decyzji orkiestratora co do źródła aktywnego dostępu (fixture zapisu vs hak w kodzie).

## Propozycja dla orkiestratora (r3)

- Rozbić temat na 3 krótsze: (A) Z1 kontrola pozytywna — fixture z warzelnią soli (zapis JSON w runs/ lub preset) → zmierzyć „Sól ×0" i „Żelazo ×0" live; (B) Z3 — zapis hot-seat z menu, zasłona po wczytaniu, zmiana fotela, kontrola 1-osobowa (na maksimum: 2+ fotele); (C) Z4 + Z2 — oferta ruda_zelaza przez zapis i tooltip nazw terenów.
- Baza kodu dla r3: 886a4736a (ten raport i live-z1.cjs na gałęzi dispatchów; FC r2 zgłosił brak wspólnego commita — niniejszy commit zawiera oba pliki w allowliście).
- Poziom ustawień: maksimum (zasada testowania 2026-11-26) — dla Z1 nie dotyczy suwaka; dla Z3 należy przyjąć najwyższy poziom trudności AI do pomiaru.

RUNDY: 2/5 (Operator, Haiku 5.5). Zużyte: 1 runda r1 (FAIL FC) + ta runda (BLOCK z dokumentacją ustaleń).
NASTĘPNY KROK: decyzja orkiestratora o zakresie r3 (fixture budynku dla Z1 — tryb wymaga zgody, bo dotyka sposobu testu, nie gry); po niej Z3/Z4/Z2 w osobnych tematach.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: brak zadań poza zakresem. Nie zakładano żadnych tematów ani sesji. Kandydat błędu gry w tej rundzie NIE zgłoszony (r1 wycofany słusznie; brak kontroli pozytywnej = brak wniosku o błędzie).
