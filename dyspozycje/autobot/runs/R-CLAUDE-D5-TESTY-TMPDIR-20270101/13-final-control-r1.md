STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-TMPDIR-20270101
GOAL: Poz. 238: testy tools nie zostawiają w TMPDIR katalogów rust-testy-po-lint-* i fixtures-repro-ref-cache; po przebiegu prywatny TMPDIR jest pusty, testy zielone, liczba testów nie maleje, asercje nieosłabione.
ZMIANY/COMMIT: przegląd stanu dcf3d9d10c1f6c4a4910e13409e7f4435863527e (gałąź claude-wip/d5-tmpd), merge-base z bazą d39dbc684a. Zakres = allowlista: tools/fixtures-generatory.test.mjs, tools/rust-testy-po-lint.test.mjs, katalog runu. Poza allowlistą: brak. Nie zmieniano kodu, nie commitowano. Worktree recenzji usunięty; worktree bazowy usunięty; katalogi tymczasowe TMPDIR usunięte.
TESTY: (szczegóły w tabeli K1 poniżej)
  - Baza d39dbc684a, 28 plików tools/*.test.mjs + tools/i18n/*.test.mjs, prywatny pusty TMPDIR: 955/955 pass, rc=0; pozostałości: fixtures-repro-ref-cache, node-compile-cache, rust-testy-po-lint-<losowe>, rust-testy-po-lint-none-<losowe>.
  - dcf3d9d, ten sam zestaw i pusty TMPDIR: 955/955 pass, rc=0; TMPDIR po przebiegu pusty.
  - Wymuszona porażka w kopii roboczej (assert.equal(1,2) w obu plikach): rc=1, 2 porażki, TMPDIR po przebiegu pusty.
  - git diff --check d39dbc684a dcf3d9d10c: rc=0.
  - Bramka języka: node tools/i18n/check-new-code-en.mjs --base d39dbc684a: 0 trafień, 0 ostrzeżeń, 32 linie w 2 plikach, rc=0. (Pierwsza próba z błędnie wpisanym SHA dała rc=3, błąd operatora przy wpisywaniu, nie wada kodu.)
  - Cargo: nieużywany (testy są w Node, katalog CARGO_TARGET_DIR nie powstał).
BLOKADY: brak. Nie uruchamiano natywnej aplikacji Tauri ani npm/cargo. Nie wykonano mutacji na stanie wytwarzanym, tylko w tymczasowej kopii roboczej.
RUNDY: 1/10 (zarzutów 1; brak odpowiedzi autora na zarzuty, więc zarzut liczony jak PRZYJMUJĘ, §3c pkt 2, i rozstrzygany poniżej)

ZARZUTY:
  1. tools/rust-testy-po-lint.test.mjs, test 'main: exit 1 on a violation...' (linie 305-331): ODDAL. Teza nieprawdziwa na dcf3d9d: obie alokacje (root i empty) są w bloku try (linie 306-326), a blok finally (linie 327-330) usuwa obie, jeśli są zdefiniowane. Poprawka opisana w zarzucie jest już wykonana w c808d55cfd. Zarzut nie wymaga działania w tej rundzie.

KRYTERIA KOŃCA (K1-K3, z dispatchu 00-dispatch.md; brak dopisków rund poza rundą 1):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: pomiar PRZED: uruchomienie wszystkich tools/*.test.mjs i tools/i18n/*.test.mjs z pustym prywatnym TMPDIR i lista pozostałości z przyczyną (plik:linia) | Na bazie d39dbc684a: TMPDIR=<pusty>; node --test <28 plików>: 955 pass, 0 fail. Pozostałości: (a) fixtures-repro-ref-cache: tools/fixtures-generatory.test.mjs:226 przekazuje REF_CACHE_DEFAULT, zdefiniowane w tools/fixtures-generatory.mjs:46 jako join(tmpdir(), 'fixtures-repro-ref-cache'); (b) node-compile-cache: z pliku tools/fixtures-generatory.test.mjs (uruchomienie samego pliku daje tę pozostałość), mechanizm: domyślny katalog compile cache Node pod tmpdir, nie ustawiany w tools na bazie; (c) rust-testy-po-lint-<losowe> i rust-testy-po-lint-none-<losowe>: tools/rust-testy-po-lint.test.mjs:305 i :320 (test 'main: exit 1...'), bez sprzątania. | spełnione (pomiar wykonany; pozostałości zidentyfikowane) |
| K2: po poprawce prywatny TMPDIR pusty (także gdy test nie przejdzie — sprzątanie w after/finally); pozostałości, których nie da się usunąć, opisane z powodem | dcf3d9d, pełny przebieg z pustym TMPDIR: 955 pass, `ls -A $TMPDIR` = pusto. Wymuszona porażka (assert.equal(1,2) w obu plikach, kopia robocza): 2 porażki, `ls -A $TMPDIR` = pusto (sprzątanie rust-testy przez finally i node-compile-cache przez after()). Uwaga: wymuszona porażka została wstawiona przed wywołaniem runReproduction, więc ścieżka fixtures-repro-ref-cache nie była w tym teście wykonywana; jej sprzątanie wynika z finally w withCopy (tools/fixtures-generatory.test.mjs:29-38), sprawdzone odczytem kodu, nie pomiarem. | spełnione (pomiar pełny dla przebiegu zielonego i dla rust; częściowo dla porażki fixtures, sprawdzone odczytem) |
| K3: testy zielone, liczba testów nie maleje, asercje nieosłabione; git diff --check czysty; bramka języka 0 | Testy: 955/955 pass na dcf3d9d i na bazie (rc=0). Liczba testów: rust-testy-po-lint.test.mjs 19 -> 19 (`grep -c '^test('`), fixtures-generatory.test.mjs 19 -> 19. Asercje: w rust-testy-po-lint pięć wywołań assert (assert.equal x4, assert.match x1) przeniesionych w blok try z tą samą treścią i wartościami; w fixtures-generatory zmieniony tylko argument cacheDir (join(base,'ref-cache') zamiast REF_CACHE_DEFAULT), asercje r.ok i r.problems bez zmian. git diff --check: rc=0. Bramka check-new-code-en.mjs --base d39dbc684a: 0 trafień, rc=0. | spełnione |

Dodatkowa weryfikacja zarzutów i zakresu:
  - Zgodność z allowlistą: git diff --name-only d39dbc684a dcf3d9d10c poza tools/ i dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-TMPDIR-20270101/: brak.
  - Scalanie z rust-port-wip/claude-d5-fcfx-fc (origin, 8de92ceccd): git merge-tree --write-tree dcf3d9d10c 8de92ceccd: rc=0, brak konfliktów. Gałąź fcfx zmienia tools/fixtures-generatory.mjs, tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs; żaden z dwóch plików zmienionych tutaj nie jest w tym zbiorze.
  - Zweryfikowane tezy: poprawka sprzątania rust-testy (c808d55cfd) i cacheDir w fixtures (b26f333c8a i kolejne) są na stanie dcf3d9d.

NOTATKI (bez wymogu poprawki przed integracją):
  1. Pozostałość node-compile-cache przypisana do pliku testowego pomiarem, nie do konkretnej linii tools na bazie (na bazie żadna linia w tools nie ustawia NODE_COMPILE_CACHE ani enableCompileCache). Po poprawce źródłem zabezpieczenia jest tools/fixtures-generatory.test.mjs:27-30 (katalog własny, usuwany w after()).
  2. Ścieżka porażki fixtures-repro-ref-cache nie była wykonana w wymuszonej porażce (patrz K2). Jeśli integracja wymaga twardego dowodu, można dodać porażkę po runReproduction; nie jest to wymagane do integracji.

NASTĘPNY KROK: orkiestrator decyduje o integracji wg obiegu (Final Control nie integruje). Brak wymogu kolejnej rundy Operatora.
DEPLOY/PUSH: NIE WYKONANO
