# R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 — Evaluator (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar/diagnoza; gra/ bez zmian)
TEMAT: R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1
GOAL: ustalic mechanizm przewagi obroncy w scenie 1v1 i czy jest zamierzony.
ZMIANY/COMMIT: tylko ten raport. Oceniany kandydat fc05007dac3dfec6dc2bf693b532984bffd6630e (baza d16e1d04497b39412922bf79c0cab8e95b3fd1da).
TESTY:
- Allowlista: `git diff --name-only d16e1d04..fc05007d` = 6 plikow, wszystkie pod runs/<ID>/ (10-operator-claude.md, pomiary/{comp-3v3.md, dane-surowe.json.gz, instrumentacja.patch, trace-1v1.md, trace-driver.cjs}). gra/ bez zmian. OK.
- tsc --noEmit (gra/, kandydat = baza w gra/): 1 blad `src/ui/eventViewport.ts(38,24) TS2488` (przedistniejacy, gra/ identyczne z baza). Pozostalych bramek referencyjnych nie uruchamiano: temat nie zmienia kodu gry.
- Tabele z dane-surowe.json.gz przeliczone niezaleznie: slad 1v1 (12/12: atk akt.1 dist 5, def akt.2 dist 1, pierwszy cios def, obronca), sklady (wrecz 8/8 obronca, mediana 16; mieszany 4/8, mediana 15; dystansowy atakujacy 5/8, mediana 15) — zgodne z raportem. Orientacje barb/player maja identyczne listy rund i wyniki, wiec efektywne N = 8 na sklad, nie 16.
- Odtworzenie sladu: patch zastosowany do kopii sondy, tryb pewny, ziarna 1 (barb) i 3 (player): obronca, 6 rund, `d1 a1 a2 d2 d2 d3 d4 d5 d6` — zgodne.
- WLASNA KONTROLA (kopia, usunieta z worktree): wymuszenie zatrasku wzwarcia od startu (`_refreshMeleeLatch` ustawia `_meleeLatched=true`, getter zawsze true), ziarna 1 i 3, tryb pewny: atakujacy wygrywa 2/2, slad `a1 d1 d1 a1 a2 a3 a4 a5 a6`, pierwszy cios ATAKUJACEGO przy tej samej kolejnosci aktywacji (atk dist 5, potem def dist 1). Zatrzask/„cios na dojsciu” przyczynowo odwraca wynik 1v1 — potwierdza mechanizm z raportu Operatora (czego Operator sam nie zmierzyl); przewaga po prostu przechodzi na atakujacego (n=1 w trybie pewnym).
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Obrona / Final Control; ewentualna runda 2 Operatora na zarzuty 1–3.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

1. **Cytat kodu bledny / pominiety dowod zamierzenia (`10-operator-claude.md` §1 pkt 1 i „Czy zamierzone”).** Operator wskazuje `battleScene.ts:6185` jako regule „ruch zjada MP”; to linia w `_resumeFullMoveLive` (sciezka PO zatrasku), nieuzywana przed pierwszym kontaktem. Wlasciwe miejsce przed zatraskiem to `battleScene.ts:8765–8769` (`_advanceStep`: po `_doMove`, `_canAttackFrom` → `_strikeOnArrival` zwraca false → `done()`). Dowod: komentarz w kodzie `battleScene.ts:8765` „Przed pierwszym zderzeniem wrecz: stop -- cios pada w nastepnej turze” oraz „Po zatrzasku wzwarcia: cios na dojsciu”. Operator twierdzi, ze zachowanie przed zatraskiem „nie jest tam opisane jako zamierzone” — jest opisane jawnie w komentarzu kodu. Klasyfikacja „NIEUSTALONE” pomija ten cytat (dyspozycja wymaga „ZAMIERZONE (cytat)”); brak decyzji wlasciciela w USTALENIA pozostaje prawda.
2. **Kontrole K1–K5 (kryterium dispatchu pkt 2) niewykonane, a naglowek twierdzi „Mechanizm: USTALONY”.** K1 nie zadzialala, K2–K5 „NIE ZMIERZONO”. Raport sam pisze (§3), ze mechanizm to „wniosek z kodu i sladu, nie eksperymentu” — sprzeczne z „USTALONY”. Kontrola rozdzielajaca (latch wymuszony) jest tania i dziala (patrz TESTY); Operator jej nie zrobil. Brak tez kontroli 4 kratek/MP, symetrii, zerowego terenu, wylaczonego morale/poscigu.
3. **Kontrola K1 (swap) bez dowodu w zacommitowanych danych.** `dane-surowe.json.gz` nie zawiera `setLog`/`ctrlInit` (pola z patcha nie trafily do wynikow), wiec twierdzenie „setter wywolany 6x” jest niesprawdzalne; wyniki swap sa identyczne z `ctrl=none`.
4. **Blad instrumentacji w danych surowych.** `startHp` = `{a:0,d:16}` (1v1) i `{a:25,d:35}` (3v3 wrecz) — patch sumuje `u.hp` zamiast `u.bu.hp`; pole bledne (nieuzyte w tabelach).
5. **Kwalifikacja „wada atakujacego” szersza niz dane.** §5 mowi „tak, wada” na bazie 1v1 pewny (n=1); zwiazek pierwszego ciosu z wygrana nie byl testowany przez Operatora (w 3v3 mieszanym obronca bije pierwszy 8/8, a wygrywa 4/8; w dystansowym atakujacy bije pierwszy 8/8 i wygrywa 5/8). Wniosek ograniczyc do „pierwszy cios w rundzie 1 nalezy do obroncy przy starcie 5 kratek / MP 4”.
6. **Sklady: N efektywne 8.** Tabela podaje 2 orientacje po 8, lecz sa identyczne (te same ziarna/wyniki); odnotowane tylko w opisie, nie w tabeli glownej §4. Mala proba bez CI.

## Zalety (dla Final Control)
Allowlista czysta, gra/ bez zmian; tabele zgodne z surowymi danymi; slad odtwarzalny patchem; uczciwe NIE ZMIERZONO tam, gdzie nie zmierzono; brak rekomendacji decyzji (zgodnie z dispatchem).
