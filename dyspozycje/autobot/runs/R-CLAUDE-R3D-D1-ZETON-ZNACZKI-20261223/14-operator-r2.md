# OPERATOR r2: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223 (poz. 28 z poz. 31 SCENA-GENERAL-PIERSCIEN)
GOAL: Port rysuje gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikonę właściciela na plakietce i obwódkę generała tak jak web.

Po scaleniu trzy sceny znaków przechodzą w medium i high razem z kontrolą kolejności rysowania: `webOnly` 0 i `wrong` 0. Kod renderera nie wymagał zmian. Wszystkie 46 scen przechodzi w obu jakościach, a klatki Rust 43 scen sprzed tematu są bajtowo takie same jak bez niego. Gracz nadal nie zobaczy tych znaków, bo okno ich nie rysuje (poz. 27 i D3).

## ZMIANY/COMMIT

Commit `d60760def15e9b1cb2e5c34bcdc2e094c1dbbc86`, gałąź lokalna `claude-wip/d1-zeton-znaczki`, baza rundy `9a61c77d2` (HEAD z dispatchem: `b776be2ff`). Pięć plików, wszystkie z allowlisty; `renderer/src` bez zmian.

- `tests/gpu_web_compare.rs`: negatyw `WEB_COMPARE_WRONG_SIGNS=1` zostawia odznaki na właściwym miejscu. Wcześniej rządek odznak przesuwał się razem z liczbą gwiazdek, więc `token_signs` padała na kontroli kolejności (`webOnly` 8), zanim doszło do ROI.
- `tests/token_signs_web.rs`: test liczbowy sprawdza punkt sortowania odznak, medalionu i obwódki.
- `README.md`, `run.sh`, `rust-renderer.yml`: 46 scen, wyniki trzech scen, tabela kolejności, poprawiony opis negatywów.

## Kryteria rundy 2

**R2-1, kolejność: spełnione.** Liczby są identyczne w medium i high:

| Scena | Obiekty web | Nakładające się pary | wrong | webOnly | Niejednoznaczne |
|---|---|---|---|---|---|
| `token_signs` | 50 | 204 | 0 | 0 | 4 |
| `general_ring` | 29 | 98 | 0 | 0 | 2 |
| `general_ring_far` | 42 | 162 | 0 | 0 | 2 |

- Niejednoznaczne są wyłącznie pary: pierścień właściciela i pierścień wojny pod wrogim żetonem (302, 303, 305, 306 oraz 313, 314). Mają tę samą geometrię, środek i `renderOrder` 0 (`units.ts:6009-6043`), więc kontrola ich nie rozróżnia. Przy równej głębi three rozstrzyga kolejnością utworzenia, port kolejnością partii; w obu najpierw jest pierścień właściciela. To wynika z kodu, nie z pomiaru. Żaden z pięciu znaków nie jest niejednoznaczny.
- Gwiazdki są nieprzezroczyste i mają test głębi, dlatego nie ma ich na liście kolejności.
- Kontrola działa: przesunięcie punktu sortowania obwódki albo części tabliczki i odznak (dwie mutacje, cofnięte) daje błąd `webOnly` we wszystkich trzech scenach i czerwony test liczbowy.

**R2-2, negatywy: spełnione.** 16 przebiegów (8 na jakość), każdy rc=1, a w każdej uruchomionej scenie przyczyną jest ROI. ROI danego znaku poniżej progu, medium / high:

