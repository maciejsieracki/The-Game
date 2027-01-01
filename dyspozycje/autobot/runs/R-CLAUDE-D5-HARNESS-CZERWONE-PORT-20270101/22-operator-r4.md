STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).

ZMIANY/COMMIT:
- Gałąź claude-wip/d5-hcz, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz. Bazowy commit rundy 3: 9138af4a74.
- 1601496184 — poprawki punktów 1-5 z FC r3 (kod + logi-r5 + .gitattributes):
  - run-repin-ui2b.mjs: STARA_KOSZT = 30 usunięte. Wartość czytana z gra/data/units.json (wpis Wojownik, pole kosztu pieniężnego): 5 (plik:8 na 07d2fbd72 i 86d510c66). Komentarze „ze sceny” usunięte. Założenie surcharge = nowy − stary opisane jako NIEPOTWIERDZONE na 07d2fbd72 (unitReplacePicker.ts:158 nie ma wzoru dopłaty); potwierdzone na 86d510c66 (unitReplacePicker.ts:143 ma opis dopłaty; picker 0 różnic).
  - run-level2.mjs:148: contentHash = `harness-pin-${pinLabelOf({ pinDir: PIN_DIR })}` (import pin-label.mjs), bez zmiany asercji.
  - run-repin-ui2d.mjs: contentHash = 'harness-pin-' + I.PIN_LABEL, etykieta z pinLabelOf({ pinDir: WEB_DIR }) przekazana przez INPUT (kod uruchamiany w przeglądarce).
  - run-repin-ui2e-cycles.mjs: approved=<n> w linii podsumowania i w JSON (totalApproved liczone w pętli podsumowania; wcześniej zmienna nie była zdefiniowana, dodana).
  - dyspozycje/.../.gitattributes: `logi-*/*.out -whitespace` (kontrola białych znaków tylko dla kodu; logi przechwycone zostają nietknięte). Wynik git diff --check 2eb058a2..HEAD: 0 linii (było 60).
  - logi-r5/: ui2b-07d2fbd72.out, ui2b-86d510c66.out, ui2d-86d510c66.out, ui2e-cycles-07d2fbd72.out.
