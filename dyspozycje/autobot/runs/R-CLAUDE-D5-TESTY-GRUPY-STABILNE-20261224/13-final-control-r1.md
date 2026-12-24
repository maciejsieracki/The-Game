RAPORT FINAL CONTROL r1 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę; wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.

ZMIANY/COMMIT: Final Control nie zmieniał repo, niczego nie commitował i nie pushował. Oceniony stan: 29d8b2d75 (merge-base z bazą af849cc). Gałąź claude-wip/d5-grupy-stabilne w chwili oceny wskazywała już na 986c42f34 (patrz BLOKADY). Zakres tematu (wip 90bf5b6ed..29d8b2d75): .github/workflows/rust-engine.yml, rust-port/engine/Cargo.toml, tests/suite_guard.rs, tests/suites/{README.md, g01..g12.rs, generate.py, test_generate.py} oraz raporty runs/. Wszystko na allowliście. Pliki p*.rs testów nie zmienione; w kodzie nie dodano #[ignore].

TESTY (wszystko na stable cargo 1.97.0, lokalnie):
- generate.py --check: OK, rc 0.
- test_generate.py: 11/11 OK.
- suite_guard: 17/17 OK (cargo test --test suite_guard oraz osobny build rustc --test).
- cargo fmt --all --check: OK.
- clippy --locked --all-targets -- -D warnings: rc 0. clippy --locked --test (11 wolnych) -- -D warnings: rc 0. Wariant 1.100.1 z dispatchu NIE uruchomiony (koszt).
- actionlint rust-engine.yml: czysto.
- tools/cargo-locked-check.mjs: naruszeń 0 (workflow 12, komend cargo 53, Cargo.lock 8).
- tools/i18n/check-new-code-en.mjs --base 90bf5b6ed --head 29d8b2d75: 0 trafień (1455 dodanych linii w 14 plikach). Z --base af849cc: 257 trafień, wszystkie w kodzie pochodzącym z wip (src-tauri/frontend-v2 itd.), żadne w rust-port/engine ani w rust-engine.yml.
- git diff --check (af849cc..2a0a9d2b9 oraz 90bf5b6ed..29d8b2d75): czysto.
- cargo test --locked --all-targets --no-run: OK. Buduje 48 targetów testowych, żaden z 11 wolnych. Jawne cargo test --no-run --test <11 wolnych>: rc 0.
- Przebieg grup po zmianie: suite_guard 17 passed; suite_g01..g12 łącznie 4538 passed, 0 failed, 2 ignored (g06, g09). Razem 4555 passed, 0 failed, ok. 13 min.

