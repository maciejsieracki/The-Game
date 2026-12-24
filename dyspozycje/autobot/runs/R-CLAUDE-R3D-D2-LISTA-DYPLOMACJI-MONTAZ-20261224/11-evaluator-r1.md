# Raport Evaluatora, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224
GOAL: Gracz otwiera w main listę dyplomacji tak jak w web i widzi odkryte państwa z danymi silnika, z jedną wspólną kopią funkcji i tekstami z i18n.

Lista działa w prawdziwym `main.ts`, a raport Operatora zgadza się z moimi pomiarami. Znalazłem dwie małe wady w zakresie tematu, obie potwierdzone sondą w DOM. Pierwsza łamie kryterium 6, dlatego FAIL.

## Ustalenia do naprawy

1. `src-tauri/frontend-v2/src/controller/diploListMount.ts:69` (`focusCapital`): celownik szuka tylko miasta z `isCapital`. Web `capitalCityIdForOwner` (`gra/src/main.ts:34999-35003`) bez wyznaczonej stolicy bierze najstarsze miasto właściciela. Silnik robi tak samo (`rust-port/engine/src/domain/city_view.rs:300`, najmniejsze `CityId`).
   Sonda: Grecy z miastami Ateny (odkryte) i Efez, oba `isCapital: false`. Port pokazuje „Brak stolicy na mapie — to państwo nie ma jeszcze miasta-stolicy.” i nie rusza kamery. Web leci do Aten. Miasta bez flagi tworzy `ai_turn_exec.rs:600`.
   Poprawka: brak miasta z flagą → miasto właściciela o najmniejszym `id`; „Brak stolicy” tylko bez żadnego miasta. Dodać test i poprawić wiersz o położeniu stolicy w `tabela-dyplomacja.md`.
2. `src-tauri/frontend-v2/src/controller/diploListMount.ts:93-107` (`adapt`): po angielsku traktaty mają złe ikony. `treatyChipIconId` (`ui/diploUiSkin.ts:129`) dobiera ikonę po polskich słowach, więc „Military alliance” i „Trade treaty” dostają ikonę paktu zamiast sojuszu i handlu.
   Sonda: po zmianie pl → en zmienia się zawartość ikony tych chipów. Z kodu wynika to samo dla wasalizacji i przemarszu. Proporczyki mają już obejście tego samego problemu, chipy nie; test „emblems” sprawdza tylko proporczyki.
   Poprawka: ikona chipu z rodzaju traktatu albo z polskiej etykiety, niezależnie od języka. `ui/diploUiSkin.ts` jest poza allowlistą, więc poprawka w module montażu. Test: ikony chipów takie same po pl → en.

## Kryteria końca

| Nr | Wynik | Pomiar |
|---|---|---|
| 1 | PRAWDA | tabela (a), (b), (c) jest; sprawdzone drogi zgadzają się z pinem |
| 2 | PRAWDA | szukanie po nazwach i treści w całym `src/`: jedna kopia każdej funkcji; wektory D3-28 zielone |
| 3 | PRAWDA | teksty z `locales/`, polskie zgodne z web; zmiana języka zmienia teksty (ikony: ustalenie 2) |
| 4 | PRAWDA | medalion w miejscu z web, podpowiedź „Dyplomacja”, licznik wojen; filtr „wojna” to BRAK ŹRÓDŁA, bo nic go w porcie nie wywołuje |
| 5 | PRAWDA | pola z luką pominięte; brak słów technicznych |
| 6 | FAŁSZ | klik wiersza poprawny, bez komendy; celownik różni się od web (ustalenie 1) |
| 7 | PRAWDA | 11 sposobów zamknięcia, nowa gra, wczytanie; własna sonda: po spóźnionej odpowiedzi starej gry nowa gra ma swoje dane, przy wczytaniu i przy nowej grze |
| 8 | PRAWDA | jeden odczyt po serii zdarzeń i po końcu tury; przewinięcie i fokus zostają |
| 9 | FAŁSZ w jednym punkcie | fixture i testy w porządku, zrzuty 1280 i angielski obejrzane; `harness:i18n` czerwone już na bazie |

## ZMIANY/COMMIT

Oceniany commit: `1259c352b343fbc408e8549f8bf28053a9a8c819` (kod: `7f0f158d6e`), baza `3e39822e6d`. 25 plików, wszystkie w allowliście. Kodu nie zmieniałem i nic nie zatwierdzałem.

## TESTY

Własny świeży worktree:

| Bramka | Wynik |
|---|---|
| `node --test` (wszystkie) | 682 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit` | ok |
| `npm run check` | ok |
| `npm run harness:i18n` | CZERWONE, 7 wpisów; na bazie te same 7 |
| `git diff --check` | ok |
| `tools/bramki-przed-push.mjs --base 3e39822e6d` | szybkie zielone; długie i CI nie uruchomione |
| `git merge-tree` z `claude-wip/d2-remis` | bez konfliktów |

- **Fixture:** generator uruchomiony na silniku z ocenianego commita; wynik identyczny z `DIPLO_STEPS`.
- **Mutacje:** 8 własnych, 6 czerwonych. Dwie przeszły:
  - usunięte `deps.diploList.close()` w `selectUnit`: bez skutku, bo wybór z listy armii i tak wyklucza otwartą listę dyplomacji;
  - usunięte `response.sessionGeneration !== generation` (`diploListMount.ts:130`): drugie porównanie w tej linii łapie sprawdzany przypadek. Test nie obejmuje odpowiedzi nowej sesji, która przyszła przed zmianą widoku. Kod jest poprawny, to nie jest wada.
- **Wcześniejsze testy:** żaden nie usunięty. Zmiany oczekiwań wynikają z dodatkowego odczytu `get_diplo_list`; porównania nadal są dokładne.
- **Porządek:** `.target` usunięty po uruchomieniu generatora.

## Uwagi poza zakresem naprawy

- `harness:i18n` wymaga zmiany `tools/dom-harness/i18n-panels.mjs` (skutek D2-55, poza allowlistą). Obrona tego nie naprawi; orkiestrator musi to załatwić przed push.
- W zwykłej nowej grze lista jest pusta, bo silnik nie zapisuje kontaktów (`GAP_KONTAKTY`). Kandydat do działu silnika.
- NIE_ZMIERZONO: natywne okna Tauri. Zrzutów nie generowałem ponownie; `web-obok-portu-1920.png` i `audiencja-port.png` nie otwierałem.

BLOKADY: brak dla Obrony. Przed push: czerwone `harness:i18n` z bazy.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2)
DEPLOY/PUSH: NIE WYKONANO
