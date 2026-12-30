STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis (etap 1, bez zmian kodu) tekstów po polsku na stałe w rendererze, kliencie i silniku Rust, widocznych w grze EN w 3D (D5 poz. 88), z K1-K4 z dispatchu. Runda 2/10: naprawa pięciu ustaleń Final Control z rundy 1 (klucze locales, „jak powstaje”, zamknięcie pytania, BLOKADA 5, źródło zarzutów).
ZMIANY/COMMIT: Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-3d`, gałąź `claude-wip/d5-teksty-3d`. Zmieniony plik: `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230/SPIS.md` (przebudowa tabel A i B, nowe sekcje). Nowy raport: `14-operator-r2.md`. Commit dodaje wyłącznie te dwa pliki (`git add` konkretnych ścieżek). Nie dodano `11-evaluator-r1.md` (plik nieśledzony, patrz BLOKADA 5). Zero zmian w `gra/`, `rust-port/`, `src-tauri/` i kodzie. Skrypt `skan-teksty.py` bez zmian. Nic nie pushowano, nie mergowano, nie tworzono PR. SHA commita: w polu `commit` odpowiedzi.
TESTY:
- Przebudowa tabel skryptem `rebuild_spis.py` (poza allowlistą, w scratchpadzie; wynik zapisany w SPIS.md). Parsowanie: 44 wiersze tabeli A i 419 wierszy tabeli B = 463, każdy wiersz 9 komórek przed zmianą, 11 po zmianie.
- Kontrola liczb: „istniejący klucz” 157 + „proponowany” 293 = 450 wpisów tekstu; „stały (literał)” 365 + „format: placeholder” 85 + „- (nie tekst gry)” 13 = 463. Zgodne z sekcją §Liczby.
- Każdy wpis „tak” w kolumnie „w locales/pl” dostał istniejący klucz (brak wpisów bez dopasowania, lista pusta). Dopasowanie jest orientacyjne (zawieranie literału w bloku Fluent), jak kolumna „w locales/pl”.
- Klucze proponowane: format `<plik-z-ścieżki>-<slug>`, znaki Fluent `a-z0-9-`, unikalne (sufiks `-2`, `-3` przy kolizji), nie kolidują z istniejącymi kluczami w `locales/pl`.
- `git diff --check`: czysto.
- Nie uruchamiano cargo, npm ani natywnej aplikacji (etap bez kodu). `CARGO_TARGET_DIR` nie był używany, `.target` nie powstał, nic do usunięcia. Worktree tematu nie usuwano.

USTALENIA FINAL CONTROL (r1) — stan naprawy:
1. Klucz locales: DOTYCZY 450 wpisów tekstu (+13 `-`). Kolumna „klucz locales (istniejący / proponowany)” w tabelach A i B. NAPRAWIONE.
2. „Jak powstaje”: kolumna „jak powstaje” w obu tabelach dla 463 wpisów; reguła mechaniczna w §Metoda (placeholder `{…}` = format, `\u{…}` nie jest placeholderem, reszta stały literał). NAPRAWIONE.
3. Pytanie do decyzji właściciela: zamknięte odniesieniem do `00-dispatch.md`, sekcja „DOPISEK 2026-12-30 po obronie r1” (etap 1 przyjmuje dowód 1-skokowy z oznaczeniem NIEROZSTRZYGNIĘTE; takie wpisy nie są liczone jako widoczne). NAPRAWIONE.
4. BLOKADA 5: dispatch podaje `client/src/lib.rs:1310`. W `rust-port/client/src/lib.rs` linia 1310 to komentarz dokumentacyjny, a literał `"Wycofaj się z bitwy"` jest w linii 1311 (`pub const SIEGE_WITHDRAW_REASON`). SPIS używa 1311 (wiersz 44 tabeli A). Dodano jawną sekcję §Blokady i rozbieżności. NAPRAWIONE (rozbieżność opisana, nie zmienia zakresu).
5. Źródło zarzutów r1: `11-evaluator-r1.md` jest w worktree jako plik nieśledzony (`??`) i nie istnieje w commicie `96159889`. Odpowiedzi opierają się na numeracji `12-obrona-r1.md` (pkt 1–5). Opisano w §Blokady i rozbieżności. NAPRAWIONE (stan źródła opisany; plik nie został dodany do commita).

BLOKADY:
1. K1 częściowo, zgodnie z dopiskiem 2026-12-30: 389 wpisów (33 renderer/client + 356 engine) ma widoczność rozstrzygniętą tylko na 1 skok i oznaczoną NIEROZSTRZYGNIĘTE. Pełny łańcuch do ekranu nie jest wykonany (do etapu 2, przy zmianie danego tekstu). Żaden wpis nie jest liczony jako widoczny potwierdzony (0).
2. Dział: client → D2 pozostaje wstępny, do potwierdzenia przez orkiestratora. Silnik przydzielony wg `ZADANIA-DZIALOW.md` (D3/D4/D6), dispatch wymienia D1/D2/D6 — do potwierdzenia.
3. Ograniczenie metody K2 bez zmian: polskie słowa bez diakrytyki spoza listy nie są łapane; literały wielowierszowe i `concat!` nie są sprawdzane systematycznie. Wynik to lista kandydatów.
4. K3 (parytet): wartości w kolumnach „web (gra/)”, „testy/fixtures”, „w locales/pl” są z rundy 1; 145 wpisów ma parytet nieustalony (placeholder, `\u{…}` lub krótki tekst).
5. Źródło zarzutów r1 (`11-evaluator-r1.md`) nie jest w commicie; decyzja, czy go dołączyć, należy do orkiestratora.
6. Kolumna „klucz locales” jest propozycją: klucze nie są zapisane do `locales/pl`; zapis w etapie 2.

RUNDY: 2/10. Ostatni werdykt: FAIL (Evaluator r1), naprawiony w tej rundzie. Decyzja właściciela: nie wymagana do przejścia na Evaluatora r2 (pytanie K1 zamknięte dopiskiem dispatchu).
NASTĘPNY KROK: Evaluator r2 na commicie z tą rundą (ten sam ID), sprawdzenie pięciu punktów Final Control, w szczególności kolumn „klucz locales” i „jak powstaje” oraz zgodności liczb z §Liczby. Potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
