STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-MODELE-20261224
GOAL: Miasto i cud na wzgórzu i górze, galera na wodzie, trzoda świń, oaza z wydmami oraz sieć dróg z rozgałęzieniami mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high.

## Najważniejsze

1. Cztery nowe sceny (razem 51): `relief_objects`, `galley`, `herd_oasis`, `roads`. Wszystkie PASS w medium i high przy niezmienionych progach.
2. Nie znalazłem wady portu w żadnym z tych modeli, więc `renderer/src` jest bez zmian.
3. 100 negatywów (50 etykiet ROI × 2 jakości): każdy daje rc=1 z ROI usuniętego obiektu, a cała klatka za każdym razem mieści się w progach. Bez ROI żaden z tych braków nie byłby wykryty.
4. Wszystkie klatki dotychczasowych 47 scen są identyczne bajtowo z bazą (Rust i web, obie jakości, 188 plików).
5. **Staw oazy jest w webie niewidoczny z góry.** `tafla` (`oaza-pustynia.ts:122-142`) nawija trójkąty w dół, choć komentarz w kodzie mówi co innego. Port robi to samo. To wygląda na wadę weba; nie zmieniałem jej.

## Stan PRZED

| element | web (pin 07d2fbd72) | port | istniejąca scena |
|---|---|---|---|
| miasto, cud na wzgórzu i górze | `hideDecorAtHex` (`scene.ts:3172-3216`) dla miast (`main.ts:16158`, `:16211`) i cudów (`:4312`): bryła, las i piasek brzegu dostają macierz zerową, pryzmat zostaje | `SessionObjects::decor_hidden` → `TerrainScene::set_decor_hidden`, `ForestPlacement::hide_decor_at_hex` | brak: `cities` i `wonders*` stoją na płaskim, bez lasu, a `entry.ts` nie wołał `hideDecorAtHex` |
| galera | `buildGalera` (`galera-model.ts:63`) z `units.ts:4754` | `unit_core/galera.rs` | brak |
| trzoda | `buildTrzoda` (`swinia-trzoda.ts:171`), krowa i świnia, warstwa `bydlo` | `improvements/zwierzeta.rs` | `animals` ją rysuje, ale świnia to 3 px (medium) i 7 px (high) weba |
| oaza, wydma | `buildOaza` (`oaza-pustynia.ts:201`), `buildStyleDune` (`mapRenderStyle.ts:1919`); wołane ze `scene.ts:2568-2607` | `decor/placement/desert.rs` | widoczne w tle, bez ROI |
| drogi | `buildDrogaGwiazda` (`droga-6-ramion.ts:153`), maska `computeRoadMask` | `improvements/droga.rs` | `improvements` ma jedną drogę bez sąsiadów (sam placyk) |

- Mikrodekor pustyni (`buildDekorPustynia`, `oaza-pustynia.ts:241-247` to jego stałe) nie jest w pinie wpięty: `scene.ts:97` importuje tylko `buildOaza` i `rotacjaOazy`. Nie ma czego porównywać.
- Baza: `run.sh` all medium i high, 47 z 47 PASS w obu jakościach.

## ZMIANY/COMMIT

Commit `5d75ffac17f76f40465f7098cd1025523d8bf06a`, gałąź lokalna `claude-wip/d1-sceny-modele`, 6 plików, wszystkie z allowlisty.

- `tests/gpu_web_compare/models.rs` (nowy): układ scen, ROI, negatywy.
- `tests/gpu_web_compare.rs`: podpięcie modułu; sceny na końcu `SCENES`; `object_scene` przyjmuje zakres pomijanych obiektów zamiast liczby.
- `entry.ts`: `scene.json` `decorHides` woła `hideDecorAtHex` zwrócone przez `buildScene` z pinu. Trzoda i drogi idą istniejącą ścieżką `mapObjects`.
- `run.sh`, README, yml: lista ROI, lista high, liczby scen, opis negatywów.