| Negatyw | `token_signs` | `general_ring` | `general_ring_far` |
|---|---|---|---|
| brak gwiazdek | 4 z 4, SSIM najwyżej 0,470 / 0,477 | brak ROI | brak ROI |
| brak gwiazdy dowódcy | 1 z 1, 0,598 / 0,605 | 2 z 2 | 2 z 2 / 1 z 2 |
| brak Koszar | 4 z 4, 0,677 / 0,671 | nie dotyczy | nie dotyczy |
| brak Kuźni | 4 z 4, 0,427 / 0,422 | nie dotyczy | nie dotyczy |
| brak medalionu | 6 z 6 | 4 z 4 | 4 z 4 |
| brak obwódki | 4 z 8 krawędzi | 34 z 36 | 36 z 36 |
| brak pierwszego znaku każdego rodzaju | FAIL | FAIL | FAIL |
| złe poziomy, medalion i obwódka | wszystkie 28 ROI | 41 z 42 | 35 / 37 z 42 |

- Negatywy usuwające znak ustawiają `webOnlyAllowed`. `WRONG_SIGNS` go nie ustawia: `webOnly` 0 i `wrong` 0 przy pełnej kontroli, FAIL z ROI.
- Po zmianie `WRONG_SIGNS` mierzy sam zły poziom, bez przesunięcia, więc zapas SSIM jest mniejszy: Koszary najwyżej 0,791 / 0,817, Kuźnia 0,891 / 0,891. W najsłabszym przypadku (forge:305) w medium progi łamią też MAE 14,56 i BAD% 18,08.

**R2-3, opisy: spełnione.** Nie ma już wzmianek o 43 scenach. Tabele główne README (34 wiersze na jakość) zgadzają się z nowym pomiarem co do ostatniej cyfry. README mówiło, że każdy negatyw psuje każdą scenę; to nie dotyczyło gwiazdek w `general_ring*`, które nie mają tam ROI, więc zdanie poprawiłem.

**R2-4, regresje: spełnione.** Wyniki niżej.

## TESTY

| Bramka | Wynik |
|---|---|
| `run.sh all` medium | rc=0, 46 z 46 |
| `run.sh all` high | rc=0, 46 z 46; 44 z MSAA 4x, `clouds_low` i `clouds_medium` bez MSAA zgodnie z założeniem |
| `webOnly` i `wrong` w sumie 46 scen, obie jakości | 0 i 0 |
| klatki Rust 43 scen względem `c9aae11a` (stan bez tego tematu) | 86 z 86 identyczne (SHA-256) |
| `check-reference.sh` | rc=0 |
| `cargo fmt --check`; clippy bez cech i z `gpu` | rc=0 |
| `cargo test --all-targets` | rc=0; 840 zaliczonych, 0 błędów, 2 pominięte |
| to samo z `gpu`, seryjnie | rc=0; 970 zaliczonych, 0 błędów, 3 pominięte, brak `SKIPPED` |
| `src-tauri`, `--features gpu3d --lib`, seryjnie | rc=0; 186 zaliczonych, 0 błędów, 3 pominięte |
| `src-tauri` fmt i clippy z `gpu3d` | rc=0 |
| actionlint, `git diff --check` | rc=0 |

Wyniki trzech scen są takie same jak w rundzie 1. Najmniejszy zapas ma commander:311 w `general_ring` high: SSIM 0,9204 przy progu 0,90.

Obrazy i negatywy zmierzyłem przed dopisaniem trzech wierszy komentarza w nagłówku `gpu_web_compare.rs`; bramki cargo już po nim.

## UWAGI

1. Po scaleniu z D1-23 `src-tauri/src` nadal nie woła `unit_sign_batches`, `general_ring_batches`, `apply_general_ring_lod` ani `set_owner_emblem_resolver`. Lista podpięć i braków danych (generał, odznaka Kuźni) z raportu rundy 1 pozostaje aktualna.
2. Obraz nie wykrywa: braku gwiazdy dowódcy 311 w `general_ring_far` high (0,9095), pojedynczych krawędzi obwódki o słabym kontraście oraz gwiazdek w `general_ring*`. Pilnują ich test liczbowy i porównanie ramek w `entry.ts`.
3. Kroku CI na GitHubie i MSRV 1.87 nie uruchamiałem.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

Katalogi `.target` i `tmp-zeton` usunięte; worktree tematu zostaje.
