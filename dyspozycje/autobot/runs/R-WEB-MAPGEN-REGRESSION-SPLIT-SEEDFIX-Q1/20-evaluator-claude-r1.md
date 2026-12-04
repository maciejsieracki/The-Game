# R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS (pomiar generatora map; zero zmian gra/src i gra/data)
TEMAT: R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1
GOAL: porównać generator map przed (dc4149b70) i po poprawce SEED1ND r3 (kandydat kodu 86932f8fd) po podziale map-gen-regression-test na sekcje <10 min.
ZMIANY/COMMIT: oceniany commit Operatora 5692ef970 (rodzic 6e08ba58d -> dc4149b70). `git diff dc4149b70 5692ef970` poza evidence/: tylko `gra/tools/map-gen-regression-sections.cjs` (+446) i `runs/<ID>/10-operator-claude.md` = allowlista OK, zero gra/src, gra/data, WERSJE.md. UWAGA PROCESOWA: 5692ef970 NIE jest potomkiem 86932f8fd (jest na bazie dc4149b70); `git diff 86932f8fd 5692ef970 -- gra/src` pokazuje clusters.ts i gen-helpers.ts tylko dlatego, że kandydat kodu jest osobną gałęzią. Kandydat kodu (`git diff dc4149b70 86932f8fd`) zmienia gra/src tylko w map/clusters.ts i map/gen-helpers.ts (sortByKeyWithRandomTiebreak, tieKey, usunięty jitter) + narzędzia seed-world-*.
TESTY (odtworzone przeze mnie, node v22.23.5, esbuild z cache npx przez NODE_PATH):
- `--list`: 27 sekcji; `kontrakt`: PASS (exit 0).
- Baza (dc4149b70): `pangea` FAIL 4/5 (seed 42/123/777/2026 bboxFill 0,874-0,883 >= 0,87), 130,0 s; `determinizm` PASS hash 7db77e46, 120,2 s. Zgodne z raportem Operatora.
- Kandydat (86932f8fd, nałożone clusters.ts+gen-helpers.ts): `pangea` FAIL 4/5, identyczne wartości, 128,9 s; `determinizm` PASS hash 39d409bc, 94,5 s. Zgodne.
- Regresja czasu ziarna 123 (siec-doplywy:medium:ziemia@123): baza riversFill 13 835 ms, total 42,6 s (sekcja 42,9 s); kandydat riversFill 271 556 ms, total 300,8 s (sekcja 301,0 s), asercje PASS. POTWIERDZONE niezależnie (ok. 20x w riversFill).
- Fidelność sekcji vs oryginał: porównałem progi i asercje (SEEDS, DENSITY, countBadRiverPaths, pangea: masa=1, dom>=0,97, bboxFill<0,87, coast>3,72; chat 22/16/90%..100%; determinizm hash) — identyczne; sekcje pokrywają wszystkie kombinacje oryginału (2 gęstości x 4 typy rzeki-sciezki; 2 x 4 sieć/dopływy, wyspy podzielone a/b/c).
- Własna mutacja: kopia narzędzia z wymuszeniem `pathHasValidRiverOutlet` = false (rzeki-sciezki:medium:pangea) -> FAIL 224/224 złych tras, fails=5, exit 1 (sekcja wykrywa uszkodzenie). Kopia usunięta.
- Logi evidence (grep): high wyspy baza FAIL seed 777 (1/229), kandydat PASS; chat-skarby 70/70 obie; metryki kontynenty/pangea: land/masy/dominanta/bboxFill/coastRatio identyczne baza=kandydat we wszystkich 10 mapach, różnią się tylko liczby rzek — zgodne z raportem. Nie powtarzałem pełnych przebiegów sekcji >10 min (rzeki high, siec-doplywy medium kontynenty) — NIE ZMIERZONO przeze mnie, opieram się na logach Operatora.
BLOKADY: brak (INFRA: podpis commitu patrz sekcja DEPLOY)
RUNDY: 1/5

## ZARZUTY (numerowane)
1. Kryterium "każda sekcja <10 min" niespełnione na kandydacie: siec-doplywy:medium:kontynenty 846-857 s (podsekcja @123 618 s), metryki:kontynenty 801 s (logi cand/). Operator zgłosił to w BLOKADY, ale nie dostarczył podziału: `metryki:*` nie ma wariantu per ziarno, a @seed istnieje tylko dla siec-doplywy; @123 samo nadal >10 min. Dowód: evidence/cand/*.log, 10-operator-claude.md sekcja "Regresja czasu".
2. Zasada testowania (maksimum): metryki rozrzutu (zadanie 4), pangea, determinizm, czasy i chat-skarby mierzone wyłącznie przy rivers=medium (DENSITY). Raport twierdzi "maksimum high — mierzone", co dotyczy tylko sekcji rzeki-sciezki/siec-doplywy; rozrzut metryk przy rivers=high (maksimum) NIE ZMIERZONO. Dowód: sekcjaMetryki/sekcjaPangea/sekcjaDeterminizm używają DENSITY, nie DENSITY_RIVERS_HIGH.
3. Opis skutku dla gracza zaniża rozrzut: "liczba rzek przesuwa się zwykle o kilka procent (±10)" opiera się na rzekiSciezki; rzeki główne przesuwają się mocniej: pangea seed 123 43->57 (+33%), seed 7 53->38 (-28%) i ścieżki 80->59 (-26%), seed 777 45->41, seed 42 55->50 (-9%). Dowód: evidence/{base,cand}/metryki_pangea.log. Wniosek o niezmienionym kształcie lądu jest poprawny.
4. Werdykt per sekcja pomija wymiar czasu w kategoriach dispatchu: 9 sekcji ma etykietę "ZMIENIA ŚWIAT BEZ REGRESJI", a kandydat ma zmierzoną regresję czasu generacji (ziarno 123, medium: ~60 s -> ~550 s na kontynentach, 15 s -> 286 s na ziemi). Operator opisał to osobno i uczciwie, więc nota, nie wada; Q59 musi czytać oba wnioski razem (brak regresji asercji ORAZ regresja wydajności).

## Ocena
Brak zmian w gra/src, gra/data i progach; narzędzie wierne oryginałowi; kluczowe liczby odtworzone (hashe, pangea 4/5 na obu, regresja ziarna 123). Zarzuty 1-3 to braki zakresu/precyzji, nie błędy poprawności. Nie wydaję werdyktu końcowego (to Final Control).

NASTĘPNY KROK: Obrona Operatora (zarzuty 1-4) -> Final Control; ewent. temat diagnostyczny wydajności riversFill ziarno 123 przed decyzją Q59.
DEPLOY/PUSH: NIE WYKONANO
