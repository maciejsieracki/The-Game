# 13-final-control-r1 — R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231
GOAL: Opisy bramek w tools/bramki-przed-push.map.json zgodne z poleceniami i z CI, pilnowane testem tam, gdzie da się mechanicznie.
ZMIANY/COMMIT: Badany stan 8efa3446d60e8e667d609b5169a77f7485027f46 (gałąź claude-wip/d5-opisy), merge-base z origin/rust-port-wip/civ3-claude-20261220 = f567a31c53590f842374f26c374f036b51fbd869. Diff względem bazy 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2: 5 plików, wszystkie w allowliście (tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, katalog runu). Brak zmian w gra/. Final Control niczego nie commitował ani nie zmieniał w repo (worktree tymczasowy usunięty).
TESTY: patrz tabela poniżej.
BLOKADY: K1 niespełnione (ręczny przegląd wszystkich opisów nie jest zrealizowany ani udokumentowany spisem z dowodem). Pomiary liczbowe w opisach nie zostały odtworzone w tej rundzie.
RUNDY: 1/10
NASTĘPNY KROK: Operator, runda 2: wykonać pełny przegląd 110 tekstów opis/powod/tylkoCI (pola liczb, czasów, nazw kroków i plików) wobec poleceń i workflow, poprawić niezgodności, dopisać spis z dowodem (polecenie i wynik) i zmierzyć liczby z opisów albo je usunąć. Dopiero potem Evaluator (runda 2) na nowym SHA.
DEPLOY/PUSH: NIE WYKONANO

## Zakres i metoda

- Kryteria końca wzięto z dispatchu 00-dispatch.md (K1–K4). Katalogu raportów nie czytano (zgodnie z zleceniem). Brak dopisków rund w samym dispatchu, więc żadne kryterium nie zostało pominięte z tego powodu.
- Odpowiedzi na zarzuty: brak. Zgodnie z zasadą każdy zarzut traktowano jako PRZYJMUJĘ, a jego tezy zweryfikowano na stanie repo.

