# R-WEB-AI-GENERAL-CAMPAIGN-T6-FIELD-UNITS-DIAG-Q1 — raport Evaluatora, runda 1/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-AI-GENERAL-CAMPAIGN-T6-FIELD-UNITS-DIAG-Q1
GOAL: rozstrzygnąć błąd gry vs artefakt fixture'a dla bezrozkazowych jednostek polowych AI w 6. turze ataku kampanii z generałem.
KANDYDAT: 0cdfb9e84 (baza dc4149b7037d5f6e1d639f82aeb4b228c5def46c)

## ZMIANY-COMMIT
`git diff --name-only dc4149b70..0cdfb9e84` = wyłącznie `dyspozycje/autobot/runs/.../10-operator-claude.md`. Allowlista zachowana; zero zmian w grze i testach (brak osłabionych testów, brak zmian logiki poza zakresem).

## TESTY
- Bramki tsc / logic 213 / tech-tree 20 / research 33 / unit-replace / combat / unit-power / ai-test: NIE URUCHAMIANE — kandydat nie zmienia kodu, więc nie mają przedmiotu (wynik na bazie identyczny z bazą). Mutacja własna: niemożliwa (brak testu dowodowego).
- Niezależnie sprawdzone statycznie: (a) `gra/tools/generals-max-level.cjs` istnieje w `69ab52d2b` (refs/keep/GENTESTDEBT-fc), nie istnieje w `dc4149b70`; (b) config live `build.outDir` = stały `/tmp/civ-ai-general-war-campaign-live` (linia 486), test serwuje `${os.tmpdir()}/civ-ai-general-war-campaign-live-${TMPDIR_RUN_ID}` (linia 10) — rozbieżność potwierdzona.
- Ponowne uruchomienie testu live (61/7) przeze mnie: NIE_ZMIERZONO (brak node_modules w worktree; nie ma sensu bez zmiany kodu — raport Operatora nie rozstrzyga niczego, co wymagałoby odtworzenia).

## ZARZUTY
Patrz lista w zwrocie (1–5).

## BLOKADY
Brak werdyktu błąd/artefakt; krok (2) dispatchu (tabela tur 1–8) niewykonany.

## RUNDY
1/5, Evaluator: FAIL → wraca do Operatora (to samo ID).

## NASTĘPNY KROK
Runda 2 Operatora wg własnego §NASTĘPNY KROK, z użyciem `generals-max-level.cjs` z 69ab52d2b i zrzutem diagnostyki kampanii.

DEPLOY-PUSH: NIE WYKONANO
