STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BITWA-DTO-20261223
GOAL: Okno bitwy może wziąć z odpowiedzi silnika akcje i klatki trwającej walki, z danymi jak web battle, bez liczenia czegokolwiek po stronie okna.
ZMIANY/COMMIT: 980f13bf7c0514b7cb61099648917aa6c0d6178a (gałąź lokalna claude-wip/d3-bitwa-dto, baza 19b173d1e)

## Wynik w skrócie
Akcje i klatki są w całości w `siegeBattle` (SiegeBattlePayload). Drugiego kanału nie dodano, drut bez zmian.
Znaleziony i naprawiony jeden błąd danych: `frame.units[].ammoLeft` malało przy trafieniu, a web zdejmuje pocisk przy
wystrzale (battleScene.ts:9191-9193), więc klatka spóźniała pasek amunicji o cały lot pocisku.

Zmienione pliki (rust-port/):
- engine/src/domain/siege_tactics_loop.rs: `ProdShot.t0` i `ProdBody::ammo_after_launch` (odczyt tylko dla klatki);
  `ammo_left`, `canShoot` i wynik walki bez zmian.
- engine/src/domain/siege_battle_apply.rs: `session_frame` czyta tę wartość.
- engine/tests/r3d_bitwa_dto_kontrakt.rs, r3d_bitwa_dto_gen.mjs, r3d_bitwa_dto_vectors/ (4 pliki).
- client/tests/r3d_bitwa_dto_playback.rs.

## Droga danych i miejsce, w którym giną
1. Pętla `SiegeLoop` / `ProdBody::emit` (siege_tactics_loop.rs) -> `StepReport.actions` (siege_battle_session.rs, `step`, `skip`).
2. siege_battle_apply.rs:1199 `payload`: `actions_to_dto`, sortowanie po t0, wstrzymanie akcji z t0 > vNow (`pending`), `session_frame` (:1125).
3. bridge.rs:1138 `siege_battle_on_game` -> `BridgeResponse.siege_battle` (:757). Tu dane są kompletne.
4. src-tauri/src/lib.rs `engine_command`: odpowiedź wraca tylko do frontendu. Okno 3D jest budzone wyłącznie przy
   niepustych `dispatch.events` (:214), a Start/Step/Skip/Abort/Speed nie emitują zdarzeń. TU GINĄ dla okna.
   Frontend też ich nie używa: poza definicjami komend w bridgeTypes.ts nikt ich nie wysyła.
5. Osobno: `RenderLayersDto.battle` jest w silniku zawsze `None` (render_frame.rs:1032), więc okno nie dostaje dziś nawet
   startu bitwy i `BattleOverlay` nie otwiera się w grze.

## Które bitwy prowadzi żywa sesja
| Web | Port |
|---|---|
| szturm miasta gracza, main.ts:36980 | TAK: StartSiegeStorm -> Step/Skip -> Finish/Abort |
| bitwa polowa gracza, main.ts:33573 | NIE: marsz z atakiem kończy się na planie, bitwa poza zakresem (playable_movement.rs:603) |
| obrona przed atakiem AI w polu, main.ts:34304 | NIE: komenda AI odkładana jako Deferred (ai_turn_attack.rs, odstępstwo 8) |
| bitwa pokazowa z presetu, main.ts:37140 | NIE: brak komendy |
Brak bitwy polowej to luka mechaniki, tylko opisana (zgodnie z dispatchem).

