# 17-final-control-r2 — R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223
GOAL: Rozstrzygnąć zarzuty 1–4 Ewaluatora r2, zmierzyć kryteria końca K1–K6 (dispatch + dopisek rundy 2) na stanie 00f06f24685c9a4fd99bfa97c28d5559cc0ce675, zachowując zakaz czytania katalogu raportów.
ZMIANY/COMMIT: Stan 00f06f24685c9a4fd99bfa97c28d5559cc0ce675 (gałąź claude-wip/d5-harness-newgame-ci). Baza be1bb4e2bf6bb74f1d3b839a29855c5ce957e5c9, merge-base = baza. Commity rundy 2: 96a177476, 1c2af4905, 00f06f246. Zakres (`git diff --name-status be1bb4e2b 00f06f246`) — wszystko w allowliście:
- M `.github/workflows/frontend-v2.yml` (+18, tylko dodane kroki na końcu joba; hunk `@@ -104,3 +104,21 @@`, bez usuniętych linii),
- M `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2f.mjs` (1 linia, rozszerzenie allowlisty z R2-1),
- A `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223/*` (katalog runs tematu).
gra/: 0 zmian. `expected-newgame-diffs.json`: bez zmian. FC niczego nie commitował ani nie pushował.
TESTY: patrz sekcja „Pomiary FC” poniżej (wyniki dokładne).
BLOKADY: (1) Teksty raportu 14-operator-r2.md (zarzuty 1–4) nie zostały odczytane przez FC: zakaz czytania katalogu raportów w tej roli. Ich zgodność z odpowiedziami potwierdza Ewaluator/orkiestrator. (2) K2, K4 i czas joba (K3) nie zostały zmierzone w tej rundzie (dopisek rundy 2: „reszta K1–K5 bez powtarzania”). (3) K6 wymaga pushu i przebiegu CI — poza zakresem tej roli.
RUNDY: 2/5
NASTĘPNY KROK: Potwierdzenie tekstu 14-operator-r2.md przez Ewaluatora/orkiestratora (punkty 1–4 poniżej); integracja poza FC; K6 wyłącznie po osobnej autoryzacji pushu.
DEPLOY/PUSH: NIE WYKONANO

---

## Pomiary FC (stan 00f06f246)

| Pomiar | Polecenie / wynik |
|---|---|
| git diff --check | `git diff --check be1bb4e2b 00f06f246` → rc=0 |
| actionlint (nowy plik) | `actionlint .github/workflows/frontend-v2.yml` (actionlint 1.7.12) → rc=0; baza też rc=0 |
| Brak `continue-on-error:` w nowych krokach | `grep "^+.*continue-on-error"` na diffie → 1 trafienie, to komentarz („Bez continue-on-error i bez ponawiania”); klucza brak |
| Zakres | `git diff --name-only be1bb4e2b 00f06f246 -- gra` → 0 |
| Ścieżki /opt na łańcuchu harnessu | `run-newgame-current.mjs`, `build.mjs`, `newgame-diff.mjs` → 0 wystąpień „/opt”; `run-newgame-current.mjs:55` (spawnSync bez `env`) dziedziczy process.env |

Pomiary K1 / R2-2 (płytki klon, izolacja /opt):
- Płytki klon: `git fetch --depth=1` commita 00f06f2 oraz pinu 86d510c667268880414d693532ca012c9310589e (wzór jak w rust-engine.yml:58-62). `git cat-file -e <pin>:gra/src/ui/newGameFlow.ts` → OK.
- Izolacja: `unshare -m` + tmpfs na `/opt/node-tools` i `/opt/pw-browsers` (po montażu `ls -A` = 0 wpisów obu katalogów).
- Playwright 1.63.0 zainstalowany w katalogu tymczasowym (`PLAYWRIGHT_VERSION` z frontend-v2.yml). `PLAYWRIGHT_BROWSERS_PATH` i `PLAYWRIGHT_DIR` jak w workflow. `env -i`, `CI=true`, `TMPDIR` w katalogu tymczasowym.
- PRZED (kod z 96a177476, bez poprawki R2-1): **rc=2**, `Error: Cannot find module '/opt/node-tools/node_modules/playwright'` — odtworzony błąd z CI.
- PO (kod 00f06f246): **rc=0**, `run-repin-ui2f: scenariuszy=35 zrzutów_PNG=24×2 pageerror+console.error=0 różnic=99`, `run-repin-ui2f-baza: oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`. Czas wall 2m09s na obciążonej maszynie (sam krok newgame, nie job).
- Ograniczenia emulacji (uczciwie): (a) Chromium: opakowanie hosta `chrome-linux64/chrome` wywołuje `/opt/pw-browsers/keep-sandbox-on` i bez /opt nie startuje, więc użyto kopii binarki `real/chrome-linux64` (artefakt hosta, nieobecny w CI, gdzie Playwright instaluje przeglądarkę sam); (b) fetch po SHA z lokalnego repo wymagał `uploadpack.allowAnySHA1InWant` po stronie klienta (na GitHub wzór z rust-engine.yml); (c) to nie jest przebieg runnera GitHub.

