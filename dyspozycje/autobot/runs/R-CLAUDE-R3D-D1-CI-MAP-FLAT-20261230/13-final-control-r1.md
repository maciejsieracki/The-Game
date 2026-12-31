# Final Control, runda 1: R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230

STATUS: PASS-WITH-NOTES (defenseNeeded = true, poprawka tylko w komentarzu i README)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230
GOAL: krok web compare w CI zielony, a ROI nadal wykrywa brak lub zły model złoża.

## Werdykt

Naprawa działa i usuwa przyczynę. Odtworzyłem czerwony wynik CI z Mesa 26.2.4, a po zmianie ten sam układ jest zielony. Kryteria 1-5 są spełnione.

Jedna teza w wytworze jest fałszywa: "żaden ROI soli nie sięga pasa dwóch kolorów" (komentarz w kodzie, README, commit). Wniosek praktyczny (ROI soli mają zapas) jest prawdziwy, ale zapisane uzasadnienie nie. To jedyne ustalenie.

## Zarzuty

Brak zarzutów do rozstrzygnięcia, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Stan i zakres

- Stan 7858043d49e6c824bc71cd7983395f231f18bee5, merge-base z bazą = 93d08ccf9fa1a8b99fbe2ecf1c37e2dbe0dec1f7 (baza z dispatchu).
- 3 pliki, wszystkie w allowliście: `00-dispatch.md` (katalog runu), `rust-port/renderer/tests/gpu_web_compare/catalog.rs`, `rust-port/renderer/tools/web_compare/README.md`.
- `src/`, `.github/`, `gra/`, progi, ROI i kamera bez zmian.
- `git diff --check` czysty. `git merge-tree` z lokalnym wip 017eafde0: rc 0.

## Metoda pomiaru

- Świeże detached worktree stanu i bazy.
- Mesa z CI: paczki Ubuntu resolute `mesa-vulkan-drivers 26.2.4-1ubuntu1~26.04.1` z LLVM 22.1.2, rozpakowane do osobnego katalogu root i uruchamiane przez `bwrap`. Lokalna Mesa to 25.2.8.
- CI używa wariantu amd64v3 tych paczek, ja amd64. Mimo to liczby bazy są identyczne z logiem CI.
- Log czerwonego runu 52810260896 (job 163469898664). Artefaktu z klatkami nie pobrałem: proxy odrzuca host magazynu artefaktów (403).

## Tabela kryteriów

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Mechanizm udowodniony liczbami z obu środowisk | Baza pod Mesa 26.2.4: `diff` linii ROI/MASKED/RESULT `map_flat` z logiem CI jest pusty (30/30 linii, medium i high). `zloze_sol@16,7#1` = 0.8906 (26.2.4) wobec 0.9973 (25.2.8). W tym ROI różni się 1 piksel (367,185): web i 25.2.8 = 110,157,55, 26.2.4 = 46,106,22 | spełnione |
| K2. Usunięta przyczyna; progi i ROI bez zmian | `git diff`: jedna pozycja `FLAT_ITEMS` `metal(Laka,"sol")` na `metal(Rownina,"sol")`. `compare.mjs` i testy ROI bez zmian. Po zmianie `#1`: 0 różnych pikseli między 25.2.8 i 26.2.4. Test syntetyczny (cały pas na granicy kolorów przemalowany): najgorszy ROI soli 0.9538 (`#2`); na bazie `#1` 0.8819 i `#4` 0.8424 | spełnione |
| K3. Negatywy `map_flat` czerwone (brak i podmiana) | `WEB_COMPARE_DROP_LABEL=zloze_sol@16,7` oraz `SWAP_LABEL` na cyna, miedz, zelazo, zloto, glina; Mesa 26.2.4, medium i high: wszystkie 5 ROI FAIL w każdym z 12 przebiegów. Najwyższe SSIM negatywu 0.6550 (medium i high, brak i podmiana). Brak soli pod 25.2.8: też 5/5 FAIL. Żadna inna ROI nie pada | spełnione |
| K4. `run.sh all` medium i high rc 0; marginesy; pozostałe klatki | `WEB_COMPARE_SCENES=all` medium: rc=0, 66 scen. Lista kroku high z `WEB_COMPARE_QUALITY=high`: rc=0, 66 scen. Marginesy niżej. Zmienia się tylko klatka `map_flat`: `FLAT_ITEMS` jest użyte wyłącznie dla `FLAT` (catalog.rs:233). Klatek innych scen nie porównywałem piksel w piksel z bazą | spełnione |
| K5. Ryzyko środowiska CI opisane i sprawdzone | Commit i README podają Mesa 26.2.4 wobec 25.2.8. Odtworzone niezależnie (wyżej). Stan po zmianie pod 26.2.4: `map_flat` medium i high `RESULT ... PASS`. W logu CI jedyną sceną ponad progami była `map_flat` w medium | spełnione |

## Marginesy SSIM po zmianie (próg 0.90)

