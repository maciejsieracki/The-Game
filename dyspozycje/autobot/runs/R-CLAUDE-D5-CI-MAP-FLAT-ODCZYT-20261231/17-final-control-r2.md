# 17 — FINAL CONTROL r2 — R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231
GOAL: Ocena rundy 2 (stan 169945dfc4) wg kryteriów K1–K4 z dispatchu oraz zarzutów 1–6 Evaluatora r2. Cel właściwy tematu (commit, który przekracza próg) NIE został osiągnięty; temat dopuszcza wynik „nie odtworzono” z powodem (K2).

ZAKRES I METODA
- Audyt na świeżym worktree wykonanym przy 169945dfc4 (usunięty po audycie).
- Allowlista: `git diff --name-status 45642ad8c9..169945dfc4` = 6 plików, wszystkie w katalogu runu (00-dispatch, 10-operator-r1, 12-obrona-r1, 14-operator-r2, 16-obrona-r2, WNIOSEK). Brak zmian w `gra/` (0), brak zmian kodu i progów.
- `git diff --check 45642ad8c9..169945dfc4`: czysto.
- Merge-base: 45642ad8c9 (baza tematu). Gałąź claude-wip/d5-map-flat, HEAD = 169945dfc4.
- Odczytano wyłącznie artefakty, których dotyczą zarzuty (WNIOSEK.md, 14-operator-r2.md, linie 30–49 10-operator-r1.md, nagłówek 16-obrona-r2.md). Pliki 11-evaluator-r1.md i 15-evaluator-r2.md (nieśledzone) nie były czytane.
- Źródło CI: `gh run list --workflow rust-renderer.yml --limit 200` (200 przebiegów); logi joba „Web vs Rust screenshot comparison” przez `gh run view --job --log` dla 60 wybranych przebiegów (wszystkie z wip civ3 i potomkowie 2fd3147c23). Migawka: 2026-12-31 ok. 02:25–02:35 UTC.

