# FINAL CONTROL, runda 1/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-MODELE-20261224
GOAL: Miasto i cud na wzgórzu i górze, galera na wodzie, trzoda świń, oaza z wydmami oraz sieć dróg z rozgałęzieniami mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high.

ZMIANY/COMMIT: oceniony stan aaaacaa23175ced767eb4fe0cc9225b2c057540d (gałąź lokalna claude-wip/d1-sceny-modele). Merge-base z bazą = 18a26511545dbd497c5d528d9e4577eb4b5bfd9f. 9 zmienionych plików, wszystkie w allowliście: rust-renderer.yml, 00-dispatch.md, src/gpu/effects.rs (tylko flagi cienia), trzy pliki tests/, trzy pliki tools/web_compare/. Pliki decor_hide.rs, frame.rs i session_map bez zmian. Final Control niczego nie poprawiał ani nie commitował.

## Orzeczenia per zarzut

Zasadne zarzuty są już naprawione w aaaacaa23; żaden nie wymaga kolejnej rundy.

1. **NAPRAW, wykonane.** `src/gpu/effects.rs`: wiersze `improvement:`, `deposit:`, `village:`, `oasis#` mają receive = false, rzucanie bez zmian, przyczyna w komentarzu.
   - Pomiar high po przywróceniu `true` wobec stanu końcowego (MAE): link@18,13>19,13 4,45 → 0,79; link@19,10>20,10 3,33 → 0,28; oasis@6,5 0,80 → 0,25; klatka roads 0,79 → 0,50.
   - Przyczyna sprawdzona osobno: strona z pinu z dodanym `computeVertexNormals()` rysuje ten cień (port z `true` wobec niej: link@18,13>19,13 0,73, oasis@6,5 0,25), a jej klatki medium roads i herd_oasis są równe pinowi bajt w bajt. Mechanizm NaN pozostaje odczytem z kodu shadera i tak jest opisany w README.
   - Mutacja `true` w każdym z pięciu wierszy osobno czerwieni test tabeli i test pikselowy `merged_decor_casts_but_shows_no_shadow` (left 1296, right 0).
   - Zmienionych klatek high: 41 z 51 (38 z 47 dawnych wobec bazy i 3 z 4 nowych wobec stanu z `true`). W każdej MAE całej klatki spada i SSIM rośnie. Medium: 0 zmienionych.
   - Dodatkowe sprawdzenie: złoża poniżej 7 siatek web nie scala, ale `styleResources.ts` i `ulepszenia-modele-p3b.ts` nie ustawiają dla złóż receiveShadow, więc `deposit:` = false jest poprawne także tam.
