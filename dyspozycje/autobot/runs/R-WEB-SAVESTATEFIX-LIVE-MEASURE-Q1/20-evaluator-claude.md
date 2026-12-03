# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — raport Evaluatora (runda 3/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar)
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: niezależna ocena kandydata 09f8f3697 (baza 4aadd3f01).
ZMIANY-COMMIT: kandydat 09f8f3697; `git diff --name-only 4aadd3f01..09f8f3697 -- gra docs` = tylko gra/tools/savestate-live-r3.cjs (+ runs/**). Zero zmian gra/src i gra/data; allowlista OK. Nie osłabiono żadnego testu.

TESTY (własne, odtworzone):
- vite build do /tmp: OK (16,3 s). tsc i 5 bramek referencyjnych: nie uruchamiano — brak zmian w gra/src (jedyny plik gra/ to harness .cjs).
- B seed 4242, tryb control: okno przedbitewne wystąpiło w turze 1 harnessu (jedno okno), 8 tur bez pageerror.
- B seed 4242, tryb save: okna w turach 1 i 2 (u kontroli tylko 1) — czyli po zapisie w oknie ataku AI atak powtarza się: wynik zgodny z raportem Operatora (lista okien save=[3,4] vs kontrola=[3]). Błąd gry odtworzony niezależnie.
- A2 seed 1, T=5, N=6: 7/7 tur zgodne (miasta+jednostki) i 7/7 skarb wszystkich AI — zgodnie z raportem.
- Numery linii z raportu sprawdzone w main.ts: 10562, 14973, 42845, 43233, 43259, 48937 zgadzają się.
- Własna mutacja: nie dotyczy (pomiar, nie test jednostkowy); rolę dowodu kontrolnego pełni porównanie control vs save.

ZARZUTY:
1. gra/tools/savestate-live-r3.cjs, nagłówek: dokumentuje `war <seed> <mode> <out>`, ale OUT czytane z argv[6] (argv[5] to ARG5) — wywołanie wg dokumentacji nie zapisuje JSON (moje pierwsze wywołanie nie wytworzyło pliku). Drobne, nie blokuje.
2. Raport Operatora ujawnia NIE_ZMIERZONO uczciwie (HP, treść aiCmdResume, Menu->Zapisz, licznik cudu po 6 turach); wniosek „8 różnic po 6 turach” słusznie niepripisany wyłącznie utracie wznowienia. Uwaga: poziom „rzeki 9” zmierzony jako „Dużo”, B z battleAlwaysManual=true (uzasadnione w raporcie).
3. Sam kontrolny plik war-control-4242-await-T3.png jest nadpisany i identyczny rozmiarem z war-save-4242-okno-przedbitewne.png (380711 B) — Operator sam to zaznacza; nieistotne dla wniosku.

BLOKADY: brak.
RUNDY: 3/5.
NASTĘPNY KROK: Final Control; następnie temat naprawczy + pytanie ABC do właściciela (zablokować zapis w oknie ataku AI vs przywracać atak).
DEPLOY-PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: sprzątanie wykonane (/tmp/eval-ssl, dowiązanie node_modules). Dowiązanie gra/node_modules w worktree Operatora (jeśli istnieje) do usunięcia.
