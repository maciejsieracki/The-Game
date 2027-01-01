STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K01A-K03-20270101
GOAL: Poz. 169: naprawić czerwone run-k01a i run-k03-units (pozostałość D5-144) albo nazwać przyczynę i właściciela.
ZMIANY/COMMIT: ocena commita 4db1d7d9c62fdf13625bd741a8b8243a68578ac2 (gałąź claude-wip/d5-k01a, baza 6ffc27538e). Diff bez 00-dispatch.md i 10-operator-r1.md: 8 plików, 149+/14-, wszystkie w allowliście (src-tauri/frontend-v2/tools/**, tools/**, .github/workflows/frontend-v2.yml). Brak zmian w gra/, src/ui/**, locales/**. Ocena nie zmienia kodu i niczego nie commituje.
TESTY: (worktree świeży, --detach na 4db1d7d9c6; npm ci w src-tauri/frontend-v2 wykonane w tym worktree; worktree usunięty na końcu)
- run-k03-units --pin-dir <git archive 9b019a7d8>: EXIT 0, asercji=34 roznic=0, brak komunikatu o martwych wpisach.
- run-k01a --pin-dir <9b019a7d8> --sel-pin-dir <edb8fb56>: EXIT 0, WYNIK ZIELONE (A,B,C,D,S,T,I,V,E,F).
- run-k03 (bez pinu): EXIT 0, asercji=33 roznic=0.
- mutate-k03-units --pin-dir <9b>: mutacji=16 wykrytych=16, EXIT 0.
- mutate-k01a --pin-dir <9b> --sel-pin-dir <edb8>: wykryte 9/9, linia zielona, EXIT 0.
- node --test tools/k-odstepstwa.test.mjs: 12/12 pass.
- node --test (frontend-v2) check-dom-harness-ci, check-frontend-ci-paths, dom-harness-run-helpers: 40/40 pass.
- node --test tools/bramki-przed-push.test.mjs (root tools): 84/84 pass.
- node tools/check-dom-harness-ci.mjs (frontend-v2): ok, harness z CI 64, poza CI z wpisem 18.
- bash .github/scripts/web-pins.test.sh: all passed.
- node tools/i18n/check-new-code-en.mjs --base 6ffc27538e --head HEAD: 0 trafień, 1 ostrzeżenie (k-odstepstwa.mjs:29, literał klucza „kcs-zdrowie-dodaje-do-wzrost”), EXIT 0.
- actionlint .github/workflows/frontend-v2.yml: EXIT 0.
- git diff --check 6ffc27538e HEAD: czysto.
- Nie powtórzono: pełnego zbioru testów frontend-v2 (1057 testów zgłoszonych przez operatora), npm run check, CI na GitHub, Tauri, Cargo (nie uruchamiano, dispatch nie wymaga).

K1 (przyczyna, plik:linia): zgodna z operatorem. run-k03-units porównywał z pinem edb8fb56, a port K03 jest na 9b019a7d8 (k03-cards.ts:505-511, K03_RETIRED). Przy 9b pozostało 7 różnic, wszystkie to wpisy rejestru tools/i18n-web-divergence.json (klucze kcs-*). Przy tabeli ODSTEPSTWA wszystkie 17 kluczy jest w rejestrze (sprawdzone), żaden z wpisów nie jest martwy. Defekty harnessu: mutate-k03-units.mjs:37 i :41 (kotwice usunięte przy repinie) — naprawione. run-k01a: czerwień wynikała z podania webu 86d510c66; kanoniczne wywołanie z 9b było zielone, naprawiono mutate-k01a M6/M8 (markery 9b) i wpięto w CI.

K2 (odstępstwa): applyOdstepstwa podstawia w wyjściu pinu tekst portu wyłącznie dla kluczy rejestru; wartości zmiennych pochodzą z pinu, ale porównanie z v2 jest dalej pełne, więc rozbieżność liczb po stronie portu nadal czerwieni. Odstępstwa nie cofają decyzji właściciela. Wpisy CI: run-k03-units i run-k01a dodane do frontend-v2.yml (web9b_dir przez web-pins.sh sha repin-ui3-9b019a7d, ten pin jest w web-pins.tsv dla frontend-v2 i jest pobierany krokiem fetch w linii 146), wyjątki usunięte z dom-harness-ci-exceptions.json, gate frontend-v2-harnesy-k w bramki-przed-push.map.json zaktualizowany.

K3: testy zielone (część zbioru, patrz TESTY); mutacje czerwieni; bramka języka 0 trafień.

Ustalenia (nity, niezmieniające zachowania, do poprawy przy okazji):
1. .github/workflows/frontend-v2.yml (komentarz nad krokiem „K-series harnesses (jsdom, pin-manifest)”, ok. linia 226-229): komentarz mówi „pass at pin edb8fb56”, a dwa harnessy w kroku są już na pinie 9b019a7d8. Oczekiwana poprawka: dopisać, że run-k03-units i run-k01a używają web 9b019a7d8 (repin UI-3-E).
2. src-tauri/frontend-v2/tools/dom-harness/run-k03-units.mjs:36: komunikat użycia nadal mówi „z edb8fb56”. Oczekiwana poprawka: „z 9b019a7d8” (jak w mutate-k01a.mjs po zmianie komunikatu na angielski).
3. src-tauri/frontend-v2/tools/dom-harness/run-k01a.mjs:111: komunikat błędu mówi „markery 86d510c66”, choć markery są na 9b019a7d8. Oczekiwana poprawka: aktualny pin w komunikacie (poza zakresem dokumentacji, nie blokuje).
4. src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs:29: ostrzeżenie języka (nie blokuje) na literale klucza rejestru „kcs-zdrowie-dodaje-do-wzrost”. Klucza nie zmieniać (musi zgadzać się z rejestrem); ewentualnie wyjątek w i18n-nazwy/gate, nie zmiana kodu.
5. src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs:3-4 (nagłówek): „pin 07d2fbd72” — stary opis pinu; nieistotne dla wyniku.

BLOKADY: brak blokad w zakresie tematu.
RUNDY: 1/10 (ocena rundy 1).
NASTĘPNY KROK: Final Control (runda 1) na podstawie tego raportu; nity 1-3 można poprawić w Operatorze bez zmiany zachowania, nie są warunkiem READY_FOR_DEPLOY. Integracja orkiestratora dopiero po Final Control; krok K-series w GitHub Actions do sprawdzenia po integracji.
DEPLOY/PUSH: NIE WYKONANO
