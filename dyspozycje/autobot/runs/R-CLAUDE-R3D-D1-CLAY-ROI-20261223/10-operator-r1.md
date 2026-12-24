STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CLAY-ROI-20261223
GOAL: Wiadomo z liczbami, dlaczego brak samego złoża gliny nie jest wykrywany, i bramka go wykrywa bez zmiany progów.

# Operator, runda 1

Brak samej gliny, miedzi, owiec albo rudy czerwieni teraz bramkę w medium i high. Robi to nowa scena `small_objects`. Progi, `compare.mjs`, renderer i dotychczasowe sceny są bez zmian. Do oceny Evaluatora są trzy uwagi: margines pozytywu gliny w medium, wrażliwość na ustawienie kamery i dwie luźne grudki gliny bez własnego ROI (sekcja „Uwagi”).

## 1. Przyczyna (kryterium 1)

Zapis MAE / BAD% / SSIM. „Zmienia” = piksele, którymi różni się klatka weba z obiektem i bez niego. Wszystkie wartości PRZED zmierzone na bazie tematu.

| obiekt, ROI | jakość | komplet | brak obiektu w Rust | zmienia px w ROI | okna SSIM | kontrast (średnia różnica) |
|---|---|---|---|---|---|---|
| glina, resource@13,10, 55×48 | medium | 0,03 / 0,08 / 0,9978 | 1,44 / 2,77 / 0,9018, niewykryte | 73 (2,8%) | 8 z 36 | 52,3 |
| | high | 0,59 / 0,00 / 0,9852 | 1,88 / 2,65 / 0,9195, niewykryte | 368, z tego 91 o więcej niż 8 | 18 z 36 | 10,8 |
| miedź, metal@12,5, 44×36 | medium | 0,11 / 0,13 / 0,9871 | 1,64 / 3,79 / 0,8611, wykryte | 60 (3,8%) | 8 z 20 | 42,8 |
| | high | 0,71 / 0,00 / 0,9796 | 2,17 / 2,78 / 0,9006, niewykryte | 362, z tego 84 o więcej niż 8 | 13 z 20 | 7,9 |
| owce, animal@12,5, 17×16 | medium | 0,00 / 0,00 / 1,0000 | bez zmian, niewykryte | 0 | 0 z 4 | brak |
| | high | 1,10 / 0,00 / 0,9881 | bez zmian, niewykryte | 0 | 0 z 4 | brak |
| ruda, resource@12,5, 17×16 | medium | 0,11 / 0,00 / 0,9934 | 1,42 / 2,94 / 0,7513, wykryte | 8 (2,9%) | 4 z 4 | 44,5 |
| | high | 0,39 / 0,00 / 0,9677 | 1,33 / 0,74 / 0,9386, niewykryte | 69, z tego 13 o więcej niż 8 | 4 z 4 | 4,9 |

W high zmieniają się też piksele cienia, stąd duża liczba pikseli i mała średnia różnica.

- **Glina: rozcieńczenie w ROI.** Złoże to osobne kopczyki, a ROI jest jednym prostokątem wokół wszystkich. W medium 28 z 36 okien to sama trawa z SSIM bliskim 1. Dwa z pięciu skupisk nie zmieniają ani jednego piksela; według układu mapy wchodzą w heks górski za złożem.
- **Kontrast nie jest przyczyną.** W medium średnia różnica to 52: glina ma średnio RGB 167, 92, 50, podłoże 67, 132, 40. Komentarz w teście o „low-contrast clay pit” był błędny i został poprawiony.
- **Owce, miedź, ruda: zasłonięcie.** Heks 12,5 leży za górami (12,6, 11,6, 11,7). Owiec nie widać wcale, także w webie, więc ich dawne ROI mierzyło samo tło.
- **Maska chmur** nie odpowiada za wynik: porównanie weba z obiektem i weba bez obiektu, bez udziału Rust, daje to samo SSIM gliny (0,9018 w medium).
- **Wada portu wykluczona.** Test `models_are_bit_identical_to_web` przechodzi i obejmuje nakładkę `zloze_gliny`. W klatce medium 71 z 73 pikseli gliny jest identycznych z webem, dwa pozostałe to piksele krawędzi. `src/models` bez zmian.

## 2. Zmiana

- **Scena `small_objects`** (na końcu list): glina 10,9; miedź 9,10; owce 10,10; ruda 8,11. Heksy wybiera `open_hexes`: płaskie, bez gór i wzgórz w sąsiedztwie. Kamera to 0,4 odległości kamery obiektowej.
- **ROI liczone z rzutu geometrii** (`clump_rois`): trójkąty bliższe niż 6 px (dotychczasowy margines ROI) tworzą skupisko, każde skupisko od 8 px (jedno okno SSIM) ma własne ROI.
- **`WEB_COMPARE_DROP_INDEX=<k>`** usuwa sam k-ty obiekt sceny z obiektami mapy. `WEB_COMPARE_DROP_OBJECT=1` działa jak dotąd; w nowej scenie usuwa glinę.
- `run.sh` (lista ROI, opis), `rust-renderer.yml` (lista high, 26 scen), README (przyczyna, tabela, ograniczenia).

## 3. Wynik PO (kryteria 2 i 3)

SSIM; próg 0,90. Przy braku obiektu czerwone jest każde jego ROI.

