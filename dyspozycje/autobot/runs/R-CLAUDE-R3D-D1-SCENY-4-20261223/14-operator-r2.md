# OPERATOR, runda 2/5 (kontrolna po scaleniu)

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-4-20261223
GOAL: Bramka web_compare obejmuje obiekty na odkrytym, przygaszonym terenie, granice kilku państw oraz jednostkę po ruchu (klatka końcowa).
RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

Commit `ac505033892f0a004a35c702288fec8578318470`, rodzic 9409064a (dispatch rundy 2 na scaleniu 8e6786c6).

- `tools/web_compare/README.md`: patrz R2-2.
- `tests/gpu_web_compare.rs`: tylko komentarze. Nagłówek wymienia brakujące sceny (cities-size, units_era*, clouds_low, clouds_medium, shore). Przy `CHANGED_OBJECTS_ENV` jest wyjaśnienie, czemu nie ma tam złego koloru, relacji i obrotu.
- `tools/web_compare/run.sh`: tylko komentarz, dopisane trzy negatywy.

Cztery nowe sceny przeszły z `checkDrawOrder` bez żadnej zmiany kodu. `rust-renderer.yml` też nie wymagał zmian: 42 sceny na liście high, zestaw identyczny z `run.sh --list-scenes`, komentarze aktualne. Progi, `renderer/src` i `gra/` bez zmian.

## R2-1. NOWE SCENY Z checkDrawOrder

Wszystkie cztery: rc 0 w medium i high. MAE / BAD% / SSIM całej klatki; liczby kolejności są takie same w obu jakościach.

| scena | medium | high | obiekty web | pary nakładające się | złe | webOnly | webOnly w DROP_OBJECT |
|---|---|---|---|---|---|---|---|
| fog_objects | 0.11 / 0.10 / 0.9935 | 0.34 / 0.04 / 0.9918 | 1 | 0 | 0 | 0 | 0 |
| borders_multi | 0.16 / 0.13 / 0.9923 | 0.78 / 0.03 / 0.9863 | 9 | 32 | 0 | 0 | 2 |
| unit_moved | 0.26 / 0.21 / 0.9929 | 0.60 / 0.06 / 0.9884 | 42 | 131 | 0 | 0 | 5 |
| unit_march | 0.15 / 0.16 / 0.9905 | 0.68 / 0.07 / 0.9870 | 23 | 51 | 0 | 0 | 4 |

Negatywy: wszystkie rc 1. Każdy FAIL pochodzi z ROI: web narysował klatkę, w kolejności jest 0 złych par, a cała klatka mieści się w progach. Margines = 0.90 − SSIM najgorszego ROI.

| scena, negatyw | medium | high |
|---|---|---|
| fog_objects, DROP_OBJECT | 5 z 6 ROI, 0.4565 | 5 z 6, 0.4367 |
| borders_multi, DROP_OBJECT | 16 z 42, 0.4183 | 17 z 42, 0.4115 |
| borders_multi, WRONG_COLOR | 17 z 42, 0.5427 | 17 z 42, 0.5579 |
| borders_multi, WRONG_RELATION | 16 z 42, MAE 17.91 przy progu 8 | 16 z 42, MAE 17.77 |
| unit_moved, DROP_OBJECT | 5 z 25, 0.4194 | 5 z 25, 0.3247 |
| unit_moved, WRONG_FACING | 3 z 25, 0.3250 | 2 z 25, 0.2930 |
| unit_march, DROP_OBJECT | 5 z 5, 0.4868 | 5 z 5, 0.4188 |
| unit_march, WRONG_FACING | 4 z 5, 0.3665 | 4 z 5, 0.3207 |

