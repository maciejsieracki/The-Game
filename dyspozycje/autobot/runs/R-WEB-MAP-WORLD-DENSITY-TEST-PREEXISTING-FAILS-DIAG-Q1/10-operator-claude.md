# R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1 — Operator, runda 4/5 (Haiku)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1
GOAL: suwak „Pustynia” działa monotonicznie, „Normalnie” bez zmian; suwak „Rzeki” Dużo ≥ 1,05 × Normalnie (Mały i Standardowy).
BAZA/KANDYDAT: 1dabc73685d9b217504a5858574b39d7799cc5a8 (WORLDDENSITY-r3-fc). Pomiary bazy: aeda746fd (FALA 964 = dawne zachowanie pustyni).

## ZMIANY (zacommitowane w tym commicie)
- gra/src/map/newGameMapDefaults.ts: `DESERT_BAND_FILL_BY_TIER` (low 0,35 · medium 0,5 · high 0,65), `desertBandFillFromTier`, pole `desertBandFill` w `resolveWorldGenNumbers`.
- gra/src/map/gen-helpers.ts: `climateBandBaseTerrain`/`applyClimateBandsToHexes` — parametr `desertFill` (domyślnie 0,5); pas „desert” ustawia Pustynię dla `hash < desertFill`, reszta Równina (jak dawniej). Usunięty `continue` z r3.
- gra/src/map/generator.ts: przekazanie `wgn.desertBandFill` do `applyClimateBandsToHexes`.
- gra/tools/world-density-test.cjs: asercja rzek wzmocniona do ≥5% (`sumRivLow*1.05 <= sumRivMed && sumRivMed*1.05 <= sumRivHigh`). Nie osłabiona.
- Mechanizm pustyni: progi zagnieżdżone (hash<0,35 ⊂ hash<0,5 ⊂ hash<0,65), więc monotoniczność jest gwarantowana konstrukcyjnie.
- Parametry rzek: NIE zmienione względem r3 (tierCap Dużo = 6, riverMinPathLengthForTier Dużo = 35, siatka Dużo = 5). Patrz DECISION_REQUIRED.
- riverGridTraceMinLen (punkt 3 dispatchu): w zakresie `gra/tools` 11 śledzonych skryptów `.*.cjs` ma WŁASNĄ lokalną funkcję `riverGridTraceMinLen` (kopie bundli/diagnostyki); żaden nie importuje usuniętego pola. NIE ZMIENIANO (brak odwołań do usuniętego symbolu).
- Kabel kreator → generator (punkt 4): newGameFlow czyta `desert_density` (…2219–2226), `worldGenerationPresetFromLabels` → `worldDensity` → `resolveWorldGenNumbers` → `wgn.desertBandFill`. Potwierdzone czytaniem kodu, bez pomiaru w przeglądarce.

## POMIARY (surowe liczby z world-density-diag-measure, 5 ziaren: 1,7,42,99,2026)
Pustynia (heksy „Pustynia” w sumie 5 ziaren; per ziarno w nawiasie):
| Rozmiar | Mało | Normalnie | Dużo | Mało/Norm | Dużo/Norm | Baza aeda746 Normalnie |
|---|---|---|---|---|---|---|
| Mały | 347 (76,64,58,92,57) | 503 (105,99,90,128,81) | 652 (140,135,114,156,107) | 0,690 ✓ | 1,296 ✓ | 503 — IDENTYCZNE per ziarno |
| Standardowy | 729 (153,182,137,160,97) | 1048 (234,250,214,222,128) | 1349 (302,307,291,279,170) | 0,696 ✓ | 1,287 ✓ | 1050 (234,250,215,222,129) — różnica −2 heksy (ziarna 42, 2026) |

Rzeki (ścieżki rzeczne w sumie 5 ziaren, ten sam kod co r3 poza pustynią):
| Rozmiar | Mało | Normalnie | Dużo | Mało/Norm | Dużo/Norm |
|---|---|---|---|---|---|
| Mały | 1492 | 1740 | 1757 | 0,857 ✓ | 1,010 ✗ (wymagane ≥1,05) |
| Standardowy | 2397 | 2799 | 3049 | 0,856 ✓ | 1,089 ✓ |

Czas generowania (Mały, ziarno 1, bez obciążenia, 2–3 biegi sekwencyjnie): Normalnie 16,3–16,6 s (kandydat) vs 17,3–17,6 s (baza aeda746) — bez istotnej zmiany; Dużo 14,0–15,0 s. Standardowy: NIE ZMIERZONO na czysto (pomiary w tle były obciążone).

