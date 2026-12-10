# R-WEB-DIPLO-AI-SHARED-WAR-MEMORY-Q1 — raport Operatora, obrona r2 (Haiku)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (dyplomacja AI, pamięć wspólnej wojny)
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-MEMORY-Q1
GOAL: (1) implementacja pamięci + haki (AI↔AI i gracz↔AI); (2) zapis/wczytanie pola; (3) test node czerwony→zielony + mutanty; (4) pomiar K na maksimum (NIE ZMIERZONO — patrz BLOKADY).
BAZA: f9d97307d (origin/main); kandydat r1: 102db3e68; ta runda od 102db3e68.

## Odpowiedź na zarzuty Evaluatora

1. GOAL(1) niespełniony (brak shared-war-memory.ts i haków): PRZYJĘTE i naprawione. Nowy moduł `gra/src/game/shared-war-memory.ts`; haczyk końca epizodu w `gra/src/game/diplomacy-shared-war-proposal.ts` (`setSharedWarEpisodeEndedHook`, wołany z `pruneSharedWarEpisodesInPlace` dla każdego epizodu, który przestał być aktywny); rejestracja w `gra/src/main.ts` (przy `setSharedWarWarProvider`) i zanik co turę w `runAiAiSharedWarProposals`. Epizody z udziałem gracza (`grantSharedWarTrust` w ścieżce gracza, main.ts ok. l. 14836) przechodzą tym samym haczykiem, więc para gracz↔AI jest objęta.
2. Brak `gra/data/shared-war-memory-params.json`: PRZYJĘTE i dodane (premia 20, polokresZaniku 120, maks 40, progDlugiejWojny 10).
3. Brak pola w zapisie gry: PRZYJĘTE. `gra/src/game/save.ts` (typ opcjonalny `sharedWarMemory` + parse z fallbackiem `undefined`); `gra/src/main.ts` eksport `sharedWarMemory: getSharedWarMemoryState()` obok `sharedWarOfferLastTurn`, import `setSharedWarMemoryState(importSharedWarMemory(saved.sharedWarMemory))`, reset `resetSharedWarMemory()` w 6 miejscach nowej gry/wczytania. Round-trip sprawdzony na poziomie modułu (eksport→JSON→import), a obecność wiązań sprawdzona testem statycznym. Pełny round-trip przez serializer silnika NIE ZMIERZONO (brak działającego buildu).
4. Brak `shared-war-memory-test.cjs`, czerwony→zielony, mutanty: PRZYJĘTE. Test: `gra/tools/shared-war-memory-test.cjs`. Wyniki w sekcji TESTY.
5. GOAL(4) brak pomiaru K: PRZYJĘTE jako NIE ZMIERZONO (powód w BLOKADY). Nie podaję żadnej liczby K.
6. BLOCK bez kroków: PRZYJĘTE. Runda r2 wykonuje pełne kroki implementacyjne; nie wystawiam BLOCK.
7. Luki rozstrzygnięte założeniem (zamiast "nie zidentyfikowano"):
   - Hak końca wojny = moment, w którym epizod przestaje być aktywny (para nie jest już w wojnie z X), czyli zakończenie wspólnej wojny pokojem, rozejmem albo eliminacją X. Długość = `turn - startTurn` z klucza epizodu. Zapis tylko gdy długość >= progDlugiejWojny.
   - Barbarzyńcy i miasta-państwa: pamięć NIE jest zapisywana, jeśli którakolwiek strona pary jest barbarzyńcą lub miastem-państwem (warunek w haczyku main.ts). Wojna z barbarzyńcą (X) i tak nie tworzy epizodu, bo `canProposeSharedWar` odrzuca barbarzyńcę jako cel.
   - Zakres: premia dotyczy wyłącznie Zaufania (`Relation` nie ma pola "Relacja"; jest `zaufanie` i `respekt`). Progi sojuszu (Zaufanie ≥ 90, Relacja ≥ 130) NIE są zmieniane, a limity wojen i sufit ALLYCAP NIE są ruszane.

## Implementacja (zmienione ścieżki)

