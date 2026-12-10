STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-HOTSEAT-HANDOFF-VEIL-AFTER-EVERY-LOAD-Q1
GOAL: Zasłona hot-seat po KAŻDYM wczytaniu zapisu (Q125=A); gra jednoosobowa i gameOver bez zasłony.
ZMIANY/COMMIT: kandydat b50d617d9 (baza e8be3d585; merge-base --is-ancestor = TAK). diff --stat: gra/src/main.ts (+24/-?), gra/src/ui/hotSeatHandoff.ts, 2 testy w gra/tools, 2 raporty runs/. Allowlista zachowana. Przegląd diffu: showHotSeatVeilOnLoad(activeId) wraca przy <2 ludziach, wywoływana warunkiem !gameOver po logu '[Load]'; zmienna prevActiveHumanOwnerId usunięta; showHotSeatVeilOnSeatChange (przekazanie w trakcie rundy) nietknięta; fromLine opcjonalne, domyślny napis bez zmian.
TESTY (własny przebieg; npm ci --ignore-scripts; Chrome /usr/bin/google-chrome):
- tsc --noEmit: tylko znany błąd eventViewport.ts:38
- logic-test 213/213; combat-test 6/6; research-test 33/0; ai-unit-replace-same-rules 45/0; tech-tree 20/0
- hotseat-veil-load-test 9/0 (mutanty wykryte); hotseat-handoff-veil-production-test 17/0; hotseat-etap7-saveload-test 59/0
- LIVE Chromium hotseat-drugi-fotel-tura-test: PASS (m.in. scenariusz load resetuje seatsFinishedThisRound, regresja gry jednoosobowej bez dodatkowego kliknięcia, ręczny ruch fotela 2)
- hotseat-*-test.cjs: z 35 plików uruchomiono kolejno 7 (drugi-fotel, dyplo-kontakt, etap1, etap3, etap4, etap5, etap6a): wszystkie rc=0; pętla utknęła na etap6b (potomki Chrome trzymają potok mimo timeout 120), przerwana przeze mnie. Pozostałe ~28 NIE ZMIERZONO. Tylko 4 pliki hotseat-* używają ścieżki wczytania (drugi-fotel, etap7-saveload, veil-production, veil-load) i wszystkie 4 zielone.
OCENA ZARZUTÓW:
1 (test K2 tylko AST): ODDAL (uwaga). K2 w dispatchu dopuszczał AST; kontrakt + mutanty zielone. Brak testu behawioralnego "wczytanie przy tym samym fotelu = zasłona" -- NIE ZMIERZONO w runtime. Kod jest bezwarunkowy (warunki: !gameOver i >=2 ludzi), ryzyko niskie.
2 (brak K5 live): CZĘŚCIOWO WYJAŚNIONY. Chromium działa; live drugi-fotel PASS na kandydacie. Ukierunkowanego zrzutu zasłony po wczytaniu przy tym samym fotelu NIE ZMIERZONO -> ODDAL jako uwaga, nie FAIL.
3 (testy loadSlot z zasłoną): ZBADANY. Testy używające wczytania (4 pliki) zielone, w tym live. Reszta hotseat-* nie dotyka wczytania; pełne 35 NIE ZMIERZONO.
BLOKADY: brak blokujących. Luki: brak testu behawioralnego/zrzutu zasłony po wczytaniu przy tym samym fotelu; niepełny przebieg 35 testów hotseat-*.
RUNDY: FC 1/5
NASTĘPNY KROK: integracja orkiestratora; zalecany drobny temat: test behawioralny live + zrzut zasłony po wczytaniu (ten sam fotel / z menu głównego / 1 gracz / gameOver).
UWAGI-DLA-ORKIESTRATORA: timeout 120 nie zabija potomków Chrome w testach hotseat-* (pętla wisi) -- użyć timeout -k / zabić grupę procesów.
DEPLOY/PUSH: NIE WYKONANO
