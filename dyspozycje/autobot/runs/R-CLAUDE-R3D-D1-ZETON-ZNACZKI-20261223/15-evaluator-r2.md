# EVALUATOR r2: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223 (poz. 28 z poz. 31)
GOAL: Port rysuje gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikonę właściciela na plakietce i obwódkę generała tak jak web.

Rysowanie, kolejność, negatywy i bramki potwierdziłem własnym pomiarem. Do poprawy jest opis: README po tej rundzie podaje nieprawdę o negatywie `stars:` (R2-3). Kodu renderera nie trzeba zmieniać.

## USTALENIA DO NAPRAWY

1. `rust-port/renderer/tools/web_compare/README.md:1008-1010` twierdzi, że negatyw `stars:` „works in `token_signs` only”. Pomiar temu przeczy: `WEB_COMPARE_DROP_LABEL=stars:` daje FAIL z ROI także w `general_ring` i `general_ring_far`, w obu jakościach. Brak gwiazdek weterana łapią tam ROI `commander:311` i `commander:314`, bo ich prostokąty obejmują też gwiazdki. Poprzednie zdanie README („fails every scene”) było dla `stars:` prawdziwe, a runda 2 zmieniła je na błędne.

   | Scena | medium, SSIM 311 / 314 | high, SSIM 311 / 314 |
   |---|---|---|
   | `general_ring` | 0,787 / 0,836 | 0,784 / 0,805 |
   | `general_ring_far` | 0,845 / 0,886 | 0,749 / 0,855 |

   Oczekiwana poprawka:
   - usunąć wniosek „therefore works in `token_signs` only” i napisać, że w `general_ring*` brak gwiazdek wykrywają ROI `commander:311` i `commander:314` (gwiazdki 313 pilnuje tylko porównanie ramek i test liczbowy);
   - uzupełnić wiersz „no `stars:`” (`:1014`) i akapit „What the image does not catch” (`:1049-1051`);
   - dopisać to samo w `run.sh:27-28`, bo „`stars:` has ROIs in token_signs only” sugeruje brak wykrycia.
2. `README.md:1022`: „wrong Forge … at most … / 0.891” w high. Zmierzone maksimum to 0,89152 (forge:305), więc poprawnie jest 0.892. W medium 0,89066, czyli 0.891 jest dobrze.

## KRYTERIA RUNDY 2

| Nr | Ocena | Dowód własny |
|---|---|---|
| R2-1 kolejność | spełnione | Trzy sceny PASS w obu jakościach, `webOnly` 0 i `wrong` 0. Obiekty web / pary / niejednoznaczne: 50/204/4, 29/98/2, 42/162/2. Opis niejednoznacznych pierścieni zgadza się z `units.ts:6008-6036` i `map_units/token.rs:299-316` |
| R2-2 negatywy | spełnione | Każda uruchomiona scena z ROI znaku daje FAIL w obu jakościach. `WRONG_SIGNS` ma pełną kontrolę: brak `webOnlyAllowed`, `webOnly` 0, `wrong` 0. Negatywy usuwające ustawiają `webOnlyAllowed` |
| R2-3 opisy | niespełnione w jednym miejscu | Ustalenia 1 i 2. Poza tym: 46 scen wszędzie, wyniki 46 scen × 2 jakości zgodne z README |
| R2-4 regresje | spełnione | Bramki niżej |

Kryteria rundy 1 nadal są spełnione. `renderer/src` nie zmienił się w tej rundzie. Trzy ikony SVG mają te same bloby co w pinie. Klatki web i Rust `token_signs` i `general_ring` (high) obejrzałem obok siebie: te same znaki, miejsca, kolory i nakładanie.

## ZMIANY/COMMIT

Oceniony `d60760def15e9b1cb2e5c34bcdc2e094c1dbbc86`, baza rundy `9a61c77d2`. Przeczytałem cały diff: 5 plików tematu i dispatch, wszystkie z allowlisty. Progi, `entry.ts`, `gra/`, `src-tauri` i `engine` bez zmian.

