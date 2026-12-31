# R-WEB-GRAFIKA-BRAZ-20261230-G8 — Obrona, runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G8

GOAL: modele Impi, uThulwana (Białe Tarcze), Wojownika z toporem, Procarza (Huaracoc), Gwardzisty
z champi i Królewskiej Gwardii mają jakość co najmniej 5–6/10 w stylu klockowym, jak jednostki
epoki kamienia z F1041. Ocenę jakości wystawia właściciel.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — przed poprawką uruchomiłem test z `--skip-vite`: M7 czerwieniła H1, H2, H5, H6, H7,
   H9, H10, H11 i H13. Nagłówek testu (linie 37–38) wymaga, żeby każda asercja miała mutację, która
   czerwieni ją samą, a H7 takiej nie miała. Poprawka w
   `gra/tools/zelazo-slowianie-zulusi-real-render-test.cjs` (mutacja M7):
   `from: '  return buildImpiBrazG8(ownerColor_);'`, `to: '  return buildIButho(ownerColor_);'`,
   dostosowany komentarz i `opis`. Po poprawce pełny test (z sekcją vite): w wierszu M7 czerwona
   tylko H7; M0, M1, M2 zielone; wynik 74 pass, 1 fail (asercja 0a o Drużynniku, ta sama co przed
   poprawką i w bazie wg Evaluatora).
2. PRZYJMUJĘ — poprawione:
   - `gra/src/render/jednostki-p2-inka.ts`: sekcja „STYL ANDYJSKI” bez czapki CHULLO, topora, procy
     i koloru gracza topornika/Huaracoca; usunięte są też wzmianki o burgundzie i kolczykach orejones
     (ich stała i builder `ikEarSpools` zniknęły w rundzie 1) oraz dwa komentarze przy `IK_SKIN`
     i `IK_SKIN_DARK` („Huaracoc”, „topornik, SUPER”). Jedyna pozostała wzmianka (linia 10) mówi,
     że te modele są w `braz-g8-inka.ts`.
   - `gra/src/render/jednostki-p57-wlocznie-machiny.ts`: budżet bez „Impi ~450 tri”, tytuł
     „WLOCZNIK SUMERU (1)” zamiast „WLOCZNICY PER-CIV (2)”, komentarz „// Impi” przy
     `gWMNecklace` zastąpiony informacją, że naszyjnik jest nieużywany już od przed G8.
   - Ta sama klasa wady poza listą: docblock `buildAxeWarriorInka` w `units.ts` opisywał stary
     model (prosta tunika, pojedyncze pióro); teraz opisuje nowy.

## ZMIANY/COMMIT

Commit poprawek: `f4532ba4cd7a483f73f2a955b9198d1977f8e3b6` (na
`f6b8708078c22e112ffec6bb82b70dd4e9653061`, gałąź `claude-wip/braz-G8`). Ten raport i raport
Evaluatora (`11-evaluator-r1.md`, był niezacommitowany) są w następnym commicie.

Pliki: `jednostki-p2-inka.ts`, `jednostki-p57-wlocznie-machiny.ts`, `units.ts`,
`zelazo-slowianie-zulusi-real-render-test.cjs`. W `gra/src/render` zmieniły się wyłącznie
komentarze (w diffie jedyne linie z kodem to dwie stałe `IK_SKIN*` ze zmienionym komentarzem
końcowym, wartości bez zmian).

## TESTY

- `npx tsc --noEmit -p .` w `gra/`: EXIT 0.
- `git diff --check`: bez uwag.
- `node tools/zelazo-slowianie-zulusi-real-render-test.cjs`: 74 pass, 1 fail (0a); EXIT 1 jak
  przed poprawką.
- `node tools/braz-g8-modele-test.cjs`: 89 pass, 0 fail.
- Żaden test w `gra/tools` nie odwołuje się do nazw plików `jednostki-p2-inka` / `jednostki-p57`
  ani do zmienionych fraz (grep, 0 trafień).
- Pozostałych testów nie powtarzałem: poza komentarzami zmienił się tylko jeden plik testu.

## BLOKADY

Brak.

## RUNDY

1/10.

## UWAGI

- Uwagi Evaluatora „bez zlecenia dla Obrony” (wzrost trójkątów, wysokość uThulwana i Gwardii,
  wygląd kity na tarczy) pozostają bez zmian, do oceny właściciela.
- Poleceń `npm run build` ani `npm run dev` nie wywoływałem. Sekcja (G) testu sama buduje vite do
  katalogu tymczasowego w scratchpadzie, który potem usunąłem.

## NASTĘPNY KROK

Final Control, potem ocena zrzutów przez właściciela.

## DEPLOY/PUSH: NIE WYKONANO
