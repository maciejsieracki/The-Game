STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CLAY-ROI-20261223
GOAL: Wiadomo z liczbami, dlaczego brak samego złoża gliny nie jest wykrywany, i bramka go wykrywa bez zmiany progów.

# Evaluator, runda 1

Cel osiągnięty. Brak samej gliny, miedzi, owiec i rudy czerwieni scenę `small_objects` w medium i high, progi są bez zmian. Wszystko poniżej zmierzyłem sam, w świeżym worktree na c9f13dd0. Wady wymagającej naprawy nie znalazłem. Są trzy uwagi, bez Obrony.

## Zakres

Diff względem f174569d (dispatch na bazie 88fc9bce) to 4 pliki, wszystkie z allowlisty: `rust-renderer.yml`, `gpu_web_compare.rs`, `README.md`, `run.sh`. Przeczytany w całości. `compare.mjs` i `src/models` nietknięte. Nowe wpisy stoją na końcu list.

## Kryterium 1: przyczyna

Pomiar własny: web z obiektem i web bez obiektu (usunięty z `map.json`), bez udziału Rust.

| obiekt (dawne ROI) | medium: zmienione px / okna SSIM / średnia różnica | high: zmienione px (ponad 8) / okna |
|---|---|---|
| glina 13,10 | 73 z 2640 / 8 z 36 / 52,3 | 368 (91) / 18 z 36 |
| miedź 12,5 | 60 z 1584 / 8 z 20 / 42,8 | 362 (84) / 13 z 20 |
| ruda 12,5 | 8 z 272 / 4 z 4 / 44,5 | 69 (13) / 4 z 4 |
| owce 12,5 | 0 / 0 z 4 / brak | 0 / 0 z 4 |

- Liczby zgodne z raportem Operatora. Glina: rozcieńczenie w dużym ROI, nie kontrast. Owce: całkowicie zasłonięte, także w webie.
- Maska nie odpowiada za wynik: web bez gliny daje w medium to samo SSIM 0,9018 co Rust bez gliny.
- Wada portu wykluczona: 71 z 73 pikseli gliny identycznych z webem, testy `models_are_bit_identical_to_web` zielone. Klatki web i Rust sceny `small_objects` w high obejrzane: te same obiekty w tych samych miejscach.

## Kryteria 2 i 3: wykrywanie i marginesy

Próg SSIM 0,90. Przy braku obiektu czerwone jest każde jego ROI i żadne cudze.

| obiekt | komplet, najgorsze ROI: medium / high | brak obiektu: medium | brak obiektu: high |
|---|---|---|---|
| glina | 0,9937 / 0,9865 | 0,5173–0,6976 | 0,5565–0,7385 |
| miedź | 0,9932 / 0,9815 | 0,4716–0,7296 | 0,5308–0,7444 |
| owce | 1,0000 / 0,9781 | 0,2652 | 0,2778 |
| ruda | 0,9990 / 0,9832 | 0,6037 | 0,5910 |

- Margines pozytywu sceny: 0,0932 medium i 0,0781 high. W `resources`, gdzie glina była dotąd, jest 0,0928 i 0,0677, więc na poziomie sceny nie jest gorzej.
- ROI liczone z rzutu trójkątów (`clump_rois`), nie z obrazu. Negatyw liczy ROI z pełnej mapy, a obiekt usuwa tylko z klatki Rust.
- Kryterium 4 nie ma zastosowania.

## Kryterium 5: brak regresji

- Dotychczasowe sceny, baza a zmiana: 53 przebiegi (28 scen w medium, 25 w high), 159 plików (`rust.png`, `map.json`, `scene.json`) identycznych bajtowo. To domyka lukę raportu Operatora, który w high nie porównywał bajtów.
- Negatywy `resources`, `metals`, `animals`, `improvements`, `hills` nadal czerwone w obu jakościach.

## Uwagi (nie wymagają Obrony)

1. **Odległość 0,4 to lokalne maksimum pozytywu w medium.** Sąsiednie wartości, których raport nie podaje, dają mniej:

   | odległość | 0,35 | 0,39 | 0,4 | 0,41 | 0,45 | 0,6 |
   |---|---|---|---|---|---|---|
   | najgorsze ROI, medium | 0,9281 | 0,9208 | 0,9932 | 0,9563 | 0,9739 | 0,8542 (FAIL) |
   | najgorsze ROI, high | 0,9646 | 0,9665 | 0,9781 | 0,9710 | 0,9671 | 0,9747 |

   Przy 0,39 i 0,41 najgorsze jest ROI `miedz@9,10#3`, a 9 z 12 i 8 z 9 różnych pikseli leży na granicy dwóch heksów trawy. To znana różnica rasteryzatorów, nie wada obiektu. Klatka 0,4 jest deterministyczna, a README każe mierzyć ją ponownie po zmianie kamery. Kto kiedyś zmieni wersję Chromium lub Mesy, może jednak zobaczyć spadek marginesu bez zmiany w porcie.
2. **Dwie luźne grudki gliny (4–5 px) nie mają ROI**, więc brak samej grudki nie zostanie wykryty. Regułę 8 px dodano po pomiarze. Jest to jawnie opisane w kodzie i README, a kryterium dotyczy braku całego złoża.
3. **Drobna duplikacja:** `flat_candidates` powtarza pierwszą część `flat_hexes` (`gpu_web_compare.rs`). Można kiedyś scalić; bez wpływu na wyniki.

ZMIANY/COMMIT: oceniany c9f13dd0860a3871eb5dc2fa81279ea63ba219c7; Evaluator nie zmieniał kodu.

TESTY:

| bramka | wynik |
|---|---|
| `cargo fmt --check` | rc 0 |
| clippy `-D warnings`, bez cech i z `gpu` | rc 0, rc 0 |
| `cargo test --all-targets` | rc 0; 819 passed, 0 failed, 2 ignored |
| `cargo test --all-targets --features gpu`, szeregowo | rc 0; 936 passed, 0 failed, 4 ignored; 0 pominięć z braku adaptera |
| `run.sh` all, medium (29 scen) | rc 0 |
| `run.sh` high, lista z yml (26 scen) | rc 0 |
| `check-reference.sh` | rc 0 |
| negatyw `small_objects`, 4 obiekty osobno, medium i high | 8 z 8 rc 1 |
| stare sceny bez samej gliny i owiec (medium, high), rudy i miedzi (high) | rc 0, czyli niewykryte jak w opisie przyczyny |
| actionlint, `git diff --check` | rc 0, rc 0 |

Workflow nie był uruchamiany na GitHubie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
