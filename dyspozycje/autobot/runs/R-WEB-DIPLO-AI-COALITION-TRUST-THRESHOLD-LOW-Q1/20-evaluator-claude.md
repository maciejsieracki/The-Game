STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-TRUST-THRESHOLD-LOW-Q1
GOAL: koalicja AI przeciw liderowi przy niskim zaufaniu (<10/100) zamiast zerowego (Q128=B); prog w parametrze, rozpad ten sam prog.
ZMIANY-COMMIT: oceniany kandydat 029cb9320 (baza 886a4736a). Allowlista OK: 2 pliki docs, json params, wikiBundle.json, diplomacy-coalition.ts, diplomacy-coalition-test.cjs, 10-operator-claude.md. main.ts bez zmian (rel.zaufanie przekazywane surowo; prog liczy modul). Brak oslabionych testow, brak zmian logiki poza zakresem.
TESTY (wlasny przebieg, kandydat 029cb9320, npm ci --ignore-scripts):
 - tsc: jedyny blad eventViewport.ts(38,24) (znany)
 - logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6
 - diplomacy-test 149/0; ai-test 297/0; diplo-shared-war-cap 24/0; limit-exempt 26/0; diplomacy-war-limit-unit 57/0; diplo-shared-war-engine 36/0; alliance-war-call-saveload 7/0; shared-war-memory 674/0
 - diplomacy-coalition 33/0; wiki-rules-text-guard GREEN (23 fraz); wiki-no-dev-keys-guard GREEN
 - Mutacje wlasne: (M1) warunek zaufanie<=0 zamiast parametru -> 29 PASS/4 FAIL (wykryte); (M2) stala 10 w kodzie zamiast parametru -> 1 FAIL (test progu z parametru). Pliki przywrocone, worktree czysty.
ZARZUTY:
 1. POMIAR (krok 5 dispatchu) NIE WYKONANY: brak histogramu naturalnego zaufania AI, brak liczby tur spelnienia warunkow, brak czasu zawiazania/rozpadu koalicji, brak kontroli pasywnego gracza (ziarna 4242 i 7). Operator zglosil NIE ZMIERZONO; nie wiadomo, czy prog 10 jest osiagalny przy naturalnym zaufaniu 3-25. Wymaga rundy 2.
 2. Histereza: dispatch kazal wybrac i przetestowac brak migotania. Wybrano ten sam prog bez histerezy; test "brak migotania" dotyczy jednego ticku (5 trwa), nie sekwencji wahan wokol 10. Ryzyko migotania nie zmierzone w grze.
 3. Straznik wiki-rules-text-guard nie zawiera frazy nowego tekstu ("ponizej 10 ze 100"); dispatch (pkt 4) kazal dopasowac frazy straznika. Istniejace frazy przechodza, ale regresja do "zerowe Zaufanie" w opisie koalicji nie bylaby wykryta.
 4. Brak testu wiringu: zaden test nie sprawdza, ze tickDiploCoalition w main.ts przekazuje zaufanie nieobciete; zaufanie 5 -> koalicja przetestowane tylko na czystych funkcjach (Operator sam to zaznaczyl).
BLOKADY: brak techniczny; zarzut 1 jest merytoryczny (brak wymaganego pomiaru).
RUNDY: ocena rundy 1/5
NASTEPNY KROK: runda 2 Operatora: pomiar krok 5 + fraza straznika + sekwencyjny test braku migotania; decyzja A/B histerezy po pomiarze.
DEPLOY-PUSH: NIE WYKONANO
