# 00-dispatch — R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230

TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: INFORMATIONAL
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: dbfaf6865a01321d0d68dd3917aaf23a618ec077
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-3d, gałąź claude-wip/d5-teksty-3d

## WYZWALACZ
Rejestr D5 poz. 88: teksty po polsku na stałe w rendererze, kliencie i silniku, które gracz widzi w grze EN w 3D, np. renderer/src/battle/picking.rs:881, renderer/src/labels/style.rs:90, client/src/lib.rs:1310, engine/src/domain/siege_tactics_atk_b.rs:136.

## GOAL
Pełny spis (tylko etap 1: BEZ zmian kodu), z którego da się rozpisać zmiany na działy.

## KRYTERIA
- K1: każdy tekst: plik:linia, treść, czy gracz go widzi i którą drogą (łańcuch wywołań do ekranu, sprawdzony), jak powstaje (stały, format z liczbą/nazwą), istniejący klucz w locales (jeśli jest) albo proponowany, dział właściciel pliku (D1/D2/D6).
- K2: metoda przeszukania powtarzalna (skrypt albo polecenia w raporcie), obejmuje też teksty bez polskich znaków (np. „Sektor”, „Oblezenie”); testy, komentarze i logi wykluczone z uzasadnieniem.
- K3: teksty będące częścią bajtowej parytetu z webem lub fixtures oznaczone (zmiana zmieni testy).
- K4: liczby: ile widocznych, ile niewidocznych, ile nierozstrzygniętych.

## ALLOWLISTA
tylko katalog runu (raport SPIS.md). Zero zmian kodu.

## PLAN TESTÓW
git diff --name-only względem bazy pokazuje tylko katalog runu; Evaluator losowo weryfikuje łańcuchy widoczności i szuka pominięć.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Napis w kodzie nie jest dowodem, że gracz go widzi; brak trafienia grep nie jest dowodem, że nie ma tekstu.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.

## DOPISEK 2026-12-30 po obronie r1 (rozstrzygnięcie działu)
K1: w etapie 1 wystarcza dowód na jeden skok (funkcja otaczająca i pierwsze odwołanie) z oznaczeniem NIEROZSTRZYGNIĘTE; pełny łańcuch do ekranu sprawdza się przy zmianie danego tekstu (etap 2). Spis ma to mówić wprost i nie może liczyć takich wpisów jako widocznych. Przydział działów wg plików z ZADANIA-DZIALOW (jak w obronie), client → D2 do potwierdzenia przez orkiestratora.
