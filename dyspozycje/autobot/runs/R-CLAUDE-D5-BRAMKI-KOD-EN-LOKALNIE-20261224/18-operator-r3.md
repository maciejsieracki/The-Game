STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie, a zielony wynik nie ukrywa niesprawdzonych linii.
ZMIANY/COMMIT: commit 844fdeb8ec91f92f74ed8e5ab180646c3f4cd65b na gałęzi claude-wip/d5-kod-en-lokalnie (baza 0e5c01ce7, poprzedni HEAD 693f0fcd4). Allowlista zachowana: tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, .github/workflows/code-language.yml (zmieniony tylko komentarz nad krokiem "Lint added lines"; polecenie kroku bez zmian). tools/bramki-przed-push.mjs nie zmieniany. Brak zmian w gra/, WERSJE.md, parity-v2, PR. Commit podpisany tożsamością Claude; trailery: Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session, zgodnie z instrukcją systemową o atrybucji, a nie z dosłowną linią dispatchu (`Co-Authored-By: Claude <noreply@anthropic.com>`); tak samo jak w rundzie 2. Ten raport zostaje untracked w worktree. Worktree tematu nieusunięty.

TESTY:
Ustalenia dopisku RUNDA 3 (wykonane):
1. Flaga `--check-merged-side` (parseArgs, lintRange, lintOneRange). Bez flagi scalenie jest sprawdzane tylko na pierwszorzędnej ścieżce HEAD, nie ma strony nieustalonej, komunikaty jak na bazie 0e5c01ce7 (liczba "merges not linted" liczy także głowicę scalenia). Z flagą: strona wip nieustalona = NIE SPRAWDZONO (exit 3), trafienie = exit 1.
2. Mapa: `--check-merged-side` w poleceniu i18n-kod-en; rozbieznosci code-language.yml opisują tę jedną różnicę. Krok CI bez flagi. Komentarz code-language.yml przepisany: exit 2 (błąd skryptu lub konfiguracji) i exit 3 (kontrola nie skończyła się) oba czerwone w CI, komunikat "awaria kontroli, to nie wina kodu", wyjaśnienie braku flagi w kroku CI.
3. F2 z rundy 2 rozstrzygnięty dopiskiem, bez decyzji właściciela: dla scaleń w CI nie ma zmiany zachowania (bez flagi brak strony nieustalonej, exit 0 jak na bazie). Exit 3 zamiast 2 dotyczy tylko awarii środowiska, które w CI są czerwone zarówno przed, jak i po.
4. Poprawka F1 z rundy 2 zostaje (candidateRefs w wczesnym zwrocie lintOneRange); testy regresji z flagą: "merge head: the wip parent is behind the candidate tip ..." oraz "merge head: two merges in a row ...". Mutacja M2 łapana (2 fail).
5. Dodatkowa poprawka znaleziona przy L5: strona wip nie była wykrywana, gdy scalenie jest robione na samej gałęzi wip, bo własna gałąź była wykluczana z kandydatów przy szukaniu strony wip. Zmieniono na wipTips (tipy wszystkich kandydatów, także własnej gałęzi, bez głowicy). Test: "merge head made on the wip branch itself: ...". Mutacja M1 łapana. Bez tej poprawki kierunek "gałąź do wip" lokalnie dawał NIE SPRAWDZONO, a dispatch wymaga obu kierunków.
6. Test B7 rozszerzony: flaga w mapie, brak w CI, różnica opisana w rozbieznosciach. Nowy test "B7 merge head": na tym samym scaleniu lokalna bramka (z flagą) daje trafienie i exit 1, krok CI (bez flagi) daje exit 0. flagsOf rozumie flagi bez wartości (--push, --check-merged-side).

