STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BITWA-DTO-20261223
GOAL: Okno bitwy może wziąć z odpowiedzi silnika akcje i klatki trwającej walki, z danymi jak web battle, bez liczenia czegokolwiek po stronie okna.
ZMIANY/COMMIT: oceniany 980f13bf7c0514b7cb61099648917aa6c0d6178a; Evaluator bez zmian w kodzie i bez commitu.

## Ustalenia
U1 (blokuje, kryterium 3 "klatka zgodna ze stanem"): `frame.units[].facing` atakującego wręcz spóźnia się o 160 ms.
- Web ustawia `attacker.facing` na starcie wypadu (battleScene.ts:9104). Port emituje wtedy akcję `facing`
  (siege_tactics_loop.rs:3565), ale stan zmienia dopiero `strike` w chwili ciosu (:7004). `session_frame`
  (siege_battle_apply.rs:1139) czyta ten stary stan. To ten sam rodzaj błędu co poprawione `ammoLeft`.
- Dowód z webu: ziarno 158, równina, palisada, atak Wojownik/Konnica/Łucznik/Włócznik/Taran/Taran, obrona Wojownik/Włócznik,
  generator Operatora i jego test klatek: `taran @179056 jednostka 4294967297 facing: web 3 port 1`.
- Skala: w 72 bitwach z komend mostu (6 składów ataku x 4 obrony x 3 umocnienia) 13 czerwonych na `Track` autora.
  W 36 bitwach sprawdzonych klatka po klatce (z tego 12 z innym składem) 15 ma ten błąd, od 10 do 120 klatek na bitwę.
  Każda różnica leży w oknie wypadu [t0, hitAt). Poza nią akcje i klatki się zgadzają.
- Skutek dziś: BattlePlayback bierze zwrot z akcji, więc obraz się nie psuje. Fałszywa jest klatka i zdanie raportu, że
  klatka = scena weba (prawdziwe tylko dla 3 wybranych bitew).
- Poprawka: w klatce zwrot z wypadu w locie (t0 <= vNow), wzorem `ammo_after_launch`, bez zmiany łuków i wyniku walki.
  Dodać do scenariusze_ramki.json i `scenarios()` bitwę, która to pokazuje (np. powyższą; web liczy ją ok. 70 s).

U2 (luka testu, do naprawy razem z U1): droga `pending` w `payload` nie jest przez nowe testy wykonywana.
- Trzy mutacje przeżywają oba nowe pliki testów (engine 11/11, client 9/9): brak `sort_by_t0(&mut all)`, zgubienie `keep`,
  próg `t0 <= vNow + 300`. W 72 bitwach `keep` było zawsze puste.
- Oczekiwane: test, w którym akcja z przyszłym t0 powstaje z komend, albo jawny zapis w raporcie i komentarzu, że droga jest
  dziś nieosiągalna, z uzasadnieniem.

U3 (poza zakresem, dla D6, niesprawdzone): opóźniony stan zwrotu może też wpływać na łuk trafienia, gdy ktoś uderzy atakującego
w tych 160 ms (`relative_hit` czyta `facing`).

## Kryteria końca
1. Tabela danych: PRAWDA co do pól; wiersz "zwrot" ma błąd z U1.
2. Bez drugiego kanału, opis dla D2: PRAWDA. Potwierdzone: `RenderLayersDto.battle` = None, `engine_command` budzi okno tylko przy
   zdarzeniach, overlay używa `PlaybackOpts::default()`.
3. Bitwa z komend: kolejność, brak zgubień, koniec, przerwanie, skip jak web: PRAWDA; klatka zgodna ze stanem: FAŁSZ (U1).
4. BattlePlayback: PRAWDA. Dodatkowo sprawdzone porcje 3-250 ms i zmiany prędkości w trakcie, 8 przebiegów bez błędu.
5. Czerwienieje po mutacji: PRAWDA dla cofnięcia amunicji (3 z 5 czerwone), FAŁSZ dla mutacji `pending` (U2).
   bridge_contract zielony, drut bez zmian.

## Zakres
9 plików, wszystkie w allowliście. Zmiana silnika dotyczy tylko odczytu do klatki. gra/, gpu3d i renderer nietknięte.

TESTY (świeży worktree):
- engine: lib 241/241, bridge_contract 34/34, r3d_bitwa_dto_kontrakt 11/11, 96 plików testów bitwy i mostu 843/843.
- client: 103/103.
- Wektory wygenerowane ponownie z pinu: identyczne z commitem.
- clippy: jedno zastane ostrzeżenie MSRV (bridge.rs:34). fmt: engine czysty, w client dwa zastane pliki. git diff --check czysty.
- view-model i front: nie uruchamiano, nietknięte.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (U1, U2), potem Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