## Tabela: co rysuje web -> pole DTO
| Web (battleScene.ts) | Pole |
|---|---|
| teren, mur, wieże, rozstawienie, modele, maksima | start: `setup` |
| rodzaj pocisku wieży (`_fireOneTower`) | start: `towerShooter` |
| krok i pole :8714-8776 | `move`; `frame.units[].col,row` |
| zwrot :8340 | `facing`; `frame.units[].facing` |
| cios wręcz :9096 | `melee` (hitAt) |
| strzał jednostki / wieży :9179, :4223 | `shot` / `towerShot` (landAt) |
| etykieta obrażeń i pasek HP :9940, :8992 | `damage`; `frame.units[].hp` |
| pasek morale :9652 | `frame.units[].morale`, `shaken` |
| pasek amunicji :9191-9193 | `frame.units[].ammoLeft` (poprawione) |
| ucieczka, zejście, śmierć | `rout`, `leave`, `kill`; `routed/dead/removed` |
| katapulta, trafienie i wyłom muru | `boulder`, `wallDamage`, `wallBreach`; `frame.wall.tileHp,everBreached` |
| taran, brama | `ram`, `gateDamage`, `gateBreach`; `frame.wall.gateHp,gateOpen` |
| zburzona wieża, wejście na mur, zejście z muru | `towerDestroyed`, `climbWall`, `leaveField`; `towersDestroyed`, `onWallWalkway` |
| tura, panel starć, dziennik, koniec | `turn`, `clash`, `log`, `end`; `roundNo`, `finished` |
| zegar i prędkość :9500-9527 | `frame.vNow`; `speedIdx`, `speedMul` |

Braki uzasadnione (bez nowego pola):
- Rozkazy gracza, zaznaczenie, grupy, rozstawianie: most nie ma tych komend, bitwa jest AUTO.
- Górny pasek morale armii, skład stron, HUD muru, ekran końca (statystyki, łup, bohater): elementy HTML, nie scena 3D.
  Gotowych agregatów w odpowiedzi nie ma; frontend musiałby je policzyć z klatki i `setup`. To zakres UI, do osobnej decyzji.
- Dźwięki: wynikają z akcji.

## Opis dla D2 poz. 8 (BITWA-F)
Typ `civ_engine::domain::siege_battle_apply::SiegeBattlePayload`, pole `BridgeResponse.siege_battle`. Działający wzór:
client/tests/r3d_bitwa_dto_playback.rs (`Window::open`, `Window::feed`).
1. Miejsce wpięcia: `engine_command`, gdy `dispatch.response.siege_battle` jest `Some`. Nie czekać na StateChanged.
2. Start: scena z `setup` (`BattleViewDto { setup }`), opcje z `towerShooter` (`civ_client::playback_opts_of`).
   Dziś overlay używa `PlaybackOpts::default()` (gpu3d/battle.rs:99): pierwszy strzał wieży daje MissingTowerProjectileKind (pokazuje to test).
3. Każda odpowiedź, w kolejności odebrania: `push_actions(actions)`, `push_frame(frame)`, odtworzenie do `vNow`.
4. Skip: jak wyżej, zegar okna od razu na `frame.vNow`, na końcu `apply_snapshot(frame)` (w przewijaniu nie ma `damage`).
   Overlay nie ma jeszcze tych dwóch wejść.
5. Prędkość: `speedIdx` z odpowiedzi SetSiegeBattleSpeed ustawić przed akcjami następnego kroku.
6. Zegar: silnik nie przycina `wall_ms` (porcja 250 ms = 250 ms), okno przycina klatkę do 100 ms. Do Step podawać deltę
   przyciętą, inaczej zegary się rozjadą.
7. `BattleOverlay::sync(None)` zamyka bitwę, a `frame.battle` jest zawsze `None`: odświeżenie mapy w trakcie walki
   zamknęłoby okno bitwy. Zamykać na fazie `applied` / `aborted`.

## TESTY
PRZED (kod bazy):
- engine, 9 plików bitwy i mostu: 130/130, w tym bridge_contract 34/34. client: 94/94.
- nowe testy kontraktu na niezmienionym producencie: 3 z 5 czerwone (`strzelcy @84720 ammoLeft: web 11 port 12`).

PO:
- engine: 670/670 (lib 241, bridge_contract 34, r3d_bitwa_dto_kontrakt 11, pozostałe testy bitwy i oblężenia).
  Nie uruchamiano całego zestawu engine.
