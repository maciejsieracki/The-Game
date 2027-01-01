STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (D2-11)
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (pin 07d2fbd72).
ZMIANY/COMMIT: stan oceniany: 60b66eab77b4291a585f136e378f6ec4e4df8543 (gałąź claude-wip/d2-kursor). Baza merge-base = e714cfb8359f224474cedc007059c09ccfcc094f (zgodna z IZOLACJĄ). Zakres (16 plików, 1149+ / 5-): dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/** (allowlista), src-tauri/src/gpu3d/{runtime.rs, mod.rs, map_click.rs, siege_lead.rs, siege_window_tests.rs}, src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs. Poza allowlistą: brak (nie dotknięto gra/, rust-port/, .github/, scene.rs, siege_tests.rs, lib.rs). Usunięte linie: 5, żadna nie jest treścią testu (import/format, rozszerzenie asercji mod.rs o `cursor_to_window`, zastąpienie jednej linii `setCursor` obiektem API w input.js, usunięcie `if let Err(e) = badge`, zastąpione blokiem raportującym błąd badge lub kursora).
TESTY:
- Kryteria końca K1 (tabela poniżej).
- Zarzut 1 zweryfikowany na kodzie: runtime.rs:377 (pole), :460-462 (end_failed_battle czyści), :490 (reload czyści), :789-793 (zapis cache), :969-971 (map_input), :1600-1602 (po siege.frame, take_engine_touched). Audyt 9 wskazanych miejsc: battle_camera.rs:354 (cfg(test) od :286), field_battle.rs:62 (cfg(test) od :23), move_anim.rs:275 (cfg(test) od :193), build_ghost.rs:426 (cfg(test) od :262), state_event.rs:150 (cfg(test) od :125), arrival.rs:200 (cfg(test) od :173), recovery.rs:235 end_siege (wołane z end_failed_battle, czyszczone w :462). Ścieżki produkcyjne siege_lead.rs: send (:384, po :382 ustawia engine_touched), give_up (:449-456, po :450), close (:475-492) tylko GetState lub camera_changed/SessionChanged, bez zmiany silnika poza wcześniej oznaczonymi ścieżkami. siege_end.rs nie zawiera wywołań handle. Numery linii w zarzucie (371, 444) są przesunięte o kilka linii względem stanu 60b66; treść zgodna.
- Wszystkie nazwy testów z tabeli istnieją w kodzie (sprawdzone grep-em), w tym a_siege_command_of_the_window_drops_the_cursor_kept_for_a_hex (siege_window_tests.rs:215).
- Mutacja (R4, w worktree tematu, przywrócona kopią, cmp identyczny): `if false && siege.take_engine_touched()` → `a_siege_command_of_the_window_drops_the_cursor_kept_for_a_hex` CZERWONY (panicked at siege_window_tests.rs:225, exit 101); po przywróceniu zielony.
- cargo test --features gpu3d --lib (RUSTUP_TOOLCHAIN=1.100.1, flock, timeout): 451 passed, 0 failed, 14 ignored, exit 0.
- cargo clippy --features gpu3d --lib --tests -- -D warnings: exit 0. cargo clippy --lib --tests -- -D warnings (bez cechy): exit 0.
- cargo fmt --check: exit 0.
- git diff --check e714cfb8..HEAD: exit 0.
- check-new-code-en.mjs --base e714cfb8 --head HEAD: 0 trafień, 676 dodanych linii w 7 plikach, exit 0.
- frontend-v2: tsc --noEmit: exit 0. npm run harness:i18n: WYNIK PASS. npm run typecheck:harness: exit 0.
- node --test map3dCursor.test.mjs: 6/6. lang.test.mjs + map3dInput.test.mjs: 15/15.
- node --test wszystkich 103 plików *.test.mjs (lista jawna): 997 testów, 989 pass, 7 skipped, 1 fail. Jedyny fail: src/i18n/perf-report-pl-en.test.mjs:68 „PL: header, pl-PL date and build stamp”. Przyczyna: asercja wymaga `Data: \d{2}\.\d{2}\.\d{4}` (dwucyfrowy dzień), a pl-PL daje „1.01.2027” dla dnia 1. Plik nie jest w diffie tematu (i18n nietknięte, potwierdzone git diff --quiet). Ten sam fail na bazie e714cfb8 (worktree tymczasowy, ten sam test: 3 pass, 1 fail). Wada przed tematem, zależna od daty.
- tools/bramki-przed-push.mjs: NIE uruchomiono w tej rundzie FC (czas: kroki frontu i cargo). Wynik niepotwierdzony przez FC. Integrator powinien uruchomić go przed integracją (wymóg dispatchu).
- bridge_contract: niewymagany, lib.rs nie jest w zakresie zmian.
- Próbne scalenia z D2-81 i D2-17 (dispatch: „wypisz próbne scalenia”): NIE_ZMIERZONO w tej rundzie FC.
BLOKADY:
- Brak blokad dla tematu.
- Pomiar okna natywnego i Windows: NIE_ZMIERZONO (dispatch wyklucza natywne uruchamianie aplikacji).
- Test pl-PL daty (fail przed tematem) nie jest blokadą tematu, ale czerwieni pełny node-suite.
RUNDY: 4/10 (ten werdykt FC jest dla rundy 4).
NASTĘPNY KROK: Integrator: (1) uruchomić node tools/bramki-przed-push.mjs na 60b66eab77 przed integracją; (2) osobno zgłosić naprawę testu perf-report-pl-en (asercja dzienia z zerem wiodącym vs toLocaleDateString pl-PL), poza tym tematem; (3) decyzja o wersjonowaniu raportów przebiegu — patrz zarzut 3. Brak poprawki kodu wymaganej przed integracją tego tematu.
DEPLOY/PUSH: NIE WYKONANO

## K1: tabela kryteriów końca (stan 60b66eab77)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 tabela.md: stan → web plik:linia → port przed/po → ZROBIONE/RÓŻNICA/BRAK W PORCIE | Odczyt runs/.../tabela.md: 7 wierszy stanów i 1 wiersz poza zakresem (bitwa polowa); każdy ma web plik:linia, port przed, port po, wynik. Sprawdzone web: `git show 07d2fbd72:gra/src/main.ts` linie 14733 (applyMapCanvasCursor) i 32272-32278 (handleBuildModeHover, hoverKey=null, applyMapCanvasCursor(CURSOR_MAP_DEFAULT)), `gra/src/ui/mapUnitCursor.ts` linia 52 (CURSOR_MAP_DEFAULT). Zgodne z tabelą. | Spełnione |
| K1.2 Test przez prawdziwy input.js lub pętlę okna, czerwieniejący po cofnięciu | map3dCursor.test.mjs 6/6 (stałe zgodne z web, setCursor na prawdziwym input.js). Mutacja siege-fix: test czerwony, po przywróceniu zielony (cmp identyczny). | Spełnione (pętla okna testowana atrapą send_cursor, natywnie NIE_ZMIERZONO) |
| K1.3 Istniejące testy nie usunięte ani nie osłabione | git diff e714cfb8..HEAD --numstat: 5 usuniętych linii, żadna to treść testu; asercja mod.rs rozszerzona, nie osłabiona. | Spełnione |
| K1.4 Bramki: node --test na wszystkich *.test.mjs | 103 pliki, 989 pass, 1 fail (perf-report-pl-en, fail także na bazie, zależny od daty) | Niespełnione ściśle (1 fail przed tematem); reszta zielona |
| K1.5 Bramki: cargo test --features gpu3d --lib | 451 passed, 0 failed, exit 0 | Spełnione |
| K1.6 Bramki: clippy z cechą i bez | exit 0 oba | Spełnione |
| K1.7 Bramki: cargo fmt --check, git diff --check | exit 0, exit 0 | Spełnione |
| K1.8 Bramki frontu: tsc, npm run check, harnessy i18n | tsc exit 0; harness:i18n PASS; typecheck:harness exit 0. Nie uruchomiono npm run check (brak w zakresie tej rundy FC) | Spełnione częściowo (npm run check NIE_ZMIERZONO) |
| K1.9 node tools/bramki-przed-push.mjs | Nie uruchomiono w tej rundzie FC | NIE_ZMIERZONO (do wykonania przez integratora) |
| K1.10 Kod po angielsku w nowych liniach (D5 / i18n) | check-new-code-en.mjs --base e714cfb8 --head HEAD: 0 trafień, exit 0 | Spełnione |
| K1.11 bridge_contract (tylko przy zmianie lib.rs) | lib.rs nie zmienione | Nie dotyczy |
| K1.12 Nowe pliki json w testdata z wpisem w rejestrze (D5-82) | Brak nowych plików *.json w diffie | Nie dotyczy |
| K1.13 Dopisek r2: mieczyk, domek, spinacz, ruch wpięte z mapUnitCursor.ts, akcja liczona w src-tauri | map_click.rs (MapCursor::Sword/EnterCity/Merge/Move) i testy z tabeli istnieją; stałe SVG/punkty zaczepienia testowane względem web | Spełnione |
| K1.14 Dopisek r2: nie budować akcji, tylko kursor | Diff nie dodaje akcji (atak, wejście do miasta) poza wyborem kursora | Spełnione |
| K1.15 Kursory bitwy polowej poza zakresem | Wg dispatchu, wiersz oznaczony POZA ZAKRESEM | Nie dotyczy |
| K1.16 Wynikiem rundy jest wdrożenie (kod w commicie, nie sam pomiar) | 60b66eab77 i poprzednie commity wnoszą zmianę kodu w runtime.rs, map_click.rs, input.js | Spełnione |

## Zarzuty

1. Zarzut 1 (cache kursora po krokach bitwy oblężenia i awarii, 9 wywołań engine.handle): NAPRAW.
Wynik weryfikacji: 7 z 9 wskazanych miejsc jest w kodzie testowym (`#[cfg(test)]`). Dwie ścieżki produkcyjne (SiegeLead::send i give_up, plus end_siege z end_failed_battle) zmieniały silnik bez reloadu. Są naprawione w 60b66: engine_touched w SiegeLead, czyszczenie cursor_at po siege.frame (runtime.rs:1600) i w end_failed_battle (runtime.rs:462). Test siege_window_tests::a_siege_command_of_the_window_drops_the_cursor_kept_for_a_hex jest czerwony bez poprawki. Audyt w tabela.md jest zgodny z kodem.
Uwaga niekrytyczna: czyszczenie w tick_frame następuje po siege.frame; jeśli hover jest liczony wcześniej w tej samej iteracji pętli, stary kursor może przetrwać jedną klatkę, bo następna klatka liczy go od nowa. Nie jest to defekt blokujący.

2. Zarzut 2 (nit, setCursor: document.body vs web canvas.style.cursor): ODDAL (bez zmiany kodu).
Potwierdzone: input.js ustawia document.body.style.cursor, web main.ts:14733 ustawia canvas.style.cursor. Wynik wizualny NIE_ZMIERZONO w prawdziwym oknie (wyłączone natywne uruchamianie). Zapisane w tabela.md jako NIE_ZMIERZONO. Brak zmiany wymaganej.

3. Zarzut 3 (proces: 22-operator-r4.md nie w commicie, 17 i 19 nieśledzone): ODDAL jako defekt kodu; decyzja o wersjonowaniu: DO DECYZJI CZŁOWIEKA / integratora, z rekomendacją.
Potwierdzone: w HEAD są w katalogu runs tylko 00-dispatch, 10, 14, 15, 16, 18, 20, 24 i tabela.md. Nie są wersjonowane: 17-final-control-r2, 19-evaluator-r3, 21-final-control-r3, 22-operator-r4, 23-evaluator-r4. Raportów katalogu nie czytałem (wymóg zadania), poza sprawdzeniem ich obecności w drzewie. Nie wpływa na bramki ani na kod. Rekomendacja: integrator decyduje, czy dołączyć raporty rund do zbioru wersjonowanego, zgodnie z kontraktem raportu (CLAUDE.md „Minimalny kontrakt raportu”).

## Werdykt

PASS-WITH-NOTES. Defekt z zarzutu 1 jest naprawiony i pokryty testem, którego mutacja jest czerwona. Uwagi przed integracją (nie blokują tematu): (a) tools/bramki-przed-push.mjs nie został uruchomiony w tej rundzie FC, integrator musi go uruchomić; (b) pełny node-suite ma 1 fail sprzed tematu (perf-report-pl-en, zależny od daty); wymaga osobnego zgłoszenia poza tym tematem; (c) wizualny kursor okna natywnego NIE_ZMIERZONO.

Ścieżki: tabela `/tmp/claude-0/s/463370339795/scratchpad/d2-11/dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/tabela.md`; logi FC `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231-fc-r4/`.
Sprzątanie: worktree tymczasowe i cargo target usunięte; worktree d2-11 pozostał na 60b66eab77.
