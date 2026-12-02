# #310 D4 · uzupełnienie rozpoznania katalogów

**ID** R-RUSTPORT-P6-310-ECONOMY-CATALOGS-ROZP-Q1  
**Runda** 3/5 · 2 grudnia 2026  
**Domena** Rust/Tauri, rozpoznanie bez kodu produktu  
**Ścieżka** B, zapisane i odrębne role Codex, po kolei  
**Routing** Operator, Evaluator, Final Control oraz warunkowa Obrona: gpt-6-luna / high.

## Wyzwalacz

Niezależna kontrola raportu z drugiej faktycznej próby wykazała brak pełnego porównania statycznego katalogu ulepszeń terenu oraz brak wymaganych pól dispatchu `6b8193531586e0ffac7b13c78d108666e919a247`. Decyzja właściciela z aktywnego GOAL obejmuje autonomiczne zamykanie #310 i stosowanie limitu oraz bramek. Próba 1 zakończyła się BLOCK/INFRA po starcie Operatora `fa66c06385ee0ddd10cfc41968d65203264fdae4`; próba 2 obejmuje `87fb1379931b6ef05f88c21aa11a33248e74fdd6`, `18d1be3ea69f06b81d564d5a7bae7e2c0d7427bd` i dzisiejszy Final Control. Ich nagłówki zachowano historycznie. Prawidłowy licznik po tej kontroli wynosi 2/5.

## GOAL

Na tych samych pinach udokumentować pochodzenie i rozbieżności katalogu ulepszeń terenu oraz domknąć wyłącznie statyczne rozpoznanie D4 powiązane z przyszłym wpięciem ekonomii #304.

## Kryterium PRAWDA/FAŁSZ

PRAWDA, jeśli na przypiętych WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75` i Rust `dc287e5411a1547a474e63bb9e00416fd304275d` reprodukowalna sonda uzupełni wcześniejsze sześć katalogów o `terrain-improvements.json`, potwierdzi jego import i użycie WEB, producenta lub testowość w Rust, granicę zapisu i konkretny semantyczny przykład ze źródeł. Przechodzą `node probe-d4.cjs` EXIT 0 i mutant EXIT 1 z oczekiwaną asercją. Przechodzi dodatkowa sonda parytetu siedmiu katalogów z oboma SHA w dowodzie. Wszystkie artefakty w allowliście. Osobny Evaluator przedstawia numerowane zarzuty albo pustą listę, następnie niezależny Final Control. W przeciwnym razie FAŁSZ.

## Izolacja i allowlista

Izolowany odczyt obu pinów w `d4-r3-operator`. Pozostałe role mają osobne katalogi scratch. Zdalnie wyłącznie dokumentacja i dowody w `dyspozycje/autobot/runs/R-RUSTPORT-P6-310-ECONOMY-CATALOGS-ROZP-Q1/` na `codex/rust-port-queue`. Brak Cargo, zmian w produkcie, `gra/`, lockach, workflow, `main` i publikacji. Niezależne od W9 A i jego bramek Cargo.

## Reguła przeciw samooszukiwaniu

Rozróżnić budynki z `upgradeFrom` i odrębne ulepszenia terenu. Różnica bajtów wymaga nazwania przykładu semantycznego, ale nie dowodzi jego wykonania w Rust. Kod lub parser zdefiniowany w Rust nie jest produkcyjnym callsite zwykłej tury. Dowód statyczny granicy zapisu to nie test odtworzenia istniejącego zapisu.

## Procedura naprawcza przy FAIL

Evaluator opisuje ponumerowane różnice i najmniejszy dowód naprawczy. Obrona odpowiada na tym ID tylko przy zarzutach. Final Control niezależnie odtwarza dowód i ocenia każdy zarzut, zakres oraz licznik. Po ewentualnym FAIL następna próba zachowuje ID i mieści się w limicie 5. Integrator zapisuje wynik rozpoznania i kolejkę.
