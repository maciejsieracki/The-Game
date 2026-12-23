STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BITWA-DTO-20261223
GOAL: Okno bitwy może wziąć z odpowiedzi silnika akcje i klatki trwającej walki, z danymi jak web battle, bez liczenia czegokolwiek po stronie okna.
ZMIANY/COMMIT: oceniany bb9028e6f234f450dcae71594a5a3377109b838b; Final Control bez zmian w kodzie i bez commitu.

## Werdykt
Brak wad do naprawy. Sprawdzone tezy raportów r3 potwierdziły się.

## Zakres
- merge-base z bazą = 7ed4e28b5 (baza z dispatchu). Gałąź wip jest dziś na 29022bdb2; próbne scalenie (`git merge-tree`) bez konfliktów.
  Scalonego stanu nie kompilowałem.
- 11 plików względem 7ed4e28b5 (10 tematu i dispatch), wszystkie w allowliście. gra/, gpu3d, renderer i bunt_oblezenie_silnik.rs nietknięte.
- Zmiana silnika: `scene_morale`, `scene_facing` i `ammo_after_launch` czyta tylko klatka. Wyjątek zgodny z raportem r2:
  zwrot sceny decyduje też, czy emitować akcję `facing`. Drut bez zmian.

## Kryteria końca
1. Tabela danych: PRAWDA. Sprawdzone w pinie weba: morale otoczonej jednostki na starcie aktywacji, zwrot atakującego na
   starcie wypadu, pocisk zdjęty przy wystrzale. Pozostałych wierszy tabeli nie sprawdzałem osobno.
2. Bez drugiego kanału, opis dla D2: PRAWDA. `RenderLayersDto.battle` = None (render_frame.rs:1032), okno budzone tylko przy
   niepustych zdarzeniach (src-tauri/src/lib.rs:212), overlay używa `PlaybackOpts::default()` (gpu3d/battle.rs:99).
3. Bitwa z komend: PRAWDA. Kolejność, brak zgubień i powtórzeń, koniec, przerwanie, skip; klatka = web w każdej klatce 7 bitew.
4. BattlePlayback przyjmuje strumień kroków i skip: PRAWDA.
5. Mutacje czerwienią, bridge_contract zielony: PRAWDA.

## TESTY (świeży worktree)
- engine: lib, r3d_bitwa_dto_kontrakt, bridge_contract i pliki testów oblężenia, klatki i spięcia pętli: 664/664,
  w tym bridge_contract 34/34. Całego zestawu engine nie uruchamiano.
- client 103/103.
- Mutacja morale ze stanu: 1 z 11 czerwony (`otoczenie @126848 morale: web 33 port 43`).
- Mutacja zwrotu ze stanu ciała: 3 z 11 czerwone (`wypad @179056 facing: web 3 port 1`).
- Wektory `otoczenie` i `otoczenie_ucieczka` wygenerowane ponownie z pinu: identyczne z commitem. Pięciu starych nie powtarzałem.
- clippy (lib i test kontraktu) bez ostrzeżeń; fmt engine i git diff --check czyste.
- Nie powtarzałem: mutacji M2-M4, przemiatań 288 i 450 bitew Obrony, 32 bitew Evaluatora. view-model i front nietknięte, nie uruchamiano.

## Uwagi (nie blokują)
1. Dla D2 poz. 8: dane są gotowe, ale okno ich jeszcze nie odbiera. Recepta: raport r1 i client/tests/r3d_bitwa_dto_playback.rs.
2. Dla D6, zgłoszone wcześniej, stan walki poza tematem: łuki trafień z opóźnionego zwrotu (U3) oraz zgubione 10 morale, gdy wieża
   trafi okrążoną jednostkę w trakcie jej aktywacji. W tym drugim przypadku klatka po aktywacji pokaże morale o 10 za wysokie.
3. Bitwy polowej żywa sesja portu nie prowadzi (luka opisana w r1).
4. Stopka commitów (nazwa modelu) do decyzji orkiestratora przy integracji.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
