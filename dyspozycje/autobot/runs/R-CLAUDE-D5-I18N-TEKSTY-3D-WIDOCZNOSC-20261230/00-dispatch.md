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

## DOPISEK 2026-12-30, RUNDA 2 (instrukcja działu)
Sam rozmiar (979) nie jest powodem BLOCK. Rozstrzygaj grupami, od ujść, w tej kolejności:
1. Spisz ujścia: komendy Tauri w src-tauri i żądania mostu, które frontend-v2 naprawdę wywołuje (invoke w src/), oraz pola odpowiedzi, które kod UI czyta i wstawia do DOM; etykiety i nakładki renderera uruchamiane z src-tauri/gpu3d.
2. Dla każdego pliku z spisu ustal, czy jego funkcje są osiągalne z tych komend (graf wywołań skryptem po nazwach; nazwy niejednoznaczne = nie da się ustalić). Plik lub funkcja nieosiągalna = NIEWIDOCZNY z podaniem, gdzie łańcuch się kończy.
3. Dla osiągalnych: które pole DTO niesie tekst i czy frontend je wyświetla, podmienia na klucz albo pomija.
Zapisz postęp po każdej grupie do plików (commituj częściowo). Zakończ, gdy grupy się skończą; „nie da się ustalić” zostaw tylko z konkretnym powodem per grupa.

## DOPISEK 2026-12-30, RUNDA 3 (instrukcja działu)
Krok 3 rób od strony frontendu, grupami: (a) w src-tauri/frontend-v2/src znajdź każde miejsce, które wstawia do DOM pole tekstowe z odpowiedzi (textContent, title, innerHTML, fillText), i zapisz nazwę pola DTO oraz czy przechodzi przez tłumaczenie (t(), valueLabel, klucze i18n); (b) dla każdego takiego pola znajdź w Rust, które funkcje je wypełniają, i przypisz im wpisy z 839; (c) wpis przypisany do pola pokazywanego bez tłumaczenia = WIDOCZNY z łańcuchem; do pola tłumaczonego na klucz = NIEWIDOCZNY (podaj klucz); do pola, którego UI nie czyta = NIEWIDOCZNY. Zacznij od największych grup (diplomacy, production, society, resource_access, data/units, civilizations). Każda rozstrzygnięta grupa się liczy; to, czego nie zdążysz, zostaje „nie da się ustalić” z powodem, a status PASS-WITH-NOTES z liczbami (nie BLOCK).
