# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — raport Evaluatora (runda 2/5)

STATUS: FAIL
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: rozstrzygnąć ZMIERZENIEM: błąd AI vs artefakt scenografii.
ZMIANY/COMMIT: oceniany kandydat 6bf6e1c46a4ef9080fc97a5d5faef92819b14cba (baza af5a25902). `git diff --name-only` = 10-operator-claude.md, 6 plików data/r2-*.json, gra/tools/ai-war-noattack-diag-live.cjs. Allowlista zachowana; zero zmian gra/src, gra/data, WERSJE.md. Zero osłabionych testów (nie zmieniono żadnego testu).

## Zarzuty
1. Brak werdyktu (kryterium binarne niespełnione): Operator sam pisze "Werdykt końcowy NIE ZAPADA"; STATUS: BLOCK. Wymagany jawny werdykt błąd/artefakt z dowodem nie istnieje.
2. Kontrola naturalna >=20 tur NIEWYKONANA: ziarno 777 T1–T21 bez wojny (0 ataków na gracza — to nie kontrola braku ofensywy, bo wojny nie było); ziarno 4242 tylko T1–T12 (r2-ctrl-4242-t12-stall.json, stall T12 = oferta handlowa AI, harness bez auto-odpowiedzi), T13–T30 brak. Dispatch wymagał T3–T30 z wojną AI↔gracz; Operator uznał kontrolę za "niewykonalną" zamiast spróbować wariantu.
3. Okno T6+ scenariusza 777 niezmierzone: gameOver po utracie jedynego miasta (data/r2-scen-777-t7-stall-warn.json: stallEndTurnWarn=["[EndTurn] blocked: gameOver"], capOwner=1, meCities=0). Scenariusz 777 nie odpowiada na pytanie o tury 6–12; scenografia nie została zmieniona (np. drugie miasto/garnizon gracza).
4. Sedno pytania otwarte dla 4242: w T5–T10 jednostki AI przy pustej stolicy gracza (capOwner=0) wydają tylko `move` i odchodzą (r2-scen-4242-t10.json aiCmds T5–T9). Operator tłumaczy "brakiem celu", ale NIE zmierzył, dlaczego AI nie przejmuje pustego miasta (brak diagnozy applyCityCaptureToMap / canCaptureCityWithoutBattle); kandydat błędu tylko zgłoszony.
5. Niespójność liczbowa: raport podaje T4 "777: 2 ataki AI; 4242: 1 atak". Dane obu przebiegów w wierszu T5 mają identyczne hpDrops {me:0, ai:1, kills:{me:2, ai:0}}; w aiCmds 4242 jest jeden rozkaz `attack`. Liczba "ataków" nie jest polem zmierzonym, lecz wnioskiem; etykiety tur w tabeli (snapshot przed endTurn) są przesunięte względem tego, kiedy ataki zachodzą.
6. Cytowanie źródeł: tabela 777 oparta o r2-scen-777-t12-prev.json, w którym capOwner/meCities nie istnieją; capOwner=1 pochodzi z innego przebiegu (r2-scen-777-t7-stall-warn.json). Raport tego nie rozróżnia.
7. Raport deklaruje zmianę ai-war-noattack-patch-bundle.cjs, ale diff af5a259..6bf6e1c zmienia WYŁĄCZNIE ai-war-noattack-diag-live.cjs. Dispatch zakazywał "esbuild poza repo" (bundle z vite build); raport przyznaje esbuild do katalogu poza repo, bez SHA/MD5 użytego bundla.
8. Poziom maksymalny niepotwierdzony: raport sam pisze, że helper generals-max-level.cjs "NIE ZMIERZONO"; MAX_PARAMS ma mapę Małą — że to maksimum, nie wykazano (stała zasada testowania).
9. Doładowanie skarbca (topups 2 / 1) zmienia stan scenariusza bez dowodu, że nie wpływa na decyzje AI; brak przebiegu porównawczego bez doładowania (a przyczyny zatrzymań, gameOver i oferta handlowa, doładowania nie wymagały).
10. Bramki (tsc, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, ai-test) nie odtworzone przez Evaluatora: worktree bez gra/node_modules, brak Chromium/pomiaru na żywo — NIE ZMIERZONO. Kandydat nie zmienia gra/src (diff), więc bramki nie były wymagane; własna mutacja nie dotyczy (brak testów dowodowych/kodu gry) — NIE ZMIERZONO.

## Co jest w porządku
- Allowlista zachowana, zero zmian logiki gry, brak osłabionych testów.
- Przyczyny zatrzymań tury zgodne z danymi surowymi (777: gameOver; ctrl 4242: oferta handlowa AI).
- Dane surowe zacommitowane.

## TESTY
Analiza surowych JSON-ów (aiNear/meNear/aiCmds/hpDrops) i diffu narzędzia. Bramki gry i pomiar na żywo NIE uruchamiane (zob. zarzut 10).

## BLOKADY
Brak werdyktu (zarzuty 1–4); środowisko Evaluatora bez npm ci.

## RUNDY
Ocena rundy 2/5.

## NASTĘPNY KROK
Runda 3/5 (ten sam ID): auto-odpowiedź na ofertę handlową w harnessie; scenografia z zapasowym miastem gracza, by gra trwała do T12; pomiar mechanizmu przejęcia pustego miasta; kontrola >=20 tur z wojną; maksimum helperem generals-max-level.cjs; tabela z policzonymi atakami per tura.

DEPLOY/PUSH: NIE WYKONANO
