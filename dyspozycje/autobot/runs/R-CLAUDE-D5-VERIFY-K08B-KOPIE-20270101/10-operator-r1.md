STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101
GOAL: Poz. 208 — bramka verify-k08b-copies czerwona na bazie (rail 24, owned 16 różnic). Naprawić bez src/controller, bez zmian gra/, bez osłabiania bramki.
ZMIANY/COMMIT: commit a4de0115a4 na gałęzi claude-wip/d5-k8bv (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8bv), baza 135d908b04431ca15ee67f983f851058ea9f39e0 (BAZA z dispatchu). Uwaga (korekta Obrony r2, zarzut 1): wcześniej w tym raporcie podano 013fcbc30a; to commit „D5 k8bv: dispatch” będący potomkiem 135d908b04, bez zmian kodu względem bazy; pozostałe wystąpienia 013fcbc30a w tym raporcie odnoszą się do tego commita dispatchu.
  Allowlista: tools/dom-harness/{k08b-subs.mjs, gen-k08b-port.mjs, verify-k08b-copies.mjs} (3 pliki, 13+/4-). Bez zmian w src/ui/cityPanel/ (kopie K08B są poprawne względem swojego pinu), bez src/controller, Rust, gra/, package.json, .github.
  Commit raportu: osobny commit na tej samej gałęzi (SHA: patrz ostatni commit gałęzi, `git log -1`).
  Uwaga: worktree ma lokalny node_modules (npm ci w src-tauri/frontend-v2, 60 pakietów; nieśledzony).

ZNALEZIONA PRZYCZYNA (K1):
- Bramka `verify-k08b-copies.mjs` czytała pin z `--pin-dir` i porównywała kopie z nim. Kopie K08B, markery `// pin 9b019a7d8 …` i zakresy LINE_SUBS są zbudowane na pinie 9b019a7d8 (repin-ui3). Dokumenty i stałe w kodzie mówiły `edb8fb56`.
- Historia: fd0740bcd4 „Integracja D5-37” wprowadziła bloki z markerem 9b019a7d8 (wcześniej dossier P5-8-K08B.md mówi edb8fb56 — stale).
- Potwierdzenie z CI: `.github/workflows/frontend-v2.yml` krok „K-series harnesses B (pin repin-ui3-9b019a7d)” uruchamia run-k08b-rail/title/title-pin na pinie repin-ui3-9b019a7d (`.github/scripts/web-pins.tsv`). Krok K-series A (pin-manifest = edb8fb56) nie uruchamia harnessów K08B.
- Różnice edb8fb56 vs 9b019a7d8 w cityPanel.ts: 626 linii (diff 487+/139-) — są to zamierzone zmiany webu, a nie rozjazd kopii.
- Pomiar PRZED (baza 013fcbc30a, `git archive <pin> gra/src gra/data` poza repo):
  - verify --pin-dir edb8fb56: rail EXIT 1 (24 różnic), title EXIT 1 (15), owned EXIT 1 (16), purchase EXIT 1 (13)
  - verify --pin-dir 9b019a7d8: rail, title, owned, purchase EXIT 0 (OK, ORPHAN 0)
  - run-k08b-rail: edb8 30 różnic; 9b 0 różnic (87 porównań)
  - run-k08b-title: edb8 22/34; 9b 34/34
  - run-k08b-title-pin: edb8 EXIT 2 (0/1); 9b 65/65
  - Liczby 24 (rail) i 16 (owned) zgadzają się z dispatchem.

ZMIANY (K2):
1. k08b-subs.mjs: `K08B_PIN = '9b019a7d8'` (stała przed partiami) i pole `pin: K08B_PIN` w każdej z 4 partii (rail, title, owned, purchase).
2. gen-k08b-port.mjs: marker bloku z `BATCH.pin` zamiast wpisanego na stałe `edb8fb56`.
3. verify-k08b-copies.mjs: marker musi nieść pin partii; inny pin = nowy błąd `PIN: marker X (linia N) != batch pin Y` (brak cichej zgodności z --pin-dir). Regex markera przyjmuje skrócony SHA 7–40 znaków hex. Pozostałe sprawdzenia (TEXT, SUBS, COVER, EXPORT, ORPHAN) bez zmian.
- Kopie w src/ui/cityPanel/k08b-*.ts NIE zmienione (treść bloków i i18n-overlay bez ruchu). Próba przegenerowania generatorem odrzucona: generator nie odtwarza i18n-overlay (`t(...)`, `// i18n-overlay`), więc regeneracja cofnęłaby tłumaczenia (różnice: rail 50, owned 33, purchase 68, title 16 linii).
- Nie ruszono nagłówków Polskich komentarzy z „edb8fb56” w k08b-*.ts, k08b-subs.mjs i gen-k08b-port.mjs: bramka języka liczyła zmienione polskie linie jako nowy kod (21 trafień w pierwszej wersji commita; po cofnięciu tych linii 0 trafień).

