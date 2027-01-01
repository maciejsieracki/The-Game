STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101
GOAL: Poz. 208 — bramka verify-k08b-copies zielona bez osłabiania; kopie K08B wierne pinowi bloku (9b019a7d8); zakres ograniczony do tools/.
ZMIANY/COMMIT: Ocena commita c9f3b414d0 (gałąź claude-wip/d5-k8bv; operator a4de0115a4 + raport r1). Diff względem bazy 135d908b04: 5 plików, +93/-4. Kod: 3 pliki w src-tauri/frontend-v2/tools/dom-harness/ (k08b-subs.mjs, gen-k08b-port.mjs, verify-k08b-copies.mjs) — mieszczą się w allowliście. Pozostałe: dispatch i raport operatora w katalogu runu. Brak zmian w src/ui/cityPanel/, src/controller, Rust, gra/, package.json, .github. Zakres zgodny z allowlistą.
TESTY (pomiar Evaluatora we własnym worktree c9f3b414d0, worktree usunięty; npm ci w worktree tylko do testów):
- Piny web zrobione git archive: 9b019a7d8 i edb8fb56 (gra/src, gra/data), poza repo.
- verify-k08b-copies --pin-dir <9b019a7d8> dla rail/title/owned/purchase: EXIT 0 ×4 (OK).
- verify --pin-dir <edb8fb56> (kontrola): EXIT 1 ×4 — rail 24, title 15, owned 16, purchase 13 różnic. Liczby zgodne z dispatchem (24/16) i z raportem operatora (15/13 też).
- Kontrola negatywna A (mutant: linia "// MUTANT" w k08b-rail.ts): EXIT 1, FAIL TEXT renderOwnedBuildingsBar.
- Kontrola negatywna B (marker bloku zmieniony na edb8fb56): EXIT 1, FAIL PIN: marker edb8fb56 (line 28) != batch pin 9b019a7d8.
- Pliki kopii przywrócone; git status czysty.
- node --test tools/dom-harness/*.test.mjs: 101 pass, 0 fail.
- node --test tools/i18n/check-new-code-en.test.mjs: 126 pass, 0 fail.
- tools/i18n/check-new-code-en.mjs --base 135d908b04 --head c9f3b414d0 --mode error: 0 trafień (13 linii w 3 plikach).
- run-k08b-rail --pin-dir <9b>: 87 porównań, 0 różnic, EXIT 0. run-k08b-title-pin --pin-dir <9b>: 65/65, EXIT 0.
- git diff --check 135d908b04 c9f3b414d0: czysto (EXIT 0).
- Cargo i aplikacja Tauri: nie uruchamiane (brak zmian .rs; zgodnie z dispatchem).
Ocena merytoryczna (K1/K2):
- K1: Przyczyna potwierdzona. CI .github/workflows/frontend-v2.yml linie 243–277: K-series A (pin-manifest = edb8fb56) nie uruchamia harnessów K08B; K-series B uruchamia je na repin-ui3-9b019a7d (web-pins.tsv linia 6). Markery bloków w k08b-*.ts to 9b019a7d8. Historia: fd0740bcd4 (Integracja D5-37) wprowadziła marker 9b. Zgodne z raportem operatora.
- K2: Bramka nie jest osłabiona. Zawężono akceptowane markery z trzech pinów do jednego (K08B_PIN = 9b019a7d8) i dodano błąd PIN przy niezgodności. Żadna kopia nie została ręcznie edytowana ani przegenerowana. Zachowanie portu bez zmian (diff nie dotyka plików k08b-*.ts).
- K3: Harnessy K08B zielone jak przed zmianą (potwierdzone). node --test zielone. diff --check czysty. Bramka języka 0 trafień.
BLOKADY: brak blokad w zakresie tematu.
UWAGI (nie blokują):
1. Nieaktualne komentarze w zmienionym pliku: tools/dom-harness/verify-k08b-copies.mjs linia 55 (komentarz „marker pin edb8fb56 albo web 86d510c66”) oraz linia 4 (nagłówek: „Każdy blok … markerem `// pin edb8fb56 …`”). Kod akceptuje już tylko 9b019a7d8, więc komentarze są błędne. Poprawka: zmienić na „marker pin = K08B_PIN (9b019a7d8)”.
2. Bramka nie jest podpięta do CI (potwierdzone grepem; operator to zgłosił). Dispatch wymaga „bramka zielona”, co jest spełnione lokalnie. Brak CI oznacza, że przyszły dryf kopii nie zostanie wykryty automatycznie. Podpięcie wymaga zmiany workflow poza allowlistą — decyzja orkiestratora, nie defekt tej zmiany.
3. Nagłówki k08b-*.ts, k08b-subs.mjs (komentarz „pin edb8fb56”) i gen-k08b-port.mjs nadal opisują edb8fb56 jako historyczny. Operator świadomie tego nie ruszył (bramka języka). Do osobnego tematu dokumentacyjnego.
4. Baza w dispatchu to 135d908b04, a operator podaje 013fcbc30a (commit dispatchu). Diff względem 135d908b04 i tak obejmuje tylko zamierzone pliki, więc to rozbieżność w opisie, bez wpływu na wynik.
5. Generator gen-k08b-port.mjs nie odtwarza i18n-overlay, więc nie jest już źródłem prawdy dla plików z overlay (różnice: rail 50, owned 33, purchase 68, title 16 linii). Pre-existing, poza zakresem.
RUNDY: 1/10
NASTĘPNY KROK: Finalna kontrola (Final Control) z tym samym ID. Opcjonalnie przed nią: poprawka komentarzy z uwagi 1 (plik tools/dom-harness/verify-k08b-copies.mjs, linie 4 i 55) w ramach Obrony, bez zmiany logiki. Integracja i push dopiero po READY_FOR_DEPLOY, osobna autoryzacja.
DEPLOY/PUSH: NIE WYKONANO
