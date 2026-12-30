STATUS: PASS-WITH-NOTES
DOMAIN: GAME (web, grafika jednostek epoki brązu)
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G6
GOAL: Włócznik sumeryjski, Gwardia Królewska Sumeru, Łucznik akadyjski, Łucznik asyryjski, Gwardia Ishtar i Wojownik babiloński mają jakość co najmniej 5-6/10, w klockowym stylu jednostek epoki kamienia z F1041, z działającym kolorem gracza.

Ocena: kryteria mierzalne są spełnione i potwierdzone samodzielnie. Zostały dwie realne wady wizualne w zakresie tematu (ustalenia 1 i 2), do naprawy przez Obronę. Ocena 5-6/10 należy do właściciela.

## ZMIANY/COMMIT (oceniany: 146c79b14e8d51c6dd8e1211c5ea47fa940742c6, baza a7150ee5e)

- Przeczytałem diff kodu: 4 nowe pliki `gra/src/render/braz-*.ts`, routing w `units.ts`, usunięte stare modele w 3 plikach `jednostki-*.ts`, jeden punkt odniesienia w `gra/tools/zelazo-falanga-real-render-test.cjs`, katalog runu. Zakres mieści się w allowliście dispatchu. Logika gry, `WERSJE.md` i pliki epoki kamienia: bez zmian.
- Evaluator nie zmienił kodu i nie commitował. Jedyny nowy plik to ten raport.

## TESTY (własny świeży worktree, `npm ci` w `gra/`, bez `npm run build`/`dev`)

- `tsc --noEmit -p tsconfig.json`: EXIT=0.
- Własna przebudowa harnessu (ścieżki przestawione na mój worktree, baza z `git archive a7150ee5e`):
  - `units.json`: 75 jednostek, zmienionych dokładnie 6, tych z dispatchu.
  - Meshe i draw calle: 31-42 i 9-13 przed, 3 i 3 po (kamień: 2).
  - Trójkąty blisko/daleko: 18366/7074, 26652/10153, 21116/7671, 24616/10657, 31508/11748, 26532/8941. Przed: 416-524. Zgodne z raportem Operatora.
  - Tłum 200 żetonów: d=9 1509 -> 468 draw calli, d=20 2036 -> 600; trójkąty 1,47 mln i 1,87 mln (kamień 1,28 i 1,60 mln). Zgodne. Wydajność na GPU: NIE_ZMIERZONO.
  - Pierwsza budowa typu (CPU, maszyna pod obciążeniem): 112-249 ms (kamień 46-128 ms). Dane wierzchołków 0,67-1,44 MB.
- Kolor gracza: 4 kolory, własne zrzuty, działa u wszystkich 6.
- Zrzuty przed/po wygenerowałem sam i obejrzałem (6 rzutów na jednostkę, kamera gry, zestawienie z kamieniem).
- Testy zielone: battle-commander-star 17/0, battle-side-colors-3d OK, commander-star-emblem 12/0, et-turn-lbl-kontrast 17/0, general-hex-ring-outline 28/0, improvement-build-highlight-lifecycle 39/0, memory-static-material-pool-pixel 7/0, memory-static-model-pool-pixel 6/0, memory-unit-static-merge 9/0, small-part-lod 24/0, unit-deferred-reveal-dim 19/0, unit-info-card-contract 23/0, unit-renderer-overlay-sync 17/0, entity-card-contract EXIT=0, tech-unlock-units 119/0, zelazo-falanga 50/0, zelazo-mezopotamia 72/0, zelazo-super-rzym-grecja 92/0.
- Czerwone także na bazie (porównane na bazie): 8 testów zelazo (celtowie x2, germanie, jezdziec-oszczepami, katapulta, konnica-asyryjska, slowianie-zulusi, srodziemnomorze) z identycznymi liniami FAIL; wpiecie-dispatch-check, unit-card-3d-preview-coverage i unit-info-card-entitycard-migration (EXIT=1 na bazie i po; dwa ostatnie: brak loadera `.webp`). Dwóch ostatnich raport Operatora nie wymienia.
- NIE_ZMIERZONO: map-models-scale-2x, hotseat-etap6e-render-noop. memory-static-geometry-pool wymaga argumentu `--gra` i nie był uruchomiony w tej formie (EXIT=2).

## Ustalenia do naprawy

1. `gra/src/render/braz-mez-avatar.ts:233-236` (bokobrody) i `:255-271` (`napeHair`): bok głowy jest wadliwy. Widać oderwaną czarną belkę bokobroda, pod nią i za nią gołą skórę, a włosy z tyłu tworzą poszarpaną wielokątną plamę. Przyczyna: bryła włosów (połowa szerokości 0,2925, promień 0,158) wystaje ponad głowę (0,285, promień 0,165) tylko o 0,0075, więc powierzchnie przecinają się, a zaokrąglenia odsłaniają skórę. Najgorzej u Wojownika babilońskiego, widać też u Gwardii Ishtar i Łucznika akadyjskiego, w rzutach bocznych i 3/4. Dodatkowo węzeł włosów u Babilończyka i Akadyjczyka wygląda z boku jak osobna czarna kula.
   Oczekiwane: ciągłe włosy od skroni przez bokobrody do karku, bez poszarpanej krawędzi i prześwitu skóry; węzeł bliżej głowy. Zrzuty przed/po z yaw 90, -100 i 130.
2. `gra/src/render/braz-sumer-jednostki.ts:222` (włócznia Gwardii Sumeru) i `gra/src/render/braz-babilon-jednostki.ts:223-236` (khopesz): broń wychodzi poza kadr miniatury 3D w kartach jednostek i panelu miasta (`ui/unitMiniPreview.ts`, `placeCamera`). Zmierzone skrajne NDC y: Gwardia 1,048 (przed 0,957), Babilończyk 1,01 (przed 0,926). Grot włóczni jest ucięty.
   Oczekiwane: maksymalne NDC y najwyżej 0,99 dla obu, poprawką w modelu (np. krótsze drzewce ponad dłonią, khopesz nieco niżej). `unitMiniPreview.ts` bez zmian, bo jest poza allowlistą.

## Uwagi bez wymogu naprawy

- Gwardia Ishtar: czerwone pasma kity (`braz-babilon-jednostki.ts:161-163`) sięgają z = -0,49, z boku czytają się jak luźne przewody. Ocena estetyczna.
- Gwardia Ishtar: niebieski kolor gracza na lazurytowym polu ma najsłabszy kontrast. Działa, Operator to zgłosił.
- U obu łuczników łuk i dłoń zasłaniają część twarzy w 3/4 (zgłoszone przez Operatora).
- Trójkąty 40-70 razy więcej niż przed; poziom jak w przyjętej epoce kamienia. Kryterium "bez rażącego wzrostu" właściciel powinien ocenić świadomie.
- Broń sięga 0,78-0,79 j., a paski w bitwie są kotwiczone na `HPBAR_Y = 0.72` (`battleScene.ts:1065`). Nakładania w scenie bitwy nie mierzyłem.
- Nagłówki map funkcji w `jednostki-p3-dystans.ts`, `jednostki-p57-wlocznie-machiny.ts` i `jednostki-p8a-bliskiwschod.ts` nadal wymieniają usunięte buildery (jest dopisek o przeniesieniu).

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Final Control; wygląd ocenia właściciel. Bez merge i deployu.
DEPLOY/PUSH: NIE WYKONANO
