# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 - raport Evaluatora (Claude), RUNDA 2/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: hybrydy: dojscie -> salwa wszystkich oszczepow (zasieg 1) -> cios wrecz w tej samej turze; po wyczerpaniu zwykla piechota; brak strzalu z dystansu > 1.
ZMIANY-COMMIT: oceniany kandydat 424f2380268b79aff4d57d62d22859512880d4e3 (baza a02c5970644d358a99fbc68846f3956b7cd96a86). Allowlista OK: units.json (6 pol "Zasieg ataku (hex)" 2->1, tylko hybrydy), battleScene.ts (+2 linie attackRange), battle-full-move-strike-test.cjs (metryka), raport Operatora. Brak zmian poza zakresem.

## TESTY (odtworzone samodzielnie, liczby z surowego wyjscia; kandydat vs baza BATLOCK-r3-cand 17743c20e)
- tsc --noEmit rc=0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0.
- battle-engagement-lock-test OK (12 scen., 3 AUTO, violations 0); -mutation-test OK (13 wykrytych).
- battle-hybrid-salvo-test OK (3 bitwy AUTO; ranged 7/13/12; violations 0).
- battle-full-move-strike-test: KANDYDAT 4/6 (FAIL (a) piechota msmInf=0; FAIL (a) strzelcy postHitThenMoveRanged=0). BAZA: 6/6. Regresja potwierdzona.
- battle-routed-pursued-destroyed-test: KANDYDAT 38 PASS / 1 FAIL ("przewaga 2:1 wrecz (ziarno z uciekinierami)": uciekinierzy nie dobiegli do krawedzi [0,0]). BAZA: 39/0. Regresja potwierdzona.
- NIE ZMIERZONO przeze mnie: pelny zestaw 83 plikow battle-*; pomiar AUTO przed/po (nie wykonal go tez Operator); wlasna mutacja dla testow dowodowych niemozliwa - plik mutacyjny nie istnieje.

## ZARZUTY
1. battle-full-move-strike-test czerwony na kandydacie (4/6 vs 6/6 baza): msmInf=0 (baza 6) i postHitThenMoveRanged=0 (baza 12). Operator tylko zmienil metryke "max jeden cios" (to zamkniete), ale dwie asercje (a) pozostaja czerwone, przyczyna niewyjasniona (hipotezy bez pomiaru moveLeft). Nie wolno przyjac - regresja w gate'ie istniejacym; wymaga naprawy kodu albo uzasadnionej zmiany testu z dowodem.
2. battle-routed-pursued-destroyed-test 38/1 vs 39/0 baza: przypadek Hastati:20 vs Hastati:10 (obie hybrydy), uciekinierzy nie dobiegaja do krawedzi. Regresja bez wyjasnienia i bez poprawki (Operator sam: "NIE ZAMKNIETE").
3. Brak pliku gra/tools/battle-hybrid-salvo-mutation-test.cjs (M1-M5 wymagane w dispatchu pkt 4). Plik nie istnieje w drzewie kandydata; brak dowodu, ze test salwy wykrywa mutacje.
4. battle-hybrid-salvo-test (gra/tools/battle-hybrid-salvo-test.cjs, l.27-29) ma tylko gorna granice (ranged > hybrids => fail; wyjatek regex dla Procarz/Lucznik/Oszczepnik); brak dolnej granicy liczby rzutow, brak asercji liczby oszczepow per jednostka (H3), sily rzutu Q92, ciosu po salwie w tej samej turze, przejscia na zwykla piechote, Triari bez oszczepow, Wojownik germanski/Gaesatae 4. Test nie jest dowodem GOAL.
5. Brak dowodu "czerwony na bazie -> zielony" dla nowych asercji testu salwy (Operator: nie policzono).
6. Brak pomiaru AUTO przed/po (szybkosc idx 9, trudnosc 1,05; zestawy rzym_grecja, hastati+lucznicy, hybrydy) - wymagany w dispatchu pkt 5.
7. Brak pelnego zestawu battle-* baza vs kandydat (83 pliki; tabela rc/pass/fail) - dispatch pkt 6.
8. Raport Operatora sam ma STATUS BLOCK i deklaruje 5 z 7 zarzutow r1 jako niezamkniete; kandydat nie spelnia kryteriow konca rundy 2 (zamknieto tylko zarzut 6: zasieg w danych - zweryfikowano: 6 pol =1, tsc/unit-power zielone, attackRange zwraca 1 dla hybryd przed wymuszeniem 2).

## Potwierdzone pozytywnie
- Zasieg hybryd w danych =1 dla Hastati, Evocati, Wojownik germanski, Thorakites, Gaesatae, Druzynnik (zarzut 6 r1 zamkniety); Medzaj/inni dystansowi bez zmian w diffie.
- Zmiana metryki full-move-strike (salvoPair) nie oslabia progow (a); sensowna, ale nie naprawia dwoch pozostalych FAIL.
- Brak osłabionych testow poza opisana metryka.

## BLOKADY
Brak infrastrukturalnych.

## RUNDY
Ocena rundy 2/5. Werdykt koncowy nalezy do Final Control.

## NASTEPNY KROK
Operator r3: pomiar moveLeft przy ciosie hybrydy i zwiazania lucznikow; naprawa lub uzasadniona korekta full-move-strike i routed-pursued; plik mutacyjny M1-M5; rozbudowa testu salwy (dolna granica, H3, Q92, cios po salwie, Triari); pelny zestaw battle-* i pomiar AUTO przy maksimum.

DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: brak tworzenia sesji/zadan; wszystkie testy uruchomione w foreground lub nohup w powloce.
