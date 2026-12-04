# 20-evaluator-claude — R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (Evaluator, runda 2/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — pokrycie wnętrz dużych lądów wraca do dawnego poziomu (dc4149b70, tolerancja 10%) przy limicie ujść 7.
ZMIANY/COMMIT: oceniany kandydat 6635a7871f1ad34134704e21a807ff863ad90688 (baza 4fea4b076). `git diff --name-only` = wyłącznie `.../10-operator-claude.md` (+66 linii). Allowlista OK, ale ZERO zmian kodu/narzędzi/testów w r2.

## Odtworzone SAMODZIELNIE (surowe wyjście)
- `npx tsc --noEmit -p tsconfig.json`: exit 0.
- river-mouth-gap-scaled 10/0; river-mouth-gap-enforce 4/0; river-coast-streams-q47b 12/0; river-sea-buffer 9/0.
- river-interior-coverage-test: 13 pass / 6 fail (B2 kont. 777 = 1,992; B2 Ziemia 42 = 1,898; B1 Ziemia 7 = 12,67%; B2 Ziemia 7 = 2,57; B1 Ziemia 777 = 14,29%; B2 Ziemia 777 = 2,637) — zgodnie z raportem operatora.
- Pomiar kandydata (rivers=high, Standard, 0,3, 1 bieg): Kontynenty 7: ścieżki 138, śr. 1,164, >5 0%, max 5; Kontynenty 777: ścieżki 89, śr. 1,992, >5 3,65%, max 8 — zgodne z tabelą operatora.
- Pomiar DAWNEGO poziomu (dc4149b70, `git archive` do katalogu poza repo; narzędzie operatora z podmienionym limitem na 7): Kontynenty 7: śr. 0,826, >5 0%, max 4, ścieżki 72 (main 36), łamań limitu 7: 1; Kontynenty 777: śr. 0,792, >5 0,27%, max 9, ścieżki 69, łamań 3 — zgodne z tabelą operatora (0,826 / 0,792). Tabela "dawny vs kandydat" jest więc wiarygodna na zmierzonych 2 mapach (pozostałe 7 NIE odtworzone: Ziemia zbyt wolna przy obciążeniu ~10 na 4 rdzeniach).
- Bramki logic 213 / tech-tree 20 / research 33 / unit-replace 21 / combat 6 / unit-power 6/0: NIE odtworzone przeze mnie w tej rundzie (kod gry identyczny z r1 — diff kodu 4fea4b076..6635a7871 = 0; obrona r1 raportuje je zielone).
- Mutacja dla testów dowodowych: NIE DOTYCZY — nie ma nowego kodu ani nowych testów w r2 (nie ma czego zmutować).

## ZARZUTY
1. Kryterium binarne dispatchu r2 niespełnione: brak naprawy (żadnej zmiany w gen-helpers.ts), pokrycie nadal GORSZE od dawnego poziomu na wszystkich 9 mapach (dowód: tabela r2 §1 + moje odtworzenie Kontynenty 7/777: 1,164 vs 0,826; 1,992 vs 0,792). Test dowodowy nadal 13/6 (odtworzone).
2. Status BLOCK zamiast wymaganego przez dispatch DECISION_REQUIRED: dispatch r2 pkt (3) mówi wprost, że przy nieosiągalności dawnego poziomu należy zwrócić DECISION_REQUIRED z tabelą (osiągnięty vs dawny) i jednym zdaniem skutku dla gracza per wariant. Raport r2 podaje tabelę, ale nie podaje wariantów ze skutkiem dla gracza; zrzuca decyzję na orkiestratora ("(a) czy RIVQ55C zostaje bazą… (b) temat diagnostyczny").
3. Diagnoza Ziemi niewystarczająca i niereprodukowalna: dispatch wymagał rozkładu powodów odrzucenia na ≥3 mapach Ziemi i dla każdego kandydackiego ujścia; raport podaje 25 prób z JEDNEJ mapy (Ziemia 7), instrumentacja jest w scratchpadzie (`scratchpad/q56r2/diag`), NIE w repo ani w runs/ — brak artefaktu do odtworzenia. Wskazane "wąskie gardło" (`growRiverFromCoastInland`, `noSeaRaw` 24/25) nie zostało zbadane głębiej (filtry halo, minPathSep, blockRiverKeys, relaxSeaBuffer — operator sam zapisuje "NIE ZBADANO"). Dwie dźwignie z dispatchu (limit długości, pamięć prób) zmierzone, trzecia (poluzowanie halo tylko w fazie pokrycia) wprost dozwolona i NIE sprawdzona.
4. Czas CPU (kryterium ≤ +25% mediany, pomiar przeplatany, ≥5 powtórzeń, process.cpuUsage) NIE ZMIERZONO — brak jakiegokolwiek pomiaru. Dodatkowo dowolne porównania ścienne są nieważne przy load ~10.
5. Bramki i testy rzek nie uruchomione przez operatora w r2 (wprost "NIE ZMIERZONO": tsc, logic, tech-tree, research, unit-replace, combat, unit-power, 4 testy rzek, tree-proportion 88/0), mimo że dispatch pkt (5) je wymagał; ja odtworzyłem tsc i 4 testy rzek (zielone), ale tree-proportion i bramki gry pozostają niepotwierdzone w r2.
6. Brak pomiaru rivers=medium (Kontynenty 42/7/777, Wyspy 42) wymaganego w pkt (5) dispatchu r2.
7. Cel liczbowy nadal niejednoznaczny w teście: river-interior-coverage-test dalej używa progów 4%/1,6 (przybliżenie orkiestratora), podczas gdy dispatch r2 wprost nakazał cel = dawny poziom ±10%; test nie został przepisany ani nie dodano asercji względem dawnego poziomu.
8. Obserwacja o poprawności porównania (do uwzględnienia przez orkiestratora, nie błąd operatora): dawny poziom (dc4149b70) sam ŁAMIE limit ujść 7 (moje odtworzenie: 1 łamanie na Kont. 7, 3 na Kont. 777, worstExcess 4) — "dawny poziom pokrycia" i "limit 7" mogą być w sprzeczności; wymaga rozstrzygnięcia w DECISION_REQUIRED. Również uznanie operatora, że różnica wynika ze zmiany struktury rzek Q40/Q47/Q55 (main 36–39 vs 1–3 na Kontynentach), jest potwierdzone moim pomiarem (ścieżki/kinds).

## BLOKADY
Brak własnych; obciążenie maszyny (load ~10/4 rdzenie) uniemożliwiło pomiar Ziemi.
RUNDY: r2/5 (Evaluator).
NASTĘPNY KROK: wrócić do Operatora tego samego ID (lub DECISION_REQUIRED z wariantami ze skutkiem dla gracza, w tym wariantem "dawny poziom = poziom z łamaniem limitu 7" / "cel względny do bazy RIVQ55C"); zbadać poluzowanie halo/filtrów w growRiverFromCoastInland tylko w fazie pokrycia; zmierzyć CPU przeplatanie na maszynie bez obciążenia.
DEPLOY/PUSH: NIE WYKONANO
