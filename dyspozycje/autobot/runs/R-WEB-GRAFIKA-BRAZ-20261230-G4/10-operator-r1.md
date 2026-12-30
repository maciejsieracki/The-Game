# R-WEB-GRAFIKA-BRAZ-20261230-G4 — raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G4
GOAL: modele Rydwanu egipskiego, sumeryjskiego, mykeńskiego i Shang mają jakość co najmniej 5–6/10 w stylu klockowym jak F1041; naprawione stanie rydwanu mykeńskiego tyłem do wroga w bitwie, z kontrolą pozostałych rydwanów i jednostek konnych. Ocena jakości należy do właściciela.

## ZMIANY/COMMIT

Commit kodu i artefaktów: `722cb1fb3ded605fca3b9bbc31c8b18bfa179f96` (baza `008d769a50522d76171ea96783454eb6f8b326da`, gałąź `claude-wip/braz-G4`). Raport jest osobnym commitem na tym samym branchu.

Uwaga o zakresie: polecenie zadania mówi „NIE zmieniasz gra/”, a dispatch wymaga zmian w `gra/src/render` i dopuszcza testy w `gra/tools`. Zastosowałem allowlistę dispatchu.

### Modele (opisy przed kodem: `opisy-jednostek.md`)

| Jednostka | Plik | Co ją odróżnia |
|---|---|---|
| Rydwan egipski | `gra/src/render/braz-rydwan-egipski.ts` | 2 koła po 6 szprych, lekka skrzynia z łukowym przodem, 2 konie z piórami, woźnica i łucznik w nemes |
| Rydwan sumeryjski | `gra/src/render/braz-rydwan-sumeryjski.ts` | 4 pełne koła, wysoki spiczasty przód, kołczan oszczepów, 4 onagry w rzędzie, 2 ludzi w miedzianych hełmach |
| Rydwan mykeński | `gra/src/render/braz-rydwan-mykenski.ts` | koła o 4 szprychach, półkoliste skrzydła z tyłu, hełmy z kłów dzika, pancerz z Dendry, tarcza ósemkowa, włócznia |
| Rydwan Shang | `gra/src/render/braz-rydwan-shang.ts` | koła o 18 szprychach, lakowa skrzynia z balustradą, brązowe maski koni, załoga 3 ludzi, halabarda ge, łuk |

- Części wspólne: `gra/src/render/braz-rydwany-g4-wspolne.ts`, na warsztacie G3 (`kamien-ksztalty-g3.ts`).
- Routing: `gra/src/render/units.ts` (nazwy PL i EN). Usunięte martwe po zmianie prywatne funkcje `buildSumerianChariot` i `buildEgyptianChariot`.
- Rydwan celtycki, generyk `rydwan`, Rydwan (woły), konny i Kapadokijski zachowują swoje bryły.

### Błąd „stoi tyłem do wroga”

- **Przyczyna:** starsze buildery projektowały model przodem do −Z i obracały o 180° korzeń grupy (`rotation.y = Math.PI`). `battleScene.ts` nadpisuje `group.rotation.y` kursem (`dirYaw`), więc obrót ginął.
- **Poprawka:** `buildUnitModel` przenosi obrót korzenia na dzieci (`wypalYawKorzenia` w `units.ts`). `battleScene.ts` bez zmian.
- **Zakres (75 jednostek z `units.json`, `pomiary/orientacja.json`):** obrót korzenia miało 6 jednostek PRZED, 0 PO. Były to: Rydwan egipski, sumeryjski, mykeński, Shang, celtycki oraz Jeździec chiński.
- **Sprawdzone jako poprawne już przed zmianą:** Rydwan (woły), Rydwan konny, Rydwan Kapadokijski.
- **SPROSTOWANIE (Obrona r1):** wcześniejsza wersja tego raportu zaliczała tu też Konnicę, Konnicę lancową i łuczniczą asyryjską oraz Jeźdźca z oszczepami. To było błędne: w `BattleScene` stały około 58° od kierunku na wroga (wewnętrzny pivot 3/4). Arkusz `konne-orientacja-bitwa.png` nie pochodził z widoku bitwy i został usunięty. Poprawka i dowód z `BattleScene`: `12-obrona-r1.md`, `zrzuty/bitwa-konne-*.png`.
- **Zrzuty z prawdziwego `BattleScene` (faza rozstawiania), obie strony:** `zrzuty/bitwa-przed-atk.png`, `bitwa-przed-def.png`, `bitwa-po-atk.png`, `bitwa-po-def.png`, `bitwa-*-obie.png`. PRZED rydwany po obu stronach stoją zaprzęgiem od wroga, PO — ku wrogowi. Na kadrach z bliska ukryte są plakietki numerów grup.

## TESTY

`tsc --noEmit`: PRZED EXIT 0, PO EXIT 0. `git diff --check`: czysto. `npm run build`/`dev` nie uruchamiane (istniejące testy z sekcją `vite build` budują do katalogu tymczasowego poza repo).

