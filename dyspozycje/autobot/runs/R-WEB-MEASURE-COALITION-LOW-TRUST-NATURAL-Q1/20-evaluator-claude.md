STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian gra/)
TEMAT: R-WEB-MEASURE-COALITION-LOW-TRUST-NATURAL-Q1
GOAL: pomiar koalicji AI przy progu zaufania 10 (naturalne zaufanie; lider s4242/s7; kontrola pasywna s4242)
ZMIANY-COMMIT: oceniany kandydat c7b8a5555 (rodzic 886a4736a). Ten raport: 20-evaluator-claude.md.
RUNDY: Evaluator, runda 1/5. Brak werdyktu końcowego (to Final Control).

## Co sprawdzono (dowody)
- Allowlista: `git diff --name-only 886a4736a c7b8a5555` poza runs/<ID>/ = pusto; gra/ bez zmian; `git diff --check` czysty; commit podpisany (gpgsig SSH). Brak osłabionych testów (testów nie ruszano).
- tsc / 5 bramek referencyjnych / testy tematu: NIE uruchomiono ponownie; drzewo gra/ kandydata jest identyczne z rodzicem (0 plików), więc wynik nie może się różnić od bazy. Brak node_modules w worktree.
- Powtórzenie pomiaru live NIE ZMIERZONO: katalogi /home/user/vb-low-* skasowane, run-coal.cjs i patche poza repo. Zamiast tego odtworzyłem agregaty z surowych coaldbg/coalstate/dziennik (analiza.cjs + własny skrypt serii zaufania na każdą AI).
- Potwierdzone z surowych danych: s4242 i s7: zawiązanie t28, ostrzeżenie t37, wojna t40, rozpad t43 (powód suma_sil), 1 formacja/1 rozpad/0 powtórzeń, kontrola pasywna 59/59 tur powód „lider”, 0 formacji, stosunek gracza do najsilniejszej AI 0,009–0,544. Ustawienia z readback: hard, diplomacyWarLevel trudna, 8 właścicieli.
- Własna kontrola danych: seria zaufania każdej AI — przekroczeń progu 10 zero u wszystkich AI poza jedną (AI 10 w s4242: 20→0 po wojnie, t41).

## ZARZUTY
1. (kandydat/baza) c7b8a5555 NIE jest potomkiem ea93fe86d; jego rodzicem jest 886a4736a, który jest też origin/main (ea93fe86d NIE jest w main, tylko w autobot-wip/ALLY3B-r1). `git diff ea93fe86d..c7b8a5555` pokazuje więc cofnięcie kodu progu 10 (gra/*, docs, testy) i skasowanie runs/R-WEB-DIPLO-AI-COALITION-TRUST-THRESHOLD-LOW-Q1. Kod, który mierzono, nie jest w drzewie kandydata. Integracja musi być merge/cherry-pick samego katalogu runs, nie FF na ea93.
2. (odtwarzalność) pomiar/uruchom-trzy-przebiegi.sh ma ścieżki bezwzględne (/home/user/vb-low-*) wbrew K1 „ścieżki względne”; run-coal.cjs, patch-diplo-hook.cjs, instrument-v2.patch nie są w runs/<ID>; brak skrótu bundla ani odczytu parametru progZaufaniaKoalicji w summary (readback obejmuje tylko difficulty/diplo). Że bundle miał próg 10, wynika jedynie pośrednio z flagi kandydatB = zaufanie <10.
3. (błędne liczby w raporcie operatora) s7 t41–70: raport „med ~9, maks ~18”; surowe dane: mediana 15, maks 20. s4242 t41–70: raport „maks ~19–23”; dane: 27,77 (t70).
4. (nieuzasadnione NIE ZMIERZONO / nierozwiązana anomalia) Raport mówi, że przyczyna wypadnięcia 19 w t40 (s4242) „nie została zweryfikowana”. coaldbg t40 ma `wojnaZInnymiCzlonkami`: 13→[19], 19→[13]; w s7 t41 analogicznie 1→[16], 16→[1]. Czyli członkowie koalicji (sojusz [[13,19],…] z t28) toczą wojnę między sobą dokładnie w momencie wybuchu. Nie wyjaśniono, czy to błąd gry, artefakt instrumentacji czy skutek wspólnych wojen; to wpływa na liczbę „uczestników, którzy zdążyli wypowiedzieć” (s4242: 1 z 3, s7: 1 z 3).
5. (wniosek o migotaniu/histerezie niewsparty) Zaufanie trzech AI z <10 jest stałe przez całe t2–t40 (9 / 9,5 / 3 w s4242; 3 / 9,5 / 9 w s7), żadna nie zbliża się do progu od góry ani nie przekracza go. Pomiar nie testuje migotania, więc „0 migotań” i „histereza niepotrzebna” to brak danych, nie wynik; powinno być NIE ZMIERZONO (raport częściowo to przyznaje, ale tabela i werdykt stawiają „0”). Dwie wartości (9 i 9,5) leżą 0,5–1 pkt pod progiem.
6. (wniosek „zaufanie nie ogranicza” błędny/niepełny) W obu ziarnach dokładnie 3 AI ma zaufanie <10 i limit Brązu = 3; uczestnicy = dokładnie ten zbiór. Gdyby było 1–2 takich AI, koalicji by nie było (minUczestnikow 2 / limit). Zaufanie więc wyznacza skład i osiągalność; „osiągalna 2/2” zależy od startowego rozkładu zaufania w tych dwóch ziarnach (n=2). Pole `nKandydatowB` w coaldbg = 0 mimo kandydatB=true u trzech AI — niespójne, nieopisane.
7. (artefakt scenariusza) Rozpad t43 wynika ze spadku siły uczestnika 13 z 18 515 do 1 930 w jednej turze (s4242) przy klonach gracza; to skutek sztucznego scenariusza, nie reguły; wniosek o „rzadkości” nie przenosi się na zwykłą grę (operator to zaznacza w NIE ZMIERZONO, ale werdykt tego nie uwzględnia).
8. (kontrola pasywna) gateActiveTurns=1 i bypassApplied=1 (dosypka t56) — kontrola nie jest w pełni „czysta”; koszt jednostek „normalny” (nie najwyższy) przyjęty bez pomiaru wariantu wysokiego (uzasadnione brakiem wpływu, ale niezmierzone).

Zarzuty 1–2 proceduralne, 3–6 dotyczą rzetelności interpretacji; surowe dane są spójne z tabelą operatora (poza zarzutem 3).

## BLOKADY
Brak blokady; tsc/bramki i powtórka live pominięte z powodów wyżej.
NASTĘPNY KROK: Obrona: poprawić liczby (z.3), zmienić „0 migotań/histereza” na NIE ZMIERZONO (z.5), opisać z.4 i z.6, dodać narzędzia/readback progu do runs/<ID>/pomiar. Potem Final Control.
DEPLOY-PUSH: NIE WYKONANO
