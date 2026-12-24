STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BITWA-DTO-20261223
GOAL: Okno bitwy może wziąć z odpowiedzi silnika akcje i klatki trwającej walki, z danymi jak web battle, bez liczenia czegokolwiek po stronie okna.
ZMIANY/COMMIT: oceniany bb9028e6f234f450dcae71594a5a3377109b838b; Evaluator bez zmian w kodzie i bez commitu.

## Ustalenia
Brak wad do naprawy. U4 (morale otoczonej jednostki) naprawione, U1 i U2 pozostają zamknięte.

Sprawdzenie niezależne: 32 bitwy z komend mostu porównane z pinem weba w każdej klatce 16 ms (16 z rundy 2 i 16 nowych, własne
ziarna i składy, palisada / mury / mury z basztą, katapulta, przewaga obrony). Wszystkie pola klatki zgodne w 32 z 32,
w tym e2, e8 i e13, które w r2 były czerwone (Obrona e2 i e13 po poprawce nie uruchamiała).
- Samą poprawkę ćwiczą z tych 32 tylko e2, e8, e13: po jej wyłączeniu żadna z 16 nowych bitew nie czerwienieje.
  W repo pilnują jej bitwy `otoczenie` i `otoczenie_ucieczka` oraz test jednostkowy.
- W 7 bitwach porównanie wymagało przemapowania id garnizonu (silnik ustawia inną kolejność niż lista generatora).
- n3 i n11 były najpierw czerwone z winy mojego scenariusza (taran przed katapultą; port zawsze dokłada machiny na końcu).
  Po wygenerowaniu weba z kolejnością portu zgodne.

## Kryteria końca
1. Tabela danych: PRAWDA, wiersze "zwrot" i "pasek morale" są już poprawne.
2. Bez drugiego kanału, opis dla D2: PRAWDA (bez zmian od r1; drut nietknięty).
3. Kolejność, brak zgubień, koniec, przerwanie, skip, klatka zgodna ze stanem: PRAWDA.
4. BattlePlayback przyjmuje strumień: PRAWDA (client 103/103).
5. Mutacje czerwienią, bridge_contract zielony: PRAWDA. Powtórzone:
   M1 (klatka ze stanu): `otoczenie @126848 morale: web 33 port 43`;
   M2 (bez wyłączenia ucieczki): `otoczenie_ucieczka @126032 morale: web 15 port 5`.
   M3 i M4 nie powtarzałem.

## Zakres
10 plików względem 19b173d1e, wszystkie w allowliście. Zmiana r3 w silniku służy tylko klatce: `scene_morale` woła wyłącznie
`battle_frame`. gra/, gpu3d, renderer i bunt_oblezenie_silnik.rs nietknięte.

TESTY (świeży worktree):
- engine: lib i wybrane pliki testów bitwy, oblężenia i mostu 796/796, w tym bridge_contract 34/34 i r3d_bitwa_dto_kontrakt 11/11
  (całego zestawu engine nie uruchamiano). Pierwsza próba przerwana brakiem pamięci przy kompilacji, powtórzona z -j 2;
- client 103/103;
- wektory `otoczenie` i `otoczenie_ucieczka` wygenerowane ponownie: identyczne z commitem; pięć starych bez zmian względem 6e27a45ed;
- clippy (lib i test kontraktu) bez ostrzeżeń; fmt: engine czysty, w client dwa zastane pliki; git diff --check czysty;
- view-model i front: nie uruchamiano, nietknięte.

## Uwagi (nie blokują)
1. Dla D6: wieża trafiająca okrążoną jednostkę w trakcie jej aktywacji. `complete` zostawia wartość sterownika i gubi 10 morale
   (tag `morale-konflikt-zegara`), web odejmuje oba. Potwierdzone w kodzie, w moich 32 bitwach niewidoczne. Klatka pokaże wtedy
   morale jak web w trakcie aktywacji, a po niej o 10 za wysokie. To stan walki, poza zakresem tematu.
2. Dla D6: U3 z rundy 1 (łuki trafień z opóźnionego zwrotu) nadal otwarte.
3. Dla integracji: stopka commita (nazwa modelu) opisana w uwadze 2 Obrony, do decyzji orkiestratora.
Dane robocze: /tmp/claude-0/s/895838939024/scratchpad/run-bitwa-dto/tmp/ev3. Worktree i .target usunięte.
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
