# R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1 — raport Evaluatora (Claude), runda 1/5

STATUS: FAIL
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: niezależna ocena kandydata 0ce2db976 (baza ebfb05805)
ZMIANY/COMMIT: ten plik. Kandydat: allowlista CZYSTA (git diff --name-only ebfb05805..0ce2db976 = tylko runs/<ID>/ : raport, pomiary/drive.cjs, summary.txt, 12 JSON); zero zmian w gra/; żaden test nie osłabiony.

## Zarzuty
1. Przyczyna (B3 18519ecfa -> "hybryda nie strzela + M2 blokuje wręcz") jest tylko WNIOSKIEM Z KODU, a moja mutacja ją obala. Kopia ebfb05805/0ce2db976 poza repo, ziarna 1 i 3, siege=1, skip:
   - baseline: remis, atk 28 / def 27 (oba ziarna) — reprodukcja potwierdzona (34 s i 26 s);
   - MUT1 (_siegeApproachRestricted: zwolnienie hybryd jak strzelców, battleScene.ts ~8372): remis 28/27 (oba);
   - MUT2 (cofnięte oba wyłączenia strzału hybryd: canShoot l.1497 i _unitCanRangedAttack l.12404): remis 28/27 (oba).
   Czyli cofnięcie dokładnie tych mechanizmów, które raport wskazuje (K3), NIE usuwa zastoju. Wniosek "luka hybryd = przyczyna" nieudowodniony; raport sam przyznaje brak izolacji (sekcja K3).
2. K2 niezrealizowane: brak pozycji/rozkazów/powodów braku ataku w rundach 35–150, brak stanu muru/bramy; raport nie wyjaśnia, dlaczego 10 łuczników atakujących nie zabija obrońców przy defhp=0.04 (sam przyznaje jako "najważniejsza luka"). Cel dispatchu (PRZYCZYNA) niespełniony.
3. K4 (scenariusz z machinami) NIE ZROBIONY, więc nie rozstrzygnięto (a) zamierzone vs (b) błąd; klasyfikacja "(c)-pułapka/luka" bez dowodu.
4. K3 bisekcja ograniczona do ziarna 1 i 8 punktów (ziarna 3 i 5 nie bisekowane); brak rund dla commitów przed 18519ecfa. Dispatch wymagał też commitów łańcucha B3…; zakres nieobjęty różnicą B3 vs reszta (B3 zmienia też salwę/_doAttack, nie izolowano).
5. Niespójność danych: tabela K1 i zdanie "obrońca nie ginie / 0 poległych przegranego" vs własne wyniki "def na mapie 27" (z 28) — 1 obrońca polegał na B7 (potwierdzone u mnie: def5 brak w exportedIds). Teza "nikt nie ginie" fałszywa; ginący obrońca wskazuje, że strzelcy/ktoś jednak trafia.
6. Pytanie ABC (warianty A/B/C hybryd) oparte na nieudowodnionej przyczynie (zarzut 1); wariant A "rzut przez mur" jest sprzeczny z M2/ustaleniami o murze bez sprawdzenia; nie nadaje się do turnieju C-018 przed ustaleniem przyczyny.
7. Baza: rundy NIE ZMIERZONO, ziarno 3 bazy NIE ZMIERZONO — brak porównywalnego pomiaru przed/po na tych samych ziarnach (ZASADA: pełny pomiar).

## Zgodne
Allowlista OK; brak zmian gry/testów; pomiary reprodukowalne (remis 150 rund na B7); pierwszy zły commit w bisekcji ziarna 1 wskazany spójnie (nie weryfikowałem osobno; MUT2 sugeruje, że mechanizm jest inny niż opisano). Nie wydaję werdyktu końcowego.

## Czego nie zmierzono
Bisekcji nie powtarzałem; ziarna 5; pozycje/rozkazy; machiny.

NASTĘPNY KROK: runda 2 Operatora z instrumentacją (kto strzela do kogo, czemu łucznicy nie dobijają, stan muru) i K4.
DEPLOY/PUSH: NIE WYKONANO
