# FINAL CONTROL, runda 2: R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224
GOAL: Pusta plansza bitwy (bez oddziałów) z kamerą bitwy weba wygląda w porcie tak jak w webie, i pilnują tego stałe sceny web_compare. Runda 2: test strażnika listy high nie zakłada, że owner_colors kończy listę.
ZMIANY/COMMIT: oceniany 8215e071d5b9ea45c34a642537440d6bd7ab683f; Final Control nic nie zmienił i nie commitował.

## Stan i zakres

- `git merge-base HEAD e5fad4d3f` = e5fad4d3f; baza rundy 1 (6303c652a) jest przodkiem HEAD.
- `origin/rust-port-wip/civ3-claude-20261220` stoi już na f30e1aed9. Różnica względem e5fad4d3f to jeden plik (`dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`); `git merge-tree` z tym wip przechodzi bez konfliktu.
- `git diff --numstat e5fad4d3f HEAD`: poza `dyspozycje/` 18 plików: 17 z allowlisty rundy 1 (w tym `gpu/context.rs` jako plik gpu potrzebny do wygładzania) oraz `tools/check-web-compare-high.test.mjs` z allowlisty rundy 2. Brak `gra/`, `src-tauri/`, silnika, view-model i klienta. `compare.mjs` (progi) bez zmian.

## Zarzuty

Lista zarzutów jest pusta, więc nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Tabela kryteriów (K1)

