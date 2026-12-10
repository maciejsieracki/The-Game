STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-TRADE-IRON-ORE-SEPARATE-KEY-Q1 (Q121=B)
GOAL: osobne oferty z poprawnym zapasem każdej rudy; AI wycenia/kupuje osobno; zgodność wsteczna zapisów.
ZMIANY/COMMIT: oceniany kandydat d0b1fd79f vs baza 0f2574f51f4401c7c5d41eab940f0a8602958cd6. Allowlista: git diff --name-only = 10-operator-claude.md, gra/src/game/diplomacy-goods.ts, gra/tools/trade-iron-ore-separate-key-test.cjs — wszystkie na allowliście. Brak zmian cen/bilansu, econ-params, save.ts, Sól/Koń/Żelazo. Diff kodu: 'Ruda żelaza' -> 'ruda_zelaza', dodane 'Ruda cyny' -> 'ruda_cyny', KEY_FALLBACK_LABEL dla fallbacku magazynu. Brak osłabionych testów (jedyny test jest nowy).

TESTY (własne, surowe wyjścia, worktree na d0b1fd79f):
- tsc --noEmit: 1 błąd = znany eventViewport.ts(38,24) TS2488; brak nowych.
- trade-iron-ore-separate-key-test: 12 OK / 0 FAIL
- diplomacy-test: 149 passed, 0 failed
- diplomacy-goods-kat-test: PASS 18 FAIL 0
- diplomacy-resource-trade-pick-test: 13 passed, 0 failed
- ai-test: 297 passed, 0 failed
- logic-test: LOGIC OK (213/213); tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6
- ambush-save-roundtrip: 7 OK/0 FAIL; save-zero-trust-roundtrip: PASS=11 FAIL=0
- save-load-roundtrip-state-drift: NIE ZMIERZONO (wymaga dist; zakaz buildu).
- WŁASNE MUTACJE na diplomacy-goods.ts (przywrócono plik, cmp = identyczny):
  M1 'Ruda żelaza' z powrotem na 'ruda' -> 10 OK / 2 FAIL (wykryta)
  M2 usunięcie KEY_FALLBACK_LABEL -> 11/1 (wykryta)
  M3 usunięcie 'Ruda cyny' z mapy -> 11/1 (wykryta)
  M4 zapas żelaza czytany z klucza 'ruda' -> 8 OK / 4 FAIL (wykryta)
  Testy dowodowe są realnie czułe.
- Analiza: ruda_zelaza ma już cenę (cena_ruda_zelaza = 10, acceptance-points ruda_zelaza = 10) i jest w priceable/handel_surowce, więc po zmianie klucza oferty, kupno i wycena AI idą osobno; main.ts CATALOG i City.surowce już rozdzielone. Zakres 'Ruda cyny' nie zmienia dostępności handlowej (ruda_cyny ze stanem magazynu była już dopisywana fallbackiem, tylko z etykietą „Ruda_cyny” i duplikatem), poprawia etykietę/duplikat — drobny, spójny z klasą błędu.

ZARZUTY:
1. [ważny, wada celu] gra/src/game/diplomacy-display.ts:529-545 RESOURCE_KEY_LABEL nie zawiera ruda_zelaza (ani ruda_cyny). Po zmianie klucza koszyk i karta umowy pokażą „Ruda_zelaza” (resourceDisplayLabel: key z wielką literą, bez diakrytyków i spacji) — wcześniej żelazo jako klucz 'ruda' pokazywało „Ruda miedzi”. Zmiana wprowadza widoczną regresję tekstową dla gracza w negocjacjach (GOAL: „gracz widzi osobne oferty”). Operator zauważył to, ale nie naprawił i plik jest poza allowlistą; nie jest to rozstrzygnięte, więc kandydat nie może być uznany za kompletny bez osobnego tematu lub rozszerzenia allowlisty (2 wpisy) przed READY_FOR_DEPLOY. Dowód: odczyt pliku, brak 'ruda_zelaza' w tablicy.
2. [średni] K5 (pomiar partii AUTO na maksimum, >=2 ziarna, 60 tur, liczba transakcji baza vs kandydat) wymagany w dispatchu — NIE ZMIERZONO (operator to przyznał). Brak dowodu, że ekonomia handlu nie zmienia się nieoczekiwanie. Ja także tego nie mierzyłem (zakres oceny: bramki + mutacje).
3. [niski] Test dowodowy pokrywa tylko tradableGoodsForOwner (indeks dóbr). Brak testu ścieżki kupna/wyceny AI dla ruda_zelaza osobno od ruda (zmierzone tylko pośrednio: diplomacy 149/0, trade-pick 13/0 zielone na tym kodzie, ale nie czerwone-na-bazie dla tej ścieżki).
4. [niski/nota] Zgodność wsteczna: brak migracji; stare oferty/umowy żelaza zapisane jako 'ruda' wczytają się jako Ruda miedzi (nierozróżnialne). Zapis ładuje się bez błędu (save-testy zielone); ograniczenie należy zgłosić właścicielowi — zgodnie z notą operatora.

NIE STWIERDZONO: zmian poza allowlistą, osłabionych testów, zmian logiki gry poza zakresem, błędów bramek.

BLOKADY: brak.
RUNDY: ocena niezależna 1.
NASTĘPNY KROK: Final Control rozstrzyga zarzut 1 (rozszerzenie allowlisty o diplomacy-display.ts: 'ruda_zelaza': 'Ruda żelaza', 'ruda_cyny': 'Ruda cyny', + test) i zarzut 2 (K5).
DEPLOY/PUSH: NIE WYKONANO
