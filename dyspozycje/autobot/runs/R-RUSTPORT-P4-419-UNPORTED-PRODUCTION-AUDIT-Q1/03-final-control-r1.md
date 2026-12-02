# #419 · Final Control r1/5 · PASS-WITH-NOTES

**0 NAPRAW.** Rozpoznanie zamknięte na Rust `c77fe18d4d091815ccdefce060122fd2ce8ba542`. Dispatch `d735b2e1e8719de713f2d9537298b8918c67f64c`, Operator `0847b45de5c2a87950416cc9d7e24a961491b1a6`, Evaluator `2c78899734108b560ed3cde9d33721dbd13466da`. Lista zarzutów była pusta. Własny odczyt obiektów Git i istniejącego pokrycia. W tej rundzie nie uruchamiano Cargo, testów ani okna Tauri.

## Produkcyjny niezmiennik

- `StartSiegeStorm` przechodzi przez `PlayableGame::start_siege_storm` do `start_payload`, a ten wykonuje `prepare` i `play`. Stan aktywnej bitwy ustawiany jest po powodzeniu startu (`engine/src/bridge.rs:419–423,672–678`, `domain/playable.rs:1438–1451`, `domain/siege_battle_apply.rs:1199–1216`). `prepare_scene` przerywa przy błędzie terenu, a przy sukcesie instaluje `Some(terrain)` i `Some(SessionBlowComposer)` przed utworzeniem pętli (`domain/siege_battle_session.rs:804,955–965,1069–1088,1126–1145`). Przeszukanie wywołań `battle_loop_mut` w produkcie znalazło jedynie pobieranie akcji. Jedyne pobranie własności terenu w zmianie pola po wyłomie natychmiast odtwarza `Some(PlainsCell)` bez wywołania emisji pomiędzy (`domain/siege_tactics_loop.rs:8087–8096`). Odmowa ruchu przy murze to `Ok(done)`. `Err(MissingTerrain)` wymaga rzeczywistego `None` (`:3224–3253`).
- Cache zwraca wcześniej przygotowaną sesję. Chybienie wywołuje `rebuild` przez `SiegeBattleSession::start` i odtwarza `Step/Skip/Speed`. `Step` i `Skip` prowadzą tę samą pętlę, a nieudana rekonstrukcja zwraca błąd (`domain/siege_battle_apply.rs:681–705,745–767,1445–1468`, `domain/siege_battle_session.rs:725–732,1193–1262`). Zimne odtworzenie korzysta z wewnętrznego dziennika operacji. Zapis gry podczas aktywnego oblężenia zwraca błąd (`domain/playable.rs:2052–2058`).

## Sześć etykiet

Numery poniżej dotyczą `engine/src/domain/siege_tactics_loop.rs` na bazie. Wszystkie wiersze mają źródłowy wynik **nieosiągalne w zaakceptowanej sesji mostu**.

| Tag | Warunek emisji i odczyt |
|---|---|
| `krok-naprzod-brak-terenu` | `advance_step` i `advance_enter` wymagają `None` bezpośrednio lub przez C-FLANK, `ProdPathEnv.missing` albo `move_step_core` i `march_move` (:2419–2426,3373–3440,3597–3645,3847–3859,4689–4728). |
| `cios-bez-szablonu` | `attack_tail` wymaga `None` kompozytora oraz rozbieżności `melee_target` lub braku `blow` (:3509–3515). |
| `strzal-bez-szablonu` | `begin_shot` wymaga `None` kompozytora oraz braku wpisu celu w `ranged_blows` (:5700–5705). |
| `ucieczka-routed` | `start` już rozbitej jednostki, `flee_enter` i `march_move` emitują przy braku terenu. `ActivateEvent::Flee` po rozbiciu trafia do `prod_tag` dopiero poza ramieniem `Some(terrain)` (:1681–1683,4241–4271,5973–5977,6270–6273,6448–6455). Zajęte lub niedostępne pola uruchamiają `flee_stuck`, bez tej etykiety. |
| `odwrot-brak-terenu` | `fall_back_enter` i wspólna bramka w `start` wymagają `None`. Kontynuacja `march_move` zachowuje ten sam warunek (:4180–4208,6536–6546). |
| `marsz-brak-terenu` | `walk_enter`, atomowy `siege_atk_walk` i `siege_atk_advance_toward` wymagają `None` w odczycie kosztu albo `MissingTerrain` w ruchu (:4492–4505,7616–7665,7902–7966). Zajętość, brak trasy i odmowa ruchu są obsłużone odrębnie. |

Historyczne negatywy składają `ProdBody` bez zależności, zgodnie z kontraktem jego testów. Istniejący `p6_k5loop_wiring_b::odtworzenie_z_zapisu_rowne_sesji_zywej` wymusza chybienia cache w prawdziwym mostku, porównuje akcje, ramki, wynik i stan świata (:350–388). To pokrycie historyczne i punkt ewentualnego pomiaru regresji.

## Odrębny dług

`morale-konflikt-zegara` w `complete` wymaga dwóch zmian bitów morale wobec wartości początkowej, z aktywacji i zegara, dla tej samej jednostki (`siege_tactics_loop.rs:6763–6785`). Kod zachowuje wartość zegara. `FinishSiegeBattle` odrzuca każdy niepusty `unported` przed `apply_outcome` i zamyka tę bitwę, zachowując stan świata (`siege_battle_apply.rs:2075–2098`, `playable.rs:1494–1518`). Współwystąpienie obu zmian z normalnego wejścia ma status **NIE_ZMIERZONO**. Osobny przypadek mostu powinien zestawić okrążenie bez rozbicia i trafienie wieży w tej samej aktywacji z kontrolą bez jednego źródła zmiany, względem kolejności pinu `07d2fbd72` (`battleScene.ts:6103–6117,9722–9735`).

Sześć etykiet nie wymaga korekty ani implementacji tych samych akcji w #424. Wynik #419 stanowi dowód pomocniczy dla #423 i #424. Weryfikacja nowej ścieżki #422 pozostaje oddzielna.