Pomiary webVectorsSha256 (dla zarzutu 4; hash NIE jest bramką):
| Środowisko | webVectorsSha256 |
|---|---|
| Host, PLAYWRIGHT_DIR=/opt/node-tools, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, CI=true, z opakowaniem przeglądarki | 1ac076ca… |
| Host, jak wyżej, CHROMIUM_PATH = prawdziwa binarka (bez opakowania) | 1ac076ca… |
| Host, jak wyżej, TMPDIR pusty (`TMPDIR=`), z opakowaniem | 1ac076ca… |
| Izolacja (env -i, Playwright 1.63.0 w katalogu tymczasowym, prawdziwa binarka, bez /opt) | 47dafc79… |

Wniosek: wynik hasha zależy od środowiska. Opakowanie przeglądarki nie jest czynnikiem (host z opakowaniem i bez daje ten sam 1ac076ca). Wariantu z 47dafc79 na hoście nie udało się odtworzyć w żadnym z trzech wariantów hosta (także przy warunkach podanych w zarzucie 4). Czynnik nie został ustalony (kandydaci nietestowani: env -i/locale, lokalizacja Playwright, TMPDIR, HOME).

Gate R2-3 (nieoczekiwane > 0 → nie odświeżać bazy): nie wystąpił (nieoczekiwane=0 w obu środowiskach); baza nietknięta.

Uwaga środowiskowa: podczas biegu hostowego agent-proxy odrzucił połączenia Chromium do www.google.com:443 (403). Wynik rc=0 bez wpływu; nie zbadano, czy harness ma zależności sieciowe poza pinem.

---

## Zarzuty (orzeczenia)

1. **DO DECYZJI CZŁOWIEKA.** Stan repo: 1c2af4905 jest przodkiem 00f06f246 i zmienia 14-operator-r2.md (`git show --stat`: +61). Czy pole ZMIANY/COMMIT w raporcie podaje SHA 1c2af4905d72cfa5409cb69a959be6349c994867 — nie zweryfikowano, bo wymaga odczytu katalogu raportów (poza zakresem tej roli).