Negatywy, po jednej etykiecie ROI: `WEB_COMPARE_DROP_LABEL=<etykieta>` (brak obiektu albo połączenia), `WEB_COMPARE_KEEP_DECOR=<etykieta>` (bryła, brzeg albo las zostaje pod modelem). `WEB_COMPARE_DROP_OBJECT=1` pomija pierwszy obiekt sceny.

## Wynik

Cała klatka (masked, MAE / BAD% / SSIM) i kolejność rysowania:

| scena | medium | high | pary nakładające się | złe | webOnly |
|---|---|---|---|---|---|
| relief_objects | 0,17 / 0,10 / 0,9946 | 0,63 / 0,02 / 0,9908 | 10 | 0 | 0 |
| galley | 0,14 / 0,14 / 0,9935 | 0,45 / 0,03 / 0,9925 | 44 | 0 | 0 |
| herd_oasis | 0,12 / 0,16 / 0,9896 | 0,56 / 0,39 / 0,9840 | 0 | 0 | 0 |
| roads | 0,10 / 0,09 / 0,9939 | 0,79 / 0,05 / 0,9890 | 0 | 0 | 0 |

W `herd_oasis` i `roads` obiekty są nieprzezroczyste, więc kontrola kolejności nie ma tam par; pilnują ich same ROI.

SSIM w ROI obiektu, medium / high. „px weba” = piksele w ROI, które różnią się o ponad 8 poziomów, gdy web rysuje klatkę bez obiektu (dla bryły, brzegu i lasu: z nimi). Pełne wartości MAE i BAD% są w README.

| ROI | px weba | referencja | negatyw |
|---|---|---|---|
| city@12,13 (wzgórze) | 841 / 961 | 0,9882 / 0,9800 | 0,4276 / 0,4200 |
| city@17,13 (góra) | 927 / 1124 | 0,9984 / 0,9769 | 0,5385 / 0,5355 |
| wonder@14,13 (wzgórze) | 847 / 943 | 0,9971 / 0,9957 | 0,5482 / 0,5568 |
| wonder@15,13 (góra) | 1336 / 1734 | 0,9743 / 0,9656 | 0,4369 / 0,4787 |
| relief@ (4 bryły) | 3073–4219 / 3169–4315 | od 0,9817 / od 0,9764 | do 0,6541 / do 0,6500 |
| shore@ (4 brzegi) | 1315–1346 / 1389–1421 | od 0,9743 / od 0,9744 | do 0,6129 / do 0,6195 |
| forest@ (4 lasy) | 1809–2400 / 2299–2790 | od 0,9850 / od 0,9795 | do 0,7909 / do 0,7920 |
| unit@ (3 żetony galer) | 1806–3641 / 2283–4207 | od 0,9810 / od 0,9829 | do 0,8376 / do 0,8385 |
| hull@ (3 galery bez tabliczki) | 788–1736 / 922–1889 | od 0,9384 / od 0,9783 | do 0,5204 / do 0,5413 |
| pig@5,5 | 97 / 113 | 0,9976 / 0,9812 | 0,5000 / 0,5114 |
| pig@5,4 | 48 / 59 | 0,9949 / 0,9668 | 0,5343 / 0,6259 |
| cow@5,5 | 113 / 138 | 0,9983 / 0,9757 | 0,4414 / 0,4587 |
| cow@5,4 | 63 / 70 | 0,9976 / 0,9542 | 0,4378 / 0,5314 |
| oasis@6,4 | 4108 / 7994 | 0,9930 / 0,9903 | 0,7395 / 0,7529 |
| oasis@6,5 | 9004 / 21486 | 0,9969 / 0,9896 | 0,7732 / 0,7962 |
| dune@6,4 | 1528 / 1598 | 0,9961 / 0,9882 | 0,7386 / 0,6462 |
| road@ (10 heksów) | 528–2714 / 553–4081 | od 0,9708 / od 0,9707 | do 0,7085 / do 0,7122 |
| link@ (11 połączeń) | 631–1826 / 753–2589 | od 0,9590 / od 0,9563 | do 0,5638 / do 0,5574 |

- Najmniejszy zapas referencji do progu 0,90: 0,0384 (hull@8,14, medium) i 0,0542 (cow@5,4, high).
- Najmniejszy zapas negatywu: 0,0615 (unit@10,14, high).

