STATUS: PASS-WITH-NOTES (przyjęte WYŁĄCZNIE jako uczciwe NIE_ZMIERZONO; wpływ pierścienia fortów na czas tury i determinizm NIE jest rozstrzygnięty)
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-MEASURE-FORTRING-PERF-Q2
GOAL: niezależny werdykt końcowy dla kandydata 3205474627cb8eff0ca4bfe9b08c6dfbc7935a4e (baza 108246343613a9e4519b89226d21f4dd3304b286).
ZMIANY/COMMIT: kandydat 3205474627cb8eff0ca4bfe9b08c6dfbc7935a4e. `git merge-base --is-ancestor` baza->kandydat: TAK. git diff --stat: 15 plików, +1139, same nowe pliki: gra/tools/fortring-perf-run.cjs, runs/R-WEB-MEASURE-FORTRING-PERF-Q2/{10-operator,30-obrona}-claude.md, dane/SHA256SUMS, 5x dane/*.summary.json, 6x dane/proby-obrona/*. `git diff --stat baza kandydat -- gra/src gra/data` = puste. Allowlista (gra/tools/fortring-perf-*.cjs, runs/<ID>/**) zachowana; brak WERSJE.md, gra-robocza, rust-port.
TESTY (własne, surowe wyjście): node --check gra/tools/fortring-perf-run.cjs = OK. sha256sum -c dane/SHA256SUMS = 5/5 OK. tsc i 5 bramek referencyjnych NIE uruchomione: kandydat nie zmienia gra/src ani gra/data (diff pusty), a worktree nie ma gra/node_modules — bramki kodu gry nie mają obiektu zmiany. Testy tematu = pomiar; bez Chromium nie powtarzano (NIE ZMIERZONO przeze mnie). Sprawdzono dane prób: off3 ostatni wiersz t26 (ms 407,4, forts 1), ctl ostatni wiersz t33 (ms 1272,5, forts 0, owners [-1]); wiersze: ctl 34, off2 34, off3 26.
OCENA ZARZUTÓW (obrona przyjęła wszystkie 1–8, żaden nie został naprawiony):
1 (OFF n=1): ODDAL jako ograniczenie — kryterium n>=3 niespełnione; brak mediany/p95; wniosek o czasie tury niedozwolony.
2 (1 seed, fort wymuszony): ODDAL — jak wyżej; seedy 7/1337/778899 nie próbowane.
3 (determinizm): ODDAL — cztery różne hashe ON przy jednym seedzie; źródło nieustalone (możliwa przyczyna: wznowienia biegów); NIE ZMIERZONO.
4 (gateBypass): ODDAL — wpływ nieoceniony, stosowane równo w ON i OFF.
5 (ustawienia maks.): ODDAL — mapSize Maly i rivals 2 nie są maksimum, civTypesCount/barbariansLevel nieodczytywalne; pomiar niezgodny z zasadą testowania na maksimum.
6 (utrata miasta): wyjaśnione CZĘŚCIOWO, jedna kontrola (n=1). UWAGA RZETELNOŚCI: obrona twierdzi, że w off3 miasto znika (n=0) po turze 25->26, ale ostatni zapisany wiersz off3 (t26) ma cities n=1 owners [0]; powód zatrzymania (awaitingFirstPlayerCity) wg obrony nie jest potwierdzony wierszem w danych — to twierdzenie NIE jest poparte plikiem rows. Pewne w danych: w ctl miasto ma owner -1 od ok. t20 (bez fortu).
7 (dowody): ODDAL — jsonl.gz z rundy 1 poza repo; czasy per tura rundy 1 niezweryfikowalne. Dane prób obrony dołączone.
8 (sprzątanie): ODDAL — obce procesy Chromium nie ruszano; katalog /tmp tematu usunięty wg operatora.
Nic z powyższego nie jest FAIL-em jakości pracy: operator i obrona są uczciwi co do braków; kryterium binarne dopuszcza "uczciwe NIE_ODTWORZONO z tabelą prób", a tabela prób istnieje (z lukami: brak seedów).
BLOKADY: brak wyniku ON vs OFF przy fortCount>0 z >=3 powtórzeń i >=3 seedów; scenariusz tracił jedyne miasto gracza (t15-t33) — kandydat BŁĄD-GRY / artefakt harnessu, nierozstrzygnięty; determinizm NIE ZMIERZONO.
RUNDY: 2/5 (FC po rundzie 2)
NASTĘPNY KROK: orkiestrator: (a) zamknąć temat jako NIE_ZMIERZONO (rekomendowane — kolejna runda pomiarowa jest bezcelowa, dopóki scenariusz gubi miasto gracza), (b) osobny temat R-WEB-* na utratę jedynego miasta gracza przy trudnych barbarzyńcach (z zapisem zdarzeń), (c) dopiero potem ew. runda 3 pomiaru (powtarzalność bez wznowień, 3 seedy, maks. mapa/rywale). Integracja kandydata jest bezpieczna dla gry (tylko narzędzie i dokumentacja), ale nie wolno wpisywać do rejestru wniosku o wpływie pierścienia.
UWAGI-DLA-ORKIESTRATORA: sprostować w 30-obrona twierdzenie o n=0 w off3 oraz BAZA 8e3210f... (kandydat to 3205474...).
DEPLOY/PUSH: NIE WYKONANO
