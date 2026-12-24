# Obrona, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYBOR-MIASTO-JEDNOSTKA-PARYTET-20261224
GOAL: Okno wyboru „miasto czy jednostka” zamyka się przy końcu tury dokładnie wtedy, gdy robi to web, a Spacja naciśnięta w oknie 3D przy otwartym wyborze daje ten sam skutek co w web.

Wszystkie trzy zarzuty przyjęte i naprawione.

## ODPOWIEDZI

1. PRZYJMUJĘ. Test „arrows go from tile to tile and pan the map once, from the window of the key” (`cityPick.test.mjs:294`) sprawdza teraz, że każda strzałka trafia do kamery dokładnie raz i z tego okna, w którym ją naciśnięto. Atrapa zapisuje takie ładunki z obu okien (`:120`). Po dodaniu `bubbles: true` w `mapWindowKeys.ts:64` test okna 3D czerwienieje (27 przeszło, 1 błąd).
2. PRZYJMUJĘ. W `tabela-parytet.md`:
   - 26215 opisany jako wejście do menu głównego; osobny wiersz mówi, że `doStartGame` (44904) okna nie zamyka;
   - dopisane 26306, 16510 oraz 34704/36382, każdy ze stanem portu;
   - zdanie o końcu tury zawężone: sam koniec tury okna nie zamyka, może to zrobić dopiero gracz w tabliczce zdobycia miasta;
   - dopisani też pozostali wywołujący `openCityPanelForPlayer`, `hideCityPanelFull` i `dismissMapOverlayModes` oraz klawisze Ctrl+S i Ctrl+L, których też brakowało.
3. PRZYJMUJĘ, naprawione w kodzie, nie tylko w tabeli. Przed pokazaniem okna `cityPick.ts:118` sprawdza już tylko, czy to nadal ta sama gra. Utrata jednostki ze stosu albo miasta w tej turze nie odrzuca kliku. Jednostkę sprawdza dopiero wybór (`unitInCity`, `:94`). Dowód: nowy test „N before the choice is on the screen: a unit or the city lost in that turn leaves the choice of the click” (`cityPick.test.mjs:472`), 5 przypadków; po przywróceniu starego warunku czerwienieje.

## ZMIANY/COMMIT

Kod, testy i tabela: `e1f754c08ddddeb816242ef870a3d61a0bbd345e`, baza rundy `43975f93084a290a7db7b6374e2c547bd16761ab`. Ten raport i raport Evaluatora są w następnym commicie. Zmienione pliki są na allowliście; Rust, `ui/cityUnitPick.ts` i `gra/` bez zmian.

**Zmienione oczekiwania.** Z testu „the click is checked against the engine before the choice opens” wyszły trzy przypadki: jednostka poza miastem, jednostka martwa, miasto innego właściciela. Ich następcą jest nowy test z odpowiedzi 3, który oczekuje otwartego okna. Podstawa w web: `main.ts:32622` pokazuje okno od razu po kliku, a koniec tury (43815, 43587) go nie zamyka. Inna sesja i odmowa silnika nadal odrzucają klik.

## TESTY

| Bramka | Przed (Evaluator) | Po |
|---|---|---|
| `node --test`, wszystkie pliki frontu | 452 przeszło, 0 błędów, 1 pominięty | 453 przeszło, 0 błędów, 1 pominięty |
| `cargo test --features gpu3d --lib` | 191 przeszło, 0 błędów, 4 pominięte | 191 przeszło, 0 błędów, 4 pominięte |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | czysto | czysto |
| `cargo fmt --check`, `git diff --check` | czysto | czysto |
| `npx tsc --noEmit`, `npm run check` | czysto | czysto |
| `pomiar-chromium.mjs` | 26 z 26 zgodnych | wynik identyczny z `chromium-po.json` |

- **Mutacje:** 4, wszystkie czerwone: `bubbles: true` przy strzałce, stary warunek przed pokazaniem okna, brak sprawdzenia jednostki przy wyborze, brak sprawdzenia sesji przed pokazaniem okna.
- **Próbne scalenie** (`git merge-tree`): bez konfliktów z `claude-wip/d2-bitwa-f` (bd60bdf74e) i `claude-wip/d2-wyciek-resize` (ea0006de4f).
- Katalog `.target` usunięty.

## BLOKADY

Brak blokad. Uwagi:

1. NIE_ZMIERZONO: natywna aplikacja, czyli prawdziwe przejście fokusu między oknami systemu.
2. Zachowanie tabliczki zdobycia miasta (Enter naciska „Wejdź do miasta” także z fokusem na kaflu, mysz jej nie sięga) odczytane z kodu web, nie zmierzone w przeglądarce.
3. Kafel „Miasto” może być teraz naciśnięty także po utracie miasta w tej turze, jak w web. Dziś tylko zamyka okno; D2-35 musi to uwzględnić, gdy podłączy panel miasta.
4. Uwagi 2-7 z raportu Operatora pozostają aktualne.

RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
