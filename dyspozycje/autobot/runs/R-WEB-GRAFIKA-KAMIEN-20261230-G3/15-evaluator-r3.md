# R-WEB-GRAFIKA-KAMIEN-20261230-G3 — raport Evaluatora, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G3
GOAL: Łucznik egipski, Łucznik sumeryjski i Rydwan (woły) w grze webowej mają grafikę o jakości wzorcowego wojownika (potem ROBOCZA i port Rust 1:1).
ZMIANY/COMMIT: brak (Evaluator nie poprawia i nie commituje). Oceniany `8b24eacc04680dfd968b63f67ac2c01aaec87a10`, baza `0eca8e685` (= merge-base i origin/main w chwili oceny).

## Werdykt
Oba ustalenia z rundy 2 są naprawione. Nie znalazłem wady, która wymaga kolejnej rundy Obrony.

- **Lejce przez łby i rogi wołów: naprawione.** Próbki powierzchni obu lejc trafiają tylko w pięść woźnicy,
  kółko na jarzmie i paski kantarów (styk zamierzony). W łbach, rogach, uszach i karkach: 0.
- **Kołczan egipski w lokach i opasce: naprawiony.** Kołczan ze strzałami i lotkami poza rzemieniem przez
  tułów nie wchodzi w żadną inną bryłę.

## Uwagi (nie blokują)
1. Kołczan sumeryjski styka się z narzutą, pasem i węzłem na plecach: największe zagłębienie 0,024 j.a.
   (ok. 0,007 HEX_R), w tułów 0. Na zbliżeniach tyłu wygląda jak kołczan dociśnięty do tkaniny.
2. Rzemień z przodu przecina drobne ozdoby (paciorki kołnierza u Egipcjanina; tarczkę muszlową i paciorki
   u Sumeryjczyka). Przy pięści i cięciwie prawie niewidoczne.
3. Cięciwa w widoku z przodu biegnie przed twarzą obu łuczników (geometrii głowy nie przecina).
4. Ogolona głowa Sumeryjczyka i woźnicy z góry czyta się jak czapka.
5. Rydwan: 30042 trójkąty (limit „ok. 30 tys.”, 0,14% ponad).
6. `zrzuty/po-r3/` to tylko część widoków; komplet przód/tył jest w `po/` i `po-r2/`, czyli sprzed
   ostatnich drobnych poprawek (lejce, kołczan egipski, blok włosów).
7. Koszt klatki w renderze programowym rośnie 3,3-4 razy przy 40 figurkach (tabela niżej), a budowa 40
   figurek z 25-34 ms do 195-278 ms. Prawdziwe GPU: NIE_ZMIERZONO. Do sprawdzenia przed ROBOCZĄ łącznie dla G1-G3.

## TESTY (własny worktree `eval-AFIKA-KAMIEN-20261230-G3-r3` i własny harness poza repo)
- Zakres: diff `0eca8e685..8b24eacc0` = `braz-rydwan-woly-opus5.ts`, `kamien-lucznicy-opus5.ts`,
  `kamien-ksztalty-g3.ts` (nowy) = allowlista G3. `git diff --check` czysto. Worktree `gk-G3` czysty.
  Na remote nie ma gałęzi tego tematu.
- `tsc --noEmit -p` (kopia `gra/` poza repo, `npm ci`): rc=0. Z `--noUnused*` brak trafień w plikach G3.
- `memory-static-geometry-pool-test --gra` 18/0, `memory-static-model-pool-pixel-test` 6/0,
  `memory-static-material-pool-pixel-test` 7/0, `small-part-lod-test` rc=0, `memory-unit-static-merge-test` rc=0,
  `rydwan-konnica-x2-test` PASS, `unit-renderer-overlay-sync-test` 17/0,
  `unit-deferred-reveal-dim-real-render-test` rc=0. Entry podglądu łuczników się bunduje.
- Pomiar 40 figurek (ścieżka bez zewnętrznego scalania, jak w bitwie), SwiftShader, 600x600, mediana 9 klatek:

  | Jednostka | meshe na figurkę, baza -> teraz | draw calls | klatka ms |
  |---|---|---|---|
  | Egipski | 86 -> 3 | 3410 -> 120 | 51 -> 171 |
  | Sumeryjski | 95 -> 3 | 3769 -> 120 | 39 -> 158 |
  | Rydwan | 108 -> 4 | 4276 -> 160 | 61 -> 230 |

  `perTokenGeos` puste, 40 figurek dzieli 3 / 3 / 4 geometrie.
- Przenikania: próbkowanie powierzchni broni, kołczanów, lejc i grup rydwanu (woły, woźnica, skrzynia, koła).
  Luk, cięciwa i strzały dotykają tylko pięści i siebie; oszczep woźnicy tylko pięści; woły nie wchodzą w
  skrzynię ani koła. Nie sprawdzałem przenikań między wszystkimi drobnymi częściami samego ciała i stroju.
- Zrzuty przed/po (6 azymutów, widok 52°, zbliżenia, trzy kolory graczy): styl zgodny ze wzorcem,
  broń w dłoniach, tył dopracowany, kolor gracza czytelny.
- Uruchomionej gry i Tauri nie sprawdzano (NIE_ZMIERZONO).

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control G3
DEPLOY/PUSH: NIE WYKONANO
