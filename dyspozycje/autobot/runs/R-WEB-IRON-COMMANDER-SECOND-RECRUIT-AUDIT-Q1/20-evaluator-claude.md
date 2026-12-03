# 20-evaluator-claude — R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1 (runda 1/5, Evaluator)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnostyka, bez zmian kodu gry)
TEMAT: R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1
GOAL: niezależna ocena kandydata b123a1482 (baza d6752ee5c): odtworzenie / nieodtworzenie braku drugiego generała w Żelazie.
ZMIANY-COMMIT: kandydat b123a1482; `git diff --name-only` = 4 pliki: gra/tools/iron-commander-second-recruit-live-audit.cjs oraz runs/…/{10-operator-claude.md, V1-karta-generala-stolica.png, live-results.json}. Allowlista OK; gra/src i gra/data bez zmian (diff pusty); `git diff --check HEAD~1 HEAD` czysty.

## Własne odtworzenie (świeży przebieg harnessu, vite build -> Chromium, exit 0, bez pageerror)
Zgodne z raportem Operatora we wszystkich 6 wariantach:
- V1: zakup #2 przyjęty (kolejka 0->1, -176), #3 przyjęty (1->2), #4 przycisk wyłączony (1+2=3, zgodnie z limitem); po turach żywi 2, kolejka 1, przycisk wyłączony (2+1=3).
- V2: po zapisie/wczytaniu żywi 1, kolejka 1, zakup przyjęty.
- V3: oblężenie -> odrzucony, toast „Miasto jest oblężone — rekrutacja zablokowana”.
- V4: stos 30 -> zakup przyjęty.
- V5: brak Koszar -> brak karty, tekst „Dowódca jest rekrutowany w stolicy, gdy dostępna jest jednostka do werbunku.”
- V6: po zabiciu żywi 0, dwa zakupy przyjęte.
Kod: generals.ts `canRecruitGeneral` = żywi+kolejka < generalLimitForEra(era) (limit = era) — zgodnie z tabelą. tsc --noEmit: exit 0 (brak zmian kodu gry, więc bramki referencyjne nie dotyczą diffu; nie uruchamiano). Mutacji nie wykonano: temat diagnostyczny bez testów dowodowych (NIE_ZMIERZONO).

## Zarzuty (niedomknięcia zakresu; żaden nie obala wniosku NIE_ODTWORZONO)
1. Dispatch (2): „generał w kolejce w innym mieście” (V7) NIE_ZMIERZONO — wariant wskazany wprost w zadaniu; brak próby obejścia (np. bezpośrednie wstawienie do kolejki innego miasta przez hak testowy). Dowód: 10-operator-claude.md tabela V7, live-results.json notMeasured.
2. Poziom maksymalny ustawień (trudność Trudny, koszty x4, barbarzyńcy, rzeki 9, civ 14) NIE_ZMIERZONO — naruszenie stałej zasady testowania; uczciwie zadeklarowane, ale pomiar odbywa się na Normalnym. Dowód: live-results.json notMeasured.
3. Era Żelaza nie zweryfikowana w harnessie: `results.era` = null, `meEra` = null we wszystkich wariantach (rerun potwierdza); era wnioskowana wyłącznie z etykiety „/ 3”.
4. Strona NARODZIN (canSpawnQueuedGeneral, main.ts ~8398) niezmierzona: trzecie zrodzenie zablokowane bitwą playtestu; nie sprawdzono narodzin generała przy pełnym stosie stolicy (V4 testuje tylko zakup, nie spawn). To główny niezbadany kandydat na „nie pojawia się drugi generał”.
5. V5 myli dwa warianty z dispatchu: „brak Koszar” nie jest równoważny „brak jednostki w odblokowanych” (przy zapasie/sile roboczej/dostępności jednostki bramki z dispatchu: siła robocza, zapas — niezbadane).
6. Raport Operatora podaje `git diff --check` jako „do wykonania” — niepotwierdzone w raporcie (Evaluator wykonał: czysto). Drobne.

## NASTĘPNY KROK: Obrona -> Final Control; ewentualna runda z hakiem V7/spawn przy pełnym stosie i bramkami siły roboczej/zapasu, albo oczekiwanie na zapis właściciela.
DEPLOY/PUSH: NIE WYKONANO
