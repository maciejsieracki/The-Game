STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224
GOAL: Każdy model złoża i ulepszenia, który gracz może zobaczyć na mapie, ma dowód obrazowy zgodności z webem, a brak dowolnego z nich czerwieni bramkę.

## Wynik

- Wszystkie trzy zarzuty Evaluatora są trafne i naprawione.
- Doszła jedna scena, `map_forest`, a wolne heksy trzech dotychczasowych scen zostały zajęte. Razem jest 5 scen i 91 obiektów (było 62).
- Brak każdego z 91 obiektów osobno czerwieni jego ROI w medium i w high. Poprawne sceny przechodzą. Progi i `src/` są bez zmian.
- Port zgadza się z webem także w nowych wariantach. Nie znalazłem różnicy.
- Przy okazji wyszedł błąd rundy 1, którego Evaluator nie zgłosił: glina na wzgórzu w `map_hills` nie miała żadnego ROI, choć tabela podawała tę scenę jako dowód. Naprawione (niżej).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Złoża pod lasem (`catalog.rs:206-222`, scena `map_forest`), SSIM ROI bez obiektu, medium / high:

| obiekt | brak obiektu |
|---|---|
| glina pod lasem, płaskie (zloze_glina@14,7) | 0,5888 / 0,6294 |
| glina pod lasem, wzgórze (zloze_glina@15,8) | 0,5597 / 0,5759 |
| miedź pod lasem, wzgórze (@16,7) | 0,6607 / 0,7081 |
| złoto pod lasem, wzgórze (@16,6) | 0,5964 / 0,5589 |
| cyna pod lasem, wzgórze (@14,6) | 0,7094 / 0,7353 |
| sól pod lasem, płaskie (@16,5) i wzgórze (@16,8) | 0,6614 / 0,7201 i 0,7411 / 0,7400 |
| glinianka na lesie, płaskie (@15,5) i wzgórze (@15,7) | 0,7345 / 0,7050 i 0,3842 / 0,4124 |
| kopalnia miedzi na lesie, wzgórze (@15,6) | 0,6810 / 0,6798 |

   Ta sama scena ma na lesie także stadninę, warzelnię, posterunek, drogę, lamę oraz farmę z bydłem. Mutacja Evaluatora (ramię `"glina"` w `zasoby.rs` zwraca `None`) przerywa teraz test sceny `map_forest` w obu jakościach.
2. PRZYJMUJĘ. `zloze = 'owce'` i `zloze = 'bydlo'` mają ROI w `map_forest` (`catalog.rs:214`, `:218`). Bez owiec 0,4025 / 0,3798, bez bydła 0,5031 / 0,5244. Mutacja każdego z tych dwóch ramion też przerywa test w obu jakościach. Żadna reguła pinu nie tworzy tych kluczy (`gen-helpers.ts:12130-12201`), więc mogą przyjść tylko z wczytanej mapy.
3. PRZYJMUJĘ. SSIM bez obiektu, medium / high:

| obiekt | brak obiektu |
|---|---|
| sól na wzgórzu (`map_hills` @16,6) | 0,7460 / 0,7507 |
| sól na górze (`map_mountains` @18,5) | 0,6438 / 0,6933 |
| droga brukowana na górze (`map_flattened` @16,6) | 0,6302 / 0,6270 |
| droga brukowana na wzgórzu (`map_flattened` @16,7) | 0,5814 / 0,5676 |

   Dodałem też warianty, których raport rundy 1 nie sprawdzał: sól, glinę, drogę i fort na pustyni oraz wyrąb na wzgórzu.

## Znaleziony błąd rundy 1

Bryłki złoża mniejsze niż 8 px nie dostają ROI. Glina na wzgórzu i sól na wzgórzu lub górze mają wyłącznie takie bryłki, więc obiekt po cichu zostawał bez ROI. Teraz taki znacznik ma jeden ROI wokół całości (`catalog.rs:401`). Glinę na wzgórzu przeniosłem z @14,7 na @17,7: na starym heksie zasłania ją jej własne wzgórze i brak gliny przechodził (0,9188 w medium).

Druga poprawka dotyczy testu: sceny nie podawały maski dróg, więc sąsiednie drogi rysowały się w porcie jako osobne placyki. W grze maskę wylicza silnik. Test liczy ją teraz tak jak web (`computeRoadMask`), dzięki czemu widać też ramiona dróg przechodzące między górą a wzgórzem.

## Uzupełnienie tabeli (a)

Pełna tabela i marginesy wszystkich 91 obiektów są w README, sekcja „Deposits and improvements". Wiersze nowe lub zmienione względem raportu 10:

| klucz | wariant osiągalny w grze | scena |
|---|---|---|
| zloze glina | pod lasem: płaskie, wzgórze | `map_forest` |
| zloze miedz, zloto, cyna | pod lasem: wzgórze | `map_forest` |
| zloze sol | płaskie; wzgórze; góra, pustynia; pod lasem płaskie i wzgórze | `map_flat`; `map_hills`; `map_mountains`; `map_forest` |
| zloze konie | pod lasem na równinie; także na nowej mapie, nie tylko ze starego zapisu, jak podał raport 10 | `map_flat` |
| zloze owce, bydlo | tylko z wczytanej mapy | `map_forest` |
| ZlozeGliny | płaskie, wzgórze, góra, pustynia | `map_flat`, `map_hills`, `map_mountains` |
| farma, bydlo na lesie | stary zapis, kępa drzew ukryta | `map_forest` |
| glinianka na lesie | płaskie, wzgórze | `map_forest` |
| stadnina, warzelnia_soli, posterunek, droga na lesie | płaskie | `map_forest` |
| kopalnia_miedzi, lama na lesie | wzgórze | `map_forest` |
| droga, fort | pustynia | `map_mountains` |
| droga_brukowana | płaskie; wzgórze, góra | `roads`; `map_flattened` |
| wyrab | las na płaskim i na wzgórzu | `map_flat`, `map_hills` |

