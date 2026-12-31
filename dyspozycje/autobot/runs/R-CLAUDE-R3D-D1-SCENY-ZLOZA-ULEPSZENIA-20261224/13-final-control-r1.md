STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224
GOAL: Każdy model złoża i ulepszenia, który gracz może zobaczyć na mapie, ma dowód obrazowy zgodności z webem, a brak dowolnego z nich czerwieni bramkę.

## Werdykt

Wszystkie trzy zarzuty były trafne i są naprawione na `bac198b6b`. Nie ma ustaleń do kolejnej rundy. Dwie uwagi niżej nie blokują integracji.

## Orzeczenie per zarzut

Tu NAPRAW znaczy: zarzut zasadny. Wszystkie trzy poprawki są już w ocenianym stanie, nic nie zostało do zrobienia.

1. **NAPRAW, wykonane.** Web zostawia `Nakladka.Las` i wpisuje `hex.zloze` (`gen-helpers.ts:12329-12338`), rysuje `case 'glina'` w `styleResources.ts`. Scena `map_forest` (`catalog.rs:206-222`) ma glinę pod lasem na płaskim i wzgórzu, miedź, złoto i cynę na wzgórzu, sól na obu terenach oraz gliniankę i kopalnię miedzi na lesie. Każdy z tych negatywów jest czerwony w obu jakościach, a wartości SSIM zgadzają się z odpowiedzią co do czwartego miejsca. Ramię `"glina"` zwracające `None` przerywa test w medium i high („marker on (14, 7)"). Żelaza pod lasem nie ma, bo powstaje tylko na górach, a tam nie ma lasu (`isForestEligibleTerrain`).
2. **NAPRAW, wykonane.** `zloze='owce'` i `'bydlo'` mają ROI w `map_forest`: bez owiec 0,4025 / 0,3798, bez bydła 0,5031 / 0,5244 (medium / high). Mutacja każdego ramienia przerywa test w obu jakościach („marker on (17, 6)" i „(17, 7)"). `BASE_DEPOSIT_RULES` pinu nie ma reguły dla tych kluczy, więc opis „tylko z wczytanej mapy" jest prawdziwy.
3. **NAPRAW, wykonane.** SSIM bez obiektu, medium / high: sól na wzgórzu 0,7460 / 0,7507, sól na górze 0,6438 / 0,6933, droga brukowana na górze 0,6302 / 0,6270 i na wzgórzu 0,5814 / 0,5676. Wszystkie czerwone. Maska dróg w teście odpowiada `computeRoadMask` (`road-network.ts`); obie klatki pokazują te same ramiona dróg.

## Kryteria końca

Polecenia uruchamiano z `rust-port/renderer` w świeżym worktree na `bac198b6b`; bazę mierzono w osobnym worktree na `22658678e`.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Każdy wiersz tabeli ma ROI w medium i high albo powód z plik:linia | Tabela README porównana z pinem: `BUILDERS` (`robloxImprovements.ts:388`), `styleResources.ts`, `BASE_DEPOSIT_RULES`, reguły budowy (`improvement-build.ts:1062-1264`), ukrywanie dekoru (`main.ts:16877-16946`). Brakującego klucza nie znalazłem. Warianty bez własnego ROI i klucze spoza mapy mają podany powód | spełnione |
| 2. Brak każdego nowego modelu czerwieni jego ROI, poprawna scena przechodzi, progi bez zmian, marginesy w README | `WEB_COMPARE_DROP_LABEL` dla każdego obiektu + `compare.mjs`: 91/91 czerwone w medium i 91/91 w high. `run.sh` z `WEB_COMPARE_SCENES=all`: 62/62 PASS w obu jakościach. `git diff` na `compare.mjs` i `src/`: pusty. Najwęższy negatyw: wyrab@13,8 0,8776 / 0,8806 (próg 0,90) | spełnione |
| 3. Brak samych owiec i samej farmy na wzgórzu czerwieni bramkę w obu jakościach | Farma: `hills` z `WEB_COMPARE_DROP_INDEX=3` 0,6765 / 0,6623 FAIL; `map_flattened` farma@14,7 0,4930 / 0,4919 FAIL. Owce: `map_hills` owce@15,8 0,5658 / 0,6040 FAIL. W samej scenie `hills` brak owiec nadal przechodzi (0,9749 / 0,9656); łapie go `map_hills` | spełnione |
| 4. Zamiana modelu w grupie czerwieni ROI (kopalnie, zwierzęta, fort i posterunek) | `WEB_COMPARE_SWAP_LABEL`: 89/94 czerwone w każdej jakości. Pięć zielonych to wyłącznie kopalnia miedzi zamieniona z kopalnią żelaza; web buduje obie przez `buildKopalnia()`. Test danych `mine_keys_keep_their_layer_and_only_copper_and_iron_share_a_model`: ok | spełnione |
| 5. Znalezione różnice portu naprawione w rendererze, z pomiarem przed i po | W scenach nie ma różnicy modeli: wszystkie ROI przechodzą, `src/` bez zmian. Poprawka sceny `hills`: brak farmy 0,9366 / 0,9400 (raport 10) wobec 0,6765 / 0,6623 teraz. Znacznika trwającej wycinki port nie rysuje; `git grep` nie znajduje pola w `view-model`, więc w rendererze nie da się tego naprawić | spełnione w zakresie allowlisty, uwaga 1 |
| 6. Mało nowych scen, stare klatki identyczne z bazą, przyrost czasu podany | 5 nowych scen na 91 obiektów. `cmp` 57 scen z bazą w obu jakościach: `rust.png` i `web.png` różnią się tylko w `hills` (zmiana celowa, opisana), `scene.json` identyczny wszędzie. Przyrost lokalny: 22 s w medium i 29 s w high na pięć scen | spełnione lokalnie, czas w CI niżej |

Nie do zmierzenia tutaj: przyrost czasu na GitHubie, bo gałąź nie jest wypchnięta. Podany czas jest lokalny, z obciążonej maszyny.

## Uwagi (bez kolejnej rundy)

1. Znacznik trwającej wycinki. Web rysuje `wyrab` przez wszystkie tury wycinki (`spawnClearingMesh`, `main.ts`), port nie rysuje nic. Potrzebne jest pole w view-model i silniku, czyli pliki spoza allowlisty. Do wpisania przez orkiestratora jako osobny temat. Sam model jest zgodny z webem (ROI w `map_flat` i `map_hills`).
2. Najwęższe negatywy to wyrab@13,8 (margines 0,0224 / 0,0194) i cyna na górze (0,0399 / 0,0305). Są czerwone, ale warto na nie patrzeć przy zmianach rasteryzatora.

## ZMIANY/COMMIT

Oceniany commit: `bac198b6bf4ff63f3cbded8347ccfd20a6935dc9`. Merge-base z bazą: `22658678eaffa568310da4b5e54a0108f8917391`. Osiem plików, wszystkie z allowlisty (7 roboczych i `00-dispatch.md`). Final Control nie zmienił kodu i nic nie zatwierdził.

## TESTY

| bramka | wynik |
|---|---|
| fmt --check, clippy -D warnings bez cech i z gpu (1.100.1) | OK |
| cargo test bez cech | 853 passed, 0 failed, 2 ignored |
| cargo test z gpu, --test-threads=1 | 996 passed, 0 failed, 3 ignored, 0 SKIPPED |
| cargo +1.88 check z gpu | OK |
| run.sh, wszystkie sceny, medium i high | 62/62 i 62/62 |
| actionlint `rust-renderer.yml` (z shellcheck), git diff --check | OK / OK |
| bramki-przed-push, szybkie | 8 zielonych, 0 czerwonych; skrypt pominął actionlint, uruchomiłem go osobno |
| src-tauri gpu3d, `rust-port/client` | nie uruchomiono: dispatch wymaga ich po zmianie `src/`, a `src/` jest bez zmian |

Przebieg: ta kontrola została raz przerwana i wznowiona. Pełne przebiegi, clippy, cargo test, 91 negatywów i 94 zamiany pochodzą z logów pierwszego podejścia na tym samym SHA; przeczytałem je i przeliczyłem. Po wznowieniu powtórzyłem fmt, sześć scen (pięć nowych i `hills`) w obu jakościach, negatywy owiec i farmy w `hills` oraz trzy mutacje `zasoby.rs`. Klatki powtórzonych scen wyszły bajtowo te same. Obie strony `map_forest` i `map_flattened` obejrzałem: bez widocznych różnic.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora; osobny temat na znacznik wycinki
DEPLOY/PUSH: NIE WYKONANO
