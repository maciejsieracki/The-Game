# R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1 — Obrona Operatora (Haiku), runda 2/5

STATUS: PASS-WITH-NOTES (zarzuty 1–8 rozstrzygnięte; dwa kryteria NIE wykazane na grze: czerwony-przed na grze i porównywalność partii 1337)
DOMAIN: PROCESS (narzędzie pomiarowe; zero zmian gry)
TEMAT: R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1
GOAL: wspólny, zawodny pomocnik „przejdź do następnej tury” dla harnessu live; partie 60-turowe bez urywania na blokadach „Zakończ turę”, bez regresji przeciw dotychczasowej ścieżce.
KANDYDAT WEJŚCIOWY: e3ced2fb60b1bafe38ab749910eb67103238b4ad; baza dc4149b7037d5f6e1d639f82aeb4b228c5def46c.

## ZMIANY/COMMIT

Odpowiedź na zarzuty Evaluatora (9b02296cb7b2b028063d3a9e537284ff8194a535):

| Nr | Zarzut | Decyzja | Dowód / co zrobiono |
|---|---|---|---|
| 1 | Przepięty tylko jeden harness | PRZYJĘTE, poprawione | Drugi harness: `gra/tools/ai-army-live-measure.cjs` (flaga `--endturn-helper 1`, domyślnie 0). Runner `saveload-matrix-q2-runner.cjs` nadal nieobecny w bazie (`ls gra/tools` — brak). Przepięcie tylko składniowo sprawdzone (`node --check` OK); NIE ZMIERZONO uruchomienie tego harnessu na grze. |
| 2 | Brak wykazanego braku regresji | PRZYJĘTE, częściowo zmierzone | Na ziarnie 4242: stan gry (stateHash) T2–T60 IDENTYCZNY w obu ścieżkach, 59/59 wierszy (`data/r2-hash-old-4242.txt` = `data/r2-hash-help-4242.txt`). Na ziarnie 1337: NIE PORÓWNYWALNE (patrz zarzut 5 i 6) — różna mapa. |
| 3 | Brak czerwonego przed na grze; selftest słaby | PRZYJĘTE, poprawione w teście; czerwony-przed na grze NIE wykazany | Selftest rozszerzony: test F (panel armii `armyMerge` + karta technologii `techNotice`, DOM w atrapie), test G (dosypka 10/10 poniżej progu NNS nie zdejmuje bramki → `limit-blokad:nns`), NNS w atrapie zdejmowany tylko przez obie dosypki >= `NNS_MIN` (150), test C sprawdza powód `limit-*` i `attempts === 6`. `SELFTEST ZIELONY (8)`. Atrapa A nadal jest jedynym „czerwonym przed”. Na grze stara ścieżka (`--endturn-helper 0`) NIE urwała się na żadnym ziarnie (patrz niżej) — czerwony-przed na grze NIE wykazany. |
| 4 | Poziom Trudny nie ustawiony | PRZYJĘTE, poprawione | `ai-economy-measure-run.cjs`: nowa opcja `--difficulty latwy|normalny|trudny`, domyślnie `trudny`; przekazywana do `__nnsMeasureDebug.startGame({seed, difficulty})` (main.ts: `difficulty: 'trudny'` -> `Trudny`). Zapisywana w summary (`"difficulty":"trudny"`). Interpretacja „maksimum”: poziom gry `trudny`; NIEUSTAWIANE pozostają `kulturaReligiaLevel` / `kulturaReligiaLevelAI` (startGame je przyjmuje, mają poziomy `latwy|normalny|trudny`) — NIEJEDNOZNACZNE, czy to też maksimum; nie zmieniano, bo dispatch mówi o trudności gry. |
| 5 | Brak hasha mapy | PRZYJĘTE, zmierzone | `stateHash` zwraca teraz także `mapSnapshot` (ten sam format co zapis, `serializeMapForSave`); pierwszy hasz zapisywany jako `mapHash` w summary. Wartości: 4242 old `4631ba1b022dbec5`, 4242 help `4631ba1b022dbec5`; 1337 old `2db7cb6148c7648a`, 1337 help `4c21347af979b7fe`. |
| 6 | Nie wykazano, że bez helpera partie by się urwały | PRZYJĘTE; wynik: NIE POTWIERDZONE, stara ścieżka też dochodzi do T60 | Stara ścieżka (`--endturn-helper 0`, `--bypass 1`, `--pace wysoki`, `--difficulty trudny`): 4242 `stop:null, endTurn:60`, 1337 `stop:null, endTurn:60` (`data/r2-old-*.summary.json`). Wniosek: w tej konfiguracji urwanie T12–T19 z r2 NIE odtworzyło się. Przyczyna pozornie: bypass NNS jest w starej ścieżce (dosypki 3/3 w obu), a oferty i bitwy nie wystąpiły w tych ziarnach. |
| 7 | Mylące counters w trybie helpera | PRZYJĘTE, poprawione | Tryb helpera zlicza teraz z obsług: `bypassApplied` (nns), `gateActiveTurns` (nns), `diploAudienceClosed`, `armyMergeClosed`, `techNoticeClosed`, `battlesAuto` (battle „auto”), `aiOffersRejected` / `aiOffersRejectAttempts` (z detali oferty), `forcedPeaceAccepted`. UWAGA: pliki `data/r2-help-*.summary.json` powstały PRZED dodaniem `gateActiveTurns` (stąd tam `0`, w starej ścieżce `3`); pozostałe liczniki w tych plikach są już z nowego kodu. Nie powtarzano biegu tylko dla tego licznika (koszt ~20 min). |
| 8 | Evaluator nie powtórzył partii | NIE DOTYCZY Operatora | Przebiegi powtórzone przez Operatora (r2), patrz data/. Powtórzenie przez Evaluatora pozostaje do decyzji orkiestratora. |

