# Raport Evaluatora — R-WEB-GRAFIKA-BRAZ-20261230-G7, runda 1

STATUS: PASS-WITH-NOTES (są wady w zakresie tematu dla Obrony, ustalenia 1–4)

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G7

GOAL: modele Piechoty hetyckiej, Wojownika fenickiego, Piechoty induskiej, Strażnika bram Harappy, Halabardnika Shang
i Hu Ben Wei mają jakość co najmniej 5–6/10, w stylu klockowym jak jednostki epoki Kamienia z F1041.

## ZMIANY/COMMIT

Oceniany commit `1093452db6d52a09237b7d99bbb8f2e572919319` (kod `926d08244`, baza `a7150ee5e`). Evaluator nie zmieniał kodu
i nie commitował; jedyny nowy plik to ten raport.

Zakres diffu (25 plików): `gra/src/render` (5 × `braz-g7-*.ts`, `braz-roblox-avatar.ts`, `units.ts` +7 linii) i katalog runu.
Mieści się w allowliście dispatchu. `git diff --check` czysty (bez PNG). `braz-roblox-avatar.ts` ma blob `f426f216c`,
identyczny jak w `origin/main` (`e420cfe82`) i `9442d7bb0`.

## TESTY (własny worktree na ocenianym commicie, `npm ci`)

| Kryterium | Wynik Evaluatora |
|---|---|
| `tsc --noEmit` | exit 0 |
| memory-unit-static-merge | 9 pass, 0 fail |
| memory-static-geometry-pool (`--gra`) | 18 OK, 0 FAIL |
| memory-static-material-pool-pixel | 7 OK, 0 FAIL |
| memory-static-model-pool-pixel | 6 OK, 0 FAIL |
| small-part-lod | 24 pass, 0 fail |
| unit-info-card-contract | 23 pass, 0 fail |
| entity-card-contract | 75 pass, 0 fail |
| unit-renderer-overlay-sync | 17 passed, 0 failed |
| battle-side-colors-3d | OK |
| battle-initial-placement-runtime | PASS |
| unit-card-3d-preview-coverage | exit 1 na bazie i po zmianie (brak loadera `.webp`); kopia tymczasowa z loaderem po zmianie: 18 pass, 0 fail |
| army-stack-limit | exit 1 na bazie i po zmianie (asercja F2) |
| wpiecie-dispatch-check | exit 1 na bazie i po zmianie (brak pliku wejściowego) |
| hotseat-etap6e-render-noop | NIE_ZMIERZONO (nie uruchamiałem) |

Harness z katalogu runu uruchomiony od zera (baza z `git archive a7150ee5e`):

- Draw calls i trójkąty: identyczne z raportem Operatora dla wszystkich sześciu (8–14 → 3 draw calle; 384–544 → 23 108–35 762
  trójkątów z bliska, 7 720–13 742 z daleka). Punkt odniesienia kamienny Wojownik: 2 meshe, 28 870 / 9 948 (zgadza się).
- Tłum 198 żetonów: draw calle 1506 → 416 i 2211 → 594, trójkąty 60 306 → 1 466 790 i 87 186 → 2 077 119 (zgodne).
  Mediana klatki na tej maszynie (SwiftShader): 157 → 482 ms i 82 → 495 ms. Na GPU: NIE_ZMIERZONO.
- Kolor gracza: liczby pikseli zgodne z raportem; na planszy 4 kolorów widoczny na wszystkich sześciu.
- Routing: 150 nazw, zmienionych 12 (sześć jednostek w PL i EN). Pozostałe bez zmian.
- Zrzuty przed/po: wygenerowane i obejrzane. Wyraźny skok jakości, styl zgodny z F1041.
- Wysokość modeli (max Y 0,775–0,864) mieści się w zakresie już istniejących jednostek (do 0,914); tabliczka ma `depthTest: false`.
- `git merge-tree` z `claude-wip/braz-G1`–`G6`, `G8`, `T1` i `origin/main` `e420cfe82`: bez konfliktów.
- Widoku w pełnej grze (mapa, bitwa, karta w UI) nie oglądałem: NIE_ZMIERZONO.