- 767f6aaed6 — poprawka bramki języka (punkt nowy w tej rundzie): komentarze i komunikat w kodzie po angielsku; polskie klucze danych gry (Pieniądz (koszt)) oznaczone „i18n-allow” z powodem; linia podsumowania ui2e-cycles oznaczona „i18n-allow” (format używany przez skrypty mutacji).
- Raport: 22-operator-r4.md (ten plik), commit osobny po tej rundzie.
- Nie zmieniano: src/**, Rust, gra/, asercji. Nie dotykano untracked pliku 11-evaluator-r1.md (nie jest częścią tej rundy).

TESTY:
- node --check: run-level2.mjs, run-repin-ui2b.mjs, run-repin-ui2d.mjs, run-repin-ui2e-cycles.mjs — OK.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 2eb058a2` — 0 trafień (po 767f6aaed6; 1 ostrzeżenie, 2 dopuszczenia i18n-allow). Przed poprawką: 6 trafień (wszystkie moje nowe linie), naprawione.
- git diff --check 2eb058a2..HEAD — czysto. git diff --check (drzewo robocze) — czysto.
- Pomiary (przed ostatnią zmianą wyłącznie komentarzy/nazwy stałej; wartość STARA_KOSZT = 5 się nie zmieniła):
  - ui2b na 07d2fbd72 (EXIT 1, scen=192×2, kroków=1356, PIX_różnych=8, asercji_pokrycia=55/55, błędów_strony=0, różnic=1014). Per rodzaj: ai 0; merge 0; split 166 (split-2-nav i in.); picker 172; siege 668.
  - ui2b na 86d510c66 (EXIT 1, PIX_różnych=4, asercji_pokrycia=55/55, błędów_strony=0, różnic=703). Per rodzaj: ai 0; merge 31; split 0; picker 0 (warunek FC „picker 0 różnic na 86d510c” SPEŁNIONY); siege 668.
  - ui2d na 86d510c66: różnic=326 (modułów=5, przypadków=797), pageerror/console.error=0. Nie zmierzono na 07d2fbd72 w tej rundzie.
  - ui2e-cycles na 07d2fbd72: modułów=3, przypadków=9335, różnic=1412, approved=0 (nowa linia podsumowania działa), jsdomErrors=0, consoleErrors=0.
- ui2b na 07d2fbd72 (pin web 07d2fbd72; harness r4 = 1601496184, bez naprawy): 1014 różnic, scen=192×2 (logi-r5/ui2b-07d2fbd72.out). Wiersz HEAD (po naprawie r5) w tabeli raportu 24 i w 26-operator-r5.md.
- Uwaga metodyczna: uruchomienie `--kinds picker` daje COVER-FAIL (asercje pokrycia 0/4) i kroków=0. Przyczyna: filtr w run-repin-ui2b.mjs:456 porównuje `name.split(/[\d@ ]/)[0]` (np. „picker-”) z KINDS, więc nazwy z myślnikiem nie przechodzą. Błąd istnieje przed tą rundą (nie wprowadzony przez poprawki). Nie naprawiany w tej rundzie (poza zakresem punktów FC); pełny zestaw scen działa.
- Nie uruchomiono w tej rundzie: run-level1a, run-level2, run-c4, run-cycles, run-hud-empire (brak pomiaru na 07d2fbd72 w r4). Poprawka contentHash w run-level2 nie była uruchamiana (tylko składnia i bramka).
- Cargo: nie uruchamiano (brak zmian w Rust); brak katalogu CARGO_TARGET_DIR do usunięcia.

K1 — stan i klasyfikacja (jawnie niedomknięte):
- picker, 07d2fbd72 (172 różnice): przyczyna = dryf webu między pinami. Web 07d2fbd72 ma „Koszt = pełna rekrutacja nowej jednostki” (unitReplacePicker.ts:158); web 86d510c66 ma opis dopłaty (unitReplacePicker.ts:143) i tam picker daje 0 różnic. Port implementuje zachowanie 86d510c66. Werdykt wstępny: PORT względem pinu celu 07d2fbd72 (luka wersji webu), właściciel do potwierdzenia: D3/D6. Nie harness.
- picker, 86d510c66: 0 różnic — zgodność potwierdzona.
- merge, 86d510c66 (31 różnic): web „Armia — 23 jednostek …”, port „Armia — 23 jednostki …” (odmiana liczebnika, 23 → dopełniacz mnogi „jednostek”). Przyczyna wstępna: PORT (luka względem 86d510c66); nie zlokalizowano pliku:linia po stronie portu w tej rundzie → werdykt niekompletny.
- split, 07d2fbd72 (166 różnic): nie klasyfikowano (przyczyna nieustalona).
- siege, 07d2fbd72 i 86d510c66 (668 różnic na każdym pinie): nie klasyfikowano. Przykład (07d2fbd72): web „Atrycja: −0/turę” vs port „Atrycja: brak (zapasy)”; nagłówek machin różni się. Przyczyna nieustalona (PORT czy HARNESS — do sprawdzenia w DTO siegeDto: atrycjaNext, nagłówek machin).
- merge 07d2fbd72: 0 różnic.
- ui2d 86d510c66 (326) i ui2e-cycles 07d2fbd72 (1412): nie klasyfikowano; logi zapisane (logi-r5).
- level1a, level2, c4, cycles, hud-empire: NIE ZMIERZONO w r4.

BLOKADY:
- Punkt 6 FC (klasyfikacja przyczyn K1 PORT/HARNESS/odstępstwo z dowodem plik:linia po obu stronach i właścicielem) — niedomknięty. Zaklasyfikowano tylko picker (07d2fbd72: wstępnie PORT, do potwierdzenia D3/D6; 86d510c66: 0 różnic) i merge 86d510c66 (wstępnie PORT, bez plik:linia po stronie portu).
- Niezmierzone w tej rundzie: level1a, level2, c4, cycles, hud-empire na 07d2fbd72; ui2d na 07d2fbd72.
- Dowód K1 dla split, siege, ui2d i ui2e-cycles wymaga osobnej rundy klasyfikacji.
- Pytanie czy odstępstwa w tools/i18n-web-divergence.json obejmują picker/merge (odmiana „jednostek”) — nie sprawdzono w tej rundzie.
- Brak decyzji wymaganej od właściciela w tej rundzie (web rozstrzyga wersję picker).

RUNDY: 4/10 (runda 4 = poprawka punktów FC r3; bez zużycia limitu na decyzję właściciela)
Ostatni werdykt: FC r3 — FAIL (punkty 1-6 do naprawy).
Decyzja wymagana: brak.

NASTĘPNY KROK: Final Control r4 — sprawdzić punkty 1-5 (commity 1601496184 i 767f6aaed6, logi-r5) i ocenić, czy punkt 6 (klasyfikacja K1) jest na tyle domknięty, by przejść do rundy 5 klasyfikacji split/siege/ui2d/ui2e-cycles i pomiaru level1a/level2/c4/cycles/hud-empire na 07d2fbd72. Orkiestrator: porównać tabelę K1 w 18-operator-r3.md z logami (punkt 5 FC).

DEPLOY/PUSH: NIE WYKONANO
