# FINAL CONTROL r2: R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231
GOAL: Każdy rodzaj terenu ma w porcie ROI barwy i wysokości zgodne z webem.

## ZMIANY/COMMIT

- Stan oceniany: `a3c1bfcf13e03c9c02e665b705d95427a4106686` (gałąź `claude-wip/d1-tereny`).
- `git merge-base` z bazą `fde9d47a6f8ef753cdb5c066e990c4266b1dbe52` zwraca tę bazę.
- Diff baza..stan: 8 plików, 971 wstawień, 9 usunięć. Wszystkie w allowliście: `rust-renderer.yml`,
  `rust-port/renderer/tests/**`, `rust-port/renderer/tools/web_compare/**`, `00-dispatch.md`.
- `rust-port/renderer/src/**`, `gra/`, `engine`, `view-model` i `client` bez zmian.
- `git diff --check`: czysto. Niczego nie commitowałem i nie poprawiałem.

## Zarzuty

Brak zarzutów i brak odpowiedzi, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (pomiar na a3c1bfcf1, świeży worktree)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Każdy teren, z polarnym, ma scenę i ROI porównane z webem (run.sh medium i high, rc 0, progi bez zmian) | `run.sh` z `WEB_COMPARE_SCENES=all`, medium: rc 0, 90/90 scen. High: rc 0, 90/90 (w trzech uruchomieniach, patrz uwaga o pauzie). 8 terenów ma `color@` i `height@`, góry i wzgórza także `solid@` (18 ROI). Diff `compare.mjs` dodaje tylko flagę `cloudMask`, progi 8 / 12 / 0.90 bez zmian | spełnione |
| 2. Test kompletności: teren bez ROI daje czerwony wynik | Mutacja: usunięty heks polarny z `terrain_flat`, `cargo test --features gpu --test gpu_web_compare terrain_kinds`: 2 testy FAILED. Usunięta góra z `terrain_relief`: 2 testy FAILED. `WEB_COMPARE_TERRAIN=drop:polarny\|gory\|morze` (medium i high): rc 1, błąd `web_compare terrain kinds` na stronie web. Mutacje cofnięte kopią pliku, `git status` czysty | spełnione |
| 3. Negatywy czerwone: zła barwa i zła wysokość, w tym polarnego | Z `WEB_COMPARE_TERRAIN_ROI_ONLY=1`, medium i high: 9 `color:`, 9 `swap:`, 16 `height:±0.04`, 6 `solid:`, 5 `patch:`. Wszystkie 45 rc 1 w każdej jakości, cała klatka PASS, pada ROI zepsutego heksa. Polarny: `color:`, `swap:`, `height:±0.04`, `patch:` czerwone | spełnione |
| 4. Różnice naprawione w rendererze z pomiarem przed i po | Nie znaleziono różnic, więc `src` bez zmian. Pomiar: ROI barwy i wysokości medium MAE 0.00, poza `color@gory` 0.03 i `height@plytkie_morze` 0.22 (SSIM 0.9811). Dokładne porównanie 8 pryzmów (góra pryzmu, barwa) i 2 brył (macierz, wierzchołki, barwy) z tolerancją 1e-5 przechodzi | spełnione (brak różnic do naprawy) |
| 5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | Pełne `run.sh all` na bazie fde9d47a6 i na a3c1bfcf1, porównanie plików bajt po bajcie. Medium 87/87 i high 87/87: `rust.png`, `web.png`, `map.json`, `scene.json`, `metrics.json`, `diff.png` identyczne. Po stronie końcowej dochodzą tylko 3 nowe sceny | spełnione |

Kryteriów niemierzalnych brak.

Uwaga o pauzie: sesję przerwano w trakcie pełnych przebiegów high (po 70 scenach końcowych i 63 bazowych).
Dokończyłem brakujące sceny z tego samego commita (rc 0). Trzy sceny terenu w high pochodzą z mojego
wcześniejszego przebiegu na tym samym commicie (rc 0).

## Sprawdzenia dodatkowe (reguła przeciw samooszukiwaniu i tezy z README)

