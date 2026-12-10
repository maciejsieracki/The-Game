STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-CAP-ONE-EXTRA-Q1
GOAL: K4 — pomiar baza 12af28608 vs kandydat 01e3aa9ee na maksimum dyplomacji wojen (diplomacyWarLevel='trudna'), 6 partii (ziarna 4242 i 7 x 60 tur; 4242 x 100 tur), tabela + odmowySufituWspolnej.
ZMIANY/COMMIT: brak zmian kodu gry; ten raport.
TESTY: NIE ZMIERZONO. Nie uruchomiono zadnej partii ani bundla.
Ustalenia wstepne (sprawdzone):
- Kandydat 01e3aa9ee wyciagniety (detach), HEAD zgodny z dispatchem.
- Baza 12af28608 istnieje w repo (git cat-file -t: commit).
- Harness (run-alliances.cjs, allydiag-patch.py, pomiary-k6/job.sh, zestaw.py, jobs.txt) NIE wystepuje w worktree na 01e3aa9ee; jest tylko w origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 pod runs/R-WEB-DIPLO-AI-*-Q1/pomiary*/. Wymaga checkoutu z tej galezi (sparse) przed startem.
- Poziom maksimum potwierdzony w kodzie: gra/src/ui/newGameFlow.ts:2130-2131 (trudna = idx 2, kary x3, bonusy /3; linia 2637). Domyslnie 'latwa' (linia 311). Harness musi ustawic 'trudna' i potwierdzic to w readbacku kazdej partii — nie zrobiono.
- Obciazenie maszyny: load average 17,5 przy 4 rdzeniach; na maszynie dzialaja procesy chrome o CPU 20–53% (sesje spoza tego tematu). Dispatch: przy obciazeniu > 20 przegladarka pada; szesc partii (~1,5–2 h) z dwoma kanalami Chromium w tym stanie grozi uszkodzeniem przebiegu i wynikami niewaznymi.
- Wolne miejsce na / : 7,0 GB (83% uzycia).
BLOKADY:
1. Brak harnessu w worktree (wymaga checkoutu innej galezi z plikami runs/*).
2. Obciazenie CPU, load 17,5 na 4 rdzeniach, z cudzymi procesami Chromium — pomiar niebezpieczny dla wiarygodnosci i dla maszyny; wymaga odciazenia lub wolnego okna czasowego.
3. Bundle bazy/kandydata nie zbudowane (vite build poza repo).
RUNDY: 2/5 (ta runda nie zakonczyla pomiaru; zuzyto runde na rozpoznanie i brak infrastruktury).
NASTEPNY KROK: orkiestrator: (a) odciazyc maszyne (load < 8) albo wskazac okno; (b) zrobic sparse-checkout runs/R-WEB-DIPLO-AI-*-Q1/pomiary* z galezi claude/sprawdzenie-funkcjonalnosci-ek4ra0; (c) w nowej rundzie: zbudowac dist-base (12af28608) i dist-kand (01e3aa9ee) poza repo, wymusic diplomacyWarLevel='trudna', uruchomic job.sh z nohup, max 2 kanaly.
UWAGI-DLA-ORKIESTRATORA: w poprzednich seriach domyslnie 'latwa' (newGameFlow.ts:311); harness musi zostawic 'trudna' zarowno dla bazy, jak i kandydata.
DEPLOY/PUSH: NIE WYKONANO