Bez własnego ROI, bo web idzie tą samą ścieżką z tym samym modelem co wariant sprawdzony:
- Pozostałe klucze na pustyni oraz glina i sól na lądzie polarnym: ta sama wysokość płaskiego lądu (`mapRenderStyle.ts:192-197`), a rzeźbę mają tylko wzgórza i góry (`mapRenderStyle.ts:1111-1125`).
- Kopalnie złota i cyny oraz kamieniołom na zalesionym wzgórzu: wzgórze i las zostają, jak przy kopalni miedzi (`relief-preserving-improvements.ts`).
- Warzelnia, fort, posterunek i drogi na zalesionym wzgórzu: `hideDecorAtHex` zostawia goły heks, jak przy gliniance (`main.ts:16877-16946`).
- Fort i droga brukowana na płaskim lesie: nic nie jest ukrywane, jak przy posterunku i drodze.
- Żelazo pod lasem nie powstaje: generator kładzie je tylko na górach, a na górach nie ma lasu (`gen-helpers.ts:12138-12140`, `:1555-1559`).

## ZMIANY/COMMIT

Commit `bac198b6bf4ff63f3cbded8347ccfd20a6935dc9` (gałąź `claude-wip/d1-sceny-zloza-ulepszenia`), 5 plików z allowlisty:
- `rust-port/renderer/tests/gpu_web_compare/catalog.rs`
- `rust-port/renderer/tests/gpu_web_compare.rs` (lista scen i opis)
- `rust-port/renderer/tools/web_compare/README.md`
- `rust-port/renderer/tools/web_compare/run.sh` (lista scen i opis)
- `.github/workflows/rust-renderer.yml` (lista high i opis)

## TESTY

| bramka | wynik |
|---|---|
| run.sh all, medium i high (62 sceny) | OK / OK |
| negatywy braku | 91/91 czerwone w każdej jakości |
| negatywy zamiany | 89/94 czerwone w każdej jakości |
| fmt --check, clippy -D warnings bez cech i z gpu (1.100.1) | OK |
| cargo test bez cech | 853 passed, 0 failed, 2 ignored |
| cargo test z gpu, --test-threads=1 | 996 passed, 0 failed, 3 ignored, bez pominięć „no GPU adapter" |
| cargo +1.88 check z gpu | OK |
| actionlint (rust-renderer.yml), git diff --check | OK / OK |
| i18n-kod-en, cargo-locked, msrv-spojnosc, rust-lint-coverage, ścieżki CI frontendu | zielone |

- Pięć zielonych zamian to kopalnia miedzi zamieniona z kopalnią żelaza. Web rysuje je tym samym modelem; pilnuje ich test danych z rundy 1.
- Najwęższy margines braku nadal ma wyrab@13,8: 0,0224 / 0,0194. Najniższy ROI poprawnej sceny: 0,9209 w medium (oboz_lowiecki@16,8) i 0,9149 w high (zloze_zelazo@15,7).
- Klatki obu stron czterech zmienionych lub nowych scen obejrzałem w high: bez widocznych różnic. Po oględzinach zamieniłem w `map_forest` miejscami glinę z glinianką na płaskim, żeby poprawny ROI nie leżał tuż przy progu (0,9018 w high). Pomiary, negatywy braku i pełne przebiegi są po tej zamianie; oględziny, zamiany modeli i trzy mutacje `zasoby.rs` sprzed niej.
- `map_forest` dodaje około 7-8 s na jakość na tej maszynie. Wszystkie pięć scen: około 32 s w medium i 39 s w high. Czasu na GitHubie nie zmierzyłem.

Zastrzeżenia:
- Heksy złóż w lesie i na górach dobrałem tak, by obiekt było widać. Wcześniej ustawiłem na wszystkich 16 heksach po kolei: miedź, glinę, złoto, cynę i sól pod lasem na wzgórzu oraz sól na wzgórzu i na górze bez lasu. Port zgadzał się z webem na każdym heksie (medium); na części z nich drzewa lub szczyt zasłaniają złoże i jego braku nie widać.
- Starych 57 scen nie porównywałem ponownie bajtowo z bazą; wszystkie przeszły progi. Commit nie zmienia `src/`, `entry.ts` ani ich kodu.
- Nie uruchomiłem bramek src-tauri i `rust-port/client` (`src/` bez zmian) ani bramek frontendu wymagających node_modules. Skrypt bramek kończy się przez to wynikiem „niepełny", bez czerwonych.

## BLOKADY

Brak. Znacznik trwającej wycinki (raport 10) nadal wymaga osobnego tematu poza allowlistą.

RUNDY: 1/5
NASTĘPNY KROK: ponowny Evaluator
DEPLOY/PUSH: NIE WYKONANO