| Test | PRZED | PO |
|---|---|---|
| memory-unit-static-merge | 9/0 | 9/0 |
| memory-static-geometry-pool (`--gra`) | 18/0 | 18/0 |
| small-part-lod | 24/0 | 24/0 |
| unit-renderer-overlay-sync | 17/0 | 17/0 |
| commander-star-emblem | 12/0 | 12/0 |
| unit-info-card-contract | 23/0 | 23/0 |
| unit-info-card-entitycard-migration | EXIT 1 (brak loadera `.webp`) | EXIT 1, te same błędy |
| battle-side-colors-3d | OK | OK |
| general-hex-ring-outline | 28/0 | 28/0 |
| memory-static-material-pool-pixel | 7/0 | 7/0 |
| memory-static-model-pool-pixel | 6/0 | 6/0 |
| zelazo-celtowie-miecznik-rydwan | 81/1 | 81/1, ten sam (0e) |
| zelazo-konnica-asyryjska | 30/1 | 30/1, ten sam (0g) |
| zelazo-jezdziec-oszczepami | 55/2 | 55/2, te same (0i), (0j) |
| ambush-deploy-scene | 26/0 | 26/0 |
| battle-commander-star | 17/0 | 17/0 |
| battle-deploy-cavalry-flanks | PASS | PASS |
| battle-initial-placement-runtime | PASS | PASS |
| battle-natural-chariot-r5 | EXIT 0 | EXIT 0 |
| unit-deferred-reveal-dim | 19/0 | 19/0 |
| braz-rydwany-orientacja (nowy) | — | 11/0 |

Czerwone testy PO są tymi samymi, które były czerwone na bazie (dane `units.json` i loader w teście).

**Zmiana w istniejącym teście** `zelazo-celtowie-miecznik-rydwan-real-render-test.cjs`: H18–H21 i M20 zakładały, że mykeński i Shang to generyczna bryła z tarczą. Teraz celtycki porównywany jest z generykiem `rydwan`, H20 pilnuje własnych modeli mykeńskiego i Shang oraz niezmienionej bryły generyka, a M20 cofa mykeński na starą bryłę. Wszystkie 21 asercji zielone, każda czerwienieje pod swoją mutacją.

## Pomiary (Chromium, SwiftShader; `pomiary/stats.json`, `crowd.json`)

| Rydwan | Siatki po scaleniu PRZED → PO | Draw calle z bliska PRZED → PO | Trójkąty PRZED → PO |
|---|---|---|---|
| egipski | 17 → 4 | 17 → 4 | 1376 → 25002 |
| sumeryjski | 12 → 4 | 12 → 4 | 1304 → 33488 |
| mykeński | 15 → 4 | 15 → 4 | 1384 → 26672 |
| Shang | 15 → 4 | 15 → 4 | 1384 → 31760 |

| 200 rydwanów | Draw calle PRZED → PO | Trójkąty PRZED → PO | Mediana klatki SwiftShader |
|---|---|---|---|
| dystans 9 | 1826 → 522 | 171 tys. → 3,80 mln | 115 → 675 ms |
| dystans 20 | 2950 → 800 | 272 tys. → 5,85 mln | 123 → 683 ms |

Geometria na żeton: 0,08–0,09 MB → 0,84–1,16 MB. Budowa żetonu po pierwszym: ok. 1 ms → 7–10 ms.

## Kolor gracza

`zrzuty/kolory-gracza.png` (4 kolory). Kolor niosą derki zaprzęgu, płyciny skrzyni, proporzec i pióropusze (mykeński, Shang). W Shang pancerze i koła są czerwone z laki (element kulturowy), więc przy innym kolorze gracza identyfikacja opiera się na derkach, płycinach, proporcu i pióropuszach.

## BLOKADY

Brak.

## Uwagi

1. Sumeryjski (33,5 tys.) i Shang (31,8 tys.) są powyżej poziomu F1041 (19–29 tys.) i Rydwanu (woły) (30 tys.). Wynika to z liczby zwierząt, kół i załogi.
2. NIE_ZMIERZONO: czas klatki na prawdziwym GPU. SwiftShader pokazuje tylko koszt względny (ok. 5,5–6,5 raza więcej przy 200 rydwanach naraz).
3. NIE_ZMIERZONO: klatki z trwającej walki (zrzuty są z rozstawiania; kurs w marszu nadaje ten sam `dirYaw`).
4. NIE_ZMIERZONO: widok mapy w grze. Bryły w świecie są identyczne jak przed przeniesieniem obrotu; nakładki dokładane później do korzenia żetonu rydwanu nie są już obracane o 180°.
5. Poprawka orientacji obejmuje też Rydwan celtycki i Jeźdźca chińskiego (poza czwórką modeli, w zakresie „sprawdź pozostałe”).
6. Aplikacja Tauri nie była uruchamiana. Port Rust poza zakresem (dispatch: po akceptacji weba).

RUNDY: 1/10
NASTĘPNY KROK: Evaluator, potem Final Control; po nich ocena wyglądu przez właściciela na zrzutach (bez deployu i merge).
DEPLOY/PUSH: NIE WYKONANO
