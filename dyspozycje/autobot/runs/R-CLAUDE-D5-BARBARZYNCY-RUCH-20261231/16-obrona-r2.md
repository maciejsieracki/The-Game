STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-BARBARZYNCY-RUCH-20261231
GOAL: Poz. 153: 20 tur ruchu i ataków barbarzyńców port vs web na tych samych seedach; test wektorowy (pin 07d2fbd72). Najpierw istniejące testy (rozszerzyć, nie dublować). Obozy nie są w PlayableState (luka D6) - testować funkcje silnika i to, co istnieje.

ZMIANY/COMMIT: Obrona R2 zmienia WYŁĄCZNIE treść raportu Operatora:
- dyspozycje/autobot/runs/R-CLAUDE-D5-BARBARZYNCY-RUCH-20261231/14-operator-r2.md (poprawki zarzutów 1-3)
- dyspozycje/autobot/runs/R-CLAUDE-D5-BARBARZYNCY-RUCH-20261231/16-obrona-r2.md (ten raport, NOWY)
Kod testów (rust-port/engine/tests/**) i src/ NIE zmienione; KNOWN_* bez zmian (7 / 26 / 47). Commit w worktree tematu, gałąź claude-wip/d5-barb. Allowlista zachowana.

TESTY:
- Pomiar ponowny (diagnostyka, bez commita): tymczasowa linia eprintln w barbarian_moves_web_vectors.rs wypisała każdy niezgodny krok; po pomiarze plik przywrócony przez `git checkout --` (git status czysty). Wynik ponownego przebiegu: `cargo test --test suite_g04 barbarian_moves` -> 2 passed; `barbarian moves web vectors: 7/80 steps identical`; `mismatch classes: {"different-count": 26, "same-count-different-command": 47}`. Pomiar zgodny z Operatorem.
- Bramki kodu: nie dotyczy (zmiana tylko w dokumentacji runu, bez kodu). Katalog CARGO_TARGET_DIR (.target w worktree) usunięto.

BLOKADY: brak blokad technicznych. Pozostaje otwarta pozycja: 24 z 26 kroków klasy different-count nieprześledzone (patrz zarzut 1).

RUNDY: 2/10 (runda 2, Obrona).

NASTĘPNY KROK: Evaluator (weryfikacja poprawek 14-operator-r2.md względem kodu na commicie), potem Final Control.

DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ - różna liczba komend (26 kroków) miała przyczynę niepotwierdzoną. Poprawka: w 14-operator-r2.md punkt 3 zawiera teraz prześledzenie dwóch kroków z plik:linia:
   - seed 1, krok 1 (tura 7), jednostka 101: web nie wydaje komendy, bo barbarians.ts:1950 pomija każdą jednostkę, której campId ma aktywną zbiórkę (rallyCampIds z barbarians.ts:1922-1926; zbiórka jednostki 102 w obozie '1'). Port barbarians.rs:822 pomija tylko id jednostki z rallied_ids, więc wydaje Move 101->(0,3). Dowód z wyniku testu: `port [Move { unit: 102, q: 0, r: 2 }, Move { unit: 101, q: 0, r: 3 }, ...]`.
   - seed 3, krok 0 (tura 6), jednostka 101: web nie wydaje ani ataku, ani ruchu (ta sama luka obozu, barbarians.ts:1950 przed sprawdzeniem sąsiada z barbarians.ts:1980-1984); port barbarians.rs:856 wydaje Attack 101->202.
   Pozostałe 24 kroki klasy different-count są jawnie oznaczone jako OTWARTA POZYCJA (nie zakładamy, że ta sama przyczyna je wyjaśnia). Dowód poprawki: 14-operator-r2.md, sekcja "Mechanizmy", punkt 3, pozycje a) i b).

2. PRZYJMUJĘ - nagłówek "Mechanizmy potwierdzone w kodzie" zawyżał dowód dla klasy 73 kroków. Poprawka: nagłówek zmieniony na "Mechanizmy (ustalenia z plik:linia; zaznaczono, które kroki są potwierdzone, a które to hipoteza)". Punkt 1 oznaczony: "POTWIERDZONE na 1 kroku: seed 1 krok 0 (tura 6), jednostka 102"; reszta "HIPOTEZA (niezweryfikowana)". Potwierdzenie geometryczne seed 1 krok 0 (ponownie sprawdzone): odległość (-1,2)->(0,3) = 2, odległość (0,1)->(0,3) = 2, czyli remis; wynik testu: web Move 102->(-1,2), port Move 102->(0,1). Dowód: 14-operator-r2.md, punkt 1 i nagłówek sekcji.

3. PRZYJMUJĘ - punkt 5 miał lukę w zapisie.
   - "port barbarians.rs:~ 860-870" zastąpiono zakresem "barbarians.rs:866-870" (orphan: linie 866-867 ustawienie `orphaned`, 868-871 `orphaned_at_turn`). Dowód: 14-operator-r2.md, punkt 5, sekcja "limit osierocenia".
   - "port brak kosztów" dla budżetu ruchu zastąpiono miejscem: port barbarians.rs:656-694 (path_step, BFS z przechodniością terenu bez kosztu), barbarians.rs:258 (`movement_left: u32`), używane tylko jako bramka `> 0` w barbarians.rs:743 i 818. Po stronie webu: barbarians.ts:830 `farthestStepWithinBudget(path, unit.ruchLeft, ...)`, definicja ai-move-range.ts:61. Dowód: 14-operator-r2.md, punkt 5, sekcja "koszty terenu i budżet ruchu".
   Kod testów i src/ oceniono jako poprawne; zmiana dotyczy wyłącznie treści raportu.

## Nota o commicie

System wymaga w trailerach `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, a zlecenie wymagało `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano wariant z reguł systemowych (Haiku 5.5); pozostała linia Claude-Session jest zgodna z zleceniem.
