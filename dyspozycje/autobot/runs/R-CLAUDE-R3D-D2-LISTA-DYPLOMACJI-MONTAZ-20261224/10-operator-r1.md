# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224
GOAL: Gracz otwiera w main listę dyplomacji tak jak w web i widzi odkryte państwa z danymi silnika, z jedną wspólną kopią funkcji i tekstami z i18n.

Lista działa w prawdziwym `main.ts` i wygląda jak w web. Dwie sprawy wymagają uwagi:

1. **`npm run harness:i18n` jest czerwone, przed zmianą i po niej, z tymi samymi 7 wpisami.** Wszystkie dotyczą paneli zamontowanych przez D2-55, a poprawka jest w `tools/dom-harness/i18n-panels.mjs`, poza allowlistą. Tę bramkę uruchamia CI (`frontend-v2.yml:100`), więc po scaleniu D2-55 będzie tam czerwona, dopóki ktoś nie zmieni tego pliku.
2. **W zwykłej nowej grze lista będzie pusta** („Nie spotkałeś jeszcze obcej cywilizacji”). Silnik nie zapisuje odkrytych kontaktów (luka `kontaktyDyplomatyczne` z D3-28). Państwa widać tylko, gdy stan gry ma już kontakty, np. po wczytaniu zapisu, który je zawiera.

## ZMIANY/COMMIT

Commit kodu: `7f0f158d6e`; ten raport jest w następnym commicie gałęzi `claude-wip/d2-lista-dyplomacji`.

| Plik | Zmiana |
|---|---|
| `controller/diploListMount.ts` (nowy) | montaż przeniesionego panelu: odczyt, odświeżanie, celownik, wyjaśnienie zamiast audiencji |
| `controller/cameraFocusPanels.ts` | medalion dyplomacji obok armii z licznikiem wojen; obie listy wykluczają się i razem zamykają |
| `main.ts` | podłączenie: nowy widok, zdarzenia mapy, zmiana języka, nowa gra, wczytanie, koniec bitwy |
| `controller/diploList.ts` | powtórzenia usunięte; teksty z i18n; `diploListEntries` składa wpisy panelu |
| `locales/{pl,en}/ui-diplomacy.ftl` | klucze `dlist-*` |
| `diploList.fixture.mjs`, `main.diploList.test.mjs` (nowe) | trzy odpowiedzi prawdziwego silnika i 12 testów na prawdziwym `main.ts` |

Pliki w `ui/` są bez zmian. Panel ładuje się dopiero po katalogu z Rust, bo `ui/leaderPortraits.ts` czyta katalog już przy ładowaniu modułu; zwykły import zatrzymałby start gry.

## Kryteria końca

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-dyplomacja.md` |
| 2 | PRAWDA | tabela (c); test „jedna kopia…” szuka treści w `controller/` i `ui/`; wektory D3-28 zielone |
| 3 | PRAWDA | testy pl i en; po zmianie języka zmieniają się teksty i nazwy, a proporczyki i przewinięcie zostają |
| 4 | PRAWDA | medalion w miejscu z web, podpowiedź „Dyplomacja”, licznik wojen. Filtr „wojna”: BRAK ŹRÓDŁA, bo karta wydarzenia i chip, które go otwierają, nie są w porcie zamontowane |
| 5 | PRAWDA | respekt, kultura, epoka, rekruci i karta „Twoje państwo” są pominięte; test szuka też słów niedozwolonych dla gracza |
| 6 | PRAWDA | klik wiersza pokazuje „… audiencja nie jest jeszcze dostępna w tej wersji gry.” i nie wysyła komendy; celownik działa dla odkrytej stolicy |
| 7 | PRAWDA | 11 sposobów zamknięcia w jednym teście, osobno armia, nowa gra, wczytanie i spóźniona odpowiedź |
| 8 | PRAWDA | jeden `get_diplo_list` po serii zdarzeń i po końcu tury; przewinięcie i fokus zostają |
| 9 | FAŁSZ w jednym punkcie | testy, zrzuty i pozostałe bramki są w porządku; `harness:i18n` jest czerwone od bazy |

## Zachowanie wzięte z web

- Koniec tury klawiszem N zostawia listę otwartą, bo `advanceSeat` jej nie zamyka (`main.ts:43815`). Lista armii w porcie nadal się wtedy zamyka, jak przed tym tematem.
- Celownik zamyka listę, także gdy stolicy nie ma na mapie (`main.ts:35121`).
- Spacja i wybór armii zamykają listę (`main.ts:7241`).

Celowe różnice, wynikające z dispatchu: brak audiencji oraz komunikat przy nieodkrytej stolicy. Web przesuwa kamerę także do stolicy ukrytej w mgle.

## TESTY

| Bramka | PRZED | PO |
|---|---|---|
| `node --test` (wszystkie) | 668 ok, 0 błędów, 1 pominięty | 682 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit` | nie mierzone | ok |
| `npm run check` | nie mierzone | ok |
| `npm run harness:i18n` | CZERWONE, 7 wpisów | CZERWONE, te same 7 wpisów |
| `git diff --check` | nie mierzone | ok |
| `tools/bramki-przed-push.mjs --base 3e39822e6d` | nie mierzone | kod 0 (tylko szybkie bramki; długie i CI nie uruchomione) |

