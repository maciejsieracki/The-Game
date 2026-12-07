STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NEWGAME-WIZARD-STONE-AGE-OPPONENTS-LIMIT-NOTICE-Q1
GOAL: napis w kreatorze o limicie rywali w Epoce Kamienia (N z danych, M = N-1), bez zmiany liczby rywali (Q104=C).
ZMIANY/COMMIT: kandydat f61bbf53e (baza 1624c14c7; merge-base --is-ancestor = TAK). git diff --stat: 4 pliki, +257/-0: gra/src/ui/newGameFlow.ts (+30, funkcja stoneAgeRivalsLimitNotice + podpiecie w renderSettStep), gra/tools/newgame-stone-age-opponents-notice-test.cjs (nowy), runs/<ID>/10-operator-claude.md, 30-obrona-claude.md. Allowlista zachowana; brak zmian civs.json/rosteru/liczby rywali/gra-robocza/WERSJE.md. git diff --check czysty.
TESTY (własne, na f61bbf53e, surowe wyjście):
- npx tsc --noEmit: EXIT 0
- newgame-stone-age-opponents-notice-test: OK (N=8, M=7, 5 grup asercji), EXIT 0
- własna mutacja `if (false && stoneNotice)` w renderSettStep: test EXIT 1 (czerwony); po przywróceniu zielony
- logic-test: LOGIC OK (213/213); tech-tree-test: 20 pass/0 fail; research-test: 33/0; unit-replace-test: 21/21; combat-test: 6/6
- wiki-rules-text-guard-test: 18 PASS, 0 FAIL; difficulty-desc-no-unit-cost-test: 14 ok, 0 FAIL
- newgame-ai-opponents-count-honored-test: nie istnieje na bazie (tylko refs/keep/AICOUNT-r1-fc); nie uruchomiono; liczba rywali nietknięta (kod nie dotyka assignAiCivTypes/rosteru).
OCENA ZARZUTOW:
1. Brak ochrony podpięcia w UI: ZAMKNIĘTY (mutacja teraz czerwona, potwierdzone niezależnie).
2. Napis ukryty dla Kamień/Standardowy: ZGODNE z literą GOAL (1) („tylko gdy maksimum wynika z liczby cywilizacji epoki, nie z rozmiaru mapy”); przykład zrzutu w dispatchu jest z tym warunkiem sprzeczny. Założenie operatora poprawne; ewentualna decyzja produktowa (napis także przy Standardowym) - uwaga dla orkiestratora, nie blokuje.
3. Kruchość ekstrakcji źródła: drobne, obrona dodała asercję z czytelnym błędem; akceptowane.
4. Zrzut w przeglądarce: NIE ZMIERZONO (build/dev w gra/ zakazany dispatchem). Poziom maksymalny: napis jest widoczny tylko dla Duży/Ogromny (najwyższe menu rozmiaru); N=8 z pełnej puli epoki.
BLOKADY: brak techniczny.
UWAGI-DLA-ORKIESTRATORA: (a) decyzja, czy napis ma być też przy Kamień/Standardowy (obecnie ukryty, bo limit mapy 6 < pula 8); (b) wygląd napisu NIE ZMIERZONO; (c) brak newgame-ai-opponents-count-honored-test na bazie - sprawdzić przy integracji z AICOUNT.
RUNDY: 3/5 (FC)
NASTĘPNY KROK: integracja orkiestratora (READY_FOR_DEPLOY wystawia orkiestrator); deploy tylko za zgodą.
DEPLOY/PUSH: NIE WYKONANO
