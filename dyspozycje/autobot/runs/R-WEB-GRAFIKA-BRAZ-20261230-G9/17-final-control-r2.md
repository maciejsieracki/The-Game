# Final Control, runda 2 — R-WEB-GRAFIKA-BRAZ-20261230-G9

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9
GOAL: modele Galery i Wieży oblężniczej w jakości co najmniej 5-6/10, w klockowym stylu F1041.
ZMIANY/COMMIT: stan oceniany `e5b069e44536c531652a6a2fd76eebcaa7f83624` (gałąź `claude-wip/braz-G9`); baza `a7150ee5e` (merge-base zgodny). Final Control nie zmieniał kodu i nie commitował.
BLOKADY: regresja testu modeli `zelazo-katapulta-real-render-test.cjs` (H8).
RUNDY: 2/10
NASTĘPNY KROK: runda 3 tego samego ID (Operator/Obrona naprawia ustalenia 1 i 2), potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

Modele spełniają GOAL, kolor gracza działa, pozostałe 73 jednostki są bez zmian, a `tsc` przechodzi. Jeden istniejący test modeli, zielony na bazie w H8, jest po tej zmianie czerwony. Kryterium „tsc i testy zielone” nie jest spełnione.

## Zarzuty i odpowiedzi

Brak zarzutów i odpowiedzi w tej rundzie. Nie ma czego rozstrzygać numerami. Poniższe ustalenia pochodzą z własnej weryfikacji.

## Kryteria końca

Pomiary na świeżym worktree stanu `e5b069e44` i osobnym worktree bazy `a7150ee5e`. Zależności zainstalowane przez `npm ci` w scratchpadzie.

| # | Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| 1 | GOAL: jakość >= 5-6/10, styl klockowy F1041 | własny render w Chromium (6 widoków przed i po, zbliżenia, poza `atak`): załoga, wiosła, taran, oko, żagiel; wieża z kołami, pomostem, drabiną i załogą; wyraźnie lepsze niż stare żetony | spełnione (ocena wzrokowa; ostateczna należy do właściciela) |
| 2 | Obie jednostki mają nowy model przez routing w `units.ts` | własny bundel esbuild `buildUnitModel` dla wszystkich wierszy `units.json`: zmieniły się dokładnie Galera i Wieża oblężnicza | spełnione |
| 3 | Własny wygląd właściwy dla jednostki, bez zmiany pozostałych | md5 geometrii, kolorów i materiałów, baza kontra stan: 73/75 identyczne; obie jednostki mają `Kultura: null` i nie dzielą modelu | spełnione |
| 4 | Bardzo szczegółowy opis każdej jednostki | `opisy-jednostek.md` (80 linii, obie jednostki) | spełnione; kolejność „przed kodem” niemierzalna (patrz niżej) |
| 5 | Zrzut przed/po w przeglądarce, obraz w katalogu runu | `zrzuty/galera-przed-po.png` (608815 B), `zrzuty/wieza-obleznicza-przed-po.png` (449108 B); obejrzane, zgodne z własnym renderem | spełnione |
| 6 | Kolor gracza działa | render w 6 kolorach; liczba trójkątów w kolorze gracza stała (Galera 3476/32760, wieża 1244/24702), materiał gracza zmienia się z kolorem | spełnione |
| 7 | Draw calle i trójkąty zmierzone przed/po, bez rażącego wzrostu | `renderer.info`: Galera 63 -> 4 draw calle, 740 -> 32760 trójkątów; wieża 46 -> 4, 656 -> 24702 | spełnione (uwaga A) |
| 8 | `tsc` zielony | `npx tsc --noEmit -p .` w `gra/`: exit 0, brak wyjścia | spełnione |
| 9 | Istniejące testy modeli zielone | `zelazo-katapulta-real-render-test.cjs`: baza 20 pass / 2 fail (H13, M2), stan 19 pass / 3 fail (H8, H13, M2); wynik stanu powtórzony dwa razy | **NIESPEŁNIONE** (ustalenia 1 i 2) |
| 10 | Zakres = allowlista | `git diff --stat a7150ee5e HEAD`: pliki modeli i routing w `gra/src/render`, nowe `braz-g9-*.ts`, `gra/tools/braz-g9-modele-test.cjs`, katalog runu; `git diff --check` czysty | spełnione |
| 11 | Bez deployu i merge | `git branch -a --contains e5b069e44`: tylko `claude-wip/braz-G9` | spełnione |

