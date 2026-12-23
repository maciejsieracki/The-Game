# DISPATCH R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223 (dział D1 RENDERER, poz. 21)
## WYZWALACZ
Przydział orkiestratora z 2026-12-23 po D1-1 MALE-OBIEKTY (FC PASS), które udowodniło, że animals/high nie przechodzi przez rasteryzer referencji.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
SSIM ROI animal@10,8 w high: web SwiftShader wobec Rust 0,8597; web SwiftShader wobec web llvmpipe bez Rust 0,8980; web llvmpipe wobec Rust 0,9522. Wartość 0,9998 z rejestru dotyczy eksperymentu z Rust odwróconym w Y, nie zwykłego Rust; nie traktuj jej jako celu. render-web.mjs ma już WEB_COMPARE_ANGLE (gl-egl = Mesa llvmpipe, domyślnie swiftshader).
## NAJPIERW
Stan PRZED: wszystkie sceny high z referencją SwiftShader (MAE/SSIM klatki i ROI, wynik). Ten sam Rust wobec weba na llvmpipe dla wszystkich scen high.
## GOAL
Referencja web_compare w high jest renderowana na llvmpipe zamiast SwiftShadera, a scena animals wraca na listę high, bez zmiany progów i kodu renderera.
## KRYTERIA KOŃCA
1. Tabela PRZED/PO dla wszystkich scen high: MAE/SSIM klatki i ROI. Każda scena z dzisiejszej listy high nadal przechodzi; animals/high przechodzi i jest na liście.
2. Pogorszenie jakiejkolwiek sceny lub ROI jest wymienione z liczbami i przyczyną. Scena, która przestaje przechodzić = DECISION_REQUIRED albo BLOCK; nie usuwaj jej z listy i nie zmieniaj progów.
3. Test potwierdza, że referencja high faktycznie powstała na llvmpipe z MSAA 4x (odczyt WebGL renderer i liczby próbek zapisany w wyniku), a brak tego sterownika kończy się czerwonym błędem, nigdy cichym powrotem do SwiftShadera.
4. Medium nadal używa SwiftShadera i ma wyniki bez zmian.
5. Negatywy (metals, animals, camps, hills i pozostałe istniejące) czerwienieją w high na nowej referencji, każdy z podanym marginesem.
6. Kroki CI instalują to, czego wymaga Chromium na llvmpipe (EGL/Mesa), sprawdzone lokalnie; uruchomienia na GitHub nie było = napisz to wprost.
7. README web_compare i komentarze rust-renderer.yml opisują nową referencję i zgadzają się z pomiarem.
8. (dopisek orkiestratora, 2026-12-23, kandydat z D1-1) Zaktualizowane są też starsze pomiary tła nieaktualne po DEKOR-PARYTET: tabele w README web_compare z 2026-12-22 oraz komentarz o cities/units w rust-renderer.yml. Każda wartość pochodzi z własnego pomiaru na tej bazie, dla medium i high.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Rust też rysuje na lavapipe (Mesa), więc wspólny rasteryzer może ukryć różnicę. Pokaż negatywami, że bramka nadal wykrywa brak obiektów, i nie nazywaj zgodności na llvmpipe dowodem zgodności na fizycznym GPU.
## ALLOWLISTA
rust-port/renderer/tools/web_compare/**, rust-port/renderer/tests/gpu_web_compare.rs, .github/workflows/rust-renderer.yml, dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223/.
Bez zmian: rust-port/renderer/src/** (zajęte przez równoległe tematy), progi, src-tauri, engine, gra/.
## IZOLACJA
Jeden worktree tematu, baza dd75ebd3835e0d522ee8171cf80823ecc9e433c2 (gałąź -fc tematu MALE-OBIEKTY). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
run.sh all medium i high, negatywy; cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; actionlint; git diff --check. Komendy jak w rust-renderer.yml.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa lub zmiana progu = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają dwa inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-referencja, nie zmieniaj cudzych katalogów ani procesów. Pin weba 07d2fbd72f758705f8e1d59cc4968027ffbafe75 jest w repo. Duże katalogi (target, node_modules, klatki) usuń po użyciu.

## DOPISEK RUNDY 2 (po przebazowaniu, 2026-12-23)
Runda 1: Final Control PASS-WITH-NOTES na 2992af184 (baza dd75ebd38). Przebazowano bez konfliktów na wip d4580e9be0a110181d8323cea281fae2b0959965; to jest teraz baza do oceny diffu. Na wip doszły sceny web_compare innych tematów (cuda, units_era i ewentualne kolejne: pełną listę daje run.sh --list-scenes) oraz zmiana cache sfery w renderer/src/gpu.
Kryteria 1-8 obowiązują dla WSZYSTKICH scen z aktualnej listy: nowe sceny mierzone są w high na llvmpipe (PRZED na SwiftShaderze i PO), dopisane na końcu listy high CI, jeśli przechodzą, a README, liczby scen w komentarzach i nazwach kroków oraz opisy referencji w sekcjach dodanych przez inne tematy są zgodne z nowym pomiarem.
