# R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1
GOAL: skutek poprawki generatora (SEED1ND r3) dla istniejacych zapisow; decyzja Q59 pozostaje wlasciciela.
ZMIANY/COMMIT: kandydat d13b74536cbfeb3efb632ced9252e3472b58c161 (baza 86932f8fd7e1c6b3a2aff5e194562f3fb84f0d66); ten raport.

## Weryfikacja wlasna
- git merge-base --is-ancestor 86932f8 d13b74536: OK.
- git diff --stat 86932f8..d13b74536: 20 plikow, 3735 wstawien, 0 usuniec; wszystkie w allowliscie (runs/<ID>/ + gra/tools/oldsaves-map-*.cjs). Diff w gra/src i gra/data: PUSTY.
- node --check obu narzedzi .cjs: OK.
- Evidence zgodne z raportem: cmp-exp = 6343/20160 (31,46%), teren 24, nakladka 925, wioska 174, rzeka 3697, krawedzie 6235, siec rzek 2911 vs 3225; cmp-ctrl = 0; cmp-candref = 0; cmp-pause = 19 (nakladka). base-save i cand-save: mapSnapshot obecny, fmt 2, 42 miasta.
- tsc / 5 bramek referencyjnych: NIE URUCHOMIONO — zero zmian w gra/src i gra/data (brak gra/node_modules w worktree FC). Wyniki vite build z raportu Operatora nie byly powtarzane.
- Podpis commita d13b74536: lokalna weryfikacja niemozliwa (brak gpg.ssh.allowedSignersFile); nie stosowano obejscia.

## Ocena zarzutow Evaluatora
1 (brak eksperymentu): obrona zasadna, eksperyment wykonany, tabela i evidence spojne.
2 (skala z kodu): zmierzone na jednym ziarnie; wniosek poprawiony: cicha zmiana rzek/lasow/wiosek (~31% heksow), miasta i teren pod nimi zachowane.
3 (pauza): wykonana, rebuild=false, mapa zywa zostaje.
4 (fmt): odrzucenie zasadne (serializer zwraca stale fmt 2; inny fmt tylko po recznej edycji).

## Uwagi (nie blokuja)
- Pomiar: 1 ziarno (4242), tura 1; inne ziarna/tury NIE ZMIERZONO. Poziom maksymalny: gra nie udostepnia suwaka gestosci rzek, uzyto domyslnych startGame.
- 19 heksow las->brak w PAUZIE: przyczyna niezbadana (stan sesji).
- 2x HTTP 404 w konsoli: nie zbadane.
- Narazone sa tylko zapisy v3 z brakujacym/uszkodzonym mapSnapshot (gra takich nie produkuje); liczba u graczy NIE ZMIERZONO.

## BLOKADY
brak

## RUNDY
2/5

## NASTEPNY KROK
Integracja orkiestratora (dokumentacja + narzedzia pomiarowe, bez zmian gry). Decyzja Q59 (A bez zmian / B ostrzezenie / C odrzucenie) po stronie wlasciciela wg zasad ABC.

DEPLOY/PUSH: NIE WYKONANO