2. **NAPRAW.** Teza zarzutu zgodna z repo: 00-dispatch.md nie zawiera `Co-Authored-By` ani w stanie 18da3e114/00f06f246 (grep = 0). Uwaga: w be1bb4e2b pliku jeszcze nie ma (dispatch dodano w 18da3e114), więc wzmianka o be1bb4e2b jest nieprecyzyjna. Zdanie „dispatch wymaga Co-Authored-By” było nieprawdziwe. Odpowiedź: wariant trailera z 1c2af4905 (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session: …`) jest zgodny z regułą atrybucji sesji — potwierdzone `git log -1 --format=%B 1c2af4905`. Usunięcie zdania z raportu — do potwierdzenia w tekście. „Rozbieżność z dopiskiem rundy” nie istnieje: dopisek rundy 2 nie zawiera trailera, więc nie ma czego rozstrzygać przez człowieka.

3. **DO DECYZJI CZŁOWIEKA.** Liczby podane w odpowiedzi są potwierdzone pomiarem FC: PRZED rc=2 z komunikatem `Cannot find module '/opt/node-tools/node_modules/playwright'`; PO rc=0, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`. Obecność linii `TESTY:` w 14-operator-r2.md — nie zweryfikowano (tekst raportu poza zakresem FC).

4. **NAPRAW.** Przypisanie różnicy webVectorsSha256 do ścieżki wrappera nie ma podstaw: na hoście wrapper i prawdziwa binarka dają ten sam hash (1ac076ca), a 47dafc79 pojawia się tylko w izolacji (env -i, Playwright poza /opt), także z prawdziwą binarką. Odpowiedź („przyczyna nieustalona, zależna od środowiska”) jest zgodna z pomiarem. Usunięcie przypisania do wrappera z raportu — do potwierdzenia w tekście. Zarzut opiera się też na twierdzeniu, że host z warunkami podanymi w zarzucie daje 47dafc79; tego nie odtworzono (daje 1ac076ca), co nie zmienia wniosku „nieustalona”. Hash nie jest bramką.

---

## Kryteria końca (K1–K6) — tabela

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 — wymagania harnessu, działanie na płytkim klonie bez /opt (R2-2) | Patrz sekcja „Pomiary FC”: PRZED rc=2 z komunikatem, PO rc=0 z `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`; pin `git fetch --depth=1` + `cat-file -e` OK | spełnione (w emulowanych warunkach CI; ograniczenia wymienione wyżej) |
| K1 — R2-1: poprawka PLAYWRIGHT_DIR w run-repin-ui2f.mjs:70 i przekazanie środowiska | `git diff be1bb4e2b 00f06f246 -- …/run-repin-ui2f.mjs`: jedna linia `?? process.env.PLAYWRIGHT_DIR ??`; spawnSync bez `env` w run-newgame-current.mjs:55 | spełnione |
| K3 (część statyczna) — krok po instalacji Playwright, w miejscu wynikającym z wymagań; paths obejmują czytane pliki; brak continue-on-error | Kolejność kroków w pliku (po „Instalacja Playwright” i „Harness mapy”); `paths` zawiera `src-tauri/frontend-v2/**` (harness, expected-newgame-diffs.json); gra/ czytana z niezmiennego pinu; actionlint rc=0; grep continue-on-error: klucza brak | spełnione (statycznie) |
| K5 — actionlint bez błędów, pozostałe kroki bez zmian | `actionlint` rc=0 (nowy i baza); `git diff` frontend-v2.yml: tylko dodane linie, bez usunięć | spełnione |
| Bramka git diff --check | `git diff --check be1bb4e2b 00f06f246` rc=0 | spełnione |
| Bramka zakres = allowlista | Lista zmienionych ścieżek (sekcja ZMIANY/COMMIT) — wszystkie w allowliście (workflow, runs/, run-repin-ui2f.mjs wg dopisku R2-1); gra/ 0 zmian | spełnione |
| R2-3 — brak odświeżania bazy przy nieoczekiwanych różnicach | nieoczekiwane=0 w obu środowiskach; expected-newgame-diffs.json nie w diffie | spełnione (warunek nie zaszedł) |
| Zakaz ponawiania / continue-on-error (reguła w dispatchu) | Brak kluczy continue-on-error i retry w nowych krokach (grep, diff) | spełnione (statycznie) |

Kryteria niemierzalne w tej rundzie (osobno, z powodem):
- **K2** (10 kolejnych uruchomień, min/mediana/max, obciążenie): nie mierzone; dopisek rundy 2 nakazuje nie powtarzać K2–K5 z rundy 1, a dowody rundy 1 leżą w katalogu raportów, którego FC nie czyta. Orzeczenie o K2 pozostaje na podstawie rundy 1 (do potwierdzenia przez orkiestratora).
- **K3, część czasowa** (limit joba 15 min z zapasem ≥5 min): nie zmierzone. Wymaga przebiegu całego joba w CI (K6). Lokalny czas samego kroku newgame: 2m09s wall, 21,99 s user na obciążonej maszynie — to tylko składnik, nie pomiar joba.
- **K4** (`harness:newgame:mutate` daje kod ≠0; known_bug nie maskuje nowych różnic na kopii): nie powtarzane wg dopisku rundy 2; nie mierzone w tej rundzie.
- **K6** (przebieg frontend-v2 zielony z krokiem, czas joba): nie mierzalne bez pushu i CI; push poza zakresem tej roli i tematu.

---

## Ustalenia do odnotowania (bez poprawki przed integracją FC)

- Teksty raportu 14-operator-r2.md (zarzuty 1–4) są poza zakresem tej roli. Przed integracją Ewaluator/orkiestrator musi potwierdzić: (a) pełny SHA 1c2af4905 w ZMIANY/COMMIT; (b) brak zdania o wymogu Co-Authored-By w dispatchu; (c) linię `TESTY:` z wynikami PRZED/PO; (d) brak przypisania różnicy hasha do wrappera. Jeśli któryś punkt nie jest spełniony, potrzebna jest runda 3 (defense), a nie zmiana kodu.
- Hash webVectorsSha256 nie jest bramką i jego przyczyna pozostaje nieustalona; zalecany wpis w raporcie: „przyczyna nieustalona, zależna od środowiska”.
- Pomiary wykonano na emulacji CI (opisanej wyżej). Przebieg na runnerze GitHub nie był możliwy w tej roli.
- Logi FC: `/tmp/claude-0/s/978716030049/scratchpad/fc-r2-logs/` — `run-prefix.log` (PRZED, rc=2), `run-post-fix2.log` (PO, rc=0), `fc-r2-host-run.log`, `fc-host-realbin.log`, `fc-host-wrapper-tmpdir.log` (hosty).
- Porządki: worktree FC (fc-NESS-NEWGAME-CI-20261223-r2) usunięty; katalog tymczasowy z kopią przeglądarki usunięty; w cache harnessu `/tmp/civ-newgame-pin-86d510c66` (66 MB, tworzony przez sam harness) pozostał.

---

## Werdykt

PASS-WITH-NOTES. Poprawka R2-1 działa: przed nią błąd z CI odtworzony (rc=2), po niej rc=0 z oczekiwanymi wynikami (124 / 6 / 0 / 0). Zmiany zawarte w allowliście, actionlint i git diff --check czyste, gra/ nietknięta. Zarzuty 2 i 4 są uzasadnione co do faktów (kierunek poprawki zgodny z pomiarem), zarzuty 1 i 3 zależą od tekstu raportu, którego ta rola nie czyta. Sformułowania tekstowe wymagają potwierdzenia przed integracją (sekcja „Ustalenia”), ale nie wymagają zmiany kodu.
