# #310 V6 · Weryfikacja helpera Rust na nowszych wektorach WEB

TEMAT: R-RUSTPORT-P6-310-V6-DOSTEP-RODZIMY-RUST-Q1
RUNDA: 1/5
DATA: 2026-12-02
DOMAIN: GAME
ŚCIEŻKA: B (odrębne role Codex)
MODEL + EFFORT podstawowych ról: Operator, Evaluator, Final Control gpt-6-luna high.

## WYZWALACZ

Wektory referencyjne na WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75` przeszły niezależny Final Control `34175f8d856ad2168313bb9df9d607769932294a`. Rust na `dc287e5411a1547a474e63bb9e00416fd304275d` ma już `p6_state_src.rs::native_sources_match_running_web` i historyczne wektory z populacjami całkowitymi. Ten etap uzupełnia ich pomiar o obecne przypadki, bez zastępowania wcześniejszych. Przy aktywnym W9 A Operator przygotowuje jedynie izolowany kandydat. Testy Cargo dopiero po osobowym odczycie slotu przez orkiestratora.

## GOAL

Sprawdzić istniejący helper rodzimego dostępu Rust na wektorach WEB dla pięciu zasobów, w tym na wymagającym zachowania frakcji wejściu terytorialnym `5.99 → 6`.

## BRAMKI

Ponownie użyć istniejącego `build_world` i `world_view` z `p6_state_src.rs` jeśli zachowują dokładne wejścia. Przenieść lub deterministycznie odczytać z zatwierdzonych JSON dokładne miasta, budynki, położenie, złoża i stan magazynu wraz z wartością oczekiwaną z WEB. Zachować powiązanie ze źródłowymi wektorami, SHA i nazwami. Test wywołuje rzeczywiste `owner_has_native_resource_access` dla wszystkich przypadków macierzy pięciu kluczy, pyta o terytorium w dwóch przypadkach granicznych i potwierdza różne wyniki dostępu przy `5.99/6`. Przypadek powinien reagować na błędne zaokrąglenie populacji w przygotowaniu świata lub mutant zachowania owner-filtra. Domknąć zakres, fmt, celowany zestaw, Clippy i pełną bramkę silnika zgodnie z normą po odczycie pojedynczego slotu Cargo. Jeżeli istniejący helper da realną rozbieżność, zapisać dokładny czerwony przypadek i zarzut, bez poprawy produkcji w tym dispatchu.

## ALLOWLISTA

Wyłącznie `rust-port/engine/tests/p6_state_src.rs`, nowy mały plik fixtury w `rust-port/engine/tests/p6_state_src_vectors/` jeśli potrzebny i raporty tego runu. Historyczny `state_src.json`, cały produkt, `gra/`, zapis, adaptacja `PlayableState`, etykiety, handel i #304 pozostają bez edycji. Nie modyfikować ani nie usuwać poprzednich asercji.

## IZOLACJA

Baza kodu `dc287e5411a1547a474e63bb9e00416fd304275d`, `run-310-v6-rust-20261202` jako osobny worktree tylko dla tej roli. Guard SHA/czystość/ref. W pierwotnym przygotowaniu sparse tylko test i źródłowe wektory. Przed Cargo osobny target/home, ≥8 GB wolnego oraz zapisany brak bieżącego procesu lub przejęcie slotu; nie używać worktree Cargo W9. Role sekwencyjne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Wartości oczekiwane pochodzą z wektorów WEB, nie z obliczenia tej samej funkcji Rust. Własność heksa musi przejść przez prawdziwy helper terytorium. Ani przygotowany patch, ani wynik WEB nie potwierdza Rust. Nawet zaliczony helper nie dowodzi restore ani produkcyjnego tyku.

## PROCEDURA NAPRAWCZA I OBIEG

Operator → niezależny Evaluator → warunkowa Obrona → niezależny Final Control → integracja przez orkiestratora po bramkach. Numerowane, mierzalne braki i korekty w tym samym ID, max 5 rund. Rozbieżność kodu produkcyjnego kwalifikować w odrębnym dispatchu po dowodzie.
