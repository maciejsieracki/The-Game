# Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYBOR-MIASTO-JEDNOSTKA-PARYTET-20261224
GOAL: Okno wyboru „miasto czy jednostka” zamyka się przy końcu tury dokładnie wtedy, gdy robi to web, a Spacja naciśnięta w oknie 3D przy otwartym wyborze daje ten sam skutek co w web.

## ZMIANY/COMMIT

Kod, testy, tabela i pomiar: `3a4ba8df8130121c9983fb03fef0cb011beb742a`. Ten raport jest w następnym commicie. Zmienione pliki są na allowliście; `ui/cityUnitPick.ts` i `gra/` bez zmian.

**Co robi web.** Turę da się skończyć przy otwartym oknie klawiszem N (`main.ts:44026` → `advanceSeat` 43815) i okno zostaje otwarte. Na całej drodze końca tury nie ma `hideCityUnitPick` ani żadnego z jego wywołujących. Przycisku końca tury myszą nacisnąć się nie da: klik trafia w tło okna i tylko anuluje wybór. Klawiszem Enter na przycisku turę da się skończyć i okno też zostaje. Oba przypadki przycisku sprawdzone w Chromium.

**Zmiany w porcie:**
- N nie zamyka okna wyboru. Zamykanie wyjęte z `presentSession`; zostało przy wczytaniu gry i nowej sesji (`main.ts:429`, `:596`).
- Wybór po końcu tury pyta silnik o bieżący stan. Jednostka martwa albo poza miastem nie zostaje zaznaczona. Wartości na kaflach zostają z chwili kliku, jak w web.
- Klik lub wybór w trakcie zmiany tury czeka na jej koniec, zamiast przepadać.
- Spacja i Enter z okna 3D naciskają kafel, który ma fokus. Strzałki z okna 3D zmieniają kafel i nadal przesuwają mapę.
- Pole `turn` usunięte ze zdarzenia `map3d://city-pick`, bo nikt go już nie czyta.

**Zmienione oczekiwania testów** (`cityPick.test.mjs`, żaden test nie zniknął bez następcy):

| Dawny test lub przypadek | Teraz | Podstawa w web |
|---|---|---|
| „N ends the turn and closes it” | N zostawia okno, tekst i fokus kafla | 43815, 43587: brak zamknięcia |
| Spacja z okna 3D nic nie robi | naciska kafel z fokusem | CUP 238, 251-258 |
| zmiana numeru tury odrzuca klik i wybór (2 przypadki) | nie odrzuca; zostały: inna sesja, brak jednostki, jednostka poza miastem, inny właściciel | 7233-7236: web nie sprawdza tury |
| N przed pokazaniem okna i klik w trakcie końca tury: okna nie ma | okno pojawia się w nowej turze | 32353-32379, 32622: web otwiera od razu |

W `map3dInput.test.mjs` drugi ładunek strzałki jest sprawdzany osobno, bo `map3d-input.json` opisuje tylko wejście kamery.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 190 przeszło, 0 błędów, 4 pominięte | 191 przeszło, 0 błędów, 4 pominięte |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | nie uruchamiano | czysto |
| `cargo fmt --check`, `git diff --check` | nie uruchamiano | czysto |
| `node --test`, wszystkie pliki frontu | 440 przeszło, 0 błędów, 1 pominięty | 452 przeszło, 0 błędów, 1 pominięty |
| `npx tsc --noEmit`, `npm run check` | nie uruchamiano | czysto |
| Chromium, zgodność z pinem web | 6 z 26 układów klawiszy | 26 z 26 |

- **Chromium.** `pomiar-chromium.mjs` porównuje okno z pinu z portem, osobno dla klawiszy z main i z okna 3D. Są tam też naciśnięcia, w których fokus przechodzi do main: jeden wybór, bez końca tury. Całego `main.ts` z web nie da się uruchomić bez mapy 3D, więc jego słuchacz Escape, Spacji i N jest w skrypcie odtworzony; okno wyboru i przycisk końca tury są prawdziwe. Rust w skrypcie jest podstawiony.
- **Cofnięcie poprawek.** 14 pojedynczych mutacji: 13 daje czerwony test, jedna zawiesza test, aż przerwie go limit czasu. Jedna mutacja (wybór jednostki nie czeka na koniec tury) najpierw przeżyła, więc test dostał dwa dodatkowe momenty i teraz ją łapie.
- **Trasa testów.** Zdarzenie DOM w prawdziwym `input.js` → ładunek z `map-keys.json` → prawdziwy `main.ts` → skutek. Ten sam plik sprawdza prawdziwą obsługę komendy w Rust. Nowy test Rust `an_end_of_turn_leaves_the_city_pick_open` robi koniec tury na prawdziwym silniku.
- **Zastrzeżenie do pomiaru „przed”.** `cargo test` „przed” skompilował się, gdy `input.js` był już zmieniony. Kod Rust i dane testowe były z bazy, a jedyny test Rust czytający ten plik sprawdza nazwę komendy, więc wynik jest ważny dla bazy.
- **Próbne scalenie** (`git merge-tree`): bez konfliktów z `claude-wip/d2-bitwa-f` (bd60bdf74e) i `claude-wip/d2-wyciek-resize` (ea0006de4f). Obejmuje tylko zatwierdzone commity: D2-8 ma w worktree niezatwierdzone zmiany.

## BLOKADY

Brak blokad. Uwagi:

1. NIE_ZMIERZONO: natywna aplikacja, czyli prawdziwe przejście fokusu między oknami systemu.
2. BRAK ŹRÓDŁA: przycisku końca tury nie ma w main portu. Kryterium 2 jest spełnione dla klawisza N z obu okien; dla przycisku tabela mówi, jak ma działać, gdy powstanie.
3. Jednostka, która wyszła z miasta: web ją zaznacza, port nie, bo tak nakazuje kryterium 2.
4. Spacja z okna 3D działa przy naciśnięciu, w web przy puszczeniu. Puszczenie może już trafić do drugiego okna, a skutek jest ten sam.
5. Klawisze 1, 2, Spacja, Enter i strzałki naciśnięte między klikiem a pokazaniem okna nic nie robią; w web okno jest od razu. Zwykle to jedno pytanie do silnika, w trakcie zmiany tury trwa do jej końca.
6. Tab z okna 3D nie przechodzi do main; te same kafle osiągają strzałki.
7. Kafel „Miasto” nadal tylko zamyka okno, bo panelu miasta w main nie ma (D2-35).

Pełna lista: `tabela-parytet.md`.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