## TABELA KRYTERIÓW (K1–K4)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 — tabela przebiegów: run, gałąź, sha, wynik map_flat, ROI | `gh run list`, `gh run view --job <web> --log` > `=== scene map_flat` (pierwszy blok = domyślna jakość medium, WEB_COMPARE_QUALITY:-medium). Wynik: 23 przebiegi `failure` będące potomkami 2fd3147c23 (`git merge-base --is-ancestor`), każdy z `ROI zloze_sol@16,7#1 [367,185 20x22] SSIM=0.8906 (px=440) → FAIL`, `RESULT frame=PASS roi=FAIL reference=PASS`. 2 `queued` bez logu. Pełna lista ID zgodna z map.tsv (IDS_MATCH). | spełnione |
| K1 — pierwszy czerwony | 52797676411 (claude-d1-scena-zloza-ulepszenia-fc, sha 76a9f610dd, 2026-12-30T17:01:06Z); najwcześniejszy przebieg z sceną map_flat w 200 ostatnich (sort po createdAt wśród potomków 2fd). Wartość ROI jak wyżej. | spełnione (jako najwcześniejszy zweryfikowany, nie dowiedziony) |
| K1 — ostatni zielony | Przebiegi zielone z map_flat: 0 (wśród potomków 2fd: 0 `success`). Ostatni zielony wip civ3 = 52791791103 (e1ca975238, 2026-12-30T16:28:17Z), log: 122 nagłówki scen, lista kończy się na `battle_field_near`, brak map_flat. | spełnione (z wyjaśnieniem: zielony bez sceny) |
| K1 — tabela wip (wszystkie 38 przebiegów wip w 200) | `grep rust-port-wip/civ3-claude-20261220` na runs-r2.tsv: 62a2ddbdfd failure 23:38Z (ostatni), 48edb40030 failure, fa4c965b59 failure (52810260896: ten sam ROI SSIM=0.8906 → FAIL), e1ca975238 success. Przebiegi 51459139278…51749781355 (2023-12-23…25) nie mają sceny map_flat (NORES). | spełnione |
| K2 — zakres commitów między pierwszym czerwonym a ostatnim zielonym | `git rev-list --count e1ca975238..76a9f610dd` = 11 (wyliczone: 76a9, 01589f, e7d9, a4d1, cbc1, 8ba2, df08, a9a0, bac1, 2fd3, 2b52). Przebiegi CI: tylko 76a9 (1); pozostałe 10 bez przebiegu (`grep` headSha na runs-r2.tsv: 0). | spełnione |
| K2 — zmiany w renderze, web i progach w zakresie | `git diff --numstat e1ca975238 76a9f610dd`: 13 plików, +1191/−44. Scena: 6 plików renderera +765/−35 (gpu_web_compare.rs +65/−14, catalog.rs +472/−0, models.rs +8/−8, tools/web_compare/README.md +195/−9, entry.ts +20/−3, run.sh +5/−1) + workflow rust-renderer.yml +7/−3 = 7 plików +772/−38. Pozostałe 6: 5 plików runu D1 + ZADANIA-DZIALOW.md. Progi (compare.mjs, high-exceptions, reference) — nie zmienione w zakresie (`git log e1ca975238..76a9f610dd -- .../compare.mjs`: pusto). | spełnione |
| K2 — wskazany commit z dowodem lub „nie odtworzono” z powodem | Lokalne odtworzenie NIE wykonane; raport jawnie pisze „Nie ustalono commita przekraczającego próg” z powodem (build bundla web, cargo test z feature gpu, Chrome z lavapipe, budżet i dysk wspólny). Dowód pośredni: 2fd3147c23 wprowadza scenę (`git grep map_flat` trafia w 2fd, nie w e1ca); sam fakt wprowadzenia nie dowodzi progu (raport to zaznacza). | spełnione (wariant „nie odtworzono z powodem”, dopuszczony przez dispatch) |
| K3 — stan na aktualnym wip | `git ls-remote origin rust-port-wip/civ3-claude-20261220` = c6cee003da36426900a072b608937fc9563c57f2. fa4c965b59 i 2fd3147c23 są przodkami (`merge-base --is-ancestor`, exit 0); `git rev-list --count fa4c965b59..c6cee003da` = 246. Przebiegi: 6910d8b446, 7305ff1d43, c6cee003da — 0 w 200 ostatnich. | spełnione |
| K3 — WNIOSEK.md z propozycją dla D1 | WNIOSEK.md zawiera bullety: pierwszy czerwony, commit wprowadzający scenę (23 failure + 2 w toku, migawka), zakres czysty, stan wip (K3), hipotezę oznaczoną NIEPOTWIERDZONA, decyzję dla D1 („wymaga właściciela”). | spełnione |
| K4 — tylko katalog runu; git diff --check | Patrz sekcja ZAKRES: allowlista 6/6 w katalogu runu; `git diff --check` czysto. | spełnione |

Kryteria niemierzalne: brak. Nie wykonano lokalnego odtworzenia (K2 dopuszcza „nie odtworzono” z powodem); powód budżetowy/dyskowy nie jest mierzalny z zewnątrz — `df`: /dev/vda 252G, 13G wolne (83%), co jest zgodne z opisanym ograniczeniem, ale nie jest jego dowodem.

## ORZECZENIA PER ZARZUT (1–6)