Tabela K1 (kryterium | pomiar | wynik):
- G1 | 6 przypadków na kopii z generate.py: dodanie aaa_probe (początek alfabetu) zmienia 1 plik g*.rs; dodanie m_probe (środek) i zzz_probe (koniec) — po 1; usunięcie grupowego combat_ai_multipliers — 1; zmiana nazwy dwa razy — 2 g*.rs. Cargo.toml i README niezmienione we wszystkich sześciu. | SPEŁNIONE.
- G2 | Merge dwóch różnych testów w różnych grupach: 36 z 36 par czysty, generate --check rc 0. Ręczny przykład (grupy 12 i 5): merge czysty, --check 0, suite_guard zielony bez ponownego uruchomienia generatora. Ta sama grupa: 30 z 104 par konfliktuje (MC z losowymi nazwami o jednorodnym rozkładzie liter); konflikt tylko w g*.rs, przyczyną jest dwa wstawienia w tę samą lukę listy; po regeneracji --check rc 0 (2 z 2 przypadków). Proxy z empirycznego rozkładu istniejących nazw: ok. 3,9% par w tej samej grupie, ok. 0,3% dowolnych dwóch testów. | SPEŁNIONE (konflikt dopuszczalny, częstość podana).
- G3 | Lista testów (cargo --list per binarka, moduł/nazwa). Przed (90bf5b6ed): 51 binarek, 5589 testów, 4 ignored. Po (29d8b2d75): 61 binarek, 5599 testów, 4 ignored. Utracone klucze: 0. Przemianowane: 0. Nowe: 10, wszystkie to nowe testy suite_guard dodane przez temat. Zbiór ignored identyczny. Pełny przebieg: NIEPEŁNY — uruchomiono suite_guard i 12 grup (4555 passed); 36 samodzielnych nie-wolnych targetów i 11 wolnych nie uruchamiałem (kod nieruszony poza rejestracją; wolne w CI). | Lista SPEŁNIONA; przebieg częściowo.
- G4 | SLOW_TESTS: 11 wpisów = 11 targetów test = false w Cargo.toml; próg 60 s. Kroki „Slow engine targets” na linux (yml:91) i windows (yml:213) z `if: always() && !cancelled()`; „Clippy (slow targets)” na obu (yml:100, 222). Główny krok nie uruchamia wolnych (0 w buildzie --all-targets i w clippy --all-targets, sprawdzone w JSON). Treść testów bez zmian, brak #[ignore]. Czasy solo w SLOW_TESTS pochodzą z R1 i nie były powtarzane. | SPEŁNIONE strukturalnie; czasy niezmierzone w tej rundzie.
- G5 | Mutacje na kopii (guard skompilowany rustc, każda mutacja cofnięta z kopii pliku): M0 baseline GREEN. M1 parity_suite w kroku wolnym Linux: RED („runs parity_suite, which is not a slow target”). M2 wolny usunięty z kroku Windows: RED („needs cargo test --test p6_d4_relief_seeds … on windows (found 0)”). M3 wolny także w g01: RED („belongs to both the main and the slow CI step”, „zarejestrowany dwa razy”). M4 plik bez rejestracji: RED („nie ma rejestracji”). M5 wolny w kroku głównym Public parity: RED („in main step … (found 2)”). M6 usunięte test = false w Cargo.toml: RED („differs from test = false targets”). M7 brak clippy wolnego na Windows: RED („needs cargo clippy --test … on windows (found 0)”). | SPEŁNIONE.
- G6 | Rozmiary grup (575 w grupach, 47 samodzielnych, 622 pliki): 41–55, max/min 1,341 ≤ 1,6. Czas lokalny przed/po: NIE mierzono (dopisek działu: nie powtarzać lokalnie). Referencje CI sprawdzone przez GitHub API: run 51582413349 — Linux All engine targets 1388 s, Windows 3051 s; run 51581401167 — Linux 1621 s, Windows 3006 s; zgodne z dopiskiem (23 min 08 s, 27 min 01 s, 50 min 06 s). Suma po zmianie w CI: NIE WYKONANO. | NIEROZSTRZYGNIĘTE LOKALNIE (wg dopisku nie jest powodem FAIL ani DECISION_REQUIRED).
- G7 | Dwa zdania do DZIALY.md są w raporcie Operatora, którego nie czytam. | NIE ZMIERZONO w tej rundzie.
- G8 | Przebieg CI po pushu. | NIE WYKONANO (poza zakresem; nie jest powodem DECISION_REQUIRED).

