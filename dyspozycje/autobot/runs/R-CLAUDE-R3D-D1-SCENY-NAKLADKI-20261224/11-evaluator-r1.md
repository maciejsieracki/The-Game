# EVALUATOR, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224
GOAL: Znacznik i obóz oblężenia oraz podświetlenie heksów do budowy (z heksami pod kopalnię i duchem budowli) mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high.

## Wynik

Wszystkie sześć kryteriów końca jest spełnionych. Nie znalazłem wady do naprawy w zakresie tematu. Liczby Operatora, które mierzyłem ponownie, zgadzają się. Uwagi niżej to znane granice dowodu i braki okna poza allowlistą.

## ZMIANY/COMMIT

Oceniony commit `92b4ad5a17d96ea2c018ac0bfa430cde7619bfb4`, sprawdzany w osobnym świeżym worktree. Nic nie zmieniałem w kodzie.

Diff względem bazy `e1283ead8`: 16 plików (15 z commita Operatora i dispatch), wszystkie z allowlisty. Progi, kamery dotychczasowych scen, `gra/`, `src-tauri` i `engine` bez zmian. `git diff --check` czysty.

## Kryteria

| nr | ocena | dowód z mojego pomiaru |
|---|---|---|
| 1 | spełnione | `siege` i `build_highlight` są na końcu list. Web rysuje klasami z pinu; przepisane są tylko funkcje zamknięte w `main.ts`. Porównałem je z pinem (`:15555`, `:15712`, `:15816-15863`, `:16351-16396`, `:17492-17527`) i różnic w działaniu nie ma |
| 2 | spełnione | `run.sh all`: medium rc 0, high rc 0, po 49 scen. `wrong` 0 i `webOnly` 0 w każdej z 98 klatek. Obie sceny są na liście high w yml |
| 3 | spełnione | 29 negatywów ma rc 1 (14 w każdej jakości i brak cienia w high), każdy przez ROI właściwego znaku |
| 4 | spełnione | ramki znaków web i Rust różnią się o 0,0006 px przy odległości 8/3 i 0,000002 px przy 320 |
| 5 | spełnione | obie naprawy mają testy, które czerwienieją po mutacji (niżej) |
| 6 | spełnione | 47 scen w medium i high zbudowanych z bazy: 106 PNG, 94 `map.json` i 94 `scene.json` bajtowo identyczne z klatkami tematu |

### Klatki i najsłabsze ROI (MAE / BAD% / SSIM)

| scena | medium | high | najniższy SSIM ROI, medium / high |
|---|---|---|---|
| siege | 0,29 / 0,11 / 0,9885 | 0,50 / 0,05 / 0,9906 | 0,9893 disc:1 / 0,9607 camp:18,9 |
| build_highlight | 0,21 / 0,14 / 0,9905 | 0,70 / 0,20 / 0,9840 | 0,9629 mine-border#6 / 0,9428 mine-border#10 |

### Piksele weba

Policzyłem je własną zmianą w kopii bundla (znak wyłączony w scenie weba). Strona bez wyłączeń dała 0 różnic.

- Wszystkie ROI `siege` oraz `build`, `mine` i `ghost` mają dokładnie liczby Operatora, np. disc:1 10627 / 10760, camp:16,10 128 / 962, ghost-farma 214 / 254.
- `found@16,10` i `found@15,11` wyszły u mnie wyższe (5410 / 5532 i 7743 / 7879), bo wyłączałem wszystkie trzy dyski naraz, a ROI sąsiadów zachodzą na siebie. Operator liczył każdy dysk osobno. To nie jest rozbieżność.

### Czcionka ⚔

Chromium daje 1700,08 px pokrycia dla `bold 96px Arial` i 1041,48 bez pogrubienia. To potwierdza wadę i liczbę wpisaną w test. Drugi użytkownik `glyph_texture` (znak buntu) ma czcionkę o zwykłej grubości, więc zmiana go nie dotyczy.

## TESTY

- `cargo test --locked --all-targets`: 846 zdanych, 0 błędów. Z cechą gpu i `--test-threads=1`: 983 zdane, 0 błędów, 0 komunikatów o pominięciu.
- clippy `-D warnings` bez cech i z gpu: rc 0. `fmt --check`: rc 0. `cargo +1.88 check` z gpu: rc 0.
- `check-reference.sh` rc 0, `reference.test.mjs` 6 z 6, actionlint rc 0.
- src-tauri `cargo test --locked --features gpu3d --lib`: 238 zdanych, 0 błędów, 6 ignorowanych.
- Mutacje, każda dała czerwony test: ⚔ bez pogrubienia (`gpu_sprites`); krycie ducha 0,55 i duch rzucający cień (`build_ghost`); duch bez odbierania cienia (`gpu_shadow_flags`); skala ⚔ 1,30 (`misc_web_parity`); jasność podświetlenia 1,0 (`repin3d_b1`).

Nie powtarzałem: przeglądu 1260 ustawień obozu, porównania obrysu 3 px w Chromium i mutacji zmieniających skalę ⚔ w samej scenie (zamiast niej sprawdziłem test liczbowy). Żadne kryterium na nich nie stoi.

## Uwagi (bez naprawy w tym temacie)

- Brak ⚔ nad tabliczką (`sprite:1`) przechodzi w medium (SSIM 0,9067), a w high łapie go zapas 0,0003. Dowodem jest `sprite:2` (0,8206 / 0,8168). README to podaje.
- Zamiana krycia 0,42 / 0,35 / 0,36 przechodzi w obu jakościach (rc 0). README to podaje, wartości stałych pilnuje `repin3d_b1.rs`.
- Obóz na wzgórzu ma w webie 0 px, więc obraz dowodzi tylko, że port też go chowa. Obóz pod oddziałem ma 67 / 89 px, a jego brak łapie tylko medium.
- Braki okna zgłoszone przez Operatora potwierdzam w kodzie `src-tauri/src/gpu3d` tego commita: nie ma wywołania `pulse`, warstwy kopalni ani duchów. Są poza allowlistą, należą do osobnego tematu okna.
- ROI `sprite:*` zależą od czcionki zastępczej maszyny. CI nie było uruchamiane, więc pierwszy przebieg na CI warto sprawdzić pod tym kątem.
- Duch budowli to nowy kod w `src/**`. Mieści się w allowliście, bo GOAL wymienia ducha, a web rysuje go na mapie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
