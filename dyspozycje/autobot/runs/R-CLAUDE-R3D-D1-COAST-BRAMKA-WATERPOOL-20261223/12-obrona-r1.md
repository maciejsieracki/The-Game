# RAPORT OBRONY, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-COAST-BRAMKA-WATERPOOL-20261223
GOAL: bramka obrazu web_compare sceny `coast` daje FAIL, gdy z klatki Rusta zniknie warstwa waterPool, w medium i w high, bez zmiany progów i istniejących klatek.

## ZMIANY/COMMIT

Commit `298b4a029779de45bf3d1ac4d884520564945276`, rodzic 6d04fba3. Jeden plik z allowlisty: `rust-port/renderer/tools/web_compare/README.md` (+4 / −2). Kodu nie zmieniano.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — scena `shore` dokłada ROI `waterTongue` (`tests/gpu_web_compare.rs:2095-2097`), a opis sceny o nich nie mówił. Poprawka w README:
   - `:784-785`: "prism box × 1.25 of each shallow hex (`shore@q,r`), plus one per `waterTongue` instance (see "Coast layers")";
   - `:791-792`, tuż przed tabelą: "The table covers the `shore@` ROI only; the `waterTongue@` ROI are in "Coast layers"."

## TESTY

- `git diff --check` przed commitem i dla commitu: rc=0.
- Cargo i `run.sh` nie uruchamiano: zmiana dotyczy tylko tekstu README. Wyniki bramek kodu pochodzą z raportów 10 i 11 dla commitu 6d04fba3.

## UWAGI

Liczb w tabeli "Shore scene" nie zmieniano. Evaluator zapisał, bez wymagania poprawki, że wiersz high odbiega od dzisiejszego pomiaru już na bazie (MAE 0.96–1.14, SSIM min 0.9857 wobec 1.07–1.13 i 0.9826 w tabeli). Ta rozbieżność zostaje.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