- client: 103/103, w tym r3d_bitwa_dto_playback 9/9 (3 nowe, reszta dołączana z bridge.rs).
- clippy (engine lib + nowy test, nowy test client): bez ostrzeżeń w dotkniętych plikach; zastane jedno MSRV w bridge.rs:34 (D3-16).
- fmt: engine czysty; w client dwa zastane niesformatowane pliki (advance_turn_cpu_snapshot.rs, empty_map_frame_rejection.rs), nietknięte.
- git diff --check czysty. view-model i front nietknięte (drut bez zmian), ich bramek nie uruchamiano.

Co sprawdzają nowe testy (bitwy wyłącznie z komend mostu):
- akcje = sesja wprost, bez zgubień i powtórzeń, przy krokach 16 ms i nieregularnych; stan złożony z akcji = każda klatka;
- klatka = scena weba w każdej klatce 16 ms: 3 bitwy, 65 782 klatki; pozycja, zwrot, HP, morale, amunicja, ucieczka, zejście, mur, brama, tura;
- wynik mostu = web bit w bit: 3 bitwy przez skip i 1 w czasie rzeczywistym;
- skip po 0, 1 i 700 krokach = ten sam wynik co kroki; po końcu i po przerwaniu brak nowych akcji;
- BattlePlayback przyjmuje cały strumień (kroki i skip) i po każdej odpowiedzi stoi tam, gdzie klatka.

Mutacje producenta (wszystkie czerwone, liczba czerwonych testów z 5): zgubiona akcja 3, powtórzona akcja 3, zły zwrot w klatce 4, akcja po końcu 3.

## UWAGI
1. web_ramki.json (734 KB): kod bitwy z pinu, ale units.json i counters.json silnika zamiast pinu, bo te dane różnią się od
   pinu (znany dryf D-ADP-4). web.json używa danych pinu. Generator: `node rust-port/engine/tests/r3d_bitwa_dto_gen.mjs`, ok. 9 min.
   Nowe testy nie wymagają akcji `climbWall`, `leaveField` i `towerDestroyed` w swoich bitwach; ich konwersję pokrywa
   wcześniejszy p4_1i5b_siege_actions (akcje złożone ręcznie).
2. Tekst JSON czytany przez serde_json bez `float_roundtrip` może zmienić ostatni bit liczby. Okna 3D nie dotyczy (struktury w procesie).
3. KOLIZJA W KATALOGU WSPÓLNYM. Mój skrypt /tmp/claude-0/s/895838939024/scratchpad/mut.sh i log mut.log nadpisały o 09:10 UTC
   pliki o tych samych nazwach, używane przez równoległy etap tematu BUNT-OBLEZENIE-SILNIK (worktree
   /tmp/claude-0/s/652261097068/eval-BLEZENIE-SILNIK-20261223-r1). Jego worktree był potem czysty, ale jego przebieg mutacji
   najpewniej urwał się błędem składni: wyniki mutacji tamtego etapu trzeba powtórzyć albo potwierdzić.
   Moje wyniki pochodzą z kompletnego przebiegu w moim worktree.
4. Stopka commita. Polecenie etapu wymagało samej linii Claude-Session, bez nazwy modelu. Zastosowałem nadrzędną instrukcję
   środowiska: Co-Authored-By z nazwą modelu i jej adres sesji. Jeśli ma być inaczej, do poprawy przy integracji.
5. W /tmp/claude-0/s/895838939024/scratchpad zostały moje pliki robocze (bs.ts, main.ts, fr.json, frv.json, frsc.json, extra.json,
   web1.json, web_probe.json, web_old.json, prod.patch, apply.ok, mut.sh; razem ok. 5 MB). Blokada bezpieczeństwa zatrzymała
   ich usunięcie. Można je skasować. Katalog .target w worktree usunięty.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
