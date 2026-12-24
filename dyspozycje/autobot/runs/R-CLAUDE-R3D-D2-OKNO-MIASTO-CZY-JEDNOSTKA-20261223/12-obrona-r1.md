# Raport Obrony, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223
GOAL: Klik własnego miasta z jednostkami w oknie mapy 3D otwiera okno wyboru „miasto czy jednostka” jak w web, a wybór jednostki zaznacza ją w silniku i w obu oknach, także dla jednostek startowych w stolicy.

Wszystkie trzy zarzuty były trafne i są poprawione. Dla gracza nic się dziś nie zmienia.

## ZMIANY/COMMIT

Commit poprawek: `ec34efc908930c7ef5a51158d96c40807939bfef` (ten raport jest w następnym commicie). Baza rundy: `11398666777c6c90ac768277802f109355b08532`. W commicie jest też raport Evaluatora `11-evaluator-r1.md`, który leżał w worktree niezapisany w Git.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — opis Spacji był błędny. Powtórzyłem próbę w Chromium (1280x800 i 400x700): Spacja naciska kafel z fokusem. Na początku to „Miasto” (web woła `onCity`, port zamyka okno), po strzałce w prawo „Jednostka” (web woła `onUnit`, w porcie okno się zamyka). Web i port działają tak samo, gdy fokus ma main. Poprawione: `tabela-miasto-jednostka.md:65`, `10-operator-r1.md:16` (z dopiskiem o sprostowaniu) i nazwa testu `cityPick.test.mjs:269`: „Space does not switch armies under the choice…”, z komentarzem, że jsdom nie naciska przycisków klawiszami. Tabela podaje też różnicę: Spacja naciśnięta w oknie 3D nic nie robi, a w web wybrałaby kafel.
2. PRZYJMUJĘ — zastępnik usunięty. `city_pick.rs:72` sumuje teraz `hp_max` jako `Option`, więc brak maksimum u jednej jednostki daje `unit_health_percent: None` (linia 85), a okno pomija pole. Test: `map_click.rs:1372-1381`, ta sama ramka z maksimum daje procent, bez maksimum zwiadowcy `None`. Po przywróceniu starego wzoru test czerwienieje (`left: Some(34.375), right: None`).
3. PRZYJMUJĘ — stan jest nieosiągalny, więc linię `cityPick.close(false)` usunąłem z `main.ts`. Kreator startuje jedną grę na okno: `newGameFlow.ts:2451` (`startSubmitted`) i `main.ts:503` (`if (flow) return`). Przy nieudanym starcie nie ma więc wcześniejszej sesji na ekranie, a bez niej klik jest odrzucany (`cameraFocusPanels.ts:241`). Pilnuje tego nowy test `cityPick.test.mjs:217`: klik w trakcie startu, który się potem nie udaje, i klik po ekranie błędu nie otwierają wyboru i nie zostawiają zablokowanej mapy. Test czerwienieje, gdy `cityPick.ts` przestaje odrzucać klik bez sesji. Wpis w tabeli poprawiony (osobny wiersz „nieudany start gry”).

## TESTY

| Bramka | Przed (Operator r1) | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 165 zielonych, 1 pominięty | 165 zielonych, 0 czerwonych, 1 pominięty (nowe sprawdzenie jest w istniejącym teście) |
| `node --test` (wszystkie pliki) | 324 z 324 | 325 z 325 |
| `tsc --noEmit`, `npm run check` | czyste | czyste |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | czyste | czyste |
| `cargo fmt --check`, `git diff --check` | czyste | czyste |

Mutacje w tej rundzie: 2, obie czerwone (zarzuty 2 i 3). Pomiar w Chromium potwierdził też ponownie, że wszystkie 36 elementów okna jest identycznych z web.

## Uwagi

- Spacja wybierze „Miasto” także po D2-35 i wtedy otworzy panel miasta, tak jak w web.
- Przełączania okien i wysyłki zdarzenia (`mod.rs`: `to_main`, `raise`) nadal nie obejmuje żaden test; działanie natywne NIE_ZMIERZONO.
- Próbnego scalenia z innymi gałęziami w tej rundzie nie powtarzałem.

BLOKADY: brak. Bez źródła zostają panel miasta (D2-35) i podsumowanie bitwy (D2-8).
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
