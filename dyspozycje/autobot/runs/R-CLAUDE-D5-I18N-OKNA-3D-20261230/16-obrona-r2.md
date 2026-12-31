STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-OKNA-3D-20261230
GOAL: Tytuły okien 3D i atrybut języka strony zgodne z językiem gry (PL i EN), także po zmianie języka w trakcie gry. Runda 2: tytuł okna 3D bez wybranego języka idzie za językiem systemu (wariant A, decyzja orkiestratora z DOPISKU 2026-12-31, RUNDA 2).
ZMIANY/COMMIT: Obrona runda 2 nie zmienia kodu produktu. Baza kodu: a777633be07f70f8652144817136948e72f3c130 (kod w c2491a2e2a). Jedyna zmiana tej rundy: nowy plik dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-OKNA-3D-20261230/16-obrona-r2.md (commit raportu obrony, SHA w polu commit wyniku StructuredOutput). Plik 15-evaluator-r2.md jest nieśledzony w worktree i NIE został dodany do commita. Brak zmian w gra/, Cargo.toml, Cargo.lock.
TESTY (Obrona):
- Nowe wykonanie: node --test tests/bridge_contract.cjs (korzeń worktree, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0): tests 1, pass 1, fail 0, rc=0, czas 872 s. Log: /tmp/claude-0/s/978716030049/scratchpad/bridge-r2.log. Wpis settings::set_system_language zgodny z listami kontraktu.
- Prywatny katalog .target usunięty po bramce (dysk 17 GB wolnego).
- NIE SPRAWDZONO w tej obronie: cargo test gpu3d:: (testy z adapterem; brak adaptera w tym środowisku, a bramka kompilacji była już wykonana w tej sesji przez bridge). Testy bez adaptera z rundy 2 (cargo test --locked --features gpu3d --lib settings:: 15/15 i frontend node --test 61/61 wg oceny Evaluatora) nie były powtarzane przeze mnie.
- Ponownie nie uruchamiano: natywnej aplikacji Tauri (zakaz dispatchu).
BLOKADY: brak blokad bramek. Otwarte decyzje: zarzut 1 (allowlista main.ts) oraz zarzut 2 (data-civ-lang przy zmianie w trakcie gry) — patrz odpowiedzi.
RUNDY: 2/10
NASTĘPNY KROK: Ponowna ocena Evaluatorem (runda 3) z odpowiedziami poniżej; decyzja orkiestratora w zarzucie 1; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 2, plik 15-evaluator-r2.md):

1. DO DECYZJI CZŁOWIEKA — allowlista main.ts. Wywołanie reportSystemLanguage(tauriTransport, getLanguage()) jest w src-tauri/frontend-v2/src/main.ts:147, import w main.ts:43. Jedyny wywołujący nowej komendy: src-tauri/frontend-v2/src/controller/languageSetting.ts:16 (SYSTEM_COMMAND = 'set_system_language'), a bez tego wywołania komenda nie przekazuje języka systemu przy starcie, więc wiring jest konieczny dla wariantu A. Dopisek rundy 2 wymienia tylko lib.rs i kontrakt komend; main.ts nie jest tam wprost wymieniony. Czy ten plik mieści się w „komendzie przekazującej język z frontendu przy starcie”, rozstrzyga orkiestrator przy integracji. Kodu nie zmieniano.

2. DO DECYZJI CZŁOWIEKA — data-civ-lang po zmianie języka w trakcie gry. Fakt potwierdzony: set_document_lang_script (src-tauri/src/settings.rs:139-142) ustawia tylko document.documentElement.lang. Atrybut data-civ-lang ustawia wyłącznie document_lang_init_script (settings.rs:154-157), czyli skrypt startowy okna. Jedyny czytelnik data-civ-lang to skrypt inline w src-tauri/frontend-v2/public/map3d/index.html:18 i działa tylko przy ładowaniu strony. W gpu3d nie ma przeładowania okna poza kodem testowym (grep reload/navigate/load_url w src-tauri/src/gpu3d/*.rs: tylko testy e2e), więc atrybut nie wpływa na wynik. Czy ma odzwierciedlać wybór po zmianie w trakcie gry, to intencja właściciela; wytwór tego nie rozstrzyga. Kodu nie zmieniano. Uwaga: w razie przyszłego przeładowania okna init script (zbudowany przy tworzeniu okna) i tak ustawiłby język z chwili utworzenia; to dotyczy też lang, nie tylko data-civ-lang.

3. ODRZUCAM — literał „Civ The Game - panele bitwy” w testach nie jest naruszeniem reguły. Literały w src-tauri/src/settings.rs:385 i :427 są oczekiwanymi wartościami testów PL (window_title_for(..., Some("pl"), ...)). Wynik tools/i18n/check-new-code-en.mjs --base 62a2ddbdfd1ae9d53909383af6607dfab17ebea6 wg oceny Evaluatora: 0 trafień blokujących, 2 ostrzeżenia nieblokujące. Zgodnie z regułą r1 (ostrzeżenie KOD-EN nie blokuje) kod pozostaje bez zmian.

4. ODRZUCAM — zakres. Tytuł src-tauri/frontend-v2/index.html:31 („The Game — 4X”) jest tytułem okna głównego, nie okna 3D; jest to poza wyzwalaczem D5-89 (okna 3D: gpu3d/mod.rs, panel_window.rs, public/map3d/index.html, panele bitwy). src-tauri/frontend/index.html to stary frontend, poza zakresem. Brak zmiany.

5. PRZYJMUJĘ — stan faktyczny, bez zmiany kodu. Tytuły PL „Civ The Game - mapa 3D” i „Civ The Game - panele bitwy” nie występują w gra/ w pinie 07d2fbd72: git grep -n "Civ The Game - mapa\|Civ The Game - 3D\|panele bitwy\|battle panels" 07d2fbd72 -- gra zwrócił pusty wynik. Są tłumaczeniem portu, zapisanym w locales/pl/common.ftl i locales/en/common.ftl; raport r1 i r2 opisują to poprawnie.

6. PRZYJMUJĘ — zarzut dotyczył niewykonanej bramki. node --test tests/bridge_contract.cjs wykonano w tej obronie: pass 1, fail 0 (szczegóły w TESTY). Nie wykonano cargo test gpu3d:: (testy z adapterem), z powodu braku adaptera w środowisku; zgłaszam to jako NIE SPRAWDZONO zgodnie z dispatchem. Nie uruchamiano natywnej aplikacji Tauri (zakaz dispatchu), więc K3 pozostaje oparte na kodzie i testach.

PODSUMOWANIE: Brak zmian kodu w tej rundzie. Zarzuty 1 i 2 zostają jako decyzje orkiestratora/właściciela, zarzuty 3–6 zamknięte z dowodem. Wszystkie punkty K1–K5 opisane w ocenie Evaluatora pozostają bez zmian w kodzie.
