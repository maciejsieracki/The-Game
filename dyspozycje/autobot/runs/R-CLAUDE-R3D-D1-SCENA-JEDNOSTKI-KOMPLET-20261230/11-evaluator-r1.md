STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230
GOAL: Każda jednostka z units.json ma na mapie portu ten sam model co w webie, i pilnują tego stałe sceny.

## Wynik

Wszystkie pięć kryteriów spełnione we własnym pomiarze. Wad do naprawy w zakresie tematu nie znalazłem, Obrona nie jest potrzebna.

## ZMIANY/COMMIT

Oceniony commit `2ecb906e21b8c67092c3aa377898044187b7b5d1`, porównany z dispatchem `f1354ea4c`: 11 plików, wszystkie z allowlisty. `src`, progi i `gra/` bez zmian. Sceny dopisane na końcu list. Przeczytałem cały kod i opisy z diffu; dane w `unit_catalog.json` sprawdziłem przez ponowne wygenerowanie. Niczego nie poprawiałem ani nie commitowałem.

## KRYTERIA

1. **Sceny: spełnione.** `unit_set_a` do `unit_set_e` rc 0 w medium i high, liczby zgodne z raportem Operatora (najsłabsze ROI 0.9254 w medium, 0.9249 w high). `units.json` silnika ma ten sam sha256 co pin. Dopisany wiersz „Nowa” i usunięcie „Taran okuty” ze sceny dają czerwony test `every_unit_of_the_game_data_has_web_data_and_a_scene`.
2. **Test danych: spełnione.** Generator uruchomiony od nowa na webie z pinu dał plik identyczny bajtowo (77 jednostek, 4477 części). Dane pochodzą z prawdziwego `UnitRenderer.sync`, strona portu z `MapUnitRenderer::sync`. Dwa kolory właściciela. 4 testy zielone.
3. **ROI i negatywy: spełnione.** 160 ROI. Pełna macierz zmierzona własnym skryptem:

| negatyw | przypadki | czerwone medium | czerwone high |
|---|---|---|---|
| brak jednostki | 77 | 77 | 77 |
| inny model tej samej kategorii (w tym inna kultura) | 677 | 677 | 677 |
| kolor innego właściciela | 539 | 538 | 503 |

- Zamiany i kolory mierzyłem po kilka jednostek naraz. Żadne ROI jednostki, której nie zmieniano, nie czerwieniało. Po 20 najsłabszych zamian z każdej jakości powtórzyłem pojedynczo: 40 z 40 czerwone.
- Najwęższa zamiana: Rydwan Shang jako mykeński, 1.24 progu w medium i 1.68 w high. Poza trzema podobnymi rydwanami najwęższa ma 2.53 progu.
- Kolory, których obraz nie łapie (1 w medium, 36 w high), łapie test danych. Każda jednostka ma co najmniej 3 z 7 kolorów czerwone w każdej jakości.
- Mutacje portu w osobnej kopii (kolor właściciela w `map_units/token.rs`, wpis Rydwanu Shang w `routing.rs`): obie czerwone w teście danych.
4. **Różnice portu: brak**, w danych i w obrazie. Obejrzałem klatki web i Rust wszystkich pięciu scen (a, b w medium; c, d, e w high). Model portu zależy od nazwy typu, nie od kategorii, więc kategoria z weba użyta w teście nie ukrywa różnicy.
5. **Dotychczasowe 66 scen: spełnione.** Wszystkie pliki wyjściowe portu, w tym klatka, `map.json` i `scene.json`, identyczne bajtowo z bazą `8ba21a0e1`: 132 z 132 par (66 scen w medium i high). Pięć par wymagało powtórki, bo zabrakło pamięci na zagnieżdżoną kompilację w moim skrypcie.

## UWAGI (bez żądania poprawki)

- Górna część modelu pod tabliczką nie wchodzi do ROI; pilnuje jej tylko test danych. Operator to opisał, kryterium 3 na to pozwala.
- Nowe sceny zajęły lokalnie 60 s w medium i 64 s w high, czyli około 2 minut więcej w zadaniu CI z limitem 45 minut. Czasu na GitHub nie zmierzono.
- Najsłabsze ROI mają SSIM 0.925 przy progu 0.9; zmiana rasteryzatora w CI może je ruszyć.

## TESTY

- fmt --check i clippy -D warnings (1.100.1, bez cech i z gpu): rc 0.
- cargo test bez cech: 858 testów, 0 błędów. Z gpu, --test-threads=1: 1002 testy, 0 błędów, 0 pominięć z braku adaptera.
- cargo +1.88 check --all-targets --features gpu: rc 0.
- run.sh dla 5 nowych scen, medium i high: rc 0, MSAA 4x w high potwierdzone.
- actionlint rc 0; check-web-compare-high: 71 z 71; rust-testy-po-lint: 0 naruszeń; kod-en: 0 trafień, 7 ostrzeżeń nieblokujących; git diff --check czysto.
- Nieuruchomione: porównanie starych 66 scen z webem (klatki portu identyczne z bazą, a strona weba i progi bez zmian), pozostałe bramki szybkie z bramki-przed-push (tylko --plan), src-tauri i client (`src` bez zmian).
- Własne worktree i katalogi robocze usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