## Ustalenia do naprawy

1. `gra/src/render/braz-g7-indus.ts:222` i `:240` — rama tarczy Strażnika bram nie leży na płycie. `tube` prowadzi zamkniętą
   krzywą Catmull-Rom przez 9 rzadkich narożników, więc rama odchodzi od płyty o 0,081 j.m. u dołu (min y −0,641 wobec −0,56)
   i 0,066 z boków (|x| 0,356 wobec 0,29), przy promieniu rurki 0,034. Między ramą a cegłami widać trawę i niebo (widok
   z przodu, także na commitowanym zrzucie). Tarcza to główny znak tej jednostki.
   Oczekiwane: rama przylega do obrysu płyty (zagęścić punkty na każdej krawędzi albo osobne proste odcinki), bez prześwitu.
2. `gra/src/render/braz-g7-lewant.ts:78`, `:88`, `:205`, `:225` i `braz-g7-indus.ts:203`, `:214` — skóra przebija przez
   rękawy na barkach Hetyty, Fenicjanina i Strażnika: poszarpane pomarańczowe łaty, dobrze widoczne z kamery gry (52°),
   szczególnie na białych rękawach. Przyczyna: w `braz-roblox-avatar.ts:92` bryła ramienia kończy się na y = −0,085,
   a czapa rękawa `:95` na y = −0,07.
   Oczekiwane: nakrycie barku w plikach `braz-g7-*` (np. pomocnik w `braz-g7-wspolne.ts`). Nie zmieniać
   `braz-roblox-avatar.ts`, bo to wspólny plik identyczny z `origin/main` (zmieniłby jednostki G1).
3. `gra/src/render/braz-g7-indus.ts:125`–`132` — włosy Piechoty induskiej to płaski prostopadłościan 0,588 × 0,17 × 0,54.
   Z kamery gry czyta się jak wysoka czarna czapka futrzana i zasłania większą część twarzy (Operator sam to zgłosił).
   Oczekiwane: niższa, zaokrąglona czupryna zaczesana do węzła; twarz czytelna w widoku 52°.
4. `gra/src/render/braz-g7-indus.ts:253`–`257`, `:134`–`137` i `braz-g7-lewant.ts:252`–`257`, `:269`–`271` — profil boczny
   głów (Strażnik, Fenicjanin, w mniejszym stopniu Indus) jest zepsuty: czarny prostokątny blok włosów, pod nim 3–4 osobne
   czarne kule z prześwitującą skórą i cienki czarny pasek od ucha do brody, który wygląda jak pasek hełmu. Widoczne w
   widokach bocznych i w podglądzie z boku.
   Oczekiwane: ciągła masa włosów i brody (nakładające się loki, szerszy policzek brody), bez wiszących kul i paska.
   Pasek żuchwy Strażnika z `head(beard: 'short')` przykryć elementem w pliku G7.

## Uwagi bez wymogu poprawki (dla FC i właściciela)

- Trójkątów jest kilkadziesiąt razy więcej niż w starych modelach (poziom F1041), a programowa klatka tłumu 3–6 razy wolniejsza.
  Draw calli jest mniej. Czy to „rażący wzrost”, rozstrzyga porównanie z F1041: koszt jest tego samego rzędu.
- Wojownik fenicki zmienił broń z włóczni na miecz (zgodne z `Typ: Swordsman` w `units.json`); właściciel powinien to zobaczyć.
- Stare buildery tych sześciu nazw są teraz nieosiągalne; porządki po scaleniu grup brązu.
- Treść etapu mówi „NIE zmieniasz gra/”, dispatch tematu jawnie dopuszcza `gra/src/render`. Oceniłem wg dispatchu.

## BLOKADY

Brak.

## RUNDY

1/10

## NASTĘPNY KROK

Obrona (ustalenia 1–4), potem Final Control i ocena właściciela na zrzutach.

## DEPLOY/PUSH: NIE WYKONANO