| obiekt | ROI | komplet, najgorsze ROI: medium / high | brak obiektu: medium | brak obiektu: high |
|---|---|---|---|---|
| glina | 4 | 0,9937 / 0,9865 | 0,5173–0,6976 | 0,5565–0,7385 |
| miedź | 4 | 0,9932 / 0,9815 | 0,4716–0,7296 | 0,5308–0,7444 |
| owce | 1 | 1,0000 / 0,9781 | 0,2652 | 0,2778 |
| ruda | 1 | 0,9990 / 0,9832 | 0,6037 | 0,5910 |

| margines do 0,90 | medium | high |
|---|---|---|
| pozytyw, cała scena | 0,0932 | 0,0781 |
| negatyw gliny, najsilniejsze / najsłabsze ROI | 0,3827 / 0,2024 | 0,3435 / 0,1615 |
| negatyw miedzi, najsilniejsze / najsłabsze ROI | 0,4284 / 0,1704 | 0,3692 / 0,1556 |
| negatyw owiec | 0,6348 | 0,6222 |
| negatyw rudy | 0,2963 | 0,3090 |

Porównanie najgorszego ROI kompletnej sceny, medium / high: `resources` 0,9928 / 0,9677, `metals` 0,9871 / 0,9796, `animals` 0,9992 / 0,9522, `small_objects` 0,9932 / 0,9781.

Kryterium 4 (DECISION_REQUIRED, próg per obiekt) nie ma zastosowania.

## Uwagi

1. **Margines pozytywu liczony per obiekt nie wszędzie jest lepszy.** Glina w medium ma 0,9937 zamiast 0,9978, w high 0,9865 zamiast 0,9852. Miedź jest lepsza w obu jakościach. Owce w high mają 0,9781 zamiast 0,9881, ale dawna wartość dotyczyła samego tła. Na poziomie sceny wynik jest nie gorszy niż w `resources`; wobec `animals` w medium i `metals` w high jest niższy.
2. **Pozytyw w medium zależy od ustawienia kamery.** Zmierzyłem pięć odległości i wybrałem 0,4, znając te wyniki:

   | odległość | 0,35 | 0,4 | 0,45 | 0,5 | 0,6 |
   |---|---|---|---|---|---|
   | najgorsze ROI, medium | 0,9281 | 0,9932 | 0,9739 | 0,9205 | 0,8542 (FAIL) |
   | najgorsze ROI, high | 0,9646 | 0,9781 | 0,9671 | 0,9714 | 0,9747 |

   Przy 0,6 różnią się głównie piksele granicy dwóch heksów trawy przechodzącej przez ROI (znana różnica rasteryzatorów, punkt 3 w README), nie obiekt. Brak każdego obiektu jest wykrywany przy wszystkich pięciu odległościach. Klatka 0,4 jest deterministyczna, ale po zmianie kamery, heksów lub obiektów trzeba ponownie zmierzyć komplet. Wpisane do README.
3. **Dwie luźne grudki gliny (4–5 px) nie mają własnego ROI** i brak samej grudki nie zostanie wykryty. Ich SSIM zależy od pojedynczych pikseli: jedna miała 0,9254 w medium przy odległości 0,4 i 0,8831 przy 0,35. Regułę 8 px dodałem po tym pomiarze.
4. **W samej scenie `resources` brak gliny nadal przechodzi**, tak samo miedź w `metals` (high) i owce w `animals`. Wykrywa je `small_objects`. Sprawdziłem wariant z ROI skupisk w starych scenach: glina byłaby wykryta (0,5774 medium, 0,6545 high), miedź też, owce i ruda w high nie, bo są zasłonięte. Nie wprowadziłem go, żeby stare sceny zachowały wyniki.
5. **Poza zakresem:** według README owce i farma w `hills` nadal nie są wykrywane w żadnej jakości. Nie mierzyłem ich ponownie.

ZMIANY/COMMIT: c9f13dd0860a3871eb5dc2fa81279ea63ba219c7 (gałąź lokalna claude-wip/d1-clay-roi, na f174569d). Pliki, wszystkie z allowlisty: `.github/workflows/rust-renderer.yml`, `rust-port/renderer/tests/gpu_web_compare.rs`, `rust-port/renderer/tools/web_compare/README.md`, `rust-port/renderer/tools/web_compare/run.sh`.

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
| negatyw `small_objects`, każdy z 4 obiektów osobno, medium i high | 8 z 8 rc 1, zawsze przez ROI usuniętego obiektu |
| negatyw `resources`, `metals`, `animals` (pierwszy obiekt), medium i high | FAIL jak dotąd, wartości BAD% jak w README |
| dotychczasowe sceny, baza a zmiana, medium: 52 klatki (28 kompletów i 24 negatywy) | `rust.png`, `map.json`, `scene.json` identyczne bajtowo |
| actionlint, `git diff --check` | rc 0, rc 0 |

Porównanie bajtowe zrobiłem tylko w medium. Dla high dowodem jest zielony przebieg całej listy z metrykami całej klatki równymi tabeli README. Po porównaniu bajtowym w pliku testu zmieniły się tylko komentarze. Zmiana workflow nie była uruchamiana na GitHubie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator, runda 1
DEPLOY/PUSH: NIE WYKONANO
