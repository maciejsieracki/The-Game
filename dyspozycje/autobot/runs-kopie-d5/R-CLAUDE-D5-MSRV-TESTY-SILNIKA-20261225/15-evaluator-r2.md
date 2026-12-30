STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-TESTY-SILNIKA-20261225
GOAL: Wszystkie testy silnika kompiluja sie na wspolnym MSRV 1.88 i pilnuje tego CI.
ZMIANY/COMMIT: Oceniany commit c0bb2f5f6bb9ab3958c446165fc14ad55b7d7823 (claude-wip/d5-msrv-testy, obrona R2), baza 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe.
  Diff wzgledem bazy: 7 plikow, wszystkie w allowliscie tematu:
  - .github/workflows/msrv.yml (job engine: `cargo check --locked --all-targets` zamiast kroku bridge_contract, linia 104; src-tauri: linie 154 i 161; libs: linia 188; komentarze)
  - tools/bramki-przed-push.map.json (tylkoCI dla msrv.yml, 1 linia)
  - rust-port/engine/tests/p6_forced_war_g2.rs (+6/-1: zmienna pf_gate_open dla domkniecia; liczba #[test] 3 przed i po; zadna asercja nie zmieniona)
  - katalog runu: 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md
  Poza allowlista: brak. Nie zmieniono src/ zadnego crate'a, tests/suites/, Cargo.toml/Cargo.lock, tools/*.test.mjs, gra/, WERSJE.md.
  git diff --check 0af8922ab..c0bb2f5: EXIT 0.
  Zmiana R1->R2 (a81639ea2 -> c0bb2f5): tylko komentarz w msrv.yml i dokumenty runu; kod bez zmian.
TESTY (swiezy worktree --detach na c0bb2f5, prywatny CARGO_TARGET_DIR poza repo, CARGO_INCREMENTAL=0; po bramkach katalogi target usuniete, worktree usuniety):
  M1, rustc 1.88.0, `cargo check --locked --all-targets` (engine z --keep-going):
  | cel | bledy | wynik |
  | civ-engine, commit | 0 | EXIT 0, 0 warningow, 57 s real |
  | civ-engine, baza (p6 przywrocony z 0af8922ab) | 1 | error[E0716] tests/p6_forced_war_g2.rs:151:40 (cel suite_g05), EXIT 101 |
  | civ-client | 0 | EXIT 0, 49 s real (cache czesciowo zimny) |
  | civ-view-model | 0 | EXIT 0, 5 s real |
  | civ-i18n | 0 | EXIT 0, 2 s real |
  | rust-port/renderer/tools/web_compare/engine_inputs (macierz libs) | 0 | EXIT 0, 35 s real |
  | src-tauri, domyslne cechy (po npm ci && npm run build w src-tauri/frontend-v2 wlasnego worktree) | 0 | EXIT 0, 1 min 10 s real |
  | src-tauri, --features gpu3d | 0 | EXIT 0, 26 s real |
  Dla client, view-model, i18n, engine_inputs i src-tauri diff nie dotyka ich zrodel, wiec wynik bazowy jest rownoznaczny z wynikiem na commicie. Bledy w kazdym celu: 0 (grep `^error` w logach).
  M2, `cargo +1.100.1 test --locked --test suite_g05 p6_forced_war_g2` na commicie: EXIT 0, test result ok, 3 passed, 0 failed.
  M5 (mutacja przez zapis kopii pliku, nie git checkout):
  - baza p6_forced_war_g2.rs pod komenda z msrv.yml na 1.88 (`cargo check --locked --all-targets`): EXIT 101, E0716 p6_forced_war_g2.rs:151:40, czerwono;
  - ta sama baza na 1.100.1 (`cargo test --locked --test suite_g05 p6_forced_war_g2`): EXIT 0, 3 passed, zielono.
  Po mutacji plik przywrocony z kopii; cmp wzgledem HEAD identyczny. Krok CI lapie te klase bledu.
  M3: komendy w msrv.yml zgodne z M1 (engine, src-tauri default i gpu3d, libs). Krok bridge_contract usuniety, a nowy krok (`--all-targets`) obejmuje cel bridge_contract. Limity czasu 20/30/20 min bez zmian. Porownania kosztu starego i nowego kroku nie powtorzylem na cieplym cache (moj przebieg silnika byl na swiezym katalogu target, wiec nie jest porownywalny). Liczby Operatora i Obrony (ok. 27 s stary krok, ok. 55 s nowy; 81 s pod obciazeniem) sa spojne z moim 57 s. Zapas do limitu 20 min jest duzy.
  M4: `node --test tools/bramki-przed-push.test.mjs` 58/58 pass; `node --test tools/msrv-spojnosc.test.mjs` 24/24 pass; `node tools/msrv-spojnosc.mjs` OK (8 crates, 12 workflow files, 20 pins). Wzorzec rozbieznosci "cargo check --locked" w mapie nadal pasuje jako podciag; tylkoCI zaktualizowane.
  M6: `actionlint .github/workflows/*.yml` EXIT 0; `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 294 pass, 0 fail; `node tools/rust-testy-po-lint.mjs` violations=0 (jobs=28, test-steps-after-lint=11); `node tools/cargo-locked-check.mjs` naruszen=0; `node tools/i18n/check-new-code-en.mjs --mode error --base 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe --own-branch claude-wip/d5-msrv-testy` 0 hit, EXIT 0; `cargo +1.100.1 fmt --check` (engine) EXIT 0; `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (engine) EXIT 0; `git diff --check` base..HEAD EXIT 0.
  Zarzuty z R1 (11-evaluator-r1.md) sprawdzone: pkt 2 (akapit Timeouts) zamkniety; pkt 3 (literowka w ID bazy w nocie operatora) poprawiony; pkt 4 (tabela M1, raport objety commitem) zamkniety; pkt 1 (nazwa joba) otwarty, patrz finding 1.
BLOKADY: brak blokad technicznych. W trakcie bramek jedno polaczenie przez proxy agenta do productionresultssa32.blob.core.windows.net zwrocilo 403. Nie wplynelo na wyniki: wszystkie zadane polecenia zakonczyly sie EXIT 0 z komunikatem Finished.
UWAGI (nieblokujace, defenseNeeded=false):
  1. msrv.yml:74 nazwa joba "civ-engine on MSRV 1.88 (library and bridge contract target)" nie opisuje juz zakresu: job uruchamia wszystkie cele (krok msrv.yml:102-104). Decyzja wlasciciela: zmiana nazwy wymaga rownoczesnej zmiany wymaganego status checka w ustawieniach GitHub (poza repo). Operator slusznie nie zmienil nazwy samodzielnie.
  2. msrv.yml:41-42 zdanie "Every job below installs exactly that toolchain and runs ..." nie pasuje do job declaration-guard (nie instaluje Rust, uruchamia node). Zdanie bylo takie juz w bazie; D5 je przepisal, ale nie doprecyzowal. Opcjonalnie: "Every Rust job below ...".
  3. Stopka commitow: 10-operator-r1.md i 12-obrona-r1.md twierdza, ze dispatch wymaga dosłownej linii `Co-Authored-By: Claude <noreply@anthropic.com>`. Plik 00-dispatch.md w galezi tematu takiej linii nie zawiera. Nie wplywa na kod; do sprostowania przez orkiestratora.
RUNDY: 2/5
NASTEPNY KROK: Final Control R2 na c0bb2f5f6bb9ab3958c446165fc14ad55b7d7823 (ta sama galaz i ID tematu), potem integracja orkiestratora. Decyzja o nazwie joba (uwaga 1) po stronie wlasciciela lub Final Control. Brak push, PR, merge i deployu w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO
