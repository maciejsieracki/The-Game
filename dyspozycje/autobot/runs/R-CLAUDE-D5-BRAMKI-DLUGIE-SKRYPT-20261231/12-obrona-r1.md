STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DLUGIE-SKRYPT-20261231
GOAL: Poz. 150: jeden skrypt w tools/ uruchamiajacy dlugie bramki (client, bridge, frontend) z czasami, z opisem uzycia; nie dublowac tools/bramki-przed-push.mjs.
ZMIANY/COMMIT: baza cded603bd31ad6664dfb2df115bbd535da3f27f1 (Operator r1). Commit Obrony r1 w worktree claude-wip/d5-bramki-dlugie (SHA w polu commit odpowiedzi StructuredOutput). Allowlista: tools/bramki-dlugie.mjs (+6/-1: walidacja pustej listy --tylko), tools/bramki-dlugie.test.mjs (+7: asercje dla --tylko "", ",", ",,"). Brak zmian w gra/, brak git add -A, brak zmian w pliku runu innym niz ten raport.

ODPOWIEDZI NA ZARZUTY EVALUATORA (11-evaluator-r1.md):

1. PRZYJMUJĘ — Zarzut trafny. Przed poprawka: `node tools/bramki-dlugie.mjs --lista --tylko ""` wypisywal "Dlugie bramki (14)" i kod 0 (zweryfikowane w worktree). Poprawka: tools/bramki-dlugie.mjs:70-75, w galezi `--tylko` po `split(',').filter(Boolean)` sprawdzenie `if (prefiksy.length === 0)` rzuca `UsageError("--tylko wymaga co najmniej jednego prefiksu")`, wiec blad uzycia -> kod 2 (selectLongGates nie dostaje juz pustej listy prefiksow). Dowod po poprawce: `node tools/bramki-dlugie.mjs --lista --tylko ""` -> stderr "--tylko wymaga co najmniej jednego prefiksu" + usage, kod 2; `--tylko ","` -> ten sam wynik, kod 2; `--lista --tylko client,bridge,frontend` -> "Dlugie bramki (4)", kod 0 (bez zmian). Test: tools/bramki-dlugie.test.mjs:54-56 (parseArgs rzuca dla '', ',', ',,') oraz tools/bramki-dlugie.test.mjs:~131-133 (main zwraca 2 dla --tylko '' i ','). `node --test tools/bramki-dlugie.test.mjs`: 11/11 zielonych (przed poprawka tez 11/11, bo testy nie obejmowaly tego przypadku; teraz asercje pokrywaja przypadek).

2. DO DECYZJI CZŁOWIEKA — Zarzut nie wymaga zmiany kodu i nie jest sam w sobie bledem. Test czerwieni (tools/bramki-dlugie.test.mjs:77-100, nazwa 'runner: a green fixture...') mutuje atrapę bramki: polecenie `node -e 'console.log("blad"); process.exit(1)'` (linia 90), a nie kopie prawdziwego runnera. Dispatch K3 mowi "testy node dla wyboru bramek i kodu wyjscia (mutacja czerwieni test)"; nie precyzuje, czy mutacja ma dotykac kopii runnera. Ewaluator sam stwierdza, ze spelnia K3 w sensie dispatchu. Czy wymagac mutacji kopii prawdziwego runnera, rozstrzyga intencja właściciela; artefakt tego nie rozstrzyga. Nie zmieniano.

3. DO DECYZJI CZŁOWIEKA — Pelny bieg dlugich bramek na zywo nie byl wykonany (ewaluator: ok. 35 min CPU; client-testy ~11 min, bridge-contract-cjs ~20 min, frontend ~128 s). Ta runda tez nie uruchomila ich na zywo, bo wspolny host obsluguje inne tematy (dispatch: czasy porownywac w tych samych warunkach). Dowod sciezki zielonej i czerwonej: testy atrapami (11/11). Dowod sciezki z kodem 2 na realnej bramce: ewaluator, `--bramka frontend-v2-testy-node` -> [NIE SPRAWDZONO] z czasem real/user/sys, komunikat NIEPELNY, kod 2. Decyzja, czy przed zamknieciem tematu wymagany jest pelny bieg na zywo (lub oznaczenie luki w raporcie FC), nalezy do wlasciciela/FC; nie blokuje to commita.

TESTY (po poprawce, worktree cded603 + zmiany Obrony):
- node --test tools/bramki-dlugie.test.mjs: 11 pass, 0 fail.
- node --test tools/bramki-przed-push.test.mjs: 66 pass, 0 fail.
- node --test tools/i18n/check-new-code-en.test.mjs: 122 pass, 0 fail.
- git diff --check (przed commitem): czysty.
- node tools/i18n/check-new-code-en.mjs --mode error --base 29c525b6ce: 0 trafien, 0 blokad, 8 ostrzezen informacyjnych, exit 0.
- Nie uruchomiono dlugich bramek cargo ani npm (wymog dispatchu: bez zbednych biegów na wspolnym hoscie); brak CARGO_TARGET_DIR do usuniecia.

BLOKADY: brak blokad technicznych. Otwarte decyzje: ODP. 2 i 3 (powyzej).
RUNDY: 1/10 (Obrona r1)
NASTEPNY KROK: Operator/Evaluator na nowym SHA (test --tylko pusty + poprawka linia 73); potem Final Control, który powinien odnotowac luke z zarzutu 3.
DEPLOY/PUSH: NIE WYKONANO