- `webOnlyAllowed` ustawia tylko DROP_OBJECT. Po usunięciu tego pola z `scene.json` sceny borders_multi, unit_moved i unit_march kończą się błędem kolejności, więc pole jest tam potrzebne.
- WRONG_COLOR, WRONG_RELATION i WRONG_FACING nie przesuwają punktów sortowania (webOnly 0), więc działa tam pełna kontrola kolejności.
- Kontrola reaguje w tych scenach (medium): przesunięcie jednego punktu sortowania o 0.01 oraz odwrócenie listy `drawOrder` dają błąd w borders_multi, unit_moved i unit_march.
- W fog_objects kontrola nie ma czego porównać: obiekty mapy są nieprzezroczyste, więc nie ma par. Tę scenę pilnują same ROI. README to podaje.

## R2-2. README, KOMENTARZE, NAGŁÓWKI

- Usunięte zdania o clouds_low i clouds_medium poza listą high oraz „FAIL (reference)”; obie mają PASS, zmierzone teraz bez trybu diagnostycznego.
- Nowa sekcja o `cities-size`: reguła weba, tabela sześciu miast, ROI, negatyw i jego granice.
- Do tabel pomiarów doszły wiersze cities-size i shore. Dotychczasowe 31 wierszy na jakość jest identyczne z nowym pomiarem.
- Poprawiony wiersz high sceny shore: podawał 1.07–1.13 / 0.9826, pomiar daje 0.96–1.14 / 0.9857 (negatyw: najwyższy SSIM ROI 0.8588).
- „35 medium and 31 high” zmienione na 42 sceny w obu jakościach; dopisana tabela kolejności czterech nowych scen.

## R2-3. REGRESJA I TESTY

| bramka | wynik |
|---|---|
| `run.sh all` medium | 42 sceny, rc 0 |
| `run.sh` high, lista z yml | 42 sceny, rc 0; 40 z MSAA 4x, clouds_low i clouds_medium bez MSAA zgodnie z `reference.mjs` |
| kolejność rysowania | webOnly 0 i 0 złych par w 42 scenach, medium i high |
| `check-reference.sh` | rc 0 |
| DROP_OBJECT na wszystkich scenach | rc 1; FAIL w 38 z 42 w obu jakościach; terrain, rivers, fog i large nie mają obiektu do usunięcia |
| NO_RIVERS (rivers) | rc 1, 10 z 14 ROI w obu jakościach |
| WRONG_CLOUDS (clouds_low, clouds_medium) | rc 1 w obu jakościach |
| `cargo fmt --all -- --check` | rc 0 |
| clippy `-D warnings`, bez cech i z gpu | rc 0, rc 0 |
| `cargo test --locked --all-targets` | 834 passed, 0 failed, 2 ignored |
| to samo z `--features gpu`, `--test-threads=1` | 957 passed, 0 failed, 3 ignored, 0 SKIPPED |
| `engine_inputs`: fmt, clippy | rc 0, rc 0 |
| `cargo-locked-check.mjs` | 0 naruszeń |
| actionlint, `git diff --check` | czysto |

Przebiegi `run.sh` poprzedziły ostatnie zmiany README. W trakcie przebiegu medium poprawiłem jeden odsyłacz w komentarzu testu; clippy i testy poszły już na końcowej treści.

Nie uruchomiono: job na GitHub (brak push).

## BLOKADY

Brak.

## UWAGI

1. Aktualne z rundy 1: workflow nie uruchamia się przy zmianach w `rust-port/engine/**`, więc zmiana API silnika może zepsuć `engine_inputs` bez czerwonego CI w tym samym PR. Decyzja orkiestratora.
2. `unit_moved` i `unit_march` mają po 1 obiekcie o niejednoznacznym punkcie sortowania (dwie części jednego żetonu); ich wzajemna kolejność nie jest sprawdzana, tak jak w `units`.
3. W `cities-size` negatyw obejmuje tylko pierwsze miasto; błędnego wariantu pozostałych pięciu nie mierzyłem.

## NASTĘPNY KROK

Evaluator rundy 2. `.target` i bundle web usunięte; logi i skrypty są w `/tmp/claude-0/s/218333677448/scratchpad/tmp-sceny4`. Raport nie jest w commicie.
