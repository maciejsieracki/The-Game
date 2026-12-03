# R-WEB-GENERAL-RECRUITS-MARCH-AFTER-EOT-DIAG-Q1 — Evaluator, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; test-only)
TEMAT: R-WEB-GENERAL-RECRUITS-MARCH-AFTER-EOT-DIAG-Q1
GOAL: niezależna ocena kandydata 5b597a581 (baza dc4149b70): werdykt Operatora "ARTEFAKT TESTU, zero zmian gry".
ZMIANY-COMMIT: oceniany 5b597a5819bf167bdcd73fcefdbc3fab376577aa; własny commit = tylko ten raport.
Allowlista (git diff --name-only dc4149b70..5b597a581): 10-operator-claude.md, gra/tools/generals-purchase-runtime-test.cjs, gra/tools/generals-purchase-runtime.vite.config.ts. Zero zmian gra/src, gra/data.

## Odtworzone bramki (własne, surowe wyjście, na 5b597a581, gra/ po npm ci --ignore-scripts)
- tsc --noEmit: czysto (brak błędów)
- logic: 213/213; tech-tree: 20/0; research: 33/0; unit-replace: 21/21; combat: 6/6; unit-power: 6/0; iron-commander-stack-wait: ALL PASS; generals-limit-invariant: ALL PASS
- generals-purchase-runtime-test: 14 pass / 0 fail, exit 0
- Mutacja własna: production.ts:163 recruitFollowGeneralForOrder -> `return false` (rekruci panelu Armii nie idą do wodza). Wynik: FAIL "deferred flush assigned every march", FAIL "recruits hold their deferred marches...", potem TimeoutError. Test wykrywa realną regresję marszu rekrutów. Mutacja cofnięta (git checkout), worktree czysty.
- Diff testu: żadna stara asercja nie usunięta ani nie osłabiona; dodana asercja "marsze wstrzymane w miastach" + dodatkowy EOT; timeout ruchu 60 -> 180 s (uzasadniony pełnym EOT z AI). Fixture Taran(Siege) -> Wojownik (Siege odrzucany poza oblężeniem).

## Zarzuty
1. Allowlista: zmieniono gra/tools/generals-purchase-runtime.vite.config.ts, a dispatch dopuszcza `gra/tools/generals-*.cjs`. Operator sam to zgłosił; plik jest konfiguracją tego samego harnessu (jedyne miejsce probe). Do decyzji orkiestratora/FC (formalne naruszenie, merytorycznie uzasadnione).
2. Zasada testowania na maksimum: nie ustawiono poziomu maksymalnego (Trudny, koszty x4, rivers=Dużo, civTypesCount=14); helper generals-max-level.cjs nie istnieje w bazie. Ja również testowałem na ustawieniach probe (NIE_ZMIERZONO na maksimum). Mechanika marszu nie zależy od kosztu (probe ustawia skarbiec/manpower), ale formalnie niespełnione.
3. Krok 2 dispatchu (ręczne odtworzenie w panelu miasta, ?civTest=1) niewykonany; pomiar tylko przez probe. Probe przekazuje origin 'army', lecz bez rallyGeneralId, które realny callback (main.ts:5393) przekazuje; ścieżka panelu MIASTA (origin 'city' => followGeneral=false z założenia R-WEB-RECRUIT-FOLLOW-GENERAL-BY-ORIGIN-Q1) niepokryta testem. Wniosek "artefakt" dotyczy ścieżki panelu Armii.
4. Operator nie uruchomił bramek (uzasadnił brakiem zmian w gra/src); odtworzone przeze mnie, wszystkie zielone, zarzut bez skutku.
5. Nie ponowiłem na bazie dc4149b70 pierwotnego FAIL (Taran, harness 404 na złym katalogu); przyczynę 1 (outDir) potwierdza diff (--outDir DIST) i zielony przebieg, ale surowy log FAIL z bazy nie został przeze mnie zmierzony (NIE_ZMIERZONO).

Brak zarzutów blokujących; zarzuty 1-3 to uwagi dla FC.

UWAGI-DLA-ORKIESTRATORA: kandydat ABC (czy rekruci z panelu miasta mają iść do wodza) zgłoszony przez Operatora — decyzja gameplay, nie rozstrzygana tu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (HAIKU), potem Final Control (SONNET)
DEPLOY/PUSH: NIE WYKONANO
