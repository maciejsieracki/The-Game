# #420 — niezależna ocena rozpoznania r1

## Zakres i werdykt

Sprawdziłem bazę Rust `98136c80b643fb256f6fa012386961586722b147`, dispatch `6df1c3c921c5cad77c6e7a2bc9ee94257ffe49bd` oraz raport operatora `d45daa3c52a4a77b1a812a70ee4a616a77ea6269`. Odczyt był read-only; nie uruchamiałem Cargo i nie zmieniałem repozytorium ani zdalnych danych.

**Werdykt: GAP TESTOWY POTWIERDZONY, BŁĄD PRODUKCYJNY NIEUDOWODNIONY.** Brakuje testu konsumenta `RenderClient` obejmującego lot rozpoczęty na starej siatce, zmianę prędkości przed callbackiem i późniejszy callback obrażeń. Nie znalazłem jednak legalnej ścieżki rzeczywistej sesji, w której stary `Shot.land_at`/`Melee.hit_at` dociera pierwszy raz do `BattlePlayback` dopiero po zmianie prędkości. Hipotetyczny zastrzyk DTO nie jest samodzielnym zarzutem produktu.

## Co już jest pokryte

`BattlePlayback::is_pin_event_time` akceptuje czas nominalny i moment sufitu siatki bieżącego `PlaybackOpts::frame_ms` (`renderer/src/battle/playback.rs:85-119`). Walidacja każdego z `Melee`, `TowerShot`, `Shot` i `Boulder` odbywa się w chwili zastosowania akcji z aktualnym `frame_ms` (`:815-912`, `:958-1017`).

Istniejące testy renderera mają:

- nominalny, 16-ms grid i odrzucenia off-grid dla `Shot` (`renderer/tests/battle_playback_move_shot.rs:789-832`),
- siatki 256/512 ms i odrzucenia na złej siatce (`:958-1017`),
- zmianę `set_frame_ms` przed zastosowaniem odłożonej akcji (na przykładzie `Move`) w obie strony (`:889-956`),
- nominalny/grid/off-grid także dla pozostałych rodzajów akcji w `battle_playback.rs` i `battle_playback_siege.rs`.

Testy klienta sprawdzają zmianę siatki przed pierwszym krokiem oraz w środku bitwy (`client/tests/siege_battle_client.rs:1526-1556`, `:1592-1656`, `:1658-1744`). Sprawdzają, że odpowiedź `SetSpeed` nie ma akcji ani ramki, a klient dopiero po zaakceptowaniu odpowiedzi ustawia widok i `pb.set_frame_ms` (`client/src/lib.rs:1325-1374`; odpowiedź produkcyjna ma puste `actions`/`frame` w `engine/src/domain/siege_battle_apply.rs:1471-1507`). Nie jest to jednak scenariusz, w którym konkretny pocisk został już wystrzelony i później przychodzi jego callback.

## Czy stary stempel może legalnie przyjść po zmianie prędkości?

### Co mogłoby stworzyć kontrprzykład

`BattlePlayback::set_frame_ms` zmienia regułę dla akcji jeszcze nieodtworzonych (`renderer/src/battle/playback.rs:647-655`). Warstwa silnika zatrzymuje akcje z `t0 > vNow` w `ActiveSiegeBattle::pending`, a zwalnia je dopiero w odpowiedzi z odpowiednią ramką (`engine/src/domain/siege_battle_apply.rs:1155-1191`). Zatem ogólna konstrukcja „akcja już wyemitowana, lecz jeszcze nie oddana klientowi; SetSpeed; późniejsze wydanie” jest możliwa dla strumienia i zasługuje na kontraktowy test.

### Dlaczego nie jest to dowiedziony przypadek `Shot`/`Melee` w produkcyjnej sesji

Sesja produkcyjna ustawia `body.pin_blow_timing = true` oraz **`body.march_incremental = true`** (`engine/src/domain/siege_battle_session.rs:1046-1055`). W tym trybie:

- ścieżka `MarchNext::Shot` wywołuje `begin_shot(..., 0.0)` (`siege_tactics_loop.rs:4094-4107`),
- dodatnie `at` w `begin_shot` występuje w atomowej gałęzi `ranged_action` (`:6564-6579`), którą sesja produkcyjna omija,
- dodatnie `attack_pre` dla `Melee` jest wyłącznie w atomowej gałęzi `else if advance` (`:6644-6658`); incremental przechodzi przez `MarchNext::Attack`, a wspólne `attack_tail` dostaje `0.0` (`:4084-4090`).