| ROI `map_flat` `zloze_sol@16,7` | medium 25.2.8 | medium 26.2.4 | high 25.2.8 | high 26.2.4 |
|---|---|---|---|---|
| #0 | 0.9948 | 0.9948 | 0.9749 | 0.9749 |
| #1 | 0.9947 | 0.9947 | 0.9850 | 0.9850 |
| #2 | 0.9878 | 0.9728 | 0.9717 | 0.9656 |
| #3 | 0.9964 | 0.9964 | 0.9703 | 0.9703 |
| #4 | 0.9422 | 0.9372 | 0.9812 | 0.9837 |

- Najniższy ROI złoża w scenie, medium / high (25.2.8): `map_flat` 0.9285 / 0.9150 (`zloze_rudy@14,6`), `map_forest` 0.9749 / 0.9226, `map_hills` 0.9752 / 0.9149, `map_mountains` 0.9731 / 0.9542.
- `farma@15,8` przejęła granicę łąka/równina: medium 0.9391 (25.2.8), 0.9573 (26.2.4); high 0.9759 / 0.9691.
- Wiersze tabeli README dla `farma@15,8` i `zloze_sol@16,7` zmierzyłem ponownie (obecny i brak obiektu): zgodne. Tabela README nie ma kolumn podmiany.

## Bramki

| Bramka | Wynik |
|---|---|
| `cargo +1.100.1 test --locked --all-targets` | rc 0, 854 passed, 0 failed, 2 ignored |
| to samo `--features gpu`, `--test-threads=1` | rc 0, 999 passed, 0 failed, 3 ignored, brak SKIPPED |
| clippy `-D warnings`, bez cech i z gpu | rc 0 / rc 0 |
| `cargo +1.88.0 check --all-targets`, bez cech i z gpu | rc 0 / rc 0 |
| `cargo fmt --check` | rc 0 |
| `actionlint` (v1.7.7) na rust-renderer.yml | rc 0 |
| `check-web-compare-high.mjs` | 66/66, rc 0 |
| `rust-testy-po-lint.mjs` | 0 naruszeń |
| `bramki-przed-push.mjs --base 93d08ccf9` | szybkie zielone: git-diff-check, i18n-kod-en, web-compare-lokalnie-testy |
| `check-reference.sh` | brak sterownika = błąd, OK |

Nie uruchamiałem bramek src-tauri i client: dispatch wymaga ich po zmianie `src`, a `src` się nie zmienił.

## Kryteria niemierzalne

- Zielone CI (GOAL): potwierdzi dopiero wypchnięcie. Nie twierdzę, że CI jest zielone.

## Ustalenia

1. `rust-port/renderer/tests/gpu_web_compare/catalog.rs:134-135` i `rust-port/renderer/tools/web_compare/README.md:1903-1908`: teza "żaden ROI soli nie sięga pasa dwóch kolorów" jest fałszywa.
   - Równina ma w webie 5 dyskretnych odcieni (`gra/src/render/scene.ts:207-208`, wybór `:2331-2335`, pin 07d2fbd72).
   - Heks soli ma 101,149,47, sąsiedzi 110,157,55 i 94,143,42. ROI `#0`, `#1`, `#2`, `#4` zawierają granice odcieni; tylko `#3` nie ma żadnej.
   - W `#2` Mesa 26.2.4 nadal rysuje 6 pikseli pasa inaczej niż web i 25.2.8 (np. (394,155): 94,143,42 wobec 110,157,55).
   - Poprawka (po angielsku): żaden ROI soli nie styka się z pasem łąka/równina; zostają tylko pasy odcieni równiny (różnica luminancji około 6-15, wobec około 45-53 dla łąki), które nie zbijają ROI poniżej progu (najgorszy przypadek syntetyczny 0.954). Regułę na końcu akapitu README doprecyzować: za ROI ma być jeden typ terenu, odcienie tego typu są dopuszczalne.
   - Commit ma to samo zdanie. Historii nie trzeba przepisywać, wystarczy sprostowanie w commicie poprawki.

## Informacja poza zakresem (nie do naprawy w tym temacie)

Ten sam test syntetyczny daje poniżej 0.90 dla `zloze_rudy@14,6` (0.885), na bazie i po zmianie tak samo. Zmierzone wartości przechodzą (0.915-0.995). To skrajne założenie, nie zaobserwowany wynik.

## Kontrakt

ZMIANY/COMMIT: 7858043d49e6c824bc71cd7983395f231f18bee5 na claude-wip/d1-ci-map-flat. Final Control nie zmieniał kodu i nie commitował.
TESTY: jak w tabelach wyżej.
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: poprawka ustalenia 1 (tylko komentarz i README, bez nowych pomiarów web compare; po niej fmt, i18n-kod-en, git diff --check), potem integracja i wypchnięcie -fc, które potwierdzi CI.
DEPLOY/PUSH: NIE WYKONANO
