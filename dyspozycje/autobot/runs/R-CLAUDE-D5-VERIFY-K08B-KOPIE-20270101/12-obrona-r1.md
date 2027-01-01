STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101
GOAL: Poz. 208 — bramka verify-k08b-copies zielona bez osłabiania; kopie K08B wierne pinowi bloku (9b019a7d8); zakres ograniczony do tools/.
ZMIANY/COMMIT: e94b776ebd4ec14677ba06f91d9854531705822d (gałąź claude-wip/d5-k8bv, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8bv). Allowlista: 1 plik, src-tauri/frontend-v2/tools/dom-harness/verify-k08b-copies.mjs, 2 linie zmienione (komentarze, bez zmiany logiki). Raport 12-obrona-r1.md dodany osobnym commitem. Nie zmieniono src/ui/cityPanel/, src/controller, Rust, gra/, package.json, .github. Plik 11-evaluator-r1.md (należy do Evaluatora) pozostaje nieśledzony i nie został dodany.
TESTY:
- Bramka verify-k08b-copies na pinie 9b019a7d8 (git archive gra/src gra/data do katalogu poza repo): --batch rail/title/owned/purchase EXIT 0 ×4; wynik "verify-k08b-copies: OK" (rail).
- Kontrola negatywna (mutant w treści bloku): w k08b-rail.ts po pierwszym markerze `// pin 9b…` dodano linię "// MUTANT" → EXIT 1, "FAIL TEXT: renderOwnedBuildingsBar różni się od pinu od linii 1". Plik k08b-rail.ts przywrócony z kopii, EXIT 0 po przywróceniu. git status bez zmian w kopiach.
- Uwaga metodyczna: mutant dopisany na końcu pliku (poza blokiem) nie czerwieni bramki — to zachowanie zgodne z projektem (bramka sprawdza bloki, nie luźny tekst), nie defekt.
- node --test tools/dom-harness/*.test.mjs: 101 pass, 0 fail.
- tools/i18n/check-new-code-en.mjs --base 135d908b04 --head e94b776ebd --mode error: 0 trafień (15 dodanych linii w 3 plikach). Poprzednia wersja commita miała 2 trafienia (polskie znaki w moich nowych komentarzach) — poprawione przed oddaniem, commit poprawiony (amend, nie wypchnięty).
- git diff --check 135d908b04 e94b776ebd: czysto (EXIT 0).
- Harnessy run-k08b-rail / run-k08b-title / run-k08b-title-pin nie uruchomione ponownie: zmiana dotyczy wyłącznie komentarzy w verify-k08b-copies.mjs, którego te harnessy nie importują (poprzednie wyniki Evaluatora: rail 87/87, title 65/65). Cargo nie uruchamiane (brak zmian .rs); CARGO_TARGET_DIR nie tworzony, nic do usunięcia.
- Pomocnicze pliki tymczasowe tylko w scratchpad (rozpakowany pin), usunięte.

BLOKADY: brak blokad tematu. Punkty 3 i 4 zarzutów wymagają decyzji (patrz niżej); nie są blokadą techniczną bramki.

ODPOWIEDZI NA ZARZUTY EVALUATORA:
1. PRZYJMUJĘ — komentarz z odniesieniem do edb8fb56 i 86d510c66 był nieaktualny. Poprawka: verify-k08b-copies.mjs:54 (w pliku zarzut wskazuje linię 55; treść znajdowała się w linii 54 — poprawiono ją): "// Marker pin = K08B_PIN (9b019a7d8); --pin-dir = checkout of that pin. Older pins (edb8fb56, 86d510c66) are rejected." Logika bez zmian (linia 56 markerRe, 67 PIN-check). Dowód: diff 135d908b04..e94b776ebd, bramka EXIT 0 ×4.
2. PRZYJMUJĘ — nagłówek dokumentacyjny w verify-k08b-copies.mjs:5 (zarzut wskazuje linię 4; treść była w linii 5) zawierał „// pin edb8fb56”. Poprawka: "Each block in `src/ui/cityPanel/k08b-*.ts` is preceded by the marker `// pin 9b019a7d8 gra/src/ui/cityPanel.ts:A-B` (K08B_PIN)". Dowód: diff, bramka EXIT 0 ×4, node --test 101/0.
3. DO DECYZJI CZŁOWIEKA — bramka nie jest podpięta do CI: potwierdzone, `grep -c verify-k08b .github/workflows/frontend-v2.yml` = 0; w workflow są tylko harnessy run-k08b-rail / run-k08b-title / run-k08b-title-pin (linie 295–297). Podpięcie wymaga zmiany .github/workflows/frontend-v2.yml, poza allowlistą tematu. Nie wykonano. Decyzja orkiestratora: czy rozszerzyć allowlistę o workflow (i w którym jobie, zgodnie z pinem K-series B repin-ui3-9b019a7d), czy zgłosić osobnym tematem CI.
4. DO DECYZJI CZŁOWIEKA — przestarzałe wzmianki edb8fb56 w nagłówkach: 
   - tools/dom-harness/k08b-subs.mjs:6, :13 (tekst prozy, nie emitowany do plików) — poza zakresem tej poprawki, bo zarzut dotyczy osobnego tematu dokumentacyjnego; nie zmieniono.
   - tools/dom-harness/k08b-subs.mjs:53, :58, :84, :89 oraz gen-k08b-port.mjs:44, :50, :70, :75 — treść jest w BATCH.header / HEADER, które generator wstawia do nagłówków plików; zmiana wymaga regeneracji src/ui/cityPanel/k08b-*.ts (plik:linia nagłówków: k08b-owned.ts:2,7; k08b-purchase.ts:2,7; k08b-rail.ts:2,8; k08b-title.ts:3,8; k08b-deps.ts:2). Regeneracja jest w allowlist tylko jako „wyłącznie regeneracja kopii”, a zmiana nagłówków w plikach generowanych to zmiana poza samą bramką. Nie wykonano; decyzja, czy to robić w tym temacie czy w osobnym dokumentacyjnym.
   - Web nie rozstrzyga tej kwestii (pytanie dotyczy wyłącznie porządku dokumentacji w porcie, nie zachowania gry), więc zgłaszam jako decyzję, nie jako pytanie „jak w webie”.

RUNDY: 1/10 (nie zmieniono; dowód naprawy w tej rundzie)
NASTĘPNY KROK: Final Control z tym samym ID na commicie e94b776ebd (plus commit raportu). Decyzje orkiestratora dla zarzutów 3 i 4 przed READY_FOR_DEPLOY. Integracja i push dopiero po READY_FOR_DEPLOY, osobna autoryzacja.
DEPLOY/PUSH: NIE WYKONANO