- **Mutacje:** 25, wszystkie czerwone. Mutacja „spóźniona odpowiedź innej sesji” najpierw przeszła; po dopisaniu sprawdzenia w teście jest czerwona.
- **Próbne scalenie** z `claude-wip/d2-remis` (`git merge-tree`): bez konfliktów.
- **Fixture:** `gen-lista-dyplomacji.rs` uruchomiony na silniku z worktree. Kontakty, relacje, traktaty, miasta i jednostki są dopisane do stanu nowej gry; odpowiedź `GetDiploList` liczy silnik. Kod Rust w repo jest bez zmian.
- Generator był osobnym programem poza repo: `Cargo.toml` z zależnościami `civ-engine` i `civ-view-model` (ścieżki do worktree), `serde`, `serde_json`, `tracing`.

### Zmienione wcześniejsze oczekiwania

Licznik wojen na medalionie wymaga odczytu listy po każdym nowym stanie, więc pełne listy komend mają jeden wpis `get_diplo_list` więcej. Porównania nadal są dokładne, żaden test nie został usunięty.

- `main.mapState`, `main.cityPanel`, `siegeEnd`: dodatkowy odczyt na liście komend.
- `main.cameraFocus`: widoczne są dwa medaliony zamiast jednego.
- `mapWindowKeys`, `cityPick`, `cityAttack`: tylko atrapa silnika zna nową komendę.
- `diploList.test.mjs`: moduły są teraz pakowane, bo teksty są w `locales/`. Wektory są te same; wiersze relacji sprawdza panel w DOM zamiast usuniętej `formatRelationRow`.

### Zrzuty z Chromium (obejrzane)

`web-obok-portu-1280.png`, `web-obok-portu-1920.png`: web z pinu po lewej, port po prawej, te same dane silnika.
Pozycje, rozmiary i teksty 139 elementów są takie same w obu szerokościach; różni się tylko tekst podpowiedzi na dole listy (audiencja).
`audiencja-port.png` pokazuje komunikat po kliknięciu wiersza, `lista-port-en.png` wersję angielską.
Przez panel lekko prześwituje techniczna strona `main`; tło panelu jest półprzezroczyste także w web.

## Uwagi

- NIE_ZMIERZONO: natywne okna Tauri.
- Enter na celowniku działa jak klik wiersza, bo wiersz przejmuje klawisz. Tak samo jest w web (`ui/diploListHud.ts`).
- Kandydaci: odkrywanie kontaktów w silniku; wpisy D2-55 w `tools/dom-harness/i18n-panels.mjs`; audiencja.
- Dysk: `.target` usunięty; `node_modules` to symlink ignorowany przez git.

BLOKADY: brak dla tego tematu. Przed push całej bazy trzeba naprawić `harness:i18n` (skutek D2-55).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