## Tabela kryteriów (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: przegląd wszystkich opisów, powod i tylkoCI wobec poleceń i workflow; spis niezgodności z dowodem | Wyciągnięto 110 tekstów (opis, powod, tylkoCI, podpowiedz) ze wszystkich sekcji mapy. Sprawdzono mechanicznie: wszystkie 11 plików .yml wymienionych w tekstach istnieje w .github/workflows; krok CI client-tests (rust-lint.yml, linie 178 i 181) zgadza się z polecenia client-testy; kolejność w frontend-v2-szybkie zgadza się z frontend-v2.yml (check, harness:i18n, typecheck:harness, mutacje, typecheck); lista plików w frontend-v2-testy-node zgadza się z krokiem CI (find src tools -name '*.test.mjs', bez wykluczenia); nazwy jobów view-model-tests i client-tests istnieją; engine-grupy-testy odpowiada krokowi Test groups are up to date (rust-engine.yml, linie 87-91). Brak spisu niezgodności z dowodem w repo dla pełnego zakresu. | NIESPEŁNIONE |
| K1 (liczby i czasy w opisach) | Nie odtworzono: 293 / 210 / 83 + 35 = 118 wykonań testów klienta (wymaga cargo test --list na zimnym targecie), 160 testów view-modelu, pomiary czasu 10,7 s / 11 min 20 s / 128 s / 218-231 s CPU / 113 s / 99-102 s / 20 min. Pomiary wymagają kosztownych buildów i przebiegów, nie były wykonane w tej rundzie. | NIEMIERZALNE W TEJ RUNDZIE (z powodu: kosztowne buildy i czas; do uzupełnienia przez Operatora albo jawnie oznaczyć jako nieoznaczone) |
| K2: poprawki tekstów; client-testy jak krok CI po poz. 94, z pomiarem | Polecenia client-testy zmienione na dwa kroki jak CI (--skip "bridge::" oraz --test engine_bridge_renderer "bridge::"); zmiana zweryfikowana z rust-lint.yml. Pomiary w opisie nie odtworzone (patrz wiersz wyżej). | SPEŁNIONE w części strukturalnej; pomiary niezweryfikowane |
| K3: test na mechanicznie sprawdzalne twierdzenia; mutacja | node --test --test-name-pattern="D5-94" tools/bramki-przed-push.test.mjs na 8efa3446: pass 1, fail 0. Mutacja (client-testy z powrotem na jedno polecenie cargo test --all-targets) na kopii mapy: pass 0, fail 1. Mapa przywrócona z kopii, git status czysty. | SPEŁNIONE |
| K4a: node --test tools/*.test.mjs tools/i18n/*.test.mjs | 757 testów: pass 757, fail 0, skipped 0, todo 0; rc=0. | SPEŁNIONE |
| K4b: actionlint | actionlint 1.7.12 na .github/workflows/*.yml: rc=0. | SPEŁNIONE |
| K4c: KOD-EN --base 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2 | node tools/i18n/check-new-code-en.mjs --mode error --base 933e2049... --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*': 0 trafień, 22 linie dodane w 1 pliku, rc=0. | SPEŁNIONE |
| K4d: git diff --check | git diff --check 933e2049... HEAD: rc=0, bez wyjścia. | SPEŁNIONE |
| Dodatkowo: straznik pokrycia | node tools/rust-lint-coverage.mjs: covered=6 exceptions=1 missing=0 stale=0, rc=0. | SPEŁNIONE (nie jest kryterium z dispatchu) |
| Granice: brak zmian w gra/ | git diff --stat 933e2049... HEAD: wyłącznie tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs i 3 pliki w katalogu runu. | SPEŁNIONE |

## Werdykty per zarzut

1. K1 niezrealizowane w całości (przegląd ~100 wpisów nieprzeprowadzony, Operator to przyznał). Teza potwierdzona w zakresie, który da się zmierzyć z repo: w repo nie ma spisu niezgodności z dowodem dla pełnego zakresu, a diff dotyka tylko kilku wpisów (client-testy, gpu3d-lokalnie, engine-grupy-testy, bridge-contract, rust-engine.yml, rust-lint.yml). Przyznanie Operatora nie zostało sprawdzone, bo katalog raportów nie był czytany. **NAPRAW.**

2. Ponowna ocena Evaluatora po punkcie 1 oraz teza, że K2, K3, K4 są zrealizowane i zielone. Teza o K2–K4 potwierdzona: K3 (mutacja), K4a–K4d i K2 w części strukturalnej są zielone. Sama ponowna ocena nie jest wadą kodu ani zapisów, tylko krokiem procesu po naprawie punktu 1. **ODDAL** jako zarzut (teza prawdziwa, nie wymaga osobnej naprawy); kolejna runda zależy od wyniku zarzutu 1.

## Ustalenia do naprawy (dla Operatora, runda 2)

1. Pełny przegląd 110 tekstów opis/powod/tylkoCI/podpowiedz wobec poleceń i workflow, ze spisem niezgodności i dowodem (polecenie plus wynik) w katalogu runu.
2. Liczby i czasy w opisach client-testy, view-model-testy, frontend-v2-testy-node, frontend-v2-szybkie, gpu3d-lokalnie i bridge-contract-cjs: odtworzyć pomiarem albo zastąpić stwierdzeniem nieoznaczonym jako nieodtworzony.
3. Po naprawie: ponowny pomiar K1–K4 na nowym SHA i ponowna ocena Evaluatora.

## Dodatkowe uwagi (bez wpływu na werdykt)

- Mapa po zmianach zachowuje spójność z straznikami (rust-lint-coverage zielony), a test D5-94 pilnuje dwóch kroków client-tests.
- Polecenie i18n-kod-en w mapie ma --base 0000...; dla K4 użyto --base 933e2049..., co dało 0 trafień.
- Nie uruchamiano natywnej aplikacji Tauri ani npm run build/dev w gra/.
- Worktree /tmp/claude-0/s/978716030049/scratchpad/fc-ISY-NIEAKTUALNE-20261231-r1 usunięto. Katalog .target nie powstał.

## Werdykt

FAIL (runda 1). defenseNeeded=true. Wada: K1 niespełnione. K2 (część strukturalna), K3 i K4 spełnione.
