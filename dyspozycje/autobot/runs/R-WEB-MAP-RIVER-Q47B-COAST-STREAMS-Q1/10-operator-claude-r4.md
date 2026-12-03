# 10-operator-claude-r4 — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (runda 4/5)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: wyjaśnić spadek pokrycia 0,846 -> 0,673 (Ziemia 168x120 s7), zrobić zrzuty poglądowe, domknąć map-gen-regression. Bez osłabiania limitu 7 pól i progów testów.
KANDYDAT: 1f45ba729 (kod = fe933e554 + obrona r3). Kod NIE został zmieniony w tej rundzie (brak poprawki, bo nie wykazano błędu w kodzie dla pokrycia; patrz niżej).

## 1. Wynik główny: regresja sieci rzek (orphans) — kandydat NIE nadaje się do wdrożenia

Bramka "0 sierot w sieci" (sekcja "Sieć rzek + dopływy" w map-gen-regression-test) jest CZERWONA na kandydacie, a ZIELONA na bazie sprzed Q47B:

| wariant | orphans (podzbiór: seedy 42,7 × kontynenty,ziemia × rivers medium+high, standard) | plik |
|---|---|---|
| baza 4aadd3f01 (przed Q40=C i Q47=B) | 0 | evidence/q47b-r4-siec-baza-4aadd3f01.jsonl |
| r2 8063aa973 (Q40=C + B, halo sąsiedztwa) | 5585 | evidence/q47b-r4-siec-r2-8063aa973.jsonl |
| r3 1f45ba729 (kandydat, B włączone) | 3779 | evidence/q47b-r4-siec-r3-1f45ba729.jsonl |
| r3 1f45ba729, B WYŁĄCZONE (setRiverCoastStreamsLargeOverride(false)) | 0 | evidence/q47b-r4-siec-r3-B-wylaczone.jsonl |

Wniosek: orphany są skutkiem wyłącznie dodatkowych krótkich rzek na lądach 57+ (wariant B), nie hierarchii 1:4:16 ani Q40=C. Dopływy (junction) są zielone (0 naruszeń). Pełna sekcja na kandydacie (run regresji, patrz §5): `0 sierot w sieci: FAIL (21694 hex)`. Mechanizm NIE_ZMIERZONO: nie ustalono, które ścieżki B tworzą niepodłączone heksy (weryfikacja osieroceń sprawdza heksy z flagą rzeki względem morza; ścieżki B kończą się na morzu, więc przyczyna leży prawdopodobnie w etapach po pruneOrphanRiverPaths w generator.ts, ok. linii 527–560, lub w przycięciu trimRiverPathRings). Do zbadania w następnej rundzie.

Ta regresja NIE została wykryta przez testy Q47B (river-coast-streams-q47b 10/0, river-mouth-gap 4/0) — obie bramki były zielone.

## 2. Spadek pokrycia 0,846 -> 0,673 (Ziemia 168x120 s7): przyczyna ustalona

Pomiar na 9 mapach, ten sam skrypt (tools/river-q47b-measure.cjs, tryb B, rivers=high, landFraction jak w dispatchu), r2 = 8063aa973, r3 = 1f45ba729. Surowe wyniki: evidence/q47b-r4-pomiar-r2-vs-r3.jsonl.

| mapa | rzeki r2 -> r3 | krótkie r2 -> r3 | worstGap r2 -> r3 | pokrycie r2 -> r3 | lądy bez rzeki r2 -> r3 |
|---|---|---|---|---|---|
| 84x60 kont s1 | 56 -> 56 | 28 -> 28 | 7 -> 7 | 0,549 -> 0,549 | 0 -> 0 |
| 84x60 kont s7 | 135 -> 118 | 44 -> 27 | 10 -> 7 | 0,780 -> 0,780 | 0 -> 0 |
| 84x60 kont s42 | 127 -> 100 | 54 -> 27 | 14 -> 7 | 0,831 -> 0,771 | 0 -> 0 |
| 84x60 kont s99 | 56 -> 56 | 29 -> 29 | 7 -> 7 | 0,655 -> 0,644 | 1 -> 1 |
| 84x60 kont s2026 | 64 -> 55 | 40 -> 31 | 8 -> 7 | 0,636 -> 0,614 | 0 -> 0 |
| 84x60 pangea s7 | 172 -> 164 | 14 -> 6 | 15 -> 7 | 0,831 -> 0,831 | 0 -> 0 |
| 168x120 kont s42 | 425 -> 401 | 113 -> 89 | 16 -> 7 | 0,802 -> 0,778 | 0 -> 0 |
| 168x120 Ziemia s7 | 148 -> 101 | 89 -> 42 | 16 -> 7 | 0,846 -> 0,673 | 0 -> 0 |
| 168x120 pangea s7 (lf 0,35) | 565 -> 548 | 35 -> 18 | 15 -> 7 | 0,846 -> 0,814 | 0 -> 0 |

