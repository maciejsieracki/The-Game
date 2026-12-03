# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES (pomiar uczciwie częściowy; temat SAVESTATEFIX NIE zamknięty)
DOMAIN: GAME (pomiar, bez zmian gra/src i gra/data)
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: Na żywo sprawdzić, czy wznowienie tury AI po wczytaniu zachowuje przebieg (A: 6 tur po wczytaniu; B: zapis w oknie przedbitewnym).
ZMIANY/COMMIT: kandydat cf39feaacd14f520747210a812a0bc4ccdf37802; baza 554a62e45d8f2d41fdd8ac4fc901e5391205a88b jest przodkiem (merge-base --is-ancestor OK). Poza katalogiem runu zmieniony tylko gra/tools/savestate-live-measure.cjs (allowlista OK); diff gra/src, gra/data, WERSJE.md pusty.
TESTY: tsc i 5 bramek referencyjnych nie uruchamiane ponownie: diff gra/src i gra/data jest pusty, więc wynik bazy niezmieniony (NIE_ZMIERZONO osobno; w worktree brak node_modules). Weryfikacja dowodów z surowych plików: r3-ab-seed1-T5-log.txt RESULT {"porownanie":7,"zgodne":7}; r3-battle-control-seed2.json 20 wpisów seenAwait, żaden bez okna; seed 1 stall T19; seed 3 stall T17. Część A: seed 4242 i seed 1, po 7/7 tur zgodnych (miasta+jednostki). Część B: NIE_ZMIERZONO.

## Ocena zarzutów
1. Część B (min. 3 seedy): zasadny w rundzie 1; obrona naprawiła zakres prób (4 seedy: 4242, 2, 1, 3; okno nie wystąpiło). ODDAL (uwaga): brak okna nie dowodzi nic o wznowieniu.
2. Brak battle-save: zasadny, nienaprawialny w allowliście (wymaga haka sceny wojny w gra/src). ODDAL jako blokada.
3. Słabe porównanie A (bez skarbu AI, licznika cudu, HP, rozkazów): zasadny, obrona przyznała. Wynik A znaczy tylko: miasta i jednostki zgodne w 14/14 tur; nie dowodzi poprawności wznowienia. ODDAL (wymaga haka odczytu).
4. Poziom maksymalny: rivers = najwyższy poziom menu "Dużo" (cytat newGameMapDefaults.ts:195-206 przyjęty). Barbarzyńcy/civTypes/cityStates nieodczytane po starcie: jawnie NIE_ZMIERZONO. Nie unieważnia A.
5. Runner pary Codexa: obrona wykazała brak pliku na gałęzi; akceptowalne.
6. A: jeden punkt zapisu (T=5), 2 seedy: ograniczenie zapisane.
7. Zrzuty: obejrzany tylko jeden (seed 2, koniec); A bez zrzutów. Uwaga niekrytyczna.
8. Nagłówek statusu po obronie spójny z treścią.
Brak zarzutów naprawialnych w allowliście (FAIL); reszta wymaga zmian poza allowlistą.

## Werdykt
PASS-WITH-NOTES jako uczciwy pomiar częściowy. Nie wnioskować "wznowienie działa": zmierzono tylko spójność miast i jednostek. Nie zamykać SAVESTATEFIX.

BLOKADY: (1) brak okna przedbitewnego, potrzebny hak sceny wojny; (2) brak odczytu skarbu AI / licznika cudu / aiCmdResume, potrzebny hak w gra/src; (3) blokada końca tury przy maksimum (modal odkrycia cywilizacji, panel "Ważne"), seedy 1 i 3 stoją na T19/T17.
RUNDY: Final Control po rundzie 2/5.
NASTĘPNY KROK: orkiestrator integruje (opcjonalnie) harness i dowody oraz zakłada osobne tematy: hak odczytu/sceny wojny (gra/src) i blokada końca tury (kandydat BŁĄD-GRY/UI).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: blokada końca tury przy ustawieniach maksymalnych może być realnym błędem UI; warto osobny temat R-WEB-*. Brak zmian gry, deploy niepotrzebny.
