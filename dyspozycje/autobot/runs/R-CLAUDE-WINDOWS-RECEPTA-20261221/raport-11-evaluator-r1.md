STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-WINDOWS-RECEPTA-20261221
GOAL: recepta Windows (CIV4) zgodna z bieżącym drzewem, lista kontrolna Q25
ZMIANY/COMMIT: oceniany 6131555f9; diff vs 2b5aa132b = 1 plik (dyspozycje/rust-port/RECEPTA-WINDOWS.md, +110) = allowlista; autor Claude <noreply@anthropic.com>; stopka Claude-Session OK; git diff --check czysto
TESTY: statyczne, własny worktree: workflow tauri-windows.yml:21-72, tauri.conf.json, Cargo.toml (5,13,15-21), rust-version 1.87 (client), package-lock engines, vite 5.4.21/ts 5.9.3, Cargo.lock tauri 2.11.5 (3297) i webview2-com (3341,4250), main.ts (117,222,229-232,254,288), bridgeTypes.ts:95-98, bridge.rs:74/1311, mapy 168x120/240x168 z raportu MAPGEN, etykiety web generator.ts:789-796 - zgodne. found_first_city/save w UI = 0 trafien (potwierdzone).
USTERKI (zakres tematu):
 1. RECEPTA-WINDOWS.md:72 - "tools/native-harness/README.md" nie istnieje pod tą ścieżką; plik jest w src-tauri/frontend-v2/tools/native-harness/README.md (naruszenie kryterium "odnośnik plik:linia w drzewie").
 2. RECEPTA-WINDOWS.md:93 - "zadanie Q48 ... w planie": Q25/Q48 są numerami zadań sesji, nie ma ich w drzewie (git grep w dyspozycje: brak) - niezweryfikowalne odwołanie; zamienić na odnośnik do istniejącego tematu (np. R-CLAUDE-SESJA-AI-B w runs) albo jawne "numer zadania sesji, brak pliku".
 3. Dispatch wskazywał materiały z handoff/tauri-claude-2026-12-20; operator napisał "plik z handoff nieobecny w drzewie" i nie otworzył CIV4-HANDOFF.zip (origin/handoff/tauri-claude-2026-12-20). Zawiera windows/civ4-r1-windows-exact-entry.md i HANDOFF-CIV4.md: kryterium natywnej mapy = rzeczywiste okno WebView2 (nie osobno otwarty Edge), DTO CreateSession to nie mapa. Recepta powinna to uwzględnić (jedno zdanie w kroku 3/4 + Historia) i wskazać, że stara recepta była statyczna i z baza 49078c976.
 4. (drobne) Dopisek "Stan drzewa: commit bazowy 2f24af592" a baza dispatchu to 2b5aa132b - dopisać lub uzgodnić.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (poprawki 1-4), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
