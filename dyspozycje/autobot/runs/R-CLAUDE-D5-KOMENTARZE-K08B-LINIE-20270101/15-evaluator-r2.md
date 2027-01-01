STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101
GOAL: Poz. 230: nieaktualne numery linii pinu 9b019a7d8 w komentarzach harnessów K08B skorygowane; wyniki harnessów i verify-k08b-copies bez zmian; diff check czysty; bramka języka 0 trafień.
ZMIANY/COMMIT: Ocena commitu 6b08a4bdb3 (gałąź claude-wip/d5-k8ln, baza 6038e763699e). Zakres diffu = allowlista: 5 plików src-tauri/frontend-v2/tools/dom-harness/*k08b* (k08b-subs.mjs, mutate-k08b-rail.mjs, run-k08b-rail.mjs, run-k08b-title.mjs, run-k08b-title-pin.mjs) + katalog runu (00-dispatch.md, 10-operator-r1.md, 14-operator-r2.md). gra/: 0 linii różnicy. Commity łańcucha: 923bc9fe68 (R1), 62cd53d678 (R2 etykiety), 6b08a4bdb3 (R2 raporty). Nie nowe zmiany przez Evaluatora; worktree oceny usunięty, bez commitów.
TESTY (świeży worktree --detach 6b08a4bdb3, pin 9b019a7d8 rozpakowany przez git archive gra/src gra/data):
- run-k08b-rail.mjs --pin-dir: 87 porównań, 0 różnic, rc=0 (zgodne z raportem Operatora R2).
- run-k08b-title.mjs --pin-dir: 34/34 zgodnych, rc=0.
- run-k08b-title-pin.mjs --pin-dir: 65/65 zgodnych, rc=0.
- verify-k08b-copies.mjs --pin-dir --batch rail: OK; --batch title: OK.
- mutate-k08b-rail.mjs --pin-dir --tmp-dir: 23 mutacje, 22 zabite, 1 równoważna (scale-const), 0 nieoczekiwanych, rc=0 (korekta R1 potwierdzona).
- git diff --check 6038e763 HEAD: czysto, rc=0.
- tools/i18n/check-new-code-en.mjs --base 6038e763 --head HEAD --mode error: 0 trafień, 0 ostrzeżeń, 51 linii w zakresie w 5 plikach, allowed 7, rc=0.
- Weryfikacja numerów linii (K1): sprawdzono treść pinu 9b019a7d8 (gra/src/ui/cityPanel.ts) dla ~70 cytowanych numerów, m.in. 11045, 11047, 11049, 11050, 11394, 11400, 11402-11405, 11408, 11409-11412, 11411, 11414, 11948-11950, 11952, 11953-11960, 11962-11963, 11965-11969, 11972, 11975-11981, 11987, 11994-11999, 12002, 9596, 9598-9611, 9288-9290, 11132, 11890, 11848-11872, 11941-11986. Wszystkie zgodne z treścią linii. Kotwice PIN-ANCHOR w run-k08b-rail.mjs (runtime) przechodzą. Brak pozostałych starych numerów (11607, 11618, 11628, 11644, 11646, 9287 itd.) w plikach allowlisty; pozostałe wystąpienia edb8fb56/86d510c66 to zdania historyczne (k08b-subs.mjs:13, verify-k08b-copies.mjs:54).
- Poz. 213: origin/claude-d5-kpin-fc (1d0272ee2f) jest przodkiem bazy 6038e763 (zweryfikowane git merge-base).
BLOKADY: Brak blokad technicznych.
RUNDY: 2/10
NASTĘPNY KROK: Final Control R2, potem integracja przez orkiestratora. Notatki poniżej nie wymagają poprawki w tym temacie.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. (nota, nie wada) src-tauri/frontend-v2/tools/dom-harness/run-k08b-rail.mjs:238, :239, :252, :285, :287, :288 — dopisane markery `// i18n-allow: pinned Polish UI text used as test expectation` na liniach, których literały są oczekiwanym tekstem pinu (testowe wartości, nie komentarze). Mechanizm jest udokumentowany w tools/i18n/check-new-code-en.mjs (allowMarker, linia ~199) i ma powód; bramka przechodzi z 0 trafień. Orkiestrator decyduje o akceptacji (zgodnie z notą Operatora R1/R2); alternatywa to osobny temat na zmianę porównania w harnessie.
2. (nota, nie wada) K2 mówi „tylko komentarze”, a zmiany obejmują też etykiety i tekst generowany: mutate-k08b-rail.mjs:55 (opis mutanta scale-const, przetłumaczony na angielski, tekst pokazywany w wyniku), run-k08b-title-pin.mjs:96 (nagłówek generowanego bundla). Wyniki harnessów są identyczne przed i po, więc nie zmieniają zachowania testów. Nie wymaga poprawki.
3. (kosmetyka) run-k08b-rail.mjs:201 i k08b-subs.mjs:122 — zakresy w komentarzach „pin :11941-11985” przy a..b 11941-11986 są opisane w komentarzu k08b-subs.mjs:122 (wyjaśnione), bez błędu.
