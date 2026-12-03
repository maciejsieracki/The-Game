# 20-evaluator-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (runda 1/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Wariant B (Q47=B): krótkie rzeki do morza na lądach od 57 pól, bez zmiany hierarchii 1:4:16 i bez osłabiania limitu 7.
ZMIANY-COMMIT: oceniany kandydat 00a04e200 (kod 41858759e) na bazie 4aadd3f01. Allowlista (git diff --name-only): gen-helpers.ts, generator.ts, riverGenSwitch.ts, gra/tools/river-*.cjs, runs/<ID>/10-operator-claude.md — zgodna. Brak zmian gra/data, WERSJE.md, gra-robocza/, rust-port/.

TESTY (odtworzone przeze mnie, surowe wyniki):
- tsc --noEmit: exit 0.
- logic-test: KANDYDAT 212/213 (FAIL [95] "mapgen: deposits obey terrain rules ... seed 42 8,3 / 9,3 / 11,3: glina on polarny (river=false)"); BAZA 4aadd3f01: LOGIC OK 213/213. Regresja wprowadzona przez kandydata.
- tech-tree 20/20; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0.
- river-tree-proportion-test --quick: 68 pass / 0 fail (w tym mutacja trybu drzewa OFF czerwona).
- river-coast-streams-q47b-test: 8/0.
- river-mouth-gap-enforce-test: 2 pass / 2 fail (kontynenty s42: 2 lady, odstep 8 i 13; pangea s7: 7056 pol odstep 13) — zgodne z raportem operatora; limit 7 nie osiagniety, test nie oslabiony (plik nowy wzgledem bazy — brak wersji bazowej do porownania).
- Wlasna mutacja: usuniecie warunku halo (treeHalo) w enforceRiverTreeParentRatio -> asercja C testu q47b czerwona (3 zle), reszta zielona; po przywroceniu pliku git status czysty.
- map-gen-regression-test: NIE_ZMIERZONO (przerwany po >5 min; zdazyl tylko "mala 108x74: 15.86s").
- Tabeli pomiarow operatora (9 map) nie odtwarzalem w calosci; punktowo tylko luki z testu bramki (8/13/13), zgodne z tabela.

ZARZUTY:
1. [KRYTYCZNY, regresja bramki referencyjnej] gra/src/map/gen-helpers.ts, enforceRiverTreeParentRatio (nowa faza wolana w generator.ts ~l.748, po purge): logic-test spada z 213/213 (baza) do 212/213 — zloze "glina" laduje na terenie "polarny" bez rzeki (seed 42, heksy 8,3; 9,3; 11,3 mapy domyslnej). Hipoteza (niezbadana): faza przycinania rzek (keep/clearRiverMarks/markRiverPath) zdejmuje znacznik rzeki spod heksow, na ktorych zloze glina wymagalo rzeki. Operator nie zglosil logic-test w raporcie. Wymaga naprawy (uzgodnienie zloz po zmianie rzek) albo rozstrzygniecia przez Final Control.
2. [Cel niespelniony, jawnie zgloszony] limit odstepu ujsc 7 nie osiagniety: river-mouth-gap-enforce-test czerwony (worst 13 w ttescie, 14-16 w tabeli operatora; 1-3 lady powyzej limitu na wiekszosci map). Wynik uczciwy, test nieoslabiony; przyczyna niezbadana (wariantu bez halo nie mierzono).
3. [Zakres] Zmiana kontraktu river-tree-proportion-test.cjs ("short 8-56" -> "8+", ujscie wg reguly generatora) i coveredCoastalKeysFromMainRivers (zdjety gorny limit 56) dotycza WSZYSTKICH ladow 8+, nie tylko 57+ (operator to odnotowal). Do oceny FC; test nowy wzgledem bazy, wiec nie jest osłabieniem istniejacego testu.
4. [Uwaga] mutacja F testu q47b to przelacznik setRiverCoastStreamsLargeOverride (dowodzi tylko A); C (halo) realnie pokryta (potwierdzone moja mutacja); B/D/E bez osobnych mutacji; test tylko na jednej mapie (84x60 s42, rivers=high).
5. [Higiena] commit 41858759e bez opisu (tylko tytul).
6. [Czas] pomiar czasu generowania niejednoznaczny (+30%/-11%/-27%); nie odtwarzano; NIE_ZMIERZONO stabilnie.

BLOKADY: brak infrastrukturalnych.
RUNDY: 1/5 (evaluator)
NASTEPNY KROK: obrona Operatora na zarzuty 1-6; zarzut 1 do naprawy (regresja logic-test) przed Final Control.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: node_modules zainstalowane w worktree (npm ci --ignore-scripts); do sprzatniecia z worktree.
