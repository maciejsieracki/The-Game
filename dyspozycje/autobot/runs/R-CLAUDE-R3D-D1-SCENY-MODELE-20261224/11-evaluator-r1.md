STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-MODELE-20261224
GOAL: Miasto i cud na wzgórzu i górze, galera na wodzie, trzoda świń, oaza z wydmami oraz sieć dróg z rozgałęzieniami mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high.

## Werdykt

Sceny, ROI i negatywy są prawdziwe: odtworzyłem wszystkie liczby Operatora, które mierzyłem. Nieprawdziwe jest jednak zdanie z raportu „Nie znalazłem wady portu w żadnym z tych modeli”. Nowe sceny pokazują w high systematyczną różnicę: port rzuca cień na drogi i oazy, a web nie. Mieści się w progach, więc bramka jej nie zgłasza. Obrona powinna ją naprawić przed Final Control.

## Ustalenia

1. **`src/gpu/effects.rs:504-506` i `:516` (oraz tabela w `tests/gpu_shadow_flags.rs:177-179`, `:186`): w high port daje cień na `improvement:`, `deposit:`, `village:` i `oasis#`, a web nie.**
   - Przyczyna: `mergeDecor.ts:143-144` ustawia `receiveShadow = true`, ale scalona siatka nie ma atrybutu `normal`. W three 0.169 `shadowmap_vertex` liczy `normalize(0)`, a wynik mnoży przez `shadowNormalBias` = 0. Najpewniej powstaje NaN i test zakresu mapy cienia odpada. Mechanizm wynika z kodu shadera, skutek jest zmierzony.
   - Objaw: Rust jest na drogach ciemniejszy, średnio do 5,4 poziomu w ROI (`link@18,13>19,13`). W medium, gdzie cieni nie ma, ta sama różnica wynosi około 0,1.
   - Dowód A, po stronie weba: kopia pinu, w której scalona siatka dostała atrybut `normal`, rysuje cień i zgadza się z portem. W medium jej klatki są identyczne z pinem.
   - Dowód B, po stronie portu: cztery wiersze z `receive = false` (próba w moim worktree, cofnięta). `run.sh` all high ma rc 0, zmienia się 41 z 51 klatek Rust i w każdej MAE spada, a SSIM rośnie.
   - SwiftShader też nie rysuje tego cienia, więc to nie jest cecha samego llvmpipe.

   | high, MAE | jest | web z `normal` | port z poprawką |
   |---|---|---|---|
   | roads, cała klatka | 0,79 | 0,49 | 0,50 |
   | link@19,10>20,10 | 3,33 | 0,25 | 0,28 |
   | link@18,13>19,13 | 4,45 | 0,73 | 0,79 |
   | herd_oasis, cała klatka | 0,56 | 0,44 | 0,44 |
   | oasis@6,5 | 0,80 | 0,25 | 0,25 |

   Oczekiwana poprawka: `receive = false` w tych czterech wierszach, z przyczyną w komentarzu (rzucanie cienia bez zmian); ta sama zmiana w tabeli testu. Do tego test, który czerwienieje po przywróceniu `true`, najlepiej na pikselach, bo progi ROI tego nie wykryją. Pliki są w allowliście („flagi cienia”). Według kryterium 5 trzeba wypisać zmienione klatki high i pokazać, że są bliżej weba; w medium zmiany nie powinno być.
2. **`tests/gpu_web_compare.rs:3890-3893`: `camp:` korzysta z reguły zapasowej z tym samym błędnym założeniem („both flags are set”).** Web scala obóz tak samo. Oczekiwana poprawka: obóz w scenie `camps` też bez odbioru cienia i poprawiony komentarz.
3. **`tools/web_compare/README.md`, sekcja „Models without a scene”, komentarz high w `rust-renderer.yml` i raport: po poprawce trzeba zmierzyć high od nowa.** Dotyczy tabel `roads`, `herd_oasis` i `galley`, tabel starszych scen, których klatki się zmienią, i najgorszych wartości. W README dopisać przyczynę z punktu 1, w raporcie Obrony sprostować zdanie o braku wady portu.
4. **`tests/gpu_web_compare/models.rs:136-137` (drobne): asercja terenu nie obejmuje trzeciej galery (10,14),** choć komentarz przy `GALLEY_HEXES` deklaruje płytką wodę. Dopisać `PlytkieMorze` dla `GALLEY_HEXES[2]`.

## Kryteria końca

| nr | ocena | pomiar własny |
|---|---|---|
| 1 | spełnione | cztery sceny na końcu list; web woła `hideDecorAtHex` zwrócone przez `buildScene` pinu i istniejące ścieżki, bez kopii modeli |
| 2 | spełnione | 51 z 51 PASS w medium i high; `wrong` 0 i `webOnly` 0 we wszystkich 102 przebiegach; lista high w yml uzupełniona |
| 3 | spełnione | 100 z 100 negatywów rc 1 z własnym ROI, cała klatka za każdym razem w progach |
| 4 | brak różnicy ponad próg | jest wada poniżej progu, punkt 1 |
| 5 | spełnione | 188 z 188 plików (47 scen, web i Rust, obie jakości) identycznych z bazą |
| 6 | spełnione | liczby scen zgodne; 50 z 50 wierszy tabel ROI w README równych moim pomiarom |

## Pozostałe sprawdzenia

- Zakres: 7 plików względem bazy 18a265115, wszystkie z allowlisty; `renderer/src`, progi i kamery starych scen bez zmian. Cały diff przeczytany.
- Liczba pikseli weba: miasta, cuda, żetony i kadłuby galer zmierzone w obu jakościach, wszystkie równe raportowi. Dla bryły, brzegu i lasu sprawdziłem tylko wszystkie trzy odkryte naraz (2278–5512 px w ROI). Dla dróg, stad, oaz i wydmy nie powtarzałem tego pomiaru.
- Trzy testy liczbowe (staw, świnia, galera) czerwienieją po mutacjach podanych przez Operatora.
- Staw oazy: kolejność wierzchołków w `tafla` rzeczywiście daje normalną w dół, więc uwaga Operatora o wadzie weba jest trafna. Port ją wiernie powtarza.
- Klatki obejrzane w high: obiekty są czytelne i na swoich miejscach. Zwierzęta są małe (48–138 px), co raport podaje wprost.

ZMIANY/COMMIT: brak zmian; oceniony 5d75ffac17f76f40465f7098cd1025523d8bf06a

## TESTY

| bramka | wynik |
|---|---|
| `cargo fmt --check` | rc 0 |
| clippy `-D warnings`, bez cech / `gpu` | rc 0 / rc 0 |
| `cargo test --all-targets` bez cech | 840 passed, 0 failed, 2 ignored |
| to samo z `gpu`, `--test-threads=1` | 975 passed, 0 failed, 3 ignored, 0 SKIPPED |
| `run.sh` all medium / all high | rc 0 / rc 0 |
| `run.sh` all medium / all high na bazie | rc 0 / rc 0 |
| `WEB_COMPARE_DROP_OBJECT=1`, 4 sceny, medium | FAIL w każdej |
| `check-reference.sh`, actionlint, `git diff --check` | rc 0 |

`src-tauri` nie uruchamiałem: API renderera bez zmian. Czasu joba na GitHub (limit 45 minut, 4 sceny więcej w każdej jakości) nie da się sprawdzić bez push. Worktree Evaluatora i `.target` usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (punkty 1–4), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