1. [WNIOSEK, bullet 2: liczba czerwonych] — NAPRAW. Poprawka wprowadzona: WNIOSEK podaje 23 failure + 2 w toku jako migawkę z 2026-12-31 ok. 02:25 UTC. Zweryfikowano (23 `failure`, IDS_MATCH z map.tsv, 0 zielonych potomków 2fd). Nota (nie blokuje): 10-operator-r1.md l.30 i l.33 nadal podają „21 logach” i „21 czerwonych, 4 w toku”; WNIOSEK odsyła do tego pliku jako „wersja po obronie R1”, więc etykieta jest obecna, ale brak oznaczenia migawki bezpośrednio przy liczbach.
2. [WNIOSEK, K3: stan wip] — NAPRAW. c6cee003da potwierdzone przez `git ls-remote`; 246 commitów od fa4c965b59; ostatni przebieg wip 62a2ddbdfd (52863553585, failure, 23:38Z); ostatni zielony e1ca975238 (52791791103, 16:28Z); 6910d8b446, 7305ff1d43, c6cee003da bez przebiegu w 200 ostatnich.
3. [14-operator-r2, BLOKADY: brak commita] — NAPRAW. Usunięto „brak blokad technicznych”; jest „Nie ustalono commita przekraczającego próg” z powodem. Powód budżetowo-dyskowy: zgodny z 10-operator-r1 BLOKADY pkt 1; nie w pełni mierzalny (patrz tabela).
4. [14-operator-r2, traceability] — NAPRAW. Sekcja „MAPOWANIE ZARZUTÓW EVALUATORA r2” wypisuje pozycje 1–6 z miejscem naprawy (plik:sekcja). Odwołanie „ustalenia Final Control 1–6” usunięte z GOAL. Uwaga (nit): komunikat commita 2518b8b8f0 nadal mówi „naprawa ustaleń 1-6 Final Control” — historia, bez wpływu na treść.
5. [10-operator-r1, K2: „13 plików”/„7 plików (+765/−35)”] — NAPRAW. l.49 rozdziela: 6 plików renderera +765/−35, workflow +7/−3, razem +772/−38; 13 plików +1191/−44. Zweryfikowano `git diff --numstat e1ca975238 76a9f610dd` (suma 1191/44 zgodna).
6. [nota: migawki] — NAPRAW. Liczby w WNIOSEK i 14 oznaczono jako migawki z datą; stwierdzenia ponownie zweryfikowane (sekcja TABELA).

Dodatkowo zweryfikowano tezę 76a9f610dd: „drzewo renderera identyczne z rodzicem cbc194b783” — PRAWDZIWE dla `rust-port/` (`git diff --name-only cbc194b783 76a9f610dd` daje 41 plików, wszystkie poza rust-port/; w tym `.github/workflows/rust-renderer.yml` jest zmieniony względem cbc194b783, co jest uwzględnione w K2).

Odnotowano też: wartość SSIM 0.9508 → PASS w kroku high (zloze_sol@16,7#1, ten sam przebieg 52797676411) — zgodna z WNIOSEK. Hipoteza mechanizmu (SwiftShader vs llvmpipe) jest oznaczona jako NIEPOTWIERDZONA — zgodnie z regułą „zbieżność w czasie nie jest dowodem”.

## DO DECYZJI CZŁOWIEKA (poza zarzutami)
- Decyzja dla D1: poprawić próg/ROI dla medium albo przenieść scenę map_flat do high-only (WNIOSEK, ostatni bullet). Należy do właściciela.

## USTALENIA DO NAPRAWY
- Brak wymaganych w tej rundzie. Nota nieblokująca: dopisać przy liczbach w 10-operator-r1.md l.30 i l.33 oznaczenie „migawka R1” (lub odsyłacz do WNIOSEK), aby nie kolidowały z 23/2 z WNIOSEK.

## TESTY / BRAMKI
- K4: `git diff --check` czysto; allowlista OK; gra/ 0 zmian.
- Cargo, build, uruchomienie natywnej aplikacji: NIE uruchamiano (zgodnie z dispatchem). Nie tworzono CARGO_TARGET_DIR.

## BLOKADY
- Brak blokad technicznych w audycie. Ograniczenie tematu (nie audytu): brak lokalnego odtworzenia, bo wymaga buildu bundla web, cargo test z feature gpu i Chrome z lavapipe przy ograniczonym budżecie i dysku.

RUNDY: 2/10. Poprzednia: 1/10.
NASTĘPNY KROK: Integracja nie jest częścią tego etapu. Raport ma status PASS-WITH-NOTES; decyzja o D1 — właściciel.
DEPLOY/PUSH: NIE WYKONANO