- `gra/data/shared-war-memory-params.json` (nowy): parametry.
- `gra/src/game/shared-war-memory.ts` (nowy): `sharedWarMemoryBonus` (min(maks, premia)·0,5^(t/polokres), zaokr.), `recordSharedWarMemory` (próg długiej wojny, para lo-hi), `tickSharedWarMemory` (różnica względem `applied`, bez kumulacji, usuwanie po zaniku z cofnięciem), `applySharedWarMemoryTrust` (clamp 0–100), eksport/import (stare zapisy = pusty stan), magazyn modułowy (`noteSharedWarEnded`, `tickSharedWarMemoryStore`, get/set/reset).
- `gra/src/game/diplomacy-shared-war-proposal.ts`: haczyk końca epizodu + `sharedWarEpisodeStartTurn`. Zmiana czysto dodatkowa, bez zmiany istniejącej logiki.
- `gra/src/main.ts`: import, rejestracja haczyka, zanik co turę (po pruningu, w bloku po `runAiAiSharedWarProposals`), eksport/import pola, 6× reset.
- `gra/src/game/save.ts`: pole opcjonalne `sharedWarMemory`.
- `gra/tools/shared-war-memory-test.cjs` (nowy).

Brak zmian w `gra/src/game/diplomacy-war-limit.ts` i w progach sojuszu. Brak zmian w `gra/data/diplomacy.json`.

## TESTY

- `node gra/tools/shared-war-memory-test.cjs` na kandydacie (zielony): **WYNIK: 665 PASS / 0 FAIL** (liczba zawiera pętle po turach; około 30 nazwanych sprawdzeń `check`, wszystkie PASS).
- Czerwony na bazie: moduł nieobecny oraz `main.ts`/`save.ts`/`diplomacy-shared-war-proposal.ts` z bazy 102db3e68 → **WYNIK: 1 PASS / 7 FAIL** (wczytanie modułu ENOENT; brak haków, brak pola zapisu, brak resetów, brak typu).
- Mutanty (każdy na kopii w scratchpadzie, nie w repo):
  - M1 bez zaniku (mnożnik 1): **4 FAIL** (half, long, gone, net-zero).
  - M2 bez progu długiej wojny: **2 FAIL** (short, note-short).
  - M3 bez zapisu pola w main.ts: **1 FAIL** (H: export).
  - M4 bez wywołania haczyka w prune (`void key`): **1 FAIL** (H: prune woła hak).
- Typy (bez pełnego `tsc` projektu, patrz BLOKADY): `tsc --noEmit --ignoreConfig --ignoreDeprecations 6.0 --strict --resolveJsonModule --skipLibCheck` dla `gra/src/game/shared-war-memory.ts` i `gra/src/game/diplomacy-shared-war-proposal.ts` → **0 błędów** (rc=0, brak wyjścia).
- Nie uruchomiono: bramek z listy dispatchu (diplomacy-test, ai-test, diplo-shared-war-cap-test, alliance-war-call-saveload-test, itd.) — NIE ZMIERZONO, bo brak `node_modules` w worktree; `npm ci` w tym worktree nie wykonano (wolne miejsce na `/`: 933 MB, zasada ≥4 GB dla web).

## BLOKADY

- GOAL(4) pomiar K (AUTO, Trudny, 8 AI, t60/t100, baza vs kandydat): **NIE ZMIERZONO**. Powody: (a) worktree bez `node_modules` (brak buildu i harnessu live); (b) wolne miejsce na `/` 933 MB — pełna partia w Chromium i `npm ci` nie mieszczą się w zasadzie ≥4 GB; (c) harness z katalogu `runs/R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1/pomiary-k6/` nie był uruchamiany w tej rundzie. Żadnej liczby K nie podaję.
- Dokumentacja (poradnik/encyklopedia + `wikiBundle.json` regenerowany `gra/tools/bundle-wiki-for-game.cjs`, krótki opis „towarzysze broni”): **NIE ZROBIONE** w tej rundzie. Wymaga narzędzia bundlera i zgody na dotknięcie docs; nie edytowałem `wikiBundle.json` ręcznie.
- Pełny round-trip przez serializer silnika (save → load w grze) NIE ZMIERZONY; zweryfikowany jest moduł i wiązania statyczne.
- Zachowanie live (czy pamięć realnie zmienia decyzje AI) NIE ZMIERZONE.

## DECISION_REQUIRED (z założenia, do potwierdzenia przez FC/właściciela)

- Czy premia ma dotyczyć również wojny, która zakończyła się eliminacją X (obecnie tak, bo epizod przestaje być aktywny). Założenie: tak, "pokonany wróg" = koniec wspólnej wojny.
- Parametry (premia 20, połowa zaniku 120 tur, maks. 40, próg 10 tur) są założeniami startowymi; wartości do strojenia po pomiarze K.

## NASTĘPNY KROK

FC: ocena kodu i testu na kandydacie; osobno temat pomiaru K (AUTO, maksimum, Trudny, 8 AI, t60/t100, baza vs kandydat) po zwolnieniu dysku i instalacji zależności w osobnym worktree; temat dokumentacji (bundler wiki).

DEPLOY/PUSH: NIE WYKONANO
