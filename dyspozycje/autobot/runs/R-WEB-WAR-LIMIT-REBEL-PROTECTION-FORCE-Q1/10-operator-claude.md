# R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1
GOAL: Ustalić dynamicznie, czy wojna wymuszona z ochrony rebeliantów (triggerRebelProtectionWarConsequence → ownerDeclareWarOn z force=true) może przekroczyć limit wojen naturalnych (maxWojenNaturalnych=1), oraz czy jest to zamierzone.
ZMIANY/COMMIT: allowlista: `gra/tools/war-limit-rebel-force-live.cjs` (nowy harness Chromium), `dyspozycje/autobot/runs/R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1/**` (ten raport + `evidence/warlimit-force-run3.json`). Zero zmian w `gra/src` i `gra/data`, zero zmian w `civ-test-hooks.ts` (nie był potrzebny, patrz niżej). Commit: patrz sekcja DEPLOY/PUSH.
TESTY: Dynamiczny przebieg w żywym Chromium (headless, `?playtest=mapa`, świeży profil, bundle vite zbudowany poza repo do katalogu tymczasowego, usunięty po teście). Wynik JSON: `evidence/warlimit-force-run3.json`. Liczby z surowego JSON:
- Przed zdarzeniem: X (zdobywca, syntetyczny AI id 1001) ma 0 wojen; po realnej naturalnej wojnie X↔gracz (0) ma 1 wojnę naturalną.
- KONTROLA (niewymuszona deklaracja X→A, id 1): odrzucona przez limit, log konsoli `[war-limit] tura 1: odmowa wojny naturalna 1001->1 (limit wojen)`, para X↔A pozostaje `neutralni`. Limit działa dla ścieżki zwykłej.
- Ścieżka wymuszona: miasto A (id 1) zbuntowane, okno ochrony 20 tur (`rebelState=true`, `rebelPreviousOwnerId=1`), przejęte przez X lejkiem 2 (`captureViaBattle` → `captureCityWithoutBattle`, która wywołuje `triggerRebelProtectionWarConsequence`). Po przejęciu: miasto `ownerId=1001`, `rebelState=false`; para X↔A = `wojna`, typ `naturalna`.
- **Wojny naturalne X po zdarzeniu: 2 (limit 1) → limit przekroczony.** Wojny łącznie: 2, epoki: 0.
- Konsola: jedyny błąd/log to odmowa z kontroli; brak `pageerror`.
BLOKADY:
- Nie testowano wojny epoki jako drugiej składowej limitu (1 epoki + 1 naturalna): sandbox nie ustawia wojny epoki dla pary; limit naturalny wystarczył do rozstrzygnięcia.
- Zdobywca X to syntetyczny AI (`pickTwoAiOwners().b`, bez miast) — standard harnessu `?playtest=mapa`, nie realny AI rozgrywki. Wynik dotyczy logiki bramki, nie częstości zdarzenia w prawdziwej grze.
- Pomiar w turze 1 (bez `endTurn`); nie sprawdzono, czy limit wróci przy kolejnych turach.
- Poziomy ustawień maksymalnych (trudność Trudny, dyplomacja, barbarzyńcy, koszty x4) NIE ZMIENIANE: harness playtest nie wystawia ich w tej ścieżce i nie sprawdzono, czy ta bramka od nich zależy (`warLimitPermits` czyta tylko flagę i parametry JSON). NIE_ZMIERZONO na poziomie maksymalnym.
- Test wykonany na ustawieniach domyślnych bramki limitu z `data/diplomacy-war-limit-params.json` (`limitWojenAktywny=true`, max 1/1).
- Nie testowano `declareWarAfterTruce` (main.ts ok. l.13251), wskazanego w poprzedniej rundzie jako niezbadanego.
- Wymóg „?civTest=1 / hak w civ-test-hooks.ts”: niepotrzebny. Istniejące hooki `__rebelProtectionTestDebug`, `__truceTestDebug`, `__peaceRulesTestDebug`, `__truceSaveLoadTestDebug` wystarczyły. Allowlista `civ-test-hooks.ts` nie została użyta.

RUNDY: 1/5
NASTĘPNY KROK: Orkiestrator: (1) rozstrzygnięcie intencji (pytanie ABC, patrz niżej); (2) jeśli błąd potwierdzony — osobny temat naprawczy R-WEB-WAR-LIMIT-REBEL-FORCE-BYPASS-FIX-Q1 z wyborem wariantu.

## Rozstrzygnięcie: BŁĄD GRY (kandydat potwierdzony dynamicznie; intencja nieudokumentowana)

