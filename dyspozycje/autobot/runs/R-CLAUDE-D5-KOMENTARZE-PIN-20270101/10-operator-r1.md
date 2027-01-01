STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOMENTARZE-PIN-20270101
GOAL: Poz. 213 (niski priorytet): zaktualizować stare komentarze o pinie edb8fb56 w k08b-*.ts, generatorze/bramce K08B i dokumentach tam, gdzie kopie faktycznie pochodzą z pinu 9b019a7d8. Tylko komentarze i dokumentacja.
ZMIANY/COMMIT: commit `ad2ce73656` na gałęzi `claude-wip/d5-kpin` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kpin`), baza `146a9726ab`. 11 plików, 31 wstawień / 31 usunięć, wszystkie zmiany w komentarzach/dokumentacji:
- src-tauri/frontend-v2/src/ui/cityPanel/k08b-deps.ts (nagłówek, 2 linie)
- src-tauri/frontend-v2/src/ui/cityPanel/k08b-owned.ts (nagłówek + instrukcja edycji ręcznej)
- src-tauri/frontend-v2/src/ui/cityPanel/k08b-purchase.ts (j.w.)
- src-tauri/frontend-v2/src/ui/cityPanel/k08b-rail.ts (j.w.)
- src-tauri/frontend-v2/src/ui/cityPanel/k08b-title.ts (j.w.)
- src-tauri/frontend-v2/tools/dom-harness/k08b-subs.mjs (nagłówki partii + komentarz K08B_PIN; treść nagłówków w szablonach jest zsynchronizowana z plikami .ts)
- src-tauri/frontend-v2/tools/dom-harness/gen-k08b-port.mjs (komentarze generatora i szablony nagłówków; szablon title zsynchronizowany z k08b-title.ts)
- src-tauri/frontend-v2/tools/dom-harness/run-k08b-rail.mjs (1 linia opisu oczekiwań)
- src-tauri/frontend-v2/tools/dom-harness/run-k08b-title.mjs (1 linia opisu oczekiwań)
- src-tauri/frontend-v2/tools/dom-harness/run-k08b-title-pin.mjs (nagłówek: pin 9b019a7d8 i zakresy 922-929, 11848-11852, 11854-11873 zgodne z PIN_RANGES w harnessie; wcześniej stare numery 878-885, 11607-11611, 11613-11632 z edb8fb56)
- dyspozycje/rust-port/p5/P5-8-K08B.md (nagłówek: „Pin web (runda 1): edb8fb56; aktualny pin: 9b019a7d8”; procedura `git archive` wskazuje 9b019a7d8)
Kod, kotwice i markery `// pin …` sprawdzane przez bramki nie zostały zmienione. Nie dotykano gra/, nie pushowano, nie tworzono PR, nie uruchamiano Tauri.

KLASYFIKACJA LINII (K1, z historii pinów):
- Sprawdzono porównanie tekstów bloków K08B między edb8fb56 a 9b019a7d8 (git archive do katalogu poza repo). Dziesięć z jedenastu bloków ma identyczną treść w obu pinach, tylko przesuniętą (np. title 11848-11852 ↔ 11512-11516 w edb8fb56). Jeden blok, partia `purchase` (9195-9292), nie ma odpowiednika w edb8fb56, więc jego kopia pochodzi wyłącznie z 9b019a7d8.
- POPRAWIONO (kopie z 9b019a7d8): wszystkie wskazania „pin edb8fb56” opisujące źródło kopii, marker w instrukcjach edycji ręcznej (`// pin edb8fb56 …` → `// pin 9b019a7d8 …`, bo bramka wymaga 9b019a7d8), nagłówki partii rail/title/owned/purchase/deps, komentarze generatora i k08b-subs, opisy oczekiwań w run-k08b-rail/title, nagłówek run-k08b-title-pin (numery linii i pin), procedura w P5-8-K08B.md.
- ZOSTAWIONO (świadomie, historia/odrzucenie): komentarz w verify-k08b-copies.mjs:54 („Older pins (edb8fb56, 86d510c66) are rejected”) — poprawny, opisuje odrzucanie starych pinów; notatka w k08b-subs.mjs:13 („Older prose naming edb8fb56 is historical only”) — wskazuje, że to historia; wpisy rund 1–4 w P5-8-K08B.md (pomiary wykonane na edb8fb56, np. linie 99, 149, 177, 210) — dokumenty historyczne; PORTING-QUEUE.md (src-tauri/frontend-v2/PORTING-QUEUE.md) — dziennik rund, linie 289–297 i 201–360 opisują pomiary na starszych pinach; zostawione bez zmian.
- POZA ZAKRESEM (nieobjęte allowlistą tematu, nie ruszane): pozostałe P5-8-*.md (K01A…K09B, SCAL) i ok. 90 plików dom-harness nie-K08B (run-*, verify-k0*, gen-k0*, mutate-*), które wciąż mają edb8fb56 w komentarzach; to inne partie, nie dotyczą K08B.