Wszystkie pomiary własne, świeży worktree na 8215e071d. Dispatch rundy 2 zwalnia z ponownego pomiaru obrazu, zlecenie K1 wymaga pomiaru każdego kryterium, więc obraz też zmierzono.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Nowe sceny medium i high, rc 0, te same kafle | `run.sh` z `WEB_COMPARE_SCENES=all`: medium rc 0, high rc 0, po 61 scen w progach. Wyniki niżej. Strona porównuje 10 608 kafli generatora weba z civ-engine: 0 różnic. ROI strefy: zone-player, zone-line, zone-enemy w battle_siege | spełnione |
| 2. Kamera: co najmniej 6 punktów, do 0,1 px, kadr domyślny i przybliżony | „web camera” w logu: 8 punktów, maxDeltaPx start 0 i end 0 we wszystkich 4 scenach, w obu jakościach | spełnione |
| 3. ROI na każdy element i cień; negatywy czerwone w obu jakościach | 26 rodzajów elementów przez `WEB_COMPARE_DROP_LABEL`, każdy w medium i high: 52 z 52 rc 1, za każdym razem wypada też ROI, które obejmuje brakujący element. `palette` (3 sceny), `no-shadow` (3 sceny), `no-fog` (battle_field): rc 1 w obu jakościach. `no-fill`: obraz nie łapie (rc 0); z `WEB_COMPARE_BATTLE_DATA=1` rc 1 na porównaniu ustawień (światło #8, 8090c0 0.3). Dispatch dopuszcza to z opisem, opis jest w README, „Battle board” | spełnione |
| 4. Różnice naprawione w kodzie okna, te same ustawienia | `src-tauri/src/gpu3d/battle.rs:446` woła `render_battle_field_texture`; scena woła `render_battle_field`, które teraz tylko odczytuje wynik tej samej funkcji (`gpu/battle.rs`). Wygładzanie: `GpuContext::antialiased`; negatyw `aliased` w battle_field rc 1 w obu jakościach. Cegła muru dla okna wymaga pola w `BattleFortDto` (poza allowlistą), opisana w README | spełnione |
| 5. Kolejność rysowania i liczba obiektów | checkDrawOrder: wrong 0, webOnly 0, ambiguous 0 w 4 scenach. Obiekty web = port: 10 623 / 10 621 / 14 135 / 10 623, porównane wiersz po wierszu | spełnione |
| 6. 57 dotychczasowych scen bez zmian | klatki portu z osobnego worktree bazy e5fad4d3f, `cmp` z klatkami HEAD: 57 z 57 identyczne w medium i 57 z 57 w high. Bazą jest wip po scaleniu, bo tylko wobec niego różnica pochodzi z tematu | spełnione |
| R2-1. Usuwa owner_colors niezależnie od miejsca, nie trafia w komentarz, dokładnie jeden wiersz | mutacje pliku yml: stan obecny, koniec wiersza, zaraz po terrain: 21/21 zielone. Komentarz z owner_colors i zakomentowany wiersz SCENES: 21/21. Zero wierszy, dwa wiersze, `owner_colors_x`: test czerwony na asercji „exactly one list line” | spełnione, uwaga 1 |
| R2-2. Wykrywa zepsutego strażnika | strażnik bez zgłaszania brakującej sceny: test czerwony (5 niezdanych, w tym poprawiony); strażnik zawsze rc 0: czerwony (3 niezdane, w tym poprawiony). Cofnięte przez kopię, `git status` czysty | spełnione |
| R2-3. Testy node i strażnik | `node --test tools/*.test.mjs tools/**/*.test.mjs`: 483 zdane, 0 niezdanych; `node tools/check-web-compare-high.mjs`: rc 0, 61 scen w SCENES i 61 na liście high. Stary test na tym samym yml: 1 niezdany, więc poprawka była potrzebna | spełnione |
| R2-4. Zakres względem wip | `git diff --numstat e5fad4d3f HEAD`, jak wyżej; `git diff --check` rc 0 | spełnione |
| R2-5. fmt, clippy gpu, bramki | `cargo +1.100.1 fmt --check` rc 0; `clippy --all-targets --features gpu -- -D warnings` rc 0; `node tools/bramki-przed-push.mjs --base e5fad4d3f` rc 0, czerwonych 0, niesprawdzonych 0. Pierwszy przebieg dał rc 2 wyłącznie z braku actionlint i shellcheck w PATH; po dodaniu ich z `venv-al` rc 0 | spełnione |

Kryteria niemierzalne: brak.

Klatka MAE / BAD% / SSIM oraz ROI o najniższym SSIM:

| Scena | medium | najgorsze ROI | high | najgorsze ROI |
|---|---|---|---|---|
| battle_field | 0.40 / 0.00 / 0.9715 | tile-river 0.9135 | 0.18 / 0.00 / 0.9895 | frame 0.9535 |
| battle_desert | 0.47 / 0.01 / 0.9732 | shadow:rock 0.9752 | 0.21 / 0.01 / 0.9824 | grass 0.9772 |
| battle_siege | 0.79 / 0.03 / 0.9753 | grass 0.9332 | 0.32 / 0.02 / 0.9852 | shadow:tower 0.9578 |
| battle_field_near | 0.30 / 0.01 / 0.9901 | shadow:crown 0.9704 | 0.17 / 0.01 / 0.9913 | shadow:crown 0.9744 |

Liczby zgadzają się z README. Klatki high obu stron obejrzane obok siebie: ta sama plansza, rzeka, las, mur z bramą i wieżami, zabudowa, strefa i cienie; różnic nie widać.

## Uwagi (nie wymagają poprawki przed integracją)

1. `tools/check-web-compare-high.test.mjs:183`: wyrażenie wymaga innej sceny przed owner_colors. Gdyby owner_colors stało jako PIERWSZE na liście, test byłby czerwony mimo poprawnej listy (zmierzone: 20/21). Dispatch wymienia początek dopisków, środek i koniec, a te działają. Błąd byłby głośny, nie cichy, a listę zaczyna terrain. Przy okazji innej zmiany tego pliku można to usunąć.
2. checkDrawOrder podaje w battle_siege rustOnly 1778 (w desert i near po 1). Listy obiektów obu stron są identyczne, a strona nie traktuje rustOnly jako błędu. Prawdopodobna przyczyna to odrzucanie przez three.js obiektów poza kadrem; tego nie sprawdzano osobno.

3. Negatywów dna pod wodą (`tile-river`, `tile-ford`) nie powtórzono. README podaje, że obraz łapie je tylko w medium, a w high łapie je porównanie obiektów; kryterium 3 dopuszcza taki opis.

TESTY: poza tabelą: rust-port/renderer `cargo test` 854 zdane, 0 niezdanych; z `--features gpu --test-threads=1` 997 zdanych, 0 niezdanych, 0 komunikatów SKIPPED; clippy bez cech rc 0; `cargo +1.88 check --all-targets --features gpu` rc 0; src-tauri `--features gpu3d`: clippy --all-targets rc 0, test --lib 364 zdane, 0 niezdanych, 11 pominiętych (ignored); rust-port/client 293 zdane, 0 niezdanych. Nie uruchomiono: części tylko dla CI (Windows, e2e Tauri, `check-reference.sh`).
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora (z aktualnym wip f30e1aed9 bez konfliktu).
DEPLOY/PUSH: NIE WYKONANO

Porządek: oba worktree Final Control, `.target` i pliki robocze usunięte.