Minimalna ścieżka (plik:linia, gra/src/main.ts):
- l.14515 `ownerDeclareWarOn`: `if (!force && !isMe(attackerId) && !warLimitAllowsDeclaration(attackerId, defenderId, 'naturalna')) return;` — przy `force=true` bramka limitu jest pomijana w całości.
- l.14576 `triggerRebelProtectionWarConsequence`: `ownerDeclareWarOn(newOwner, rebelPrevOwnerId, true, 'wymuszona_inna')`.
- wywołania: l.19284 (lejek oblężenia) i l.41689 (lejek 2, `captureCityWithoutBattle`).
- Wojna wymuszona dostaje tag `naturalna` (linia po l.14580), więc liczy się do limitu zdobywcy i obrońcy, ale nie przechodzi przez bramkę.

Przeciw „zamierzonemu wyjątkowi”: `gra/src/game/diplomacy-war-limit.ts` opisuje limit bez żadnego wyjątku dla wymuszeń (nagłówek, `warLimitAllows`); komentarz `ownerDeclareWarOn` („bez wymuszenia”) mówi o pominięciu guardu pokoju i limitu, ale nie uzasadnia wyjątku. W dispatchach i rejestrze nie znaleziono wpisu o wyjątku limitu dla wojny z ochrony rebeliantów (`git grep` po „wymuszon”, „force”, „limit”, „ochron”). Wiki/UI nie sprawdzono (NIE_ZMIERZONO).

Za „zamierzonym”: samo `!force` w bramce wygląda na świadomy wybór, więc intencja nie jest rozstrzygnięta kodem. Ostateczne rozstrzygnięcie należy do właściciela.

Konsekwencja dla gry (do pytania ABC, sformułowanie orkiestratora): gdy zdobywca ma już jedną wojnę naturalną, zdobycie zbuntowanego miasta w oknie ochrony wciąga go w drugą wojnę naturalną z byłym właścicielem; czy ma to być dopuszczone (wyjątek) czy zablokowane (wojna nie wybucha, miasto przechodzi bez wojny)?

## Odpowiedź na zarzuty z poprzedniej rundy (kandydat statyczny → dynamiczny)

Poprzedni status „kandydat statyczny, NIE potwierdzony” zostaje potwierdzony dynamicznie na ścieżce lejka 2 w scenariuszu z jedną natychmiastową wojną naturalną zdobywcy.

## Notatki

- Ścieżka oblężnicza (`resolveSiegeSurrender`) nie zadziałała w scenariuszu: `areEnemyOwners` wymaga stanu `wojna` z rebeliantami (-99), a tego nie ustawiono. Wynik poprawnie pokazuje lejek 2; lejka oblężniczego nie potwierdzono dynamicznie.
- Pierwsze próby harnessu pokazały, że w sandboksie gracz i AI 1 startują w `wojna`; bez zakończenia tej wojny gracz jako obrońca miał już 1 wojnę naturalną i limit blokował S1. Setup: `__peaceRulesTestDebug.endWarByPeaceForTest(0,1)`. Nie zmienia to logiki gry.

## Próby (co odtworzono i co nie)
- Run 1 (`warlimit-force-run1`): błąd w harnessie (`dumpDiploState` nie tam, gdzie oczekiwano) — nie liczy się.
- Run 2: S1 odrzucona przez limit, bo gracz był w wojnie z AI 1 (obrońca również liczony) — diagnoza, nie wynik.
- Run 3 (`evidence/warlimit-force-run3.json`): wynik końcowy, patrz TESTY.

UWAGI-DLA-ORKIESTRATORA:
- Kandydat poprawki (do decyzji, nie zrobiony): albo (a) zachować bramkę limitu także dla `force=true` przy wojnie wymuszonej (wojna nie wybucha, miasto zostaje przejęte bez wojny), albo (b) jawnie udokumentować wyjątek w `diplomacy-war-limit.ts` i ustawić test regresji limitu. Wybór (a)/(b) to decyzja o grze.
- Istniejący test `gra/tools/rebel-protection-live-test.cjs` (sekcja C/D) używa `captureViaSiegeSurrender` przy rebelach (-99) bez wojny; wygląda na to, że lejek oblężniczy wykonuje się tylko przy wojnie z -99. Nie badałem, czy tamten test w ogóle przechodzi — do sprawdzenia przez orkiestratora.
- `declareWarAfterTruce` (main.ts ok. l.13251) nadal nie zbadany.
- Zakaz `npm run build`/`dev` respektowany: bundle zbudowany `node ./node_modules/vite/bin/vite.js build --outDir <tymczasowy katalog>`, zależności `npm ci --ignore-scripts` w worktree. Tymczasowe pliki usunięte.

DEPLOY/PUSH: NIE WYKONANO