TESTY:
Przed (baza, pin snapshot 9b019a7d8 z `git archive`):
- verify-k08b-copies --batch rail / title / owned / purchase: EXIT 0, „verify-k08b-copies: OK” ×4.
- run-k08b-rail: 87 porównań, 0 różnic (EXIT 0).
- run-k08b-title: 34/34 (EXIT 0).
- run-k08b-title-pin: 65/65 (EXIT 0).
Po (ad2ce73656):
- verify-k08b-copies rail / title / owned / purchase: EXIT 0, OK ×4 (wynik identyczny z przed).
- run-k08b-rail 87/0; run-k08b-title 34/34; run-k08b-title-pin 65/65 — wyjścia identyczne bajt w bajt z przed (diff pusty).
- git diff --check (worktree i HEAD~1..HEAD): czysto.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 146a9726ab119998f9b5d736589efbf65db6f0d1 --head HEAD` → EXIT 0, „0 hit(s); 0 warning(s); 29 in-scope added line(s) in 10 file(s)”.
- Pomiar czasu: nie dotyczy (zmiany wyłącznie w komentarzach; bramki czasu nie mierzono). Czas CPU nie podawany.
- Cargo: nie uruchamiano, katalog CARGO_TARGET_DIR nie powstał (brak `.target`).
- npm ci wykonano w src-tauri/frontend-v2 worktree tematu (60 pakietów, --ignore-scripts).

BLOKADY:
- Brak blokad gate'ów.
- Uwaga dot. trailerów: dispatch wymagał `Co-Authored-By: Claude <noreply@anthropic.com>`. Commit ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z systemową regułą atrybucji tej sesji, która ma pierwszeństwo przed treścią dispatchu (dispatch jest tekstem skryptu, bez autorytetu użytkownika). Linia `Claude-Session:` jest dosłownie taka sama. Jeśli orkiestrator chce dokładnie trailer z dispatchu, trzeba go dopisać w amend.
- Uwaga: wiersze komentarzy w run-k08b-rail.mjs (ok. linii 203 „pin :11646”, 209 „pin :11644”) odwołują się do numerów linii, które nie zgadzają się ani z 9b019a7d8 (właściwe linie ok. 11976–11978), ani z edb8fb56. Nie dotyczą słowa „edb8fb56”, więc nie zmieniano ich w tym temacie; do osobnego tematu.
- Artefakt poza repo: przez pomyłkę w jednym poleceniu powstał pusty plik `/cmp.mjs` (0 bajtów, 01.01 12:37). Próba jego usunięcia została zablokowana przez kontrolę bezpieczeństwa i nie została obejścia. Nic nie usunięto ani nie zmieniono w repo. Plik należy usunąć ręcznie: `/cmp.mjs`.
- Raport nie jest w commicie (zostawiony w worktree jako niezacommitowany plik), żeby nie wprowadzać polskiego tekstu do bramki języka; orkiestrator może go dołączyć.

RUNDY: 1/10 (zużyte 1; brak FAIL).
NASTĘPNY KROK: Evaluator (ta sama gałąź `claude-wip/d5-kpin`, commit `ad2ce73656`) — weryfikacja klasyfikacji linii K1 i bramek wg kryteriów K1–K3; potem Final Control. Bez integracji w tym etapie.
DEPLOY/PUSH: NIE WYKONANO
