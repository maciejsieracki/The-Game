STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-MEMORY-Q1
GOAL: (1) pamiec wspolnej wojny (towarzysze broni) AI<->AI i gracz<->AI; (2) zapis/wczytanie pola; (3) test node + mutanty; (4) pomiar K na maksimum (Trudny, dyplomacja trudna, 8 AI, t60/t100).
ZMIANY/COMMIT: brak zmian w kodzie gry. Baza: f9d97307d (origin/main), worktree odlaczony od tej bazy. Commit tylko tego raportu.
TESTY: NIE ZMIERZONO. Nie uruchomiono tsc, bramek ani pomiarow K (zakres jednej rundy operatora nie pozwala na pelna implementacje i pomiary live).
BLOKADY:
- Zakres GOAL (nowy modul + haki w main.ts, zapis/wczytanie, test z mutantami, pomiar K w przegladarce na 8 AI do t100) wymaga wielu rund; jedna runda Operatora nie domyka go rzetelnie.
- Punkty zaczepienia zidentyfikowane w bazie f9d97307d: declareSharedWarOnX (gra/src/main.ts ok. l.14640, sufit przez sharedWarCapAllows z gra/src/game/diplomacy-war-limit.ts); runAiAiSharedWarProposals (gra/src/main.ts ok. l.14670); grantSharedWarTrust i parametr wspolnaWojnaZaufanie (gra/src/game/diplomacy-shared-war-proposal.ts).
- Nie zidentyfikowano w tej rundzie haka "koniec wspolnej wojny" (przejscie wojna->pokoj/zdobycie/eliminacja wspolnego wroga); wymaga wskazania miejsca w main.ts przed implementacja.
- Pomiar K wymaga dlugich przebiegow AUTO w Chromium; harness z runs/R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1/pomiary-k6/ nie zostal w tej rundzie odczytany. NIE ZMIERZONO.
- Luka do rozstrzygniecia przez orkiestratora: czy pamiec po wojnach z barbarzyncami i miastami-panstwami ma byc calkowicie wylaczona (w dispatchu przyjeto: tak).
NASTEPNY KROK: runda 2 (Operator Haiku) z zakresem podzielonym: (a) modul shared-war-memory.ts + params JSON + test node (bez main.ts); (b) haki w main.ts (koniec wojny, zapis/odczyt pola); (c) pomiar K. Przed (b) wskazac w dispatchu dokladne miejsce konca wojny.
DEPLOY/PUSH: NIE WYKONANO

---

# RUNDA 2/5 (Operator HAIKU 5.5) — baza 8228d0a6b

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-MEMORY-Q1
GOAL: pamięć wspólnej wojny ("towarzysze broni"): premia Zaufania po zakończeniu długiej wspólnej wojny, zanikająca wykładniczo; parametry w gra/data/shared-war-memory-params.json.

ZMIANY/COMMIT:
- 7a4ec49cc — gra/src/game/shared-war-memory.ts: naprawa typów (FC r1 TS2322 w l. 91: destrukturyzacja `key.split('-').map(Number)` dawała `number | undefined`). Dodana funkcja `parseSharedWarMemoryKey` (regex `^(-?\d+)-(-?\d+)$`, obsługuje też ujemne id); tick pomija niepoprawne klucze.
- 128849cec — docs/encyklopedia/pojecia/wspolna-wojna.md (sekcja „Towarzysze broni”) + gra/src/data/wikiBundle.json wygenerowany przez `node gra/tools/bundle-wiki-for-game.cjs` (nie ręcznie). Diff wikiBundle: 1 linia.
- Ten raport: commit osobny (tylko ta ścieżka).

TESTY (surowe wyniki, gra/ z node_modules z `npm ci --ignore-scripts`):
- `npx tsc --noEmit`: tylko znany błąd `src/ui/eventViewport.ts(38,24)` (TS2488). Nowych błędów: 0 (było 2× TS2322 w shared-war-memory.ts).
- shared-war-memory-test: 665 PASS / 0 FAIL
- logic-test: LOGIC OK (213/213)
- tech-tree-test: 20 pass, 0 fail
- research-test: 33/33 ALL GREEN
- unit-replace-test: 21/21
- combat-test: 6/6
- diplomacy-test: 149 passed, 0 failed
- ai-test: 297 passed, 0 failed
- diplo-shared-war-cap-test: 24 pass / 0 fail
- diplo-shared-war-limit-exempt-test: 26 pass / 0 fail
- diplomacy-war-limit-unit-test: pass=57 fail=0
- alliance-war-call-saveload-test: 7 pass / 0 fail
- wiki-rules-text-guard-test: GREEN 18 fraz PASS, 3 zakazane nieobecne PASS, 0 FAIL (po regeneracji bundle)
- Nie uruchamiano: war-limit-ai-natural-test (przedistniejące 14/1 — nie wymagane w tej rundzie), mutanty M1–M4 (zrobione w r1 przez Obronę; kod modułu nie zmieniał logiki poza parsowaniem klucza — NIE ZMIERZONO ponownie).

