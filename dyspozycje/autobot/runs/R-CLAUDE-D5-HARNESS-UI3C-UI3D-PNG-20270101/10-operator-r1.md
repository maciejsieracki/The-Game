# 10-operator-r1 — R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101
GOAL: Poz. 112: PNG ui3c i ui3d przełączono na raport bez dowodu z CI. Na podstawie przebiegów CI (tylko odczyt) przywrócić bramkowanie tam, gdzie obraz jest stabilny.

## Wykonanie dispatchu (runda 1/10)

- Dispatch: `git fetch origin rust-port-wip/civ3-claude-20261220` wykonany; `00-dispatch.md` z `claude-wip/d5-upng` odczytany (baza b6eb6d60e0, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-upng`, nie usuwany).
- Pomiar PRZED: dane CI (K1) i stan kodu, patrz niżej.
- Zmiany: wyłącznie `.github/workflows/frontend-v2.yml`.
- Pomiar PO: lokalne przebiegi harnessów ui3c i ui3d na pinie repin-ui3-9b019a7d (gated), oraz kontrole negatywne.

## K1: gdzie PNG jest report-only i wyniki CI

Miejsce przed zmianą (`.github/workflows/frontend-v2.yml`, baza b6eb6d60e0):
- linia 429-441: komentarz „PNG (PIX) is report-only in all four”,
- linia 465: `pix_reason` (wspólny dla czterech harnessów),
- linia 469: pętla `for h in run-repin-ui2c run-repin-ui3b run-repin-ui3c run-repin-ui3d` z `--pix-report-only "$pix_reason"`.

Dane CI (tylko odczyt: `gh run list`, `gh run view --log`, bez rerunów). Przebiegi z krokiem repin, w których wypisano podsumowanie `run-repin-ui3c:` i `run-repin-ui3d:`: 21 przebiegów, ID: 53074242719, 53078254131, 53080816073, 53081879876, 53082408663, 53088221753, 53095596856, 53102623804, 53110145128, 53120218373, 53128574619, 53136601429, 53143813740, 53151472134, 53160257264, 53169548039, 53181432947, 53191892277, 53201636104, 53212311461, 53221978386.

Wyniki w każdym z 21 przebiegów:
- ui3c: `png=12 PIX_różnych=0 asercji=14/14 różnic=0`,
- ui3d: `zrzutów=18 PIX_różnych=0 asercji_pokrycia=40/40 różnic=0`.

Stabilność per scena (PIX `identyczny` web-port i ten sam sha256 PNG w 21/21 przebiegów):
- ui3c (12 PNG): hex+unit, buildModeHud-wył, buildModeHud-wł, empire-skarbiec, empire-surowce, empire-spichlerz, każda przy 1280x720 i 360x640. Stabilne: 12/12.
- ui3d (18 PNG): mini-full, hud-base, hud-base+end, hud-gross, hud-gross+end, hud-big, hud-big+end, hud-short, hud-short+end, każda przy 1280x720 i 360x640. Stabilne: 18/18.

Uwaga do danych: podsumowanie harnessów trafia do logu joba, ale pełne linie PIX per scena są w logu wspólnego kroku przeplecionym między czterema harnessami. Przypisanie scen do harnessów wynika z liczby par (ui3c = 12, ui3d = 18) i z nazw scen. Zgadza się to z liczbami w podsumowaniach. Pliki logów CI są w `/tmp/claude-0/s/978716030049/scratchpad/ci/`.

Dla porównania: ui3b ma w tych samych przebiegach stale 10 RÓŻNY (znane, poza zakresem tego tematu). Nie zmieniano go.

## K2: zmiana bramkowania

- `frontend-v2.yml` w pętli repin: dla `run-repin-ui3c` i `run-repin-ui3d` nie przekazywany jest `--pix-report-only`. Dla `run-repin-ui2c` i `run-repin-ui3b` zostaje bez zmian. Pętla zachowuje postać `node "tools/dom-harness/$h.mjs"`, więc test pokrycia CI (`check-dom-harness-ci.test.mjs`) nadal widzi wszystkie cztery harnessy.
- Komentarze w kroku zaktualizowane: PIX report-only tylko dla ui2c i ui3b, z powodem „cause not established” bez zmian.
- Próg i decyzje produktowe: bez zmian. DOM, VEC, ERR i COVER były bramkowane i dalej są.

Kontrola pozytywna (lokalnie, pin repin-ui3-9b019a7d, bez zmian w kodzie):
- ui3c: EXIT 0, PIX_różnych=0, webVectorsSha256=eda1732d… (identyczny z CI).
- ui3d: EXIT 0, PIX_różnych=0, webVectorsSha256=c4b75cfa… (identyczny z CI).

Kontrola negatywna (kopie weba poza repo, jedna wartość CSS zmieniona tylko po stronie web):
- ui3c: `gra/src/ui/buildModeHud.ts:234` `color:#ffe8c0` zmienione na `#ffe8c1`. Wynik: EXIT 1, PIX_różnych=4 (buildModeHud-wył i buildModeHud-wł, 1280x720 i 360x640), różnic=4. DOM i VEC zielone, więc czerwień pochodzi z bramki PIX.
- ui3d: `gra/src/ui/hud.ts:627` `color:#3a2e08` zmienione na `#3a2e09`. Wynik: EXIT 1, PIX_różnych=8 (hud-base, hud-gross, hud-big, hud-short, 1280x720 i 360x640), różnic=8.

Wniosek: bramka PIX dla ui3c i ui3d czerwienieje przy różnicy, a przy zgodności przechodzi.

Pomiar czasu (PO): ui3c lokalnie 44,4 s real, 8,5 s user; ui3d nie mierzono osobno. Czasy CI nie były mierzone.

## K3: testy i bramki

- `node --test` na 37 plikach `tools/*.test.mjs`, `tools/i18n/*.test.mjs` i `tools/dom-harness/*.test.mjs` (w `src-tauri/frontend-v2`): tests 366, pass 361, fail 0, skipped 5 (pominięcia zastane w kodzie testów, nie przez tę zmianę), EXIT 0. Wśród nich `check-dom-harness-ci.test.mjs` (pokrycie czterech harnessów, brak wyjątków).
- `git diff --check`: czysto.
- Bramka języka `tools/i18n/check-new-code-en.mjs --base b6eb6d60e0`: 0 trafień, 9 dodanych linii w 1 pliku, EXIT 0.
- `actionlint .github/workflows/frontend-v2.yml`: EXIT 0.
- Parsowanie YAML: OK.
- Pliki `ui2*` i `package.json` nie zmieniane (zgodnie z uwagą w dispatchu o poz. 246).

## ZMIANY/COMMIT

Allowlista: `.github/workflows/frontend-v2.yml` (w allowliście), katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101/` (w allowliście). Pliki `tools/**` nie zmieniane (ui3c/ui3d bez zmian, bo kontrole negatywne były w kopiach poza repo).

- `73959699f4` — CI: ui3c i ui3d PNG znów bramkowane (R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101). Trailery: `Co-Authored-By: Claude <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`.
- Drugi commit: ten raport (`10-operator-r1.md`). Jego SHA jest w polu `commit` wyniku.
- Zależności: `npm ci` w `src-tauri/frontend-v2` własnego worktree (60 pakietów), node_modules ignorowane przez git.
- Git add konkretnych plików, bez `git add -A`.

## BLOKADY

- Brak blokad technicznych.
- Notatka: ui2c i ui3b zostają report-only z powodem „cause not established” (ta sama hipoteza co wcześniej). To osobna decyzja właściciela, nie część tego tematu.
- Notatka: sha256 PNG lokalnie różnią się od sha256 z CI dla tych samych scen (np. hex+unit 1280x720: lokalnie 7ade47a5…, CI 4b58aff1…). Bramka porównuje web z portem w obrębie jednego przebiegu, więc ta różnica środowisk nie wpływa na wynik. Stabilność na runnerze potwierdzona 21/21.

## RUNDY

1/10. Poprzednich rund brak (pierwsza runda tematu).

## NASTĘPNY KROK

Evaluator (haiku/medium) weryfikuje K1-K3 na podstawie tego raportu i commitów `73959699f4` oraz SHA raportu. Następnie Final Control.

## DEPLOY/PUSH: NIE WYKONANO

Brak push, merge, PR, deployu i zmian w `gra/`. Żadnych reruns CI.
