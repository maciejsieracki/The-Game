# 11-evaluator-r1 — R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101
GOAL: Poz. 112: PNG ui3c i ui3d przełączono na raport bez dowodu z CI. Na podstawie przebiegów CI (tylko odczyt) przywrócić bramkowanie tam, gdzie obraz jest stabilny.
ZMIANY/COMMIT: oceniany commit e35c5edb97541c0085a8134f39c21965cf305841 (gałąź claude-wip/d5-upng). Diff względem bazy b6eb6d60e0: 3 pliki. `.github/workflows/frontend-v2.yml` (+9/-5, w allowliście), `dyspozycje/.../00-dispatch.md` i `10-operator-r1.md` (katalog runu, w allowliście). Poza allowlistą: nic. Zmian w `gra/` i w `tools/**` brak (0 plików w gra/). Zmiana merytoryczna: w pętli repin `pix_args` pomija `--pix-report-only` dla `run-repin-ui3c` i `run-repin-ui3d`; ui2c i ui3b zostają report-only; komentarze zaktualizowane. Pliki ui2* i package.json nietknięte.
TESTY:
- K1 (CI, tylko odczyt, `gh run view --log` z katalogu repo, bez rerunów): 21 przebiegów z krokiem repin: 53074242719, 53078254131, 53080816073, 53081879876, 53082408663, 53088221753, 53095596856, 53102623804, 53110145128, 53120218373, 53128574619, 53136601429, 53143813740, 53151472134, 53160257264, 53169548039, 53181432947, 53191892277, 53201636104, 53212311461, 53221978386. Każdy: `run-repin-ui3c: png=12 PIX_różnych=0 ... różnic=0` i `run-repin-ui3d: zrzutów=18 PIX_różnych=0 ... różnic=0`. Zliczone linie PIX z bloków obu harnessów: 21 × 30 = 630, wszystkie „identyczny”. Dla każdej z 30 scen (ui3c: hex+unit, buildModeHud-wył/wł, empire-skarbiec/surowce/spichlerz; ui3d: mini-full, hud-base/gross/big/short oraz +end; każda przy 1280x720 i 360x640) jest dokładnie jeden sha256 we wszystkich 21 przebiegach. Przypisanie bloków do harnessów sprawdzone po znacznikach czasu (blok PIX-REPORTED ui3c 00:32:49, ui3d 00:33:13 w logu 53221978386), nie tylko po liczbach.
- K2 kontrola pozytywna (lokalnie, pin 9b019a7d8 z `git archive gra/src gra/data`, HeadlessChrome 159, bez zmian w kodzie): ui3c EXIT 0, png=12 PIX_różnych=0, różnic=0, webVectorsSha256=eda1732d53aa…, identyczny z CI. ui3d EXIT 0, zrzutów=18 PIX_różnych=0, webVectorsSha256=c4b75cfab9dafb…, identyczny z CI.
- K2 kontrola negatywna (kopia weba w scratchpadzie; bez zmian w repo): ui3c `gra/src/ui/buildModeHud.ts:234` `#ffe8c0`→`#ffe8c1`: EXIT 1, PIX_różnych=4 (buildModeHud-wył/wł, 1280x720 i 360x640), różnic=4. ui3d `gra/src/ui/hud.ts:627` `#3a2e08`→`#3a2e09`: EXIT 1, PIX_różnych=8, różnic=8. Bramka PIX czerwienieje przy różnicy, przy zgodności przechodzi.
- K3 (worktree e35c5edb97, npm ci w src-tauri/frontend-v2, 60 pakietów): `node --test` na 37 plikach tools/*.test.mjs, tools/i18n/*.test.mjs, tools/dom-harness/*.test.mjs: tests 366, pass 361, fail 0, skipped 5, EXIT 0 (zgodnie z raportem operatora).
- K3 bramka języka: `node tools/i18n/check-new-code-en.mjs --base b6eb6d60e0` (uruchomiona z korzenia worktree, nie z frontend-v2): 0 trafień, 9 dodanych linii w 1 pliku, mode=error, rc=0.
- `git diff --check b6eb6d60e0 e35c5edb97` rc=0 (czysto).
- `actionlint .github/workflows/frontend-v2.yml` rc=0. YAML parsuje się (python yaml).
- Shell kroku: `shell: bash` = `bash -eo pipefail` (bez -u), więc pusta tablica `"${pix_args[@]}"` dla ui3c/ui3d nie wywala kroku.
- Sprawdzenie zgodności raportu: liczby z raportu operatora (21 przebiegów, 12/18 PNG, wyniki kontroli pozytywnej i negatywnej, 366/361/5) zgadzają się z pomiarami ewaluatora. Scena `hud-zero` ma shot=false w kodzie harnessu (run-repin-ui3d.mjs:227), stąd `scen=10` przy 9 zrzutach na scenę i 18 PNG. To nie jest rozbieżność.
BLOKADY: brak. Worktree ewaluatora usunięty; katalog scratch z kopiami pinów usunięty; cargo nie był używany (harnessy są JS). Ewaluator nie uruchamiał rerunów CI, nie pushował, nie mergował, nie tworzył PR, nie zmieniał repo ani `gra/`.
RUNDY: 1/10. Pierwsza runda tematu, brak poprzednich werdyktów.
NASTĘPNY KROK: Final Control (haiku/medium) weryfikuje ten raport i raport operatora. Ustalenia do naprawy: brak. Poza zakresem tematu, bez wpływu na werdykt: ui2c i ui3b nadal report-only z powodem „cause not established” (decyzja właściciela, nie ten temat).
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

Brak wad w zakresie tematu. DefenseNeeded = false.
