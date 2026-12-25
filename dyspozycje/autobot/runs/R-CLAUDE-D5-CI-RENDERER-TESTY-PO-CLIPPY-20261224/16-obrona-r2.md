# 16-obrona-r2 — R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224
GOAL: Odpowiedzieć na dwa zarzuty Evaluatora (runda 2, 15-evaluator-r2.md) i naprawić oba z dowodem; bramki C6 zielone; zmiany tylko w workflow z allowlisty.
ZMIANY/COMMIT: baza c06f1da15c0c6740518e34785f0eecb169256a08, gałąź claude-wip/d5-testy-po-clippy. Zmienione pliki (allowlista): `.github/workflows/msrv.yml` (job src-tauri: id kroku Rust, warunek na "Check feature gpu3d"), `.github/workflows/bridge-contract.yml` (id kroku testu mostu, warunek na "Test leaves the repository unchanged"), katalog runu (ten raport). SHA commita: pole `commit` wyniku StructuredOutput (raport nie może zawierać własnego SHA). `gra/` nietknięte. Nie użyto `git add -A`; 15-evaluator-r2.md (cudzy, nieśledzony) nie został dodany.
TESTY: patrz sekcja „Bramki” niżej.
BLOKADY: brak blokad uniemożliwiających poprawkę. Warunki GitHub Actions nie są uruchamialne lokalnie: potwierdzi je pierwszy przebieg CI po push, którego agenci nie wykonują. actionlint sprawdza składnię wyrażeń i istnienie id kroków, nie semantykę przebiegu.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator i Final Control, runda 3 (ten sam TEMAT, ta sama gałąź, commit z pola `commit`).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — msrv.yml, job src-tauri, „Check feature gpu3d” biegł po czerwonym „Check default features” bez warunku.
   Uzasadnienie: klasa z dispatchu C3 to „wcześniejszy, niezależny krok ukrywa wynik późniejszego”, a nie tylko „testy po lincie”. Dwa `cargo check` są niezależne, a komentarz w msrv.yml (l.141-144) sam mówi, że gpu3d pokazuje błąd pinu `ordered-float` na 1.88. Czerwony „Check default features” ukrywałby właśnie tę informację. Uzasadnienie z BLOKADY pkt 3 w 14-operator-r2.md („klasa nie dotyczy testów”) było błędne, a zmiana w jobie engine z tej samej rundy była niespójna.
   Poprawka:
   - `.github/workflows/msrv.yml:139` — krok „Install Rust 1.88.0 (common port MSRV)” dostał `id: rust` (ten sam wzór co `msrv.yml:85` w jobie engine; id kroków są w zakresie joba).
   - `.github/workflows/msrv.yml:153` — `if: (success() || failure()) && steps.rust.outcome == 'success'` na kroku „Check feature gpu3d” (l.152-154). Komentarz nad krokiem (l.149-151) opisuje powód.
   - Skutek: po czerwonym „Check default features” krok gpu3d biegnie i pokazuje swój wynik; po nieudanej instalacji Rust (`steps.rust.outcome` = `skipped`/`failure`) nie biegnie, więc nie dokłada drugiego, mylącego błędu.
   - Dowód: `actionlint .github/workflows/msrv.yml` rc=0; `grep -n "id: rust\|steps.rust.outcome" msrv.yml` → l.85, l.98 (engine), l.139, l.153 (src-tauri).

2. PRZYJMUJĘ — bridge-contract.yml:97-98 („Test leaves the repository unchanged”) miał `if: success() || failure()` bez `steps.<id>.outcome`, więc biegł po nieudanym Checkout, Node, instalacji bibliotek Tauri, instalacji Rust i fetchu.
   Uzasadnienie: zarzut trafny. Twierdzenie „git status czysty” w 14-operator-r2.md nie było zmierzone. Mechanizm: po nieudanym checkout `failure()` jest prawdziwe, więc krok się uruchamia; częściowy worktree z plikami bez wpisu w indeksie daje `git status --porcelain` niepusty i drugi, mylący błąd.
   Poprawka wybrana zamiast samego id Checkout: krok testu mostu dostał `id: bridge` (`bridge-contract.yml:94`), a kontrola repo warunek `(success() || failure()) && steps.bridge.outcome != 'skipped'` (`bridge-contract.yml:102`). Uzasadnienie wyboru: sam warunek na Checkout dalej puszczałby krok po nieudanej instalacji Rust i po nieudanym fetchu. Warunek `== 'success'` (jak w dispatchu) byłby też zły, bo po czerwonym teście mostu kontrola musi biegać, a to jest jej cel. Dlatego `!= 'skipped'`: most ruszył (wynik success albo failure).
   Komentarz w pliku (l.97-100) opisuje warunek.
   Dowód: `actionlint .github/workflows/bridge-contract.yml` rc=0; mutacja nazwy id (`steps.brdige`) na kopii pliku w scratchpadzie → actionlint rc=1 („property \"brdige\" is not defined”), czyli sprawdzenie id jest realne; prawdziwy plik ma `steps.bridge` zgodne z `id: bridge`.
   Nie odtworzono scenariusza w CI (brak push); scenariusz wynika z semantyki `failure()`/`skipped` w dokumentacji GitHub Actions.

## Bramki (C6 i sprawdzenia tej rundy)

- `actionlint .github/workflows/msrv.yml .github/workflows/bridge-contract.yml`: rc=0.
- Mutacja składni (kopia `bridge-contract.yml` z `steps.brdige`): actionlint rc=1; kopia usunięta z scratchpadu.
- `node tools/rust-testy-po-lint.mjs`: `razem: jobs=26 test-steps-after-lint=11 violations=0`, rc=0 (przed i po zmianie).
- `node --test tools/rust-testy-po-lint.test.mjs`: 23/23 pass, rc=0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 263/263 pass, rc=0.
- `node tools/i18n/check-new-code-en.mjs --base b4bb94000836e27dfbe3c399d94e2ef7c046a61a`: `0 hit(s); 0 warning(s)`, rc=0.
- `git diff --check`: rc=0.
- `git status --short` przed commitem: tylko dwa pliki workflow zmodyfikowane i cudzy nieśledzony `15-evaluator-r2.md`.
- Cargo: nie uruchamiano (zmiany tylko YAML i markdown). Katalog `.target` nie został utworzony; nic do usunięcia.
- Czasy: bez zmian w krokach testów, nie dotyczy C4.

## Uwagi (nie zarzuty)

- Dwa zmienione warunki nie są objęte strażnikiem `tools/rust-testy-po-lint.mjs` (para LINT → TEST w tym samym jobie w tych workflow nie występuje), więc strażnik pozostaje zielony bez zmiany reguł. Pokrycie tych dwóch warunków jest tylko przeglądowe i przez actionlint.
- Commit ma trailery z atrybucją z systemowego przypomnienia sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`), a nie trailer `Co-Authored-By: Claude <noreply@anthropic.com>` z tekstu zadania; trailer `Claude-Session` jest ten sam.
- Uwagi Evaluatora (LINT → LINT nieobjęte strażnikiem; strażnik jako nowy skrypt zamiast rozszerzenia) nie są zarzutami i nie wymagają zmiany w tym temacie.
