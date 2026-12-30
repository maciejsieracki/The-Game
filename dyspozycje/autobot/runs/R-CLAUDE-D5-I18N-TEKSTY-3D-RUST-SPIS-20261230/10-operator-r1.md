STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis (tylko etap 1, bez zmian kodu) tekstów po polsku na stałe w rendererze, kliencie i silniku Rust, które mogą być widoczne w grze EN w 3D (D5 poz. 88).
ZMIANY/COMMIT: Allowlista: wyłącznie katalog runu. Dodane pliki: `SPIS.md` (spis), `skan-teksty.py` (powtarzalna metoda, K2), `10-operator-r1.md` (ten raport). Zero zmian w kodzie `rust-port/`, zero zmian w `gra/`. Commit w worktree `claude-wip/d5-teksty-3d` (SHA w polu `commit` odpowiedzi strukturalnej). Brak push, merge, PR, deployu.
TESTY:
- PRZED (baza dbfaf6865a, metoda rozszerzona): renderer 43 linie, client 1, engine 414; razem 458.
- Metoda pierwotna (bez rozszerzonej listy słów, zanim dodano Ulepszenie/nazwy cywilizacji/ulepszeń): renderer 28, client 1, engine 408.
- PO: `git status` w worktree pokazuje wyłącznie pliki katalogu runu; `git diff --name-only` względem bazy poza katalogiem runu = pusto. Miara PO dla kodu = PRZED (brak zmian kodu). `.target` nie powstał (brak bramki cargo), więc nie było czego usuwać. npm ci nie było potrzebne.
- Weryfikacja wykonana: skrypt uruchomiony z `rust-port/` dla renderer/src, client/src, engine/src; wynik zapisany w SPIS.md; `renderer+client` = 44 wpisy, z czego 9 jawnie „widoczne”, 5 „nie tekst gry / niewidoczne / prawdopodobnie niewidoczne”, 30 nierozstrzygniętych.
- Nie wykonano: `git diff --check` nie był wymagany (tylko pliki nowe w runie), testy Rust/cargo nie były wymagane przy etapie bez kodu.
BLOKADY:
1. K1 (widoczność i łańcuch wywołań do ekranu) jest spełnione TYLKO częściowo. Dla renderer/client wpisy są rozstrzygnięte jawnie w 9 przypadkach (łańcuchy przez `R4_TEXT_*`, `FEEDBACK_*`, `PATH_BADGE_LABEL`, badge miasta). Pozostałe 30 pozycji renderer/client oraz wszystkie 414 pozycji engine mają widoczność „nierozstrzygniętą” — łańcuch do ekranu nie został prześledzony. To jest jawny brak, nie ukryty.
2. Dla engine nie wykonano przypisania działu (D1/D2/D6): w runie nie ma mapowania plik→dział; kolumna „dział” = „do ustalenia”.
3. Ograniczenie metody (K2): skrypt łapie literały zawierające polskie diakrytyki lub słowa z listy. Polskie słowa bez diakrytyki spoza listy nie są łapane; literały wielowierszowe i `concat!` nie były systematycznie sprawdzane. Lista KANDYDATÓW, nie dowód braku tekstu (reguła przeciw samooszukiwaniu).
4. Rozbieżność z dispatchem: dispatch podaje `client/src/lib.rs:1310`, w worktree tekst `Wycofaj się z bitwy` jest w linii 1311 (`SIEGE_WITHDRAW_REASON`). Spis podaje 1311.
5. K3 (parytet z webem/fixtures) — nie oznaczono per pozycja; w komentarzach renderera stałe mają odniesienia do web (`main.ts:…`, `battleScene.ts:…`), co wskazuje na parytet, ale testy/fixtures nie były przeglądane. Do zrobienia w etapie 2.
6. Literał `Brak surowc\u{f3}w w magazynie` (stat_chip.rs:459) zapisany jest w źródle z escape `\u{f3}`; treść po polsku ma „ó”.
7. Wyniki K1 dla `R4_REASON_DROGA` (labels/style.rs:90): brak odwołań w rust-port poza definicją (grep) — stała nieużywana; web pokazuje ten powód. Oznaczone jako „NIEWIDOCZNE obecnie”.

Najważniejsze znaleziska (renderer/client, widoczne lub prawdopodobnie widoczne):
- labels/style.rs:86, 88 — „Kliknij hex”, „Niedozwolone” (etykiety hexa; labels/layout.rs:397/399).
- battle/picking.rs:881, 883 — „Poza strefą rozstawienia”, „Pole nieprzechodne” (picking.rs:1001/1003).
- units/overlay/upgrade_badges.rs:22–24 — „Ulepszenie I/II/III …” (PATH_BADGE_LABEL, upgrade_badges.rs:60).
- cities/overlay/stat_chip.rs:459, 574 — „Brak surowców w magazynie”, fallback „Miasto”.
- client/src/lib.rs:1311 — „Wycofaj się z bitwy” (SIEGE_WITHDRAW_REASON; etykieta web-przycisku).
- models/improvements/registry.rs:164–182 i models/cities/stone_civ.rs:20–27 — etykiety ulepszeń i nazw cywilizacji (łańcuch do UI nieprześledzony).
- battle/siege_towers.rs:351, 422, 490 — komunikaty wież (log bitwy?) — do rozstrzygnięcia.
- core/map_style.rs:463, 476, 490 — komunikaty audytu wysokości (prawdopodobnie diagnostyka).

Dla engine (414 linii; np. `engine/src/domain/siege_tactics_atk_b.rs:136`, „Wieza strzelnicza w wyłomie (rzad {row}) zburzona.”) pełna lista z plikiem i linią jest w SPIS.md, tabela B. Największe skupienia: domain/diplomacy.rs (75), production_units.rs (21), society_breakdown (20), resource_access (19), diplomacy_locks.rs (18), data/units_combat.rs (17), data/civilizations.rs (16), playable.rs (15).
NASTĘPNY KROK: Etap 2 (osobna runda, nie w tym temacie): rozstrzygnięcie K1 dla 30 pozycji renderer/client i dla engine (łańcuch wywołań do ekranu), przypisanie działu D1/D2/D6, oznaczenie K3 (parytet/fixtures), rozliczenie z kluczami w `locales/pl` (kolumna „w locales/pl” w SPIS.md jest tylko orientacyjna: `grep -rlF` po `.ftl`/pl).
RUNDY: 1/10. Ostatni werdykt: brak (pierwsza runda). Decyzja właściciela: nie wymagana w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO
