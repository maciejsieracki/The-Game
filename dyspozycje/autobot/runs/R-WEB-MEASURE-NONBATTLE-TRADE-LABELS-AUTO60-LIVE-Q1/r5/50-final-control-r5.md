STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; kod gry bez zmian w tej rundzie; kandydat zawiera kod ze stosu tematow RUDASPLIT/SALTFIX/SEANAME/TERRNAMES/SALTKEYTXT)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: niezalezny werdykt dla kandydata d07281563 (obrona po raporcie Evaluatora; kod 12e5e5eb4).
ZMIANY/COMMIT: ten raport (50-final-control-claude.md). Kandydat d07281563 = 12e5e5eb4 (kod) + obrona (30-obrona-claude.md, p2-source-proof.sh).

## Kontrola ancestry i zakresu
- git merge-base --is-ancestor d0afa9def d07281563: NIE. merge-base = 12af28608 (stara baza kandydata). Kandydat NIE jest potomkiem bazy dispatchu d0afa9def; origin/main = f9d97307d jest dalej. Integracja musi byc merge'em, nie FF.
- git diff --stat d0afa9def d07281563 jest mylacy (75 plikow, m.in. usuniecia diplo-shared-war-cap-test): to roznica dwoch linii, nie praca kandydata. Praca kandydata = git diff 12af28608 d07281563 (gra/: 17 plikow, +634/-20 wg stat; kod: battleScene.ts, wikiBundle.json, diplomacy-display.ts, diplomacy-goods.ts, text-names.ts, main.ts, terrain-names.ts, diplomacyGoodsLabel.ts, improvementAdapter.ts, postBattleSummary.ts, terrain-improvements.json + 6 testow gra/tools).
- git merge-tree d0afa9def d07281563: kod gra/ (w tym main.ts) scala sie automatycznie; konflikty WYLACZNIE add/add w raportach runs/<ID>/10-operator-claude.md i 30-obrona-claude.md (main ma juz pliki o tych nazwach).
- Allowlista: temat pomiarowy, a kandydat niesie kod gry z tematow nadrzednych. Rundy obrony i P2/P3 nie dodaly zmian gra/ (obrona: tylko p2-source-proof.sh + raport). Kod w kandydacie to material do integracji INTEG-NIEBITEWNA (#455), nie efekt tej rundy pomiarowej.

## Wlasne bramki (d07281563, gra/ po npm ci --ignore-scripts)
- tsc --noEmit: 1 blad, src/ui/eventViewport.ts(38,24) TS2488. Plik niezmieniony przez kandydata (Evaluator: ten sam blad na 12af28608). Przedistniejace, nie regresja.
- salt-horse-iron-quantity-display-test: 17 pass / 0 fail
- trade-iron-ore-separate-key-test: 18 OK / 0 FAIL
- terrain-names-display-guard-test: PASS=14 FAIL=0
- improvement-card-terrain-label-test: 53 pass / 0 fail
- resource-zero-mark-test: 19 pass / 0 fail
- wiki-no-dev-keys-guard-test: GREEN, 3 wzorce bez trafien
- 5 bramek referencyjnych: NIE URUCHOMIONO (lista komend nie jest dostepna w dispatchu tej rundy). NIE ZMIERZONO.

## Ocena zarzutow Evaluatora i obrony
1 (P2 nie odroznia bazy; x0 nie jest zmiana kandydata): przyjety przez obrone, dowod p2-source-proof.sh (main.ts:3931 baza = ten sam wzor co formatTradeGoodDisplayLabel; baza ma polarny:'Snieg' main.ts:16789, kandydat 0 wystapien, TEREN_LABEL_PL='Polarny'). ODDAL jako uwaga: wiersze "Sol x0"/"Zelazo x0" w 10-operator-claude.md nie sa efektem kandydata; sprostowanie w 30-obrona. Bez naprawy kodu.
2 (P2 nie jest renderem panelu): przyjety, NIE ZMIERZONO (lista ofert w negocjacjach, karta umowy, "(hex.zloze=sol)", "Plytkie morze" tooltip). Luka pomiarowa; wymaga haka w gra/ = osobny temat (LIVERENDER #454).
3 (P3 bez rudy): przyjety; P3 dowodzi tylko drewna/kamienia; RUDASPLIT w zapisie/wczytaniu NIE ZMIERZONO na zywo. Czesciowe pokrycie: trade-iron-ore-separate-key-test 18/0.
4 (maksimum ustawien): przyjety; P2/P3 na domyslnym ?playtest=mapa, P1 na latwa/Standardowy. NIE ZMIERZONO na maksimum. Odnotowane jako luka, nie FAIL: zmierzone elementy to etykiety/dane niezalezne od suwakow.
5 (tsc TS2488): odrzucony slusznie, potwierdzone wlasnym tsc.
Zaden zarzut nie uzasadnia FAIL kodu kandydata; to luki pomiarowe i bledne przypisanie wierszy w raporcie operatora (skorygowane).

## Zmierzone vs nie
ZMIERZONE: testy powyzej zielone; roznice baza->kandydat (Ruda zelaza/Ruda cyny jako osobne pozycje, Snieg->Polarny w podpowiedzi ruchu) dowiedzione z kodu.
NIE ZMIERZONO: zywa lista ofert, karta umowy, P3 dla rudy, maksimum ustawien, liczniki handlu per surowiec, 5 bramek referencyjnych.

BLOKADY: ancestry dispatchu (d0afa9def nie jest przodkiem d07281563) — wymaga merge'a i rozwiazania add/add raportow; brak blokad technicznych kodu.
RUNDY: FC po rundzie 5/5 Evaluatora i obronie.
NASTEPNY KROK: orkiestrator: integracja merge'em z origin/main (f9d97307d) w ramach INTEG-NIEBITEWNA (#455); konflikty tylko w raportach.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Baza dispatchu d0afa9def jest bledna dla tego kandydata (rzeczywista 12af28608); stad mylacy diff-stat.
- Konflikty add/add w runs/<ID>/10-operator-claude.md i 30-obrona-claude.md przy merge'u z main.
- 10-operator-claude.md: wiersze Sol x0 / Zelazo x0 sa efektem bazy, nie kandydata.