2. **NAPRAW, wykonane.** `camp:` ma własny wiersz (true, false), wyjątek w gpu_web_compare.rs usunięty, komentarz poprawiony. Scena camps w high: MAE 0,591 → 0,570, PASS. Mutacja wiersza czerwieni oba testy.
3. **NAPRAW, wykonane w plikach repo.** Sekcja README „Shadows on merged decor” istnieje. Tabele czterech nowych scen (50 ROI w obu jakościach i 100 negatywów) oraz zamaskowane wartości pełnej klatki 51 scen zgadzają się z moim pomiarem. Wartości nowych scen w yml zgodne. Sprostowania w raporcie Obrony nie sprawdzałem: katalog raportów jest poza zakresem mojej oceny.
4. **NAPRAW, wykonane.** Asercja jest w models.rs:138. Po przestawieniu trzeciej galery na 7,12 test pada w tym miejscu (left Morze, right PlytkieMorze).

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Najwyżej cztery nowe sceny na końcu list; wymagane obiekty; web rysuje funkcjami z pinu | `git diff` list SCENES, ROI_SCENES i yml: dopisane na końcu relief_objects, galley, herd_oasis, roads. Miasto i cud na wzgórzu i górze, trzy galery, krowa i świnia, dwie oazy i wydma, drogi: prosta, zakręty, rozgałęzienia, skrzyżowanie czterech ramion. `entry.ts` woła `res.hideDecorAtHex` z pinu, bez kopii. Klatki web i Rust obejrzane obok siebie | spełnione |
| K2a. PASS w medium i high, progi bez zmian | `run.sh` all medium rc 0, all high rc 0, 51 z 51 PASS w obu; diff `compare.mjs` wobec bazy pusty. Najniższe SSIM ROI nowych scen: 0,9384 (hull@8,14, medium) i 0,9543 (cow@5,4, high), próg 0,90 | spełnione |
| K2b. ROI z geometrii na każdy obiekt | 50 ROI: relief_objects 16, galley 6, herd_oasis 7, roads 21 | spełnione |
| K2c. checkDrawOrder bez wrong i webOnly; lista high CI | wrong 0, webOnly 0 w czterech scenach w obu jakościach; pary nakładające się: 10 / 44 / 0 / 0. Cztery sceny są na liście high | spełnione |
| K3a. Negatywy w obu jakościach, każdy obiekt osobno, bryła pod modelem, brak połączenia drogi | 100 przebiegów (50 etykiet, DROP_LABEL / KEEP_DECOR, medium i high): 100 razy rc 1, każdy z FAIL własnego ROI, wartości równe tabeli README | spełnione |
| K3b. Czego obraz nie wykrywa: wypisane i pilnowane testem liczbowym | README wymienia staw oazy, szczegóły krowy i świni, cienie na drogach i oazach, galery z jednej strony. Mutacje: nawinięcie stawu czerwieni decor_web_parity, wymiar w zwierzeta.rs:918 improvements_web_parity, wymiar w galera.rs:154 unit_core_web_parity, receive = true test pikselowy | spełnione |
| K4. Wada portu naprawiona u źródła, z testem czerwieniejącym po mutacji | Zarzut 1: tabela flag w effects.rs; 5 mutacji, 5 razy czerwono | spełnione |
| K5. Klatki 47 dotychczasowych scen identyczne albo wykazane jako bliższe webowi | Własny przebieg bazy i stanu końcowego: medium 47 z 47 identycznych bajtowo; high 38 zmienionych, 38 bliżej weba, 0 gorszych; klatki web identyczne. Lista niżej | spełnione |
| K6. README, komentarze yml i liczby scen zgodne ze stanem | Porównanie skryptem z metrics.json: brak rozbieżności; 51 scen w README, yml i `run.sh --list-scenes` | spełnione |
| Reguła przeciw samooszukiwaniu | W negatywach najmniej 46 pikseli ROI różni się o ponad 48 poziomów (pig@5,4, high). Najmniejszy zapas negatywu do progu SSIM: 0,0615 (unit@10,14, high) | spełnione |
| Bramki | fmt, clippy (oba), check-reference.sh, actionlint, `git diff --check`: rc 0. Testy bez cech: 840 zdanych, 0 błędów, 2 pominięte. Z cechą gpu: 976 zdanych, 0 błędów, 3 pominięte, SKIPPED 0 | spełnione |

Zmienione klatki high z dawnych 47 scen (wszystkie bliżej weba): animals, borders, borders_multi, camps, cities, cities-size, city_okolica, clouds, coast, culture_religion_range, fog, fog_edge, fog_objects, general_ring, general_ring_far, hills, improvements, large, metals, move_range, resources, rivers, selection, shore, small_objects, terrain, unit_march, unit_moved, units, units_era, units_era_b, units_era_c, villages, wonders, wonders_b, wonders_c, wonders_d, worker_fields. Bez zmian: clouds_low, clouds_medium, sześć scen labels_*, token_signs. Z nowych zmieniły się galley, herd_oasis i roads.

Nie zmierzone ponownie:
- kolumna „web px” w README (piksele weba powyżej 8 poziomów po usunięciu obiektu) i zdanie o 0 pikseli stawu w medium. Wymagałyby osobnych wariantów strony web; zamiast nich podaję liczbę pikseli z negatywów po stronie Rust;
- negatywy dawnych scen w high, których wartości w README odświeżyła Obrona (poza kryteriami końca);
- `src-tauri cargo test --features gpu3d`: warunek nie zaszedł, publiczne API renderera się nie zmieniło.

TESTY: jak w tabeli; pomiar w świeżym worktree na aaaacaa23 i drugim na bazie.
BLOKADY: brak.
UWAGA PORZĄDKOWA: przez błąd w moim poleceniu powstał pusty plik `/a.sh` (0 bajtów, poza repo). Jego usunięcie zablokowało zabezpieczenie środowiska, więc został; może go usunąć człowiek. Worktree kontroli, .target i pliki robocze usunięte.
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
