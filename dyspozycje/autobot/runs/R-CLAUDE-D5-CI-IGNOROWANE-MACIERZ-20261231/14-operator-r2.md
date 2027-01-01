# 14-operator-r2 — R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231
GOAL: Żaden test nie jest tracony przez limit joba: suma limitów w każdej części mieści się w jej timeout.
ZMIANY/COMMIT: Runda 2 naprawia zarzut 1 z 13-final-control-r1 bez zmiany kodu. Zmiana: dopisanie jobu `ignorowane-plan` (oraz matrix w jobie `ignorowane`) do allowlisty z uzasadnieniem, plus niniejszy raport. Zmieniony plik w commicie: tylko ten raport (14-operator-r2.md). Kod workflow i narzędzi nie zmieniony w tej rundzie.
Allowlista tematu po rundzie 2 (rozszerzona o job planu, z uzasadnieniem):
- `.github/workflows/tauri-gpu3d.yml`: job `ignorowane` (limit i matrix w tym jobie) oraz nowy job `ignorowane-plan`. Uzasadnienie rozszerzenia: matrix jobu `ignorowane` (K2, podział po grupach budowy) potrzebuje klucza grup z outputu jobu planu (`needs: ignorowane-plan`, `outputs.grupy`). Job planu uruchamia straznik raz (`--straznik`) i wypisuje grupy (`--grupy`), żeby każdy job matrix tylko budował i uruchamiał swoją grupę. Job planu nie uruchamia żadnego testu i nie buduje kodu Rust; ma timeout-minutes 10. Zmiany w innych jobach workflow: brak.
- `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, `tools/ignorowane-testy-lista.json` (bez zmian w tej rundzie).
- Katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231/`.
Poza allowlistą w tej rundzie: nic. Brak zmian w `gra/`, brak `git add -A`.
TESTY: Runda 2 nie zmienia kodu wykonywalnego, więc bramki K3–K4 z rundy 1 nie wymagają ponownego biegu dla zmiany kodu. Wykonane kontrolnie na worktree tematu (commit 4d4f2fc plus ta zmiana):
- `git diff --check`: wynik w sekcji poniżej (po commicie powtórzony).
- Nie uruchamiano Cargo, `npm ci` ani natywnej aplikacji Tauri; nie było potrzeby, bo nic nie kompilowano. Katalog CARGO_TARGET_DIR nie został utworzony.
BLOKADY: Brak technicznych blokad. Niemierzalne nadal: zmierzone czasy testów (K1). Lista `tools/ignorowane-testy-lista.json` nie ma pola z czasem, a w repo nie ma logów przebiegów CI, więc czasy pozostają szacunkiem (limity są górną granicą).
Ustalenia Final Control 13-final-control-r1 i decyzja rundy 2:
1. (zarzut 1) NAPRAWIONE: job `ignorowane-plan` i matrix w `ignorowane` są dopisane do allowlisty z uzasadnieniem (wyżej) i opisane w tym raporcie.
2. (zarzut 2) ODDALONE: `tools/ignorowane-testy.mjs:400` już zwraca komunikat po angielsku (`--grupa needs a group key (see --grupy)`). Brak zmiany.
3. (zarzut 3) ODDALONE: `tools/ignorowane-testy.mjs:601` już zwraca komunikat po angielsku (`error: cannot read ...`). Komunikat polski z linii 577 istnieje w bazie 625e500a, poza diffem. Brak zmiany.
4. (zarzut 4) ODDALONE: koszt +30–40 min jest szacunkiem zgodnym z K2, nie pomiarem. Brak zmiany; w raporcie i w komentarzu workflow jest oznaczony jako szacunek.
5. (uwaga niebloki­rująca) 11 ostrzeżeń KOD-EN o polskich identyfikatorach `sprawdz*` w `tools/ignorowane-testy.test.mjs` (linie 501–511): nie wymagają poprawki; nie zmieniano.
RUNDY: 2/10. Ostatni werdykt Final Control: PASS-WITH-NOTES (runda 1) wymagała naprawy zarzutu 1, który jest naprawiony tutaj.
NASTĘPNY KROK: Evaluator (runda 2) sprawdza, że allowlista i opis jobu `ignorowane-plan` są w raporcie zgodne z diffem; następnie Final Control (runda 2). Integracja orkiestratora dopiero po tym; READY_FOR_DEPLOY nie wystawiono.
DEPLOY/PUSH: NIE WYKONANO