Przyczyna (wniosek z danych, nie z domysłu):
- Drzewa główne/średnie są IDENTYCZNE w r2 i r3: liczba rzek minus krótkie = 59 (Ziemia), 73 (84x60 s42), 312 (168 kont s42), 530 (pangea 168) — w obu wersjach. Zmiana strumienia losowego drzew jest wykluczona.
- Różnica to wyłącznie liczba krótkich rzek. Pętla B (generator.ts/gen-helpers.ts, ok. linii 12450–12530) dokłada cieki tylko w lukach ujść i kończy się, gdy worstCoastalMouthGap <= 7. r2 NIE osiągało limitu (worstGap 8–16 na 7 z 9 map), więc dokładało cieki do wyczerpania prób; r3 osiąga limit przy mniejszej liczbie cieków.
- Pokrycie (bloki 6x6 z rzeką) nie jest celem pętli B; cieki są tylko przy ujściach na brzegu i sięgają co najwyżej 8 heksów w głąb. Spadek pokrycia jest więc skutkiem spełnienia limitu 7 przy mniejszej liczbie cieków, a nie błędem zasięgu. Porównanie pokrycia r2 vs r3 nie jest uczciwe, bo r2 nie spełniał limitu.
- Skutek dla gracza (Ziemia 168x120 s7): duża część wnętrza kontynentów (np. środkowe i południowe części wielkiego lądu na zrzucie schematycznym) nie ma żadnej rzeki; pokrycie 0,67 oznacza ok. jedną trzecią bloków lądu bez rzeki (r2: ok. jedną szóstą, ale kosztem nieosiągniętego limitu). Metryka "najdalszy ląd od rzeki" NIE_ZMIERZONO.
- Dla 84x60 s42 (pokrycie -6 pp) tak samo: r3 spełnia limit przy 27 cieków zamiast 54.

Decyzja o zmianie kodu: NIE zmieniano. Spadek nie wynika z błędu; wymaga decyzji właściciela (pokrycie wnętrza vs limit 7), bo dodanie cieków w głębi lądu zmieniałoby zachowanie poza zakresem Q47=B (zgodnie z dispatchem: NIE zmieniać hierarchii ani limitu).

## 3. Zrzuty

- Chromium (gra renderowana w przeglądarce): NIE_ZMIERZONO. Nie znaleziono hooka w grze do wymuszenia ziarna i typu mapy bez dłuższej pracy; nie zbudowano bundla do /tmp w tej rundzie.
- Zrzuty SCHEMATYCZNE (canvas, osiowe współrzędne jak w generatorze, nie renderer gry): evidence/q47b-r4-schemat-84x60-kontynenty-s42.png i evidence/q47b-r4-schemat-168x120-ziemia-s7.png — OBEJRZANE. Ocena: krótkie czerwone cieki są widoczne i odróżnialne od niebieskich rzek głównych; przy dużych rzekach nie nachodzą na nie; na Ziemi 168 większe obszary lądu (wnętrze) nie mają żadnej rzeki. Czytelność w grze NIE_ZMIERZONO.

## 4. Pozostałe bramki (kandydat 1f45ba729)

- tsc --noEmit: czysto (bez komunikatów).
- river-tree-proportion-test --quick: 68 pass / 0 fail.
- river-coast-streams-q47b-test: 10 pass / 0 fail (A, B, B2, B-kroki, B-koniec, C, C2, D, E determinizm, F mutacja z wyłączonym B: 0 dodatkowych).
- river-mouth-gap-enforce-test: 4 pass / 0 fail (kontynenty s42 i pangea s7, worst 7).
- Asercja C (halo): zostaje nierozdzielająca od reguły occupied (potwierdzenie z r3); nie mutowano w tej rundzie.
- logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power: NIE_ZMIERZONO w tej rundzie (zielone w r3 na tym samym kodzie, 1f45ba729 zmienia tylko test i obronę r3).
- Determinizm mapy (map-gen-regression, sekcja Determinizm): hash A = B = 98eb14c2 — IDENTYCZNY.

