# Evaluator, runda 1: R-WEB-GRAFIKA-BRAZ-20261230-G5

STATUS: PASS-WITH-NOTES (z ustaleniami do naprawy przez Obronę, defenseNeeded=true)
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G5
GOAL: sześć jednostek epoki brązu (mykeński, Sherden, khopesh, Medżaj, tyrreński, szekelesz) ma modele o jakości co najmniej 5–6/10 w stylu klockowym jak F1041.

## ZMIANY/COMMIT

Oceniany commit `3cb7a7c106f78d15b0383838f8acd49264a0848c`, baza `80969a463` (dispatch; jest przodkiem). Ocena we własnym worktree (usunięty po pracy). Kodu nie zmieniałem i nie commitowałem.

Zakres diffu jest zgodny z allowlistą: 4 nowe pliki `gra/src/render/braz-g5-*.ts`, `units.ts`, `jednostki-p4-melee.ts`, nowy test `gra/tools/braz-g5-modele-test.cjs` i katalog runu. Innych plików nie ma.

- `buildShangHalberdier` przed i po ma identyczne MD5 ciała funkcji (`1249302f…`).
- Routing: porównanie przed/po po wszystkich nazwach PL i EN z `units.json` daje zmiany tylko w 12 nazwach sześciu jednostek oraz w „Iron Khopesh Warrior” (patrz uwagi).
- Dispatch nie ma dopisków rund.

## TESTY (moje pomiary)

| Sprawdzenie | Wynik | Zgodność z raportem Operatora |
|---|---|---|
| `tsc --noEmit` | EXIT 0 | zgodne |
| `braz-g5-modele-test.cjs` | 74/0 | zgodne |
| paczka testów bez `hotseat` (30 plików) | te same wyniki PASS/FAIL | zgodne; `memory-static-geometry-pool` wymaga `--gra <katalog>` i z nim daje 18 OK / 0 FAIL |
| 8 czerwonych `zelazo-*-real-render` | linie FAIL identyczne na bazie i na HEAD | zgodne (czerwone już na bazie) |
| `map-models-scale-2x` | baza 150/135, HEAD 149/136; różnica tylko w asercji „czas klatki” (zależna od czasu) | zgodne |
| `unit-card-3d-preview-coverage` | EXIT 1 na bazie i na HEAD (brak loadera `.webp`) | zgodne |
| harness: `stats.json`, `kolor-udzial.json`, `mapping.json` | odtworzone identycznie (bez pól czasu) | zgodne |
| harness: tłum 200 żetonów | draw calli 1425→471 i 1930→600; trójkąty 69 tys.→1,44 mln i 92 tys.→1,83 mln | zgodne (różnicę kilku tysięcy trójkątów tłumaczy szarfa dodana po pomiarze Operatora) |
| `git diff --check` dla `gra/` | czysto | — |
| `hotseat-etap6e-render-noop` | nie powtarzałem | — |
| `wpiecie-dispatch-check` | EXIT 1 na HEAD | ten sam kod wyjścia w raporcie |
| działająca gra i aplikacja natywna | NIE_ZMIERZONO | — |

## Kryteria dispatchu

| Kryterium | Ocena |
|---|---|
| Szczegółowy opis każdej jednostki | spełnione (`opisy-jednostek.md`) |
| Zrzuty przed/po | spełnione, obejrzane i odtworzone |
| Działający kolor gracza | spełnione (cztery kolory, osobny mesh) |
| Pomiar draw calli i trójkątów | spełnione |
| `tsc` i testy | spełnione; czerwone testy są czerwone także na bazie |
| Własny wygląd bez zmiany pozostałych | spełnione |
| Jakość co najmniej 5–6/10 | w ogólnym wyglądzie wyraźnie lepsza niż przed; są widoczne błędy geometrii (niżej). Ostateczna ocena należy do właściciela |

## USTALENIA DO NAPRAWY

