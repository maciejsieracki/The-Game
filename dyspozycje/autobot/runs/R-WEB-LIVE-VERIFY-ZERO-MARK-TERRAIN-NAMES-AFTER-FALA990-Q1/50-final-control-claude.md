# Final Control (runda 4/5) — R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1

STATUS: FAIL
DOMAIN: GAME (pomiar live; zero zmian w gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: zmierzyć na żywo Z1 (x0 z aktywnym dostępem: Sól/Koń/Żelazo), Z2 (nazwy terenów), Z3 (zasłona hot-seat), Z4 (treść oferty ruda_zelaza po zapisie i wczytaniu).
ZMIANY/COMMIT: kandydat 283e319bc13cda5213e6e875ceb9d57cd3e45557. `git merge-base --is-ancestor 886a4736a 283e319bc` = TAK. `git diff --name-only 886a4736a 283e319bc` = wyłącznie pliki w runs/R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1/ (26 plików, +1531: dispatch, raporty, pomiary/*.cjs, *.json, PNG). Zero zmian w gra/ — allowlista zachowana. `git diff --check`: jedyna uwaga to końcowa spacja w 00-dispatch.md:4 (kosmetyka dokumentu).
TESTY: tsc i 5 bramek referencyjnych NIE uruchomione: diff nie dotyka gra/, a worktree nie ma node_modules; wynik identyczny z bazą 886a4736a (NIE ZMIERZONO w tej rundzie; przy zerowej zmianie kodu nie wymagane). Przejrzano surowe z4-result.json i z4-result-qty50.json: consoleErrors=[] w obu; qty50 — ruda_zelaza ilosc 50 przed zapisem, po wczytaniu z menu i po ponownym zapisie; tablica ofert (negot-handel-0-1-t1-1000) i zapas ruda_zelaza 4 niezmienione. Z4 uznaję za zmierzone (ZGODNE).

## Ocena zarzutów
1. Z1 Sól/Żelazo x0 z aktywnym dostępem — NAPRAW. Obrona przyznaje brak i podaje „brak haka”. FC r3 wskazał jednak osiągalną opcję (b): fixture zapisu ze złożem soli/warzelnią w runs/ bez zmiany gra/ (lub przestawienie `zloze` heksu przez page.evaluate przed otwarciem audiencji). W r4 nie podjęto próby. „Brak haka” nie jest blokadą techniczną. Wniosek o błędzie gry nadal niedozwolony (brak kontroli pozytywnej dla Soli/Żelaza; dla Konia jest, r3).
2. Z2b „Polarny” — NAPRAW. Dispatch r3 dopuszczał nową grę ze standardową mapą lub render tym samym kodem UI z oznaczeniem „bez żywej mapy”; nie podjęto. Z2a (Płytkie morze) ZGODNE.
3. Z2c tooltip ścieżki ruchu — ODDAL częściowo: brak elementu DOM uczciwie oznaczono NIE ZMIERZONO; karta pola (.cp-hero-names) zmierzona. Do domknięcia razem z 2b.
4. Z4 — Obrona NAPRAWIŁA (skan IndexedDB, qty50 ZGODNE). Zarzut zamknięty. Ilosc 2 -> 50 po wczytaniu: kandydat niski, prawdopodobnie artefakt fixture'a (poza siatką kroku handlu); tylko UWAGA, nie błąd.
5. „Sól3” w ofertach bez aktywnego dostępu — ODDAL: informacja dla orkiestratora/właściciela; filtr po zapasie (diplomacyNegotiationModal.ts:230) zgodny z dispatchem Q122=B; nie jest błędem tematu.

## Werdykt
FAIL: Z1 (Sól/Żelazo), Z2b i Z2c pozostają niezmierzone mimo osiągalnej ścieżki wskazanej w r3 (fixture zapisu / render UI), a to rdzeń GOAL. Zmierzone i zgodne: Z1 (Koń), Z2a, Z3, Z4; brak błędów konsoli i brak wykrytego błędu gry.

BLOKADY: Z1 Sól/Żelazo x0 z aktywnym dostępem; Z2b Polarny; Z2c tooltip ścieżki — NIE ZMIERZONO. Nie są blokadą nie do pokonania (opcja b / render UI), wymagają pracy Operatora.
RUNDY: 4/5 zużyte. Pozostaje 1 runda (ostatnia).
NASTĘPNY KROK: r5 Operator (ten sam ID, tylko niezmierzone pozycje): (1) Z1a: fixture zapisu lub page.evaluate ustawiający `hex.zloze` sol/żelazo + warzelnia/kopalnia w granicach, zapas 0 -> „Sól ×0”/„Żelazo ×0” w „Dobrach handlowych” (textContent), zapas 3 -> „×3”; (2) Z2b/Z2c: render karty/tooltipu tym samym kodem UI albo nowa gra ze standardową mapą (render z oznaczeniem „bez żywej mapy”); commit po każdym kroku. Jeśli po r5 pozycja nadal niezmierzona z konkretnym powodem technicznym — decyzja orkiestratora (PASS-WITH-NOTES, hak w gra/ jako osobny temat, albo zamknięcie przy pokryciu jednostkowym resource-zero-mark 19/0 i salt-horse-iron 17/0). Pomiary przy maksimum ustawień (Z3: 2+ fotele, najwyższy poziom trudności AI).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: (a) Z4 ilosc 2 -> 50 po wczytaniu = kandydat niski (artefakt fixture'a; diplomacy-value-catalog.ts:434-446, diplomacyTradeBasket.ts:1719/2854), ewentualny osobny temat; (b) „Sól3” w liście ofert bez aktywnego dostępu — zgodne z dispatchem, niepotwierdzone przez właściciela (decyzja produktowa); (c) końcowa spacja w 00-dispatch.md:4.
