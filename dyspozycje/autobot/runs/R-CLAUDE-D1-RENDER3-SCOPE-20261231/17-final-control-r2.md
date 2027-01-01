# 17 FINAL CONTROL r2 — R-CLAUDE-D1-RENDER3-SCOPE-20261231

STATUS: FAIL
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
ZMIANY/COMMIT: Ocena stanu HEAD 7f959572482de45b21bd26afde699165172c962f (gałąź claude-wip/d1-render3-scope). Baza c519f10448675be0ef6efc1eb8738c4c7de50f7f jest przodkiem HEAD; dispatch 8bb18211bb jest przodkiem HEAD. Zakres względem bazy: 9 plików, wszystkie na allowliście: src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs oraz 8 plików w dyspozycje/autobot/runs/R-CLAUDE-D1-RENDER3-SCOPE-20261231/. Brak zmian w rust-port/ i gra/. Worktree FC (świeży, detached na HEAD) został usunięty po ocenie. Nic nie zacommitowano.
TESTY: (szczegóły w tabeli K1 niżej)
BLOKADY: brak blokad środowiskowych. Odpowiedzi na zarzuty: brak, więc zarzut 1 liczy się jako PRZYJMUJĘ (§3c pkt 2), a niezależnie zweryfikowano go na kodzie i jest on słuszny. Nie czytałem treści katalogu raportów (poza zakresem); zarzut odtworzono z treści zadania.
RUNDY: 2/10
NASTĘPNY KROK: Operator r3 usuwa ślepotę strażnika na L3 (poprawki z listy niżej), następnie Evaluator r3 i Final Control r3 z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

1. Status L3 (ODLOZONA mimo portu pod innymi nazwami w gpu/part_lod.rs). Orzeczenie: NAPRAW.

Fakty zweryfikowane na HEAD 7f95957248:
- Port istnieje w kodzie: rust-port/renderer/src/gpu/part_lod.rs:34 `small_part_cutoff`, :80 `retain_parts`, :140 `unit_batches_lod`, :151 `city_batches_lod`; nagłówek :1-2 opisuje port `render/smallPartLod.ts` (`SmallPartLod.apply`). Eksport: rust-port/renderer/src/gpu.rs:73 (`pub mod part_lod`) i :128 (`pub use part_lod::{...}`).
- Jedyni wywołujący to testy: rust-port/renderer/tests/gpu_web_compare.rs:5095-5099, :5192-5196, :5556-5563; rust-port/renderer/tests/label_zoom_web.rs:634-645. Grep po całym repo *.rs (bez target) nie znajduje wywołania w ścieżce produkcyjnej. W klatce web wywołuje LOD w main.ts:44291 i :44294 (pin 07d2fbd72), a w Rust tej ścieżki nie ma.
- Strażnik szuka tylko `small_part_lod`, `smallPartLod`, `apply_small_part_lod` (repin-render3-scope.json, L3 absentPatterns). Dlatego jest ślepy na istniejący port.
- Dowód eksperymentem (worktree FC, przywrócony przez git checkout): dopisanie do part_lod.rs `pub fn small_part_cutoff_probe() {}` daje `verify-repin-render3-scope: OK`, rc=0. Dopisanie `pub fn apply_small_part_lod() {}` daje FAIL, rc=1.
- Self-test w mjs (`L3 taken in Rust`) używa nazwy `apply_small_part_lod`, której realny port nie używa. Dlatego self-test jest zielony (20/20), a nie wykrywa realnego portu.
- Teza „brak UnitRenderer w Rust” (manifest, pole rust dla units.ts oraz znaczenie L3) jest fałszywa: MapUnitRenderer istnieje (rust-port/renderer/src/map_units/mod.rs, sygnatura gpu/part_lod.rs:140).

Dlaczego to blokuje GOAL: GOAL wymaga, aby strażnik nadal wykrywał to, czego pilnuje. Dla L3 nie wykrywa, więc połowa GOAL jest niespełniona. Zielony wynik sam w sobie nie wystarcza.

Dlaczego to nie jest decyzja właściciela (reguła web rozstrzyga): web wywołuje LOD w klatce (main.ts:44291, :44294), a Rust ma funkcje portu bez wywołania produkcyjnego. Luka „LOD w klatce” w Rust nadal jest otwarta, więc status ODLOZONA jest prawdziwy co do podpięcia. Błąd leży w tym, czego strażnik szuka: patrzy na nazwy, a powinien na podpięcie. Status nie wymaga decyzji właściciela, o ile nie zmieniamy definicji luki.

