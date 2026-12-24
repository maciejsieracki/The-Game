# Klawisze bitwy: web (pin 07d2fbd72) i okno 3D

TEMAT: R-CLAUDE-R3D-D2-BITWA-F-20261223. Pliki bez katalogu: web `gra/src/battle/battleScene.ts`, port `src-tauri/src/gpu3d/`.

Wspólne dla web: nasłuch na `window` od konstruktora (:3509-3518) do `dispose()` (:3774-3781), pole tekstowe pomija klawisz (`isEditableTarget`, :20746), powtórzenia (`repeat`) liczą się jak naciśnięcia. Okno 3D nie ma pól tekstowych.

Droga w porcie: `frontend-v2/public/map3d/input.js:38` (`isBattleKey`, tylko V, H, P bez Ctrl/Meta/Alt; Shift wolno) → `gpu3d_input` → `WindowInput::BattleKey` (camera.rs) → `BattleKey::of` (siege_lead.rs:118) → `battle_key` (runtime.rs:769). Poza bitwą klawisz nic nie robi.

| Klawisz | Web: warunki i działanie | Port | Stan |
|---|---|---|---|
| V | :10869-10877; `code` KeyV albo `key` v/V; nie w rozstawianiu; bez Ctrl/Meta/Alt; `_cycleSpeed` (:9536): następny stopień 1x..512x, potem 1x; działa też w pauzie i po końcu walki | siege_lead.rs:411 `next_speed` → `SetSiegeBattleSpeed` w najbliższej klatce, odpowiedź ustawia zegar i odtwarzanie przed następnym krokiem (battle.rs:199) | ZROBIONE |
| H | :10888-10898; `key` h/H; bez Ctrl/Meta/Alt; każda faza; paski jednostek nieusuniętych | battle.rs:243 `toggle_bars`, nowa klatka także w pauzie | ZROBIONE |
| P | :10914-10927; `key` p/P; bez Ctrl/Meta/Alt; każda faza; zegar stoi, kamera działa; „Pomiń” kończy pauzę (:3696) | battle.rs:235 `toggle_pause`; siege_lead.rs:202, :211 nie wysyła kroków | ZROBIONE (napis „Pauza” to element HTML, D2-45) |
| I | :10901-10907; `key` i/I; bez Ctrl/Meta/Alt; każda faza; okienko stanu oddziałów | nic | BRAK ŹRÓDŁA: panel HTML statystyk (D2-45 BITWA-PANELE) |
| M | :10936-10949; `key` m/M; bez Ctrl/Meta/Alt; każda faza; wycisza dźwięk bitwy | nic | BRAK ŹRÓDŁA: port nie ma dźwięku bitwy (dział dźwięku) |
| R | :17406-17421; `key` r/R; bez Ctrl/Meta/Alt; nie w rozstawianiu, tylko w trakcie walki; ręczne/AUTO, ręczne wymaga wodza (:17349-17352) | nic | BRAK ŹRÓDŁA: most nie ma trybu ręcznego ani rozkazów (silnik; bitwa jest AUTO) |
| Ctrl+M (Meta+M) | :11715-11721; tylko przy ręcznym sterowaniu (`_isManualInputActive`); scala 2 zaznaczone ranne oddziały tego samego typu | nic | BRAK ŹRÓDŁA: zaznaczanie w bitwie (D2-38) i komenda scalania w silniku |
| Esc | :17408-17414; tylko gdy trwa wybór celu „atakuj marszem”; przerywa go. Poza tym w bitwie działa nasłuch mapy (`main.ts:43910`, panel miasta) | klawisz zatrzymany w bitwie (window_keys.rs:60, D2-27) | BRAK ŹRÓDŁA: rozkaz „atakuj marszem” (silnik); panel miasta to D2-40 |
| Spacja | :17423-17435; `code` Space albo `key` spacja; nie w rozstawianiu, tylko w trakcie walki i tylko w trybie ręcznym albo przy oczekiwaniu na rozkazy; start tury lub odłożone rozkazy. W AUTO nic | klawisz zatrzymany w bitwie (window_keys.rs:60), nie wybiera następnej jednostki | BRAK ŹRÓDŁA: rozkazy (silnik). W AUTO zgodne z web |

Przypadki klawiszy w testach: `testdata/battle-keys.json` (te same dane czytają `map3dInput.test.mjs` i `siege_tests::battle_keys_do_what_the_fixture_says`).

Różnica: okno `main` nie przekazuje V, H i P (lista jego klawiszy jest zamknięta, `main.ts` frontendu poza zakresem). Gdy fokus został w `main`, trzeba najpierw kliknąć okno 3D. W web to jedna strona.