Niemierzalne z samego repo:
- „Opis przed kodem”: plik opisów wszedł w tym samym commicie co kod (`9b59970ad`).
- Zakaz `npm run build`/`npm run dev` w `gra/` i zakaz `git add -A`: nie zostawiają śladu w historii; w diffie nie ma artefaktów budowania.
- Model Sonnet, effort high: repo tego nie dowodzi.

## Testy

- `tsc --noEmit`: exit 0.
- PASS na stanie: `braz-g9-modele`, `memory-unit-static-merge` (9/0), `unit-renderer-overlay-sync` (17/0), `unit-owner-emblem-ring-civ-color` (15/0), `battle-side-colors-3d`, `memory-static-material-pool-pixel` (7/0), `memory-static-model-pool-pixel` (6/0), `memory-static-geometry-pool --gra .` (18/0), `unit-info-card-contract` (23/0), `unit-deferred-reveal-dim` (19/0), `commander-star-emblem` (12/0), `general-hex-ring-outline` (28/0), `battle-commander-star` (17/0), `battle-attack-dir-per-selection`, `battle-cap-500`, `battle-initial-placement-runtime`, `siege-tower-breach-everywhere` (47/0), `battle-siege-machines-walls`, `siege-engines-built-during-siege` (33/0), `siege-storm-needs-machines` (18/0), `naval-water-access-gate` (40/0), `unit-recruit-nazwa`.
- `unit-card-3d-preview-coverage` i `unit-info-card-entitycard-migration`: w repo padają tak samo na bazie i na stanie (brak loadera `.webp` w teście). Kopie z dodanym loaderem: 18/0 i 26/0 na obu.
- `map-models-scale-2x`: czerwony przed zmianą i po niej (baza 149 PASS / 136 FAIL, stan 150 / 135); jedyna różnica to jedna asercja czasu klatki.
- `hotseat-etap6e-render-noop`: NIE_ZMIERZONO. Przerwany przeze mnie z powodu czasu trwania; dotyczy `main.ts`, nie modeli.
- `zelazo-katapulta-real-render`: patrz kryterium 9.

## Ustalenia do naprawy

1. `gra/src/render/braz-g9-wieza.ts:316` — nowa wieża psuje H8 w `gra/tools/zelazo-katapulta-real-render-test.cjs:562`.
   - H8 wymaga, by Katapulta z kamery gry nie była niższa od najniższej machiny rodziny.
   - Na bazie wieża ma 217 px, Katapulta 228 px (PASS). Po zmianie wieża ma 232 px (FAIL).
   - Oczekiwana poprawka: wysokość ekranowa wieży <= 228 px, bez obniżania progu H8.
   - Sonda na jednorazowej kopii (cofnięta): `multiplyScalar(0.91)` daje 226 px, H8 PASS, `braz-g9-modele-test` WSZYSTKO PASS, wysokość 0,740 HEX_R.
   - Przy zmianie skali poprawić liczby 0,93 i 0,756 w `opisy-jednostek.md`.
2. `gra/tools/zelazo-katapulta-real-render-test.cjs:624-626` — warunek H13 `r.mesh > 40` jest dla wieży nieaktualny (nowy model ma 4 meshe).
   - Oczekiwana poprawka: zaktualizować warunek tylko dla wieży, zachowując sprawdzenie, że nie przechwycił jej dispatch Katapulty.
   - H13 był czerwony już na bazie z powodu Tarana (13 meshy). Ta część jest sprzed tematu i poza zakresem. Po poprawce ma zostać wyłącznie ona, opisana jawnie w raporcie.

## Uwagi bez wymogu poprawki

- A. Trójkąty wzrosły 44 razy (Galera) i 38 razy (wieża). Mieszczą się w przedziale jednostek epoki kamienia z F1041 (ok. 24,6-38,8 tys.), przy mniejszej liczbie draw calli.
- B. Galera ma teraz dziób na +Z, a łódź zaokrętowanych (`attachEmbarkBoat`) nadal na -Z. Na mapie te dwa żetony patrzą w przeciwne strony. Łódź nie należy do tego tematu.
- C. `zelazo-katapulta-real-render-test.cjs` nie zawiera w nazwie żadnej z jednostek G9, a mimo to mierzy wieżę. Warto go mieć w bramce tematów dotykających machin.

## Sprzątanie

Worktree Final Control (stan i baza), zależności i katalogi tymczasowe własnych testów usunięte. Plik `15-evaluator-r2.md` w worktree tematu pozostał nietknięty i nieprzeczytany.
