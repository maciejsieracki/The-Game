# 12-obrona-r1 — R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231
GOAL: Usunąć z tools/ignorowane-testy.mjs i tools/ignorowane-testy.test.mjs wewnętrzne identyfikatory po polsku (zarzut 1 Evaluatora: `powod` jako klucz wyniku), bez zmiany zachowania; KOD-EN na obu plikach 0 ostrzeżeń.
ZMIANY/COMMIT: commit fef14b19b1 (branch claude-wip/d5-ignor-en, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ignor-en), 2 pliki: tools/ignorowane-testy.mjs (5 linii), tools/ignorowane-testy.test.mjs (9 linii fixtur). Allowlista zachowana: git diff --name-only 1fc832d..HEAD (bez dyspozycje/) = tylko te dwa pliki. Nie zmieniono gra/, workflow, listy JSON ani nic poza allowlistą.
TESTY:
- git diff --check: czysto.
- node --test tools/ignorowane-testy.test.mjs: 52/52 pass.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 767/767 pass, 0 fail.
- node tools/ignorowane-testy.mjs --straznik: rc 0, `OK: 17 #[ignore] in the source, 17 list entries, all with a reason`.
- actionlint .github/workflows/*.yml: rc 0 (workflow nietknięty).
- KOD-EN, base 1fc832d0012104d3c1f5f29bda601d53b2ac6eb7 (K4): `new-code-en: 0 hit(s); 0 warning(s); 712 in-scope added line(s) in 2 file(s) checked`, rc 0.
- KOD-EN, base 38e8e9e9 (K1, po): `0 hit(s); 0 warning(s); 25541 in-scope added line(s) in 182 file(s)`. Przed rundą (raport Operatora): 22 ostrzeżenia.
- Test czerwienieje na błąd, który sprawdza (reguła przeciw samooszukiwaniu): tymczasowo wyłączono strażnik braku powodu w compareWithList (`} else if (false) {`, mjs:213) → `# pass 51 / # fail 1`. Plik przywrócony z kopii, sprawdzone grepem: `213: } else if (z.reason === null || z.reason.trim() === '') {`.
- Uwaga o zakresie: po poprawce nie uruchamiałem ponownie pomiaru „przed” na bazie 38e8e9e9 innym narzędziem; pomiar przed pochodzi z raportu Operatora (10-operator-r1.md).

BLOKADY: brak blokad technicznych. Pola `opis`/`powod` wartości listy JSON i komentarze w workflow pozostają po polsku — poza allowlistą (patrz odpowiedzi 2 i 3).

ODPOWIEDZI NA ZARZUTY EVALUATORA:

1. PRZYJMUJĘ — zarzut trafny: `powod` był wewnętrznym kluczem wyniku `findIgnored` (pending, obiekt `found`) i był czytany w `compareWithList`. Naprawione w tej rundzie:
   - tools/ignorowane-testy.mjs:131 komentarz `[{ plik, line, name, reason, form }]`, :132 `reason is null for a bare #[ignore].`
   - tools/ignorowane-testy.mjs:138 `found.push({ plik, line: pending.line, name, reason: pending.reason, form: pending.form });`
   - tools/ignorowane-testy.mjs:148 `pending = { line: i + 1, reason: ign.reason, form: ign.form };`
   - tools/ignorowane-testy.mjs:213 `} else if (z.reason === null || z.reason.trim() === '') {`
   - tools/ignorowane-testy.test.mjs: fixtury obiektów `findIgnored`/`compareWithList` w liniach 97, 98, 111, 112, 151, 152, 171, 172, 181, 182, 188, 194 zmienione na `reason:`.
   - Dowód: `grep -n powod tools/ignorowane-testy.mjs` → zostaje tylko linia 81 (ENTRY_FIELDS, klucz JSON) i 173 (lista pól wpisu JSON, `for (const field of ['plik', 'funkcja', 'pelnaNazwa', 'powod', 'dzial'])`). Zgodnie z zarzutem klucz JSON zostaje.
   - Dowód: `grep -n powod tools/ignorowane-testy.test.mjs` → zostają tylko linie 69, 132, 134, które dotyczą wpisu listy JSON (`entry({... powod ...})`, komunikat `missing field powod`).
   - Testy: node --test (767/767 pass), mutacja strażnika → 1 fail (patrz TESTY).

2. DO DECYZJI CZŁOWIEKA — nie zmieniam wartości `opis`/`powod` w tools/ignorowane-testy-lista.json. Plik listy nie jest w allowliście tematu (allowlista: tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs, katalog runu), a K2 wymaga zachowania kluczy JSON, nie mówi o tłumaczeniu wartości danych. Czy tłumaczyć treść listy to decyzja właściciela; wymaga osobnego tematu z poszerzoną allowlistą. Dowód: `git diff --name-only 1fc832d0012104d3c1f5f29bda601d53b2ac6eb7 HEAD` nie zawiera pliku listy.

3. DO DECYZJI CZŁOWIEKA — polskie komentarze w .github/workflows/tauri-gpu3d.yml nie są zmieniane: dispatch rund wyraźnie nakazuje ich nie ruszać (allowlista obejmuje tylko linie workflow cytujące komunikaty, a tu takich zmian nie było). Rozszerzenie zakresu na komentarze workflow to decyzja właściciela. Dowód: plik nie występuje w `git diff --name-only`; actionlint rc 0.

RUNDY: 1/10 (rozpatrzenie zarzutów Evaluatora, runda obrony)
NASTĘPNY KROK: Evaluator i Final Control sprawdzają commit fef14b19b1 i ten raport; zarzuty 2 i 3 do decyzji właściciela (nie blokują zgodnie z zarzutem Evaluatora).
DEPLOY/PUSH: NIE WYKONANO
