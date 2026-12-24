STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BITWA-DTO-20261223
GOAL: Okno bitwy może wziąć z odpowiedzi silnika akcje i klatki trwającej walki, z danymi jak web battle, bez liczenia czegokolwiek po stronie okna.
ZMIANY/COMMIT: oceniany 6e27a45ed55e6ce086d6c5012527aa52a9e709bd; Evaluator bez zmian w kodzie i bez commitu.

## Ustalenie blokujące
U4 (kryterium 3 "klatka zgodna ze stanem"): `frame.units[].morale` jednostki otoczonej spóźnia się o całą drogę ciosu (160 ms).
- Web odejmuje 10 morale i skraca pasek na POCZĄTKU aktywacji (`surroundApplied`, battleScene.ts:6104-6116). Port liczy to w `start`
  (siege_tactics_loop.rs:6249, `ProdPending.morale`), ale zapisuje do stanu dopiero w `complete` (:6752 i dalej).
  `session_frame` / `battle_frame` (siege_tactics_frame.rs:139) czyta stary stan. Ten sam rodzaj błędu co `ammoLeft` i U1.
- Skutek jest widoczny w oknie: tej zmiany nie niesie żadna akcja, a pasek morale playback bierze z klatki
  (playback.rs:1310). W U1 obraz ratowały akcje, tutaj nie.
- Dowód: 16 nowych bitew z komend mostu porównanych z pinem weba klatka po klatce (własne ziarna, generator autora). 3 z 16 czerwone:
  - e2 @134208-134368: web 33, port 43 (ziarno, skład: tmp/ev2/sc2.json)
  - e8 @126848-127008: web 33, port 43 (tmp/ev2/sc0.json)
  - e13 @126032-126192: web 40, port 50 (tmp/ev2/sc1.json)
  Zawsze Łucznik w obronie [Włócznik, Wojownik, 3x Łucznik], cios z pola przy co najmniej 3 wrogach.
  Wektory weba: tmp/ev2/web0..3.json, test: tmp/ev2/zz_ev2.rs.txt.
- Wada zastana w producencie (nie wprowadził jej ten commit), ale leży w zakresie tematu; raport r1 podaje morale jako zgodne.
- Poprawka: w klatce morale z aktywacji w toku, np. gdy `pending` ma `morale != morale_before`:
  max(0, morale stanu - (morale_before - morale)), wzorem `ammo_after_launch`. Stan i wynik walki bez zmian.
  Sprawdzić też `routed`, gdy otoczenie rozbija jednostkę (`start_rout`); tego przypadku moje bitwy nie wykazały.
  Dodać jedną z tych bitew do scenariusze_ramki.json i `scenarios()` (najlepiej e13 albo e8) i mutację, która ją czerwieni.
- Żeby nie wracać z czwartym polem: przejrzeć wszystkie pola `ProdPending` stosowane w `complete` i zapisać w raporcie,
  które z nich widać w klatce i kiedy web je zmienia.

## Uwagi do poprzednich ustaleń
- U1 naprawione: zwrot zgodny z webem w 16 z 16 nowych bitew oraz w 5 z repo. Cofnięcie do stanu ciała: 3 z 5 testów czerwone.
- U2 zamknięte: brak akcji z przyszłym t0 także w moich 16 bitwach (kroki i skip po 0, 1, 700); strażnik i komentarz są.
- U3 pozostaje dla D6.
- Poza morale wszystkie pola klatki (pozycja, zwrot, HP, amunicja, ucieczka, zejście, mur, brama, wieże, tura) zgodne w 16 z 16.
  W 4 bitwach z Konnicą w obronie port ma inną kolejność garnizonu niż lista podana generatorowi, więc porównałem po
  przemapowaniu id; to różnica mojego scenariusza, nie klatki.

## Kryteria końca
1. Tabela danych: pola PRAWDA; wiersz "pasek morale" ma błąd z U4.
2. Bez drugiego kanału, opis dla D2: PRAWDA (bez zmian od r1).
3. Kolejność, brak zgubień, koniec, przerwanie, skip: PRAWDA. Klatka zgodna ze stanem: FAŁSZ (U4).
4. BattlePlayback przyjmuje strumień: PRAWDA.
5. Mutacja czerwieni, bridge_contract zielony, drut bez zmian: PRAWDA.

## Zakres
9 plików względem 19b173d1e, wszystkie w allowliście. gra/, gpu3d, renderer, bunt_oblezenie_silnik.rs nietknięte.

TESTY (świeży worktree):
- bridge_contract 34/34, r3d_bitwa_dto_kontrakt 11/11;
- engine lib i wybrane pliki testów bitwy, oblężenia i mostu: 800/800 (całego zestawu engine nie uruchamiano);
- client 103/103;
- wektory `wypad` i `rozbicie` wygenerowane ponownie: identyczne z commitem;
- clippy uruchomiony na nowym teście client: jedno zastane ostrzeżenie MSRV (bridge.rs:34);
- fmt: engine czysty, w client dwa zastane pliki; git diff --check czysty;
- view-model i front: nie uruchamiano, nietknięte.
Dane robocze: /tmp/claude-0/s/895838939024/scratchpad/run-bitwa-dto/tmp/ev2. Worktree i .target usunięte.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona (U4), potem Evaluator r3
DEPLOY/PUSH: NIE WYKONANO
