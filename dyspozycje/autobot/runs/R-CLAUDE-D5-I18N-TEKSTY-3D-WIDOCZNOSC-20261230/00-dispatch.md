# 00-dispatch — R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230

TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: INFORMATIONAL
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: d0c741083a0cb4ffd7f662121c3cddd9062d40dd
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-widocznosc, gałąź claude-wip/d5-widocznosc

## WYZWALACZ
Orkiestrator po etapie 1 (dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230/SPIS.md): rozstrzygnąć z kodu, które z NIEROZSTRZYGNIĘTYCH wpisów widzi gracz, i podzielić na części per dział wg własności plików. Teksty PL dosłownie z weba.

## GOAL
Każdy wpis NIEROZSTRZYGNIĘTY ma werdykt WIDOCZNY / NIEWIDOCZNY / NIE DA SIĘ USTALIĆ z dowodem, a widoczne są w plikach CZESC-D1.md, -D2, -D3, -D4, -D6.

## KRYTERIA
- K1: rozstrzygaj od strony ujść (co z silnika, klienta i renderera trafia do ekranu: DTO mostu i komendy Tauri czytane przez frontend-v2, etykiety i nakładki renderera, panele bitwy) wstecz do literałów; metoda w skrypcie lub opisana tak, by dało się powtórzyć. Grupuj po polach DTO i funkcjach, nie po pojedynczych wierszach.
- K2: WIDOCZNY wymaga łańcucha plik:linia do ekranu EN (z uwzględnieniem tłumaczenia po stronie frontendu: jeśli frontend podmienia tekst na klucz, gracz EN go nie widzi po polsku — to zapisz). NIEWIDOCZNY wymaga wskazania, gdzie łańcuch się kończy.
- K3: CZESC-<dział>.md: tylko widoczne (i osobno „nie da się ustalić”), z plik:linia, tekstem PL, odpowiednikiem w gra/ (plik:linia, dosłownie) albo „brak w webie”, kluczem istniejącym lub proponowanym. Dział wg ZADANIA-DZIALOW.
- K4: liczby sumują się do liczby nierozstrzygniętych z SPIS.md; reszta spisu bez zmian.
- K5: tylko katalog runu; git diff --check czysto.

## ALLOWLISTA
katalog tego runu. Zero zmian kodu i cudzych sekcji rejestru (pozycje dopisuje dział D5 po Final Control).

## PLAN TESTÓW
K4–K5; Evaluator sprawdza losową próbę łańcuchów (po 10 na werdykt i dział).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Funkcja, która ma wywołanie, nie jest jeszcze widoczna na ekranie; brak werdyktu to „nie da się ustalić”, nie „niewidoczne”.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.
