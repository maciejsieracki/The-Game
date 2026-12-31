STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231
GOAL: Ustalić, od którego commita scena map_flat przekracza próg w CI „Web vs Rust screenshot comparison” i dlaczego; raport dla D1.
ZMIANY/COMMIT: Katalog runu: `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231/` (WNIOSEK.md, 10-operator-r1.md). Zero zmian kodu, progów i `gra/`. Commit w worktree tematu (gałąź claude-wip/d5-map-flat), SHA podany w odpowiedzi orkiestratora. Wersja poprawiona w obronie R1 (zob. 12-obrona-r1.md).
TESTY: K4: `git diff --check` (zob. sekcja „Bramki”). Pomiar PRZED: nie dotyczy (brak zmian kodu). Pomiar PO: liczby z logów CI pobrane przez `gh run view --log --job` (dla 55 ostatnich zakończonych przebiegów `rust-renderer.yml` oraz 200 przebiegów do ustalenia zakresu). Lokalne odtworzenie NIE wykonano (patrz BLOKADY). Zakres liczb potwierdzonych w obronie: zob. K1, sekcja „Weryfikacja liczb”.
BLOKADY: (1) Lokalne odtworzenie sceny nie zostało wykonane: pełna ścieżka wymaga buildu bundla web (`build-web.sh`), `cargo test` z feature gpu oraz Chrome + lavapipe, co w tej rundzie przekracza budżet czasu i dysku wspólnego; dowód pochodzi z logów CI. (2) Mechanizm („dlaczego”) nie jest potwierdzony. Winny commit w zakresie e1ca975238..76a9f610dd jest NIEUSTALONY; poniżej podano hipotezę, nie dowód.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje liczby z logów (`/tmp/claude-0/s/978716030049/scratchpad/d5logs/`, tabela `table.txt`, `all200.txt`). Jeśli D1 chce mechanizmu, runda 2: lokalne odtworzenie `WEB_COMPARE_SCENES=map_flat` w `tools/web_compare/run.sh` (quality medium) na commitach z zakresu e1ca975238..76a9f610dd (najpierw 2fd3147c23 i jego rodzic 2b52f8e7e5), z dowodem różnicy web/Rust w ROI zloze_sol@16,7#1.
DEPLOY/PUSH: NIE WYKONANO

## K1. Tabela przebiegów (skrót; pełna tabela w scratchpad d5logs/table.txt)

Wynik sceny `map_flat` (krok medium, referencja SwiftShader), próg SSIM ROI >= 0.9.

| Run | Gałąź | Commit | Data (UTC) | Wynik map_flat medium | Najgorszy ROI (SSIM) |
|---|---|---|---|---|---|
| 52797489958 | claude-d3-kontakty-dyplomatyczne-fc | da92c6d1d5 | 2026-12-30 17:00:11 | scena nieobecna na liście (zielony) | - |
| 52797676411 | claude-d1-scena-zloza-ulepszenia-fc | 76a9f610dd | 2026-12-30 17:01:06 | FAIL (ROI x1) | zloze_sol@16,7#1 (0.8906) |
| 52810260896 | civ3-claude-20261220 (wip) | fa4c965b59 | 2026-12-30 18:11:50 | FAIL | zloze_sol@16,7#1 (0.8906) |
| 52812797354 | claude-d1-scena-bitwa-jednostki-fc | b8fcac2afb | 2026-12-30 18:26:15 | FAIL | zloze_sol@16,7#1 (0.8906) |
| 52863553585 | civ3-claude-20261220 (wip) | 62a2ddbdfd | 2026-12-30 23:38:09 | FAIL | zloze_sol@16,7#1 (0.8906) |
| 52876307122 | claude-d5-fixtures-fc | 641d0eda3d | 2026-12-31 01:09:30 | FAIL | zloze_sol@16,7#1 (0.8906) |

Ostatni zielony przebieg na wip civ3: 52791791103, 2026-12-30 16:28:17, e1ca975238 (scena nieobecna, wynik zielony; `gh run view 52791791103`: conclusion=success, headSha=e1ca9752384f).

Obserwacje z logów:
- Krok medium, scena map_flat, run 52797676411: `ROI zloze_sol@16,7#1 [367,185 20x22] MAE=0.31 RMSE=5.05 BAD%=0.45 SSIM=0.8906 (px=440) → FAIL`. Frame PASS, reference PASS, całość ROI FAIL.
- Ten sam ROI w kroku high tego samego przebiegu: `MAE=0.83 SSIM=0.9508 → PASS`.
- W 21 logach z map_flat (wszystkie czerwone, potwierdzone przez Evaluatora) najgorszy ROI to `zloze_sol@16,7#1` z SSIM 0.8906.
- Zielone przebiegi NIE mają logów z map_flat w d5logs. Stwierdzenie „zielony nie ma sceny na liście” opiera się wyłącznie na listach kroków, nie na logach.