TESTY (po zmianie, po commicie):
- verify-k08b-copies --pin-dir <9b019a7d8> --batch rail|title|owned|purchase: EXIT 0 (OK) ×4
- verify na pinie edb8fb56 (kontrola): EXIT 1 — rail 24, title 15, owned 16, purchase 13 różnic (bez zmian liczb; bramka nadal czerwieni na złym pinie).
- Kontrola negatywna 1 (mutant w bloku rail, linia 31 dodano `// MUTANT`): EXIT 1, `FAIL TEXT: renderOwnedBuildingsBar ... linia 2`. Plik przywrócony, cmp OK.
- Kontrola negatywna 2 (marker bloku zmieniony na edb8fb56): EXIT 1, `FAIL PIN: marker edb8fb56 (linia 28) != batch pin 9b019a7d8`. Plik przywrócony, cmp OK.
- run-k08b-rail EXIT 0 (87 porównań, 0 różnic) — jak przed zmianą
- run-k08b-title EXIT 0 (34/34) — jak przed zmianą
- run-k08b-title-pin EXIT 0 (65/65) — jak przed zmianą
- run-k08c-owned-purchase-pin EXIT 0 (61/61); run-k08c-praca-pin EXIT 0 (26/26)
- mutate-k08b-rail EXIT 0: 23 mutacje, 22 zabite, 1 równoważna, 0 nieoczekiwanych (jak przed zmianą)
- mutate-k08b-title EXIT 0: 11/11 ZABITA
- node --test tools/dom-harness/*.test.mjs: 101 pass, 0 fail
- node --test tools/i18n/check-new-code-en.test.mjs: 126 pass, 0 fail
- tools/i18n/check-new-code-en.mjs --base 013fcbc30a --head a4de0115a4 --mode error: 0 trafień (13 dodanych linii w 3 plikach)
- git diff --check: czysto (EXIT 0)
- cargo: NIE uruchamiano (brak zmian .rs, brak CARGO_TARGET_DIR do usunięcia; katalog .target nie powstał)
- Natywna aplikacja Tauri: NIE uruchamiana

BLOKADY / NOTATKI:
- verify-k08b-copies NIE jest podpięta w .github/workflows (grep: tylko tools/ i dokumenty). Bramka działa ręcznie; podpięcie do CI wymaga zmiany workflow (poza allowlistą). Do decyzji orkiestratora.
- Dokumenty P5-8-K08B.md, P5-8-K08C.md, PORTING-QUEUE.md i nagłówki k08b-*.ts oraz k08b-deps.ts nadal piszą „pin edb8fb56” (historyczne). Poprawka poza allowlistą i poza zasięgiem bramki języka w tym kształcie — osobny temat dokumentacyjny.
- Generator gen-k08b-port.mjs nie jest już źródłem prawdy dla plików z i18n-overlay (patrz wyżej); pre-existing, nie naprawiane.
- Uwaga o trailerach commita: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>`; zastosowano `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z instrukcją atrybucji sesji (systemową). Oba warianty są łatwe do podmiany przy amend, jeśli orkiestrator woli dispatch.
- Nie zmieniano gra/, src/controller, Rust, WERSJE.md, package.json, .github.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator r1 (ten sam ID, gałąź claude-wip/d5-k8bv, commit a4de0115a4): sprawdzić, że kontrola negatywna (mutant i zły pin) czerwieni, że żadna kopia nie została ręcznie edytowana, diff ograniczony do 3 plików tools/ + raport. Potem Final Control. Integracja i push tylko po READY_FOR_DEPLOY, osobna autoryzacja.
DEPLOY/PUSH: NIE WYKONANO
