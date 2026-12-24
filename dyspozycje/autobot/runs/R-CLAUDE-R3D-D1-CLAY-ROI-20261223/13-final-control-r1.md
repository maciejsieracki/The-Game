# FINAL CONTROL r1: R-CLAUDE-R3D-D1-CLAY-ROI-20261223

STATUS: PASS-WITH-NOTES (uwagi nie wymagają poprawki przed integracją)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CLAY-ROI-20261223
GOAL: wiadomo z liczbami, dlaczego brak samego złoża gliny nie był wykrywany, i bramka go wykrywa bez zmiany progów.

## ZMIANY/COMMIT
Stan c9f13dd0860a3871eb5dc2fa81279ea63ba219c7, jeden commit na dispatchu f174569d, baza 88fc9bce. Zmienione pliki: `.github/workflows/rust-renderer.yml`, `rust-port/renderer/tests/gpu_web_compare.rs`, `rust-port/renderer/tools/web_compare/{README.md,run.sh}` oraz dispatch. Wszystkie są w allowliście. `compare.mjs` (progi MAE 8, BAD% 12, SSIM 0,90), `src/`, `gra/`, `src-tauri` i engine bez zmian. FC nie zmieniał kodu i nie commitował.

## ZARZUTY
Brak zarzutów, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 / 0 / 0).

## KRYTERIA KOŃCA (K1), pomiar własny na c9f13dd0
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Przyczyna dowiedziona | Render weba z pinu z obiektem i bez niego (`render-web.mjs`, usunięte złoże w `map.json`), różnica w starym ROI. Medium: glina 73 px (2,8 %), 8 z 36 okien, kontrast 52,3; miedź 60 px (3,8 %), 8 z 20, 42,8; ruda 8 px, 4 z 4, 44,5; owce 0 px. High: glina 368 px, 18 z 36, 10,8; miedź 362 px, 13 z 20, 7,9; ruda 69 px, 4 z 4, 4,9; owce 0 px. Maski: `partial=0` w tych ROI. | spełnione |
| 1a. Wada portu wykluczona | Z 73 px gliny 71 jest w porcie identycznych (medium). ROI gliny w kadrze kompletnym 0,9978 / 0,9852, w nowej scenie najgorzej 0,9937 / 0,9865. `improvements_web_parity` (z gliną) zielony w `cargo test`. Kadry high weba i portu obejrzane: te same kupki, kolory i miejsca. | spełnione |
| 2. Brak samej gliny czerwieni bramkę, medium i high, progi bez zmian | `WEB_COMPARE_DROP_INDEX=0 WEB_COMPARE_SCENES=small_objects run.sh`: rc=1 w obu. SSIM czterech ROI gliny 0,5173–0,6976 medium i 0,5565–0,7385 high; margines negatywu co najmniej 0,2024 / 0,1615. Kontrola: `resources` bez gliny nadal rc=0 (0,9018 / 0,9195). | spełnione |
| 2a. Margines sceny poprawnej nie gorszy niż przed zmianą | Najgorsze ROI `small_objects` 0,9932 / 0,9781 (margines 0,0932 / 0,0781) wobec `resources` 0,9928 / 0,9677 i `metals` 0,9871 / 0,9796. Istniejące sceny bez zmian. Wyjątki per obiekt: uwaga 1. | spełnione |
| 2b. ROI z rzutu geometrii | `clump_rois` / `clump_boxes` liczą prostokąty z rzutu trójkątów kamerą sceny, bez współrzędnych z obrazu. | spełnione |
| 3. Miedź i owce (dodatkowo ruda) | `DROP_INDEX=1/2/3`: rc=1 w obu jakościach. Miedź 0,4716–0,7296 / 0,5308–0,7444; owce 0,2652 / 0,2778; ruda 0,6037 / 0,5910. ROI pozostałych obiektów PASS. | spełnione |
| 4. DECISION_REQUIRED, gdy bez zmiany progów się nie da | Warunek nie zaszedł (kryterium 2 spełnione), progi nietknięte. | nie dotyczy |
| 5. Sceny i negatywy bez regresji | `run.sh all` medium: rc=0, 29 scen. High, 26 scen z workflow: rc=0. Wersja testu z bazy 88fc9bce wobec c9f13dd0: `rust.png`, `scene.json` i `map.json` identyczne bajtowo w 28 scenach medium i 25 high. `WEB_COMPARE_DROP_OBJECT=1` dla improvements, resources, villages, metals, animals, hills: wszystkie 6 FAIL w obu jakościach, zgodnie z oczekiwaniem. | spełnione |

Kryteria niemierzalne: brak.

Dodatkowo sprawdzona wrażliwość na kamerę (0,35 / 0,45 / 0,5 / 0,6 odległości; 0,4 wyżej). Najgorsze ROI kompletnej sceny: medium 0,9281 / 0,9739 / 0,9205 / 0,8542, high 0,9646 / 0,9671 / 0,9714 / 0,9747, zgodnie z README. Każdy z 4 obiektów pominięty osobno daje rc=1 przy każdej z tych odległości.

## TESTY
- `cargo fmt --check` rc=0; clippy `-D warnings` bez cech i z `gpu` rc=0.
- `cargo test --locked --all-targets`: 819 zdanych, 0 błędów. Z `gpu`, szeregowo: 936 zdanych, 0 błędów, 0 SKIPPED.
- `check-reference.sh` rc=0 (4 testy node zdane, brak sterownika daje błąd); `actionlint` rc=0; `git diff --check` rc=0.
- Regresja istniejących negatywów sprawdzona dla scen obiektów mapy; negatywów innych scen nie uruchamiano, bo ich klatki są identyczne bajtowo, a zmiana wyboru pomijanego obiektu dotyczy tylko scen obiektów mapy.

## UWAGI (bez poprawki przed integracją)
1. Per obiekt margines pozytywu nieznacznie spadł w dwóch miejscach: glina medium 0,9978 na 0,9937, owce high 0,9881 na 0,9781. Stare ROI owiec mierzyło samą trawę (0 px owiec). Do progu zostaje co najmniej 0,078.
2. Margines pozytywu w medium zależy od kamery: przy 0,6 kompletna scena nie przechodzi. README podaje to jawnie i nakazuje ponowny pomiar po zmianie kamery, heksów lub obiektów.
3. README przypisuje różnice przy 0,6 wyłącznie krawędzi heksów, „not on the object”. Pomiar: z 10 różnych pikseli ROI `miedz@9,10#3` 7 leży na krawędzi heksów (około 82 % utraty SSIM), a 3 na obrysie miedzi. Wniosek (rasteryzacja krawędzi) pozostaje prawdopodobny; zdanie warto doprecyzować przy najbliższej zmianie pliku.
4. Dwie luźne grudki gliny (poniżej 8 px) nie mają własnego ROI, a owce i farma w `hills` nadal nie są wykrywane pojedynczo. Obie granice są zapisane w README; `hills` było poza kryteriami tematu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

Worktree FC, `.target` i pliki robocze usunięte.
