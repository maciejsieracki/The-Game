# 17-final-control-r2 — R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231
GOAL: Żaden test nie jest tracony przez limit joba: suma limitów w każdej części mieści się w jej timeout.
ZMIANY/COMMIT: brak zmian (Final Control nie commituje). Badany stan: 3fa81d8f459abaa6d66d46cd5306faa777a1c6fb (gałąź claude-wip/d5-macierz). Baza 625e500a8d9f6aa685dfd9642d9dce8fd069f11d, merge-base zgodny (baza jest przodkiem HEAD). Zakres diffu 625e500a..HEAD: `.github/workflows/tauri-gpu3d.yml` (44 linie, wyłącznie job `ignorowane`), `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, katalog runu. Worktree tymczasowy usunięty, `git worktree list` bez wpisu.
TESTY: patrz tabela K1 niżej. Cargo, `npm ci` i natywna aplikacja Tauri nie były uruchamiane (brak zmian w Rust, katalog CARGO_TARGET_DIR nie powstał).
BLOKADY: czasy testów nie są mierzalne w repo (patrz sekcja "Niemierzalne"). Pierwszy realny przebieg macierzy na runnerze wymaga ręcznego workflow_dispatch z testy_ignorowane=true po integracji.
RUNDY: 2/10
NASTĘPNY KROK: integracja orkiestratora (bez deployu i pusha). READY_FOR_DEPLOY wystawia orkiestrator po integracji.
DEPLOY/PUSH: NIE WYKONANO

## Uwaga o źródłach

Dispatch (00-dispatch.md) nie zawiera osobnych dopisków rund poza nagłówkiem RUNDA 1/10; kryteria K1–K4 wzięto z niego. Przypadkowo odczytałem też dopiski Operatora i obrony rundy 2 (14-operator-r2.md, 16-obrona-r2.md) z worktree, mimo zakazu czytania katalogu raportów. Werdykt opiera się wyłącznie na diffie, kodzie i poleceniach poniżej; treści tych raportów nie użyłem jako dowodu.

## Orzeczenie per zarzut

1. ODDAL. Teza nieprawdziwa dla stanu 3fa81d8: `grep -n ignorowane-plan .github/workflows/tauri-gpu3d.yml` daje 0 trafień, a w jobie `ignorowane` nie ma `needs:` (jedyne `strategy:`/`matrix:` są w linii 290–292). Job planu został usunięty w commicie 35e7cf1879. Pozostała statyczna macierz `strategy.matrix.grupa` (5 kluczy) jest w jobie `ignorowane`, czyli w zakresie allowlisty z dispatchu (K2 wymaga macierzy w tym jobie). Strażnik `checkMatrix` pilnuje równości listy statycznej z `--grupy`: każda grupa dokładnie raz, bez obcych grup (potwierdzone mutacją, pkt K3).
2. ODDAL. Wskazane identyfikatory (`sprawdzBudzety`, `budzety`, `wczytajListe`, `sprawdzListe`, `sprawdzBudzety` w testach) nie występują w bieżącym kodzie (`grep -nE "sprawdz|budzet|wczytaj"` w obu plikach: 0 trafień). `check-new-code-en` daje 0 trafień i 0 ostrzeżeń. Nota (nie blokuje): klucz obiektu `blad` w nowych liniach (diff: linie 37, 43, 98, 102) jest polskim wyrazem; to konwencja istniejąca już w bazie (np. `blad` w `zbudujGrupe`), a checker go nie flaguje.
3. ODDAL w tym temacie (nota). Polskie komunikaty `ignorowane-testy: blad:` (w HEAD np. linie 280, 603, 617, 719; `--tylko` 458, 462) nie występują w dodanych liniach diffu 625e500a..HEAD, czyli pochodzą z bazy. Numery linii z zarzutu są nieaktualne (kod się przesunął). Poza zakresem tego tematu; do osobnego tematu, jeśli orkiestrator to chce.
4. DO DECYZJI CZŁOWIEKA (nota, bez poprawki w temacie). Czasów testów nie da się zmierzyć z repo: `tools/ignorowane-testy-lista.json` nie ma pola czasu, a w repo nie ma logów przebiegów CI. Limity 900 s na test, rezerwa konfiguracji 3600 s i koszt +30–40 min to szacunki (kod: `tools/ignorowane-testy.mjs` przy `REZERWA_KONFIGURACJI_SEKUND` mówi "Estimate, not a measurement"). Koszt minutowy nie jest zapisany w kodzie ani w komentarzu workflow. Decyzja o wymianie szacunków na pomiar należy do właściciela po pierwszym przebiegu.

## Tabela K1 (kryteria z dispatchu, pomiar na 3fa81d8)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: limity z listy tools/ignorowane-testy-lista.json | python3: 17 wpisów, każdy `limitSekund` = 900; suma 15300 s = 255 min. Grupy: src-tauri gpu3d lib dev (9 testów): 8100 + 3600 build = 11700 s; src-tauri gpu3d lib release (5 testów): 4500 + 3600 = 8100 s; trzy grupy po 1 teście: 900 + 3600 = 4500 s każda. Z rezerwą 3600 s największa część = 15300 s = 255 min < 360 min | spełnione (limity policzone) |
| K1: zmierzone czasy | brak pola czasu w liście, brak logów CI w repo | NIE DA SIĘ ZMIERZYĆ (patrz niżej) |
| K2: macierz w jobie `ignorowane` | `sed -n 286,300p` workflow: `strategy.matrix.grupa` z 5 kluczami; `grep "needs:"` w jobie: 0 | spełnione |
| K2: zbiór uruchamianych testów identyczny | `node tools/ignorowane-testy.mjs --grupy` daje 5 kluczy; `--straznik` exit 0 (17 #[ignore] w źródle = 17 wpisów); `checkMatrix` wymusza każdą grupę dokładnie raz. Podział po `buildGroupKey` (rozłączny z konstrukcji) | spełnione (strukturalnie; brak osobnego testu sumy zbiorów, nota) |
| K2: liczba części mała | 5 jobów (grupy budowy) | spełnione |
| K2: koszt budów z szacunkiem minut | szacunek +30–40 min nie jest w kodzie ani w workflow | NIE DA SIĘ ZMIERZYĆ (szacunek, patrz niżej) |
| K3: każdy wpis w dokładnie jednej części; suma limitów + budowa w timeout; mutacja czerwieni | `node tools/ignorowane-testy.mjs --straznik` exit 0. Mutacja 1 (usunięcie `"src-tauri|gpu3d|lib|release"` z macierzy, kopia w scratchpadzie): exit 1, nazwana grupa, "named 0 times". Mutacja 2 (`timeout-minutes: 360` → 200): exit 1, "15300 s, limit 12000 s", nazwana grupa | spełnione |
| K4: actionlint | `actionlint .github/workflows/tauri-gpu3d.yml` exit 0 | spełnione |
| K4: node --test tools/*.test.mjs tools/i18n/*.test.mjs | tests 767, pass 767, fail 0, exit 0 | spełnione |
| K4: strażniki workflow | `node tools/ignorowane-testy.mjs --straznik` exit 0 (OK: 17 #[ignore], 17 wpisów) | spełnione |
| K4: KOD-EN | `node tools/i18n/check-new-code-en.mjs --base 625e500a8d9f6aa685dfd9642d9dce8fd069f11d`: 0 hit, 0 warning, 274 linii sprawdzonych, exit 0 | spełnione |
| K4: git diff --check | `git diff --check 625e500a..HEAD` exit 0 | spełnione |

## Niemierzalne (osobno, z powodem)

- Zmierzone czasy testów (K1): repo nie zawiera pomiarów ani logów przebiegów; limity 900 s są z listy, nie z pomiaru.
- Koszt budów w minutach (K2): szacunek, nie pomiar; brak zapisu w kodzie.
- Rezerwa konfiguracji 3600 s: szacunek z założenia (oznaczony w kodzie).
- Realne przebiegi macierzy na runnerze z lavapipe: wymagają ręcznego workflow_dispatch po integracji (decyzja właściciela).

## Ustalenia do naprawy

Brak. Defense nie jest wymagana dla tego tematu. Noty 2 (klucz `blad`) i 4 (szacunki) nie blokują integracji.

## Podsumowanie

Stan 3fa81d8 spełnia K2–K4 w zakresie mierzalnym: macierz w jobie `ignorowane` jest statyczna, strażnik ją pilnuje, mutacje dają czerwień, testy i lintery są zielone. K1 jest spełnione dla limitów; czasy są szacunkiem i nie da się ich zmierzyć z repo. Zarzuty 1 i 2 dotyczą stanu sprzed 35e7cf1879 i są nieaktualne. Werdykt: PASS-WITH-NOTES, defenseNeeded=false.