Zmienione pliki (allowlista OK): `gra/tools/live-harness-endturn.cjs`, `gra/tools/ai-economy-measure-run.cjs`, `gra/tools/ai-army-live-measure.cjs`, `dyspozycje/autobot/runs/R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1/**`. `git diff dc4149b70 -- gra/src gra/data | wc -l` = 0.

## Partie 60 tur (r2, po obronie) — baza dc4149b70 + kod obrony

Warunki (identyczne dla obu ścieżek): `--turns 60 --every 10 --pace wysoki --bypass 1 --hash 1 --difficulty trudny`; domyślna cywilizacja harnessu; bundle zbudowany z worktree (vite, poza repo, `/tmp`-free: scratchpad). Każdy bieg: `stop: null`, `endTurn: 60`.

| Ziarno | Ścieżka | Wynik | mapHash | Obsługi helpera (T) | Uwagi |
|---|---|---|---|---|---|
| 4242 | stara (`--endturn-helper 0`) | ukończona, T60 | 4631ba1b022dbec5 | — (dosypki nns: 3) | `data/r2-old-4242.*` |
| 4242 | helper (`--endturn-helper 1`) | ukończona, T60 | 4631ba1b022dbec5 | nns T21, T38, T55 | stateHash T2–T60 IDENTYCZNY ze starą (59/59); `data/r2-help-4242.*` |
| 1337 | stara | ukończona, T60 | 2db7cb6148c7648a | — (dosypki nns: 3) | `data/r2-old-1337.*` |
| 1337 | helper | ukończona, T60 | 4c21347af979b7fe | nns T20, T38, T53 | mapa INNA niż w starej ścieżce → stateHash rozjeżdża się od pierwszego zapisu; NIE PORÓWNYWALNE; `data/r2-help-1337.*` |

Hashe stanu per tura: `data/r2-hash-{old,help}-{4242,1337}.txt` (format `tura:hasz`).

Ustalenie o niedeterminizmie (zgodne z SEED1ND): ten sam ziarno 1337 dał DWIE różne mapy w dwóch przebiegach (2db7cb6148c7648a vs 4c21347af979b7fe) przy identycznych ustawieniach; ziarno 4242 dało tę samą mapę (4631ba1b022dbec5) w obu. Nie naprawiano (poza zakresem tematu).

## (a) LISTA BLOKAD (bez zmian względem r1, plus zakres)
Blokady obsługiwane przez `advanceTurn`: `offer`, `forcedPeace`, `nns`, `diploAudience`, `armyMerge`, `techNotice`, `battle` (szczegóły i haki: `10-operator-claude.md` (a)). W r2 w biegach helpera na grze wystąpiła wyłącznie blokada `nns` (3 na ziarno: 4242 T21/T38/T55, 1337 T20/T38/T53). `offer`, `forcedPeace`, `battle`, `diploAudience`, `armyMerge`, `techNotice`: 0 obsług w tych czterech biegach (oferta `offer` i `battle` wystąpiły w poprzedniej rundzie r1 na 1337 — patrz `10-operator-claude.md`).

