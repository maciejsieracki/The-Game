# Okno paneli nad bitwą 3D: web → port (R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224)

Web: pin `07d2fbd72`, `gra/src/battle/battleScene.ts` (BS), `siegeHud1E.ts` (SH). Port: `src-tauri/src/gpu3d/battle_panels.rs` (BP), `panel_window.rs` (PW), `siege_lead.rs` (SL), strona `frontend-v2/src/battlePanels/page.ts` (PG).
Oznaczenia: **T** = test w repo, **X** = próba okien pod Xvfb (`wyniki/proba-okien-*.txt`), **C** = Chromium (`wyniki/chromium.txt`), **K** = tylko z kodu, **NZ** = NIE_ZMIERZONO.

## 0. Kiedy web pokazuje i odświeża te panele

- Widoczne: `!(deployPhase || !started || finished || _battleChromeSuppressed)` (BS:7882-7886). Szturm bez wodza nie ma fazy rozstawiania, więc od `_startBattle` (BS:3554) do ekranu końca. `finished = true` i `_showEndScreen` są w tym samym wywołaniu (BS:9467-9480, 9493-9496, 10209-10238), więc panele znikają dokładnie z końcem walki, nie po 2 s.
- Liczby NIE są na żywo. `_updateSiegeHud` jest wołane tylko: raz przy budowie muru (BS:4131), po trafieniu kafla muru (BS:7560), po trafieniu bramy (BS:7331) i przy jej wyłomie (BS:7760).
- Budowa muru jest przed ustawieniem oddziałów (BS:3480 przed BS:3487), więc do pierwszego trafienia web pokazuje „Katapulty ×0, Tarany ×0, Piechota ×0, Garnizon: 0” i „Mur nie niszczy się sam — potrzebne katapulty.”. Port robi to samo (stała dyspozycja: dokładnie jak web). Wygląda to na błąd webu: kandydat K1.
- Zburzony kafel wypada z sumy dopiero przy następnym trafieniu, bo `delete` jest po odświeżeniu (BS:7556-7564, 7646). Port tak samo.

## a. Pola paneli

| Pole `SiegeHudState` | Wzór w web | Źródło w porcie | Stan |
|---|---|---|---|
| `cityName` | `_battleData?.cityName ?? 'Kapua'` (BS:7861); SH go nie rysuje | nazwa miasta ze stanu silnika (SL `city_name`) | ZROBIONE (przekazane, niewidoczne jak w web) |
| `turn` | `max(1, roundNo)` (BS:7864); SH go nie rysuje | akcja `Turn { roundNo }` (BP `act`) | ZROBIONE (niewidoczne jak w web) |
| `wallIntegrityPct` | `round(suma max(0, hp) / (liczba kafli × 640) × 100)`, 0-100 (BS:7836-7845, 7865) | kafle z `frame.wall.tileHp` startu, dalej akcje `WallDamage` i `WallBreach`; 640 = `battle_setup::WALL_TILE_HP` (BP `count`) | ZROBIONE |
| `wallDeltaPerTurn` | zawsze 0 (BS:7866) | 0 | ZROBIONE |
| `breachLabel` | brama otwarta / był trafiony kafel / „Mur miejski” (BS:7846-7848) | `GateBreach`, `WallDamage` → `wallState`; tekst z `battle-panels.ftl` | ZROBIONE |
| `catapults`, `rams` | żywi atakujący: `isSiegeUnit`, w tym `_isCatapult` (BS:7850-7855, 1552, 7408) | `setup.units` przez klasyfikację silnika (`siege_end::setup_unit`, `SetupUnit::is_siege_unit` / `is_catapult`), ubytki z akcji `Kill` i `Leave` | ZROBIONE; gdy silnik odmówi klasyfikacji: „brak danych” |
| `infantry` | reszta żywych atakujących, także konnica (BS:7855) | jw. | ZROBIONE |
| `garrison` | żywi obrońcy (BS:7857-7860) | `setup.units`, `Kill`, `Leave` | ZROBIONE |
| `gateOpen` | `gateOpen` (BS:7871) | akcja `GateBreach` | ZROBIONE |
| faza siege / storm | `gateOpen \|\| wallIntegrityPct <= 45` (SH:126) | ten sam kod w `ui/siegeHud1E.ts` | ZROBIONE |
| położenie | lewy 16 px (bez rosteru), prawy 88 px, góra `68 + 38 + 8 = 114` px, szerokość 236 px (BS:13846, 13851-13870; SH:64-89) | PG `LAYOUT`, `layoutSiegeHud1E` bez zmian | ZROBIONE |
| wąskie okno | `maxWidth: calc(100% - 128px / 136px)`, prawy `maxHeight` i przewijanie (SH:75-88) | bez zmian; w 400×260 równe webowi (C) | ZROBIONE |
| mysz | panel i warstwa `pointer-events: none` (SH:109, 169) | obszar wejścia z `getComputedStyle().pointerEvents` = pusty; klik, kółko i przeciąganie w panelu trafiają do `map3d` (X) | ZROBIONE |

Dowód wartości: `testdata/battle-panels.json` to dwa prawdziwe szturmy w pętli okna; kolumnę `web` liczy prawdziwe `_updateSiegeHud` wycięte z pinu (`gen-battle-panels.cjs`). Test Rust porównuje ciąg stanów wysłanych do okna z tą kolumną (T). Wygląd: DOM, prostokąty, style i piksele równe webowi w 5 rozmiarach × 11 stanów (C).