Pełny zestaw i kontrole:
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 259/259 pass, 0 fail (r2: 254, +5). Czas 11,4 s real, 9,3 s user.
- Osobno: tools/i18n/check-new-code-en.test.mjs 108/108; tools/bramki-przed-push.test.mjs 63/63.
- actionlint .github/workflows/*.yml: exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce764775fc58ace92d04a7aae163a3a126`: exit 0, 0 trafień, 23 ostrzeżeń (nie blokują), 437 linii w 4 plikach.
- `git diff --check` (HEAD~1..HEAD i worktree): czysto.
- Mutacje (kopia pliku, przywrócenie i cmp OK po każdej):
  M1 własna gałąź wykluczona z tipów strony wip: 1 fail (nowy test "made on the wip branch").
  M2 F1, wczesny zwrot bez candidateRefs: 2 fail (testy F1 z flagą).
  M3 flaga ignorowana w lintRange: 2 fail (testy bez flagi).
  M4 NIE SPRAWDZONO zamienione na zielone (exit 3 -> 0): 2 fail.
  M5 mapa bez --check-merged-side: 2 fail (B7 i B7 scalenie).
  M6 krok CI z --check-merged-side: 1 fail (B7).

L4 (zwykły przypadek, nie scalenie; głowica 803bafc80, baza 803bafc80~10, 3 próbki każdej wersji, inne tematy na 4 rdzeniach): baza real 0,357 s / user 0,284 s; nowy real 0,358 s / user 0,305 s. Różnica w szumie.

L5 (aktualny wip, przypięty do 803bafc80bd35079793961733030f0235333dc5f): w tymczasowym worktree każda gałąź -fc scalona osobno z wip (scalenie = głowica, pierwszy rodzic = wip, strona wip rozstrzygalna). Bramka z flagą (lokalna), bramka bez flagi i baza 0e5c01ce7 (zero-base jak w CI).
| gałąź -fc | głowica | linie w zakresie | baza, bez flagi | z flagą | ręczna weryfikacja |
| origin/rust-port-wip/claude-d5-testy-po-clippy-fc | 06ce7947b703 | 662 w 8 plikach | exit 0, 0 trafień | exit 0, 0 trafień | brak trafień |
| origin/rust-port-wip/R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc | 1220ade1b6f3 | 574 w 5 plikach | exit 0, 0 trafień | exit 1, 29 trafień, 10 ostrzeżeń | 29/29 prawdziwe |
| origin/rust-port-wip/claude-d5-klucze-nieuzywane-fc | 2cefbc4827cc | 550 w 3 plikach | exit 0, 0 trafień | exit 0, 0 trafień | brak trafień |
| origin/rust-port-wip/claude-d5-dlugosc-tekstu-fc | 23a8232d41f4 | 518 w 2 plikach | exit 0, 0 trafień | exit 1, 2 trafienia | 2/2 prawdziwe wg reguły |
| origin/rust-port-wip/AIPEACE-V2-MIGRACJA-fc | e27a762572d9 | 0 (brak plików w zakresie) | exit 0 | exit 0 | nie dotyczy |
| origin/rust-port-wip/R-RUSTPORT-P6-COMBAT-RESOLVE-PETLA-Q1-fc | 96d03d820c5c | 0 (brak plików w zakresie) | exit 0 | exit 0 | nie dotyczy |
Konflikty, gałąź pominięta: claude-d5-grupy-stabilne-fc, R-RUSTPORT-P6-ZWYCIESTWO-IMPL-Q1-fc, R-RUSTPORT-P6-R7K7C-WIRING-Q2-fc, rdyplo-r2-fc, UNIT-REPLACE-L1-r2-fc.
Ręczna weryfikacja trafień:
- EKONOMIA-BRAZ (29 trafień, wszystkie w komentarzach nowych linii, typ comment): np. rust-port/engine/src/domain/turn_economy_resources.rs:51 "Brąz: wiersze 2 (50) i 3 (75).", rust-port/engine/tests/p6_ekonomia_braz_era.rs:9 "ANA (nie ukrywana) ...". To prawdziwe polskie komentarze w kodzie Rust, więc według reguły trafienia, a nie fałszywa czerwień. 10 ostrzeżeń to identyfikatory, literały i komunikaty (warn, nie blokuje). Poprawka po stronie autora gałęzi, poza tym tematem.
- dlugosc-tekstu (2 trafienia: src-tauri/frontend-v2/tools/dom-harness/measure-text-length.mjs:23 i :295): komentarze z polską etykietą UI "Miasta" w cudzysłowie podwójnym, nie w backtickach. Reguła blokuje cytat bez backticków; w backtickach byłoby ostrzeżenie. Prawdziwe trafienie wg reguły; poprawka po stronie autora gałęzi.
Wniosek L5: 0 fałszywych czerwieni; 31 trafień, wszystkie zweryfikowane ręcznie jako prawdziwe wg reguły.

Równość bez flagi z bazą na prawdziwych scaleniach z historii wip (baza 0e5c01ce7 i nowy kod bez flagi, ten sam argv, te same exit, stdout i stderr):
- Zestaw A: 12 ostatnich scaleń pierwszorzędnej historii wip, baza = M~10 (zakres z pierwszego rodzica, --push, bez kandydatów). 12/12 IDENTICAL. 11/12 ma treść w zakresie (do 2345 linii w 38 plikach, 1-4 własne commity); f054416f ma 0 linii. Trafienia 0 w obu wersjach.
- Zestaw B: 6 scaleń, baza = M~3. 6/6 IDENTICAL; 5 pustych zakresów, 1 z 360 liniami.
- Zero-base (jak CI) na historii wip jest pusty z definicji: cała historia wip leży na bieżącym tipie kandydata, więc nie służy do porównania. Dlatego użyto jawnej bazy.
- Lokalna bramka z flagą na historycznych scaleniach bez kandydatów zwraca NIE SPRAWDZONO (brak strony wip). To oczekiwane i nie jest dowodem.

Różnice wobec bazy (świadome):
(a) awaria środowiska (brak origin/main, płytki klon, brak wspólnej historii): exit 3 zamiast 2. W CI krok jest czerwony w obu przypadkach; lokalnie NIE SPRAWDZONO (L1).
(b) JSON ma dodatkowe pole `unchecked` (puste bez flagi). Tekst wyjścia dla udanych sprawdzeń bez zmian.
(c) błąd samego skryptu: exit 2 (ScriptError), jak na bazie.

Różnica lokalna kontra CI (zamierzona, opisana w rozbieznosciach): scalenie z trafieniem w drugiej stronie jest czerwone lokalnie z flagą, a zielone w CI bez flagi.

BLOKADY:
- Brak blokad tematu.
- Poza tematem, do osobnych tematów (nie zmieniano): trafienia w gałęziach EKONOMIA-BRAZ i dlugosc-tekstu (wyżej).
- Granica z dispatchu: scalenia sekwencyjne głębiej niż HEAD są NIE SPRAWDZONE (test "two merges in a row").
- Ruch referencji: origin/rust-port-wip/civ3-claude-20261220 przesunął się w trakcie pracy z 412ae720057a na 803bafc80bd3 (wspólny .git, inne tematy pobierają). Pierwsza sekwencyjna próba na 412ae720 po przesunięciu dała NIE SPRAWDZONO dla dalszych głowic, zgodnie z granicą, a nie błąd kodu. Wyniki w tabeli L5 są z przypiętym 803bafc80. Starsze przebiegi nie są podstawą.

RUNDY: 3/5
NASTĘPNY KROK: Evaluator, potem Final Control rundy 3 na 844fdeb8e: pozycja 1 dopisku, F1 z testem regresji, poprawka wipTips, L5 i równość z bazą, mutacje M1-M6. Integracja tylko przez orkiestratora po Final Control.
DEPLOY/PUSH: NIE WYKONANO
