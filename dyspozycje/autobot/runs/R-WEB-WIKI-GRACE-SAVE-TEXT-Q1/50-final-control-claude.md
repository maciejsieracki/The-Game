STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WIKI-GRACE-SAVE-TEXT-Q1
GOAL: wiki/poradnik: okno laski 15 tur i blokada zapisu przed pierwszym miastem; komunikat skarbca bez "racji"; komentarze po FALI 941; tylko teksty, bez zmian logiki.
ZMIANY/COMMIT: kandydat 17d0d760d; baza f9fef0d81 jest przodkiem (merge-base --is-ancestor OK). diff --stat: 11 plikow, +202/-8; kod = no-negative-stocks.ts (1 literal komunikatu + komentarze), reszta docs/wikiBundle/testy/guard/runy. Allowlista zachowana, brak zmian logiki/liczb, gra/data nietknieta.
TESTY (wlasny bieg w swiezym worktree, npm ci): tsc 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; ai-test 297/0; no-negative-stocks 25/0; end-turn-gate-levers 34/0; endturn 19/0; projection 49/0; c2 44/0; ai 8/0; ai-t2 11/0; ai-from-turn1 27/0; end-turn-block-event 36/0; starvation-no-food-gate 31/0; save-block-pre-capital 26/0; glod-wojska-karencja 40/0; guard 10/0 GREEN. Mutacja guardu (zamiana "Okno laski (tury 1-15)" w bundlu) -> RED, przywrocono. NIE ZMIERZONO: testy z buildem/przegladarka.
OCENA ZARZUTOW:
1. "zmniejsz racje" w literale evaluateEndTurnStocks: usuniete w 17d0d760d; asercja (i) zaostrzona (!/racj/), nie oslabiona. OK.
   UWAGA (odlozone): komunikatBramki + OPIS_DZWIGNI_ID['suwak-zywnosc'] ("obnizka racji zywnosci: +N zywnosci/ture") nadal moze trafic do listy "Pomoga:" przy blokadzie skarbca, bo dzwignie (no-negative-stocks.ts ~l.510) nie sa filtrowane wg zasobu na minusie. Usuniecie wymaga zmiany logiki (poza allowlista) -> osobny temat R-WEB-* (filtr dzwigni wg zasobu na minusie). Opis jest prawdziwy co do jednostki (zywnosc), wiec akceptuje jako zgodne z duchem zadania, nie jako pelne spelnienie kryterium (b) w sciezce gracza.
2. Guard tylko na wikiBundle, nie w runnerze: informacyjne, poza allowlista (package.json). Akceptuje.
3. t16 vs t17: kod (barbarians.ts, ai-params barbarzyncy_okno_laski_tury=15) potwierdza okno 1-15, dzialanie od domkniecia t16; wiki zgodna z kodem; dispatch byl nieprecyzyjny. Akceptuje.
4. Komentarz l.16: zaktualizowany w 17d0d760d. OK.
BLOKADY: brak
RUNDY: FC 1/5
NASTEPNY KROK: integracja orkiestratora (po jej bramkach READY_FOR_DEPLOY); zmiana dotyka gra/src (no-negative-stocks.ts, wikiBundle) -> FALA na ROBOCZA wg zasad. Osobny temat: filtr dzwigni bramki wg zasobu.
UWAGI-DLA-ORKIESTRATORA: temat filtra dzwigni (logika, poza zakresem tej paczki); guard nie podpiety do runnera (wymaga zmiany gra/package.json).
DEPLOY/PUSH: NIE WYKONANO