Różnice: teksty EN (web ich nie ma); „brak danych”; rogi paneli bez kompozytora X11 są czarne i nie ma cienia, bo okno jest przycięte do prostokątów (X, `zrzuty/bez-kompozytora.png`).

## b. Zdarzenia okna

| Zdarzenie | Co robi okno paneli | Jak sprawdzone |
|---|---|---|
| aplikacja przed pierwszą bitwą | nie istnieje | X (lista okien) |
| pierwsza bitwa | powstaje ukryte, pokazuje się dopiero, gdy strona narysuje ten stan i poda prostokąty (353 i 623 ms od startu bitwy w dwóch przebiegach, wersja nieoptymalizowana) | X, T (`the_window_waits_for_the_page_to_draw_this_battle`) |
| ramka, pasek zadań, fokus | bez ramki, `skip_taskbar`, `focusable(false)`; `transient_for = map3d`, `wmhints.input = 0`; fokus i klawisze zostają w `map3d` także po kliku w panel | X; wpis na pasku prawdziwego pulpitu NZ |
| nowy stan w bitwie | najwyżej jeden na klatkę i tylko po zmianie; okno nie mruga | T, X |
| przesunięcie, rozmiar `map3d` | dosuwa się do obszaru klienta i zgłasza nowy układ | X (`geom` po ruchu) |
| DPI | `GDK_SCALE=2`: panele i kształt się zgadzają; zmiana DPI w trakcie woła to samo `sync` | X (skala stała), zmiana w trakcie K |
| ukrycie i pokazanie `map3d` (każdą drogą) | znika i wraca; nowy stan przy ukrytym `map3d` go nie pokazuje | X, T (`placement`) |
| przełączenie na 2D, zamknięcie okna `map3d` przez gracza | obie drogi to `map3d.hide()` (`mod.rs` `apply_view`, `switch_to_2d`): sygnał GTK `unmap` oraz jawne `sync_soon` (Windows) | ukrycie X; wywołania w `mod.rs` K |
| minimalizacja i przywrócenie | znika i wraca | X: stan okna ustawiony narzędziem `stan.c` zamiast menedżera okien; prawdziwy menedżer NZ |
| koniec walki, ekran końca, „Pomiń” | znika w tej samej klatce, pole bitwy zostaje | T (`the_panels_live_as_long_as_the_fight`), X |
| przerwanie bitwy, błąd bitwy, nowa sesja | znika | T (przerwanie, nowa sesja; w każdym teście bitwy: brak paneli po powrocie mapy) |
| następna bitwa | to samo okno, bez starych liczb | T, X |
| pauza, V, H | bez zmian | T |
| koniec lub panika wątku renderera | ostatnie zdarzenie = brak paneli | T (`the_end_of_the_loop_takes_the_panels_away`) |
| kompozytor pojawia się lub znika | kształt okna liczony od nowa | X (zniknięcie w trakcie bitwy) |
| zmiana języka | ten sam stan w nowym języku, od razu (`guarded_commands` po `set_language_setting`) | X i T (strona, `set_language`); haczyk w `mod.rs` K |
| zamknięcie aplikacji (`main`) | proces kończy się mimo okna paneli na ekranie | X |
| prośba o zamknięcie samego okna paneli | odrzucona | K |
| system bez obsługi (Wayland), nieudane utworzenie okna | bitwa bez paneli, jeden wpis `gpu3d: no battle panels: …`, bez ponawiania | X (zajęta etykieta); Wayland K |
| strona paneli woła komendy aplikacji | odmowa: `engine_command`, `gpu3d_input`, `plugin:event\|emit`, `plugin:window\|hide` | X (`zrzuty/proba-wlamania.png`), T (`call_of`, plik uprawnień) |
| panel z `pointer-events: auto` (następne węzły) | bierze mysz; obok niego dalej `map3d` | X, T |

## c. Ryzyka i kandydaci

- **Windows: NIE_ZMIERZONO.** Okno zależne, `set_ignore_cursor_events`, `SetWindowRgn` i oddanie fokusu są napisane, ale nieskompilowane tutaj (brak celu Windows w zestawie narzędzi). Kompilację sprawdza `tauri-windows-check.yml`, krok `cargo check --locked --features gpu3d`. Warunki przejścia na panele w wgpu (raport D2-58): panel i obraz 3D nie są widoczne razem, klik obok panelu nie dochodzi do `map3d`, albo klik w panel odbiera klawisze.
- **Windows, następne węzły:** gdy którykolwiek panel bierze mysz, region obejmuje wszystkie panele, więc biorą ją też panele bierne, a cienie są obcięte. Do rozstrzygnięcia przy pierwszym panelu z przyciskiem.
- **Wayland:** bez paneli. Jeśli gra ma tam działać bez XWayland, potrzebna zmiana na wgpu (warunek z D2-58).
- **K1 (web i port):** zera w panelu „Siły oblężnicze” do pierwszego trafienia (część 0). Poprawka powinna wejść najpierw do webu.
- **K2 (następny węzeł):** po kliku w panel biorący mysz strona `map3d` wysyła `focus: false` (X). Zwalnia to klawisze kamery; trzeba sprawdzić, czy wraca `focus: true`.