## WARIANTY RZEK DUŻO (wszystkie tylko na Dużo, Normalnie niezmienione; mierzone na Mały, 5 ziaren)
- minLen Dużo 35→20: Dużo 1765 (+1,5%) — za mało.
- tierCap Dużo 6→5: Dużo 1757 — ZERO efektu.
- siatka Dużo 5→4: Dużo 1772 (+1,8%); siatka 3: 1772 — za mało.
- +2 rundy feeder/topUp Dużo: Dużo 1757 — ZERO efektu (odrzucone).
- minLen Dużo 35→10: Dużo 1846 (+6,1% Mały), Standardowy Dużo 3087 (+10,3%) — SPEŁNIA próg rzek, ALE łamie river-interior-coverage-test (3 asercje czerwone, patrz TESTY).

## TESTY (kod z tego commita, minLen Dużo = 35)
- tsc --noEmit: 0 błędów.
- world-density-test: 30 pass / **1 fail** — jedyna czerwona: „rzeki sum (≥5%) low=1492 med=1740 high=1757" (wzmocniona asercja; wartości jak w tabeli). Pustynia ≥5%: PASS.
- river-interior-coverage-test: **98 pass / 0 fail** (zielone).
- river-mouth-gap-scaled 11/0; river-mouth-gap-enforce 4/0; river-coast-streams-q47b 12/0; river-sea-buffer 9/0; river-density 2/0; river-tree-proportion 88/0; climate-band-test PASS; logic-test 213/213; tech-tree 20/0; research 33/0; ai-unit-replace 45/0; combat 6/6; unit-power 6/0.
- MUTACJA (przywrócenie starego nadpisania / tierCap): NIE ZMIERZONO w tej rundzie (brak czasu na osobny bieg testu) — do zrobienia przy decyzji.
- Wariant minLen Dużo=10 (odrzucony, NIE w kodzie): river-interior-coverage 95/3 — FAIL „kontynenty 84×60 ziarno 42 rzeki=high śr. pokrycie 0,649 > 0,591+5%”; FAIL „ziemia 168×120 ziarno 42 rzeki=high pól rzek 930 > 1,35×665”; FAIL „ziemia 168×120 ziarno 7 rzeki=high pól rzek 1122 > 1,35×684 (×1,64)”.

## BLOKADY / DECYZJA WYMAGANA (DECISION_REQUIRED)
Normalnie „bez zmian” osiągnięte (Mały: identycznie; Standardowy: −2 heksy pustyni z 1050, przyczyna NIE ZBADANA — prawdopodobnie inny ruch RNG przez zmiany rzek z r3). Suwak pustyni działa (×0,69 / ×1,29–1,30).
Suwak rzek Dużo na MAŁYM nie osiąga +5% bez złamania testu pokrycia wnętrz. Warianty dla właściciela (jedno zdanie skutku):
- A) Dużo rzek: minLen 10 — Dużo na Małym +6%, na Standardowym +10%; ALE na mapie Ziemia 168×120 Dużo ma 1,4–1,6× więcej pól rzek (zmiana wyglądu Ziemi na Dużo) i na kontynentach 84×60 pokrycie wnętrz rośnie powyżej progu testu (test pokrycia czerwony 3/98). Wymaga zmiany progów testu pokrycia, czego ten temat nie robi bez decyzji.
- B) Dużo rzek: bez zmian (minLen 35, stan z r3) — Dużo na Małym tylko +1% względem Normalnie (suwak praktycznie płaski na małych mapach), Standardowy +9%; test rzek Dużo ≥5% czerwony do decyzji. (WARIANT W KODZIE TEGO COMMITA.)
- C) Inny parametr (np. nowy mechanizm lub dłuższa praca nad generatorem rzek) — NIE ZMIERZONO, poza zakresem tej rundy.
Rekomendacja orkiestratora: B do czasu decyzji właściciela (najmniejsza zmiana gry), z otwartym tematem na A albo C.

## NASTĘPNY KROK
Orkiestrator: (1) decyzja właściciela A/B/C dla rzek Dużo na Małym; (2) przy B — world-density-test zostaje czerwony na 1 asercji do czasu decyzji; (3) przy A — osobny temat na progi testu pokrycia wnętrz. Runda 5/5 zostaje niewykorzystana w tym temacie, chyba że orkiestrator zleci wariant A/C.
Mutacja i pełny pomiar czasu Standardowego: do wykonania w r5, jeśli zostanie zlecone.

RUNDY: 4/5 (zużyte 4) · ostatni werdykt: r3 FC PASS-WITH-NOTES · decyzja wymagana: rzeki Dużo Mały (A/B/C)
DEPLOY/PUSH: NIE WYKONANO