ODPOWIEDZI NA ZARZUTY (numer = numer zarzutu):
1. NAPRAW (zweryfikowano). Stan przed poprawką (ad567adb8) nie ma żadnej logiki sprawdzającej krok wolny. Stan 29d8b2d75: suite_guard.rs ok. linii 142–161 odrzuca nie-wolny target w kroku z „slow” w nazwie; test guard_rejects_main_target_in_slow_step zielony; mutacja M1 czerwona. Zarzut trafny, poprawka skuteczna.
2. NAPRAW (zweryfikowano). Stan przed poprawką: count_ci_runs liczył wystąpienia stemu w całym pliku workflow. Stan 29d8b2d75: ci_count filtruje po jobie (suite_guard.rs ok. linii 73–80 i 163–180); joby linux (yml:26) i windows (yml:147). Mutacje M2, M7 czerwone z „(found 0)”. Zarzut trafny, poprawka skuteczna.
3. ODDAL jako powód FAIL lub DECISION_REQUIRED (zgodnie z dopiskiem działu); ustalenie: G6 NIEROZSTRZYGNIĘTE LOKALNIE. Zarzut merytorycznie trafny: lokalnie +5,4% i +6,0% przy progu 5%. Odpowiedź „rozstrzygnięte” jest przesadzona, bo pomiar CI nie został wykonany. Uwaga: metoda CI z dopisku nie rozróżni 5% na Linuksie przy rozrzucie ok. 17% (patrz wyżej).
4. NAPRAW częściowo, wymagana poprawka (finding 1). Liczby CI sprawdzone przez API: run 51536482487 Linux 2135 s, Windows 2123 s; run 51524394030 Linux 1459 s, Windows 2760 s — zgodne z README. Błąd: suites/README.md:44 „oba joby zakończone failure” — dla 51536482487 joby są cancelled, a krok failure. Liczba 13 plików dla alfabetycznego przydziału (start/środek) i 2 (koniec) odtworzona na wip-generatorze 90bf5b6ed: zgodna. Czasy buildu (7m13s/22m30s; 4m00s/11m47s) i godziny pushy (07:30, 06:12) NIE ZWERYFIKOWANE (źródło to raport, którego nie czytam; nie mierzono ponownie).
5. ODDAL (zarzut po odpowiedzi nieuzasadniony). Komentarz GROUP_SALT (generate.py:41–45) rozróżnia przed (581 zgrupowanych + 37 samodzielnych) i po (571 + 47). Odtworzyłem wartości z listy plików R1 (2a0a9d2b9, 618 plików; przyjąłem, że przed przeniesieniem samodzielny był tylko p6_d4_relief_seeds, co daje 581/37 jak w komentarzu): przed — "" 1,711; "-1" 1,475; "-2" 1,286; "-3" 1,735; "-4" 1,463; "-5" 1,967; po (R1) "-2": 41–54, 1,317. Wszystko zgodne z komentarzem. Uwaga nieblokująca: bieżący układ po scaleniu wip to 575 + 47 (622 pliki), 41–55, 1,341; komentarz i README opisują snapshot R1 (etykieta poprawna, ale nieaktualna względem 29d8b2d75).

BLOKADY:
- Pełny przebieg standalone (36 nie-wolnych) i 11 wolnych testów nie uruchomiony lokalnie (koszt; CI).
- CI po pushu: NIE WYKONANO (G8; pomiar sumy G6).
- Clippy na 1.100.1: NIE WYKONANO.
- G7: poza zakresem (raport Operatora).
- Gałąź claude-wip/d5-grupy-stabilne: 986c42f34 (13:50:57) po ocenianym stanie. Zmienia tools/bramki-przed-push.map.json (dodaje cargo clippy i cargo test dla 11 wolnych targetów do bramki przed pushem) oraz 00-dispatch.md. Plik map jest poza allowlistą tematu. Nie oceniałem tej zmiany.
- Plik raportu nie został zapisany (zakaz zapisu raportów .md w tej sesji).

UWAGI NIEBLOKUJĄCE:
- suite_guard nie sprawdza atrybutu `if:` kroków wolnych. G4 wymaga `if: always()`, a `if: false` przeszłoby zielono.
- Grep po diffie trafił także w pliki raportów runs/; ich treści nie wykorzystałem w ocenie.
- Wariant bazy af849cc w check-new-code-en daje 257 trafień z wip; właściwa baza do oceny tematu to 90bf5b6ed.
- Sprzątanie: moje worktrees (fc--GRUPY..., fc--WIP-BEFORE...) i katalogi tymczasowe usunięte; katalogi innych sesji nietknięte.

RUNDY: 1/5 (zużyta 1 runda; decyzja wymagana: punkt 2 w findings, po stronie orkiestratora).
NASTĘPNY KROK: (a) Obrona r2: poprawić README:44 przez generate.py i zregenerować (finding 1). (b) Orkiestrator: rozstrzygnąć zmianę 986c42f34 poza allowlistą (finding 2) przed integracją. (c) Dział: pomiar CI sumy G6 po pushu, z uwagą o rozrzucie (finding 3). Po zmianach FC r2 tylko na zmienionych punktach.
DEPLOY/PUSH: NIE WYKONANO
