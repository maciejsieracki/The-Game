# Drogi do szturmu: web, silnik, port

Pin web `07d2fbd72` (`gra/src/`). Silnik: `rust-port/engine/src/domain/siege_battle_apply.rs` (`prepare_storm`). Port: `R` = `src-tauri/src/gpu3d/`, `F` = `src-tauri/frontend-v2/src/`. Nazwa funkcji zastępuje numer linii tam, gdzie plik jest zmieniany równolegle.

## Wejścia

| Droga w web | Web | Silnik | Port | Wynik |
|---|---|---|---|---|
| Klik wrogiego miasta z murem, zaznaczona jednostka obok | `main.ts:32578-32600`, `map-attack-city.ts:141-170` | przyjmuje `StartSiegeStorm` | `R/map_click.rs` `Board::attacker`, `Board::city_attack` → `R/city_attack.rs` → `F/controller/cityAttack.ts` | ZROBIONE |
| To samo bez zaznaczenia, gdy obok stoi dokładnie jedna zdolna jednostka | `main.ts:32639-32667`, `map-attack-city.ts:101-103` | jw. | jw. | ZROBIONE |
| Klik miasta, które gracz już oblega → panel oblężenia → Szturm | `main.ts:32516-32523`, `map-attack-city.ts:128-142`, `siegeMapPanel.ts:306-310, 352-354` | przyjmuje; kotwicą musi być pierwsza jednostka obok miasta (`not_siege_anchor`) | to samo okno wyboru co wyżej, z tą kotwicą | RÓŻNICA: panel wymaga zapasów, zużycia, atrycji, milicji i tury oblężenia; most ich nie podaje. Szturm z trwającego oblężenia jest więc dostępny z okna wyboru |
| Klik miasta obleganego przez kogoś innego → panel z nieaktywnym szturmem | `siegeMapPanel.ts:234, 307`, `main.ts:36800-36806` | odmawia (`not_siege_anchor`, `not_human_besieger`) | nic się nie otwiera, jak dotąd | RÓŻNICA: ten sam brak danych panelu |
| `offerCityAttackChoice` | `main.ts:18154-18167` | – | – | funkcja w pinie bez wywołań, nie ma czego przenosić |

## Warunki otwarcia wyboru

| Warunek | Web | Port | Wynik |
|---|---|---|---|
| Miasto widoczne (mgła) | `map-attack-city.ts:124-126`; podpowiedź `main.ts:32542-32544` | `R/map_click.rs` `click_order` (`visible`) | ZROBIONE; podpowiedzi o mgle okno 3D nadal nie pokazuje |
| Sąsiedztwo, ruch > 0, nie cywil | `map-attack-city.ts:66-80` | `Board::attacker` | ZROBIONE |
| Zaznaczony cywil w armii → najsilniejsza jednostka bojowa | `map-attack-city.ts:50-64` | `Board::attacker` (`strongest`) | ZROBIONE |
| Zaznaczona jednostka bez ruchu: jedyna zdolna z armii; kilka → brak ataku | `map-attack-city.ts:82-105` | `Board::attacker` | ZROBIONE |
| Sam cywil, brak sąsiedztwa, kilka kandydatek → marsz obok miasta | `main.ts:32601-32604` | `Selected::hex_next_to`, `march` | bez zmian |
| Wojna; bez niej pytanie o wypowiedzenie | `withPlayerWarConsent`, `main.ts:13266-13281` | `Board::at_war_with`; bez wojny nic | RÓŻNICA: okna wypowiedzenia wojny w porcie nie ma |
| Mur (`maMur`) | `mapSiegeDetect.ts:74-81` | `R/city_attack.rs` `has_wall` czyta wejście szturmu silnika (`siege_inputs_from_playable`) | ZROBIONE |
| Bez muru: potyczka albo zajęcie | `main.ts:32532-32541` | nic, jak dotąd | RÓŻNICA: poza tematem |

## Okno wyboru

| Element | Web | Port | Wynik |
|---|---|---|---|
| Miasto, ludność, mur, jednostka, garnizon tak/nie | `cityAttackChoice.ts:172-224` | `CityAttack::new` ze stanu silnika | ZROBIONE |
| Liczba oddziałów w garnizonie (`city.garnizon`) | `garnizonCountForCity`, `main.ts:17478-17485` | pokazane samo „Garnizon” | BRAK ŹRÓDŁA: stan silnika nie zna `inGarnizon` (`siege_battle_adapter_playable.rs:14-16`) |
| Szturm: przycisk, klawisz 2 | `cityAttackChoice.ts:155-166` | to samo, także z okna 3D | ZROBIONE |
| Oblegaj: przycisk, klawisz 1 | `startMapSiege`, `main.ts:17977-18022` | przycisk nieaktywny z powodem na ekranie, klawisz 1 nic nie robi, podpis „1 = Oblegaj” usunięty | BRAK ŹRÓDŁA: komenda silnika, D6-35 |
| Odstąp, machiny | `main.ts:17954-17975`, `:18228` | panel z tymi przyciskami się nie otwiera | BRAK ŹRÓDŁA: D6-35 |
| Wycofaj, Escape | `cityAttackChoice.ts:229, 234` | to samo; fokus wraca do okna 3D | ZROBIONE |
| Enter | brak obsługi | brak obsługi (Enter na przycisku z fokusem naciska go, jak w przeglądarce) | ZROBIONE |
| Klik poza oknem, klik mapy | warstwa `pointer-events:none`: okno zostaje, mapa działa | to samo | ZROBIONE |
| Koniec tury | okna nie zamyka | to samo; rozkaz sprawdza stan po turze | ZROBIONE |
| Wczytanie i nowa gra | `main.ts:9790`, `:45007` | `CityAttack.close` w `F/main.ts` | ZROBIONE |
| Okno „miasto czy jednostka” przy otwartym wyborze ataku | oba zostają, klawisz 2 trafia do obu | wybór ataku się zamyka | RÓŻNICA: zamierzona, inaczej wybór jednostki klawiszem 2 zacząłby szturm |

