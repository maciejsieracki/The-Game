# Evaluator (Claude, runda 1/5) — R-BITWA-DEAD-UNIT-DISAPPEARS-Q2

STATUS: FAIL (kryterium binarne dispatchu niespełnione; wynik nie jest werdyktem końcowym)
DOMAIN: GAME
TEMAT: R-BITWA-DEAD-UNIT-DISAPPEARS-Q2
GOAL: Domknąć luki (auto:siege, ręczna bitwa bez skip, _skipInstantFallback, etykiety DOM/roster, duch szyku) i dać wynik z żywej gry per tryb.
ZMIANY/COMMIT: oceniany kandydat d7006c85b (baza d6752ee5c). `git diff --name-only` = jeden plik: dyspozycje/autobot/runs/R-BITWA-DEAD-UNIT-DISAPPEARS-Q2/10-operator-claude.md. Allowlista OK; brak zmian gra/src, gra/data, WERSJE.md, gra-robocza, rust-port; brak osłabionych testów (kod nietknięty).

## TESTY (własne, na d7006c85b, gra/node_modules przez npm ci --ignore-scripts)
- npx tsc --noEmit: exit 0, 0 błędów
- logic-test 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0 (wszystkie exit 0)
- battle-dead-unit-e2e-browser-test (skip, manualskip, midskip, skip:siege): 0 naruszeń, 0 błędów strony. skip: 38 zabić, orphanMax 0; manualskip: 45; midskip: 33; skip:siege: 7 (remis PAT). Liczby różnią się od tabeli Operatora (42/33/36/9) — przebiegi nie są deterministyczne.
- Własna mutacja (E2E_MUTATE=1, skip): WYKRYTA — 56 naruszeń, orphanMax 5, deadVisible 14, deadAttached 14, exit 1. Testy dowodowe mają zęby.
- battle-dead-unit-disappearance-browser-test: exit 1, "browser audit failed", melee/missile/volley z damage 0 i hp 1 (odtworzone). Zatwierdzony w repo evidence/browser-audit.json na bazie zawiera damage 5/2 i dead:true (zielony) — regresja względem zapisanego dowodu potwierdzona.
- Po testach: evidence przywrócone do git, pliki tymczasowe usunięte; moich procesów Chromium nie zostało.

## ZARZUTY
1. Kryterium binarne niespełnione: dispatch wymaga wyniku z żywej gry (liczba naruszeń, JSON) dla KAŻDEGO wymienionego trybu "brak niezbadanych trybów poza jawnie uzasadnionymi". W raporcie 10-operator-claude.md (sekcje "TESTY", "Ocena binarna") NIE_ZMIERZONO: ręczna bitwa bez skip, auto:siege (0 zabójstw, TIMEOUT 500 s i 120 s), _skipInstantFallback, etykiety DOM/roster po śmierci w pełnej grze, duch szyku/stosu. Uzasadnienia ("wymaga osobnego tematu", swiftshader 2 fps) są wyjściem poza zakres rundy, nie wynikiem — np. ręczny harness został napisany, nie działał i został usunięty bez śladu w evidence; auto:siege nie spróbowano przyspieszyć (nohup + dłuższy limit zgodnie z dispatchem "długie pomiary: nohup … i odpytywanie pliku").
2. Maksymalny poziom ustawień (trudność Trudny, koszty x4, rzeki=9, civTypesCount=14 itd.) niezastosowany; raport przyznaje "NIE_ZMIERZONO dla tego wymiaru", ale nie wypróbowano harnessu na pełnej grze (np. bitwa przez ścieżkę gry zamiast presetu buildTestArmies), więc zasada testowania właściciela z 2026-11-26 niespełniona.
3. Regresja bramki dowodowej nierozpoznana: disappearance-browser-test jest czerwony na bazie (potwierdzone przeze mnie), a Operator ani nie zdiagnozował przyczyny (precondition harnessu Math.random=0/zasięg vs zmiana _singleBlow w gra/src/battle/battleScene.ts), ani nie odróżnił regresji gry od regresji testu. Przy czerwonej bramce tematu status PASS-WITH-NOTES jest zawyżony; dispatch nakazywał PASS-WITH-NOTES tylko dla znalezionego, opisanego naruszenia (plik:linia + kandydat poprawki), a tu nie ma ani naruszenia, ani wyjaśnienia czerwieni.
4. Zrzuty: raport deklaruje "OBEJRZANE", jednocześnie opisując je jako rozmazane (piksele 0,1) i HUD 28/28 nieodświeżony — nie dowodzą niczego wizualnie; dispatch wymagał obejrzenia zrzutów jako dowodu. Brak zrzutu z poziomu etykiet/rosteru po śmierci.
5. Niedokładność liczb: tabela raportu (skip 42, auto 36, manualskip 33, midskip 36, skip:siege 9) nie odpowiada powtórzeniu (38/45/33/7), a kolumna "czas" ma puste pola ("—"); brak zapisanych JSON przebiegów tego Operatora w evidence (evidence przywrócono do stanu git), więc liczby w raporcie nie mają artefaktu. Zasada: liczby z surowego wyjścia z dowodem.
6. (Uwaga niższa) Pozycja "brak naruszeń" opiera się na tych samych harnessach i presetach co Codex (to samo pokrycie auto/skip/manualskip/midskip/skip:siege) — nowych zmierzonych trybów względem Codexa: zero. Runda nie zwiększyła wiedzy o zgłoszonym duchu poza potwierdzeniem czerwieni bramki.

## BLOKADY: brak (infra OK, podpis commitu działa)
## RUNDY: 1/5
## NASTĘPNY KROK: Obrona Operatora (Haiku) na zarzuty 1-6; Final Control rozstrzyga. Rekomendacja Evaluatora: runda 2 z (a) diagnozą czerwieni disappearance-testu, (b) harnessem ręcznej bitwy przez manualBattle.ts z artefaktem JSON, (c) auto:siege w nohup z checkpointami.
DEPLOY/PUSH: NIE WYKONANO