Pierwszy czerwony: 52797676411 (2026-12-30 17:01:06 UTC, 76a9f610dd). Wśród 200 ostatnich przebiegów `rust-renderer.yml` jest 25 przebiegów, których commit ma w historii 2fd3147c23 (sprawdzone `git merge-base --is-ancestor`); 21 z nich jest czerwonych (failure), 4 bez konkluzji (w toku). Jeden przebieg z commitem 28ffc39402… nie ma tego commita w lokalnym repo i nie został oceniony. Najstarszy z 25 to 52797676411.

### Weryfikacja liczb (obrona R1)

- `gh run list --workflow rust-renderer.yml --limit 200`: 200 przebiegów; 154 success, 33 failure, 8 cancelled, 5 bez konkluzji (w toku).
- Zarzut 3 (Evaluator): liczby „200 przebiegów” i „55 ostatnich zakończonych” nie zostały odtworzone w całości. W obronie potwierdzono tylko zestawienia list (200 przebiegów, zakresy commitów z K2) oraz 21 czerwonych przebiegów z 2fd w historii. Logów dla 55 ostatnich zakończonych nie pobrano ponownie; stwierdzenie „każdy zielony nie ma sceny” pozostaje oparte na listach kroków.

## K2. Zakres commitów, wskazanie commita i zakres plików

Linia D1 (`claude-d1-scena-zloza-ulepszenia-fc`):
- **2fd3147c23** („R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224: sceny złóż i ulepszeń, runda 1”, 2026-12-25 00:23 UTC) jest **commitem wprowadzającym scenę** (pierwszy commit z kodem sceny map_flat). NIE jest dowiedzionym winnym czerwieni: na 2fd nie ma przebiegu CI, a korelacja „scena istnieje od 2fd” jest tautologią, nie dowodem przyczyny.
- **76a9f610dd** („D1: scalenie wip (z D1-26) do D1-43+44+45”) jest **pierwszym czerwonym przebiegiem CI** (52797676411). Jego drzewo renderera jest identyczne z drzewem rodzica D1 cbc194b783 (zero zmian w `rust-port/` względem cbc194b783). Względem tego rodzica zmienia 41 plików poza rendererem, m.in. `.github/workflows/rust-renderer.yml` (−9 linii: usunięte kroki „Web pin of build-web.sh is the listed pin” i „Guard tests”).
- 2fd3147c23 jest przodkiem cbc194b783 i 76a9f610dd. Nie jest przodkiem 01589f573b (wip) ani e1ca975238.

Zakres czysty e1ca975238..76a9f610dd (ostatni zielony przebieg ze sceną nieobecną → pierwszy czerwony):
- 11 commitów (wliczając scalenia). Jedyny przebieg CI w tym zakresie: 52797676411 na 76a9f610dd (failure). Pozostałe 10 commitów nie ma przebiegu.
- 13 zmienionych plików (+1191/−44 łącznie; 5 plików runu D1 i `ZADANIA-DZIALOW.md` nie są związane ze sceną), w tym 7 związanych ze sceną. Liczby rozdzielone: 6 plików renderera +765/−35 (`gpu_web_compare.rs` +65/−14, `catalog.rs` +472/−0, `models.rs` +8/−8, `README.md` +195/−9, `entry.ts` +20/−3, `run.sh` +5/−1) oraz workflow `rust-renderer.yml` +7/−3; razem 7 plików +772/−38. Lista: `.github/workflows/rust-renderer.yml`, `rust-port/renderer/tests/gpu_web_compare.rs`, `tests/gpu_web_compare/catalog.rs`, `tests/gpu_web_compare/models.rs`, `tools/web_compare/README.md`, `tools/web_compare/entry.ts`, `tools/web_compare/run.sh`.
- Winny commit w tym zakresie jest NIEUSTALONY: brak CI na 10 z 11 commitów i brak lokalnego odtworzenia.

Zakres szerszy 2fd3147c23..76a9f610dd (rozszerzony, bez wykluczenia gałęzi wip):
- 618 commitów (wliczając scalenia). Zawiera gałąź wip ze znanymi zielonymi przebiegami (np. e1ca975238), więc sam zakres nie wskazuje winnego.
- 757 plików łącznie; 38 w `rust-port/renderer` (+2684/−557). W tym `tests/gpu_web_compare/battle.rs` (+716) i `tools/web_compare/build-web.sh` (21 linii) pochodzą z commitów linii D1 (m.in. af41d91407, d8083bfd0f), a NIE z samego 76a9f610dd.

Commity linii D1 bez przebiegu CI w 200 ostatnich przebiegach: 2fd3147c23, bac198b6bf, a9a02cdab5, df08a153c3, 8ba21a0e18, cbc194b783 (zob. ancestry-path 2fd→76a9; wszystkie 0 przebiegów).