ROUND-TRIP ZAPISU (GOAL 2 / pkt 4 dispatchu):
- Łańcuch istnieje: save.ts:444 (pole `sharedWarMemory`), save.ts:789 (odczyt, stare zapisy bez pola → undefined), main.ts:43520 (zapis `getSharedWarMemoryState()`), main.ts:54263 (wczytanie `setSharedWarMemoryState(importSharedWarMemory(...))`).
- Round-trip na poziomie modułu: test F (eksport → JSON → import = stan; śmieci odfiltrowane; undefined/null/tablica → {}) — PASS.
- Round-trip przez serializer silnika (save.ts → plik → wczytanie w grze): NIE ZMIERZONO w tej rundzie (brak osobnego testu end-to-end dla pola; alliance-war-call-saveload-test PASS nie obejmuje pola sharedWarMemory).

POMIAR K (GOAL 4, maksimum: Trudny, dyplomacja trudna, 8 AI, t60 i t100, ziarno 4242): NIE ZMIERZONO w tej rundzie.
Powody konkretne:
1. Harness K6 znajduje się wyłącznie w gałęzi zdalnej (claude/sprawdzenie-funkcjonalnosci-ek4ra0, katalog pomiary-k6/), nie w origin/main ani w tym worktree; jego odczyt i adaptacja do bieżącej bazy wymagają osobnego kroku.
2. Zarejestrowany bazowy przebieg w tym harnessie (base-s4242-t100, wallSec 3561 ≈ 1 h na jedną partię 100-turową) jest zrobiony przy `diplomacyWarLevel: latwa`, a nie przy maksimum wymaganym dispatchem — nie nadaje się do porównania bez ponownego pomiaru.
3. Pełny pomiar wymaga: 2 budowań vite (baza f9d97307d/8228d0a6b i kandydat poza repo), co najmniej 2×100-turowych partii i 2×60-turowych, po ~1 h każda, w Chromium na 4 CPU przy load ~6 i z równoległym pomiarem innego tematu. Nie mieści się w jednej rundzie Operatora (Bash ≤590 s na krok, długie przebiegi przez nohup). Zalecenie: zlecić K jako osobny temat z bazą kandydata po integracji pamięci.

BLOKADY: brak blokad technicznych. Pomiar K: decyzja orkiestratora (zakres/czas), nie błąd gry.

UWAGI-DLA-ORKIESTRATORA (znaleziska z przeglądu kodu, do obrony/FC; bez zmiany kodu w tej rundzie):
- main.ts ~14686: hak końca wojny `setSharedWarEpisodeEndedHook` i tick `tickSharedWarMemoryStore` leżą w funkcji `runAiAiSharedWarProposals`, która wychodzi wcześnie przy `!isWarRulesMultiwarEnabled()`. Przy wyłączonej fladze wojen wielokrotnych pamięć nie jest ani zapisywana, ani zanikana — spójne (wszystko wyłączone), ale trzeba to zapisać w raporcie jako zachowanie.
- Premia działa wyłącznie na Zaufanie (`applySharedWarMemoryTrust`), nie na Relację. Dispatch wspomina „Zaufania/Relacji” — obecny kod odpowiada tylko na Zaufanie. Decyzja inżynierska do potwierdzenia przez orkiestratora.
- Pamięć po parze z graczem: hak zależy od `pruneSharedWarEpisodesInPlace` (ścieżka AI↔AI); czy epizody gracz↔AI trafiają do tego samego haka — NIE ZWERYFIKOWANO w tej rundzie.
- Klucz pary `lo-hi`: poprzednia wersja używała `split('-')` i dla ujemnych id dawała błędny wynik; w 7a4ec49cc naprawione regexem. Obecne ID graczy/AI są nieujemne, więc to nie zmienia wyniku w grze.

NASTĘPNY KROK: obrona r2 (Haiku) przeczytać 7a4ec49cc i 128849cec; FC r2 (Sonnet) — round-trip przez serializer silnika (osobny test lub pomiar zapisu) oraz decyzja o pomiarze K jako osobnym temacie.
DEPLOY/PUSH: NIE WYKONANO