## 5. map-gen-regression-test na kandydacie (w tle, nohup, pełny przebieg)

Uruchomiony w tle, zakończony (exit po pełnym przebiegu). Wyniki sekcji:
- Czasy (pojedynczy przebieg, maszyna obciążona load 5–8 na 4 rdzeniach, NIE jest to pomiar czasu z powtórzeniami): standard 168x120 68,5 s; duża 240x168 248,5 s (WARN wg progów 7 s / 15 s; progi z testu, nie zmieniane). Czas NIE jest bramką (Q54=A).
- Rzeki bez ujścia: 0 tras bez ujścia (PASS); 0 main bez REALNEGO morza (PASS).
- Sieć rzek + dopływy: 0 sierot FAIL (21694 hex); dopływy domknięte PASS (0 naruszeń).
- Determinizm PASS.
- Pangea nieregularna: FAIL 4 z 5 seedów (seed 42: bboxFill=0,883, coast/√A=4,130; seed 123: 0,881 / 4,219; seed 777: 0,876 / 4,122; seed 2026: 0,874 / 4,148; masy=1, dom=1,000). NIE porównano z bazą (NIE_ZMIERZONO, czy regresja; sekcja dotyczy kształtu pangei, nie sieci rzek).
- Chat ze skarbami: 3 PASS; "poprawność generatora: FAIL (44 twardych naruszeń)" = 40 sierot sieci rzecznej (sekcja Sieć, wszystkie FAIL seed=…) + 4 kształty pangei.
- Łącznie w logu: 44 linie "FAIL seed=…" (40 sieć rzek, 4 pangea) — log: scratchpad mapreg-r4.log.
- Ostrzeżenia wydajności: 2 (czas generacji powyżej progów testu, patrz wyżej).
- Pełny log: /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/mapreg-r4.log (scratchpad, nie repo).

Porównanie sekcji sieci z bazą na pełnych 40 mapach: NIE_ZMIERZONO (czas); zrobiono podzbiór 8 map (§1).

## 6. Zgodność zapisów

Bez zmian względem r3 (nie badano w tej rundzie). Stare zapisy bez mapSnapshot dostają inną sieć rzek — zgłoszone w r3, dalej aktualne. Dla kandydata wymaga osobnego pomiaru przed wdrożeniem.

## 7. Mutacja M-B (limit 2–8)

Nie zabijana w r3; NIE_ZMIERZONO w tej rundzie. Test B2 (stała RIVER_TREE_SHORT_STREAM_MAX_LEN) jest w kodzie (1f45ba729).

## BLOKADY

1. Regresja orphans (§1): sekcja "0 sierot w sieci" czerwona na kandydacie, zielona bez wariantu B. Kandydat NIE jest gotowy do wdrożenia bez naprawy.
2. Spadek pokrycia (§2): wynik wyjaśniony, ale wymaga decyzji właściciela (pokrycie wnętrza kontynentów kosztem liczby cieków), nie poprawki Operatora.
3. Chromium w grze: NIE_ZMIERZONO.
4. Pełny map-gen-regression: nie zakończony w czasie tej rundy (sekcja pangea nieregularna w toku).

## UWAGI-DLA-ORKIESTRATORA

- Node/tools: gra/tools/river-q47b-measure.cjs i map-gen-regression-test.cjs tworzą pliki pomocnicze w gra/tools (.river-*-bundle.cjs, *-entry.ts); nie są śledzone przez git, nie dodawano ich do commita.
- Worktree zawiera przypadkowe pliki z wcześniejszej rundy w dyspozycje/…/evidence/ (q47b-r4-168x120-ziemia-s7.png, q47b-r4-84x60-kontynenty-s42.png) — pozostawiono bez zmian.
- Kopie robocze do porównań (r2 = 8063aa973, baza = 4aadd3f01) leżą w scratchpadzie sesji, nie w repo.

RUNDY: 4/5
NASTĘPNY KROK: decyzja właściciela o pokryciu wnętrza kontynentów (Q-pokrycie) i osobny temat naprawy orphans dla wariantu B (ścieżki B niepodłączone do sieci po pruneOrphanRiverPaths); bez tego kandydat nie przechodzi bramki sieci rzek.
DEPLOY/PUSH: NIE WYKONANO