## Czego obraz nie dowodzi

| co | dlaczego | test liczbowy |
|---|---|---|
| staw oazy w medium | 0 px także w webie; w high widać tylko jego cień (1222 i 3828 px) | `decor_web_parity`, `buildOaza` bit w bit |
| szczegóły świni i krowy | 48–138 px nawet w zbliżeniu; dowiedzione są obecność, miejsce i kolor | `improvements_web_parity`, `buildTrzoda` |
| niewidoczna strona galery | jedno ujęcie | `unit_core_web_parity`, `buildGalera` |

Każdy z tych trzech testów czerwienieje po mutacji portu (odwrócone nawinięcie stawu, nozdrze świni o 0,002, zawijas rufy o 0,002). Mutacje cofnięte przez kopię pliku.

## TESTY

| bramka | wynik |
|---|---|
| `cargo fmt --check` | rc 0 |
| clippy `-D warnings`, bez cech / `gpu` | rc 0 / rc 0 |
| `cargo test --all-targets` bez cech | 840 passed, 0 failed, 2 ignored |
| to samo z `gpu`, `--test-threads=1` | 975 passed, 0 failed, 3 ignored, 0 SKIPPED |
| `run.sh` all medium / all high | rc 0 / rc 0, 51 z 51 PASS |
| kolejność rysowania | `wrong` 0 i `webOnly` 0 w 51 scenach, obie jakości |
| klatki 47 scen, przed i po | 188 z 188 plików identycznych |
| negatywy nowych scen | 100 z 100 rc 1 |
| `WEB_COMPARE_DROP_OBJECT=1`, 4 sceny, medium | FAIL w każdej |
| `check-reference.sh`, actionlint, `git diff --check` | rc 0 |

Liczba testów cargo jest taka sama jak w bazie: nowe sceny działają w istniejącym teście, uruchamiane przez `run.sh`. `src-tauri` nie uruchamiałem, bo API renderera jest bez zmian. Job na GitHub nie był uruchamiany (brak push).

## Uwagi

1. **Kadry zmieniałem w trakcie pracy.** Trzecia galera (12,14) była ucięta krawędzią, więc stoi na 10,14. W `herd_oasis` przybliżyłem kamerę i przestawiłem jedno stado, bo zwierzęta miały kilka pikseli. Te wcześniejsze kadry też miały PASS we wszystkich ROI (mierzone tylko w medium).
2. **Tarasy.** W pierwszym kadrze `herd_oasis` port nie rysował bryły wzgórza 5,3, a web tak. To znana różnica danych wejściowych (README, „Shadow ROIs”; poz. 46): fixture ma tam tarasy, a `map.json` nie przekazuje ich webowi. W nowych scenach tarasy są wyłączone po obu stronach; sama różnica pozostaje otwarta.
3. Las na heksie miasta odpowiada założeniu miasta w trakcie gry (web buduje las, potem go chowa). Po wczytaniu zapisu lasu w danych już nie ma.
4. Maskę dróg po stronie Rust liczy scena; w grze przysyła ją silnik. Scena nie sprawdza silnika.
5. Jeden negatyw (`cow@5,4`, high) zwrócił za pierwszym razem rc 2, bo edytowałem komentarz w `run.sh` podczas jego działania. Powtórzony: rc 1, te same liczby.
6. Integracja z D1-3+6: `relief_objects` czyta `SessionObjects::decor_hidden` i `TerrainScene::set_decor_hidden`. Zmiana ich znaczenia wyjdzie w tej scenie. Liczbę scen (51) trzeba uzgodnić z D1-40+30, jeśli tamten temat też dodaje sceny.
7. Job `web-compare` ma limit 45 minut i dostaje 4 sceny więcej w każdej jakości. Czasu na GitHub nie zmierzyłem.

## Do decyzji orkiestratora

Czy zgłosić niewidoczny staw oazy jako wadę weba. Poprawka to odwrócenie kolejności wierzchołków w `tafla`, w webie i w porcie jednocześnie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
