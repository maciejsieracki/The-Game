# R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1 — Evaluator (Claude), runda 1/5

STATUS: FAIL
DOMAIN: INFORMATIONAL (zmiany wyłącznie w gra/tools; gra/src niezmienione)
TEMAT: R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1
GOAL: każdy z pkt (1)–(6) ma werdykt: naprawiony test (zielony, nie osłabiony) albo uzasadnione „przedistniejąca/poza zakresem” z dowodem baza vs main.
ZMIANY-COMMIT: oceniany kandydat 5a47ca51b na bazie dc4149b70. Allowlista OK: `git diff --name-only` = 4 pliki gra/tools (ai-general-war-campaign-live, army-panel-general-label-multiselect, general-quick-follow-action, generals-purchase-runtime), nowy generals-testdebt-static-test.cjs, run/10-operator-claude.md. Zero zmian gra/src, gra/data, WERSJE.md.

## Bramki odtworzone samodzielnie (czyste npm ci --ignore-scripts, worktree odłączony na 5a47ca51b)
- tsc --noEmit: exit 0
- logic-test: 213/213 OK
- tech-tree: 20 pass / 0 fail; research: 33/33
- unit-replace-test: 21/21; combat: 6/6; unit-power: 6 pass / 0 fail
- iron-commander-stack-wait: ALL PASS; generals-limit-invariant: ALL PASS
- iron-commander-stack-wait-live (vite build --outDir /tmp/claude-0/evb): ALL PASS (22)
- generals-testdebt-static: 6/6 PASS
- army-panel-general-label-multiselect: 11/11 PASS; general-quick-follow-action: 20/20 PASS
- generals-purchase-runtime: exit 1 — 10 PASS, FAIL „end-turn recruitment ... deferred flush assigned every march”, potem TimeoutError
- ai-general-war-campaign-live: exit 1 — 61 PASS / 7 FAIL (szósta tura ataku: rozkazy/ruch/trace pola)

## Własna mutacja (na kopii main.ts, przywrócona)
- Usunięcie ostatniego `notifyGeneralPurchaseStackWarning(cityId, accepted);` -> static test 5 pass / 1 fail (czerwony, jak trzeba).
- Zdjęcie bramki `isCivTestEnabled` z bloku __frozenTestDebug -> FAIL pkt 5. Strażnik nie jest pusty.
- Dowód bazy: generals-purchase-runtime na src/data z 63eb95cce (przed FALĄ 957) z testem kandydata: ten sam FAIL (10 PASS + ten sam FAIL) -> pkt 1a rozbieżność przedistniejąca względem FALI 957. Dla 1b baza NIE ZMIERZONA przeze mnie.

## Zarzuty
1. Pkt 1a (generals-purchase-runtime) nie jest zielony: nadal FAIL (marsze rekrutów = null po EOT), kończy timeoutem. GOAL wymaga naprawy albo uzasadnienia z dowodem na bazie; raport Operatora podaje „NIE ZMIERZONO” dla bazy (mnie udało się dowieść przedistnienia na 63eb95cce, ale to nie zamyka punktu w raporcie Operatora).
2. Pkt 1b (ai-general-war-campaign-live) nie jest zielony: 61/7, wszystkie FAIL w szóstej turze ataku. Brak porównania z bazą (63eb95cce) -> brak dowodu „przedistniejąca vs regresja FALI 957”. Dyspozycja (a) wymagała uruchomienia na obu SHA; niewykonane.
3. Pkt 4 (testy na maksymalnym poziomie: trudność Trudny, koszty Wysoki x4, wg ZASADY TESTOWANIA) niewykonany — Operator sam zapisał „NIE WYKONANO”.
4. Zmiana fixture'a Taran -> Wojownik w generals-purchase-runtime-test.cjs (oba miejsca) zmienia scenariusz testu (partia Taran/Siege nie jest już pokrywana) i nie rozwiązała FAIL; uzasadnienie nie ma dowodu w raporcie (brak wyniku sprzed zmiany fixture'a). Ryzyko osłabienia pokrycia bez zysku.
5. Pkt 3: asercja `syncGeneralMarchTargets(true);` zgodna z kodem (main.ts ~36896) — OK, ale deklarowana „przedistniejąca” rozbieżność na 63eb95cce nie została zmierzona, więc werdykt pkt 3 bez dowodu bazy.
6. Uwaga drobna (nieblokująca): test statyczny pkt 5 łapie tylko sygnaturę `removeAt: (q: number, r: number, n: number)`; wyciek hooka o innej sygnaturze nie byłby wykryty.
7. Kryterium binarne („tabela pkt 1–6 z werdyktem baza vs main”) niespełnione dla pkt 1, 3, 4; Operator zakończył BLOCK.

## UWAGI-DLA-ORKIESTRATORA
- Pkt 2, 5, 6 zielone z czerwoną mutacją; pkt 3 zielony. Pkt 1a/1b to prawdopodobnie realne błędy/rozbieżności gry (marsz rekrutów do wodza po EOT z panelu armii; kampania AI z generałem w 6. turze) — osobne tematy R-WEB-*, nie ten temat testowy.
- Dowód bazy 1a: ten sam FAIL na src z 63eb95cce.

RUNDY: 1/5
NASTĘPNY KROK: Operator r2: pomiar 1a/1b na 63eb95cce vs dc4149b70 (tabela), pkt 4 na maksymalnych poziomach, uzasadnienie Taran->Wojownik.
DEPLOY/PUSH: NIE WYKONANO
