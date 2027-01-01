STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: ustalić na pinie web 07d2fbd72 (i obecnym), czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6). Oceniany stan: 5a6cb1e838abd96dec0e0189093cb1870e7dd849 (gałąź claude-wip/d5-hcz), FC r2.
ZMIANY/COMMIT: FC nie zmienia kodu i nie commituje. Oceniany zakres: baza 2eb058a2ce4a555fb11b36bd77206b93ed2634a3 jest przodkiem HEAD (exit 0). Zmiany 2eb058a2..5a6cb1e838: 15 plików, +395 / -11, wszystkie w allowlist (src-tauri/frontend-v2/tools/dom-harness/** oraz katalog runu). Poza allowlistą: 0. Brak zmian w src-tauri/frontend-v2/src, src-tauri/src, gra/, .github/. Sprawdzone: `git diff --name-only 2eb058a2..HEAD -- src-tauri gra tools .github`. SHA z 14-operator-r2 (a8a1a48be4) NIE jest przodkiem HEAD (`git merge-base --is-ancestor a8a1a48be4cffa4adce4dc8b828c0fff8eeb92f6 5a6cb1e838 ` → exit 1); właściwy ocenany commit fd3513ef951ff06d370561efde927bf2bc38b2bb jest przodkiem (exit 0).
TESTY: (szczegóły w tabeli K1/K3 poniżej)
- node --test tools/dom-harness/*.test.mjs (po npm ci we własnym worktree, 60 pakietów): tests 119, pass 119, fail 0.
- git diff --check 2eb058a2..HEAD: exit 0, bez wyjścia.
- bramka języka: `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3 --head HEAD` → new-code-en: 0 hit(s); 105 in-scope added line(s) in 10 file(s); exit 0.
- node --check run-repin-ui2b.mjs: OK.
- Pomiary harnessów na 07d2fbd72 (ponowne, FC, pin-dir ~/scratchpad/pin-07d2fbd72): run-c4 cases 1670 diffs 1005; run-level2 1798/682; run-cycles 6448/1408; run-hud-empire 925/825; run-level1a 3618/153 (07d2fbd72) i 3618/210 (edb8fb56, pin wymuszony przez run-level1a.mjs:4-8 i :823); run-repin-ui2b (--web-dir pin-07d2fbd72) 1356 kroków, 1006 różnic (picker 164/256, split 166/220, siege 668/668); run-repin-ui2d 797 przypadków, 357 różnic; run-repin-ui2e-cycles 9335 przypadków, 1412 różnic. Wszystkie rc=1 (harnessy czerwone na 07d2fbd72, nie wpięte w CI; .github nietknięte).
- Sonda H5 (generator mkprobe.mjs wstawiony do kopii run-level1a.mjs w worktree, wynik H5PROBE w stderr): level1a na 07d2fbd72 → 1 trafienie (empireOverlayHud.ts, culture#1); na edb8fb56 → 1 trafienie (ten sam rekord). Pozostałe sondy (c4, level2, cycles, hud-empire) w logach r2: 0 trafień (logi w scratchpad, nie w repo). Kopie sond usunięte z worktree przed końcem.
BLOKADY: (1) Nie mogę zweryfikować pełnej klasyfikacji różnic (K1 pkt „przyczyny → PORT/HARNESS/odstępstwo z dowodem") bez czytania raportów operatora/obrony w katalogu runu; zgodnie z zasadą zmierzyłem tylko zarzuty, odpowiedzi i stan repo. (2) Pomiar „obecnego pinu” dla harnessów innych niż level1a nie był wykonany przez FC. (3) Sondy H5 i ich logi leżą w scratchpad (nieutrwalone) — nie w katalogu runu.
RUNDY: 2/10 (FC r2). Po rundzie 3 wymagane: poprawki raportu (patrz NASTĘPNY KROK).
NASTĘPNY KROK: Runda 3 (Operator, ten sam ID) — poprawki RAPORTU, bez zmian kodu portu i gra/. Szczegóły w sekcji „Ustalenia do naprawy”. Po poprawkach ponowny FC r3.
DEPLOY/PUSH: NIE WYKONANO

---

## Werdykt per zarzut

Zarzut 1 (fixture pickera ui2b, moneyCost = surcharge, H6): NAPRAW
- Zweryfikowane: run-repin-ui2b.mjs:205-212 zawiera komentarz „WORKAROUND FIXTURE (H6)” i opis efektu; gra/src/ui/unitReplacePicker.ts:22-23 („PEŁNY koszt rekrutacji”), :158 („Koszt = pełna rekrutacja”), :181-183 (dostępność z moneyCost), :211 (tekst kosztu) — potwierdzone na 07d2fbd72.
- Wybrana opcja odpowiedzi (opis obejścia + zgłoszenie jako P5) jest dopuszczalna. Warunek: wpis do H6 w raporcie r3 (punkt 2 poniżej). Uwaga: na stronie web picker pokazuje w kroku picker wartość dopłaty zamiast pełnego kosztu; krok picker nie jest więc pomiarem kosztu pełnego, tylko tekstu i dostępności. Ten fakt ma być w H6.

Zarzut 2 (rozbieżność tekstu pickera, brak wpisu w i18n-web-divergence.json): NAPRAW
- Zweryfikowane: gra/src/ui/unitReplacePicker.ts:158 „Koszt = pełna rekrutacja nowej jednostki…” vs locales/pl/ui-panels.ftl:130 `urp-hint = Dopłata = koszt nowej − koszt starej · zużywa ruch tej tury`.
- Port: src-tauri/frontend-v2/src/ui/unitReplacePicker.ts:24-34 (pole affordable liczone przez Rust, reguła skarb >= surcharge wg komentarza P5.5), :169-170 (`const affordable = o.affordable && !o.blockedReason`). Implementacji Rust nie zlokalizowałem w src-tauri/src wyszukiwaniem `affordable`; uzasadnienie opiera się na komentarzu w TS.
- src-tauri/frontend-v2/tools/i18n-web-divergence.json: `grep -n "Dopłata\|rekrutacj\|urp-"` → 0 trafień (plik jest w src-tauri/frontend-v2/tools/, nie w tools/ root).
- Run ui2b potwierdza różnicę tekstu (krok picker: web „Koszt = pełna rekrutacja…” vs port „Dopłata = koszt nowej…”, 164 różnic).
- Klasyfikacja PORT (luka P5, właściciel D3 tekst/dostępność, D6 słownik) jest właściwa. Web rozstrzyga (D1 = C, gra/src/ui/unitReplacePicker.ts:22-23), więc nie jest to DO DECYZJI CZŁOWIEKA. Nie wolno jej zaliczać do U5 „nieanalizowane”.

Zarzut 3 (SHA a8a1a48be4 w 14-operator-r2, sekcja ZMIANY/COMMIT): NAPRAW (w raporcie r3)
- Zweryfikowane: `git merge-base --is-ancestor a8a1a48be4cffa4adce4dc8b828c0fff8eeb92f6 5a6cb1e838abd96dec0e0189093cb1870e7dd849` → exit 1; `... fd3513ef951ff06d370561efde927bf2bc38b2bb 5a6cb1e838...` → exit 0. Zarzut trafny. Raport r2 zawiera fałszywe odniesienie do commita, więc ten punkt jest też powodem FAIL tej rundy (patrz Ustalenia pkt 1).

Zarzut 4 (nagłówek „source: web origin/main 86d510c66” w run-repin-ui2b.mjs, H7): NAPRAW
- Zweryfikowane kodem: run-repin-ui2b.mjs:570 — pole source = 'web --web-dir ' + basename(WEB_DIR) + ' ...' oraz webVectorsSha256. Stałego „86d510c66” w wyjściu nie ma (grep tylko w komentarzach portu).
- Zweryfikowane wykonaniem: run ui2b (FC r2, 2027-01-01) na --web-dir pin-07d2fbd72 → out JSON: "source": "web --web-dir pin-07d2fbd72 (Chromium 141, …; version identity: webVectorsSha256)".
- Uwaga (nit, nie blokuje): usage w komentarzu run-repin-ui2b.mjs:12 nadal mówi „origin/main”; poprawić opis przy okazji.

Zarzut 5 (sonda H5 niezweryfikowana, brak komendy/logu w raporcie): NAPRAW z poprawką komendy
- Zweryfikowane: mkprobe.mjs wstawia sondę przed `if (isApprovedText(a, b))`; level1a daje 1 H5PROBE (empireOverlayHud.ts, culture#1) i 153/3618 na 07d2fbd72, a 210/3618 na edb8fb56; c4 1670/1005, level2 1798/682, cycles 6448/1408, hud-empire 925/825 — liczby zgodne z r2. Logi r2 (`hcz-r2-probe/*.err`) mają licznik H5PROBE: level1a 1, pozostałe 0.
- Poprawka: komenda w odpowiedzi 5 podaje `--pin-dir pin-07d2fbd72` dla level1a. Harness level1a jest przypięty do edb8fb56 (run-level1a.mjs:4-8, :823). Komenda ma podać oba piny, z wynikami dla każdego. Logi i generator mkprobe.mjs muszą trafić do katalogu runu (scratchpad nie jest trwały).

---

## Ustalenia do naprawy (runda 3, Operator; ID bez zmian)

1. 14-operator-r2.md, sekcja ZMIANY/COMMIT: zastąpić a8a1a48be4 przez fd3513ef951ff06d370561efde927bf2bc38b2bb (ocenianym commitem jest 5a6cb1e838 z przodkiem fd35…). Uzasadnienie: zarzut 3.
2. Raport r3, H6: dopisać obejście fixture pickera (run-repin-ui2b.mjs:205-212): web dostaje moneyCost = surcharge, więc krok picker nie mierzy pełnego kosztu; różnica semantyczna = P5 (zarzut 1).
3. Raport r3, sonda H5: podać komendę dla level1a z pin-dir edb8fb56 (i osobno 07d2fbd72), wyniki 153/3618 (07d2fbd72) i 210/3618 (edb8fb56), 1 rekord H5 w obu; dołączyć do katalogu runu generator mkprobe.mjs i logi sond (zarzut 5).
4. Raport r3, P5 picker: wpis w tabeli klasyfikacji jako PORT z właścicielami D3 (tekst/dostępność) i D6 (słownik), z odniesieniami: gra/src/ui/unitReplacePicker.ts:158, locales/pl/ui-panels.ftl:130, src-tauri/frontend-v2/src/ui/unitReplacePicker.ts:169-170; bez wpisu w i18n-web-divergence.json (zarzut 2).
5. Raport r3, K1: dla każdego harnessu podać stan na obecnym pinie i na 07d2fbd72 (komenda, cases/diffs), a dla różnic przyczynę z werdyktem PORT/HARNESS/odstępstwo i dowodem plik:linia po obu stronach. Dla ui2b/ui2d/ui2e-cycles dopisać liczby FC r2 (1006, 357, 1412).
6. Nit (zarzut 4): poprawić komentarz użycia w run-repin-ui2b.mjs:12 (origin/main → katalog z --web-dir).

---

## Tabela kryteriów końca (K1–K3 z dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 stan harnessów na 07d2fbd72 (po jednym pomiarze na harness) | run-c4 1670/1005; run-level2 1798/682; run-cycles 6448/1408; run-hud-empire 925/825; run-level1a 3618/153; run-repin-ui2b 1006 różnic (1356 kroków); run-repin-ui2d 797 przyp./357 różnic; run-repin-ui2e-cycles 9335 przyp./1412 różnic | zmierzone (spełnione w części pomiarowej) |
| K1 stan na obecnym pinie (edb8fb56) | run-level1a --pin-dir pin-edb8fb56: 3618/210 | zmierzone tylko dla level1a; pozostałe harnessy na obecnym pinie NIE zmierzone przez FC (niespełnione w tej części) |
| K1 różnice pogrupowane w przyczyny z werdyktem PORT/HARNESS/odstępstwo i dowodem plik:linia | Nie zweryfikowane przez FC: wymaga czytania raportów operatora/obrony w katalogu runu, czego FC nie robi. Zweryfikowano tylko zarzuty 1–5 (P5 picker, H6, H5, source). | NIE DA SIĘ ZMIERZYĆ przez FC (patrz sekcja niżej) |
| K1 przyczyna nieustalona oznaczona, nie zgadywana | Nie zweryfikowane (jak wyżej) | NIE DA SIĘ ZMIERZYĆ przez FC |
| K2 poprawki tylko w harnessie; port (src/**, Rust) i gra/ nietknięte | `git diff --name-only 2eb058a2..HEAD -- src-tauri gra tools .github` → tylko src-tauri/frontend-v2/tools/dom-harness/* (11 plików kodu, bez src/ i bez gra/) | spełnione |
| K2 zielony harness wpięty w CI zgodnie ze strażnikami | Żaden harness nie jest zielony na 07d2fbd72 (rc=1 wszystkie); .github nietknięte w zakresie | spełnione (brak wpięcia, zgodnie z warunkiem) |
| K2 kontrola negatywna, bez osłabiania asercji | Zmiana w run-level1a.mjs:157-161 (record() pomija approved pairs przez isApprovedText) jest osłabieniem asercji w sensie wyniku: nie sprawdzono w tej rundzie, czy kontrola negatywna (mutanty) obejmuje tę ścieżkę | NIE ZMIERZONE w tej rundzie (brak dowodu z FC) |
| K3 node --test i strażniki zielone | `node --test tools/dom-harness/*.test.mjs` (po npm ci w worktree): 119 pass, 0 fail | spełnione |
| K3 git diff --check czysto | `git diff --check 2eb058a2..HEAD` → exit 0 | spełnione |
| K3 bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 2eb058a2… --head HEAD` → 0 hit(s), exit 0 | spełnione |

Kryteria z dopisków rund (14-operator-r2, 16-obrona-r2): nie mierzone przez FC, bo katalog raportów nie jest czytany zgodnie z zasadą oceny. Sprawdzono wyłącznie zarzuty 1–5 i ich odpowiedzi.

## Czego FC nie zmierzył (jawna lista)

- Klasyfikacja wszystkich różnic w każdym harnessie (K1 pkt 2–3): wymaga raportu, nie zmierzone.
- Stan na obecnym pinie dla harnessów innych niż level1a: nie wykonany.
- Kontrola negatywna (mutanty) dla zmiany approved-text w run-level1a.mjs: nie uruchomiona.
- Pełna pętla ui2b/ui2d/ui2e na obecnym pinie: nie uruchomiona.

## Uzasadnienie werdyktu FAIL

FAIL wynika z fałszywej tezy w raporcie r2 (zarzut 3: SHA a8a1a48be4 nie jest przodkiem oceniany commit) oraz z niepełnej dokumentacji dowodów (zarzut 5: komenda sondy z błędnym pinem dla level1a, logi poza repo). Kod harnessów i port nie mają w tej rundzie wady blokującej: testy 119/119, gate 0, diff --check czysto, harnessy nie są wpięte w CI, port nietknięty. Po poprawkach z sekcji „Ustalenia do naprawy” i ponownym FC r3 werdykt może być PASS-WITH-NOTES.

## Procedura po FC

- Worktree FC (5a6cb1e838, detached) usunięty (`git worktree remove --force`, `git worktree prune`).
- Kopie sond usunięte z worktree.
- Nic nie zostało skommitowane ani wypchnięte. Nie uruchomiono cargo (brak CARGO_TARGET_DIR do usuwania).
- Pliki pomiarowe w scratchpad: /tmp/claude-0/s/978716030049/scratchpad/fc-r2-runs/ (4 harnessy), /tmp/claude-0/s/978716030049/scratchpad/fc-r2-runs2/ (ui2b/ui2d/ui2e-cycles), /tmp/claude-0/s/978716030049/scratchpad/fc-r2-probe-level1a.json, /tmp/claude-0/s/978716030049/scratchpad/fc-r2-probe-level1a-edb.json.
