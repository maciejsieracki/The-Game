# R-WEB-GRAFIKA-KAMIEN-20261230-G3 — raport Evaluatora, runda 2

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G3
GOAL: Łucznik egipski, Łucznik sumeryjski i Rydwan (woły) w grze webowej mają grafikę o jakości wzorcowego wojownika (potem ROBOCZA i port Rust 1:1).
ZMIANY/COMMIT: brak (Evaluator nie poprawia i nie commituje). Oceniany `a4094fe453fe55777c781a884ef462badb620f39`, baza `0eca8e685` (= origin/main w chwili oceny).

## Do naprawy przez Obronę

1. **Lejce przechodzą przez łby i rogi obu wołów.**
   `gra/src/render/braz-rydwan-woly-opus5.ts:420-427` (odcinek `ring -> [s*(OX_X-0.19), 0.98, 1.32] -> [s*(OX_X-0.145), 0.63, 1.5]`).
   Oś lejcy leży wewnątrz bryły głowy i rogu na 0,178 j.a. z 0,735 (wół x<0) i 0,146 z 0,644 (wół x>0),
   czyli ok. 23-24% odcinka od kółka do kantara. Widać to z przodu-góry i z boku: rzemień wchodzi w czoło
   między rogami (`13-evaluator-r2-zoom-wodze.png`). Wymaganie dispatchu: „nic nie przenika”.
   Było już w R1; Evaluator R1 tego nie wskazał, a `coll.mjs` Obrony nie sprawdzał lejc.
   Oczekiwane: lejca idzie poza bryłą łba i rogów (np. po wewnętrznej stronie łba, poniżej rogów) i kończy się
   na pasku kantara; 0 punktów osi w głowie i rogach. Styk z kantarem, kółkiem i pięścią jest zamierzony.

2. **(drobne, w tej samej rundzie) Kołczan egipski wchodzi w dolne loki z tyłu głowy.**
   `gra/src/render/kamien-lucznicy-opus5.ts:294-297` (`quiver`, punkt `T`). Dwie kulki loków
   (świat j.a. 0,011/1,464/-0,336 i -0,074/1,499/-0,300) mają środki wewnątrz walca kołczana
   (zagłębienie ok. 0,06-0,067 j.a.). Lotki przecinają też wstęgi opaski. Z kamery gry prawie niewidoczne,
   ale Operator zgłaszał to jako poprawione. Oczekiwane: niższy lub dalej odsunięty górny koniec kołczana
   (albo krótsze loki w tym miejscu), bez przecięcia z włosami.

## Uwagi (nie blokują)
- Cięciwa w widoku z przodu biegnie przed okiem i ustami obu łuczników. Nie przecina geometrii głowy
  (sprawdzone próbkowaniem), z kamery 52° prawie niewidoczne. Komentarz `kamien-lucznicy-opus5.ts:22-23`
  („twarz odsłonięta”) i opis przed kodem mówią więcej, niż jest w modelu.
- Rydwan: 30042 trójkąty (limit „ok. 30 tys.”, 0,14% ponad) — akceptowalne.
- Ogolona głowa Sumeryjczyka z góry wygląda jak czapka (jak w R1).

## TESTY (własny worktree `eval-AFIKA-KAMIEN-20261230-G3-r2` i własny harness poza repo)
- Zakres: diff `0eca8e685..a4094fe45` = `braz-rydwan-woly-opus5.ts`, `kamien-lucznicy-opus5.ts`,
  `kamien-ksztalty-g3.ts` (nowy) = allowlista. Eksporty bez zmian. `git diff --check` rc=0.
  R1 jest przodkiem R2. Worktree `gk-G3` czysty, gałęzi G3 nie ma na remote.
- Poprawki R1 potwierdzone:
  - oszczep woźnicy: próbki drzewca i grotu trafiają tylko w bryły pięści (ramię 0);
  - kołczan rydwanu: w wołach 0, w plecionce tylko przy rzemieniach mocujących;
  - scalanie w builderze: surowe meshe 3 / 3 / 4, `perTokenGeos` puste, geometrie wspólne między figurkami
    (także przy innym kolorze gracza), kolor gracza poprawny, tablice LOD posortowane, końce = liczba
    indeksów (354 / 303 / 437 części); `buildUnitModel` daje to samo.
- Pomiar 40 figurek, 1280x720, SwiftShader, bez cieni, mediana 15 klatek (draw calls / ms):

  | Jednostka | bitwa: baza / R1 / R2 | mapa: baza / R1 / R2 |
  |---|---|---|
  | Egipski | 3310/49, 13535/273, 120/207 | 784/41, 120/215, 120/205 |
  | Sumeryjski | 3668/56, 11674/266, 120/187 | 702/36, 120/180, 120/175 |
  | Rydwan | 4184/70, 16834/342, 160/258 | 712/63, 160/281, 160/257 |

  Koszt klatki względem bazy rośnie 3,7-5 razy (ok. 20-28 razy więcej trójkątów, render programowy).
  Prawdziwe GPU: NIE_ZMIERZONO.
- `tsc --noEmit -p gra` (kopia poza repo): rc=0. Z `--noUnused*` brak trafień w plikach G3.
- `memory-static-geometry-pool-test` 18/0 (baza i R2), `memory-static-model-pool-pixel-test` 6/0,
  `memory-static-material-pool-pixel-test` 7/0, `small-part-lod-test` 24/0 (baza i R2),
  `memory-unit-static-merge-test` rc=0 (baza i R2), `rydwan-konnica-x2-test` PASS,
  `unit-renderer-overlay-sync-test` 17/0, `unit-deferred-reveal-dim-real-render-test` 19/0.
- Zrzuty przed/po (przód, skos, boki, tył, widok 52°, trzy kolory graczy) i zbliżenia: styl zgodny ze
  wzorcem, broń w dłoniach, tył dopracowany, kolor gracza czytelny.
- Uruchomionej gry i Tauri nie sprawdzano (NIE_ZMIERZONO).

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona G3, runda 3 (punkty 1-2), potem ocena
DEPLOY/PUSH: NIE WYKONANO
