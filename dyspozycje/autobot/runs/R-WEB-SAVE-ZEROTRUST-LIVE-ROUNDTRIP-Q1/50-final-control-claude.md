# R-WEB-SAVE-ZEROTRUST-LIVE-ROUNDTRIP-Q1 — Final Control (runda 1/5)

STATUS: FAIL
DOMAIN: GAME (pomiar na żywo; zero zmian gra/src)
TEMAT: R-WEB-SAVE-ZEROTRUST-LIVE-ROUNDTRIP-Q1
GOAL: pomiar na żywo skutku poprawki licznika zerowego zaufania AI w zapisie (kandydat dc57a8395 vs baza f3379986c).
ZMIANY/COMMIT: kandydat 698d8e950 (potomek dc57a8395, potwierdzone `git merge-base --is-ancestor`); diff vs baza: 4 pliki, +937 (gra/tools/save-zerotrust-live-roundtrip.cjs, 10-operator, 30-obrona, wyniki-zerotrust-live.json); allowlista OK; `git diff --name-only -- gra/src gra/data` = 0 plików.

## Weryfikacja własna
- `node --check` harnessu: OK. JSON wyników parsuje się (klucze: schema, kandydat, baza, max_ustawienia, cells).
- Kod: `zeroTrustCountersForSave` (main.ts:26151-26154) używa `partners=[ME(),...ais]` — pary AI–gracz objęte; potwierdza zarzut 6 co do kodu.
- tsc i 5 bramek referencyjnych: NIE URUCHOMIONO — brak node_modules w worktree, wolne 2,4 GB (<4 GB wymaganych); diff kandydata względem bazy nie dotyka gra/src ani gra/data, więc wyniki bramek = bazy dc57a8395 (założenie, nie pomiar).
- Pomiarów na żywo nie powtarzałem (14–28 min na przebieg, dysk); przyjmuję wyniki Operatora jako zadeklarowane, niezweryfikowane niezależnie.

## Ocena zarzutów Evaluatora
1 (brak raportu Operatora): ODDAL — dodany, treść jest krótka ale zgodna z formatem.
2 (brak harnessu): ODDAL — dodany, składnia OK.
3 (tabela >=8 komórek): NAPRAW — kryterium BINARNE dispatchu niespełnione (3 komórki: Egipt 4242 T25 para, Rzymianie 1337 T25 para, stary zapis). Brak ziarna 7, T40, T10 punktu, trybu Menu→Wczytaj. Scenariusz kontrolny spełniony (baza RÓŻNE, kandydat RÓWNE; wartości 936/260 vs 1010/332 odtworzone).
4 (stary zapis): ODDAL — zmierzony, RÓWNE, licznik 0, konsola czysta.
5 (plik zapisu, round-trip): ODDAL — pokazane trójki (24/22), round-trip RÓWNE.
6 (umowy AI–gracz): NAPRAW — kryterium dopuszcza „NIE ZMIERZONO po próbie”, ale próby nie było: harness nie zawiera umowy z graczem, w zapisach brak trójek z partnerem gracza. To brak próby, nie nieudana próba.
7 (konsola): ODDAL — 0 error, 0 pageerror; liczby ostrzeżeń podane (zbiory treści niepodzielone — uwaga).

Uwaga: zerwanie umowy T26 vs T30 nie zmierzone bezpośrednio (brak przechwycenia logów); odstępstwo harnessu (doładowanie skarbu/żywności do 300) jednakowe w obu bundlach.

## Wniosek merytoryczny
Kierunek wyniku jest pozytywny (poprawka usuwa rozjazd w 2 z 2 par kontrola/zapis, stary zapis się wczytuje), ale to 3 komórki zamiast >=8, bez UI Wczytaj i bez AI–gracz.

BLOKADY: (a) tabela >=8 komórek; (b) Menu→Wczytaj przez UI; (c) umowy AI–gracz — brak próby; (d) niezależne tsc/bramki niewykonane (dysk).
RUNDY: 1/5; werdykt FC: FAIL; decyzja właściciela: brak (sprawa techniczna).
NASTĘPNY KROK: runda 2 do TEGO SAMEGO ID: dopisać komórki (ziarno 7, T40, T10, kolejna cywilizacja, 2 komórki Menu→Wczytaj), zbudować w harnessie umowę AI–gracz i zmierzyć; dłuższy przebieg powłokowo; wolne >=4 GB.
DEPLOY/PUSH: NIE WYKONANO