Zbliżenia powstały z harnessu (`window.H.one('po', klucz, yaw, elev, dist, ty)`); pliki w `/tmp/claude-0/s/652261097068/scratchpad/g5out/`.

1. `gra/src/render/braz-g5-egipt.ts:142-153` (khopesh, `disc()`): złote krążki na bokach, przodzie i tyle korony wiszą w powietrzu obok bryły. Widać kropki poza konturem korony z przodu i z tyłu.
   - Przyczyna: pozycja jest liczona dla prostopadłościanu (`q*0.302`, `z=±0.284`), a korona ma promień zaokrąglenia 0.19.
   - Oczekiwane: rzutować środek krążka na rzeczywistą powierzchnię zaokrąglonej bryły przed `shape()`.
   - Zbliżenia: `close-khopesh2.png`, `close-khopesh.png`.
2. `gra/src/render/braz-g5-egipt.ts:134-140` (khopesh, `khepresh`): między opaską a niebieską koroną prześwituje pas skóry (czubek głowy), widoczny z przodu, z 3/4 i z boku; korona wygląda na uniesioną.
   - Oczekiwane: obniżyć lub poszerzyć dół korony albo dodać niebieski czepiec od ok. y 0.17 do 0.30, tak by skóra nad opaską nie była widoczna z żadnej strony.
3. `gra/src/render/braz-g5-egipt.ts:225` (khopesh, włosy z tyłu): `rbox(0.57, 0.3, 0.26)` siedzi wewnątrz głowy i przebija ją tylko narożnikami. Od tyłu wygląda to jak ciemne okulary lub maska na potylicy, z boku jak czarna łata. `opisy-jednostek.md` mówi, że włosy „nie wystają”.
   - Oczekiwane: usunąć ten element albo zrobić pełny, równy czepiec włosów obejmujący potylicę.
   - Zbliżenia: `close-khopesh.png`, `close-khopesh2.png`; widać też na `khopesh-przed-po.png`, widok „tyl”.
4. `gra/src/render/braz-g5-avatar.ts:111,114` (`arm()`, rękaw): kulisty koniec ramienia przebija rękaw przy barku.
   - Tyrreńczyk ma duże łaty skóry na obu rękawach, widoczne z boku i od tyłu (`close-sleeve.png`).
   - Sherden ma małe łaty przy barku (`close-sherden-sleeve.png`).
   - Przyczyna: ramię zaczyna się od y −0.085, rękaw od y −0.07.
   - Oczekiwane: wydłużyć lub powiększyć rękaw tak, by w całości obejmował koniec ramienia; sprawdzić wszystkie cztery jednostki z rękawem.

Po poprawkach: odświeżyć zrzuty i `pomiary/stats.json`, powtórzyć `tsc` i `braz-g5-modele-test.cjs`.

## UWAGI (bez wymaganej poprawki w tej rundzie)

- Wydajność: trójkątów w tłumie jest ok. 20 razy więcej, a w rendererze programowym klatka jest kilka razy wolniejsza. Operator to ujawnił. Na prawdziwym GPU: NIE_ZMIERZONO.
- Udział koloru gracza z przodu spadł u Sherdena, khopesh, Medżaja i szekelesza, ale kolor jest czytelny na zrzutach.
- Pióra Medżaja z bliska wyglądają kolczasto, podobnie do szkieletu ryby. To ocena estetyczna dla właściciela.
- „Iron Khopesh Warrior” (nazwa EN) nadal trafia w model brązowy i teraz pokazuje nowy. To błąd routingu istniejący przed tematem.
- `pomiary/testy-przed.txt` i `testy-po.txt` mają spacje na końcach linii (`git diff --check` je zgłasza). To drobiazg w katalogu runu.
- Funkcje `dispose…BrazG5Geometries()` nie są nigdzie wywoływane, tak samo jak w pozostałych modułach tego typu. Nie jest to nowa wada.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Obrona (ustalenia 1–4, ten sam model co Operator), potem Final Control i ocena zrzutów przez właściciela.
DEPLOY/PUSH: NIE WYKONANO.