- Zamiana terenu (`swap:`, 9 par) w obu jakościach czerwona na ROI, przy całej klatce PASS.
- Klatki web i Rust trzech nowych scen w high obejrzane z naniesionymi ROI: wyglądają zgodnie, ROI leżą
  na właściwych heksach.
- `patch:polarny` 0.35 / 0.45: MAE 74.52 / 111.10 (medium) i 74.60 / 111.16 (high), zgodnie z README.
  Kontrola z `cloudMask: true` na tych samych klatkach medium daje MAE 0.00 i PASS, więc wyłączenie maski
  jest potrzebne.
- `height:±0.02`: medium 16/16 czerwone na ROI. High 14/16, `pustynia` przechodzi ROI. Dokładne porównanie
  wywala `pustynia` ±0.02 i ±0.01 w obu jakościach. Zgodne z README.
- `solid:0.99`: ROI przechodzą, dokładne porównanie czerwone w obu jakościach. Zgodne z README.
- Błąd wysokości samego pryzmu wzgórza (mutacja: bryła zostaje w miejscu): -0.1, -0.04 i +0.04 czerwone na
  `color@wzgorza` w obu jakościach. Zgodne z README.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --locked` (renderer, bez cech) | rc 0; 866 passed, 0 failed, 2 ignored |
| `cargo test --locked --features gpu -- --test-threads=1` | rc 0; 1017 passed, 0 failed, 3 ignored |
| `cargo +1.100.1 clippy --all-targets -D warnings` (bez cech i gpu) | rc 0 / rc 0 |
| `cargo fmt --check` | rc 0 |
| `cargo +1.88 check --all-targets --features gpu` (renderer) | rc 0 |
| `actionlint .github/workflows/rust-renderer.yml` | rc 0 (bez shellcheck) |
| `node tools/check-web-compare-high.mjs` | rc 0; 90 scen, 90 w kroku high, 0 wyjątków |
| `node tools/bramki-przed-push.mjs` (szybkie) | żadnej czerwonej, `i18n-kod-en` i `git-diff-check` zielone; WYNIK NIEPEŁNY (rc 2) |

Nie uruchamiałem:
- `src-tauri --features gpu3d` i `rust-port/client`, bo dispatch wymaga ich po zmianie `src`, a `src` się nie zmienił.
- Bramek `frontend-v2` (brak `node_modules`, temat nie dotyka frontendu).
- Długich i tylko-CI bramek z `bramki-przed-push` (w tym `bridge-contract-cjs`); zrobi je CI.
- CI z inną wersją Mesa nie da się sprawdzić lokalnie.

## Uwagi (nie wymagają poprawki przed integracją)

1. `height@wzgorza` leży na szczycie bryły i mierzy wysokość bryły, nie pryzmu. Wysokość samego pryzmu od
   0.04 łapie `color@wzgorza`. Przy -0.02 (obie jakości) i +0.02 (high) ROI przechodzą i zostaje dokładne
   porównanie. README opisuje to ograniczenie.
2. Dla łąki i równiny ROI sprawdza po jednym z pięciu odcieni (ten, który wypada na heksie testowym).
3. Dla integratora: próbny `git merge-tree` z `origin/rust-port-wip/civ3-claude-20261220` (68d0f354f) daje
   konflikty w `rust-renderer.yml`, `gpu_web_compare.rs`, `entry.ts`, `run.sh` i `README.md`. Prawdopodobnie
   to równoległe dopiski scen na końcu list (treści konfliktów nie przeglądałem). Po rozwiązaniu trzeba
   poprawić liczbę scen w komentarzu i nazwie kroku oraz powtórzyć `check-web-compare-high` i bramki.

## BLOKADY

Brak.

## RUNDY

2/10.

## NASTĘPNY KROK

Integracja przez orkiestratora (z rozwiązaniem konfliktów list scen i ponownymi bramkami), potem CI.
Worktree Final Control i katalogi cargo (w tym `wt-tereny/.target`) usunięte.

DEPLOY/PUSH: NIE WYKONANO