`begin_shot` prawidłowo zachowuje stempel lotu z chwili startu (`t_shot + frame_sched(...)`, `:5696-5731`), a `complete_shot` w profilu pinowym raportuje skutki w `self.call_now`, czyli w rzeczywistej klatce callbacku (`:5734-5777`). Także test silnika `p413_trafienie_strzalu_w_klatce_odpalenia` odtwarza zmianę x4→x1: `hit_at` startu = `1384`, callback/akcje skutku = `1392` (`siege_tactics_loop.rs:11267-11300`). Wektor `speed_change_vectors.json` dodatkowo ma autentyczny przypadek `sc_mur_machiny_wylom_x1to64_inflight`: `vNow=90240`, `inFlight=1`, `preHit=1`; to dowodzi zmiany w trakcie lotu po stronie silnika, nie dowodzi opóźnionego dostarczenia startu do klienta.

Wniosek: normalna kolejność `RenderClient` (odpowiedź kroku jest karmiona do `feed`, która pushuje akcje i ramkę, a następnie odtwarza do `vNow`; `client/src/lib.rs:1565-1601`) nie pokazuje odrzucenia starego stempla. Trzeba dopiero dopiąć test rzeczywistego streamu z wektora `inFlight=1`, sprawdzający jednocześnie, że akcja startu została już skonsumowana przed `SetSpeed`, a callback `Damage.t0` jest nową chwilą. Dopiero gdy taki test wykaże, że start jest w `pending` i po zmianie siatki trafia na starą walidację, powstaje błąd produktu/reguły; obecnie jest to nieustalony kontrakt, nie regresja.

Świadek z gotowego `EngineBridge` (Start/Continue/Step, bez modyfikacji DTO) wzmacnia tę granicę: przy `vNow=134192` zwrócono `Shot t0=134160, landAt=134544` na starej siatce 16; następnie `SetSiegeBattleSpeed idx=5` zwrócił pustą odpowiedź, a kolejny krok zwrócił `Damage.t0=134704, dmg=2`. Jest to rzeczywista ścieżka silnika rozdzielająca stempel startu od czasu callbacku, lecz jeszcze nie dowód wpięcia 3D klienta ani odroczonego dostarczenia `Shot`. Pomiar pochodzi z gałęzi kolejki #422 `ff8a2ddb`, nie z drzewa bazowego #420; traktuję go jako świadectwo pomocnicze o wspólnym kodzie mostu, a nie jako test wykonany na bazie tego rozpoznania.

## Etykieta obrażeń i granica zakresu

`Damage` aktualizuje HP oraz tworzy `FloatLabel::damage(..., wall_clock)` (`renderer/src/battle/playback.rs:897-912`). `FloatLabel` ma jawny czas życia 2000 ms i `sample` zwraca `None` dla `p >= 1` (`renderer/src/battle/dynamics.rs:85-88`, `:1191-1245`). Oś etykiety jest więc zegarem ściennym callbacku klienta, a nie `Shot.land_at` ani wirtualnym czasem lotu.

Upływ etykiety jest już pokryty wprost: `renderer/tests/battle3d_dynamics.rs:1494-1530` wywołuje `l.sample(tt)` dla fixture `dynamics.json` i asercjuje projekcję, opacity oraz usunięcie. Fixture zawiera cztery etykiety (`start=0`, `duration=2000`), próbkę `1999.75` z opacity `0.00024998437500012294`, a przy `2000` i `61001` oczekuje `null`/usunięcia. Nie ma więc osobnego długu testowego wygaśnięcia; projekcja DOM/natywne okno należy do #410.

Nie należy dopisywać do #420 pola „miss” ani wnioskować pudła z braku `Damage`: `BattlePlayback` konsumuje autentyczny `Damage`, a wybór hit/miss i wektory producenta są zakresem #424. DTO tamper-test może sprawdzić odporność walidatora, lecz nie jest dowodem wejścia produkcyjnego.

## Najmniejszy dalszy zakres Part A

1. Użyć wektora silnika z `inFlight=1` jako źródła, ale przeprowadzić akcje przez rzeczywisty `RenderClient`/`feed`: start pocisku na starej siatce, `SetSpeed` bez zmiany zegara, callback obrażeń na nowej klatce.
2. Zaassertować, że start nie jest po zmianie ponownie walidowany na nowej siatce, `Damage.t0` pozostaje chwilą callbacku, etykieta powstaje z callbackowego `wall_clock`, a odtworzenie i kolejka kończą się bez `PlaybackError`.

Jeżeli test nr 1 wymusi legalne opóźnienie startu `Shot`/`Melee` po zmianie, trzeba wtedy rozstrzygnąć kontrakt pochodzenia siatki (stempel startu vs siatka konsumenta) w Part A. Do tego czasu kwalifikacja pozostaje **test/kontrakt gap**, bez zgłoszenia awarii produkcyjnej.
