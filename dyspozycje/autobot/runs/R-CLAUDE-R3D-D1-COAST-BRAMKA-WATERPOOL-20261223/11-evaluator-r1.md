# RAPORT EVALUATORA, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-COAST-BRAMKA-WATERPOOL-20261223
GOAL: bramka obrazu web_compare sceny `coast` daje FAIL, gdy z klatki Rusta zniknie warstwa waterPool, w medium i w high, bez zmiany progów i istniejących klatek.

Wszystkie kryteria końca są spełnione, a kod nie wymaga zmian. Zostaje jedna wada dokumentacji: opis sceny `shore` w README nie obejmuje nowych ROI tej sceny.

## ZMIANY/COMMIT

Oceniony commit `6d04fba3dab707e4d7d1d7ea8217abbaa70fe32d`. Evaluator nie zmienił kodu i nie commitował. Pomiary w osobnym worktree, usuniętym po pracy.

Diff względem bazy 2ac06375 (przeczytany w całości): `gpu_web_compare.rs`, `tools/web_compare/README.md`, `tools/web_compare/run.sh` (tylko komentarz) i `00-dispatch.md`. Wszystko w allowliście. `src/**`, progi, kamery, lista scen, `gra/` i CI bez zmian.

## KRYTERIA KOŃCA (pomiar własny)

| nr | wynik | dowód |
|---|---|---|
| 1 | spełnione | ROI liczone z rzutu geometrii instancji na niezmutowanej mapie (`coast_layer_rois`), bez współrzędnych wpisanych ręcznie. Dotychczasowe ROI w scene.json identyczne z bazą i na tych samych pozycjach |
| 2 | spełnione | negatyw waterPool: FAIL w medium i high wyłącznie z trzech ROI `waterPool@`; kadr i `coast@*` PASS, referencja PASS. `DROP_OBJECT` nadal FAIL na coast@15,8 (medium 9.28 / 16.64 / 0.8091, high 10.05 / 15.67 / 0.8071) |
| 3 | spełnione | coast i shore bez mutacji PASS w medium i high; liczby nowych ROI w README i raporcie zgodne z pomiarem |
| 4 | spełnione | tabela pięciu warstw potwierdzona 10 przebiegami; dołączony waterTongue w `shore`; luki `coast` opisane z powodem |
| 5 | spełnione | web.png i rust.png scen coast i shore identyczne bajtowo z testem bazowym w medium i high; `run.sh all` medium rc=0, 35 z 35 scen PASS |

Nowe ROI sceny `coast` (MAE / BAD% / SSIM; progi 8 / 12 / 0.9):

| ROI | medium | medium bez tafli | high | high bez tafli |
|---|---|---|---|---|
| waterPool@22,2 (53×24) | 0.15 / 0.31 / 0.9865 | 20.31 / 48.19 / 0.7072 | 0.96 / 0.00 / 0.9640 | 20.72 / 45.99 / 0.6725 |
| waterPool@22,3 (57×35) | 0.24 / 0.60 / 0.9956 | 18.43 / 43.86 / 0.7156 | 1.06 / 0.00 / 0.9739 | 18.75 / 41.30 / 0.6991 |
| waterPool@22,4 (50×38) | 0.45 / 0.74 / 0.9815 | 19.16 / 45.32 / 0.6453 | 0.95 / 0.00 / 0.9695 | 19.34 / 42.63 / 0.6266 |

Trzy ROI `waterTongue@` w `shore` też mają liczby zgodne z raportem i dają FAIL po usunięciu warstwy w obu jakościach.

## KONTROLA PRZECIW SAMOOSZUKIWANIU

- Mutacja usuwa tylko jedną warstwę z listy rysowania; web.png i ROI pozostają identyczne.
- Zmienia się 3891 px (medium) i 4101 px (high), jak w raporcie. Mediana koloru tych pikseli to (117, 181, 202) w Ruście i w web, a po mutacji (56, 141, 177). Wycinek obrazu pokazuje brak samej tafli, pasy krawędzi zostają.
- W trzech ROI zmienia się 628 / 883 / 865 px w medium i 662 / 936 / 919 px w high.
- ROI nie pada od drobnej różnicy: klatka jaśniejsza o 5 i ciemniejsza o 7 poziomów ma PASS. Przesunięcie o 1 px daje FAIL także w dotychczasowych ROI `coast@*`.
- Nieznana nazwa warstwy kończy test błędem (rc=101).
- Nie powtarzałem pomiaru "zero pikseli poza obrysem 65 instancji"; opieram się na kodzie mutacji, kolorach i wycinku.

## USTALENIA

1. `rust-port/renderer/tools/web_compare/README.md:783-784` i tabela `:792-795`: sekcja "Shore scene" nadal podaje, że ROI to tylko pudełko graniastosłupa płytkich heksów. Po tej zmianie scena ma też trzy ROI `waterTongue@`, a kolumny min–max ich nie obejmują. Przykład: maksimum SSIM negatywu `DROP_OBJECT` w medium to teraz 0.8701 (waterTongue@11,14), a tabela podaje 0.8638. Oczekiwana poprawka: dopisać w opisie ROI "plus one per `waterTongue` instance (see "Coast layers")" i zaznaczyć przy tabeli, że dotyczy ona ROI `shore@`. Kodu nie zmieniać.

## UWAGI (bez wymaganej poprawki)

- README:820: po usunięciu waterPool w `shore` pada w medium także waterTongue@9,14 (BAD 12.53%), w high nie (11.99%). Werdykt sceny jest ten sam, tabela wymienia tylko `shore@`.
- Wiersz high tabeli "Shore scene" (README:795) odbiega od pomiaru już na bazie: dziś ROI `shore@` mają MAE 0.96–1.14 i SSIM min 0.9857. Klatki są identyczne z bazą, więc to stan sprzed tematu.
- FAIL ROI `waterPool@` może oznaczać brak waterPool albo waterEdge. Operator podał to jawnie.
- `shore` nie ma w kroku high CI. Workflow jest poza allowlistą; propozycja Operatora, by dopisać scenę w osobnym temacie, jest zasadna.

## TESTY

- `run.sh` coast i shore: stan poprawny, pięć warstw, `DROP_OBJECT` i test bazowy, każdy w medium i high; `run.sh all` medium: rc=0, 35 PASS.
- `cargo test`: rc=0, 829 passed, 0 failed, 2 ignored.
- `cargo test --features gpu -- --test-threads=1`: rc=0, 949 passed, 0 failed, 4 ignored.
- `cargo clippy --all-targets -- -D warnings` bez cech i z gpu, `cargo fmt --check`, `git diff --check`: rc=0.
- `check-reference.sh`: rc=0. Dwa wcześniejsze przebiegi dały rc=1 z mojej winy (zły argument, potem katalog bez map.json).
- `run.sh all` w high nie uruchamiałem; dispatch wymaga w high sceny coast z negatywami.
- `.target`, katalog roboczy i worktree Evaluatora usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (poprawka README z ustalenia 1), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