Zawartość 2fd3147c23 (7 plików): workflow (+/−10; w kroku HIGH dopisano cztery sceny i ich komentarz), `gpu_web_compare.rs` (+79), `catalog.rs` (+401: map_flat, map_flattened, map_hills, map_mountains, 62 obiekty z ROI), `models.rs` (+16/−), `tools/web_compare/README.md` (+148), `entry.ts` (+23: web-side `syncImprovementDecorForHex`), `run.sh` (+6).

Uwaga o kroku medium: w 76a9f610dd krok medium ma `WEB_COMPARE_SCENES: all` (`.github/workflows/rust-renderer.yml`, linia 249), więc sceny z `catalog.rs` trafiają do medium automatycznie. Sam 2fd zmienia listę scen kroku HIGH, nie medium.

Wip (`civ3-claude-20261220`):
- Zakres e1ca975238..fa4c965b59: 29 commitów (23 nie-merge). Zawiera integrację **92b272394a** („Integracja D1-43+44+45 sceny zloz, ulepszen i wzgorz (76a9f610d)”, rodzice fc3ddfba4 i 76a9f610dd) bez przebiegu CI.
- Przebiegi w tym zakresie: 76a9f610dd (failure, 52797676411) i fa4c965b59 (failure, 52810260896). Brak przebiegu na 92b272394a.
- Poprawka opisu: fa4c965b59 jest scaleniem 92b272394a z a1240685cc (wip), a NIE „merge origin/… na gałęzi D1”. Scena wchodzi na wip przez 76a9f610dd zaimportowane w 92b272394a.

Deklaracja commita 2fd3147c23 („brak każdego z nich czerwieni bramkę w medium i high”): to deklaracja autora. Na 2fd3147c23 nie ma przebiegu CI, więc nie jest zweryfikowana ani dla medium, ani dla high. Komentarz w workflow `@2fd3147c23` (linie 278–280) podaje wynik tylko dla high (worst ROI 0.9149 zloze_zelazo@15,7). Dla medium pierwszy przebieg z czerwienią to 76a9f610dd. Nie traktować deklaracji jako dowodu.

## K3. Stan na aktualnym wip i wniosek dla D1

- (Stan z pomiaru R1; aktualny stan wip: WNIOSEK.md, pkt K3.) origin/rust-port-wip/civ3-claude-20261220 wskazywał wtedy 6910d8b446; zawiera 2fd3147c23 (potwierdzone przez Evaluatora). Ostatni przebieg tej gałęzi w API to 62a2ddbdfd (2026-12-30 23:38, FAIL). Dla 6910d8b446 API nie zwróciło przebiegu.
- Hipoteza mechanizmu (NIEPOTWIERDZONA): różnica dotyczy ROI złoża soli na hexie 16,7 (20x22 px, 440 px). Zmiana web-side w entry.ts (`syncImprovementDecorForHex`) i nowe obiekty sceny mogą zmieniać referencję medium (SwiftShader) inaczej niż high (llvmpipe, MSAA). Różnica między medium (0.8906) a high (0.9508) na tym samym ROI jest zgodna z tą hipotezą, ale nie dowodzi jej.
- Reguła anty-samooszukiwania: zbieżność w czasie i ancestry nie są dowodem przyczyny. Dowodem przyczyny byłoby lokalne odtworzenie: zmiana wyniku przy cofnięciu tylko zmian z zakresu e1ca975238..76a9f610dd (np. wyłączenie wpisu map_flat z listy lub revert entry.ts w odtworzeniu) albo porównanie referencji medium i high dla hexa 16,7.

Propozycja dla D1 (bez zmian w kodzie w tej rundzie):
1. Nie traktować map_flat jako regresji renderera w ogólności; problem jest zlokalizowany w scenie wprowadzonej przez 2fd3147c23 i ROI zloze_sol@16,7#1 w kroku medium. Winny commit w zakresie e1ca975238..76a9f610dd jest nieustalony.
2. Rozstrzygnąć, czy próg/ROI medium dla tej sceny ma być poprawiony (wymaga decyzji właściciela i nowej rundy z dowodem), czy scena ma wejść do listy high-only (wymaga decyzji, bo workflow mówi o medium i high).
3. Runda 2 (jeśli zlecone): lokalne odtworzenie na 2fd3147c23 (i jego rodzicu 2b52f8e7e5) z dowodem różnicy web/Rust w ROI.

## K4. Zakres i bramki

- Allowlista: wyłącznie katalog runu. Brak zmian w `gra/`, kodzie, progach i workflow.
- Worktree tematu nie został usunięty. Cargo nie uruchamiano, więc `CARGO_TARGET_DIR` nie powstał i nic nie wymaga usunięcia.
- Brak merge, push, PR i deployu.

## Bramki

- `git diff --check 45642ad8c9 a3f20bc84e` → rc=0, bez wyjścia (potwierdzone również przez Evaluatora).
- `git diff --check` i `git diff --check --cached` na plikach runu po obronie R1 → zob. wynik w 12-obrona-r1.md (sekcja „Bramki”).