## TESTY

| Bramka | Wynik |
|---|---|
| `run.sh all` medium / high | rc=0, 46 z 46 / rc=0, 46 z 46 (44 z MSAA 4x) |
| suma `webOnly` i `wrong` w 46 scenach, obie jakości | 0 i 0 |
| klatki Rust 43 starszych scen względem `c9aae11a` (baza zbudowana przeze mnie) | 86 z 86 identyczne, SHA-256 |
| `check-reference.sh`, actionlint, `git diff --check` | rc=0 |
| `cargo fmt --check`; clippy bez cech i z `gpu` | rc=0 |
| `cargo test --all-targets` | rc=0; 840 zaliczonych, 0 błędów, 2 pominięte |
| to samo z `gpu`, seryjnie | rc=0; 970 zaliczonych, 0 błędów, 3 pominięte, brak `SKIPPED` |
| `src-tauri` `--features gpu3d --lib`, `REQUIRE_GPU=1`, seryjnie | rc=0; 186 zaliczonych, 0 błędów, 3 pominięte |
| `src-tauri` fmt | rc=0 |

Negatywy, ROI danego znaku czerwone / wszystkie i najwyższy SSIM wśród czerwonych, medium | high:

| Negatyw | `token_signs` | `general_ring` | `general_ring_far` |
|---|---|---|---|
| brak gwiazdek | 4/4 0,470 \| 4/4 0,477 | bez własnego ROI; FAIL przez commander 2/2 | bez własnego ROI; FAIL przez commander 2/2 |
| brak gwiazdy dowódcy | 1/1 0,598 \| 1/1 0,605 | 2/2 0,723 \| 2/2 0,656 | 2/2 0,825 \| 1/2 0,826 |
| brak Koszar | 4/4 0,677 \| 4/4 0,671 | nie dotyczy | nie dotyczy |
| brak Kuźni | 4/4 0,427 \| 4/4 0,422 | nie dotyczy | nie dotyczy |
| brak medalionu | 6/6 0,546 \| 6/6 0,612 | 4/4 \| 4/4 | 4/4 \| 4/4 |
| brak obwódki | 4/8 \| 4/8 | 34/36 \| 34/36 | 36/36 \| 36/36 |
| złe poziomy | 28/28 \| 28/28 | 41/42 \| 41/42 | 35/42 \| 37/42 |
| brak pierwszego znaku każdego rodzaju | FAIL \| FAIL | FAIL \| FAIL | FAIL \| FAIL |

`barracks:` i `forge:` w scenach `general_ring*` przerywają test komunikatem „no such sign”, bo takich znaków tam nie ma. To poprawne zachowanie.

Mutacje, 5 z 5 czerwonych w teście liczbowym: punkt sortowania tabliczki i odznak, punkt sortowania obwódki, rysowanie ukrytych żetonów, brak cięcia małych części, zamiana Koszar z Kuźnią. Obie mutacje punktu sortowania zatrzymują też wszystkie trzy sceny błędem `webOnly`.

## UWAGI (bez poprawki w tym temacie)

1. Uwaga 2 raportu Operatora („obraz nie wykrywa gwiazdek w `general_ring*`”) jest błędna z tego samego powodu co ustalenie 1.
2. `src-tauri/src` nadal nie woła `unit_sign_batches`, `general_ring_batches`, `apply_general_ring_lod` ani `set_owner_emblem_resolver`, więc gracz nie zobaczy znaków do czasu poz. 27 i D3.
3. Nie sprawdzałem: clippy w `src-tauri`, MSRV 1.87, przebiegu CI na GitHubie, fizycznej karty graficznej i natywnego okna.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona (poprawka opisów w README i `run.sh`), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

Własne worktree, `.target` i pliki robocze usunięte.
