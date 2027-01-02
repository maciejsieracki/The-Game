STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101
GOAL: Runda 3 Evaluatora: zweryfikować commit 90d932981f62ee35632c1985bc07ecbd0c650011 (gałąź claude-wip/d5-jddz) względem dispatchu (baza b2830a7fef, K1–K3, allowlista = katalog runu) i względem poprawek rundy 3 (18-operator-r3.md).
ZMIANY/COMMIT: Evaluator nie zmieniał kodu ani plików repo poza tym raportem. Oceniany commit 90d932981f; diff względem bazy b2830a7fef = 7 plików, wszystkie w katalogu runu (allowlista spełniona). Worktree weryfikacyjny (eval-ZYK-DLUG-DZIALY-20270101-r3) utworzony na 90d932981f i usunięty; brak .target do sprzątania.
TESTY:
- Świeży worktree na 90d932981f: `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/d5-dzialy.sh` → rc 0. Wynik zgodny z 18-operator-r3.md: D1 142, D2 14, D3 590, D4 25, D5 15617, D6 13194, SUM 29582 (= bramka); `CHECK OK` dla sum; U09-a 284 (3–1645), U09-b 284 (1657–3160), U09-c 283 (3161–4432), SUM 851; 3D: 7 plików, 529 trafień, sporne. D5 = 13732 (default) + 1866 (sporne) + 19 (katalog) = 15617. Sporne łącznie 7938. Heurystyka 208 (D3 194, D4 14) + 3 (D3 heur. render_payload tests).
- `git diff --check b2830a7fef 90d932981f`: czysto (rc 0).
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base b2830a7fef --head HEAD --mode error`: 0 trafień, rc 0 (zakres pusty: zmiany w dyspozycje/, poza zakresem bramki — dowód słaby, ale zgodny z K3).
- `d5-dzialy.sh`: 0 znaków spoza ASCII, komentarze po angielsku, `bash -n` OK.
- Zgodność liczb: 10-operator-r1.md, 16-obrona-r2.md i 18-operator-r3.md nie zawierają już 6257/15413/8036 jako obowiązujących; 8348 = 303 + 3 + 6 + 1392 + 6644 i 21897 − 6172 − 7377 zgadza się z wynikiem skryptu.
- Pin 07d2fbd72 (web): 12 plików w rust-port/engine/tests w pinie, gra/ bez testów silnika Rust — zapis „web nie rozstrzyga" dla 5763 trafień jest uprawniony. Liczba plików 3D w gra/src zależy od wzorca (operator podaje 111; mój wzorzec z `from .three`/`camera` daje 117) — nieistotne dla werdyktu.
- Kontrola katalogu DZIALY.md: D5 „i18n frontu" (linia 10) wprost uzasadnia przypisanie polskich komentarzy/literałów frontu do D5; status sporne jest uczciwy.
- Pliki 17-final-control-r2.md i 15/11-evaluator-r*.md są nieśledzone w repo; ustaleń FC r2 nie dało się zweryfikować z pliku — oceniam je wyłącznie po cytacie w 18-operator-r3.md.
BLOKADY: brak blokad technicznych. Jedna wada K1 (poniżej) wymaga poprawki.
RUNDY: 3/10
NASTĘPNY KROK: Operator (runda 4, ten sam TEMAT): naprawić ustalenie 1 poniżej (przypisania heurystyczne zweryfikować po treści plików z plik:linia albo oznaczyć sporne), odtworzyć liczby skryptem, następnie Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (zarzuty do Obrony/Operatora)

1. K1 nie jest spełnione dla 208 trafień przypisanych tylko po nazwie pliku. Kryterium K1 wymaga, by każdy przypisany katalog miał uzasadnienie z DZIALY.md albo z treści plików (plik:linia), a sporne były oznaczone jako sporne, „nie zgadywane". Tymczasem `d5-dzialy.sh` (funkcja `dept_of`, wzorce `rust-port/engine/tests/p6_d4_*` i `r3d_*|view_*`) przypisuje je ze statusem `heuristic` („guessed from a name"), bez plik:linia i bez oznaczenia sporne. Kontrprzykład z kodu: `rust-port/engine/tests/p6_d4_terrain8_state.rs` (1 trafienie w bramce, liczone jako D4 heurystyka) importuje `civ_engine::domain::ai_turn`, `siege_battle_*`, `pathfinding`, `turn_war_inputs` — to rozgrywka (D6), nie mapgen. Inne pliki `p6_d4_*` bez importów z `civ_engine::domain::mapgen`/`map_generator` (np. `p6_d4_biome_stats.rs`, `p6_d4_golden_*`, `p6_d4_wizard_limits.rs`) też mają tylko nazwę jako dowód. Dla `r3d_sejw_stan_3d.rs` import `civ_engine::domain::siege_surrender` i `diplomacy` także nie przesądza o D3 bez uzasadnienia.
   Oczekiwana poprawka: (a) dla każdego pliku z grupy `heuristic` podać w raporcie uzasadnienie z treści (ścieżka i numer linii `use`/fragmentu kodu) albo (b) oznaczyć grupę jako `disputed` i dodać ją do sekcji BLOKADY z decyzją właściciela; w szczególności `p6_d4_terrain8_state.rs:*` wskazać jako D6 lub sporne. Zaktualizować liczby w 10-operator-r1.md (sekcja 2, 3) i 18-operator-r3.md (sekcja TESTY, „Statusy D5"), a skrypt odtworzyć po zmianie.

2. Niższa waga (tylko opis, bez zmiany werdyktu): basis dla `rust-port/view-model/*` (213 trafień), `rust-port/client/*` (35) i `rust-port/spike-gpu-embed/*` (6) brzmi „DZIALY does not name the directory" / „name gpu". Są oznaczone sporne, więc spełniają „sporne oznaczone jako sporne", ale K1 wymaga też uzasadnienia katalogu. Oczekiwana poprawka: w raporcie dopisać plik:linia przykładu z treści (np. nagłówek modułu `rust-port/view-model/src/*.rs`) albo wprost zapisać, że przypisanie jest wnioskiem z nazwy katalogu.

Poza ustaleniem 1 i 2 nie znaleziono wad w zakresie tematu: allowlista, K2 (U09 rozbite, sumy się zgadzają), K3 (skrypt po angielsku, bez polskich znaków, diff check czysty), sumy działów i D5 = 15617 są odtwarzalne.
