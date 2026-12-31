# R-WEB-GRAFIKA-BRAZ-20261230-G8 — Evaluator, runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G8

GOAL: modele Impi, uThulwana (Białe Tarcze), Wojownika z toporem, Procarza (Huaracoc), Gwardzisty
z champi i Królewskiej Gwardii mają jakość co najmniej 5–6/10 w stylu klockowym, jak jednostki
epoki kamienia z F1041.

Modele, routing i dowody spełniają kryteria. Do poprawy są dwie drobne wady w zakresie tematu:
osłabiona mutacja M7 w istniejącym teście i nieaktualne komentarze (lista w „Ustalenia”).

## ZMIANY/COMMIT

Oceniany commit: `f6b8708078c22e112ffec6bb82b70dd4e9653061` (kod w `88ec8098e`), baza `a7150ee5e`.
Evaluator niczego nie commitował; dodany jest tylko ten plik raportu (niezacommitowany).

Zakres diffu mieści się w allowliście:

- nowe `gra/src/render/braz-g8-{avatar,zulu,inka}.ts`,
- zmiany w `units.ts` i `jednostki-{p2-inka,p57-wlocznie-machiny,p8b-rozni}.ts`,
- `gra/tools/braz-g8-modele-test.cjs` (nowy) i `zelazo-slowianie-zulusi-real-render-test.cjs` (M7),
- katalog runu.

`git diff --check` bez uwag. Pliki wspólne z epoką kamienia (`kamien-*`) bez zmian.

## TESTY (własny świeży worktree, `npm ci` w `gra/`)

### Typy

- `npx tsc --noEmit -p .`: EXIT 0.
- Z `--noUnusedLocals` w zmienionych plikach nie ma nowych martwych symboli względem bazy (47 i 47).

### Testy

- Zestaw: 47 plików `gra/tools` odwołujących się do `units.ts` / `buildUnitModel` / zmienionych
  modułów, uruchomione na HEAD i na bazie. Kody wyjścia 46 wspólnych testów są identyczne.
- HEAD: 30 zielonych, 17 z kodem niezerowym (te same w bazie).
- `braz-g8-modele-test.cjs`: 89 pass, 0 fail.
- `zelazo-slowianie-zulusi`: 74/1 na HEAD i na bazie, ta sama asercja 0a (Drużynnik).
- Niezerowe z powodu sposobu uruchomienia albo środowiska:
  - `memory-static-geometry-pool` wymaga `--gra` (EXIT 2 bez argumentu); z argumentem na HEAD 18 OK / 0 FAIL.
  - `ambush-deploy-identity` wymaga `AMBUSH_BASE_GRA` (SKIP).
  - `hotseat-etap6e-render-noop` zawisł na HEAD i na bazie (EXIT 124, własne procesy zakończyłem).
  - `memory-static-unit-merge-prototype` / `-upper-bound`: przyczyny nie badałem.

### Routing (harness Operatora uruchomiony ponownie, wszystkie nazwy PL i EN z `units.json`)

- Model zmienił się tylko dla sześciu jednostek tematu, żadna inna nie dostaje modeli G8.
- „Axe Warrior” (EN) nie trafia do nowego modelu; tak było w bazie, routingu nazw nie zmieniono.

### Liczby (zgodne z raportem Operatora)

| Jednostka | Calle po scaleniu przed → po | Trójkąty przed | Trójkąty po, blisko / daleko |
|---|---|---|---|
| Impi | 12 → 2 | 458 | 26412 / 9706 |
| uThulwana | 13 → 2 | 568 | 32678 / 11078 |
| Topornik | 10 → 2 | 420 | 25252 / 9742 |
| Huaracoc | 12 → 2 | 396 | 20976 / 7778 |
| Champi | 12 → 2 | 456 | 24490 / 9473 |
| Gwardia | 16 → 2 | 788 | 25552 / 9998 |

- Udział koloru gracza: wszystkie 18 wartości „po” i 18 „przed” jak w raporcie.
- Tłum 200 żetonów: calle 1821 → 312 (d=9) i 2500 → 400 (d=20); trójkąty 77 tys. → 1,51 mln
  i 103 tys. → 1,93 mln.
- Czasy klatek w swiftshader: 87 → 760 ms (d=9), 79 → 467 ms (d=20). Maszyna była obciążona innymi
  biegami, więc te czasy nie nadają się do porównania z raportem.

### Ocena wzrokowa

Przejrzałem zrzuty z runu oraz własne rendery 6 widoków (przód, 3/4 z obu stron, tył, boki) każdej
jednostki. Jest nowy styl awatara, sylwetki są rozróżnialne, stopy stoją na ziemi, a kolor gracza
działa dla 4 kolorów. Nie zauważyłem wiszących brył ani rażących przenikań. Moim zdaniem poziom jest
porównywalny z wzorcem F1041; ocenę 5–6/10 wystawia właściciel.

## Ustalenia

1. `gra/tools/zelazo-slowianie-zulusi-real-render-test.cjs:213-219` — nowa mutacja M7 nie jest
   pojedyncza. Kieruje iButho na model Impi i czerwieni H1, H2, H5, H6, H7, H9, H10, H11 i H13
   (w bazie M7 czerwieniła tylko H7). Test deklaruje „jedna mutacja = jedno miejsce = jedna
   asercja” (linia 173), więc M7 przestała dowodzić czegokolwiek o H7 osobno.
   Poprawka: `from: '  return buildImpiBrazG8(ownerColor_);'`,
   `to: '  return buildIButho(ownerColor_);'` (plik `UNITS_TS`) i dostosowany komentarz oraz `opis`.
   Sprawdziłem tę podmianę w swoim worktree: czerwona tylko H7, wynik 74/1.
2. `gra/src/render/jednostki-p2-inka.ts:30-37` — nagłówek nadal opisuje usuniętych toporników
   i Huaracoca (czapka CHULLO, topór, proca, ich kolor gracza). Podobnie
   `jednostki-p57-wlocznie-machiny.ts:40` („Impi ~450 tri”). Usunąć albo poprawić te wzmianki.

## Uwagi bez zlecenia dla Obrony

- Trójkąty na żeton wzrosły około 30–60 razy (w tłumie około 19 razy). Kryterium z G1 mówi „bez
  rażącego wzrostu”. Calle spadły 5–8 razy, a budżet jest rzędu przyjętych jednostek F1041
  (28870 / 9948). uThulwana przekracza ten punkt odniesienia (32678 / 11078, około 13 i 11 procent).
  Do świadomej akceptacji przez właściciela; wydajność na GPU NIE_ZMIERZONO.
- uThulwana (0,79) i Królewska Gwardia (0,785) są nieco wyższe niż pasmo do 0,78 opisane w usuniętym
  komentarzu z 2026-08-06. Test G8 dopuszcza 0,85.
- Kosmetyka: czerwona kita na tarczy Impi i uThulwana wygląda jak czerwona bulwa obok głowy.
- Treść zadania mówi „NIE zmieniasz gra/”, a dispatch ma `gra/src/render` w allowliście. Operator
  poszedł za dispatchem, co uważam za właściwe.
- NIE_ZMIERZONO: żywa rozgrywka i bitwa w przeglądarce, podgląd 3D na karcie jednostki (test
  czerwony w bazie), aplikacja natywna.

## BLOKADY

Brak.

## RUNDY

1/10.

## NASTĘPNY KROK

Obrona: ustalenia 1–2. Potem Final Control i ocena zrzutów przez właściciela.

## DEPLOY/PUSH: NIE WYKONANO
