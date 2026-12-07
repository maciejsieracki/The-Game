# Setup pomiaru (runda 2) — wszystko w KOPII poza repo, gra/ nietknięte

Baza: `85d3aca8e` (gałąź autobot-wip/GROWTHACT-r1). Kopia: `<scratchpad>/ga/kopia/gra-p` (git archive gra/ z 85d3aca8 + npm ci --ignore-scripts).

Kroki (wykonane, wynik OK):
1. `node gra/tools/egypt-growth-audit-patch.cjs <wt>/gra <kopia>/gra-p` → "patched .../src/main.ts" (kotwice __growthAudit/setOwnerRation dodane tylko w kopii).
2. `python3 -I patch-dump.py` → OK; `python3 -I patch-extra.py` → OK; migawka `main.ts.post2`.
3. Wariant B: migawka post2, `npx vite build --outDir dist-B` → built in 22.27s.
4. Wariant E (E_active baza): migawka post2 + `patch-active.py` (hak setStockpile) + `patch-build.py ctrl` → `dist-E` built in 21.82s.
5. Harness `run3.cjs` (z batch/ODTWORZENIE, plus flaga `--active 1`, patrz niżej) — `--diff hard --upace normalny --pace normalny --turns 40`; E z `--give spichlerz,garncarnia,stolarnia,kamieniarski --active 1`.

Ustawienia (zasada testowania = maksimum, wyjątki w raporcie): Racja 6; Praca na ulepszenia 100%; trudność gry `hard`; barbarzyńcy/kultura+religia `trudny`; tempo wzrostu `wysoki` (faktycznie x1,5, wpisane na stałe przez patch-extra); koszt jednostek `normalny` (ODSTĘPSTWO od maksimum, jak w diag: przy `wysoki` gracz nie kończy tury).

Wynik batch: B — ziarna 42, 7, 123, 4242 do T40 (4/4 DONE). E_active — ziarna 7, 123 do T40 (2/2 DONE); ziarna 42 (zatrzymanie T7) i 4242 (zatrzymanie T3) NIE UKOŃCZONE, patrz raport.

Pliki:
- `narzedzia/` — run3.cjs (harness z flagą --active), patch-active.py, patch-build.py, patch-dump.py, patch-extra.py, analyze.py, build.sh, wave.sh, batch.sh.
- `surowe-B/`, `surowe-E/` — zrzuty JSON (gzip). Pliki z NIEUKONCZONY w nazwie są częściowe.
- `wyniki-*.md` — wyjście analyze.py.