## Po „Szturm”

| Krok | Web | Silnik | Port | Wynik |
|---|---|---|---|---|
| Okno przed bitwą | `main.ts:36836-36887, 36968`, `ui/preBattle.ts` | brak zapytania | nie jest pokazywane, szturm rusza z okna wyboru | RÓŻNICA + BRAK ŹRÓDŁA, lista pól niżej |
| Pole bitwy | `main.ts:36970-37024` | `StartSiegeStorm` | `startSiegeStorm` → `R/siege_lead.rs` | ZROBIONE |
| Auto | `doSiegeAutoResolve`, `main.ts:36930-36966` | brak komendy rozstrzygnięcia bez bitwy | – | BRAK ŹRÓDŁA |
| Anuluj w oknie przed bitwą | `preBattle.ts` | – | Wycofaj w oknie wyboru | RÓŻNICA: wynika z braku okna |
| Okno 3D działa i jest w użyciu | nie dotyczy | – | `MapViewClient.load` przed komendą; brak albo błąd odczytu = brak komendy i komunikat | ZROBIONE (warunek portu) |
| Okno 3D znika tuż po starcie | nie dotyczy | `AbortSiegeBattle` | sprawdzenie odpowiedzi `focus_map3d`, potem `abort_siege_battle` i komunikat | ZROBIONE (warunek portu) |
| Fokus na bitwę | jedna strona | – | `focus_map3d` | ZROBIONE, natywnie NIE_ZMIERZONO |
| Odświeżenie main po bitwie | `afterSiegeUi` | `FinishSiegeBattle` | `map3d://state-changed` (D2-8), jeden odczyt | ZROBIONE |

## Odmowy

| Przypadek | Web | Kod silnika | Port | Wynik |
|---|---|---|---|---|
| Oblega ktoś inny | `main.ts:36800-36806` | `not_human_besieger` | tekst web | ZROBIONE |
| Brak miasta albo jednostki | `main.ts:36810-36813` | `city_not_found`, `unit_not_found` | tekst web | ZROBIONE |
| Miasto bez muru | `main.ts:36814-36817` | `adapter`, `detail` = `CityWithoutWall(…)`, bez własnego kodu | tekst web, przypadek rozpoznany po opisie | ZROBIONE; własny kod byłby pewniejszy |
| Brak obrońców, mur cały, brak machin | `main.ts:36828-36831` | `no_defenders_wall_intact` | tekst web | ZROBIONE |
| Brak obrońców, są machiny → zajęcie bez bitwy | `main.ts:36832-36834` | `no_defenders_capture_requested`, stan bez zmian | komunikat, że tego jeszcze nie ma | BRAK ŹRÓDŁA |
| Stan zmienił się od otwarcia okna | web tego nie sprawdza | `not_adjacent`, `anchor_cannot_attack`, `not_at_war`, `not_enemy_city`, `not_siege_anchor` | „sytuacja na mapie się zmieniła…” | RÓŻNICA: web zacząłby bitwę mimo odejścia jednostki |
| Inna sesja | okno zamknięte | silnik nie sprawdza sesji przy tej komendzie | sprawdzenie w `cityAttack.ts`, komenda nie idzie | ZROBIONE |

## Kandydat na zadanie silnika: dane okna przed bitwą

Zapytanie bez zmiany stanu, z tym samym `city_id` i `unit_id` co `StartSiegeStorm`, oddające pola `PreBattleInfo`, których dziś most nie ma:

- `szanseAtkPct` (web `preBattleSzanseAtkPct`, `main.ts:33287-33300`);
- `atakujacy.units[]` i `obronca.units[]`: nazwa, kategoria, HP, maks. HP, atak, moc, odznaka weterana, razem z milicją i gotowymi machinami;
- `nazwa`, `cywilizacja`, `wodz`, `civId`, `era`, `isCityState`, `bonusChips` obu stron;
- `teren` i `warunki[]` obrony (`cityDefenseBreakdownFor`, `main.ts:33351-33382`).

Osobno: komenda rozstrzygnięcia automatycznego, zajęcie miasta bez bitwy i kod odmowy „miasto bez muru”.
