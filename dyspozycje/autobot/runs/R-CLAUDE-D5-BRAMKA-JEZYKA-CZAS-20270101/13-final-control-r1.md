STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKA-JEZYKA-CZAS-20270101
GOAL: Poz. 227: skrócić bramkę i18n-kod-en przed pushem bez zmiany wyniku (tools/**, katalog runu).
ZMIANY/COMMIT: stan zweryfikowany na daad2c27374d8af4df01227ea10da61e388c2738 (gałąź claude-wip/d5-bjcz). Merge-base z bazą 922d79d4b3c4afda1018ee65627c04fbfface7a1 = baza (zakres = 5 plików: 3 pliki runu, tools/i18n/check-new-code-en.mjs +26/-2, tools/i18n/check-new-code-en.test.mjs +17). Mieści się w allowliście (tools/**, katalog runu). Commity: 9398c4b474, 77dc6be33a, e25f4f167d, daad2c2737. Nic nie zmieniono w kodzie przez FC. Worktree FC usunięty na końcu.
TESTY: (szczegóły w tabeli K1 poniżej)
  - node --test osobno: 27x tools/*.test.mjs + tools/i18n/check-new-code-en.test.mjs: wszystkie 0 fail (check-new-code-en: 136/136 pass).
  - git diff --check 922d79d4..daad2c27: rc=0 (czysto).
  - Bramka języka (tools/i18n/check-new-code-en.mjs) na zakresie własnych zmian 922d79d4..HEAD, --push i tryb PR: exit 0, hits 0.
  - Mutacja (usunięcie --contains z refsContaining w kopii roboczej, przywrócenie z kopii, git diff czysty): test "poz. 227 refsContaining" -> fail 1; po przywróceniu pass 1.
BLOKADY: brak. Poza zakresem FC: nie uruchamiano natywnej aplikacji Tauri, nie budowano cargo (temat nie dotyczy Rust), nie pushowano, nie mergowano, nie tworzono PR.
RUNDY: 1/10

=== Tabela kryteriów końca (K1-K3 z dispatchu; jedyne źródło kryteriów: 00-dispatch.md) ===

K1 (zmierzyć przed: real i user, liczba tipów claude-*, wskazać gdzie idzie czas plik:linia):
  - Liczba tipów claude-*: `git for-each-ref 'refs/remotes/origin/rust-port-wip/claude-*' | wc -l` = 630 (lokalnie pobrane refy) -> SPEŁNIONE.
  - Przed (stan 922d79d4, skrypt stary, zero base, head nieobjęty żadnym claude-*, fallback origin/main): 66,2 s real / 51,5 s user. Po (daad2c27): 3,8 s real / 2,5 s user. Ten sam JSON (cmp identyczny). Pomiar sekwencyjny, bez innych zadań. -> SPEŁNIONE (miejsce czasu: stara pętla `listCandidateRefs(repo, unlintedRefs).some(...)` w check-new-code-en.mjs:1113, czyli 630 procesów `merge-base --is-ancestor`; sekwencyjnie sama pętla 630 refów = 71,6 s real / 63,8 s user, a jedno `for-each-ref --contains` = 0,67 s).
  - Miejsce czasu w nowym kodzie: blok headOnUnlinted, check-new-code-en.mjs:1136-1140 (nowy: refsContaining z :643). Pozostały czas dużych zakresów nie został zlokalizowany do plik:linia (brak profilu cpu) -> NIEZMIERZONE w tej części, powód: poza zakresem zmian tematu i czasu rundy; w zakresie tematu nieistotne, patrz zarzut 2.

K2 (wynik identyczny przed/po na >= 3 zakresach, w tym claude-* z polską linią (czerwone); cache tylko bezpieczny; inaczej raport):
  Porównanie bajt-w-bajt (cmp) JSON stary vs nowy, te same argumenty CI (--mode error, --fallback-base origin/main, --base-candidate civ3-*, --unlinted-ref claude-*, --own-branch):
  | # | zakres | stary = nowy | exit | hits | inScope | uwagi |
  | c1 | push 922d79d4..daad2c27 (--push) | IDENTYCZNY | 0 | 0 | 43 | 8,1 s vs 8,1 s |
  | c2 | zero base, head = civ3 wip (922d79d4) | IDENTYCZNY | 1 | 29528 | 957575 | czerwone (polska linia); 209,8 s real / 153,7 s user stary vs 150,9 s / 102,3 s nowy, pomiar pod obciążeniem |
  | c3 | zero base, head = claude-braz-G1-wip | IDENTYCZNY | 0 | 0 | 0 | przypadek ścieżki headOnUnlinted, ale trafienie wczesne (najkrótsza ścieżka w starym kodzie) |
  | c4 | zero base, head = claude-d4-wydajnosc-gen-fc | IDENTYCZNY | 3 | - | - | oba: "awaria kontroli" (brak wspólnej bazy, płytka historia), ta sama wiadomość |
  | c5 | PR, base origin/main, head claude-d5-tczas-wip | IDENTYCZNY | 0 | 0 | 938857 | 145 s obie wersje (ścieżka zero base nie dotyczy) |
  | c6 | PR, base origin/main, head civ3 wip | IDENTYCZNY | 1 | 29528 | 957575 | czerwone |
  | c7 | zero base, head daad2c27 (nie w żadnym claude-*) | IDENTYCZNY | 0 | 0 | 43 | 66,2 s vs 3,8 s; to jest typowy przypadek zysku |
  Trzy zakresy identyczne wymagane: spełnione (c1, c2, c5, c6, c7; w tym czerwony c2/c6). Cache: nie dodano (kontrola negatywna nie była potrzebna). -> SPEŁNIONE.

K3 (WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno; git diff --check czysto; bramka języka 0 trafień):
  - 28 plików testowych osobno: wszystkie fail 0 (check-new-code-en.test.mjs pass 136). -> SPEŁNIONE.
  - git diff --check 922d79d4..daad2c27: rc=0. -> SPEŁNIONE.
  - Bramka języka na własnym zakresie: exit 0, hits 0. -> SPEŁNIONE.

Kryteria nie do zmierzenia: brak (poza częścią K1 opisaną jako NIEZMIERZONE).

=== Rozstrzygnięcie zarzutów (per numer) ===

1. PRZYJMUJĘ -> ODDAL. Brak defektu wymagającego poprawki. Zweryfikowane: refsContaining (check-new-code-en.mjs:643) zwraca to samo co stara pętla na refach z wzorcami listCandidateRefs; pominięte refy bez commita (blob) są w obu wersjach pomijane (for-each-ref --contains na refie-blobie: rc=0, brak wpisu, stary kod odrzuca przez rev-parse ^{commit}); test D5-194 (check-new-code-en.test.mjs:1897) przechodzi; mutacja bez --contains -> fail 1, po przywróceniu pass 1.

2. PRZYJMUJĘ -> ODDAL (nota). Zgodne z pomiarami: dla dużego zakresu (c2/c6) skrócenie wynosi ok. 60 s (209,8 -> 150,9 s real, pod obciążeniem); nie ponawiano pomiaru 134 s dokładnie. Cel tematu dla typowego pushu (c7: 66,2 s -> 3,8 s) spełniony. Nie wymaga zmiany przed integracją.

3. DO DECYZJI CZŁOWIEKA (nota, nie blokuje). Dispatch wymaga trailera "Co-Authored-By: Claude <noreply@anthropic.com>", instrukcja atrybucji sesji wymaga "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>" i linii Claude-Session. Zweryfikowano: 6b01c45b86 ma wariant dispatchu; 9398c4b474, 77dc6be33a, e25f4f167d, daad2c2737 mają wariant sesji. Nie wpływa na kryteria K1-K3 ani na wynik bramki. Rozstrzygnięcie należy do właściciela; FC nie zmienia historii commitów.

4. PRZYJMUJĘ -> ODDAL (nota). Test regresyjny dodano (check-new-code-en.test.mjs:1915, commit e25f4f167d). Przechodzi (pass 1), mutacja daje fail 1. Luka już zamknięta.

=== Werdykt ===
PASS-WITH-NOTES: defenseNeeded=false. Kod spełnia GOAL i K1-K3 na daad2c27374d8af4df01227ea10da61e388c2738. Wynik bramki identyczny przed/po (JSON cmp) na zakresach push, zero base, PR; czerwone trafienia zachowane. Zysk dla typowego zero-base pushu 66 s -> 3,8 s; dla dużego zakresu ok. 60 s mniej (reszta czasu poza zakresem zmian, nie zlokalizowana do plik:linia). Do decyzji właściciela: zgodność trailera Co-Authored-By (zarzut 3).

Dowody: katalog /tmp/claude-0/s/978716030049/scratchpad/fc-cmp (pliki *-new.json, *-old.json, *.time, tests-all.txt, zero-fresh.txt).

NASTĘPNY KROK: orkiestrator: rozstrzygnięcie trailera Co-Authored-By (zarzut 3) przez właściciela; następnie integracja zgodnie z obiegiem (poza FC). FC nie integruje, nie pushuje.
DEPLOY/PUSH: NIE WYKONANO