Wymagane poprawki (do Operatora r3):
a) Strażnik: dla ODLOZONA dodać kontrolę podpięcia. FAIL, gdy `unit_batches_lod(`, `city_batches_lod(` albo `small_part_cutoff(` ma wywołanie poza definicją i poza testami, w rust-port/renderer/src oraz src-tauri/src (poza tests/). Test-only wywołanie (tests/gpu_web_compare.rs) nie może być liczone. Status ODLOZONA zostaje, dopóki nie ma podpięcia.
b) Nie dodawać samych nazw portu do absentPatterns bez zmiany statusu. Taka zmiana od razu zrobi strażnik czerwonym, a zmiana statusu L3 to osobna decyzja planu.
c) Self-test: dodać mutację z realnymi nazwami (wywołanie produkcyjne `unit_batches_lod(` w absentDir → FAIL) oraz negatyw (wywołanie tylko w tests/ → bez FAIL). Każda mutacja ma dać czerwony wynik, a negatyw zielony.
d) Poprawić fałszywą tezę: manifest tools/repin-render3-scope.json pole rust dla units.ts („UnitRenderer (brak w Rust)”), rustAnchorsNote i znaczenie L3 (brak UnitRenderer). Odnieść do MapUnitRenderer w map_units/mod.rs.
e) Raport operatora ma podać ślepotę na realnym porcie i wynik negatywu z pkt 1 (przed poprawką: rc=0; po poprawce: rc=1 przy wywołaniu produkcyjnym).

Pozostałe uwagi (bez wpływu na werdykt, NIT): komunikaty w mjs (np. „podjęta”, „zamkniętej”, „niedostępny”, „PRZEŻYŁ”) mają polskie znaki w literałach. Bramka i18n-kod-en obejmuje komentarze i nazwy testów, więc przechodzi. Nie jest to naruszenie reguły KOD-EN w dispatchu, ale warto to wiedzieć.

## Tabela K1 (kryteria końca z dispatchu i dopisków rund, pomiar na 7f959572482de45b21bd26afde699165172c962f)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 Raport z dowodem (plik:linia), czy błąd jest w strażniku, czy w komentarzach; poprawiona właściwa strona | Treści raportów nie czytałem (katalog poza zakresem FC), więc nie zmierzono. Po stronie kodu: komentarze `//` są pomijane w ODLOZONA (`codeOnly`, src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs:40-46 i :105-107); dwa negatywy komentarzy w self-teście: `negatywy 2/2`. Strona poprawiona to strażnik. | Nie da się zmierzyć w całości (powód: raport poza zakresem). Część kodowa zgodna. |
| K1.2 `node tools/verify-repin-render3-scope.mjs` kończy się kodem 0 | `verify-repin-render3-scope: OK (9 plików webu, 3 kotwic Rust)`, rc=0, bez SKIP C2 | Spełnione |
| K1.3 Kontrola nie wyłączona ani osłabiona; negatyw (wprowadzenie tego, czego strażnik pilnuje) daje czerwony wynik | `--self-test`: `self-test: 20/20 zabitych, negatywy 2/2`, rc=0. Realny port L3 (`small_part_cutoff_probe` w part_lod.rs): rc=0 (zielony). Nazwa `apply_small_part_lod`: rc=1 (FAIL). | Niespełnione dla L3 (strażnik ślepy na realny port). Spełnione dla L1/L2 i nazw z absentPatterns. |
| K1.4 Komentarze w rendererze: brak zmiany kodu; cargo fmt i clippy zielone | `git diff --name-only c519f10448 HEAD -- rust-port/ gra/`: pusto. Brak zmian Rust, więc fmt i clippy nie uruchamiano (nie dotyczy). | Spełnione (brak zmiany kodu) |
| K1.5 Bramka i18n-kod-en (`node tools/i18n/check-new-code-en.mjs --mode error ... --push --check-merged-side`) | `new-code-en: 0 hit(s); 0 warning(s); 73 in-scope added line(s) in 1 file(s) checked`, rc=0 | Spełnione |
| K1.6 `git diff --check` | rc=0, brak wyjścia | Spełnione |
| K1.7 `ignorowane-testy` (szybka) | `node --test tools/ignorowane-testy.test.mjs`: 52/52 pass, rc=0; `--straznik`: `OK: 17 #[ignore] in the source, 17 list entries`, rc=0 | Spełnione |
| K1.8 `frontend-ci-sciezki-testy` (szybka) | `node --test tools/check-frontend-ci-paths.test.mjs` w src-tauri/frontend-v2: fail 0, rc=0 | Spełnione |
| K1.9 `frontend-v2-szybkie`, `frontend-v2-newgame-rust-path` (szybkie) | Nie uruchomiono: wymagają `npm ci` w worktree (brak node_modules, koszt). Zmiana dotyczy pliku tools/*.mjs. | Nie zmierzono (powód: koszt, brak node_modules) |
| K1.10 Allowlista (zakres = allowlista) | `git diff --name-only`: 9 plików = verify-repin-render3-scope.mjs + 8 plików w katalogu runu | Spełnione |
| K1.11 Wpięcie w CI (dispatch: nie zmieniać, podać co wpiąć) | `grep -rn verify-repin-render3-scope .github`: brak wpięcia (zgodne z dispatchem, wpięcie należy do D5) | Spełnione (do podania w raporcie operatora) |
| GOAL: strażnik zielony i nadal wykrywa to, co ma wykrywać | Zielony: K1.2. Wykrywa L1/L2 i nazwy z absentPatterns: K1.3. Nie wykrywa realnego portu L3: K1.3. | Niespełnione |

Kryteria 2 i 4 są spełnione, kryterium 3 niespełnione dla L3, kryterium 1 niezmierzalne w całości (patrz K1.1).

## Ocena pozostałych zarzutów
Brak innych zarzutów (lista ma jedną pozycję), więc orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA nie ma poza pozycją 1.
