STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Runda 6: naprawa ustalenia 1 Final Control z rundy 5 — poprawna odpowiedź na zarzut 6 (cytat tools/i18n/check-new-code-en.mjs) bez zmiany kodu; weryfikacja zachowania bramki przy ostrzeżeniu.
ZMIANY/COMMIT: allowlista katalogu runu; zmieniony plik: dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101/30-operator-r6.md (ten raport). Kod harnessu i tools/i18n/ nie zmienione. Commit: SHA w polu summary orkiestratora (git log -1 w worktree claude-wip/d5-hcz). Pliki nieśledzone 11-evaluator-r1.md i 27-evaluator-r5.md NIE są w commicie.
TESTY:
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3` (worktree wt-hcz): exit 0; new-code-en: 0 hit(s); 1 warning(s) (src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2b.mjs:152, „Jednostk”); 165 linii w zakresie, 11 plików, allowed 2, mode=error.
- Wynik bramki zapisany w scratchpadzie: /tmp/claude-0/s/978716030049/scratchpad/hcz-gate-r6.txt
- `git diff --check`: czysto.
- node --test i cargo: nie uruchamiane w tej rundzie — zmiana dotyczy wyłącznie raportu (dokument), nie kodu; CARGO_TARGET_DIR nie był tworzony, nic do usunięcia.

POPRAWKA CYTATU (ustalenie 1 Final Control):
1. Cytat w raporcie 28-obrona-r5.md (zarzut 6) to: tools/i18n/check-new-code-en.mjs:1043 `severity === 'warn' ? 2 : 1`. Ten zapis jest zgodny z kodem. Nie ma w raporcie sformułowania „warn → 1”. Błędny był skrót wnioskowy, jeśli odczytywano go jako „warn = 1”. Prawidłowe mapowanie rangi (verdictRank, :1039-1044): block w komentarzu lub w nazwie testu = 4; inny block = 3; warn = 2; pozostałe (np. quoted) = 1. Ranga służy tylko do wyboru najsilniejszego werdyktu w linii, nie do kodu wyjścia.
2. Zdanie „i18n-allow dopuszcza wyłącznie blokady, ostrzeżenie nie jest dopuszczane markerem” opiera się na :1332 (komentarz „A warning needs no dispensation”; w kodzie: `if (verdict.severity === 'block' && kind !== 'comment' && kind !== 'test-name')` — tylko block może być dispensowany markerem lub listą).
3. Exit 0 przy ostrzeżeniu: potwierdzone uruchomieniem bramki (exit=0, 1 warning, 0 hit). Ostrzeżenie nie blokuje; wyjście bramki zależy od hitów (block), nie od warning.
4. Nie zmieniano kodu: tools/i18n/check-new-code-en.mjs pozostaje bez zmian.

BLOKADY:
- Poza zakresem tej rundy (dispatch rundy 6 obejmuje tylko ustalenie 1): pozostałe ustalenia Evaluatora r5 (27-evaluator-r5.md, pkt 1-5 i 7) nie były w tej rundzie ruszane; ich stan jest taki, jak w raporcie 28-obrona-r5.md.
- Ostrzeżenie „Jednostk” (run-repin-ui2b.mjs:152) pozostaje zaakceptowane i opisane (raport 26, 28); klucza gry `u.Jednostka` nie zmieniano.
- Nie zmieniano historycznych raportów 26/28; korekta jest w tym pliku.

RUNDY: 6/10 (po zamknięciu tej rundy zużyto 6 z 10; ostatni werdykt Evaluatora r5: FAIL; decyzja wymagana: brak).
NASTĘPNY KROK: Evaluator (runda 6) — weryfikacja poprawnego cytatu i exit 0 bramki; następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
