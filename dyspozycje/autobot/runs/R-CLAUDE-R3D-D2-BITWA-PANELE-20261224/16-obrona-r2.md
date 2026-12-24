# Raport Obrony, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-20261224
GOAL: Po zakończonym szturmie gracz widzi ekran końca bitwy taki jak w web, z prawdziwym wynikiem, stratami i łupem z silnika, i to on wraca z niego na mapę.

Wszystkie cztery zarzuty przyjęte i naprawione. Uwaga z rundy 1 zostaje: silnik nie liczy łupu po szturmie, więc ekran pokazuje „— / Łupy · brak danych”.

## ZMIANY/COMMIT

Commit kodu: `225018b28146d3b02cb52b68898eed209e9a36d7`. Ten raport jest w następnym commicie. Baza: `31f10b0000482c886059e4457e3ee061f7f02cb8`.

### Zarzut 1: nowa baza. PRZYJMUJĘ

Wykonany `git rebase --onto 31f10b000 d4df7c63b`. Konflikty były tylko w commicie kodu rundy 1. W każdym obie strony dopisały coś w tym samym miejscu i obie zostały:

| Plik | Miejsce | Co zostało |
|---|---|---|
| `main.ts` | importy | `listenMapPress` (D2-47) i `createSiegeEnd` |
| `main.ts` | tworzenie kontrolerów | `createCityAttack` (D2-44) i `createSiegeEnd` |
| `main.ts` | wczytanie gry, nowa gra (2 miejsca) | `cityAttack.close()` i `siegeEnd.drop()` |
| `state_event.rs` | warianty `MainEvent` i nazwy zdarzeń (2 miejsca) | `Press` i `SiegeEnd` |
| `siege_tests.rs` | testy | `only_a_press_on_the_map_is_told_around_a_battle` i testy ekranu końca |

Względem nowej bazy nie zniknął żaden test ani żadna asercja (`git diff` nie ma usuniętych linii z `test(`, `#[test]`, `assert`).

### Zarzut 2: teksty. PRZYJMUJĘ

- Pliki przeniesione do `locales/{pl,en}/battle-end.ftl`, treść bez zmian.
- `src/i18n/battleEnd.ts` i kopia w `src/i18n/locales` usunięte. `src/i18n/index.ts` jest identyczny z bazą, bo wspólna droga wczytuje `locales/*/*.ftl` sama. Panele i kontroler wołają zwykłe `t`.
- Dowód, że wspólne bramki widzą te teksty: usunięcie jednego klucza z wersji angielskiej czerwieni `key parity pl <-> en` i test zgodności języków w `i18n-parity.test.mjs`. Literówka w kluczu w `endScreen1E.ts` czerwieni `every key used by the front sources exists in pl and en`.
- Plików `city-attack.ftl` nie ruszałem.

### Zarzut 3: współdziałanie z D2-44 i D2-47. PRZYJMUJĘ

Poprawka kodu:

- otwarcie ekranu zamyka okno „Atak na miasto” i wybór „miasto czy jednostka” (`closeChoices`, `siegeEnd.ts:158`);
- dopóki ekran jest otwarty, żadne z tych okien się nie otworzy (`main.ts:326` i `:337`).

W zwykłej grze okno 3D nie wysyła kliknięć mapy w czasie bitwy, więc to zabezpieczenie dotyczy zdarzeń spóźnionych.

Kryterium 12, dwie połowy na wspólnych plikach `city-attack.json` i `siege-end.json`:

- Rust, `from_the_click_on_the_city_to_the_map_through_the_end_screen` (`siege_tests.rs:1704`): klik miasta, polecenie szturmu z pliku, prawdziwa bitwa (dokończona przez skip), zdarzenie końca równe scenie `victory`, 10 s klikania pod ekranem bez skutku, dwa zamknięcia, 1 zapis, 1 odświeżenie.
- Front, `a click on a foreign city, the storm, the end screen, the map…` (`siegeEnd.test.mjs:323`): to samo na prawdziwym `main.ts`. Kolejny klik miasta znów otwiera okno ataku.

Połowa Rust używa miasta ze sceny `victory`, więc ze zdarzenia kliknięcia porównuje miasto i jednostkę atakującą. Pełne zdarzenie sprawdza dotychczasowy test D2-44.

Kryterium 13, `nothing of the map gets through the screen…` (`siegeEnd.test.mjs:340`): pod ekranem i pod „Szczegółami” nacisk mapy, klik obcego i własnego miasta oraz klawisze 2, 1, Enter, Escape, Spacja i N z obu okien. Ekran zostaje, nic się nie otwiera, szturm i koniec tury nie ruszają. Test zaczyna też od okna wyboru otwartego w chwili końca walki.

### Zarzut 4: powtórzone zamknięcie i numer linii. PRZYJMUJĘ

- `the_end_screen_carries_the_result_of_the_engine` zamyka ekran trzy razy (raz już po powrocie na mapę) i wymaga jednego zapisu oraz `w.raised == [UI_WINDOW_LABEL, WINDOW_LABEL]` (`siege_tests.rs:1275`). To samo sprawdza nowy test drogi gracza (`:1751`).
- Bez strażnika `desk.closed` w `siege_end.rs` czerwienieją oba te testy. Podwójne wysłanie Finish czerwieni 14 testów.
- `tabela-panele.md`, karta zaznaczonego oddziału: `BS:15792` zmienione na `BS:18965` (`_updateSelectedPanel` w pinie). Numery linii silnika w tabeli sprawdzone na nowej bazie: zgodne. K10 oznaczone jako zrobione.

## TESTY

| Bramka (nowa baza) | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 238 ok, 0 błędów, 6 pominiętych |
| `cargo clippy --all-targets -D warnings`, z gpu3d i bez | czysto |
| `cargo fmt --check` | czysto |
| `node --test` (src i tools) | 570: 569 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit`, `npm run check` | czysto |
| `git diff --check` | czysto |

Runda 1 na starej bazie: 225 testów Rust, 528 testów frontu. Samej nowej bazy bez tego tematu nie mierzyłem.

Mutacje: 9 frontu i 2 Rust, wszystkie czerwone. Oprócz opisanych wyżej: brak `closeChoices`, brak blokady każdego z dwóch okien wyboru, brak strażnika podwójnego kliknięcia, klawisza N i Spacji, nacisk mapy zamykający ekran.

### Próbne scalenie (`git merge-tree`)

| Z | Konflikty |
|---|---|
| `claude-wip/d2-main-pozycja` (D2-48, `10d0d0611c`) | brak |
| wip `1df887406c` | brak |

Testów po scaleniu z D2-48 nie uruchamiałem.

### Czego nie zmierzono

- Natywna aplikacja: prawdziwe wysuwanie okien i fokus systemowy (NIE_ZMIERZONO).
- Zrzutów z rundy 1 nie robiłem ponownie. Test zgodności elementów i stylów z pinem przechodzi, a teksty się nie zmieniły.

BLOKADY: brak. Decyzja o remisie w „Szczegółach” jest zgłoszona wyżej i nie wstrzymuje tematu.
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
