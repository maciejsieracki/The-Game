# R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1 — Final Control (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1
GOAL: Niezależny werdykt: czy wojna wymuszona z ochrony rebeliantów (force=true) omija limit wojen naturalnych — dowód dynamiczny.
ZMIANY/COMMIT: kandydat 28d474f6abe4a17b76cd797b82ced76ac434f3d4; `git merge-base --is-ancestor 4aadd3f01 28d474f6a` = OK. Diff względem bazy: 4 pliki, +533/-0 (10-operator, 30-obrona, evidence/warlimit-force-run3.json, gra/tools/war-limit-rebel-force-live.cjs). Zero zmian w gra/src, gra/data, civ-test-hooks.ts — allowlista zachowana. Commit podpisany standardowo.
TESTY (surowe wyjścia, gra/, npm ci --ignore-scripts):
- npx tsc --noEmit: exit 0 (0 błędów)
- logic-test 213/213; tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6 pass 0 fail (wszystkie exit 0)
- node --check harnessu: exit 0
- WŁASNY PRZEBIEG harnessu (Chromium headless, świeży build vite poza repo, usunięty po teście): natural_X_po_S1=1, kontrola S2 (niewymuszona X→A) odrzucona przez limit (log "[war-limit] tura 1: odmowa wojny naturalna 1001->1"), natural_X_po_wymuszeniu_S3=2, limit_przekroczony=true — identycznie jak evidence/warlimit-force-run3.json operatora (odtworzono niezależnie).
- Kod: main.ts l.14515 `if (!force && !isMe(attackerId) && !warLimitAllowsDeclaration(...)) return;` oraz l.14576 `ownerDeclareWarOn(newOwner, rebelPrevOwnerId, true, 'wymuszona_inna')` potwierdzone.
ZARZUTY EVALUATORA:
1. Poziomy maksymalne nie ustawione — ODDAL (uwaga). Naruszenie zasady testowania przyznane przez obronę; bramka limitu czyta tylko flagę i parametry JSON (diplomacy-war-limit.ts), brak dowodu zależności od trudności. NIE_ZMIERZONO na poziomach maksymalnych.
2. Nieaktualny komentarz harnessu — NAPRAWIONE w 28d474f6a (komentarz mówi o captureViaBattle / lejku 2); zweryfikowane w pliku.
3. Wąski zasięg (brak wojny epoki, lejka oblężniczego, tura 1, syntetyczny zdobywca) — ODDAL. Wniosek poprawnie zawężony do bramki, nie do częstości w grze.
4. Gracz jako atakujący pomijany przez bramkę (isMe) — ODDAL jako fakt do pytania ABC (limit dotyczy tylko AI w ścieżce zwykłej).
Żaden zarzut nie wymaga NAPRAW (FAIL): kryterium binarne dispatchu (JSON wojny przed/po z wywołanej ścieżki force) spełnione.
WERDYKT MERYTORYCZNY: potwierdzony dynamicznie fakt — wymuszona wojna z ochrony rebeliantów podnosi liczbę wojen naturalnych zdobywcy do 2 (limit 1), podczas gdy zwykła deklaracja jest blokowana. Błąd czy zamierzony wyjątek — decyzja właściciela (brak dokumentacji wyjątku w kodzie/rejestrze wg operatora; wiki/UI NIE_ZMIERZONO).
BLOKADY: poziomy maksymalne, wojna epoki, lejek oblężniczy (l.19284), declareWarAfterTruce, kolejne tury — NIE_ZMIERZONO.
RUNDY: 1/5
NASTĘPNY KROK: Orkiestrator integruje dokumentację/harness (bez zmian gry), redaguje pytanie ABC wg ZASAD (wojna nie wybucha, miasto przechodzi bez wojny / wyjątek zamierzony i udokumentowany; uwzględnić, że limit dotyczy tylko AI), po ECHO ewentualny temat naprawczy.
UWAGI-DLA-ORKIESTRATORA: lejek oblężniczy nietestowany dynamicznie (wymaga wojny z -99); rebel-protection-live-test.cjs sekcje C/D do sprawdzenia; declareWarAfterTruce niezbadany.
DEPLOY/PUSH: NIE WYKONANO