## (b) advanceTurn + test
- Selftest: `node gra/tools/live-harness-endturn.cjs --selftest` → `SELFTEST ZIELONY (8)` (A–G).
- Limity bez zmian: `maxAttempts` 40, `maxPerType` 25, `turnTimeoutMs` 300 s.

## (c) Dwie partie 60 tur na bazie — patrz tabela wyżej.

## (d) Przepięcie bez regresji
- Przepięte harnessy (flaga opt-in, domyślnie stara ścieżka): `ai-economy-measure-run.cjs` (`--endturn-helper`, zmierzone na 4242 i 1337), `ai-army-live-measure.cjs` (`--endturn-helper`, tylko składnia; NIE ZMIERZONO na grze).
- Regresja na ziarnie 4242: ZERO różnic stateHash T2–T60 (59/59) między starą a helperową ścieżką. Na ziarnie 1337: NIE ZMIERZONO (różna mapa).

## TESTY (ta runda)
- `node gra/tools/live-harness-endturn.cjs --selftest` → `SELFTEST ZIELONY (8)`, exit 0.
- `node --check` na `live-harness-endturn.cjs`, `ai-economy-measure-run.cjs`, `ai-army-live-measure.cjs` → OK.
- `node ./node_modules/vite/bin/vite.js build` (gra/, poza repo: scratchpad) → exit 0, 18.9 s.
- Cztery biegi 60 tur (stara/helper × 4242/1337) → `stop: null`, `endTurn: 60`, pliki w `data/r2-*`.
- Bramki gry (`tsc`, `ai-test`) NIE uruchamiane: zero zmian w `gra/src`.

## BLOKADY
- Brak blokad kodu.
- NIE ZMIERZONO: (1) czerwony-przed na prawdziwej grze bez pomocnika (stara ścieżka przeszła 60 tur na obu ziarnach — to jest przeciwny wynik niż wymaga kryterium (b)); (2) porównanie ścieżek na 1337 (różna mapa); (3) uruchomienie `ai-army-live-measure.cjs --endturn-helper 1` na grze; (4) `kulturaReligiaLevel` na poziomie `trudny` (niejednoznaczne maksimum).
- Dziennik blokad: `r2-*.events.txt` (plik `.txt`, bo `.log` jest ignorowany przez git).

## RUNDY
2/5. Ostatni werdykt Evaluatora: FAIL (r1). Decyzja wymagana: brak (kryterium (b) czerwony-przed na grze i (c) porównywalność 1337 mogą wymagać decyzji orkiestratora, czy zaakceptować selftest atrapy jako czerwony-przed).

## UWAGI-DLA-ORKIESTRATORA
- Wniosek merytoryczny: w obecnej konfiguracji (bypass NNS, pace wysoki, trudny) stara ścieżka NIE urywa partii na ziarnach 4242/1337. Problem T12–T19 z R-WEB-AI-EMPTY-CITY…-Q1 r2 mógł wynikać z innego ustawienia (np. bez `--bypass 1`) lub innego ziarna; to nie jest wykazane tutaj.
- Niedeterminizm mapy na ziarnie 1337 (SEED1ND) zwiększa wiarygodność tematu SEED1ND; nie rozstrzygano.
- W summary helpera `gateActiveTurns` = 0 w plikach r2 (sprzed poprawki licznika) — patrz zarzut 7.
- Pliki `.events.txt` starej ścieżki są prawie puste (203 B), bo stara ścieżka nie zapisuje dziennika blokad (to nie jest błąd).

NASTĘPNY KROK: Evaluator (Sonnet): sprawdzić `data/r2-hash-*` (4242 identyczne), mapHash różne dla 1337, selftest (8/8) i decyzję o czerwonym-przed na grze; ewentualnie decyzja orkiestratora o drugim biegu 1337 przy tym samym ziarnie (niedeterminizm mapy może i tak to uniemożliwić).
DEPLOY/PUSH: NIE WYKONANO
